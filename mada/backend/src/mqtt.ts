import mqtt from 'mqtt';
import { prisma } from './db/prisma';

const MQTT_URL = process.env.MQTT_URL || 'mqtt://localhost:1883';
let client: mqtt.MqttClient | null = null;

// Callback to notify the Express server when an ambulance updates so it can broadcast to SSE clients
let onAmbulanceUpdateCallback: (() => void) | null = null;

export function registerAmbulanceUpdateListener(callback: () => void) {
  onAmbulanceUpdateCallback = callback;
}

export async function initMQTT(): Promise<void> {
  console.log(`Connecting to MQTT Broker at ${MQTT_URL}...`);
  client = mqtt.connect(MQTT_URL);

  client.on('connect', async () => {
    console.log('Connected to MQTT Broker.');
    
    // Subscribe to ambulance statuses (siren toggles, fuel updates, telemetry back-ups)
    client?.subscribe('mada/ambulance/+/status', (err) => {
      if (err) console.error('MQTT subscription error for status:', err);
    });

    client?.subscribe('mada/ambulance/+/telemetry', (err) => {
      if (err) console.error('MQTT subscription error for telemetry:', err);
    });

    await prisma.systemLog.create({
      data: {
        source: 'MQTT',
        level: 'INFO',
        message: 'Connected to MQTT Broker and subscribed to fleet status/telemetry topics.',
      },
    });
  });

  client.on('error', (err) => {
    console.error('MQTT error:', err);
  });

  client.on('message', async (topic, message) => {
    try {
      const topicParts = topic.split('/');
      const code = topicParts[2];
      const payloadString = message.toString();
      const payload = JSON.parse(payloadString);

      if (topic.endsWith('/status')) {
        // Handle low-frequency status (siren, battery, fuel)
        const { sirenActive, fuel, status } = payload;
        
        await prisma.ambulance.update({
          where: { code },
          data: {
            sirenActive: sirenActive !== undefined ? sirenActive : undefined,
            fuel: fuel !== undefined ? Number(fuel) : undefined,
            status: status || undefined,
          },
        });

        await prisma.systemLog.create({
          data: {
            source: 'MQTT',
            level: 'INFO',
            message: `Ambulance ${code} status update: Status=${status || 'N/A'}, Siren=${sirenActive}, Fuel=${fuel}%`,
          },
        });

        if (onAmbulanceUpdateCallback) onAmbulanceUpdateCallback();
      } 
      
      else if (topic.endsWith('/telemetry')) {
        // Handle telemetry (if published over MQTT instead of UDP for alternative testing scenarios)
        const { lat, lng, speed, fuel } = payload;

        await prisma.ambulance.update({
          where: { code },
          data: {
            lat: Number(lat),
            lng: Number(lng),
            speed: speed !== undefined ? Number(speed) : undefined,
            fuel: fuel !== undefined ? Number(fuel) : undefined,
          },
        });

        if (onAmbulanceUpdateCallback) onAmbulanceUpdateCallback();
      }
    } catch (e: any) {
      console.error('Error handling MQTT message:', e);
    }
  });
}

// Publish dispatch coordinates to a specific ambulance
export async function publishDispatch(ambulanceCode: string, lat: number, lng: number, incidentId: number): Promise<boolean> {
  if (!client || !client.connected) {
    console.error('Cannot publish dispatch. MQTT client is not connected.');
    return false;
  }

  const topic = `mada/ambulance/${ambulanceCode}/dispatch`;
  const payload = {
    incidentId,
    lat,
    lng,
  };

  return new Promise((resolve) => {
    client?.publish(topic, JSON.stringify(payload), { qos: 1 }, async (err) => {
      if (err) {
        console.error(`Failed to publish dispatch to topic ${topic}:`, err);
        await prisma.systemLog.create({
          data: {
            source: 'MQTT',
            level: 'ERROR',
            message: `Failed to publish MQTT dispatch for vehicle ${ambulanceCode} to incident #${incidentId}`,
          },
        });
        resolve(false);
      } else {
        console.log(`MQTT Dispatch published successfully to ${topic}`);
        await prisma.systemLog.create({
          data: {
            source: 'MQTT',
            level: 'INFO',
            message: `Published MQTT dispatch command to ${ambulanceCode} (Target: ${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          },
        });
        resolve(true);
      }
    });
  });
}

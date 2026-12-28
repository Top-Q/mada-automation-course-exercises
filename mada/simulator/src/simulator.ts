import mqtt from 'mqtt';
import dgram from 'dgram';

const MQTT_URL = process.env.MQTT_URL || 'mqtt://localhost:1883';
const UDP_HOST = process.env.UDP_HOST || 'localhost';
const UDP_PORT = Number(process.env.UDP_PORT) || 41234;

interface SimulatedAmbulance {
  code: string;
  type: string;
  status: string;
  lat: number;
  lng: number;
  speed: number;
  fuel: number;
  sirenActive: boolean;
  targetLat: number | null;
  targetLng: number | null;
  targetIncidentId: number | null;
  fuelTickCounter: number;
}

// Initial state synchronized with seeding script
const fleet: SimulatedAmbulance[] = [
  {
    code: 'AMB-101',
    type: 'BASIC',
    status: 'AVAILABLE',
    lat: 32.0853,
    lng: 34.7818,
    speed: 0.0,
    fuel: 95,
    sirenActive: false,
    targetLat: null,
    targetLng: null,
    targetIncidentId: null,
    fuelTickCounter: 0,
  },
  {
    code: 'AMB-102',
    type: 'ICU',
    status: 'DISPATCHED', // Starts dispatched to Incident 2 in seed
    lat: 32.0740,
    lng: 34.7750,
    speed: 95.0,
    fuel: 100,
    sirenActive: true,
    targetLat: 32.0830, // Incident 2 location
    targetLng: 34.7970,
    targetIncidentId: 2,
    fuelTickCounter: 0,
  },
  {
    code: 'AMB-103',
    type: 'BASIC',
    status: 'MAINTENANCE',
    lat: 32.0560,
    lng: 34.7620,
    speed: 0.0,
    fuel: 42,
    sirenActive: false,
    targetLat: null,
    targetLng: null,
    targetIncidentId: null,
    fuelTickCounter: 0,
  },
  {
    code: 'AMB-104',
    type: 'MEDIC_CYCLE',
    status: 'AVAILABLE',
    lat: 32.0890,
    lng: 34.7950,
    speed: 0.0,
    fuel: 85,
    sirenActive: false,
    targetLat: null,
    targetLng: null,
    targetIncidentId: null,
    fuelTickCounter: 0,
  },
  {
    code: 'AMB-105',
    type: 'ICU',
    status: 'AVAILABLE',
    lat: 32.0620,
    lng: 34.7720,
    speed: 0.0,
    fuel: 98,
    sirenActive: false,
    targetLat: null,
    targetLng: null,
    targetIncidentId: null,
    fuelTickCounter: 0,
  },
];

const udpClient = dgram.createSocket('udp4');
let mqttClient: mqtt.MqttClient | null = null;

// Initialize MQTT
function startSimulator() {
  console.log(`Simulator connecting to MQTT Broker at ${MQTT_URL}...`);
  mqttClient = mqtt.connect(MQTT_URL);

  mqttClient.on('connect', () => {
    console.log('Simulator connected to MQTT Broker. Subscribing to dispatch commands...');
    
    // Subscribe to dispatch channels for all fleet ambulances
    mqttClient?.subscribe('mada/ambulance/+/dispatch', (err) => {
      if (err) console.error('MQTT dispatch subscription error:', err);
    });
  });

  mqttClient.on('message', (topic, message) => {
    try {
      const topicParts = topic.split('/');
      const code = topicParts[2];
      const payload = JSON.parse(message.toString());

      const ambulance = fleet.find((amb) => amb.code === code);
      if (!ambulance) {
        console.error(`Received dispatch for unknown vehicle code: ${code}`);
        return;
      }

      if (ambulance.status === 'MAINTENANCE') {
        console.warn(`Ambulance ${code} is in MAINTENANCE. Ignoring dispatch.`);
        return;
      }

      console.log(`[Simulator] Ambulance ${code} received dispatch to coordinates [${payload.lat}, ${payload.lng}]`);
      
      // Update vehicle navigation targets
      ambulance.status = 'DISPATCHED';
      ambulance.targetLat = Number(payload.lat);
      ambulance.targetLng = Number(payload.lng);
      ambulance.targetIncidentId = Number(payload.incidentId);
      ambulance.sirenActive = true;
      ambulance.speed = 85.0; // start moving

      // Publish status update immediately over MQTT
      publishStatus(ambulance);

    } catch (e: any) {
      console.error('Simulator error parsing MQTT dispatch message:', e);
    }
  });

  // Start coordinate physics update loop (1 second ticks)
  setInterval(tickSimulation, 1000);
}

// Function to publish status updates over MQTT
function publishStatus(amb: SimulatedAmbulance) {
  if (!mqttClient || !mqttClient.connected) return;

  const topic = `mada/ambulance/${amb.code}/status`;
  const payload = {
    status: amb.status,
    sirenActive: amb.sirenActive,
    fuel: amb.fuel,
  };

  mqttClient.publish(topic, JSON.stringify(payload), { qos: 1 });
}

// Coordinate movement physics tick
function tickSimulation() {
  fleet.forEach((amb) => {
    // 1. Movement Calculations
    if (amb.status === 'DISPATCHED' && amb.targetLat !== null && amb.targetLng !== null) {
      const dLat = amb.targetLat - amb.lat;
      const dLng = amb.targetLng - amb.lng;
      const distance = Math.sqrt(dLat * dLat + dLng * dLng);

      // Speed of step (approx ~80km/h scale in our map system coordinates)
      const stepSize = 0.00035;

      if (distance <= stepSize) {
        // Vehicle arrived on scene
        amb.lat = amb.targetLat;
        amb.lng = amb.targetLng;
        amb.status = 'ON_SCENE';
        amb.speed = 0.0;
        amb.targetLat = null;
        amb.targetLng = null;
        
        console.log(`[Simulator] Ambulance ${amb.code} arrived at Incident #${amb.targetIncidentId}`);
        
        // Notify broker over MQTT of arrival
        publishStatus(amb);
      } else {
        // Step vehicle location along straight-line vector
        amb.lat += (dLat / distance) * stepSize;
        amb.lng += (dLng / distance) * stepSize;
        
        // Vary speed randomly to simulate traffic variations
        amb.speed = Math.floor(Math.random() * 35) + 75; // 75 to 110 km/h

        // Fuel Consumption logic
        amb.fuelTickCounter += 1;
        if (amb.fuelTickCounter >= 10) { // Every 10 seconds of active driving
          amb.fuel = Math.max(0, amb.fuel - 1);
          amb.fuelTickCounter = 0;
          
          if (amb.fuel === 10) {
            console.warn(`[Simulator WARNING] Ambulance ${amb.code} fuel is running critically low: ${amb.fuel}%`);
          }
        }
      }
    } else if (amb.status === 'AVAILABLE') {
      // Vehicle is stationary, siren off
      amb.speed = 0.0;
      amb.sirenActive = false;
      amb.targetIncidentId = null;
    }

    // 2. High-Frequency GPS Tracking Streamed over UDP Datagrams
    // Format: AMB_CODE,LATITUDE,LONGITUDE,SPEED,FUEL
    const payload = `${amb.code},${amb.lat.toFixed(6)},${amb.lng.toFixed(6)},${Math.round(amb.speed)},${amb.fuel}`;
    const buffer = Buffer.from(payload);

    udpClient.send(buffer, 0, buffer.length, UDP_PORT, UDP_HOST, (err) => {
      if (err) {
        // Fail silently or print error once to avoid flooding stdout
        console.error(`UDP tracking broadcast failed for ${amb.code}:`, err.message);
      }
    });
  });
}

// Handle termination elegantly
process.on('SIGTERM', () => {
  console.log('Stopping fleet simulator...');
  udpClient.close();
  mqttClient?.end();
});

startSimulator();

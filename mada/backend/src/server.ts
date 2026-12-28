import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dgram from 'dgram';
import { prisma } from './db/prisma';
import { initMQTT, publishDispatch, registerAmbulanceUpdateListener } from './mqtt';
import { initRabbitMQ, publishReportJob } from './rabbit';

const app = express();
const PORT = process.env.PORT || 3001;
const UDP_PORT = Number(process.env.UDP_PORT) || 41234;

app.use(cors());
app.use(express.json());

// QA Mock Chaos Configuration
export const qaChaosConfig = {
  dbDelayMs: 0,
  dbErrorActive: false,
  mqErrorActive: false,
};

// Middleware to inject QA Mock Errors
const qaChaosMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  if (qaChaosConfig.dbDelayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, qaChaosConfig.dbDelayMs));
  }
  
  if (qaChaosConfig.dbErrorActive && !req.path.startsWith('/api/qa')) {
    await prisma.systemLog.create({
      data: {
        source: 'REST_API',
        level: 'ERROR',
        message: `Simulated Database Failure blocked request: ${req.method} ${req.path}`,
      },
    }).catch(() => {});
    return res.status(500).json({ error: 'Database connection failed. [Simulated QA Error]' });
  }
  
  next();
};

app.use(qaChaosMiddleware);

// SSE Client Hub for real-time map/fleet updates
let sseClients: Response[] = [];

const broadcastEvent = (eventType: string, data: any) => {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  sseClients.forEach((client) => client.write(payload));
};

// Register MQTT update callback to notify frontend clients
registerAmbulanceUpdateListener(() => {
  // Whenever telemetry/status updates via MQTT, broadcast fleet refresh to frontend
  prisma.ambulance.findMany().then((fleet) => {
    broadcastEvent('fleet_update', fleet);
  }).catch(() => {});
});

// SSE Endpoint
app.get('/api/events', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });
  
  sseClients.push(res);
  console.log(`SSE client connected. Total clients: ${sseClients.length}`);

  // Send initial data
  Promise.all([
    prisma.ambulance.findMany(),
    prisma.incident.findMany(),
  ]).then(([fleet, incidents]) => {
    res.write(`event: init\ndata: ${JSON.stringify({ fleet, incidents })}\n\n`);
  }).catch(() => {});

  req.on('close', () => {
    sseClients = sseClients.filter((client) => client !== res);
    console.log(`SSE client disconnected. Total clients: ${sseClients.length}`);
  });
});

// ---------------- REST API ENDPOINTS ----------------

// Get all fleet assets
app.get('/api/ambulances', async (req: Request, res: Response) => {
  try {
    const fleet = await prisma.ambulance.findMany({
      orderBy: { code: 'asc' },
    });
    res.json(fleet);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve ambulances.' });
  }
});

// Get all incidents
app.get('/api/incidents', async (req: Request, res: Response) => {
  try {
    const incidents = await prisma.incident.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(incidents);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve incidents.' });
  }
});

// Create a new incident
app.post('/api/incidents', async (req: Request, res: Response) => {
  const { title, description, priority, lat, lng } = req.body;

  if (!title || !priority || lat === undefined || lng === undefined) {
    return res.status(400).json({ error: 'Missing required fields (title, priority, lat, lng).' });
  }

  try {
    const incident = await prisma.incident.create({
      data: {
        title,
        description: description || '',
        priority,
        status: 'REPORTED',
        lat: Number(lat),
        lng: Number(lng),
      },
    });

    await prisma.systemLog.create({
      data: {
        source: 'REST_API',
        level: 'INFO',
        message: `New Incident #${incident.id} [${priority}] reported: ${title}`,
      },
    });

    broadcastEvent('incident_created', incident);
    res.status(201).json(incident);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create incident.' });
  }
});

// Dispatch an ambulance to an incident
app.post('/api/dispatch', async (req: Request, res: Response) => {
  const { ambulanceCode, incidentId } = req.body;

  if (!ambulanceCode || !incidentId) {
    return res.status(400).json({ error: 'Missing required fields (ambulanceCode, incidentId).' });
  }

  try {
    const ambulance = await prisma.ambulance.findUnique({
      where: { code: ambulanceCode },
    });

    const incident = await prisma.incident.findUnique({
      where: { id: Number(incidentId) },
    });

    if (!ambulance) {
      return res.status(404).json({ error: `Ambulance ${ambulanceCode} not found.` });
    }

    if (!incident) {
      return res.status(404).json({ error: `Incident #${incidentId} not found.` });
    }

    if (ambulance.status === 'MAINTENANCE') {
      return res.status(400).json({ error: `Ambulance ${ambulanceCode} is currently in maintenance and cannot be dispatched.` });
    }

    // 1. Update Ambulance Status
    const updatedAmbulance = await prisma.ambulance.update({
      where: { code: ambulanceCode },
      data: { status: 'DISPATCHED' },
    });

    // 2. Update Incident status and link ambulance
    const updatedIncident = await prisma.incident.update({
      where: { id: Number(incidentId) },
      data: { status: 'DISPATCHED', ambulanceCode },
    });

    // 3. Publish dispatch destination to vehicle via MQTT
    const mqttPublished = await publishDispatch(ambulanceCode, incident.lat, incident.lng, incident.id);

    await prisma.systemLog.create({
      data: {
        source: 'REST_API',
        level: 'INFO',
        message: `Ambulance ${ambulanceCode} dispatched to Incident #${incidentId} (${incident.title}). MQTT Dispatch trigger=${mqttPublished}`,
      },
    });

    // Notify UI clients
    broadcastEvent('fleet_update', await prisma.ambulance.findMany());
    broadcastEvent('incident_updated', updatedIncident);

    res.json({
      success: true,
      ambulance: updatedAmbulance,
      incident: updatedIncident,
      mqttDispatched: mqttPublished,
    });
  } catch (error: any) {
    console.error('Dispatch error:', error);
    res.status(500).json({ error: `Dispatch operation failed: ${error.message}` });
  }
});

// Resolve an incident and trigger background RabbitMQ report
app.post('/api/incidents/:id/resolve', async (req: Request, res: Response) => {
  const incidentId = Number(req.params.id);

  try {
    const incident = await prisma.incident.findUnique({
      where: { id: incidentId },
    });

    if (!incident) {
      return res.status(404).json({ error: `Incident #${incidentId} not found.` });
    }

    if (incident.status === 'RESOLVED') {
      return res.status(400).json({ error: `Incident #${incidentId} is already resolved.` });
    }

    const assignedAmbulanceCode = incident.ambulanceCode;

    // 1. Update Incident
    const resolvedIncident = await prisma.incident.update({
      where: { id: incidentId },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
      },
    });

    // 2. Free assigned ambulance if any
    let updatedAmbulance = null;
    if (assignedAmbulanceCode) {
      updatedAmbulance = await prisma.ambulance.update({
        where: { code: assignedAmbulanceCode },
        data: { status: 'AVAILABLE', speed: 0 },
      });
    }

    // 3. Create a RabbitMQ report compilation job
    const jobId = `JOB-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    
    await prisma.reportJob.create({
      data: {
        id: jobId,
        incidentId: incidentId,
        status: 'PENDING',
      },
    });

    let rabbitPublished = false;
    if (qaChaosConfig.mqErrorActive) {
      // Simulate RabbitMQ outage
      await prisma.reportJob.update({
        where: { id: jobId },
        data: { status: 'FAILED', summary: 'Error: RabbitMQ Broker connection timeout.' },
      });
      await prisma.systemLog.create({
        data: {
          source: 'REST_API',
          level: 'ERROR',
          message: `Simulated RabbitMQ outage: Report job ${jobId} immediately marked FAILED.`,
        },
      });
    } else {
      rabbitPublished = await publishReportJob(jobId, incidentId);
    }

    await prisma.systemLog.create({
      data: {
        source: 'REST_API',
        level: 'INFO',
        message: `Incident #${incidentId} resolved. Ambulance ${assignedAmbulanceCode || 'None'} set to AVAILABLE. Created report job ${jobId}.`,
      },
    });

    broadcastEvent('incident_updated', resolvedIncident);
    if (updatedAmbulance) {
      broadcastEvent('fleet_update', await prisma.ambulance.findMany());
    }
    broadcastEvent('report_job_status', { jobId, status: qaChaosConfig.mqErrorActive ? 'FAILED' : 'PENDING' });

    res.json({
      success: true,
      incident: resolvedIncident,
      ambulance: updatedAmbulance,
      jobId,
      rabbitPublished,
    });
  } catch (error: any) {
    res.status(500).json({ error: `Resolution failed: ${error.message}` });
  }
});

// Get all reports
app.get('/api/reports', async (req: Request, res: Response) => {
  try {
    const reports = await prisma.reportJob.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve reports.' });
  }
});

// Get all system logs
app.get('/api/logs', async (req: Request, res: Response) => {
  try {
    const logs = await prisma.systemLog.findMany({
      orderBy: { timestamp: 'desc' },
      take: 100, // Limit to recent 100 logs
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve logs.' });
  }
});

// ---------------- QA UTILITIES (CHAOS & SEEDING) ----------------

// Toggle mock error configuration
app.post('/api/qa/mock-error', async (req: Request, res: Response) => {
  const { dbDelayMs, dbErrorActive, mqErrorActive } = req.body;

  if (dbDelayMs !== undefined) qaChaosConfig.dbDelayMs = Number(dbDelayMs);
  if (dbErrorActive !== undefined) qaChaosConfig.dbErrorActive = Boolean(dbErrorActive);
  if (mqErrorActive !== undefined) qaChaosConfig.mqErrorActive = Boolean(mqErrorActive);

  console.log('Updated QA Chaos Config:', qaChaosConfig);
  
  await prisma.systemLog.create({
    data: {
      source: 'REST_API',
      level: 'WARN',
      message: `QA configuration updated: dbDelayMs=${qaChaosConfig.dbDelayMs}, dbErrorActive=${qaChaosConfig.dbErrorActive}, mqErrorActive=${qaChaosConfig.mqErrorActive}`,
    },
  }).catch(() => {});

  res.json({
    success: true,
    config: qaChaosConfig,
  });
});

// Reset database (for test isolation)
app.post('/api/qa/reset', async (req: Request, res: Response) => {
  try {
    console.log('QA Reset triggered...');
    // Simple inline seed logic
    await prisma.systemLog.deleteMany({});
    await prisma.reportJob.deleteMany({});
    await prisma.incident.deleteMany({});
    await prisma.ambulance.deleteMany({});

    // Reset chaos
    qaChaosConfig.dbDelayMs = 0;
    qaChaosConfig.dbErrorActive = false;
    qaChaosConfig.mqErrorActive = false;

    const ambulances = [
      { code: 'AMB-101', type: 'BASIC', status: 'AVAILABLE', lat: 32.0853, lng: 34.7818, speed: 0, fuel: 95, sirenActive: false },
      { code: 'AMB-102', type: 'ICU', status: 'AVAILABLE', lat: 32.0740, lng: 34.7750, speed: 0, fuel: 100, sirenActive: false },
      { code: 'AMB-103', type: 'BASIC', status: 'MAINTENANCE', lat: 32.0560, lng: 34.7620, speed: 0, fuel: 42, sirenActive: false },
      { code: 'AMB-104', type: 'MEDIC_CYCLE', status: 'AVAILABLE', lat: 32.0890, lng: 34.7950, speed: 0, fuel: 85, sirenActive: false },
      { code: 'AMB-105', type: 'ICU', status: 'AVAILABLE', lat: 32.0620, lng: 34.7720, speed: 0, fuel: 98, sirenActive: false },
    ];

    for (const amb of ambulances) {
      await prisma.ambulance.create({ data: amb });
    }

    const incident = await prisma.incident.create({
      data: {
        title: 'Cardiac Emergency',
        description: '65-year-old male presenting with chest pain at Dizengoff Square.',
        priority: 'HIGH',
        status: 'REPORTED',
        lat: 32.0778,
        lng: 34.7743,
      },
    });

    await prisma.systemLog.create({
      data: {
        source: 'REST_API',
        level: 'INFO',
        message: 'System database state has been clean-reset via QA endpoints.',
      },
    });

    // Notify UI
    broadcastEvent('init', {
      fleet: await prisma.ambulance.findMany(),
      incidents: await prisma.incident.findMany(),
    });

    res.json({ success: true, message: 'Database reset successfully.', baseIncident: incident });
  } catch (error: any) {
    res.status(500).json({ error: `Database reset failed: ${error.message}` });
  }
});


// ---------------- UDP AVL GPS SOCKET RECEIVER ----------------

const udpServer = dgram.createSocket('udp4');

udpServer.on('message', async (msg, rinfo) => {
  const packet = msg.toString().trim();
  
  // Format expectation: AMB_CODE,LATITUDE,LONGITUDE,SPEED,FUEL
  // Example: AMB-101,32.0853,34.7818,85,92
  const parts = packet.split(',');
  if (parts.length < 5) {
    console.error(`Malformed UDP Telemetry packet from ${rinfo.address}: ${packet}`);
    await prisma.systemLog.create({
      data: {
        source: 'UDP_AVL',
        level: 'WARN',
        message: `Malformed telemetry datagram ignored: "${packet}"`,
      },
    }).catch(() => {});
    return;
  }

  const [code, latStr, lngStr, speedStr, fuelStr] = parts;
  const lat = Number(latStr);
  const lng = Number(lngStr);
  const speed = Number(speedStr);
  const fuel = Number(fuelStr);

  if (isNaN(lat) || isNaN(lng) || isNaN(speed) || isNaN(fuel)) {
    return;
  }

  try {
    // Update vehicle coordinates in database
    const updatedAmbulance = await prisma.ambulance.update({
      where: { code },
      data: {
        lat,
        lng,
        speed,
        fuel,
      },
    });

    // Log high-speed warnings or fuel alerts to showcase backend logic testing
    if (speed > 130) {
      await prisma.systemLog.create({
        data: {
          source: 'UDP_AVL',
          level: 'WARN',
          message: `SPEED ALERT: Ambulance ${code} clocked travelling at ${speed} km/h (GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        },
      });
    }

    if (fuel < 15) {
      await prisma.systemLog.create({
        data: {
          source: 'UDP_AVL',
          level: 'ERROR',
          message: `CRITICAL FUEL ALERT: Ambulance ${code} has only ${fuel}% fuel remaining!`,
        },
      });
    }

    // Broadcast coordinate shift to frontend clients
    const fleet = await prisma.ambulance.findMany();
    broadcastEvent('fleet_update', fleet);

  } catch (error: any) {
    // If vehicle doesn't exist, log it
    console.error(`UDP Telemetry error for code ${code}:`, error.message);
  }
});

udpServer.on('error', (err) => {
  console.error('UDP socket error:', err);
});

// ---------------- SERVICE INITIALIZATION ----------------

async function startServers() {
  // Connect to PG
  await prisma.$connect().catch((err) => {
    console.error('Database connection critical failure:', err);
    process.exit(1);
  });
  console.log('Connected to PostgreSQL database.');

  // Connect to Brokers
  await initMQTT();
  await initRabbitMQ();

  // Bind REST Express Server
  app.listen(PORT, () => {
    console.log(`REST Express server running on port ${PORT}`);
  });

  // Bind UDP Socket Server
  udpServer.bind(UDP_PORT, () => {
    console.log(`UDP AVL tracking server listening on port ${UDP_PORT}`);
  });
}

startServers().catch((err) => {
  console.error('Startup critical error:', err);
});

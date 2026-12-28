import amqp from 'amqplib';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
const QUEUE_NAME = 'dispatch_reports_queue';

async function startWorker() {
  let connection: any = null;
  let channel: any = null;
  let retries = 5;

  // 1. Connect to PostgreSQL
  await prisma.$connect().catch((err) => {
    console.error('Worker failed to connect to PostgreSQL database:', err);
    process.exit(1);
  });
  console.log('Worker connected to PostgreSQL.');

  // 2. Connect to RabbitMQ with retry
  while (retries) {
    try {
      console.log(`Worker connecting to RabbitMQ at ${RABBITMQ_URL}...`);
      connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();
      await channel.assertQueue(QUEUE_NAME, { durable: true });
      console.log('Worker connected to RabbitMQ and reports queue is asserted.');
      break;
    } catch (err) {
      retries -= 1;
      console.error(`RabbitMQ connection failed. Retries left: ${retries}. Retrying in 5 seconds...`);
      await new Promise((res) => setTimeout(res, 5000));
    }
  }

  if (!channel) {
    console.error('Worker failed to establish RabbitMQ connection. Exiting...');
    process.exit(1);
  }

  // 3. Process jobs
  channel.prefetch(1); // Process one message at a time
  console.log('Worker waiting for dispatch report requests...');

  channel.consume(QUEUE_NAME, async (msg: any) => {
    if (!msg) return;

    let jobId = 'UNKNOWN';
    let incidentId = 0;

    try {
      const payload = JSON.parse(msg.content.toString());
      jobId = payload.jobId;
      incidentId = Number(payload.incidentId);

      console.log(`[Worker] Received report job ${jobId} for Incident #${incidentId}`);

      // Update status to PROCESSING
      await prisma.reportJob.update({
        where: { id: jobId },
        data: { status: 'PROCESSING' },
      });

      await prisma.systemLog.create({
        data: {
          source: 'RABBITMQ_WORKER',
          level: 'INFO',
          message: `Worker began processing report compilation for Job ${jobId}`,
        },
      });

      // Simulate heavy processing (analyzing logs, computing route details, generating PDF/doc)
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Fetch Incident and assigned ambulance details
      const incident = await prisma.incident.findUnique({
        where: { id: incidentId },
      });

      if (!incident) {
        throw new Error(`Incident #${incidentId} not found in database.`);
      }

      // Calculate mock metrics
      const durationMs = incident.resolvedAt
        ? incident.resolvedAt.getTime() - incident.createdAt.getTime()
        : 1800000; // default 30 mins
      const durationMins = Math.round(durationMs / 60000);
      const responseTimeMins = Math.floor(Math.random() * 8) + 3; // 3 to 10 mins
      const distanceKm = (Math.random() * 8 + 2).toFixed(2); // 2 to 10 km
      const fuelUsed = Math.floor(Math.random() * 10) + 5; // 5% to 15%

      // Build premium JSON/Markdown summary
      const summaryObject = {
        meta: {
          compiledAt: new Date().toISOString(),
          incidentTitle: incident.title,
          severity: incident.priority,
          ambulanceCode: incident.ambulanceCode || 'None Assigned',
        },
        metrics: {
          totalDurationMinutes: durationMins,
          responseTimeMinutes: responseTimeMins,
          distanceTravelledKm: Number(distanceKm),
          fuelConsumedPercent: fuelUsed,
        },
        narrative: `Emergency Dispatch Report Compiled. Incident #${incidentId} ("${incident.title}") was reported with ${incident.priority} priority. Ambulance ${incident.ambulanceCode || 'N/A'} was dispatched. The crew arrived at coordinates [${incident.lat.toFixed(4)}, ${incident.lng.toFixed(4)}] in approximately ${responseTimeMins} minutes. Total scene duration until resolution was ${durationMins} minutes. The vehicle consumed approximately ${fuelUsed}% fuel, covering a distance of ${distanceKm} km. No crew injuries reported. Incident resolved successfully.`,
      };

      // Save report summary
      await prisma.reportJob.update({
        where: { id: jobId },
        data: {
          status: 'COMPLETED',
          summary: JSON.stringify(summaryObject, null, 2),
          completedAt: new Date(),
        },
      });

      await prisma.systemLog.create({
        data: {
          source: 'RABBITMQ_WORKER',
          level: 'INFO',
          message: `Worker successfully completed report compilation for Job ${jobId}. Saved to DB.`,
        },
      });

      console.log(`[Worker] Successfully completed Job ${jobId}`);

      // Acknowledge the message
      channel.ack(msg);

    } catch (err: any) {
      console.error(`[Worker] Error processing job ${jobId}:`, err);
      
      try {
        await prisma.reportJob.update({
          where: { id: jobId },
          data: {
            status: 'FAILED',
            summary: `Compilation error: ${err.message || err}`,
            completedAt: new Date(),
          },
        });

        await prisma.systemLog.create({
          data: {
            source: 'RABBITMQ_WORKER',
            level: 'ERROR',
            message: `Worker failed report compilation for Job ${jobId}: ${err.message}`,
          },
        });
      } catch (dbErr) {
        console.error('Failed to update DB failure state:', dbErr);
      }

      // Reject and discard (or we could re-queue, but for training, failing it is better to analyze logs)
      channel.reject(msg, false);
    }
  });
}

startWorker().catch((err) => {
  console.error('Worker failed to start:', err);
  process.exit(1);
});

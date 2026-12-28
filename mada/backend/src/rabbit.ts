import amqp from 'amqplib';
import { prisma } from './db/prisma';

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
const QUEUE_NAME = 'dispatch_reports_queue';

let channel: any = null;
let connection: any = null;

// Connect to RabbitMQ with simple retry logic
export async function initRabbitMQ(): Promise<void> {
  let retries = 5;
  while (retries) {
    try {
      console.log(`Connecting to RabbitMQ at ${RABBITMQ_URL}...`);
      connection = await amqp.connect(RABBITMQ_URL);
      channel = await connection.createChannel();
      await channel.assertQueue(QUEUE_NAME, { durable: true });
      
      console.log('Connected to RabbitMQ successfully.');
      
      await prisma.systemLog.create({
        data: {
          source: 'REST_API',
          level: 'INFO',
          message: 'Connected to RabbitMQ and asserted reports queue.',
        },
      });
      return;
    } catch (err) {
      console.error('RabbitMQ connection error:', err);
      retries -= 1;
      console.log(`RabbitMQ connection failed. Retries left: ${retries}. Retrying in 5 seconds...`);
      await new Promise((res) => setTimeout(res, 5000));
    }
  }
  
  await prisma.systemLog.create({
    data: {
      source: 'REST_API',
      level: 'ERROR',
      message: 'Failed to connect to RabbitMQ broker after multiple retries.',
    },
  });
}

// Publish job to queue
export async function publishReportJob(jobId: string, incidentId: number): Promise<boolean> {
  try {
    if (!channel) {
      throw new Error('RabbitMQ channel is not initialized.');
    }
    
    const payload = JSON.stringify({ jobId, incidentId });
    const result = channel.sendToQueue(QUEUE_NAME, Buffer.from(payload), { persistent: true });
    
    if (result) {
      console.log(`Successfully queued report job ${jobId} for incident ${incidentId}`);
      await prisma.systemLog.create({
        data: {
          source: 'REST_API',
          level: 'INFO',
          message: `Queued RabbitMQ report compilation job ${jobId} for incident #${incidentId}`,
        },
      });
      return true;
    }
    return false;
  } catch (error: any) {
    console.error('Failed to publish RabbitMQ report job:', error);
    await prisma.systemLog.create({
      data: {
        source: 'REST_API',
        level: 'ERROR',
        message: `Failed to queue report job: ${error.message || error}`,
      },
    });
    return false;
  }
}

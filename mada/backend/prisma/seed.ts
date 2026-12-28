import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Clear database
  await prisma.systemLog.deleteMany({});
  await prisma.reportJob.deleteMany({});
  await prisma.incident.deleteMany({});
  await prisma.ambulance.deleteMany({});

  console.log('Cleared existing data.');

  // 2. Seed Ambulances
  // Starting positions are around Tel Aviv area
  const ambulances = [
    {
      code: 'AMB-101',
      type: 'BASIC',
      status: 'AVAILABLE',
      lat: 32.0853,
      lng: 34.7818,
      speed: 0.0,
      fuel: 95,
      sirenActive: false,
    },
    {
      code: 'AMB-102',
      type: 'ICU',
      status: 'AVAILABLE',
      lat: 32.0740,
      lng: 34.7750,
      speed: 0.0,
      fuel: 100,
      sirenActive: false,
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
    },
  ];

  for (const amb of ambulances) {
    await prisma.ambulance.create({
      data: amb,
    });
  }
  console.log(`Created ${ambulances.length} ambulances.`);

  // 3. Seed Incidents
  const incidents = [
    {
      title: 'Cardiac Emergency',
      description: '65-year-old male presenting with severe chest pain and radiating numbness in left arm at Dizengoff Square.',
      priority: 'HIGH',
      status: 'REPORTED',
      lat: 32.0778,
      lng: 34.7743,
    },
    {
      title: 'Multi-Vehicle Collision',
      description: 'Major pile-up on Ayalon Highway southbound near Arlozorov interchange. Potential multiple trauma victims.',
      priority: 'CRITICAL',
      status: 'DISPATCHED',
      lat: 32.0830,
      lng: 34.7970,
      ambulanceCode: 'AMB-102',
    },
    {
      title: 'Dehydration & Heatstroke',
      description: 'Beachgoer collapsed on Frishman Beach. Responsive but extremely weak.',
      priority: 'MEDIUM',
      status: 'RESOLVED',
      lat: 32.0790,
      lng: 34.7610,
      resolvedAt: new Date(Date.now() - 3600000), // 1 hour ago
    },
  ];

  for (const inc of incidents) {
    await prisma.incident.create({
      data: inc,
    });
  }
  console.log(`Created ${incidents.length} incidents.`);

  // Set AMB-102 to DISPATCHED
  await prisma.ambulance.update({
    where: { code: 'AMB-102' },
    data: { status: 'DISPATCHED' },
  });

  // 4. Seed initial log
  await prisma.systemLog.create({
    data: {
      source: 'REST_API',
      level: 'INFO',
      message: 'MADA Emergency Database seeded successfully with fleet assets.',
    },
  });

  console.log('Database seeding complete!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

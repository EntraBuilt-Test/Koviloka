/**
 * Seed script.
 * - Always: service categories + the first super admin.
 * - Development only: one clearly labelled DEMO temple with deities and services.
 *   Demo data is never created when NODE_ENV=production.
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const CATEGORIES = [
  ['archanai', 'Archanai'],
  ['special-archanai', 'Special Archanai'],
  ['abhishekam', 'Abhishekam'],
  ['special-pooja', 'Special Pooja'],
  ['homam', 'Homam'],
  ['festival-pooja', 'Festival Pooja'],
  ['vehicle-rituals', 'Vehicle Rituals'],
  ['property-rituals', 'Property Rituals'],
  ['business-rituals', 'Business Rituals'],
] as const;

async function main() {
  for (const [i, [slug, name]] of CATEGORIES.entries()) {
    await prisma.serviceCategory.upsert({ where: { slug }, update: { name, sortOrder: i }, create: { slug, name, sortOrder: i } });
  }

  const email = (process.env.SEED_SUPERADMIN_EMAIL ?? 'salvin@entraiot.com').toLowerCase();
  const password = process.env.SEED_SUPERADMIN_PASSWORD;
  if (!password) throw new Error('Set SEED_SUPERADMIN_PASSWORD in apps/api/.env');

  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      fullName: 'Salvin Jones',
      passwordHash: await bcrypt.hash(password, 12),
      emailVerifiedAt: new Date(),
      roles: { create: [{ role: 'SUPER_ADMIN' }, { role: 'DEVOTEE' }] },
    },
  });
  console.log(`Super admin ready: ${admin.email}`);

  // Demo temple is skipped in production unless SEED_DEMO_DATA=true (for a preview site only).
  if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO_DATA !== 'true') return;

  // ---------------- DEMO DATA (development only) ----------------
  const cat = Object.fromEntries((await prisma.serviceCategory.findMany()).map((c) => [c.slug, c.id]));

  const temple = await prisma.temple.upsert({
    where: { slug: 'demo-temple-thanjavur' },
    update: {},
    create: {
      slug: 'demo-temple-thanjavur',
      name: 'Koviloka Demo Temple (DEMO DATA)',
      description: 'Fictional temple used only for development and testing. Not a real partner temple.',
      tradition: 'Saiva',
      addressLine: 'Demo Street',
      city: 'Thanjavur',
      state: 'Tamil Nadu',
      country: 'IN',
      languages: ['ta', 'en'],
      status: 'APPROVED',
      verifiedAt: new Date(),
      fulfilmentMode: 'HYBRID',
      allowsPhotography: true,
      allowsVideoRecording: true,
      offersLiveDarshan: false,
      authorizationDocUrl: 'https://example.com/demo-authorisation.pdf',
      openingHours: { daily: '06:00–12:00, 16:00–20:30' },
    },
  });

  await prisma.userRole.upsert({
    where: { userId_role_templeId: { userId: admin.id, role: 'TEMPLE_ADMIN', templeId: temple.id } },
    update: {},
    create: { userId: admin.id, role: 'TEMPLE_ADMIN', templeId: temple.id },
  });

  const main = await prisma.deity.upsert({
    where: { templeId_name: { templeId: temple.id, name: 'Lord Shiva' } },
    update: {},
    create: { templeId: temple.id, name: 'Lord Shiva', localName: 'சிவன்', isMain: true },
  });
  await prisma.deity.upsert({
    where: { templeId_name: { templeId: temple.id, name: 'Goddess Parvati' } },
    update: {},
    create: { templeId: temple.id, name: 'Goddess Parvati', localName: 'பார்வதி', sortOrder: 1 },
  });

  const existing = await prisma.templeService.count({ where: { templeId: temple.id } });
  if (existing === 0) {
    await prisma.templeService.create({
      data: {
        templeId: temple.id,
        deityId: main.id,
        categoryId: cat['archanai'],
        name: 'Archanai (DEMO)',
        description: 'Archanai performed in the name of the devotee or family member.',
        allowedEntityKinds: ['PERSON'],
        priceMinor: 10100,
        darshanLevel: 'RECORDED',
        requirements: {
          create: [
            { field: 'FULL_NAME', label: 'Name', sortOrder: 0 },
            { field: 'NAKSHATRA', label: 'Nakshatra (birth star)', sortOrder: 1 },
            { field: 'RASI', label: 'Rasi', isRequired: false, sortOrder: 2 },
          ],
        },
      },
    });
    await prisma.templeService.create({
      data: {
        templeId: temple.id,
        categoryId: cat['vehicle-rituals'],
        name: 'Vahana Pooja (DEMO)',
        description: 'Blessing for a newly purchased vehicle.',
        allowedEntityKinds: ['VEHICLE'],
        priceMinor: 50100,
        durationMinutes: 30,
        dailyCapacity: 10,
        requirements: {
          create: [
            { field: 'VEHICLE_REGISTRATION', label: 'Registration number', isRequired: false, appliesTo: ['VEHICLE'], sortOrder: 0 },
            { field: 'PRAYER_INTENTION', label: 'Prayer intention', isRequired: false, appliesTo: ['VEHICLE'], sortOrder: 1 },
          ],
        },
      },
    });
  }
  // Demo prasadam, live darshan schedule and a demo fee agreement (all clearly DEMO)
  await prisma.temple.update({ where: { id: temple.id }, data: { offersLiveDarshan: true, donationsEnabled: true } });
  if ((await prisma.prasadamItem.count({ where: { templeId: temple.id } })) === 0) {
    await prisma.prasadamItem.createMany({
      data: [
        { templeId: temple.id, name: 'Vibhuti & kumkum packet (DEMO)', description: 'Blessed after your Archanai.', priceMinor: 5000 },
        { templeId: temple.id, name: 'Panchamirtham jar (DEMO)', description: 'Within India only.', priceMinor: 25000 },
      ],
    });
  }
  if ((await prisma.darshanSession.count({ where: { templeId: temple.id } })) === 0) {
    const d = new Date(Date.now() + 2 * 86_400_000);
    d.setUTCHours(0, 30, 0, 0); // 06:00 IST
    await prisma.darshanSession.create({ data: { templeId: temple.id, title: 'Morning Kala Sandhi pooja (DEMO)', scheduledAt: d } });
  }
  if ((await prisma.commercialAgreement.count({ where: { templeId: temple.id } })) === 0) {
    await prisma.commercialAgreement.create({
      data: { templeId: temple.id, type: 'PERCENTAGE', percentBps: 1000, priestShareBps: 1000, donationFeeBps: 300, validFrom: new Date('2026-01-01') },
    });
  }

  // Demo slots: next 30 days, three times a day, for every demo service
  const services = await prisma.templeService.findMany({ where: { templeId: temple.id } });
  const start = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
  const slotRows = [];
  for (const svc of services) {
    for (let i = 1; i <= 30; i++) {
      const date = new Date(start.getTime() + i * 86_400_000);
      for (const startTime of ['06:30', '10:00', '17:30']) {
        slotRows.push({ templeId: temple.id, serviceId: svc.id, date, startTime, capacity: Math.max(1, Math.floor(svc.dailyCapacity / 3)) });
      }
    }
  }
  const made = await prisma.serviceSlot.createMany({ data: slotRows, skipDuplicates: true });
  console.log(`Demo temple ready: ${temple.name} (${made.count} new demo slots)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

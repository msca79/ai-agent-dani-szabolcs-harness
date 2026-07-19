import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookupCityCoordinates } from '../lib/geocoding-reference.js';
import { prisma } from './client.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_FILE = path.resolve(__dirname, '../../docs/seed-customers.json');

interface SeedCustomer {
  name: string;
  budget: number;
  location: { city: string; countryCode: string };
  note: string;
}

async function seed(): Promise<void> {
  const raw = await readFile(SEED_FILE, 'utf-8');
  const customers: SeedCustomer[] = JSON.parse(raw);

  for (const customer of customers) {
    const coordinates = lookupCityCoordinates(customer.location.city);

    if (!coordinates) {
      console.warn(`[seed] no geocoding match for city: ${customer.location.city}`);
    }

    await prisma.customer.upsert({
      where: { name: customer.name },
      create: {
        name: customer.name,
        telepules: customer.location.city,
        budget: customer.budget,
        note: customer.note,
        lat: coordinates?.lat ?? null,
        lon: coordinates?.lon ?? null,
      },
      update: {
        telepules: customer.location.city,
        budget: customer.budget,
        note: customer.note,
        lat: coordinates?.lat ?? null,
        lon: coordinates?.lon ?? null,
      },
    });
  }

  console.log(`[seed] processed ${customers.length} customers`);
}

seed()
  .catch((error) => {
    console.error('[seed] failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

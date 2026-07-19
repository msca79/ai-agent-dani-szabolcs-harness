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

export function isValidSeedCustomer(value: unknown): value is SeedCustomer {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  const location = record.location as Record<string, unknown> | undefined;
  return (
    typeof record.name === 'string' &&
    record.name.length > 0 &&
    typeof location?.city === 'string' &&
    location.city.length > 0
  );
}

export function findDuplicateNames(customers: Pick<SeedCustomer, 'name'>[]): string[] {
  const seenNames = new Set<string>();
  const duplicates = new Set<string>();
  for (const customer of customers) {
    if (seenNames.has(customer.name)) {
      duplicates.add(customer.name);
    }
    seenNames.add(customer.name);
  }
  return [...duplicates];
}

function warnDuplicateNames(customers: SeedCustomer[]): void {
  for (const name of findDuplicateNames(customers)) {
    console.warn(`[seed] duplicate name "${name}" in seed file -- last occurrence wins (AD-5 natural key)`);
  }
}

async function seed(): Promise<void> {
  const raw = await readFile(SEED_FILE, 'utf-8');
  const parsed: unknown[] = JSON.parse(raw);

  const customers = parsed.filter((entry): entry is SeedCustomer => {
    if (isValidSeedCustomer(entry)) return true;
    console.warn('[seed] skipping malformed seed entry (missing name or location.city):', entry);
    return false;
  });

  warnDuplicateNames(customers);

  let processed = 0;
  let failed = 0;

  for (const customer of customers) {
    const coordinates = lookupCityCoordinates(customer.location.city);

    if (!coordinates) {
      console.warn(`[seed] no geocoding match for city: ${customer.location.city}`);
    }

    try {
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
      processed += 1;
    } catch (error) {
      failed += 1;
      console.error(`[seed] failed to upsert customer "${customer.name}":`, error);
    }
  }

  console.log(`[seed] processed ${processed} customers${failed > 0 ? `, ${failed} failed` : ''}`);
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);

if (isMainModule) {
  seed()
    .catch((error) => {
      console.error('[seed] failed:', error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

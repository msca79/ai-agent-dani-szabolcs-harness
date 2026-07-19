import { prisma } from '../src/lib/prisma';
import { lookup } from '../src/lib/geo-reference';
import seedCustomers from '../seed-data/seed-customers.json';

interface SeedCustomer {
  name: string;
  budget: number;
  location: { city: string; countryCode: string };
  note: string;
}

async function main() {
  const customers = seedCustomers as SeedCustomer[];

  for (const customer of customers) {
    const coordinates = lookup(customer.location.city);
    if (!coordinates) {
      console.warn(
        `No geocoding reference for "${customer.location.city}" (customer: ${customer.name}); storing null lat/lon.`
      );
    }

    await prisma.customer.upsert({
      where: { name: customer.name },
      create: {
        name: customer.name,
        telepules: customer.location.city,
        lat: coordinates?.lat ?? null,
        lon: coordinates?.lon ?? null,
        budget: customer.budget,
        note: customer.note,
      },
      update: {
        telepules: customer.location.city,
        lat: coordinates?.lat ?? null,
        lon: coordinates?.lon ?? null,
        budget: customer.budget,
        note: customer.note,
      },
    });
  }

  console.log(`Seeded ${customers.length} customers.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

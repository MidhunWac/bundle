import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const shop = "dev-store.myshopify.com";

  // Clean existing data
  await prisma.bundleItem.deleteMany();
  await prisma.bundle.deleteMany();

  // Bundle 1: Winter Sports Bundle (active, percentage discount)
  const bundle1 = await prisma.bundle.create({
    data: {
      shop,
      title: "Winter Sports Bundle",
      discountType: "PERCENTAGE",
      discountValue: 15,
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
      totalCostPrice: 180,
      totalSellingPrice: 350,
      soldCount: 42,
      remainingCount: 58,
      items: {
        create: [
          {
            productId: "gid://shopify/Product/1",
            variantId: "gid://shopify/ProductVariant/1",
            title: "Red Snowboard",
            variantTitle: "Default Title",
            imageSrc: "",
            quantity: 1,
            costPrice: 120,
            sellingPrice: 200,
          },
          {
            productId: "gid://shopify/Product/2",
            variantId: "gid://shopify/ProductVariant/2",
            title: "Snowboard Boots",
            variantTitle: "Size 10",
            imageSrc: "",
            quantity: 1,
            costPrice: 60,
            sellingPrice: 150,
          },
        ],
      },
    },
  });

  // Bundle 2: Summer Beach Bundle (active, fixed discount)
  const bundle2 = await prisma.bundle.create({
    data: {
      shop,
      title: "Summer Beach Bundle",
      discountType: "FIXED_AMOUNT",
      discountValue: 25,
      startDate: new Date("2026-03-01"),
      endDate: new Date("2026-09-30"),
      totalCostPrice: 45,
      totalSellingPrice: 95,
      soldCount: 128,
      remainingCount: 72,
      items: {
        create: [
          {
            productId: "gid://shopify/Product/3",
            variantId: "gid://shopify/ProductVariant/3",
            title: "Beach Towel",
            variantTitle: "Blue",
            imageSrc: "",
            quantity: 2,
            costPrice: 10,
            sellingPrice: 25,
          },
          {
            productId: "gid://shopify/Product/4",
            variantId: "gid://shopify/ProductVariant/4",
            title: "Sunglasses",
            variantTitle: "Default Title",
            imageSrc: "",
            quantity: 1,
            costPrice: 15,
            sellingPrice: 45,
          },
        ],
      },
    },
  });

  // Bundle 3: Expired bundle
  const bundle3 = await prisma.bundle.create({
    data: {
      shop,
      title: "Holiday Special Bundle",
      discountType: "PERCENTAGE",
      discountValue: 20,
      startDate: new Date("2025-12-01"),
      endDate: new Date("2025-12-31"),
      totalCostPrice: 100,
      totalSellingPrice: 200,
      soldCount: 85,
      remainingCount: 0,
      items: {
        create: [
          {
            productId: "gid://shopify/Product/5",
            variantId: "gid://shopify/ProductVariant/5",
            title: "Gift Box Set",
            variantTitle: "Large",
            imageSrc: "",
            quantity: 1,
            costPrice: 50,
            sellingPrice: 100,
          },
          {
            productId: "gid://shopify/Product/6",
            variantId: "gid://shopify/ProductVariant/6",
            title: "Holiday Candle",
            variantTitle: "Cinnamon",
            imageSrc: "",
            quantity: 2,
            costPrice: 25,
            sellingPrice: 50,
          },
        ],
      },
    },
  });

  console.log("Seed data created:");
  console.log(`  - ${bundle1.title} (id: ${bundle1.id})`);
  console.log(`  - ${bundle2.title} (id: ${bundle2.id})`);
  console.log(`  - ${bundle3.title} (id: ${bundle3.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import prisma from "../db.server";
import type { Bundle, BundleItem } from "@prisma/client";
import {
  calculateTotalCostPrice,
  calculateTotalSellingPrice,
} from "../utils/bundle-pricing";

// Re-export shared utilities for server-side consumers
export {
  calculateTotalCostPrice,
  calculateTotalSellingPrice,
  calculateDiscountedPrice,
  validateBundleInput as validateBundle,
} from "../utils/bundle-pricing";

export interface BundleItemInput {
  productId: string;
  variantId: string;
  title: string;
  variantTitle: string;
  imageSrc: string;
  quantity: number;
  costPrice: number;
  sellingPrice: number;
}

export interface BundleInput {
  shop: string;
  title: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: number;
  startDate: string | null;
  endDate: string | null;
  items: BundleItemInput[];
}

export type BundleWithItems = Bundle & { items: BundleItem[] };

// ── CRUD ────────────────────────────────────────────────────────────

export async function getBundles(shop: string): Promise<BundleWithItems[]> {
  return prisma.bundle.findMany({
    where: { shop },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getBundle(
  id: string,
  shop: string,
): Promise<BundleWithItems | null> {
  return prisma.bundle.findFirst({
    where: { id, shop },
    include: { items: true },
  });
}

export async function createBundle(
  input: BundleInput,
): Promise<BundleWithItems> {
  const totalCostPrice = calculateTotalCostPrice(input.items);
  const totalSellingPrice = calculateTotalSellingPrice(input.items);

  return prisma.bundle.create({
    data: {
      shop: input.shop,
      title: input.title,
      discountType: input.discountType,
      discountValue: input.discountValue,
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
      totalCostPrice,
      totalSellingPrice,
      items: {
        create: input.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          title: item.title,
          variantTitle: item.variantTitle,
          imageSrc: item.imageSrc,
          quantity: item.quantity,
          costPrice: item.costPrice,
          sellingPrice: item.sellingPrice,
        })),
      },
    },
    include: { items: true },
  });
}

export async function updateBundle(
  id: string,
  shop: string,
  input: BundleInput,
): Promise<BundleWithItems> {
  const totalCostPrice = calculateTotalCostPrice(input.items);
  const totalSellingPrice = calculateTotalSellingPrice(input.items);

  // Delete existing items and recreate
  await prisma.bundleItem.deleteMany({ where: { bundleId: id } });

  return prisma.bundle.update({
    where: { id },
    data: {
      title: input.title,
      discountType: input.discountType,
      discountValue: input.discountValue,
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
      totalCostPrice,
      totalSellingPrice,
      items: {
        create: input.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          title: item.title,
          variantTitle: item.variantTitle,
          imageSrc: item.imageSrc,
          quantity: item.quantity,
          costPrice: item.costPrice,
          sellingPrice: item.sellingPrice,
        })),
      },
    },
    include: { items: true },
  });
}

export async function deleteBundle(id: string, shop: string): Promise<Bundle> {
  // Verify ownership
  const bundle = await prisma.bundle.findFirst({ where: { id, shop } });
  if (!bundle) {
    throw new Error("Bundle not found");
  }
  return prisma.bundle.delete({ where: { id } });
}

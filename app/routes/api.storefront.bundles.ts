import type { LoaderFunctionArgs } from "react-router";
import { getBundles } from "../services/bundle.server";
import { calculateDiscountedPrice } from "../services/bundle.server";
import { unauthenticated } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");

  if (!shop) {
    return Response.json({ error: "shop parameter is required" }, { status: 400 });
  }

  // Verify the shop exists via unauthenticated admin access
  try {
    await unauthenticated.admin(shop);
  } catch {
    return Response.json({ error: "Invalid shop" }, { status: 401 });
  }

  const bundles = await getBundles(shop);
  const now = new Date();

  // Only return active bundles (within date range)
  const activeBundles = bundles
    .filter((bundle) => {
      if (bundle.startDate && new Date(bundle.startDate) > now) return false;
      if (bundle.endDate && new Date(bundle.endDate) < now) return false;
      return true;
    })
    .map((bundle) => ({
      id: bundle.id,
      title: bundle.title,
      discountType: bundle.discountType,
      discountValue: bundle.discountValue,
      totalSellingPrice: bundle.totalSellingPrice,
      discountedPrice: calculateDiscountedPrice(
        bundle.totalSellingPrice,
        bundle.discountType as "PERCENTAGE" | "FIXED_AMOUNT",
        bundle.discountValue,
      ),
      items: bundle.items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        title: item.title,
        variantTitle: item.variantTitle,
        imageSrc: item.imageSrc,
        quantity: item.quantity,
        sellingPrice: item.sellingPrice,
      })),
    }));

  return Response.json({ bundles: activeBundles });
};

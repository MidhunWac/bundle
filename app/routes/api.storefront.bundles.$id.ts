import type { LoaderFunctionArgs } from "react-router";
import { getBundle, calculateDiscountedPrice } from "../services/bundle.server";
import { unauthenticated } from "../shopify.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const shop = url.searchParams.get("shop");

  if (!shop) {
    return Response.json({ error: "shop parameter is required" }, { status: 400 });
  }

  try {
    await unauthenticated.admin(shop);
  } catch {
    return Response.json({ error: "Invalid shop" }, { status: 401 });
  }

  const bundle = await getBundle(params.id!, shop);
  if (!bundle) {
    return Response.json({ error: "Bundle not found" }, { status: 404 });
  }

  const now = new Date();
  if (bundle.startDate && new Date(bundle.startDate) > now) {
    return Response.json({ error: "Bundle not yet active" }, { status: 404 });
  }
  if (bundle.endDate && new Date(bundle.endDate) < now) {
    return Response.json({ error: "Bundle expired" }, { status: 404 });
  }

  return Response.json({
    bundle: {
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
    },
  });
};

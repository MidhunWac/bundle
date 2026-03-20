import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import {
  getBundle,
  updateBundle,
  deleteBundle,
  validateBundle,
  calculateDiscountedPrice,
  type BundleInput,
} from "../services/bundle.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const bundle = await getBundle(params.id!, session.shop);

  if (!bundle) {
    return Response.json({ error: "Bundle not found" }, { status: 404 });
  }

  const discountedPrice = calculateDiscountedPrice(
    bundle.totalSellingPrice,
    bundle.discountType as "PERCENTAGE" | "FIXED_AMOUNT",
    bundle.discountValue,
  );

  return Response.json({ bundle, discountedPrice });
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const id = params.id!;

  if (request.method === "PUT") {
    const body = (await request.json()) as Omit<BundleInput, "shop">;
    const input: BundleInput = { ...body, shop: session.shop };

    const errors = validateBundle(input);
    if (errors.length > 0) {
      return Response.json({ errors }, { status: 400 });
    }

    const bundle = await updateBundle(id, session.shop, input);
    return Response.json({ bundle });
  }

  if (request.method === "DELETE") {
    await deleteBundle(id, session.shop);
    return Response.json({ success: true });
  }

  return Response.json({ error: "Method not allowed" }, { status: 405 });
};

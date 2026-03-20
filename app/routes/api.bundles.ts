import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import {
  getBundles,
  createBundle,
  validateBundle,
  type BundleInput,
} from "../services/bundle.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const bundles = await getBundles(session.shop);
  return Response.json({ bundles });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const body = (await request.json()) as Omit<BundleInput, "shop">;
  const input: BundleInput = { ...body, shop: session.shop };

  const errors = validateBundle(input);
  if (errors.length > 0) {
    return Response.json({ errors }, { status: 400 });
  }

  const bundle = await createBundle(input);
  return Response.json({ bundle }, { status: 201 });
};

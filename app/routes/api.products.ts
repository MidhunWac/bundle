import type { LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  const url = new URL(request.url);
  const query = url.searchParams.get("query") || "";
  const first = parseInt(url.searchParams.get("first") || "25", 10);

  const response = await admin.graphql(
    `#graphql
      query getProducts($first: Int!, $query: String) {
        products(first: $first, query: $query) {
          edges {
            node {
              id
              title
              handle
              status
              featuredImage {
                url
                altText
              }
              variants(first: 10) {
                edges {
                  node {
                    id
                    title
                    price
                    inventoryQuantity
                    inventoryItem {
                      unitCost {
                        amount
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }`,
    { variables: { first, query: query || null } },
  );

  const responseJson = await response.json();
  const products = responseJson.data?.products?.edges?.map(
    (edge: { node: unknown }) => edge.node,
  ) ?? [];

  return Response.json({ products });
};

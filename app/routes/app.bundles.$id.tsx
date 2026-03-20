import type { LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import {
  Page,
  Layout,
  Card,
  Text,
  Badge,
  ResourceList,
  ResourceItem,
  Thumbnail,
  InlineStack,
  BlockStack,
  Divider,
} from "@shopify/polaris";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getBundle } from "../services/bundle.server";
import { calculateDiscountedPrice } from "../utils/bundle-pricing";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const bundle = await getBundle(params.id!, session.shop);

  if (!bundle) {
    throw new Response("Bundle not found", { status: 404 });
  }

  const discountedPrice = calculateDiscountedPrice(
    bundle.totalSellingPrice,
    bundle.discountType as "PERCENTAGE" | "FIXED_AMOUNT",
    bundle.discountValue,
  );

  return { bundle, discountedPrice };
};

function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export default function BundleDetails() {
  const { bundle, discountedPrice } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const now = new Date();
  const startDate = bundle.startDate ? new Date(bundle.startDate) : null;
  const endDate = bundle.endDate ? new Date(bundle.endDate) : null;

  let statusLabel = "Active";
  let statusTone: "success" | "warning" | "info" = "success";
  if (startDate && startDate > now) {
    statusLabel = "Scheduled";
    statusTone = "info";
  } else if (endDate && endDate < now) {
    statusLabel = "Expired";
    statusTone = "warning";
  }

  return (
    <Page
      title={bundle.title}
      backAction={{ onAction: () => navigate("/app") }}
      secondaryActions={[
        {
          content: "Edit",
          onAction: () => navigate(`/app/bundles/${bundle.id}/edit`),
        },
      ]}
      titleMetadata={<Badge tone={statusTone}>{statusLabel}</Badge>}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">
                Products in this bundle
              </Text>
              <ResourceList
                items={bundle.items}
                renderItem={(item) => (
                  <ResourceItem
                    id={item.id}
                    media={
                      <Thumbnail
                        source={item.imageSrc || ""}
                        alt={item.title}
                        size="small"
                      />
                    }
                  >
                    <InlineStack align="space-between" blockAlign="center">
                      <BlockStack>
                        <Text variant="bodyMd" fontWeight="bold" as="span">
                          {item.title}
                        </Text>
                        {item.variantTitle && item.variantTitle !== "Default Title" && (
                          <Text as="span" tone="subdued">
                            {item.variantTitle}
                          </Text>
                        )}
                      </BlockStack>
                      <InlineStack gap="400">
                        <Text as="span" tone="subdued">
                          Qty: {item.quantity}
                        </Text>
                        <Text as="span">
                          {formatCurrency(item.sellingPrice * item.quantity)}
                        </Text>
                      </InlineStack>
                    </InlineStack>
                  </ResourceItem>
                )}
              />
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <BlockStack gap="400">
            <Card>
              <BlockStack gap="300">
                <Text variant="headingMd" as="h2">
                  Pricing
                </Text>
                <InlineStack align="space-between">
                  <Text as="span">Total cost price:</Text>
                  <Text as="span">{formatCurrency(bundle.totalCostPrice)}</Text>
                </InlineStack>
                <InlineStack align="space-between">
                  <Text as="span">Total selling price:</Text>
                  <Text as="span">
                    {formatCurrency(bundle.totalSellingPrice)}
                  </Text>
                </InlineStack>
                <Divider />
                <InlineStack align="space-between">
                  <Text as="span">Discount:</Text>
                  <Text as="span" tone="success">
                    {bundle.discountType === "PERCENTAGE"
                      ? `${bundle.discountValue}%`
                      : formatCurrency(bundle.discountValue)}
                  </Text>
                </InlineStack>
                <InlineStack align="space-between">
                  <Text as="span" fontWeight="bold">
                    Bundle price:
                  </Text>
                  <Text as="span" fontWeight="bold" tone="success">
                    {formatCurrency(discountedPrice)}
                  </Text>
                </InlineStack>
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="300">
                <Text variant="headingMd" as="h2">
                  Performance
                </Text>
                <InlineStack align="space-between">
                  <Text as="span">Sold:</Text>
                  <Text as="span">{bundle.soldCount}</Text>
                </InlineStack>
                <InlineStack align="space-between">
                  <Text as="span">Remaining:</Text>
                  <Text as="span">{bundle.remainingCount}</Text>
                </InlineStack>
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="300">
                <Text variant="headingMd" as="h2">
                  Schedule
                </Text>
                <InlineStack align="space-between">
                  <Text as="span">Start date:</Text>
                  <Text as="span">
                    {startDate
                      ? startDate.toLocaleDateString()
                      : "No start date"}
                  </Text>
                </InlineStack>
                <InlineStack align="space-between">
                  <Text as="span">End date:</Text>
                  <Text as="span">
                    {endDate ? endDate.toLocaleDateString() : "No end date"}
                  </Text>
                </InlineStack>
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};

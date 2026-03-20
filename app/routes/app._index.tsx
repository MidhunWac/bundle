import { useEffect, useState, useCallback } from "react";
import type { LoaderFunctionArgs, HeadersFunction } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import {
  Page,
  Layout,
  Card,
  IndexTable,
  Text,
  Badge,
  EmptyState,
  Banner,
  Spinner,
} from "@shopify/polaris";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { getBundles } from "../services/bundle.server";
import { calculateDiscountedPrice } from "../utils/bundle-pricing";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const bundles = await getBundles(session.shop);
  return { bundles };
};

function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

function getBundleStatus(bundle: { startDate: string | Date | null; endDate: string | Date | null }): { label: string; tone: "success" | "warning" | "info" | "critical" } {
  const now = new Date();
  if (bundle.startDate && new Date(bundle.startDate) > now) {
    return { label: "Scheduled", tone: "info" };
  }
  if (bundle.endDate && new Date(bundle.endDate) < now) {
    return { label: "Expired", tone: "warning" };
  }
  return { label: "Active", tone: "success" };
}

export default function BundleList() {
  const { bundles } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [bundleList, setBundleList] = useState(bundles);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBundleList(bundles);
  }, [bundles]);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Are you sure you want to delete this bundle?")) return;
      setDeleting(id);
      setError(null);
      try {
        const response = await fetch(`/api/bundles/${id}`, {
          method: "DELETE",
        });
        if (!response.ok) {
          throw new Error("Failed to delete bundle");
        }
        setBundleList((prev) => prev.filter((b) => b.id !== id));
      } catch {
        setError("Failed to delete bundle. Please try again.");
      } finally {
        setDeleting(null);
      }
    },
    [],
  );

  const emptyState = (
    <EmptyState
      heading="Create your first bundle"
      action={{
        content: "Create bundle",
        onAction: () => navigate("/app/bundles/new"),
      }}
      image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
    >
      <p>Combine products into bundles with discounts to boost sales.</p>
    </EmptyState>
  );

  const rowMarkup = bundleList.map((bundle, index) => {
    const status = getBundleStatus(bundle);
    const discountedPrice = calculateDiscountedPrice(
      bundle.totalSellingPrice,
      bundle.discountType as "PERCENTAGE" | "FIXED_AMOUNT",
      bundle.discountValue,
    );

    return (
      <IndexTable.Row
        id={bundle.id}
        key={bundle.id}
        position={index}
        onClick={() => navigate(`/app/bundles/${bundle.id}`)}
      >
        <IndexTable.Cell>
          <Text variant="bodyMd" fontWeight="bold" as="span">
            {bundle.title}
          </Text>
        </IndexTable.Cell>
        <IndexTable.Cell>
          {bundle.items.length} product{bundle.items.length !== 1 ? "s" : ""}
        </IndexTable.Cell>
        <IndexTable.Cell>
          {bundle.discountType === "PERCENTAGE"
            ? `${bundle.discountValue}%`
            : formatCurrency(bundle.discountValue)}
        </IndexTable.Cell>
        <IndexTable.Cell>
          <Text as="span" textDecorationLine="line-through" tone="subdued">
            {formatCurrency(bundle.totalSellingPrice)}
          </Text>{" "}
          <Text as="span" fontWeight="bold">
            {formatCurrency(discountedPrice)}
          </Text>
        </IndexTable.Cell>
        <IndexTable.Cell>
          <Badge tone={status.tone}>{status.label}</Badge>
        </IndexTable.Cell>
        <IndexTable.Cell>
          {bundle.soldCount} sold
        </IndexTable.Cell>
        <IndexTable.Cell>
          {deleting === bundle.id ? (
            <Spinner size="small" />
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(bundle.id);
              }}
              style={{
                background: "none",
                border: "none",
                color: "var(--p-color-text-critical)",
                cursor: "pointer",
                textDecoration: "underline",
              }}
            >
              Delete
            </button>
          )}
        </IndexTable.Cell>
      </IndexTable.Row>
    );
  });

  return (
    <Page
      title="Bundles"
      primaryAction={{
        content: "Create bundle",
        onAction: () => navigate("/app/bundles/new"),
      }}
    >
      <Layout>
        {error && (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              {error}
            </Banner>
          </Layout.Section>
        )}
        <Layout.Section>
          <Card padding="0">
            {bundleList.length === 0 ? (
              emptyState
            ) : (
              <IndexTable
                itemCount={bundleList.length}
                headings={[
                  { title: "Title" },
                  { title: "Products" },
                  { title: "Discount" },
                  { title: "Price" },
                  { title: "Status" },
                  { title: "Sales" },
                  { title: "Actions" },
                ]}
                selectable={false}
              >
                {rowMarkup}
              </IndexTable>
            )}
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};

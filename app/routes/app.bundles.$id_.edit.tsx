import { useState, useCallback } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs, HeadersFunction } from "react-router";
import { redirect } from "react-router";
import { useLoaderData, useNavigate, useSubmit, useFetcher } from "react-router";
import {
  Page,
  Layout,
  Card,
  FormLayout,
  TextField,
  Select,
  Button,
  Banner,
  ResourceList,
  ResourceItem,
  Thumbnail,
  Text,
  InlineStack,
  BlockStack,
} from "@shopify/polaris";
import { useAppBridge } from "@shopify/app-bridge-react";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import {
  getBundle,
  updateBundle,
  validateBundle,
  type BundleInput,
  type BundleItemInput,
} from "../services/bundle.server";
import {
  calculateTotalSellingPrice,
  calculateDiscountedPrice,
  validateBundleInput,
} from "../utils/bundle-pricing";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const bundle = await getBundle(params.id!, session.shop);
  if (!bundle) {
    throw new Response("Bundle not found", { status: 404 });
  }

  return { bundle };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  // Handle product detail fetching
  if (intent === "fetchProducts") {
    const productIds = JSON.parse(formData.get("productIds") as string) as string[];

    const response = await admin.graphql(
      `#graphql
        query getProductsByIds($ids: [ID!]!) {
          nodes(ids: $ids) {
            ... on Product {
              id
              title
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
        }`,
      { variables: { ids: productIds } },
    );

    const responseJson = await response.json();
    return { products: responseJson.data?.nodes ?? [] };
  }

  // Handle bundle update
  const input: BundleInput = {
    shop: session.shop,
    title: formData.get("title") as string,
    discountType: formData.get("discountType") as "PERCENTAGE" | "FIXED_AMOUNT",
    discountValue: parseFloat(formData.get("discountValue") as string) || 0,
    startDate: (formData.get("startDate") as string) || null,
    endDate: (formData.get("endDate") as string) || null,
    items: JSON.parse(formData.get("items") as string) as BundleItemInput[],
  };

  const errors = validateBundle(input);
  if (errors.length > 0) {
    return { errors };
  }

  await updateBundle(params.id!, session.shop, input);
  return redirect(`/app/bundles/${params.id}`);
};

export default function EditBundle() {
  const { bundle } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const submit = useSubmit();
  const fetcher = useFetcher<{ products?: Array<{
    id: string;
    title: string;
    featuredImage: { url: string; altText: string | null } | null;
    variants: {
      edges: Array<{
        node: {
          id: string;
          title: string;
          price: string;
          inventoryQuantity: number | null;
          inventoryItem: { unitCost: { amount: string } | null } | null;
        };
      }>;
    };
  }> }>();
  const shopify = useAppBridge();

  const [title, setTitle] = useState(bundle.title);
  const [discountType, setDiscountType] = useState(bundle.discountType);
  const [discountValue, setDiscountValue] = useState(String(bundle.discountValue));
  const [startDate, setStartDate] = useState(
    bundle.startDate ? new Date(bundle.startDate).toISOString().split("T")[0] : "",
  );
  const [endDate, setEndDate] = useState(
    bundle.endDate ? new Date(bundle.endDate).toISOString().split("T")[0] : "",
  );
  const [selectedItems, setSelectedItems] = useState<BundleItemInput[]>(
    bundle.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      title: item.title,
      variantTitle: item.variantTitle,
      imageSrc: item.imageSrc,
      quantity: item.quantity,
      costPrice: item.costPrice,
      sellingPrice: item.sellingPrice,
    })),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const totalSellingPrice = calculateTotalSellingPrice(selectedItems);
  const discountedPrice = calculateDiscountedPrice(
    totalSellingPrice,
    discountType as "PERCENTAGE" | "FIXED_AMOUNT",
    parseFloat(discountValue) || 0,
  );

  const handleProductPicker = useCallback(async () => {
    try {
      const selected = await shopify.resourcePicker({
        type: "product",
        multiple: true,
        filter: {
          variants: false,
          draft: false,
          archived: false,
        },
      });

      if (!selected || selected.length === 0) return;

      const newProductIds = selected
        .filter((p) => !selectedItems.some((item) => item.productId === p.id))
        .map((p) => p.id);

      if (newProductIds.length === 0) {
        setErrors(["All selected products are already in the bundle."]);
        return;
      }

      const formData = new FormData();
      formData.set("intent", "fetchProducts");
      formData.set("productIds", JSON.stringify(newProductIds));
      fetcher.submit(formData, { method: "POST" });
    } catch {
      // User cancelled the picker
    }
  }, [shopify, selectedItems, fetcher]);

  // Process fetched products when they arrive
  if (fetcher.data?.products && fetcher.state === "idle") {
    const newItems: BundleItemInput[] = [];
    for (const product of fetcher.data.products) {
      if (!product || selectedItems.some((item) => item.productId === product.id)) {
        continue;
      }
      const variant = product.variants.edges[0]?.node;
      if (!variant) continue;

      newItems.push({
        productId: product.id,
        variantId: variant.id,
        title: product.title,
        variantTitle: variant.title,
        imageSrc: product.featuredImage?.url || "",
        quantity: 1,
        costPrice: parseFloat(variant.inventoryItem?.unitCost?.amount || "0"),
        sellingPrice: parseFloat(variant.price),
      });
    }
    if (newItems.length > 0) {
      setSelectedItems((prev) => [...prev, ...newItems]);
      setErrors([]);
    }
    fetcher.data.products = undefined;
  }

  const handleRemoveProduct = useCallback((productId: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const handleQuantityChange = useCallback(
    (productId: string, quantity: string) => {
      const qty = parseInt(quantity, 10);
      if (isNaN(qty) || qty < 1) return;
      setSelectedItems((prev) =>
        prev.map((item) =>
          item.productId === productId ? { ...item, quantity: qty } : item,
        ),
      );
    },
    [],
  );

  const handleSave = useCallback(async () => {
    const input = {
      title,
      discountType: discountType as "PERCENTAGE" | "FIXED_AMOUNT",
      discountValue: parseFloat(discountValue) || 0,
      startDate: startDate || null,
      endDate: endDate || null,
      items: selectedItems,
    };

    const validationErrors = validateBundleInput(input);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    setErrors([]);

    const formData = new FormData();
    formData.set("title", title);
    formData.set("discountType", discountType);
    formData.set("discountValue", discountValue);
    formData.set("startDate", startDate);
    formData.set("endDate", endDate);
    formData.set("items", JSON.stringify(selectedItems));

    submit(formData, { method: "POST" });
  }, [title, discountType, discountValue, startDate, endDate, selectedItems, submit]);

  return (
    <Page
      title={`Edit: ${bundle.title}`}
      backAction={{ onAction: () => navigate(`/app/bundles/${bundle.id}`) }}
    >
      <Layout>
        {errors.length > 0 && (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setErrors([])}>
              <ul>
                {errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </Banner>
          </Layout.Section>
        )}

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text variant="headingMd" as="h2">
                Bundle details
              </Text>
              <FormLayout>
                <TextField
                  label="Title"
                  value={title}
                  onChange={setTitle}
                  autoComplete="off"
                  requiredIndicator
                />
                <FormLayout.Group>
                  <Select
                    label="Discount type"
                    options={[
                      { label: "Percentage", value: "PERCENTAGE" },
                      { label: "Fixed amount", value: "FIXED_AMOUNT" },
                    ]}
                    value={discountType}
                    onChange={setDiscountType}
                  />
                  <TextField
                    label="Discount value"
                    type="number"
                    value={discountValue}
                    onChange={setDiscountValue}
                    autoComplete="off"
                    suffix={discountType === "PERCENTAGE" ? "%" : "$"}
                  />
                </FormLayout.Group>
                <FormLayout.Group>
                  <TextField
                    label="Start date"
                    type="date"
                    value={startDate}
                    onChange={setStartDate}
                    autoComplete="off"
                  />
                  <TextField
                    label="End date"
                    type="date"
                    value={endDate}
                    onChange={setEndDate}
                    autoComplete="off"
                  />
                </FormLayout.Group>
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between">
                <Text variant="headingMd" as="h2">
                  Products
                </Text>
                <Button
                  onClick={handleProductPicker}
                  loading={fetcher.state !== "idle"}
                >
                  Add product
                </Button>
              </InlineStack>

              {selectedItems.length === 0 ? (
                <Text as="p" tone="subdued">
                  No products added yet.
                </Text>
              ) : (
                <ResourceList
                  items={selectedItems}
                  renderItem={(item) => (
                    <ResourceItem
                      id={item.productId}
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
                          <Text as="span" tone="subdued">
                            ${item.sellingPrice.toFixed(2)} each
                          </Text>
                        </BlockStack>
                        <InlineStack gap="300" blockAlign="center">
                          <div style={{ width: "80px" }}>
                            <TextField
                              label="Qty"
                              labelHidden
                              type="number"
                              value={String(item.quantity)}
                              onChange={(val) =>
                                handleQuantityChange(item.productId, val)
                              }
                              autoComplete="off"
                              min={1}
                            />
                          </div>
                          <Button
                            tone="critical"
                            onClick={() =>
                              handleRemoveProduct(item.productId)
                            }
                          >
                            Remove
                          </Button>
                        </InlineStack>
                      </InlineStack>
                    </ResourceItem>
                  )}
                />
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneThird">
          <Card>
            <BlockStack gap="200">
              <Text variant="headingMd" as="h2">
                Summary
              </Text>
              <InlineStack align="space-between">
                <Text as="span">Selling price:</Text>
                <Text as="span">${totalSellingPrice.toFixed(2)}</Text>
              </InlineStack>
              <InlineStack align="space-between">
                <Text as="span">Discount:</Text>
                <Text as="span" tone="success">
                  {discountType === "PERCENTAGE"
                    ? `${discountValue}%`
                    : `$${parseFloat(discountValue || "0").toFixed(2)}`}
                </Text>
              </InlineStack>
              <InlineStack align="space-between">
                <Text as="span" fontWeight="bold">
                  Bundle price:
                </Text>
                <Text as="span" fontWeight="bold">
                  ${discountedPrice.toFixed(2)}
                </Text>
              </InlineStack>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <InlineStack align="end" gap="300">
            <Button onClick={() => navigate(`/app/bundles/${bundle.id}`)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleSave}
              loading={saving}
            >
              Save changes
            </Button>
          </InlineStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};

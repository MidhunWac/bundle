export function calculateTotalCostPrice(
  items: Array<{ costPrice: number; quantity: number }>,
): number {
  return items.reduce((sum, item) => sum + item.costPrice * item.quantity, 0);
}

export function calculateTotalSellingPrice(
  items: Array<{ sellingPrice: number; quantity: number }>,
): number {
  return items.reduce(
    (sum, item) => sum + item.sellingPrice * item.quantity,
    0,
  );
}

export function calculateDiscountedPrice(
  totalSellingPrice: number,
  discountType: "PERCENTAGE" | "FIXED_AMOUNT",
  discountValue: number,
): number {
  let discounted: number;

  if (discountType === "PERCENTAGE") {
    discounted = totalSellingPrice * (1 - discountValue / 100);
  } else {
    discounted = totalSellingPrice - discountValue;
  }

  return Math.max(0, Math.round(discounted * 100) / 100);
}

export function validateBundleInput(input: {
  title: string;
  discountType: string;
  discountValue: number;
  startDate: string | null;
  endDate: string | null;
  items: Array<{ productId: string }>;
}): string[] {
  const errors: string[] = [];

  if (!input.title.trim()) {
    errors.push("Title is required.");
  }

  if (input.discountValue < 0) {
    errors.push("Discount value cannot be negative.");
  }

  if (input.discountType === "PERCENTAGE" && input.discountValue > 100) {
    errors.push("Percentage discount cannot exceed 100.");
  }

  if (input.startDate && input.endDate) {
    if (new Date(input.endDate) <= new Date(input.startDate)) {
      errors.push("End date must be after start date.");
    }
  }

  if (input.items.length === 0) {
    errors.push("Bundle must contain at least one product.");
  }

  const productIds = input.items.map((i) => i.productId);
  const uniqueProductIds = new Set(productIds);
  if (uniqueProductIds.size !== productIds.length) {
    errors.push("Bundle cannot contain duplicate products.");
  }

  return errors;
}

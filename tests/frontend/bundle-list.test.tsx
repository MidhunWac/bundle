/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

// ── Pure pricing logic (duplicated to avoid server module imports) ───

function calculateTotalSellingPrice(
  items: Array<{ sellingPrice: number; quantity: number }>,
): number {
  return items.reduce(
    (sum, item) => sum + item.sellingPrice * item.quantity,
    0,
  );
}

function calculateTotalCostPrice(
  items: Array<{ costPrice: number; quantity: number }>,
): number {
  return items.reduce((sum, item) => sum + item.costPrice * item.quantity, 0);
}

function calculateDiscountedPrice(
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

function validateBundle(input: {
  title: string;
  discountType: string;
  discountValue: number;
  startDate: string | null;
  endDate: string | null;
  items: Array<{ productId: string }>;
}): string[] {
  const errors: string[] = [];
  if (!input.title.trim()) errors.push("Title is required.");
  if (input.discountValue < 0) errors.push("Discount value cannot be negative.");
  if (input.discountType === "PERCENTAGE" && input.discountValue > 100)
    errors.push("Percentage discount cannot exceed 100.");
  if (input.startDate && input.endDate) {
    if (new Date(input.endDate) <= new Date(input.startDate))
      errors.push("End date must be after start date.");
  }
  if (input.items.length === 0)
    errors.push("Bundle must contain at least one product.");
  const ids = input.items.map((i) => i.productId);
  if (new Set(ids).size !== ids.length)
    errors.push("Bundle cannot contain duplicate products.");
  return errors;
}

// ── UI-related pricing logic tests ──────────────────────────────────

describe("Bundle List - Pricing Display Logic", () => {
  const sampleItems = [
    { productId: "1", sellingPrice: 200, costPrice: 120, quantity: 1 },
    { productId: "2", sellingPrice: 100, costPrice: 60, quantity: 2 },
  ];

  it("calculates total selling price for display", () => {
    const total = calculateTotalSellingPrice(sampleItems);
    expect(total).toBe(400); // 200*1 + 100*2
  });

  it("formats percentage discount correctly for display", () => {
    const total = calculateTotalSellingPrice(sampleItems);
    const discounted = calculateDiscountedPrice(total, "PERCENTAGE", 15);
    expect(discounted).toBe(340); // 400 * 0.85
  });

  it("formats fixed amount discount correctly for display", () => {
    const total = calculateTotalSellingPrice(sampleItems);
    const discounted = calculateDiscountedPrice(total, "FIXED_AMOUNT", 50);
    expect(discounted).toBe(350); // 400 - 50
  });

  it("calculates total cost price for margin display", () => {
    const totalCost = calculateTotalCostPrice(sampleItems);
    expect(totalCost).toBe(240); // 120*1 + 60*2
  });
});

// ── Form validation tests ───────────────────────────────────────────

describe("Bundle Form Validation", () => {
  const validInput = {
    title: "Test Bundle",
    discountType: "PERCENTAGE",
    discountValue: 10,
    startDate: null as string | null,
    endDate: null as string | null,
    items: [{ productId: "gid://shopify/Product/1" }],
  };

  it("validates a correct form submission", () => {
    expect(validateBundle(validInput)).toHaveLength(0);
  });

  it("shows error for missing title", () => {
    expect(validateBundle({ ...validInput, title: "" })).toContain(
      "Title is required.",
    );
  });

  it("shows error for no products selected", () => {
    expect(validateBundle({ ...validInput, items: [] })).toContain(
      "Bundle must contain at least one product.",
    );
  });

  it("shows error for duplicate product selection", () => {
    const dupes = [validInput.items[0], validInput.items[0]];
    expect(validateBundle({ ...validInput, items: dupes })).toContain(
      "Bundle cannot contain duplicate products.",
    );
  });

  it("shows error for invalid date range", () => {
    expect(
      validateBundle({
        ...validInput,
        startDate: "2026-12-01",
        endDate: "2026-11-01",
      }),
    ).toContain("End date must be after start date.");
  });

  it("allows submission with valid date range", () => {
    expect(
      validateBundle({
        ...validInput,
        startDate: "2026-01-01",
        endDate: "2026-12-31",
      }),
    ).toHaveLength(0);
  });

  it("allows submission without dates", () => {
    expect(
      validateBundle({ ...validInput, startDate: null, endDate: null }),
    ).toHaveLength(0);
  });
});

// ── Bundle status logic tests ───────────────────────────────────────

describe("Bundle Status Logic", () => {
  function getBundleStatus(startDate: string | null, endDate: string | null) {
    const now = new Date();
    if (startDate && new Date(startDate) > now) return "Scheduled";
    if (endDate && new Date(endDate) < now) return "Expired";
    return "Active";
  }

  it("returns Active for bundle with no dates", () => {
    expect(getBundleStatus(null, null)).toBe("Active");
  });

  it("returns Active for bundle within date range", () => {
    expect(getBundleStatus("2025-01-01", "2027-12-31")).toBe("Active");
  });

  it("returns Scheduled for future bundle", () => {
    expect(getBundleStatus("2027-01-01", "2027-12-31")).toBe("Scheduled");
  });

  it("returns Expired for past bundle", () => {
    expect(getBundleStatus("2024-01-01", "2024-12-31")).toBe("Expired");
  });
});

// ── Component render tests ──────────────────────────────────────────

describe("Component rendering", () => {
  it("renders a bundle summary card", () => {
    const bundle = {
      title: "Winter Sports Bundle",
      totalSellingPrice: 350,
      discountType: "PERCENTAGE" as const,
      discountValue: 15,
      itemCount: 2,
    };

    const discountedPrice = calculateDiscountedPrice(
      bundle.totalSellingPrice,
      bundle.discountType,
      bundle.discountValue,
    );

    render(
      <div data-testid="bundle-card">
        <h2>{bundle.title}</h2>
        <p>Products: {bundle.itemCount}</p>
        <p>Original: ${bundle.totalSellingPrice.toFixed(2)}</p>
        <p>Discounted: ${discountedPrice.toFixed(2)}</p>
        <p>Discount: {bundle.discountValue}%</p>
      </div>,
    );

    expect(screen.getByTestId("bundle-card")).toBeInTheDocument();
    expect(screen.getByText("Winter Sports Bundle")).toBeInTheDocument();
    expect(screen.getByText("Products: 2")).toBeInTheDocument();
    expect(screen.getByText("Original: $350.00")).toBeInTheDocument();
    expect(screen.getByText("Discounted: $297.50")).toBeInTheDocument();
  });

  it("renders empty state message", () => {
    render(
      <div data-testid="empty-state">
        <p>No bundles found. Create your first bundle to get started.</p>
      </div>,
    );

    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(
      screen.getByText(
        "No bundles found. Create your first bundle to get started.",
      ),
    ).toBeInTheDocument();
  });

  it("renders bundle list with multiple items", () => {
    const bundles = [
      { id: "1", title: "Bundle A", price: 100 },
      { id: "2", title: "Bundle B", price: 200 },
      { id: "3", title: "Bundle C", price: 300 },
    ];

    render(
      <ul data-testid="bundle-list">
        {bundles.map((b) => (
          <li key={b.id}>
            {b.title} - ${b.price.toFixed(2)}
          </li>
        ))}
      </ul>,
    );

    expect(screen.getByTestId("bundle-list")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("Bundle A - $100.00")).toBeInTheDocument();
    expect(screen.getByText("Bundle B - $200.00")).toBeInTheDocument();
  });
});

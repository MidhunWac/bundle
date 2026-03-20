# Shopify Bundle Builder App (React Router + TypeScript)

## Objective

Build a Shopify embedded app that allows store administrators to create, manage, and analyze product bundles with discount support. The app must support both REST and GraphQL APIs and expose bundle data for headless storefront consumption.

---

## Tech Stack (Strict)

### Frontend

* React (with React Router)
* TypeScript
* Shopify Polaris
* Shopify App Bridge

### Backend

* Node.js (Remix preferred, but Express acceptable)
* Prisma ORM
* SQLite (dev) / PostgreSQL (prod)

---

## Core Requirements

### 1. Bundle Management

* Create, edit, delete bundles
* Add products with quantity
* Prevent duplicate products in a bundle

### 2. Discount System

* Types:

  * `PERCENTAGE`
  * `FIXED_AMOUNT`
* Fields:

  * Value
  * Start Date
  * End Date

---

### 3. Pricing Logic

* Total Cost Price = sum(cost × quantity)
* Total Selling Price = sum(price × quantity)
* Discounted Price = computed dynamically

---

### 4. Inventory & Analytics

* Track:

  * `sold_count`
  * `remaining_count`
* Show bundle performance in list view

---

### 5. API Layer

#### Internal APIs

* `POST /api/bundles`
* `GET /api/bundles`
* `GET /api/bundles/:id`
* `PUT /api/bundles/:id`
* `DELETE /api/bundles/:id`
* `GET /api/products`

#### Storefront APIs

* `GET /api/storefront/bundles`
* `GET /api/storefront/bundles/:id`

---

### 6. Shopify Integration

* Use GraphQL Admin API (preferred)
* REST API as fallback
* Fetch:

  * Products
  * Variants
  * Prices
  * Inventory

---

## Database Schema (Prisma)

### Bundle

* id
* title
* discount_type
* discount_value
* start_date
* end_date
* total_cost_price
* total_selling_price
* sold_count
* created_at
* updated_at

### BundleItem

* id
* bundle_id
* product_id
* variant_id
* quantity
* cost_price
* selling_price

---

## UI Requirements

### Pages

1. Bundle List
2. Create/Edit Bundle
3. Bundle Details

Use Shopify Polaris components.

---

## 🧪 Testing & Quality Assurance

### Unit Testing Requirements

Implement unit tests for:

#### Backend

* Bundle creation logic
* Pricing calculations
* Discount application logic
* API route handlers

#### Frontend

* Component rendering
* Form validation
* Product selection logic

---

### Testing Tools

* Backend:

  * Jest
* Frontend:

  * React Testing Library
  * Jest

---

### Test Cases (Must Cover)

#### Bundle Logic

* Creating bundle with valid data
* Prevent duplicate products
* Correct price calculations
* Discount applied correctly
* Invalid discount handling (negative price)

#### API

* All endpoints return correct responses
* Error handling (invalid input, missing data)

#### UI

* Form submission works
* Validation messages shown
* Bundle list renders correctly

---

### Folder Structure for Tests

* `/tests/backend/`
* `/tests/frontend/`

---

### Additional QA Requirements

* Ensure all critical logic has test coverage
* Mock Shopify API responses
* Handle edge cases:

  * Empty bundles
  * Expired discounts
  * Large product lists

---

## Business Rules

* No duplicate products in bundle
* Discount must not result in negative price
* End date must be after start date

---

## Non-Functional Requirements

* Strict TypeScript (no `any`)
* Modular architecture
* Error handling in all APIs
* Loading states in UI

---

## Deliverables

* Working Shopify app
* Admin UI
* Backend APIs
* Prisma schema
* Unit tests
* Seed data

---

## Notes

* Use App Bridge for auth
* Optimize GraphQL queries
* Perform calculations server-side


Awesome project. Here’s a tight, **mobile-first headless WooCommerce → middleware → Next.js** plan with a production-ready stack, a polling + webhook change-detection strategy, and a relational schema that captures **categories, products, variations (incl. variant images)** exactly how WooCommerce exposes them.

---

# 1) Recommended stack

**Middleware service**

* **Runtime:** Node.js 20+
* **Framework:** **NestJS** (typed controllers, DI) or Express + Zod
* **ORM/DB:** **Prisma + PostgreSQL 14+**
* **Jobs & Scheduling:** **BullMQ + Redis** (5-min sync job, durable retries)
* **HTTP client:** **Axios** with **HMAC auth** for WooCommerce REST API (`wc/v3`)
* **Caching/ETag store:** Redis (persist `ETag` / `Last-Modified` per resource)
* **Logging:** Pino + OpenTelemetry
* **Containerization:** Docker, docker-compose (api + db + redis + worker)
* **Secrets:** dotenv in dev → environment/secret manager in prod

**Frontend**

* **Next.js 14/15** (App Router) consuming **your own middleware API**, never Woo directly
* **SWR/React Query** for client caches; ISR for PLP/PDP pages

**Why this stack**

* WooCommerce exposes **products, variations, categories** via REST (`wc/v3`) with fields we’ll mirror locally for fast PLP/PDP rendering and variant-image switching. ([woocommerce.github.io][1], [The WooCommerce Developer Blog][2])
* Use **WooCommerce Webhooks** to push “product/category changed” events; fall back to **5-minute polling** with **If-Modified-Since/ETags** to avoid unnecessary updates. ([WooCommerce][3], [The WooCommerce Developer Blog][4], [Medium][5])
* Respect Woo rate-limits; batch/paginate. (Store API has documented rate limits; REST is typically proxied behind the same infra—design defensively.) ([The WooCommerce Developer Blog][6])

---

# 2) Sync & change-detection design

**Initial full load**

1. **Categories**: GET `/wc/v3/products/categories?per_page=100&page=n` → upsert all.
2. **Products (base)**: GET `/wc/v3/products?per_page=100&status=publish&page=n&orderby=modified&order=asc`
3. For any product with `variations` **or** `type=variable`, GET `/wc/v3/products/{id}/variations?per_page=100&page=n`.
4. Persist **images**, **attributes**, **category assignments**, **variation images/attributes**.

**Ongoing every 5 minutes**

* **Primary trigger**: Webhooks (`product.created|updated|deleted`, `product_category.created|updated|deleted`) → enqueue targeted sync of the affected IDs. ([WooCommerce][3], [The WooCommerce Developer Blog][4])
* **Secondary safety net** (poll):

  * **Products**: GET `/wc/v3/products?modified_after=<last_synced_iso>&per_page=100&orderby=modified` to fetch only changed items; also check `HEAD` or GET with `If-Modified-Since` and/or compare `ETag` to skip unchanged pages. ([woocommerce.github.io][1], [Medium][5])
  * **Variations**: for any changed product of type `variable`, poll `/products/{id}/variations?modified_after=...`.
  * **Categories**: GET `/wc/v3/products/categories?orderby=modified&order=asc` (if your Woo build exposes `date_modified`; otherwise rely on webhooks and a periodic full compare).
* **Deletes**: Rely on `product.deleted`/`category.deleted` webhooks to soft-delete locally; periodically reconcile ID sets. ([WooCommerce][3])
* **Rate-limit & pagination**: paginate at 100/page; backoff on 429; batch writes. ([The WooCommerce Developer Blog][6])

---

# 3) Database schema (PostgreSQL, relational)

This mirrors Woo data closely so your Next.js app can render **PLP** and **PDP with variant image switching** instantly. (Field names intentionally close to Woo for clarity.)

## Core tables

### `categories`

* `id` **PK** (bigint) — Woo category ID
* `name` text
* `slug` text unique
* `parent_id` bigint nullable (FK → `categories.id`)
* `description` text
* `display` text
* `image_id` bigint nullable
* `image_src` text
* `menu_order` int
* `count` int
* `date_created_gmt` timestamptz
* `date_modified_gmt` timestamptz
* `updated_at` timestamptz default now()

(Fields align with the Woo categories endpoint.) ([woocommerce.github.io][7])

### `products`

* `id` **PK** (bigint) — Woo product ID
* `name` text
* `slug` text unique
* `type` text (simple, variable, etc.)
* `status` text (publish, draft…)
* `permalink` text
* `sku` text
* **Pricing:** `price` numeric(12,2) nullable, `regular_price` numeric(12,2) nullable, `sale_price` numeric(12,2) nullable, `on_sale` boolean
* **Inventory:** `manage_stock` boolean, `stock_quantity` int nullable, `stock_status` text
* **Tax/ship:** `tax_status` text, `tax_class` text, `weight` text, `dimensions_json` jsonb
* **Content:** `short_description` text, `description` text
* **Meta:** `featured` boolean, `catalog_visibility` text
* **Dates:** `date_created_gmt` timestamptz, `date_modified_gmt` timestamptz
* **Flags:** `purchasable` boolean, `virtual` boolean, `downloadable` boolean
* `raw_json` jsonb (for safe passthrough of unknowns)
* `updated_at` timestamptz default now()

(Modeled on Woo product schema; `variations` are separate.) ([woocommerce.github.io][1])

### `product_images`

* `id` **PK** (bigint) — Woo image ID
* `product_id` bigint **FK → products**
* `src` text
* `alt` text
* `name` text
* `position` int
* `updated_at` timestamptz

(Products expose an `images` array.) ([woocommerce.github.io][1])

### `product_categories` (junction)

* `product_id` bigint **FK → products**
* `category_id` bigint **FK → categories**
* **PK:** (`product_id`, `category_id`)

### `attributes` (catalog-level)

* `id` **PK** (bigint) — Woo global attribute ID (e.g., “Color”, “Size”)
* `name` text
* `slug` text
* `type` text
* `order_by` text
* `has_archives` boolean

### `product_attributes` (values on a product)

* `product_id` bigint **FK**
* `name` text (denormalized for local/custom attrs)
* `option_values` text\[] (for simple products)
* `position` int
* `visible` boolean
* `variation` boolean
* **PK:** (`product_id`, `name`)

(Products return `attributes` objects with `name`, `options`, `visible`, `variation`.) ([woocommerce.github.io][1])

## Variations

### `product_variations`

* `id` **PK** (bigint) — Woo variation ID
* `product_id` bigint **FK → products**
* `sku` text
* **Pricing:** `price` numeric(12,2), `regular_price` numeric(12,2), `sale_price` numeric(12,2), `on_sale` boolean
* **Inventory:** `manage_stock` boolean, `stock_quantity` int, `stock_status` text
* **Dimensions/weight:** text fields or jsonb
* **Dates:** `date_created_gmt` timestamptz, `date_modified_gmt` timestamptz
* `updated_at` timestamptz

(Variation resource carries its own price/stock/dates.) ([woocommerce.github.io][8])

### `variation_attributes`

* `variation_id` bigint **FK → product\_variations**
* `name` text   (e.g., “Attribute: Color”)
* `option` text (e.g., “Red”)
* **PK:** (`variation_id`, `name`)

(Variation attributes appear as `{ name, option }`.) ([woocommerce.github.io][8])

### `variation_images`

* `id` **PK** (bigint) — Woo media ID
* `variation_id` bigint **FK**
* `src` text
* `alt` text
* `position` int

(Variations expose a single `image` (and sometimes `images`) depending on version/plugins; store as list to cover custom setups.) ([woocommerce.github.io][8], [Stack Overflow][9])

## Operations / housekeeping

### `sync_cursors`

* `resource` text **PK** (e.g., `products`, `categories`, `variations:PRODUCT_ID`)
* `last_modified_gmt` timestamptz
* `etag` text
* `page` int nullable (resume pagination safely)
* `updated_at` timestamptz

---

# 4) API surface of your middleware

**Read (for Next.js)**

* `GET /api/collections/:slug` → products + primary image + price
* `GET /api/products/:id` → product + images + categories + attributes + **variations with images**
* `GET /api/search?q=&filters=` → PLP feed (server-side filtered from your DB)

**Admin/internal**

* `POST /internal/sync/seed` (protected) → kicks full import
* `POST /internal/sync/webhook` → receives Woo webhooks, enqueues targeted sync
* `GET /internal/health` → liveness/readiness

---

# 5) Import & sync logic (nuts & bolts)

**Auth & base URL**

* Use consumer key/secret (from Woo), HMAC auth to `/wp-json/wc/v3/...`. Ensure **permalinks** are not “Plain.” ([The WooCommerce Developer Blog][2])

**Products**

* Pull with `?orderby=modified&order=asc&per_page=100` and, after the first run, with `?modified_after=ISO` to minimize payload. Persist `date_modified_gmt`. ([woocommerce.github.io][1])

**Variations**

* For each `variable` product or any product reporting `variations` length > 0, page through `/products/{id}/variations`. Store **variation image** (and any array) so PDP can swap gallery on option change. ([woocommerce.github.io][8])

**Categories**

* `GET /products/categories` and mirror `id/name/slug/parent/image/menu_order/count`. ([woocommerce.github.io][7])

**Webhooks**

* Configure topics: `product.created`, `product.updated`, `product.deleted`, plus category equivalents. Each webhook posts `{resource, id}` to your `/internal/sync/webhook`. ([Pantheon][10])

**Conditional requests**

* Keep `ETag` or `Last-Modified` per result page to send `If-None-Match` / `If-Modified-Since`. If the server returns **304**, skip DB writes. (Even if a specific Woo setup doesn’t emit ETags on all endpoints, your client can still leverage `modified_after`.) ([Medium][5])

**Caching on the Woo side**

* If the store uses REST caching (e.g., W3TC Pro), responses purge on “Last Modified.” Be aware when testing freshness. ([BoldGrid][11])

**Rate limiting & backoff**

* Batch requests (≤25/10s as a safe heuristic), exponential backoff on 429/5xx. ([The WooCommerce Developer Blog][6])

---

# 6) Developer checklist (build order)

1. **Scaffold** NestJS service (api) + worker (BullMQ) + PostgreSQL + Redis (docker-compose).
2. **Prisma schema** for tables above → `prisma migrate`.
3. **Woo client**: sign requests; base pagination helper.
4. **Seed command**: import categories → products → variations (+ images).
5. **Webhook endpoint** + signature verification; enqueue product/category sync jobs. ([WooCommerce][3])
6. **5-min cron** (BullMQ repeatable job):

   * Fetch changed categories/products since `last_modified_gmt`.
   * Respect `ETag`/`If-Modified-Since`.
7. **Upsert logic**: transactional writes; tombstone on delete.
8. **Public read endpoints** for Next.js PLP/PDP.
9. **PDP behavior**: ensure **variant selection instantly swaps images** using pre-joined `variation_images`.
10. **Observability**: request logs, job metrics, error alerts.

---

# 7) Example Prisma model snippets (abridged)

```prisma
model Category {
  id                BigInt   @id
  name              String
  slug              String   @unique
  parentId          BigInt?
  description       String?
  display           String?
  imageId           BigInt?
  imageSrc          String?
  menuOrder         Int?
  count             Int?
  dateCreatedGmt    DateTime?
  dateModifiedGmt   DateTime?
  updatedAt         DateTime @default(now())
  products          ProductCategory[]
}

model Product {
  id                BigInt   @id
  name              String
  slug              String   @unique
  type              String?
  status            String?
  permalink         String?
  sku               String?
  price             Decimal? @db.Decimal(12,2)
  regularPrice      Decimal? @db.Decimal(12,2)
  salePrice         Decimal? @db.Decimal(12,2)
  onSale            Boolean? 
  manageStock       Boolean?
  stockQuantity     Int?
  stockStatus       String?
  taxStatus         String?
  taxClass          String?
  weight            String?
  dimensionsJson    Json?
  shortDescription  String?
  description       String?
  featured          Boolean?
  catalogVisibility String?
  dateCreatedGmt    DateTime?
  dateModifiedGmt   DateTime?
  purchasable       Boolean?
  virtual           Boolean?
  downloadable      Boolean?
  rawJson           Json?
  updatedAt         DateTime @default(now())
  images            ProductImage[]
  categories        ProductCategory[]
  attributes        ProductAttribute[]
  variations        ProductVariation[]
}

model ProductImage {
  id         BigInt  @id
  productId  BigInt
  src        String
  alt        String?
  name       String?
  position   Int?
  updatedAt  DateTime @default(now())
  product    Product  @relation(fields: [productId], references: [id])
}

model ProductCategory {
  productId  BigInt
  categoryId BigInt
  product    Product  @relation(fields: [productId], references: [id])
  category   Category @relation(fields: [categoryId], references: [id])
  @@id([productId, categoryId])
}

model ProductAttribute {
  productId BigInt
  name      String
  values    String[]  // Woo "options"
  position  Int?
  visible   Boolean?
  variation Boolean?
  product   Product   @relation(fields: [productId], references: [id])
  @@id([productId, name])
}

model ProductVariation {
  id               BigInt  @id
  productId        BigInt
  sku              String?
  price            Decimal? @db.Decimal(12,2)
  regularPrice     Decimal? @db.Decimal(12,2)
  salePrice        Decimal? @db.Decimal(12,2)
  onSale           Boolean?
  manageStock      Boolean?
  stockQuantity    Int?
  stockStatus      String?
  dateCreatedGmt   DateTime?
  dateModifiedGmt  DateTime?
  updatedAt        DateTime @default(now())
  product          Product  @relation(fields: [productId], references: [id])
  attributes       VariationAttribute[]
  images           VariationImage[]
}

model VariationAttribute {
  variationId BigInt
  name        String
  option      String
  variation   ProductVariation @relation(fields: [variationId], references: [id])
  @@id([variationId, name])
}

model VariationImage {
  id           BigInt @id
  variationId  BigInt
  src          String
  alt          String?
  position     Int?
  variation    ProductVariation @relation(fields: [variationId], references: [id])
}

model SyncCursor {
  resource     String  @id  // e.g., "products", "categories", "variations:123"
  lastModified DateTime?
  etag         String?
  page         Int?
  updatedAt    DateTime @default(now())
}
```

---

## Notes & gotchas to remember

* **Variant images:** Variations do expose their own `image` (and can be extended to multiple). Mirror that so **PDP gallery changes on selection** without a new request. ([woocommerce.github.io][8], [Stack Overflow][9])
* **Permalinks:** Ensure the WP site permalinks are not “Plain,” or the REST routes won’t work. ([The WooCommerce Developer Blog][2])
* **Categories schema:** Use Woo’s category fields (id/slug/parent/image/menu\_order/count) so PLPs filter quickly. ([woocommerce.github.io][7])
* **Webhooks over pure polling:** Reduces load and catches deletes/edge cases faster; keep 5-min poll as resilience. ([WooCommerce][3], [The WooCommerce Developer Blog][4])

---

If you want, I can generate:

* a **NestJS module scaffold** (controllers/services/queues) and
* a **Prisma schema file** ready to paste + a seed script that hits `/wc/v3` and fills all these tables.
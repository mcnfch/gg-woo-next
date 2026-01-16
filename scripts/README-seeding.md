# Product Seeding Scripts

## Overview

We have split product seeding into two approaches:

### 1. Full Seed (`seed-products-full.js`)
- **Purpose**: Complete database refresh
- **What it does**:
  - Wipes ALL existing product data
  - Rebuilds entire product catalog from WooCommerce
  - Imports all products, variations, images, attributes
- **When to use**:
  - Initial setup
  - After major WooCommerce changes
  - When database becomes corrupted
  - When you want a completely fresh start

```bash
node scripts/seed-products-full.js
```

### 2. Differential Seed (`seed-products-differential.js`)
- **Purpose**: Update only what's changed
- **What it does**:
  - Compares WooCommerce `date_modified` with database
  - Only imports NEW products
  - Only updates CHANGED products
  - Preserves existing data (ratings, custom fields, etc.)
- **When to use**:
  - Daily/weekly updates
  - After adding new products to WooCommerce
  - Regular maintenance
  - When you want to preserve custom database changes

```bash
node scripts/seed-products-differential.js
```

### 3. Legacy Seed (`seed-products.js`)
- **Status**: Keep for backup but prefer the new scripts
- **Issues**: Has variation image import bugs
- **Recommendation**: Use full/differential instead

## Variation Image Fix

Both new scripts ensure ALL variation images are properly imported:
- Fetches each product's variations from WooCommerce API
- Imports every variation image (not just the first one)
- Handles unique images per variation correctly
- Fixes the "missing variant swatches" problem permanently

## Usage Recommendations

**First time setup:**
```bash
node scripts/seed-products-full.js
```

**Regular updates:**
```bash
node scripts/seed-products-differential.js
```

**After major WooCommerce changes:**
```bash
node scripts/seed-products-full.js
```
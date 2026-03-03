#!/usr/bin/env npx ts-node

/**
 * Export all products from WooCommerce to JSON
 * Run with: npx ts-node scripts/export-products.ts
 */

import * as fs from 'fs';
import * as path from 'path';

interface WooProduct {
  id: number;
  name: string;
  slug: string;
  description: string;
  short_description: string;
}

interface ExportedProduct {
  id: number;
  title: string;
  slug: string;
  description: string;
  short_description: string;
}

async function fetchAllProducts(): Promise<WooProduct[]> {
  const url = process.env.WOOCOMMERCE_URL || process.env.NEXT_PUBLIC_WOOCOMMERCE_URL;
  const key = process.env.WOOCOMMERCE_KEY || process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY;
  const secret = process.env.WOOCOMMERCE_SECRET || process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET;

  if (!url || !key || !secret) {
    throw new Error('WooCommerce configuration missing. Check your environment variables.');
  }

  const baseUrl = url.replace(/\/$/, '');
  const auth = Buffer.from(`${key}:${secret}`).toString('base64');
  
  const allProducts: WooProduct[] = [];
  let page = 1;
  const perPage = 100;

  console.log('Fetching products from WooCommerce...');

  while (true) {
    const apiUrl = `${baseUrl}/wp-json/wc/v3/products?status=publish&per_page=${perPage}&page=${page}`;
    
    const response = await fetch(apiUrl, {
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`WooCommerce API error: ${response.status}`);
    }

    const products: WooProduct[] = await response.json();
    allProducts.push(...products);
    
    console.log(`  Page ${page}: ${products.length} products (total: ${allProducts.length})`);

    if (products.length < perPage) break;
    page++;

    if (page > 50) {
      console.warn('Hit 50 page limit');
      break;
    }
  }

  return allProducts;
}

async function main() {
  try {
    const products = await fetchAllProducts();
    
    const exportData: ExportedProduct[] = products.map(p => ({
      id: p.id,
      title: p.name,
      slug: p.slug,
      description: p.description,
      short_description: p.short_description,
    }));

    const outputPath = path.join(process.cwd(), 'products-export.json');
    fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));
    
    console.log(`\nExported ${exportData.length} products to ${outputPath}`);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

main();

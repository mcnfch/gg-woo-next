#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const https = require('https');
const dotenv = require('dotenv');

// Load environment variables from .env file
const envPath = path.resolve(__dirname, '../testing/.env');
dotenv.config({ path: envPath });

// WooCommerce credentials and store URL from environment variables
const storeUrl = process.env.NEXT_PUBLIC_WOOCOMMERCE_URL || 'https://ggbe.groovygallerydesigns.com';
const consumerKey = process.env.NEXT_PUBLIC_WOOCOMMERCE_KEY;
const consumerSecret = process.env.NEXT_PUBLIC_WOOCOMMERCE_SECRET;

if (!consumerKey || !consumerSecret) {
  console.error('Error: WooCommerce API credentials not found in environment variables');
  process.exit(1);
}

// Create data directory if it doesn't exist
const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Output file path
const outputFile = path.join(dataDir, 'products.json');

/**
 * Make a request to the WooCommerce REST API
 * @param {string} endpoint - API endpoint
 * @param {Object} params - Query parameters
 * @returns {Promise<Object>} - JSON response
 */
function makeRequest(endpoint, params = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${storeUrl}/wp-json/wc/v3${endpoint}`);
    
    // Add query parameters
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
    
    // Add authentication
    url.searchParams.append('consumer_key', consumerKey);
    url.searchParams.append('consumer_secret', consumerSecret);
    
    https.get(url, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve(jsonData);
        } catch (error) {
          reject(new Error(`Failed to parse JSON: ${error.message}`));
        }
      });
    }).on('error', (error) => {
      reject(new Error(`Request failed: ${error.message}`));
    });
  });
}

/**
 * Extract required data from a product
 * @param {Object} product - WooCommerce product object
 * @returns {Object} - Extracted product data
 */
function extractProductData(product) {
  // Get primary image and all images
  const images = product.images.map(img => ({
    url: img.src,
    alt_text: img.alt || null,
    is_featured: img.id === product.featured_image?.id
  }));
  
  // Find the featured image or use the first image as primary
  const primaryImage = images.find(img => img.is_featured) || images[0] || null;
  
  return {
    id: product.id,
    title: product.name,
    description: product.description,
    slug: product.slug,
    images: images,
    primary_image: primaryImage ? primaryImage.url : null,
    primary_image_alt: primaryImage ? primaryImage.alt_text : null,
    tags: product.tags.map(tag => tag.name),
    created_date: product.date_created
  };
}

/**
 * Fetch all products from the WooCommerce REST API
 * @returns {Promise<Array>} - Array of products
 */
async function fetchAllProducts() {
  const allProducts = [];
  let page = 1;
  const perPage = 100; // Maximum allowed by WooCommerce
  
  console.log('Fetching products from WooCommerce API...');
  
  while (true) {
    console.log(`Fetching page ${page}...`);
    
    const products = await makeRequest('/products', {
      page,
      per_page: perPage,
      status: 'publish'
    });
    
    if (!products || products.length === 0) {
      break;
    }
    
    const extractedProducts = products.map(extractProductData);
    allProducts.push(...extractedProducts);
    
    if (products.length < perPage) {
      break; // Last page
    }
    
    page++;
  }
  
  return allProducts;
}

// Main function
async function main() {
  try {
    console.log(`Using WooCommerce API at ${storeUrl}`);
    
    const products = await fetchAllProducts();
    
    console.log(`Successfully fetched ${products.length} products`);
    
    // Write to file
    fs.writeFileSync(
      outputFile,
      JSON.stringify({ products }, null, 2)
    );
    
    console.log(`Products data saved to ${outputFile}`);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

// Run the script
main();

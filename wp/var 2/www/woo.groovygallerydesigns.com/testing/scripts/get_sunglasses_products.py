#!/usr/bin/env python3
"""
Script to fetch all products from the Festival Rave Sunglasses category (ID: 379).
Saves the product data to a JSON file.
"""

import os
import json
import requests
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env file
env_path = Path('/var/www/woo.groovygallerydesigns.com/testing/.env')
load_dotenv(dotenv_path=env_path)

# WooCommerce API credentials
WC_URL = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_URL', 'https://ggbe.groovygallerydesigns.com')
WC_KEY = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_KEY', 'ck_1d3be37a20fea4c94008a811e47a6da4ce7d2a84')
WC_SECRET = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_SECRET', 'cs_421c371c35b4f941d125918a2488f4814be07565')

# Category ID to fetch products from
CATEGORY_ID = 379  # Festival Rave Sunglasses

# Output file path
OUTPUT_DIR = '/var/www/woo.groovygallerydesigns.com/testing/data'
OUTPUT_FILE = os.path.join(OUTPUT_DIR, 'festival-rave-sunglasses.json')

def get_products_by_category(category_id):
    """Fetch all products from a specific category using WooCommerce REST API"""
    print(f"Fetching products from category ID: {category_id}...")
    
    # WooCommerce REST API endpoint for products
    endpoint = f"{WC_URL}/wp-json/wc/v3/products"
    
    # Parameters for the API request
    params = {
        'category': category_id,
        'per_page': 100,  # Maximum allowed per page
        'page': 1
    }
    
    all_products = []
    
    while True:
        print(f"Fetching page {params['page']}...")
        
        # Make the API request
        response = requests.get(
            endpoint, 
            params=params,
            auth=(WC_KEY, WC_SECRET)
        )
        
        # Check if the request was successful
        if response.status_code != 200:
            print(f"Error fetching products: {response.status_code} {response.text}")
            break
        
        # Parse the JSON response
        products = response.json()
        
        # Break if no products were returned
        if not products:
            break
            
        # Add the products to our list
        all_products.extend(products)
        print(f"Retrieved {len(products)} products from page {params['page']}")
        
        # Check if we've reached the last page
        if len(products) < params['per_page']:
            break
            
        # Move to the next page
        params['page'] += 1
    
    print(f"Total products retrieved: {len(all_products)}")
    return all_products

def save_to_json(products, category_id, category_name):
    """Save products to JSON file"""
    # Add metadata about the export
    data = {
        'metadata': {
            'exported_at': datetime.now().isoformat(),
            'category_id': category_id,
            'category_name': category_name,
            'total_products': len(products)
        },
        'products': products
    }
    
    # Create output directory if it doesn't exist
    os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
    
    # Write the data to the JSON file
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"Products saved to {OUTPUT_FILE}")

def main():
    """Main function to fetch and save product data"""
    print(f"Starting product export at {datetime.now().isoformat()}")
    
    # Get products from the specified category
    products = get_products_by_category(CATEGORY_ID)
    
    # Save to JSON file
    save_to_json(products, CATEGORY_ID, "Festival Rave Sunglasses")
    
    print(f"Export completed at {datetime.now().isoformat()}")
    print(f"Total products exported: {len(products)}")

if __name__ == "__main__":
    main()

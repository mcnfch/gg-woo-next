#!/usr/bin/env python3
"""
Script to fetch all WooCommerce product categories and save them to a JSON file.
Uses the WooCommerce REST API to get category data.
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

# Output file path
OUTPUT_DIR = '/var/www/woo.groovygallerydesigns.com/testing/data'
OUTPUT_FILE = os.path.join(OUTPUT_DIR, 'categories.json')

# Create output directory if it doesn't exist
os.makedirs(OUTPUT_DIR, exist_ok=True)

# WooCommerce API credentials
WC_URL = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_URL', 'https://ggbe.groovygallerydesigns.com')
WC_KEY = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_KEY', 'ck_1d3be37a20fea4c94008a811e47a6da4ce7d2a84')
WC_SECRET = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_SECRET', 'cs_421c371c35b4f941d125918a2488f4814be07565')

def get_categories_from_api():
    """Fetch categories using WooCommerce REST API"""
    print("Fetching categories from WooCommerce API...")
    
    # WooCommerce REST API endpoint for categories
    endpoint = f"{WC_URL}/wp-json/wc/v3/products/categories"
    params = {
        'per_page': 100,  # Maximum allowed per page
    }
    
    all_categories = []
    page = 1
    
    while True:
        params['page'] = page
        response = requests.get(
            endpoint, 
            params=params,
            auth=(WC_KEY, WC_SECRET)
        )
        
        if response.status_code != 200:
            print(f"Error fetching categories: {response.status_code} {response.text}")
            break
        
        categories = response.json()
        if not categories:
            break
            
        all_categories.extend(categories)
        print(f"Retrieved {len(categories)} categories from page {page}")
        
        # Check if we've reached the last page
        if len(categories) < params['per_page']:
            break
            
        page += 1
    
    print(f"Total categories from API: {len(all_categories)}")
    return all_categories

def save_to_json(categories):
    """Save categories to JSON file"""
    # Add metadata about the export
    data = {
        'metadata': {
            'exported_at': datetime.now().isoformat(),
            'total_categories': len(categories)
        },
        'categories': categories
    }
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    
    print(f"Categories saved to {OUTPUT_FILE}")

def main():
    """Main function to fetch and save category data"""
    print(f"Starting category export at {datetime.now().isoformat()}")
    
    # Get categories from API
    categories = get_categories_from_api()
    
    # Save to JSON file
    save_to_json(categories)
    
    print(f"Export completed at {datetime.now().isoformat()}")
    print(f"Total categories exported: {len(categories)}")

if __name__ == "__main__":
    main()

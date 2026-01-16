#!/usr/bin/env python3
"""
Script to update slugs and permalinks based on optimized titles.

This script:
1. Reads the optimized product data JSON file
2. For each product, converts the title to a slug format (lowercase, spaces to hyphens)
3. Updates the slug and permalink fields
4. Saves the updated JSON back to the file
"""

import json
import re
import logging
from pathlib import Path

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("slug_update.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Input and output file paths
INPUT_FILE = '/var/www/woo.groovygallerydesigns.com/testing/data/festival-rave-outfits-optimized.json'
OUTPUT_FILE = '/var/www/woo.groovygallerydesigns.com/testing/data/festival-rave-outfits-optimized-with-slugs.json'
BACKUP_FILE = '/var/www/woo.groovygallerydesigns.com/testing/data/festival-rave-outfits-optimized-backup.json'

# Base URL for permalinks
BASE_URL = 'https://ggbe.groovygallerydesigns.com/product/'

def create_slug(title):
    """Convert a title to a slug format (lowercase, spaces to hyphens, remove special chars)"""
    # Convert to lowercase
    slug = title.lower()
    
    # Replace spaces with hyphens
    slug = slug.replace(' ', '-')
    
    # Remove special characters
    slug = re.sub(r'[^a-z0-9-]', '', slug)
    
    # Replace multiple hyphens with a single hyphen
    slug = re.sub(r'-+', '-', slug)
    
    # Remove leading and trailing hyphens
    slug = slug.strip('-')
    
    return slug

def update_product_slugs(products):
    """Update slugs and permalinks for each product"""
    updated_count = 0
    
    for product in products:
        if 'name' in product:
            title = product['name']
            new_slug = create_slug(title)
            new_permalink = f"{BASE_URL}{new_slug}/"
            
            # Log the changes
            logger.info(f"Product ID: {product['id']}")
            logger.info(f"  Original slug: {product.get('slug', 'N/A')}")
            logger.info(f"  New slug: {new_slug}")
            logger.info(f"  Original permalink: {product.get('permalink', 'N/A')}")
            logger.info(f"  New permalink: {new_permalink}")
            
            # Update the product
            product['slug'] = new_slug
            product['permalink'] = new_permalink
            updated_count += 1
    
    logger.info(f"Updated {updated_count} products")
    return products

def main():
    """Main function to update slugs and permalinks"""
    logger.info("Starting slug and permalink update process")
    
    try:
        # Load the input file
        with open(INPUT_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Create a backup of the original file
        with open(BACKUP_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        logger.info(f"Created backup at {BACKUP_FILE}")
        
        # Extract products from the data
        products = data.get('products', [])
        if not products:
            logger.error("No products found in the input file")
            return
        
        logger.info(f"Found {len(products)} products to process")
        
        # Update slugs and permalinks
        updated_products = update_product_slugs(products)
        
        # Update the data with updated products
        data['products'] = updated_products
        
        # Save the updated data
        with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        
        logger.info(f"Update complete. Saved to {OUTPUT_FILE}")
        
    except Exception as e:
        logger.error(f"An error occurred: {e}")

if __name__ == "__main__":
    main()

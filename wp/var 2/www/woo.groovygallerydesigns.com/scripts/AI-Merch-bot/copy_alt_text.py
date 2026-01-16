#!/usr/bin/env python3
"""
Script to copy alt text from the first image to all other images in a product.
"""

import json
import logging
import os
import sys
import time

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger('alt-text-copier')

# File paths
INPUT_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/optimized_products.json"
OUTPUT_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/final_products.json"

def main():
    """Main function to process the optimized data and copy alt text."""
    # Load optimized data
    logger.info(f"Loading optimized data from {INPUT_DATA_PATH}")
    try:
        with open(INPUT_DATA_PATH, 'r', encoding='utf-8') as file:
            data = json.load(file)
    except Exception as e:
        logger.error(f"Failed to load optimized data: {e}")
        return
    
    products = data.get('products', [])
    logger.info(f"Loaded {len(products)} products")
    
    # Process each product
    updated_count = 0
    for i, product in enumerate(products):
        try:
            product_id = product.get('id', 'unknown')
            product_title = product.get('title', 'unknown')
            logger.info(f"Processing product {i+1} of {len(products)}: {product_id} - {product_title}")
            
            # Get images array
            images = product.get('images', [])
            if not images:
                logger.warning(f"No images found for product {product_id}")
                continue
                
            # Get alt text from first image
            first_image = images[0]
            alt_text = first_image.get('alt_text')
            
            if not alt_text:
                logger.warning(f"No alt text found in first image for product {product_id}")
                continue
                
            # Copy alt text to all other images
            updated_images = 0
            for image in images[1:]:
                if not image.get('alt_text'):
                    image['alt_text'] = alt_text
                    updated_images += 1
            
            logger.info(f"Updated alt text for {updated_images} additional images for product {product_id}")
            if updated_images > 0:
                updated_count += 1
            
        except Exception as e:
            logger.error(f"Error processing product {product.get('id', 'unknown')}: {e}")
    
    # Create output data structure
    output_data = {
        'products': products,
        'count': len(products),
        'updated_products_count': updated_count,
        'generated_at': time.strftime('%Y-%m-%d %H:%M:%S')
    }
    
    # Save the updated data
    logger.info(f"Saving updated data to {OUTPUT_DATA_PATH}")
    try:
        with open(OUTPUT_DATA_PATH, 'w', encoding='utf-8') as file:
            json.dump(output_data, file, ensure_ascii=False, indent=2)
        logger.info(f"Alt text update completed successfully. Updated {updated_count} products.")
    except Exception as e:
        logger.error(f"Failed to save updated data: {e}")

if __name__ == "__main__":
    main()

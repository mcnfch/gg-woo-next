#!/usr/bin/env python3
"""
Script to import optimized product data from JSON into WordPress/WooCommerce.
"""

import json
import logging
import os
import subprocess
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
logger = logging.getLogger('product-importer')

# File paths
INPUT_DATA_PATH = "/var/www/woo.groovygallerydesigns.com/data/final_products.json"
WP_PATH = "/var/www/woo.groovygallerydesigns.com"

def run_wp_command(cmd, allow_fail=False):
    """Run a WordPress CLI command."""
    full_cmd = f"cd {WP_PATH} && wp {cmd} --allow-root"
    logger.info(f"Running command: {full_cmd}")
    
    try:
        result = subprocess.run(
            full_cmd, 
            shell=True, 
            check=not allow_fail,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True
        )
        if result.returncode == 0:
            return result.stdout.strip()
        else:
            logger.error(f"Command failed: {result.stderr}")
            if not allow_fail:
                raise Exception(f"Command failed: {result.stderr}")
            return None
    except Exception as e:
        logger.error(f"Error executing command: {e}")
        if not allow_fail:
            raise
        return None

def update_product_post(product_id, title, description, slug):
    """Update the product post (title, description, slug)."""
    
    # Escape quotes for shell
    title_escaped = title.replace('"', '\\"')
    description_escaped = description.replace('"', '\\"')
    slug_escaped = slug.replace('"', '\\"')
    
    # Update post
    cmd = f'post update {product_id} --post_title="{title_escaped}" --post_content="{description_escaped}" --post_name="{slug_escaped}"'
    return run_wp_command(cmd)

def update_image_alt_text(attachment_id, alt_text):
    """Update image alt text."""
    if not alt_text:
        logger.warning(f"No alt text provided for attachment {attachment_id}, skipping")
        return None
    
    # Escape quotes for shell
    alt_text_escaped = alt_text.replace('"', '\\"')
    
    # Update alt text using post meta
    cmd = f'post meta update {attachment_id} _wp_attachment_image_alt "{alt_text_escaped}"'
    return run_wp_command(cmd, allow_fail=True)

def get_image_id_by_url(image_url):
    """Get the attachment ID from the image URL."""
    # Extract the filename from URL
    image_filename = image_url.split('/')[-1]
    
    # Query for the attachment by filename
    cmd = f'post list --post_type=attachment --field=ID --search="{image_filename}"'
    result = run_wp_command(cmd, allow_fail=True)
    
    if result and result.strip():
        # If multiple IDs returned, get the first one
        attachment_ids = result.strip().split('\n')
        return attachment_ids[0]
    
    return None

def main():
    """Main function to import products into WordPress."""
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
    success_count = 0
    error_count = 0
    
    for i, product in enumerate(products):
        try:
            product_id = product.get('id')
            title = product.get('title')
            description = product.get('description')
            slug = product.get('slug')
            images = product.get('images', [])
            
            if not product_id or not title:
                logger.warning(f"Missing product ID or title for product {i+1}, skipping")
                continue
                
            logger.info(f"Processing product {i+1} of {len(products)}: {product_id} - {title}")
            
            # Update product post
            logger.info(f"Updating product post {product_id}")
            update_product_post(product_id, title, description, slug)
            
            # Update image alt texts
            image_count = 0
            for image in images:
                image_url = image.get('url')
                alt_text = image.get('alt_text')
                
                if not image_url or not alt_text:
                    continue
                
                # Get attachment ID
                attachment_id = get_image_id_by_url(image_url)
                if attachment_id:
                    logger.info(f"Updating alt text for image {attachment_id} ({image_url})")
                    update_image_alt_text(attachment_id, alt_text)
                    image_count += 1
                else:
                    logger.warning(f"Could not find attachment ID for image URL: {image_url}")
            
            logger.info(f"Updated {image_count} images for product {product_id}")
            success_count += 1
            
            # Avoid overwhelming the server, add a small delay
            time.sleep(0.2)
            
        except Exception as e:
            logger.error(f"Error processing product {product.get('id', 'unknown')}: {e}")
            error_count += 1
    
    logger.info(f"Import completed. Successfully updated {success_count} products. Errors: {error_count}")

if __name__ == "__main__":
    main()

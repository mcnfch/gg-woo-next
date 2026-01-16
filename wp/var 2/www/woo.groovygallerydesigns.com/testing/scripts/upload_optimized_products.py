#!/usr/bin/env python3
"""
Script to upload optimized product data to WooCommerce using the REST API.

This script:
1. Reads the optimized product data from JSON file
2. Authenticates with the WooCommerce REST API
3. For each product, sends a PUT request to update its data
4. Handles API rate limits and errors
"""

import os
import json
import time
import logging
import requests
import sys
from pathlib import Path
from dotenv import load_dotenv
from requests.auth import HTTPBasicAuth

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler("woo_upload.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Load environment variables
env_path = Path('/var/www/woo.groovygallerydesigns.com/testing/.env')
load_dotenv(dotenv_path=env_path)

# WooCommerce API credentials
WOO_URL = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_URL')
WOO_KEY = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_KEY')
WOO_SECRET = os.getenv('NEXT_PUBLIC_WOOCOMMERCE_SECRET')

# Default input file path
DEFAULT_INPUT_FILE = '/var/www/woo.groovygallerydesigns.com/testing/data/festival-rave-outfits-optimized.json'

# Parse command-line arguments if provided
if len(sys.argv) > 1:
    INPUT_FILE = sys.argv[1]
    logger.info(f"Using input file from command line: {INPUT_FILE}")
else:
    INPUT_FILE = DEFAULT_INPUT_FILE
    logger.info(f"Using default input file: {INPUT_FILE}")

# WooCommerce API endpoint
API_ENDPOINT = f"{WOO_URL}/wp-json/wc/v3/products"

def update_product(product_id, product_data):
    """
    Update a product in WooCommerce using the REST API
    
    Args:
        product_id (int): The ID of the product to update
        product_data (dict): The product data to update
        
    Returns:
        dict: The updated product data from the API response
    """
    # Extract only the fields we want to update
    update_data = {
        "name": product_data.get("name", ""),
        "slug": product_data.get("slug", ""),
        "short_description": product_data.get("short_description", ""),
        "description": product_data.get("description", ""),
        "images": []
    }
    
    # Include images with alt text
    for image in product_data.get("images", []):
        update_data["images"].append({
            "id": image.get("id"),
            "alt": image.get("alt", "")
        })
    
    # Make the API request
    endpoint = f"{API_ENDPOINT}/{product_id}"
    logger.info(f"Updating product {product_id} at {endpoint}")
    
    try:
        response = requests.put(
            endpoint,
            auth=HTTPBasicAuth(WOO_KEY, WOO_SECRET),
            json=update_data,
            headers={"Content-Type": "application/json"}
        )
        
        # Log the response status and headers
        logger.info(f"Response status: {response.status_code}")
        logger.info(f"Response headers: {response.headers}")
        
        # Check if the request was successful
        response.raise_for_status()
        
        # Parse the response JSON
        updated_product = response.json()
        logger.info(f"Successfully updated product {product_id}")
        
        return updated_product
    
    except requests.exceptions.HTTPError as e:
        logger.error(f"HTTP error updating product {product_id}: {e}")
        logger.error(f"Response content: {response.text}")
        return None
    
    except requests.exceptions.RequestException as e:
        logger.error(f"Error updating product {product_id}: {e}")
        return None

def main():
    """Main function to upload optimized product data to WooCommerce"""
    logger.info("Starting product upload process")
    
    try:
        # Load the input file
        with open(INPUT_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        # Extract products from the data
        products = data.get('products', [])
        if not products:
            logger.error("No products found in the input file")
            return
        
        logger.info(f"Found {len(products)} products to upload")
        
        # Update each product
        success_count = 0
        error_count = 0
        
        for i, product in enumerate(products):
            logger.info(f"Processing product {i+1}/{len(products)}: {product['id']} - {product['name']}")
            
            # Update the product
            updated_product = update_product(product['id'], product)
            
            if updated_product:
                success_count += 1
            else:
                error_count += 1
            
            # Add a small delay to avoid rate limiting
            time.sleep(1)
        
        logger.info(f"Upload complete. {success_count} products updated successfully, {error_count} errors.")
        
    except Exception as e:
        logger.error(f"An error occurred: {e}")

if __name__ == "__main__":
    main()

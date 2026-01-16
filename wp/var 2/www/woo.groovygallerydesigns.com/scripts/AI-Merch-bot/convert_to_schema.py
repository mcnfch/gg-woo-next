#!/usr/bin/env python3
"""
Convert product JSON to database schema format for direct SQL import
"""

import json
import time

# File paths
INPUT_FILE = "/var/www/woo.groovygallerydesigns.com/data/final_products.json"
OUTPUT_FILE = "/var/www/woo.groovygallerydesigns.com/data/sql_ready_products.json"

def main():
    """Main conversion function"""
    print(f"Reading data from {INPUT_FILE}")
    
    # Load input data
    with open(INPUT_FILE, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    products = data.get('products', [])
    print(f"Found {len(products)} products to convert")
    
    # Create output data structure
    sql_data = {
        "posts": [],
        "postmeta": [],
        "attachment_alt_text": []
    }
    
    # Process each product
    for product in products:
        product_id = product.get('id')
        title = product.get('title')
        description = product.get('description', '')
        slug = product.get('slug')
        images = product.get('images', [])
        
        if not product_id or not title:
            continue
        
        # Add product post update
        sql_data["posts"].append({
            "ID": product_id,
            "post_title": title,
            "post_content": description,
            "post_name": slug
        })
        
        # Add product optimized flag
        sql_data["postmeta"].append({
            "post_id": product_id,
            "meta_key": "_optimized",
            "meta_value": "1"
        })
        
        # Process image alt texts
        for image in images:
            alt_text = image.get('alt_text')
            image_url = image.get('url')
            
            if alt_text and image_url:
                # Extract filename for attachment lookup
                filename = image_url.split('/')[-1]
                
                sql_data["attachment_alt_text"].append({
                    "url": image_url,
                    "filename": filename,
                    "alt_text": alt_text
                })
    
    # Add metadata
    sql_data["metadata"] = {
        "count": {
            "posts": len(sql_data["posts"]),
            "postmeta": len(sql_data["postmeta"]),
            "attachment_alt_text": len(sql_data["attachment_alt_text"])
        },
        "generated_at": time.strftime('%Y-%m-%d %H:%M:%S')
    }
    
    # Save output file
    print(f"Writing SQL-ready data to {OUTPUT_FILE}")
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(sql_data, f, indent=2)
    
    print("Conversion complete:")
    print(f"  Posts: {len(sql_data['posts'])}")
    print(f"  Postmeta: {len(sql_data['postmeta'])}")
    print(f"  Image alt texts: {len(sql_data['attachment_alt_text'])}")
    
if __name__ == "__main__":
    main()

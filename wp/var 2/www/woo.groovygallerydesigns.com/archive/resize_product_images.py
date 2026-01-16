#!/usr/bin/env python3
import os
import mysql.connector
from PIL import Image

# Configuration
DB_CONFIG = {
    'database': 'woo_groovy',
    'user': 'wpuser',
    'password': 'way2mcnfch@WSX',
    'host': 'localhost'
}

TARGET_SIZE = (500, 500)  # Minimum size required by Meta
QUALITY = 95  # High quality for resized images
UPLOADS_DIR = '/var/www/woo.groovygallerydesigns.com/wp-content/uploads/'

def get_all_product_images():
    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor(dictionary=True)
    
    query = """
    WITH product_ids AS (
        SELECT p.ID 
        FROM wp_posts p 
        WHERE p.post_title IN (
            'Vibrant Crochet Skirt - Bohemian Festival Bottoms',
            'Bold Cat-Eye Rave Sunglasses - Festival Shades'
        )
    )
    SELECT DISTINCT 
        p.ID as product_id,
        p.post_title as product_title,
        a.ID as image_id,
        pm.meta_value as file_path,
        CASE 
            WHEN gallery.meta_key = '_product_image_gallery' THEN 'variation'
            ELSE 'main'
        END as image_type
    FROM product_ids base
    JOIN wp_posts p ON p.ID = base.ID
    -- Get gallery images (which include variation images)
    JOIN wp_postmeta gallery ON p.ID = gallery.post_id AND gallery.meta_key = '_product_image_gallery'
    -- Get the actual image attachments
    JOIN wp_posts a ON FIND_IN_SET(a.ID, gallery.meta_value)
    -- Get the file path
    JOIN wp_postmeta pm ON a.ID = pm.post_id AND pm.meta_key = '_wp_attached_file'
    ORDER BY p.ID, a.ID;
    """
    
    cursor.execute(query)
    results = cursor.fetchall()
    cursor.close()
    conn.close()
    return results

def resize_image(file_path):
    # Open and resize image
    with Image.open(file_path) as img:
        # Convert to RGB if necessary
        if img.mode in ('RGBA', 'P'):
            img = img.convert('RGB')
        
        # Get current size
        width, height = img.size
        
        # Only resize if image is too small
        if width < TARGET_SIZE[0] or height < TARGET_SIZE[1]:
            # Calculate new dimensions maintaining aspect ratio
            ratio = max(TARGET_SIZE[0] / width, TARGET_SIZE[1] / height)
            new_size = (int(width * ratio), int(height * ratio))
            
            # Create backup
            backup_path = file_path + '.backup'
            if not os.path.exists(backup_path):
                os.system(f'cp "{file_path}" "{backup_path}"')
            
            # Resize using LANCZOS
            resized = img.resize(new_size, Image.LANCZOS)
            
            # Save with high quality
            resized.save(file_path, 'JPEG', quality=QUALITY, optimize=True)
            return new_size
        return (width, height)

def main():
    images = get_all_product_images()
    
    for img in images:
        try:
            file_path = os.path.join(UPLOADS_DIR, img['file_path'])
            print(f"\nProcessing {img['product_title']} ({img['image_type']} image)")
            print(f"File: {img['file_path']}")
            
            if not os.path.exists(file_path):
                print(f"File not found: {file_path}")
                continue
                
            size = resize_image(file_path)
            print(f"Size: {size[0]}x{size[1]} pixels")
            
        except Exception as e:
            print(f"Error processing image: {str(e)}")
            continue

if __name__ == "__main__":
    main()

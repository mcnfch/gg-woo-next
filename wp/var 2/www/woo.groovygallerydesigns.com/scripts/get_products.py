#!/usr/bin/env python3
import pymysql
import json
import os
from datetime import datetime

# Database connection details
DB_HOST = 'localhost'
DB_USER = 'wpuser'
DB_PASSWORD = 'way2mcnfch@WSX'
DB_NAME = 'woo_groovy'

# Output file path
OUTPUT_DIR = '/var/www/woo.groovygallerydesigns.com/data'
OUTPUT_FILE = os.path.join(OUTPUT_DIR, 'products.json')

def get_product_data():
    """Query the database for products and return structured data"""
    try:
        # Connect to the database
        connection = pymysql.connect(
            host=DB_HOST,
            user=DB_USER,
            password=DB_PASSWORD,
            database=DB_NAME,
            charset='utf8mb4',
            cursorclass=pymysql.cursors.DictCursor
        )
        
        print(f"Connected to database {DB_NAME}")
        
        products = []
        
        with connection.cursor() as cursor:
            # Query to get all published products with their titles and descriptions
            product_query = """
            SELECT 
                p.ID as product_id,
                p.post_title as title,
                p.post_content as description,
                p.post_name as slug,
                p.post_date as created_date
            FROM 
                wp_posts p
            WHERE 
                p.post_type = 'product' 
                AND p.post_status = 'publish'
            ORDER BY 
                p.post_date DESC
            """
            
            cursor.execute(product_query)
            all_products = cursor.fetchall()
            
            print(f"Found {len(all_products)} products")
            
            # For each product, get its featured image, gallery images, alt texts, and tags
            for product in all_products:
                product_id = product['product_id']
                
                # Get featured image
                image_query = """
                SELECT 
                    pm.meta_value as thumbnail_id
                FROM 
                    wp_postmeta pm
                WHERE 
                    pm.post_id = %s
                    AND pm.meta_key = '_thumbnail_id'
                """
                
                cursor.execute(image_query, (product_id,))
                thumbnail_result = cursor.fetchone()
                
                featured_image = None
                featured_image_alt = None
                
                # Process featured image
                if thumbnail_result and thumbnail_result['thumbnail_id']:
                    # Get image attachment URL and alt text
                    attachment_query = """
                    SELECT 
                        p.ID as attachment_id,
                        p.guid as url,
                        alt_pm.meta_value as alt_text
                    FROM 
                        wp_posts p
                    LEFT JOIN
                        wp_postmeta alt_pm ON p.ID = alt_pm.post_id AND alt_pm.meta_key = '_wp_attachment_image_alt'
                    WHERE 
                        p.ID = %s
                    """
                    
                    cursor.execute(attachment_query, (thumbnail_result['thumbnail_id'],))
                    attachment = cursor.fetchone()
                    
                    if attachment:
                        featured_image = attachment['url']
                        featured_image_alt = attachment['alt_text']
                
                # Get all gallery images
                gallery_query = """
                SELECT
                    pm.meta_value as gallery_ids
                FROM
                    wp_postmeta pm
                WHERE
                    pm.post_id = %s
                    AND pm.meta_key = '_product_image_gallery'
                """
                
                cursor.execute(gallery_query, (product_id,))
                gallery_result = cursor.fetchone()
                
                gallery_images = []
                
                # Process gallery images
                if gallery_result and gallery_result['gallery_ids']:
                    gallery_ids = gallery_result['gallery_ids'].split(',')
                    
                    for image_id in gallery_ids:
                        if image_id.strip():
                            # Get gallery image URL and alt text
                            gallery_image_query = """
                            SELECT
                                p.ID as attachment_id,
                                p.guid as url,
                                alt_pm.meta_value as alt_text
                            FROM
                                wp_posts p
                            LEFT JOIN
                                wp_postmeta alt_pm ON p.ID = alt_pm.post_id AND alt_pm.meta_key = '_wp_attachment_image_alt'
                            WHERE
                                p.ID = %s
                            """
                            
                            cursor.execute(gallery_image_query, (image_id.strip(),))
                            gallery_image = cursor.fetchone()
                            
                            if gallery_image:
                                gallery_images.append({
                                    'url': gallery_image['url'],
                                    'alt_text': gallery_image['alt_text']
                                })
                
                # Combine all images (featured and gallery)
                all_images = []
                
                if featured_image:
                    all_images.append({
                        'url': featured_image,
                        'alt_text': featured_image_alt,
                        'is_featured': True
                    })
                
                for img in gallery_images:
                    all_images.append({
                        'url': img['url'],
                        'alt_text': img['alt_text'],
                        'is_featured': False
                    })
                
                # Get product tags
                tag_query = """
                SELECT 
                    t.name, t.slug
                FROM 
                    wp_terms t
                JOIN 
                    wp_term_taxonomy tax ON t.term_id = tax.term_id
                JOIN 
                    wp_term_relationships rel ON tax.term_taxonomy_id = rel.term_taxonomy_id
                WHERE 
                    tax.taxonomy = 'product_tag'
                    AND rel.object_id = %s
                """
                
                cursor.execute(tag_query, (product_id,))
                tags_result = cursor.fetchall()
                
                tags = [{'name': tag['name'], 'slug': tag['slug']} for tag in tags_result]
                
                # Add the product with all images, alt texts, and tags to our results
                product_data = {
                    'id': product_id,
                    'title': product['title'],
                    'description': product['description'],
                    'slug': product['slug'],
                    'images': all_images,
                    'primary_image': featured_image,
                    'primary_image_alt': featured_image_alt,
                    'tags': tags,
                    'created_date': product['created_date'].strftime('%Y-%m-%d %H:%M:%S') if product['created_date'] else None
                }
                
                products.append(product_data)
        
        connection.close()
        return products
    
    except Exception as e:
        print(f"Error: {e}")
        return []

def save_to_json(data):
    """Save the product data to a JSON file"""
    try:
        # Ensure the directory exists
        os.makedirs(OUTPUT_DIR, exist_ok=True)
        
        # Write the data to the JSON file
        with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        
        print(f"Successfully saved data to {OUTPUT_FILE}")
        return True
    
    except Exception as e:
        print(f"Error saving to JSON: {e}")
        return False

def main():
    print("Starting product data extraction...")
    products = get_product_data()
    
    if products:
        result = {
            'products': products,
            'count': len(products),
            'generated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        }
        
        save_to_json(result)
        print(f"Extracted {len(products)} products")
    else:
        print("No products found or error occurred")

if __name__ == "__main__":
    main()

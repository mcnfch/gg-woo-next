-- SQL script to import optimized product data into WordPress/WooCommerce database
-- This script will update product titles, descriptions, and image alt text

-- First, create a temporary table to load JSON data
DROP TEMPORARY TABLE IF EXISTS temp_products;
CREATE TEMPORARY TABLE temp_products (
    json_data JSON
);

-- Load JSON data into temporary table
-- We'll use the wp-cli command to run this SQL and inject the JSON file content
SET @json_data = CONCAT('', LOAD_FILE('/var/www/woo.groovygallerydesigns.com/data/final_products.json'), '');
INSERT INTO temp_products (json_data) VALUES (@json_data);

-- Update product titles and descriptions in wp_posts table
UPDATE wp_posts AS p
JOIN JSON_TABLE(
    (SELECT json_data->'$.products' FROM temp_products),
    '$[*]' COLUMNS (
        id INT PATH '$.id',
        title VARCHAR(255) PATH '$.title',
        description TEXT PATH '$.description',
        slug VARCHAR(255) PATH '$.slug'
    )
) AS json_products ON p.ID = json_products.id
SET 
    p.post_title = json_products.title,
    p.post_content = json_products.description,
    p.post_name = json_products.slug
WHERE 
    p.post_type = 'product';

-- Update image alt text in wp_postmeta
-- First, we need to create a flattened list of all images with their alt text
DROP TEMPORARY TABLE IF EXISTS temp_image_alt_text;
CREATE TEMPORARY TABLE temp_image_alt_text (
    url VARCHAR(255),
    alt_text TEXT
);

-- Insert data into the flattened image table
-- This requires a second connection to read the JSON properly
-- We'll handle this with a PHP wrapper or separate SQL commands

-- For WordPress, update image alt text through wp_postmeta
-- Attachment IDs need to be resolved from URLs
-- We'll do this in the PHP wrapper around this SQL

-- Sample of how we'd update if we had the attachment IDs
-- UPDATE wp_postmeta AS pm
-- JOIN temp_attachment_ids AS tai ON pm.post_id = tai.attachment_id
-- SET pm.meta_value = tai.alt_text
-- WHERE pm.meta_key = '_wp_attachment_image_alt';

-- Report the update counts
SELECT 'Product update complete' AS message;

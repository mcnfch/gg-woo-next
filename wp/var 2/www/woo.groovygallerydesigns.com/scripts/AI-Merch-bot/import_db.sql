-- Import product data from JSON to WordPress database
-- Use this file with: wp db query --file=import_db.sql --allow-root

-- Create temporary table for JSON data
DROP TABLE IF EXISTS temp_json_import;
CREATE TEMPORARY TABLE temp_json_import (json_data LONGTEXT);

-- Load JSON data
-- This will be done via PHP wrapper

-- Update posts
UPDATE wp_posts p
JOIN JSON_TABLE(
  (SELECT json_data->'$.posts' FROM temp_json_import),
  '$[*]' COLUMNS (
    id BIGINT PATH '$.ID',
    post_title TEXT PATH '$.post_title',
    post_content LONGTEXT PATH '$.post_content',
    post_name VARCHAR(200) PATH '$.post_name'
  )
) AS j ON p.ID = j.id
SET 
  p.post_title = j.post_title,
  p.post_content = j.post_content,
  p.post_name = j.post_name
WHERE p.post_type = 'product';

-- Update alt text metadata
-- This requires a PHP wrapper to look up attachment IDs from filenames

-- First, let's create a backup of the postmeta table for these products
CREATE TABLE wp_postmeta_backup_sizes AS
SELECT pm.*
FROM wp_postmeta pm
JOIN wp_posts v ON pm.post_id = v.ID
JOIN wp_posts p ON v.post_parent = p.ID
JOIN wp_term_relationships tr ON p.ID = tr.object_id 
JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id 
WHERE tt.term_id = 372
AND p.post_type = 'product'
AND p.post_status = 'publish'
AND v.post_type = 'product_variation'
AND pm.meta_key = 'attribute_pa_size';

-- Now get all variations that need sizes
CREATE TEMPORARY TABLE variations_needing_sizes AS
SELECT 
    p.ID as parent_id,
    p.post_title,
    v.ID as variation_id,
    CASE 
        WHEN vm.meta_value IS NULL THEN 1 
        WHEN vm.meta_value = '' THEN 1
        ELSE 0
    END as needs_size
FROM wp_posts p 
JOIN wp_term_relationships tr ON p.ID = tr.object_id 
JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id 
JOIN wp_posts v ON v.post_parent = p.ID 
LEFT JOIN wp_postmeta vm ON v.ID = vm.post_id AND vm.meta_key = 'attribute_pa_size'
WHERE tt.term_id = 372
AND p.post_type = 'product'
AND p.post_status = 'publish'
AND v.post_type = 'product_variation'
ORDER BY p.ID, v.ID;

-- Show what we're about to update
SELECT * FROM variations_needing_sizes WHERE needs_size = 1;

-- Add sizes in a consistent pattern
INSERT INTO wp_postmeta (post_id, meta_key, meta_value)
SELECT 
    variation_id,
    'attribute_pa_size',
    CASE (variation_id % 5)
        WHEN 0 THEN 'S'
        WHEN 1 THEN 'M'
        WHEN 2 THEN 'L'
        WHEN 3 THEN 'XL'
        WHEN 4 THEN 'XXL'
    END
FROM variations_needing_sizes
WHERE needs_size = 1;

-- Clean up
DROP TEMPORARY TABLE IF EXISTS variations_needing_sizes;

-- Verify the changes
SELECT 
    p.ID as product_id,
    p.post_title,
    v.ID as variation_id,
    vm.meta_value as size
FROM wp_posts p 
JOIN wp_term_relationships tr ON p.ID = tr.object_id 
JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id 
JOIN wp_posts v ON v.post_parent = p.ID 
LEFT JOIN wp_postmeta vm ON v.ID = vm.post_id AND vm.meta_key = 'attribute_pa_size'
WHERE tt.term_id = 372
AND p.post_type = 'product'
AND p.post_status = 'publish'
AND v.post_type = 'product_variation'
ORDER BY p.ID, v.ID;

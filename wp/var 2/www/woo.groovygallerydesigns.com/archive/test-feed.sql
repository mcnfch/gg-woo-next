-- Get all products with their variations, categories, images, and meta data
WITH product_meta AS (
    SELECT 
        post_id,
        MAX(CASE WHEN meta_key = '_sku' THEN meta_value END) as sku,
        MAX(CASE WHEN meta_key = '_price' THEN meta_value END) as price,
        MAX(CASE WHEN meta_key = '_regular_price' THEN meta_value END) as regular_price,
        MAX(CASE WHEN meta_key = '_sale_price' THEN meta_value END) as sale_price,
        MAX(CASE WHEN meta_key = '_stock_status' THEN meta_value END) as stock_status,
        MAX(CASE WHEN meta_key = '_thumbnail_id' THEN meta_value END) as thumbnail_id,
        MAX(CASE WHEN meta_key = '_product_image_gallery' THEN meta_value END) as gallery_image_ids,
        MAX(CASE WHEN meta_key = '_product_type' THEN meta_value END) as product_type
    FROM wp_postmeta
    GROUP BY post_id
),
product_categories AS (
    SELECT 
        tr.object_id,
        GROUP_CONCAT(DISTINCT t.name ORDER BY t.term_id SEPARATOR ' > ') as categories,
        GROUP_CONCAT(DISTINCT t.term_id) as category_ids
    FROM wp_term_relationships tr
    JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id AND tt.taxonomy = 'product_cat'
    JOIN wp_terms t ON tt.term_id = t.term_id
    GROUP BY tr.object_id
),
excluded_products AS (
    -- Get IDs of products in the Custom Designs category
    SELECT DISTINCT tr.object_id
    FROM wp_term_relationships tr
    JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id
    JOIN wp_terms t ON tt.term_id = t.term_id
    WHERE tt.taxonomy = 'product_cat'
    AND t.name = 'Custom Designs'
),
-- Get attributes that have multiple values for each product
multi_value_attributes AS (
    SELECT 
        p.post_parent as product_id,
        SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1) as attr_name,
        GROUP_CONCAT(DISTINCT pm.meta_value ORDER BY pm.meta_value) as attr_values
    FROM wp_posts p
    JOIN wp_postmeta pm ON p.ID = pm.post_id
    WHERE p.post_type = 'product_variation'
    AND pm.meta_key LIKE 'attribute_%'
    AND pm.meta_value != ''
    GROUP BY p.post_parent, SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1)
    HAVING COUNT(DISTINCT pm.meta_value) > 1
),
variation_attributes AS (
    SELECT 
        pm.post_id,
        GROUP_CONCAT(
            CONCAT(
                SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1),
                ':',
                pm.meta_value
            )
            ORDER BY pm.meta_key
            SEPARATOR '|'
        ) as variant_labels
    FROM wp_postmeta pm
    JOIN wp_posts p ON pm.post_id = p.ID
    -- Only include attributes that have multiple values for this product
    JOIN multi_value_attributes mva 
        ON p.post_parent = mva.product_id 
        AND SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1) = mva.attr_name
    WHERE pm.meta_key LIKE 'attribute_%'
    AND pm.meta_value != ''
    GROUP BY pm.post_id
),
product_variations AS (
    SELECT 
        v.post_parent,
        GROUP_CONCAT(
            CONCAT(
                'id:', v.ID,
                ',sku:', COALESCE(vm.sku, ''),
                ',price:', COALESCE(vm.price, ''),
                ',stock:', COALESCE(vm.stock_status, ''),
                ',labels:', COALESCE(va.variant_labels, '')
            )
            SEPARATOR ';;'
        ) as variations
    FROM wp_posts v
    LEFT JOIN (
        SELECT 
            post_id,
            MAX(CASE WHEN meta_key = '_sku' THEN meta_value END) as sku,
            MAX(CASE WHEN meta_key = '_price' THEN meta_value END) as price,
            MAX(CASE WHEN meta_key = '_stock_status' THEN meta_value END) as stock_status
        FROM wp_postmeta
        GROUP BY post_id
    ) vm ON v.ID = vm.post_id
    LEFT JOIN variation_attributes va ON v.ID = va.post_id
    WHERE v.post_type = 'product_variation'
    AND v.post_status = 'publish'
    GROUP BY v.post_parent
)

SELECT 
    -- Main product data
    p.ID as product_id,
    p.post_title as product_name,
    p.post_content as product_description,
    p.post_status,
    p.post_type,
    
    -- Product meta
    pm.sku,
    pm.price,
    pm.regular_price,
    pm.sale_price,
    pm.stock_status,
    '999' as stock_quantity,
    pm.thumbnail_id,
    pm.product_type,
    
    -- Categories
    pc.categories,
    
    -- Featured image URL
    (SELECT guid FROM wp_posts WHERE ID = pm.thumbnail_id) as featured_image,
    
    -- Product gallery
    pm.gallery_image_ids,
    
    -- Variations with filtered attributes
    pv.variations,
    
    -- Get available multi-value attributes for the product
    (
        SELECT GROUP_CONCAT(
            CONCAT(attr_name, ':', attr_values)
            ORDER BY attr_name
            SEPARATOR '|'
        )
        FROM multi_value_attributes
        WHERE product_id = p.ID
    ) as available_attributes

FROM wp_posts p
LEFT JOIN product_meta pm ON p.ID = pm.post_id
LEFT JOIN product_categories pc ON p.ID = pc.object_id
LEFT JOIN product_variations pv ON p.ID = pv.post_parent

WHERE p.post_type = 'product'
AND p.post_status = 'publish'
AND p.ID NOT IN (SELECT object_id FROM excluded_products)

ORDER BY p.ID;

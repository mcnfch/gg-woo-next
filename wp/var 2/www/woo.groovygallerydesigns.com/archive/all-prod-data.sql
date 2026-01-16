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
-- Define product types that require size
product_types_requiring_size AS (
    SELECT object_id, 
        CASE 
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%boot%' THEN 'shoe'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%shoe%' THEN 'shoe'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%footwear%' THEN 'shoe'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%shirt%' THEN 'clothing'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%jumpsuit%' THEN 'clothing'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%hoodie%' THEN 'clothing'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%dress%' THEN 'clothing'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%pant%' THEN 'clothing'
            WHEN LOWER(GROUP_CONCAT(t.name)) LIKE '%top%' THEN 'clothing'
            ELSE NULL
        END as size_type
    FROM wp_term_relationships tr
    JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id
    JOIN wp_terms t ON tt.term_id = t.term_id
    GROUP BY tr.object_id
    HAVING size_type IS NOT NULL
),
-- Get attributes that have multiple values for each product
multi_value_attributes AS (
    SELECT 
        p.post_parent as product_id,
        SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1) as attr_name,
        GROUP_CONCAT(DISTINCT pm.meta_value ORDER BY pm.meta_value) as attr_values,
        MAX(CASE WHEN LOWER(SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1)) = 'size' THEN 1 ELSE 0 END) as is_size
    FROM wp_posts p
    JOIN wp_postmeta pm ON p.ID = pm.post_id
    WHERE p.post_type = 'product_variation'
    AND pm.meta_key LIKE 'attribute_%'
    AND pm.meta_value != ''
    GROUP BY p.post_parent, SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1)
),
-- For products without variations but needing size
default_sizes AS (
    SELECT 
        pts.object_id,
        CASE pts.size_type
            WHEN 'shoe' THEN 'US 7,US 8,US 9,US 10,US 11,US 12'
            WHEN 'clothing' THEN 'S,M,L,XL,2XL'
            ELSE NULL
        END as default_size_values
    FROM product_types_requiring_size pts
    LEFT JOIN multi_value_attributes mva ON pts.object_id = mva.product_id AND mva.is_size = 1
    WHERE mva.product_id IS NULL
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
        ) as variant_labels,
        MAX(CASE WHEN LOWER(SUBSTRING_INDEX(pm.meta_key, 'attribute_', -1)) = 'size' 
            THEN pm.meta_value 
            END) as size_value
    FROM wp_postmeta pm
    JOIN wp_posts p ON pm.post_id = p.ID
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
                ',labels:', COALESCE(va.variant_labels, ''),
                ',size:', COALESCE(va.size_value, '')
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
),
excluded_products AS (
    -- Get IDs of products in the Custom Designs category
    SELECT DISTINCT tr.object_id
    FROM wp_term_relationships tr
    JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id
    JOIN wp_terms t ON tt.term_id = t.term_id
    WHERE tt.taxonomy = 'product_cat'
    AND t.name = 'Custom Designs'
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
    '999' as quantity_to_sell_on_facebook,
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
    ) as available_attributes,
    
    -- Flag if product has size attribute
    EXISTS (
        SELECT 1 
        FROM multi_value_attributes 
        WHERE product_id = p.ID 
        AND is_size = 1
    ) as has_size_attribute,
    
    -- Product type requiring size
    pts.size_type,
    -- Default size values for products without variations
    ds.default_size_values

FROM wp_posts p
LEFT JOIN product_meta pm ON p.ID = pm.post_id
LEFT JOIN product_categories pc ON p.ID = pc.object_id
LEFT JOIN product_variations pv ON p.ID = pv.post_parent
LEFT JOIN product_types_requiring_size pts ON p.ID = pts.object_id
LEFT JOIN default_sizes ds ON p.ID = ds.object_id

WHERE p.post_type = 'product'
AND p.post_status = 'publish'
AND p.ID NOT IN (SELECT object_id FROM excluded_products)

ORDER BY p.ID;

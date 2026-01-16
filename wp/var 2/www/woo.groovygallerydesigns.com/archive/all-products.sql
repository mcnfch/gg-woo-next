WITH variation_meta AS (
    SELECT 
        post_id,
        MAX(CASE WHEN meta_key = '_sku' THEN meta_value END) as sku,
        -- Get all price fields first
        MAX(CASE WHEN meta_key = '_regular_price' THEN meta_value END) as raw_regular_price,
        MAX(CASE WHEN meta_key = '_sale_price' THEN meta_value END) as raw_sale_price,
        MAX(CASE WHEN meta_key = '_price' THEN meta_value END) as raw_price,
        MAX(CASE WHEN meta_key = '_stock' THEN meta_value END) as stock,
        MAX(CASE WHEN meta_key = '_stock_status' THEN meta_value END) as stock_status,
        -- Extract size from various possible attributes
        MAX(CASE 
            WHEN meta_key IN ('attribute_size', 'attribute_pa_size') THEN meta_value
            WHEN meta_key LIKE '%dimension%' THEN meta_value
            WHEN meta_key = '_length' AND meta_value > 0 THEN CONCAT(meta_value, ' inches')
            WHEN meta_key = '_width' AND meta_value > 0 THEN CONCAT(meta_value, ' inches')
        END) as size,
        -- Extract color from various possible attributes
        MAX(CASE 
            WHEN meta_key IN ('attribute_color', 'attribute_pa_color', 'attribute_lenses-color') 
            THEN meta_value
        END) as color,
        -- Keep other attributes for reference, excluding ships-from
        GROUP_CONCAT(
            CASE 
                WHEN meta_key LIKE 'attribute_%' AND 
                     meta_key NOT IN (
                         'attribute_size', 'attribute_pa_size',
                         'attribute_color', 'attribute_pa_color',
                         'attribute_lenses-color',
                         'attribute_ships-from'
                     )
                THEN CONCAT(
                    meta_key,
                    ':',
                    meta_value
                )
            END
            ORDER BY meta_key
            SEPARATOR '|'
        ) as other_attributes
    FROM wp_postmeta
    GROUP BY post_id
),
price_meta AS (
    SELECT 
        post_id,
        -- For regular price, use _regular_price if set, otherwise use _price
        CASE 
            WHEN NULLIF(raw_regular_price, '') IS NOT NULL AND raw_regular_price > 0 
            THEN raw_regular_price
            WHEN NULLIF(raw_price, '') IS NOT NULL AND raw_price > 0 
            THEN raw_price
            ELSE NULL
        END as regular_price,
        -- For sale price, only use if it's less than regular price
        CASE 
            WHEN NULLIF(raw_sale_price, '') IS NOT NULL 
                 AND raw_sale_price > 0 
                 AND raw_sale_price < COALESCE(raw_regular_price, raw_price)
            THEN raw_sale_price
            ELSE NULL
        END as sale_price
    FROM variation_meta
),
product_images AS (
    SELECT 
        p.ID as product_id,
        MAX(CASE WHEN pm.meta_key = '_thumbnail_id' THEN pm.meta_value END) as thumbnail_id,
        GROUP_CONCAT(
            CASE 
                WHEN pm.meta_key = '_product_image_gallery' 
                THEN pm.meta_value 
            END
            SEPARATOR ','
        ) as gallery_ids
    FROM wp_posts p
    LEFT JOIN wp_postmeta pm ON p.ID = pm.post_id
    WHERE p.post_type IN ('product', 'product_variation')
    GROUP BY p.ID
),
image_urls AS (
    SELECT 
        p.ID as attachment_id,
        p.guid as url,
        pm.meta_value as file_path
    FROM wp_posts p
    LEFT JOIN wp_postmeta pm ON p.ID = pm.post_id AND pm.meta_key = '_wp_attached_file'
    WHERE p.post_type = 'attachment'
),
product_categories AS (
    SELECT 
        object_id as product_id,
        GROUP_CONCAT(t.name ORDER BY t.term_id SEPARATOR ', ') as categories
    FROM wp_term_relationships tr
    JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id
    JOIN wp_terms t ON tt.term_id = t.term_id
    WHERE tt.taxonomy = 'product_cat'
    GROUP BY tr.object_id
),
gallery_images AS (
    SELECT 
        p.ID as product_id,
        GROUP_CONCAT(DISTINCT iu.file_path ORDER BY iu.attachment_id SEPARATOR '|') as file_paths
    FROM wp_posts p
    JOIN wp_postmeta pm ON p.ID = pm.post_id AND pm.meta_key = '_product_image_gallery'
    JOIN image_urls iu ON FIND_IN_SET(iu.attachment_id, pm.meta_value)
    GROUP BY p.ID
),
variation_attributes AS (
    -- Get attributes from taxonomy terms
    SELECT 
        tr.object_id as post_id,
        MAX(CASE WHEN tt.taxonomy = 'pa_size' THEN t.name END) as taxonomy_size,
        MAX(CASE WHEN tt.taxonomy IN ('pa_color', 'pa_lenses-color') THEN t.name END) as taxonomy_color
    FROM wp_term_relationships tr
    JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id
    JOIN wp_terms t ON tt.term_id = t.term_id
    WHERE tt.taxonomy LIKE 'pa_%'
    GROUP BY tr.object_id
)
SELECT 
    -- Variation specific fields
    v.ID as variation_id,
    p.ID as parent_id,
    p.post_title as product_name,
    p.post_content as description,
    p.post_status as status,
    
    -- Variation metadata
    vm.sku,
    pm.regular_price,
    pm.sale_price,
    vm.stock_status,
    COALESCE(vm.size, va.taxonomy_size) as size,
    COALESCE(vm.color, va.taxonomy_color) as color,
    vm.other_attributes,
    
    -- Categories
    pc.categories,
    
    -- Images
    COALESCE(var_img.file_path, parent_img.file_path) as featured_image,
    gallery_urls.file_paths as gallery_images
    
FROM wp_posts p
-- Join with variations
JOIN wp_posts v ON p.ID = v.post_parent AND v.post_type = 'product_variation' AND v.post_status = 'publish'

-- Get variation metadata
LEFT JOIN variation_meta vm ON v.ID = vm.post_id

-- Get price metadata
LEFT JOIN price_meta pm ON v.ID = pm.post_id

-- Get variation taxonomy attributes
LEFT JOIN variation_attributes va ON v.ID = va.post_id

-- Get categories
LEFT JOIN product_categories pc ON p.ID = pc.product_id

-- Get variation-specific image
LEFT JOIN wp_postmeta var_thumb ON v.ID = var_thumb.post_id AND var_thumb.meta_key = '_thumbnail_id'
LEFT JOIN image_urls var_img ON var_img.attachment_id = var_thumb.meta_value

-- Get parent image as fallback
LEFT JOIN wp_postmeta parent_thumb ON p.ID = parent_thumb.post_id AND parent_thumb.meta_key = '_thumbnail_id'
LEFT JOIN image_urls parent_img ON parent_img.attachment_id = parent_thumb.meta_value

-- Get gallery images
LEFT JOIN gallery_images gallery_urls ON p.ID = gallery_urls.product_id

WHERE 
    p.post_type = 'product' AND 
    p.post_status = 'publish'

ORDER BY p.ID, v.menu_order, v.ID;

-- Check for products with missing attributes
WITH product_data AS (
    SELECT 
        p.ID as parent_id,
        p.post_title as product_name,
        p.post_content as description,
        p.guid as permalink,
        pm.meta_value as parent_price
    FROM wp_posts p
    LEFT JOIN wp_postmeta pm ON p.ID = pm.post_id AND pm.meta_key = '_price'
    WHERE p.post_type = 'product' 
    AND p.post_status = 'publish'
),
variation_data AS (
    SELECT 
        v.ID as variation_id,
        v.post_parent as parent_id,
        v.post_title as variation_title,
        vm_price.meta_value as variation_price,
        vm_sku.meta_value as variation_sku,
        (
            SELECT COUNT(*)
            FROM wp_postmeta pm
            WHERE pm.post_id = v.ID 
            AND pm.meta_key LIKE 'attribute_%'
            AND pm.meta_value != ''
        ) as attribute_count,
        (
            SELECT GROUP_CONCAT(
            CONCAT(meta_key, '=', meta_value)
            SEPARATOR '\n'
        )
        FROM wp_postmeta
        WHERE post_id = v.ID
        AND meta_key LIKE 'attribute_%'
        ) as debug_attributes
    FROM wp_posts v
    LEFT JOIN wp_postmeta vm_price ON v.ID = vm_price.post_id AND vm_price.meta_key = '_price'
    LEFT JOIN wp_postmeta vm_sku ON v.ID = vm_sku.post_id AND vm_sku.meta_key = '_sku'
    WHERE v.post_type = 'product_variation'
    AND v.post_status = 'publish'
),
variation_meta AS (
    SELECT 
        post_id,
        MAX(CASE WHEN meta_key = '_sku' THEN meta_value END) as sku,
        MAX(CASE WHEN meta_key = '_price' THEN meta_value END) as price,
        MAX(CASE WHEN meta_key = '_regular_price' THEN meta_value END) as regular_price,
        MAX(CASE WHEN meta_key = '_sale_price' THEN meta_value END) as sale_price,
        MAX(CASE WHEN meta_key = '_stock' THEN meta_value END) as stock,
        MAX(CASE WHEN meta_key = '_stock_status' THEN meta_value END) as stock_status,
        GROUP_CONCAT(
            CASE 
                WHEN meta_key LIKE 'attribute_%'  -- Note: Now matches any attribute
                THEN CONCAT(
                    SUBSTRING_INDEX(meta_key, 'attribute_', -1),
                    ':',
                    meta_value
                )
            END
            ORDER BY meta_key
            SEPARATOR '|'
        ) as attributes
    FROM wp_postmeta
    GROUP BY post_id
),
valid_products AS (
    -- Simply find products with more than one variation
    SELECT 
        post_parent as product_id,
        COUNT(*) as variation_count
    FROM wp_posts
    WHERE post_type = 'product_variation'
    AND post_status = 'publish'
    GROUP BY post_parent
    HAVING COUNT(*) > 1
),
variation_attributes AS (
    -- First get ALL attribute meta keys for variations
    SELECT 
        v.post_parent as product_id,
        pm.meta_key,
        COUNT(DISTINCT pm.meta_value) as value_count,
        GROUP_CONCAT(DISTINCT pm.meta_value ORDER BY pm.meta_value) as values_list
    FROM wp_posts v
    JOIN wp_postmeta pm ON v.ID = pm.post_id
    WHERE v.post_type = 'product_variation'
    AND v.post_status = 'publish'
    -- Match any meta_key that looks like an attribute
    AND (
        pm.meta_key LIKE 'attribute_%' OR  -- Catches both custom and pa_
        pm.meta_key LIKE '%_attribute%' OR -- Just in case vendor uses different format
        pm.meta_key LIKE '%variation%'     -- Catch any variation-related keys
    )
    GROUP BY v.post_parent, pm.meta_key
    HAVING value_count > 1  -- Only keep attributes with multiple values
),
valid_products_with_attributes AS (
    -- Products that have at least one varying attribute
    SELECT 
        product_id,
        GROUP_CONCAT(
            CONCAT(
                REPLACE(REPLACE(meta_key, 'attribute_pa_', ''), 'attribute_', ''),
                ' (', value_count, ' values: ', values_list, ')'
            )
            ORDER BY meta_key
        ) as varying_attributes
    FROM variation_attributes
    GROUP BY product_id
)

-- Main query to test our new approach
WITH variation_meta AS (
    SELECT 
        post_id,
        MAX(CASE WHEN meta_key = '_sku' THEN meta_value END) as sku,
        MAX(CASE WHEN meta_key = '_price' THEN meta_value END) as price,
        MAX(CASE WHEN meta_key = '_regular_price' THEN meta_value END) as regular_price,
        MAX(CASE WHEN meta_key = '_sale_price' THEN meta_value END) as sale_price,
        MAX(CASE WHEN meta_key = '_stock' THEN meta_value END) as stock,
        MAX(CASE WHEN meta_key = '_stock_status' THEN meta_value END) as stock_status,
        GROUP_CONCAT(
            CASE 
                WHEN meta_key LIKE 'attribute_%'
                THEN CONCAT(
                    SUBSTRING_INDEX(meta_key, 'attribute_', -1),
                    ':',
                    meta_value
                )
            END
            ORDER BY meta_key
            SEPARATOR '|'
        ) as attributes
    FROM wp_postmeta
    GROUP BY post_id
),
valid_products AS (
    SELECT 
        post_parent as product_id,
        COUNT(*) as variation_count
    FROM wp_posts
    WHERE post_type = 'product_variation'
    AND post_status = 'publish'
    GROUP BY post_parent
    HAVING COUNT(*) > 1
)
SELECT 
    p.ID as parent_id,
    p.post_title as product_name,
    vp.variation_count,
    COUNT(v.ID) as actual_variations,
    GROUP_CONCAT(DISTINCT vm.attributes) as variant_attributes
FROM wp_posts p
JOIN valid_products vp ON p.ID = vp.product_id
JOIN wp_posts v ON p.ID = v.post_parent
LEFT JOIN variation_meta vm ON v.ID = vm.post_id
WHERE p.ID IN (10449, 10465)
GROUP BY p.ID;

-- Test query to show what we found
SELECT 
    p.ID,
    p.post_title,
    vp.varying_attributes,
    COUNT(v.ID) as total_variations
FROM wp_posts p
JOIN valid_products_with_attributes vp ON p.ID = vp.product_id
JOIN wp_posts v ON p.ID = v.post_parent AND v.post_type = 'product_variation'
WHERE p.post_type = 'product'
AND p.post_status = 'publish'
GROUP BY p.ID
LIMIT 5;

-- Original query
SELECT 
    pd.product_name,
    pd.parent_id,
    COUNT(vd.variation_id) as total_variations,
    SUM(CASE WHEN vd.attribute_count = 0 THEN 1 ELSE 0 END) as variations_without_attributes,
    GROUP_CONCAT(DISTINCT vd.debug_attributes) as sample_attributes
FROM product_data pd
JOIN variation_data vd ON pd.parent_id = vd.parent_id
GROUP BY pd.parent_id, pd.product_name
HAVING variations_without_attributes > 0
ORDER BY variations_without_attributes DESC;

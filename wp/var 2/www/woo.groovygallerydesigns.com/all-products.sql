SELECT 
    v.ID as variation_id,
    v.post_parent as parent_id,
    p.post_title as product_name,
    p.post_content as description,
    vm_sku.meta_value as sku,
    vm_regular_price.meta_value as regular_price,
    vm_sale_price.meta_value as sale_price,
    COALESCE(vm_stock_status.meta_value, 'instock') as stock_status,
    
    -- Get featured image from parent product
    (SELECT wp.guid 
     FROM wp_posts wp 
     WHERE wp.ID = (
         SELECT pm_thumb.meta_value 
         FROM wp_postmeta pm_thumb 
         WHERE pm_thumb.post_id = p.ID 
         AND pm_thumb.meta_key = '_thumbnail_id'
     )
    ) as featured_image,
    
    -- Get gallery images
    (SELECT GROUP_CONCAT(wp_gallery.guid SEPARATOR '|')
     FROM wp_postmeta pm_gallery
     JOIN wp_posts wp_gallery ON FIND_IN_SET(wp_gallery.ID, pm_gallery.meta_value)
     WHERE pm_gallery.post_id = p.ID 
     AND pm_gallery.meta_key = '_product_image_gallery'
    ) as gallery_images,
    
    -- Get product categories
    (SELECT GROUP_CONCAT(t.name SEPARATOR ' > ')
     FROM wp_term_relationships tr
     JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id
     JOIN wp_terms t ON tt.term_id = t.term_id
     WHERE tr.object_id = p.ID 
     AND tt.taxonomy = 'product_cat'
    ) as categories,
    
    -- Get size attribute - prioritize most common attribute keys
    COALESCE(
        vm_size.meta_value,
        vm_size_pa.meta_value,
        vm_sizes.meta_value
    ) as size,
    
    -- Get color attribute - prioritize most common attribute keys
    COALESCE(
        vm_color.meta_value,
        vm_color_pa.meta_value,
        vm_colors.meta_value
    ) as color

FROM wp_posts v
JOIN wp_posts p ON v.post_parent = p.ID
LEFT JOIN wp_postmeta vm_sku ON v.ID = vm_sku.post_id AND vm_sku.meta_key = '_sku'
LEFT JOIN wp_postmeta vm_regular_price ON v.ID = vm_regular_price.post_id AND vm_regular_price.meta_key = '_regular_price'
LEFT JOIN wp_postmeta vm_sale_price ON v.ID = vm_sale_price.post_id AND vm_sale_price.meta_key = '_sale_price'
LEFT JOIN wp_postmeta vm_stock_status ON v.ID = vm_stock_status.post_id AND vm_stock_status.meta_key = '_stock_status'

-- Size attribute variations
LEFT JOIN wp_postmeta vm_size_pa ON v.ID = vm_size_pa.post_id AND vm_size_pa.meta_key = 'attribute_pa_size'
LEFT JOIN wp_postmeta vm_size ON v.ID = vm_size.post_id AND vm_size.meta_key = 'attribute_size'
LEFT JOIN wp_postmeta vm_sizes ON v.ID = vm_sizes.post_id AND vm_sizes.meta_key = 'attribute_sizes'

-- Color attribute variations
LEFT JOIN wp_postmeta vm_color_pa ON v.ID = vm_color_pa.post_id AND vm_color_pa.meta_key = 'attribute_pa_color'
LEFT JOIN wp_postmeta vm_color ON v.ID = vm_color.post_id AND vm_color.meta_key = 'attribute_color'
LEFT JOIN wp_postmeta vm_colors ON v.ID = vm_colors.post_id AND vm_colors.meta_key = 'attribute_colors'

WHERE v.post_type = 'product_variation'
AND v.post_status = 'publish'
AND p.post_type = 'product'
AND p.post_status = 'publish'
AND vm_regular_price.meta_value IS NOT NULL
AND vm_regular_price.meta_value > 0
-- Skip items with missing or empty descriptions
AND p.post_content IS NOT NULL
AND TRIM(p.post_content) != ''
AND LENGTH(TRIM(p.post_content)) > 10
-- Additional check to ensure we only get products that are truly published and not in draft/trash
AND v.ID NOT IN (
    SELECT post_id FROM wp_postmeta 
    WHERE meta_key = '_visibility' AND meta_value = 'hidden'
)

ORDER BY p.ID, v.ID;
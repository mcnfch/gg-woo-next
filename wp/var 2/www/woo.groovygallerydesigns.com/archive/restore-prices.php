<?php
require_once('wp-load.php');

// Get all products that were affected (the ones we changed to 9.99)
// but exclude the Festival Rave Sunglasses category
$query = "
    SELECT DISTINCT p.ID, p.post_title, pm_price.meta_value as current_price
    FROM wp_posts p
    JOIN wp_postmeta pm_price ON p.ID = pm_price.post_id AND pm_price.meta_key = '_regular_price'
    WHERE p.post_type = 'product'
    AND p.post_status = 'publish'
    AND pm_price.meta_value = '9.99'
    AND p.ID NOT IN (
        SELECT tr.object_id
        FROM wp_term_relationships tr
        JOIN wp_term_taxonomy tt ON tr.term_taxonomy_id = tt.term_taxonomy_id
        WHERE tt.term_id = 379
    )
";

global $wpdb;
$products = $wpdb->get_results($query);

$updated = 0;
$skipped = 0;

foreach ($products as $product) {
    // Get the variants for this product
    $variants_query = "
        SELECT pm_price.meta_value as price
        FROM wp_posts v
        JOIN wp_postmeta pm_price ON v.ID = pm_price.post_id AND pm_price.meta_key = '_regular_price'
        WHERE v.post_type = 'product_variation'
        AND v.post_parent = %d
        ORDER BY pm_price.meta_value ASC
        LIMIT 1
    ";
    
    $variant_price = $wpdb->get_var($wpdb->prepare($variants_query, $product->ID));
    
    if ($variant_price) {
        // Update the product price to match its variant
        update_post_meta($product->ID, '_regular_price', $variant_price);
        update_post_meta($product->ID, '_price', $variant_price);
        wc_delete_product_transients($product->ID);
        echo "Updated {$product->ID}: {$product->post_title} to \${$variant_price}\n";
        $updated++;
    } else {
        echo "Skipped {$product->ID}: {$product->post_title} - no variants found\n";
        $skipped++;
    }
}

// Clear caches
wc_delete_shop_order_transients();
delete_transient('wc_products_onsale');
wp_cache_flush();

echo "\nCompleted: Updated $updated products, Skipped $skipped products\n";

<?php
/**
 * Update a single fixed product in the database
 */

// Include WordPress core
require_once('/var/www/woo.groovygallerydesigns.com/wp-load.php');

// Define file paths
$json_file = '/var/www/woo.groovygallerydesigns.com/data/fixed_product.json';

// Load the fixed product data
$json_data = file_get_contents($json_file);
if (!$json_data) {
    echo "Error: Unable to read JSON file\n";
    exit;
}

// Parse JSON
$data = json_decode($json_data, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    echo "Error parsing JSON: " . json_last_error_msg() . "\n";
    exit;
}

// Get the product
$product = $data['product'] ?? null;
if (!$product) {
    echo "Error: No product found in JSON data\n";
    exit;
}

$product_id = $product['id'];
$title = $product['title'];
$description = $product['description'];
$slug = $product['slug'];
$images = $product['images'] ?? [];

echo "Updating product ID: $product_id\n";
echo "New title: $title\n";
echo "New slug: $slug\n";
echo "Description length: " . strlen($description) . " characters\n";
echo "Number of images: " . count($images) . "\n";

// Get WordPress database connection
global $wpdb;

// Start transaction
$wpdb->query('START TRANSACTION');

try {
    // Update post data
    $result = $wpdb->update(
        $wpdb->posts,
        [
            'post_title' => $title,
            'post_content' => $description,
            'post_name' => $slug
        ],
        ['ID' => $product_id]
    );
    
    echo "Updated post data: " . ($result !== false ? "Success" : "Failed") . "\n";
    
    // Update image alt texts
    $updated_images = 0;
    
    foreach ($images as $image) {
        if (empty($image['alt_text']) || empty($image['url'])) {
            continue;
        }
        
        // Extract filename from URL
        $url_parts = parse_url($image['url']);
        $path_parts = pathinfo($url_parts['path']);
        $filename = $path_parts['basename'];
        
        // Find attachment ID based on filename
        $attachment_id = $wpdb->get_var($wpdb->prepare(
            "SELECT ID FROM {$wpdb->posts} 
            WHERE post_type = 'attachment' 
            AND guid LIKE %s",
            '%' . $wpdb->esc_like($filename) . '%'
        ));
        
        if ($attachment_id) {
            // Update attachment alt text
            $alt_text = $image['alt_text'];
            update_post_meta($attachment_id, '_wp_attachment_image_alt', $alt_text);
            $updated_images++;
        }
    }
    
    echo "Updated alt text for $updated_images images\n";
    
    // Add optimized tag
    $term = term_exists('optimized', 'product_tag');
    if (!$term) {
        $term = wp_insert_term('optimized', 'product_tag');
    }
    
    if (is_array($term)) {
        $term_id = $term['term_id'];
        wp_set_object_terms($product_id, 'optimized', 'product_tag', true);
        echo "Added 'optimized' tag to product\n";
    }
    
    // Commit transaction
    $wpdb->query('COMMIT');
    echo "Product update completed successfully\n";
    
} catch (Exception $e) {
    // Rollback transaction on error
    $wpdb->query('ROLLBACK');
    echo "Error: " . $e->getMessage() . "\n";
}

// Clean WooCommerce caches
if (function_exists('wc_delete_product_transients')) {
    wc_delete_product_transients();
    echo "Cleared WooCommerce product caches\n";
}

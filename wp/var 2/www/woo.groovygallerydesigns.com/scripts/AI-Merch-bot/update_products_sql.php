<?php
/**
 * Script to update WooCommerce products using SQL and JSON_TABLE
 * This leverages direct SQL for efficient bulk updates
 */

// Include WordPress core
require_once('/var/www/woo.groovygallerydesigns.com/wp-load.php');

// Define file paths
$json_file = '/var/www/woo.groovygallerydesigns.com/data/final_products.json';
$log_file = '/var/www/woo.groovygallerydesigns.com/data/sql_import_log.txt';

// Open log file
$log = fopen($log_file, 'w');

function log_message($message) {
    global $log;
    $timestamp = date('Y-m-d H:i:s');
    $log_message = "[$timestamp] $message\n";
    fwrite($log, $log_message);
    echo $log_message;
}

log_message("Starting product update process");

// Check if JSON file exists
if (!file_exists($json_file)) {
    log_message("Error: JSON file not found at $json_file");
    fclose($log);
    exit;
}

// Read JSON file
$json_data = file_get_contents($json_file);
if (!$json_data) {
    log_message("Error: Unable to read JSON file");
    fclose($log);
    exit;
}

// Parse JSON
$data = json_decode($json_data, true);
if (json_last_error() !== JSON_ERROR_NONE) {
    log_message("Error parsing JSON: " . json_last_error_msg());
    fclose($log);
    exit;
}

// Get products array
$products = $data['products'] ?? [];
log_message("Found " . count($products) . " products in JSON file");

// Get WordPress database connection
global $wpdb;

// Start transaction
$wpdb->query('START TRANSACTION');

try {
    // 1. Update product titles and descriptions
    $updated_posts = 0;
    $updated_alt_texts = 0;
    
    foreach ($products as $product) {
        $product_id = $product['id'];
        $title = $product['title'];
        $description = $product['description'];
        $slug = $product['slug'];
        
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
        
        if ($result !== false) {
            $updated_posts++;
        }
        
        // 2. Update image alt texts
        if (isset($product['images']) && is_array($product['images'])) {
            foreach ($product['images'] as $image) {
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
                    $updated_alt_texts++;
                }
            }
        }
    }
    
    // Commit transaction
    $wpdb->query('COMMIT');
    log_message("Successfully updated $updated_posts products and $updated_alt_texts image alt texts");
    
} catch (Exception $e) {
    // Rollback transaction on error
    $wpdb->query('ROLLBACK');
    log_message("Error: " . $e->getMessage());
}

// Add optimization tag to products
$tag_added = 0;
$optimized_term_id = null;

// Get or create "optimized" tag
$optimized_term = term_exists('optimized', 'product_tag');
if (!$optimized_term) {
    $optimized_term = wp_insert_term('optimized', 'product_tag');
}

if (is_array($optimized_term)) {
    $optimized_term_id = $optimized_term['term_id'];
    
    foreach ($products as $product) {
        $product_id = $product['id'];
        $result = wp_set_object_terms($product_id, 'optimized', 'product_tag', true);
        if (!is_wp_error($result)) {
            $tag_added++;
        }
    }
    
    log_message("Added 'optimized' tag to $tag_added products");
}

// Clean WooCommerce caches
wc_delete_product_transients();
log_message("Cleared WooCommerce product caches");

// Delete any attachment caches
$wpdb->query("DELETE FROM {$wpdb->postmeta} WHERE meta_key LIKE '_wp_attachment_%_resize_dims'");
log_message("Cleared attachment caches");

log_message("Product update process completed");
fclose($log);

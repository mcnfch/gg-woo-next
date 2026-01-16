<?php
/**
 * Direct SQL import of product data using JSON_TABLE
 * This script implements the approach you requested
 */

// Set execution time to unlimited for large datasets
set_time_limit(0);

// Include WordPress core
require_once('/var/www/woo.groovygallerydesigns.com/wp-load.php');

// Define file paths
$json_file = '/var/www/woo.groovygallerydesigns.com/data/sql_ready_products.json';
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

log_message("Starting SQL import process");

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

// Get WordPress database connection
global $wpdb;

// Start transaction
$wpdb->query('START TRANSACTION');

try {
    // Create temporary table
    log_message("Creating temporary table for JSON import");
    $wpdb->query("DROP TEMPORARY TABLE IF EXISTS temp_json_import");
    $wpdb->query("CREATE TEMPORARY TABLE temp_json_import (json_data LONGTEXT)");
    
    // Insert JSON data into temporary table
    log_message("Inserting JSON data into temporary table");
    $wpdb->insert(
        'temp_json_import',
        ['json_data' => $json_data]
    );
    
    // Update posts using JSON_TABLE
    log_message("Updating product posts with JSON_TABLE");
    $update_posts_query = "
        UPDATE {$wpdb->posts} p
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
        WHERE p.post_type = 'product'
    ";
    
    $updated_posts = $wpdb->query($update_posts_query);
    log_message("Updated $updated_posts products");
    
    // Update postmeta for optimized flag
    log_message("Adding optimized flag to products");
    $optimized_query = "
        INSERT INTO {$wpdb->postmeta} (post_id, meta_key, meta_value)
        SELECT j.post_id, j.meta_key, j.meta_value
        FROM JSON_TABLE(
          (SELECT json_data->'$.postmeta' FROM temp_json_import),
          '$[*]' COLUMNS (
            post_id BIGINT PATH '$.post_id',
            meta_key VARCHAR(255) PATH '$.meta_key',
            meta_value LONGTEXT PATH '$.meta_value'
          )
        ) AS j
        ON DUPLICATE KEY UPDATE meta_value = j.meta_value
    ";
    
    $wpdb->query($optimized_query);
    
    // Update image alt texts
    log_message("Updating image alt texts");
    $updated_alt_texts = 0;
    
    // Extract alt text data
    $alt_texts = $data['attachment_alt_text'];
    foreach ($alt_texts as $alt_text_item) {
        $filename = $alt_text_item['filename'];
        $alt_text = $alt_text_item['alt_text'];
        
        // Find attachment ID based on filename
        $attachment_query = $wpdb->prepare(
            "SELECT ID FROM {$wpdb->posts} 
             WHERE post_type = 'attachment' 
             AND guid LIKE %s",
            '%' . $wpdb->esc_like($filename) . '%'
        );
        
        $attachment_id = $wpdb->get_var($attachment_query);
        
        if ($attachment_id) {
            // Update alt text
            $meta_exists = $wpdb->get_var($wpdb->prepare(
                "SELECT meta_id FROM {$wpdb->postmeta} 
                 WHERE post_id = %d AND meta_key = '_wp_attachment_image_alt'",
                $attachment_id
            ));
            
            if ($meta_exists) {
                // Update existing meta
                $wpdb->update(
                    $wpdb->postmeta,
                    ['meta_value' => $alt_text],
                    [
                        'post_id' => $attachment_id,
                        'meta_key' => '_wp_attachment_image_alt'
                    ]
                );
            } else {
                // Insert new meta
                $wpdb->insert(
                    $wpdb->postmeta,
                    [
                        'post_id' => $attachment_id,
                        'meta_key' => '_wp_attachment_image_alt',
                        'meta_value' => $alt_text
                    ]
                );
            }
            
            $updated_alt_texts++;
        }
    }
    
    log_message("Updated alt text for $updated_alt_texts images");
    
    // Add all products to "optimized" tag
    $term = term_exists('optimized', 'product_tag');
    if (!$term) {
        $term = wp_insert_term('optimized', 'product_tag');
    }
    
    if (is_array($term)) {
        $term_id = $term['term_id'];
        $tag_query = "
            INSERT IGNORE INTO {$wpdb->term_relationships} (object_id, term_taxonomy_id, term_order)
            SELECT j.id, {$term_id}, 0
            FROM JSON_TABLE(
              (SELECT json_data->'$.posts' FROM temp_json_import),
              '$[*]' COLUMNS (
                id BIGINT PATH '$.ID'
              )
            ) AS j
        ";
        
        $wpdb->query($tag_query);
        log_message("Added 'optimized' tag to products");
        
        // Update term count
        wp_update_term_count($term_id, 'product_tag');
    }
    
    // Clean up temporary table
    $wpdb->query("DROP TEMPORARY TABLE IF EXISTS temp_json_import");
    
    // Commit transaction
    $wpdb->query('COMMIT');
    log_message("Import completed successfully");
    
} catch (Exception $e) {
    // Rollback transaction on error
    $wpdb->query('ROLLBACK');
    log_message("Error: " . $e->getMessage());
}

// Clean WooCommerce caches
if (function_exists('wc_delete_product_transients')) {
    wc_delete_product_transients();
    log_message("Cleared WooCommerce product caches");
}

log_message("SQL import process completed");
fclose($log);

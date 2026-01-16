<?php
// Debug mode
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Load WordPress core
require_once('wp-load.php');

// Read the SQL query from file
$sql = file_get_contents(__DIR__ . '/test-feed.sql');
if (!$sql) {
    die("Could not read SQL file");
}

// Replace prefix if needed
$sql = str_replace('wp_', $wpdb->prefix, $sql);

// Execute the query
$products = $wpdb->get_results($sql);
if ($wpdb->last_error) {
    die("Database error: " . $wpdb->last_error);
}

echo "Found " . count($products) . " products\n\n";

// Look specifically for hoodie blankets
foreach ($products as $product) {
    if (stripos($product->product_name, 'Hoodie Blanket') !== false || 
        stripos($product->product_name, 'Hooded Blanket') !== false) {
        echo "Product ID: " . $product->product_id . "\n";
        echo "Name: " . $product->product_name . "\n";
        echo "Categories: " . $product->categories . "\n";
        
        if (!empty($product->available_attributes)) {
            echo "Available Attributes: " . $product->available_attributes . "\n";
        }
        
        if (!empty($product->variations)) {
            echo "Variations:\n";
            $variations = explode(';;', $product->variations);
            foreach ($variations as $variation) {
                echo "  " . $variation . "\n";
            }
        }
        
        echo "\n-------------------\n\n";
    }
}

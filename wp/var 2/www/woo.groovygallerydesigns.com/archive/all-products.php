<?php
// Debug mode
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Load WordPress core
require_once('wp-load.php');

// Read the SQL query from file
$sql = file_get_contents(__DIR__ . '/all-products.sql');
if (!$sql) {
    die("Could not read SQL file");
}

// Replace prefix if needed
$sql = str_replace('wp_', $wpdb->prefix, $sql);

// Execute the query
$items = $wpdb->get_results($sql);
if ($wpdb->last_error) {
    die("Database error: " . $wpdb->last_error);
}

// Group variations with their parent products
$products = [];
foreach ($items as $item) {
    if ($item->post_type === 'product') {
        if (!isset($products[$item->product_id])) {
            $products[$item->product_id] = [
                'id' => $item->product_id,
                'name' => $item->product_name,
                'categories' => $item->categories,
                'sku' => $item->sku,
                'price' => $item->price,
                'stock' => $item->stock_quantity,
                'weight' => $item->weight,
                'length' => $item->length,
                'width' => $item->width,
                'height' => $item->height,
                'short_description' => $item->short_description,
                'varying_attributes' => $item->varying_attributes,
                'variations' => []
            ];
        }
    } else if ($item->post_type === 'product_variation') {
        if (isset($products[$item->parent_id])) {
            $variation = [
                'id' => $item->product_id,
                'sku' => $item->sku,
                'price' => $item->price,
                'stock' => $item->stock_quantity,
                'attributes' => []
            ];

            // Parse variation attributes
            if ($item->variation_attributes) {
                $attrs = explode('|', $item->variation_attributes);
                foreach ($attrs as $attr) {
                    list($type, $value) = explode(':', $attr);
                    $variation['attributes'][$type] = $value;
                }
            }

            $products[$item->parent_id]['variations'][] = $variation;
        }
    }
}

echo "Found " . count($products) . " products with multiple variation values\n\n";

// Output results in a readable format
foreach ($products as $product) {
    echo "Product ID: " . $product['id'] . "\n";
    echo "Name: " . $product['name'] . "\n";
    echo "Categories: " . $product['categories'] . "\n";
    echo "SKU: " . ($product['sku'] ?: 'N/A') . "\n";
    echo "Price: $" . ($product['price'] ?: '0.00') . "\n";
    echo "Stock: " . ($product['stock'] ?: '0') . "\n";
    echo "Varying Attributes: " . ($product['varying_attributes'] ?: 'None') . "\n";
    
    if ($product['weight'] || $product['length'] || $product['width'] || $product['height']) {
        echo "\nDimensions:\n";
        if ($product['weight']) echo "  Weight: " . $product['weight'] . " kg\n";
        if ($product['length']) echo "  Length: " . $product['length'] . " cm\n";
        if ($product['width']) echo "  Width: " . $product['width'] . " cm\n";
        if ($product['height']) echo "  Height: " . $product['height'] . " cm\n";
    }
    
    if ($product['short_description']) {
        echo "\nShort Description:\n";
        echo wordwrap(strip_tags($product['short_description']), 80, "\n") . "\n";
    }
    
    if (!empty($product['variations'])) {
        echo "\nVariations (" . count($product['variations']) . "):\n";
        foreach ($product['variations'] as $var) {
            echo "\n  Variation ID: " . $var['id'] . "\n";
            echo "  SKU: " . ($var['sku'] ?: 'N/A') . "\n";
            echo "  Price: $" . ($var['price'] ?: '0.00') . "\n";
            echo "  Stock: " . ($var['stock'] ?: '0') . "\n";
            if (!empty($var['attributes'])) {
                foreach ($var['attributes'] as $type => $value) {
                    echo "  " . ucfirst($type) . ": " . $value . "\n";
                }
            }
            echo "  ---\n";
        }
    }
    
    echo "\n===================\n\n";
}

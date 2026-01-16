<?php
// Debug mode
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Load WordPress core
require_once('wp-load.php');

// Read the SQL query from file
$sql = file_get_contents(__DIR__ . '/test-variants.sql');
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
        $product_id = $item->product_id;
        if (!isset($products[$product_id])) {
            // Base product data
            $products[$product_id] = [
                'id' => $product_id,
                'title' => $item->name,
                'description' => strip_tags($item->description),
                'availability' => $item->stock > 0 ? 'in stock' : 'out of stock',
                'condition' => 'new',
                'price' => number_format((float)$item->price, 2) . ' USD',
                'link' => $item->permalink,
                'brand' => 'Groovy Gallery Designs',
                'categories' => $item->categories,
                'image_link' => '',  // Will be populated from attachment
                'additional_image_link' => [],
                'variations' => []
            ];

            // Handle images
            if ($item->image_ids) {
                $image_ids = explode('|', $item->image_ids);
                foreach ($image_ids as $index => $image_id) {
                    $image_url = wp_get_attachment_url($image_id);
                    if ($index === 0) {
                        $products[$product_id]['image_link'] = $image_url;
                    } else {
                        $products[$product_id]['additional_image_link'][] = $image_url;
                    }
                }
            }
        }
    } else if ($item->post_type === 'product_variation') {
        $parent_id = $item->parent_id;
        if (isset($products[$parent_id])) {
            // Parse variation attributes
            $attributes = [];
            if ($item->attributes) {
                $attrs = explode('|', $item->attributes);
                foreach ($attrs as $attr) {
                    list($type, $value) = explode(':', $attr);
                    $attributes[$type] = $value;
                }
            }

            // Create variation data following Meta's schema
            $variation = [
                'id' => $item->product_id,
                'item_group_id' => $parent_id,
                'title' => $products[$parent_id]['title'],
                'description' => $products[$parent_id]['description'],
                'availability' => $item->stock > 0 ? 'in stock' : 'out of stock',
                'condition' => 'new',
                'price' => number_format((float)$item->price, 2) . ' USD',
                'link' => $item->permalink,
                'brand' => 'Groovy Gallery Designs',
                'image_link' => '',
                'additional_image_link' => [],
            ];

            // Add variant-specific attributes
            foreach ($attributes as $type => $value) {
                $variation[$type] = $value;
            }

            // Handle variant-specific images
            if ($item->variation_image_ids) {
                $image_ids = explode('|', $item->variation_image_ids);
                foreach ($image_ids as $index => $image_id) {
                    $image_url = wp_get_attachment_url($image_id);
                    if ($index === 0) {
                        $variation['image_link'] = $image_url;
                    } else {
                        $variation['additional_image_link'][] = $image_url;
                    }
                }
            }

            $products[$parent_id]['variations'][] = $variation;
        }
    }
}

// Output results in a readable format
foreach ($products as $product) {
    echo "Product ID: " . $product['id'] . "\n";
    echo "Title: " . $product['title'] . "\n";
    echo "Price: " . $product['price'] . "\n";
    echo "Availability: " . $product['availability'] . "\n";
    echo "Categories: " . $product['categories'] . "\n";
    echo "Image: " . $product['image_link'] . "\n";
    
    if (!empty($product['additional_image_link'])) {
        echo "Additional Images:\n";
        foreach ($product['additional_image_link'] as $img) {
            echo "  - " . $img . "\n";
        }
    }
    
    if (!empty($product['variations'])) {
        echo "\nVariations (" . count($product['variations']) . "):\n";
        foreach ($product['variations'] as $var) {
            echo "\n  Variation ID: " . $var['id'] . "\n";
            echo "  Item Group ID: " . $var['item_group_id'] . "\n";
            echo "  Price: " . $var['price'] . "\n";
            echo "  Availability: " . $var['availability'] . "\n";
            
            // Show variant-specific attributes
            foreach ($var as $key => $value) {
                if (!in_array($key, ['id', 'item_group_id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'brand', 'image_link', 'additional_image_link'])) {
                    echo "  " . ucfirst($key) . ": " . $value . "\n";
                }
            }
            
            if ($var['image_link']) {
                echo "  Image: " . $var['image_link'] . "\n";
            }
            echo "  ---\n";
        }
    }
    
    echo "\n===================\n\n";
}

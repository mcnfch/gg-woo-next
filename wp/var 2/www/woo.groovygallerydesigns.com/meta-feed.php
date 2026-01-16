<?php
require_once('wp-load.php');
global $wpdb;

// Read and execute the SQL query from file
$sql = file_get_contents(__DIR__ . '/test-variants.sql');
$results = $wpdb->get_results($sql);

$feed = [
    'data' => []
];

$current_product = null;
$variants = [];

foreach ($results as $row) {
    // If we're starting a new product
    if (!$current_product || $current_product['id'] !== $row->parent_id) {
        // Add the previous product to the feed if it exists
        if ($current_product && !empty($variants)) {
            $current_product['variants'] = $variants;
            $feed['data'][] = $current_product;
        }

        // Start a new product
        $current_product = [
            'id' => $row->parent_id,
            'title' => $row->product_name,
            'description' => strip_tags($row->description),
            'availability' => 'in stock', // Always in stock since we dropship
            'condition' => 'new',
            'price' => number_format($row->parent_price, 2) . ' USD',
            'link' => $row->permalink,
            'image_link' => wp_get_attachment_url($row->parent_thumbnail_id),
            'brand' => 'Groovy Gallery Designs',
            'additional_image_link' => array_filter(array_map(function($id) {
                return wp_get_attachment_url($id);
            }, explode(',', $row->parent_gallery_ids))),
            'google_product_category' => '1604', // Apparel & Accessories
            'fb_product_category' => 'clothing & accessories > clothing > shirts & tops',
            'categories' => $row->categories ? explode(', ', $row->categories) : [],
            'tags' => $row->tags ? explode(', ', $row->tags) : []
        ];

        // Reset variants array for new product
        $variants = [];
    }

    // Add variant
    $variant = [
        'id' => $row->variation_id,
        'availability' => 'in stock',
        'quantity' => 99, // Fixed quantity as requested
        'price' => number_format($row->variation_price, 2) . ' USD',
        'inventory' => 99, // Also set inventory to 99
        'regular_price' => $row->variation_regular_price ? number_format($row->variation_regular_price, 2) . ' USD' : null,
        'sale_price' => $row->variation_sale_price ? number_format($row->variation_sale_price, 2) . ' USD' : null,
        'sku' => $row->variation_sku
    ];

    // Add variant-specific image if it exists
    if ($row->variation_thumbnail_id) {
        $variant['image_link'] = wp_get_attachment_url($row->variation_thumbnail_id);
    }

    // Add variant gallery images if they exist
    if ($row->variation_gallery_ids) {
        $variant['additional_image_link'] = array_filter(array_map(function($id) {
            return wp_get_attachment_url($id);
        }, explode(',', $row->variation_gallery_ids)));
    }

    // Parse and add variant attributes
    if ($row->variation_attributes) {
        $attrs = explode('|', $row->variation_attributes);
        foreach ($attrs as $attr) {
            list($name, $value) = explode(':', $attr);
            // Clean up attribute names and values
            $name = str_replace(['pa_', '-'], ['', ' '], $name);
            $value = str_replace('-', ' ', $value);
            $variant[ucwords($name)] = ucwords($value);
        }
    }

    // Add dimensions if they exist
    if ($row->variation_width || $row->variation_height || $row->variation_length) {
        $variant['dimensions'] = [
            'width' => $row->variation_width,
            'height' => $row->variation_height,
            'length' => $row->variation_length
        ];
    }

    // Add weight if it exists
    if ($row->variation_weight) {
        $variant['weight'] = $row->variation_weight;
    }

    $variants[] = $variant;
}

// Add the last product
if ($current_product && !empty($variants)) {
    $current_product['variants'] = $variants;
    $feed['data'][] = $current_product;
}

// Save feed to file
$output_file = __DIR__ . '/meta-feed.json';
file_put_contents($output_file, json_encode($feed, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
echo "Feed generated successfully and saved to: $output_file\n";

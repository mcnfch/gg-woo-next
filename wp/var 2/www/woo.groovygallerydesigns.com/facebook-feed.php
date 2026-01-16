<?php
require_once('wp-load.php');
global $wpdb;

// Set headers for XML feed
header('Content-Type: application/xml; charset=utf-8');

// Function to get proper image URL
function get_proper_image_url($file_path) {
    if (!$file_path) return '';
    
    // If it's already a full URL, return it
    if (strpos($file_path, 'http') === 0) {
        return $file_path;
    }
    
    // Otherwise, construct the URL from uploads directory
    $upload_dir = wp_upload_dir();
    return $upload_dir['baseurl'] . '/' . $file_path;
}

// Load the SQL query from file
$sql = file_get_contents(__DIR__ . '/all-products.sql');
$results = $wpdb->get_results($sql);

if (!$results) {
    die("Error: No products found");
}

// Start XML output
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">' . "\n";
echo '<channel>' . "\n";
echo '  <title>Groovy Gallery Designs Product Feed</title>' . "\n";
echo '  <link>https://groovygallerydesigns.com</link>' . "\n";
echo '  <description>Festival and Rave Clothing and Accessories</description>' . "\n";

foreach ($results as $row) {
    // Skip products with no price
    if (empty($row->regular_price) || floatval($row->regular_price) <= 0) {
        continue;
    }
    
    // Skip products that are out of stock (Facebook doesn't like long out-of-stock items)
    if ($row->stock_status === 'outofstock') {
        continue;
    }
    
    // Generate content_id (using variation_id)
    $content_id = $row->sku ? $row->sku : 'GGD-' . $row->variation_id;
    
    echo '  <item>' . "\n";
    // Use variation_id for id and content_id for tracking
    echo '    <g:id>' . htmlspecialchars($row->variation_id) . '</g:id>' . "\n";
    echo '    <g:content_id>' . htmlspecialchars($content_id) . '</g:content_id>' . "\n";
    echo '    <g:title>' . htmlspecialchars($row->product_name) . '</g:title>' . "\n";
    echo '    <g:description>' . htmlspecialchars(strip_tags($row->description)) . '</g:description>' . "\n";
    echo '    <g:link>https://woo.groovygallerydesigns.com/?post_type=product&#038;p=' . $row->parent_id . '</g:link>' . "\n";
    
    // Use the proper image URL
    $image_url = get_proper_image_url($row->featured_image);
    echo '    <g:image_link>' . htmlspecialchars($image_url) . '</g:image_link>' . "\n";
    
    echo '    <g:availability>' . ($row->stock_status === 'instock' ? 'in stock' : 'out of stock') . '</g:availability>' . "\n";
    
    // Add regular price
    echo '    <g:price>' . number_format(floatval($row->regular_price), 2) . ' USD</g:price>' . "\n";
    
    // Add sale price if available and less than regular price
    if (!empty($row->sale_price) && floatval($row->sale_price) > 0 && floatval($row->sale_price) < floatval($row->regular_price)) {
        echo '    <g:sale_price>' . number_format(floatval($row->sale_price), 2) . ' USD</g:sale_price>' . "\n";
    }
    
    echo '    <g:brand>Groovy Gallery Designs</g:brand>' . "\n";
    echo '    <g:condition>new</g:condition>' . "\n";
    
    // Set quantity - all items now have sizes, so use standard quantity
    echo '    <g:quantity_to_sell_on_facebook>10</g:quantity_to_sell_on_facebook>' . "\n";
    
    // Add additional images
    if (!empty($row->gallery_images)) {
        foreach (explode('|', $row->gallery_images) as $gallery_image) {
            $gallery_url = get_proper_image_url($gallery_image);
            echo '    <g:additional_image_link>' . htmlspecialchars($gallery_url) . '</g:additional_image_link>' . "\n";
        }
    }
    
    // Add product type (categories)
    if (!empty($row->categories)) {
        echo '    <g:product_type>' . htmlspecialchars($row->categories) . '</g:product_type>' . "\n";
    }
    
    // Add Google product category (hardcoded for now - should be configurable)
    echo '    <g:google_product_category>1604</g:google_product_category>' . "\n";
    
    // Add item group ID for variants
    echo '    <g:item_group_id>' . $row->parent_id . '</g:item_group_id>' . "\n";
    
    // Add size if available, or set default for items that don't vary by size
    if (!empty($row->size)) {
        echo '    <g:size>' . htmlspecialchars($row->size) . '</g:size>' . "\n";
    } else {
        // For items without size variations (like sunglasses, scarves), set "One Size"
        echo '    <g:size>One Size</g:size>' . "\n";
    }
    
    // Add color if available
    if (!empty($row->color)) {
        echo '    <g:color>' . htmlspecialchars($row->color) . '</g:color>' . "\n";
    }
    
    // Add MPN (Manufacturer Part Number) - using SKU if available, otherwise variation ID
    echo '    <g:mpn>' . htmlspecialchars($content_id) . '</g:mpn>' . "\n";
    
    echo '  </item>' . "\n";
}

echo '</channel>' . "\n";
echo '</rss>' . "\n";

// Save to file if run from CLI and output is not being redirected
if (php_sapi_name() === 'cli' && posix_isatty(STDOUT)) {
    $output_file = __DIR__ . '/facebook-feed.xml';
    file_put_contents($output_file, ob_get_clean());
    echo "Feed generated successfully and saved to: $output_file\n";
}

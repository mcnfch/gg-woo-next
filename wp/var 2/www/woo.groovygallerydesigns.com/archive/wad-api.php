<?php
require_once('wp-load.php');

// Basic authentication check using WooCommerce API keys
function check_wc_auth() {
    if (!isset($_SERVER['PHP_AUTH_USER']) || !isset($_SERVER['PHP_AUTH_PW'])) {
        return false;
    }
    
    $key = $_SERVER['PHP_AUTH_USER'];
    $secret = $_SERVER['PHP_AUTH_PW'];
    
    global $wpdb;
    $keys_table = $wpdb->prefix . 'woocommerce_api_keys';
    
    $api_key_data = $wpdb->get_row(
        $wpdb->prepare(
            "SELECT consumer_key, consumer_secret FROM {$keys_table}
            WHERE consumer_key = %s",
            wc_api_hash($key)
        )
    );
    
    if (!$api_key_data) {
        return false;
    }
    
    return hash_equals($api_key_data->consumer_secret, $secret);
}

// Set headers
header('Content-Type: application/json');

// Check authentication
if (!check_wc_auth()) {
    http_response_code(401);
    echo json_encode(array('error' => 'Unauthorized'));
    exit;
}

// Get all discounts
global $wpdb;
$discounts = $wpdb->get_results(
    "SELECT ID, post_title 
    FROM {$wpdb->posts} 
    WHERE post_type = 'o-discount' 
    AND post_status = 'publish'"
);

$discounts_data = array();

foreach ($discounts as $discount) {
    $settings = get_post_meta($discount->ID, 'o-discount', true);
    if (!$settings) continue;
    
    $discount_data = array(
        'id' => $discount->ID,
        'title' => $discount->post_title,
        'type' => isset($settings['action']) ? $settings['action'] : '',
        'amount' => isset($settings['percentage-or-fixed-amount']) ? $settings['percentage-or-fixed-amount'] : '',
        'start_date' => isset($settings['start-date']) ? $settings['start-date'] : '',
        'end_date' => isset($settings['end-date']) ? $settings['end-date'] : '',
        'rules' => array(),
        'raw_settings' => $settings
    );
    
    // Get rules information
    if (!empty($settings['rules'])) {
        foreach ($settings['rules'] as $rule) {
            $discount_data['rules'][] = array(
                'condition' => $rule['condition'],
                'operator' => $rule['operator'],
                'value' => $rule['value']
            );
        }
    }
    
    // Get products list if it's a product-based discount
    if (isset($settings['products-list'])) {
        $list_id = $settings['products-list'];
        $list_settings = get_post_meta($list_id, 'o-list', true);
        $discount_data['products_list'] = array(
            'id' => $list_id,
            'settings' => $list_settings
        );
    }
    
    $discounts_data[] = $discount_data;
}

echo json_encode(array(
    'success' => true,
    'data' => $discounts_data,
    'debug' => array(
        'time' => current_time('mysql'),
        'request_uri' => $_SERVER['REQUEST_URI']
    )
));

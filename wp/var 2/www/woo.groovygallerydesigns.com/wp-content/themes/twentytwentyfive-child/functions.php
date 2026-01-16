<?php
/**
 * Twenty Twenty-Five Child Theme functions and definitions
 */

function twentytwentyfive_child_setup() {
    // Add WooCommerce product categories to allowed blocks
    add_filter('block_categories_all', function($categories) {
        $categories[] = array(
            'slug'  => 'woocommerce',
            'title' => 'WooCommerce',
            'icon'  => null
        );
        return $categories;
    });

    // Register WooCommerce navigation items
    add_filter('register_block_type_args', function($args, $name) {
        if ($name === 'core/navigation-link') {
            $args['supports']['customTaxonomy'] = true;
        }
        return $args;
    }, 10, 2);

    // Add product categories to navigation
    add_filter('block_type_metadata_settings', function($settings, $metadata) {
        if ($metadata['name'] === 'core/navigation') {
            if (!isset($settings['supports'])) {
                $settings['supports'] = array();
            }
            if (!isset($settings['supports']['customTaxonomy'])) {
                $settings['supports']['customTaxonomy'] = true;
            }
        }
        return $settings;
    }, 10, 2);
}
add_action('after_setup_theme', 'twentytwentyfive_child_setup');

// Enqueue parent theme styles
function twentytwentyfive_child_enqueue_styles() {
    wp_enqueue_style('twentytwentyfive-style', get_template_directory_uri() . '/style.css');
    wp_enqueue_style('twentytwentyfive-child-style',
        get_stylesheet_directory_uri() . '/style.css',
        array('twentytwentyfive-style'),
        wp_get_theme()->get('Version')
    );
}
add_action('wp_enqueue_scripts', 'twentytwentyfive_child_enqueue_styles');

// Register REST API endpoint for sale information
function register_wad_sales_endpoint() {
    register_rest_route('ggd/v1', '/sales', array(
        'methods' => 'GET',
        'callback' => 'get_wad_sales_data',
        'permission_callback' => function() {
            return current_user_can('manage_woocommerce') || current_user_can('manage_options');
        }
    ));
}

// Register the endpoint and flush rewrite rules if needed
add_action('rest_api_init', 'register_wad_sales_endpoint');
add_action('init', function() {
    if (get_option('wad_flush_rewrite') != true) {
        flush_rewrite_rules(false);
        update_option('wad_flush_rewrite', true);
    }
});

function get_wad_sales_data(WP_REST_Request $request) {
    $sales_data = array();
    
    // Get all active discounts
    if (function_exists('wad_get_active_discounts')) {
        $active_discounts = wad_get_active_discounts();
    } else {
        $active_discounts = array();
    }
    
    // Get all products
    $args = array(
        'post_type' => 'product',
        'posts_per_page' => -1,
        'post_status' => 'publish'
    );
    $products = wc_get_products($args);
    
    foreach ($products as $product) {
        if (!$product) continue;
        
        $product_id = $product->get_id();
        $regular_price = $product->get_regular_price();
        $sale_price = $product->get_sale_price();
        
        // Check if product has WAD discounts
        if (!empty($active_discounts)) {
            foreach ($active_discounts as $discount) {
                if (method_exists($discount, 'is_applicable') && $discount->is_applicable($product_id)) {
                    $wad_sale_price = $discount->get_sale_price($regular_price, $product);
                    if ($wad_sale_price && $wad_sale_price < $regular_price) {
                        $sale_price = $wad_sale_price;
                    }
                }
            }
        }
        
        // Only include products that are on sale
        if ($sale_price && $regular_price) {
            $discount_amount = (float)$regular_price - (float)$sale_price;
            $discount_percentage = ((float)$discount_amount / (float)$regular_price) * 100;
            
            $sales_data[] = array(
                'product_id' => $product_id,
                'name' => $product->get_name(),
                'regular_price' => (float)$regular_price,
                'sale_price' => (float)$sale_price,
                'discount_amount' => (float)$discount_amount,
                'discount_percentage' => round($discount_percentage, 2),
                'sale_start_date' => $product->get_date_on_sale_from() ? $product->get_date_on_sale_from()->format('c') : null,
                'sale_end_date' => $product->get_date_on_sale_to() ? $product->get_date_on_sale_to()->format('c') : null
            );
        }
    }
    
    return rest_ensure_response($sales_data);
}

// Debug log function
function wad_debug_log($message) {
    if (is_array($message) || is_object($message)) {
        error_log(print_r($message, true));
    } else {
        error_log($message);
    }
}

// Register endpoint under WooCommerce namespace
add_filter('woocommerce_rest_api_get_rest_namespaces', function($namespaces) {
    $namespaces['wc/v3']['conditional-discounts'] = function() {
        return new class {
            public function get_discounts() {
                wad_debug_log('Endpoint called: conditional-discounts');
                
                global $wpdb;
                $discounts = $wpdb->get_results(
                    "SELECT ID, post_title 
                    FROM {$wpdb->posts} 
                    WHERE post_type = 'o-discount' 
                    AND post_status = 'publish'"
                );
                
                wad_debug_log('Found discounts: ' . print_r($discounts, true));
                
                $discounts_data = array();
                foreach ($discounts as $discount) {
                    $settings = get_post_meta($discount->ID, 'o-discount', true);
                    if (!$settings) continue;
                    
                    $discounts_data[] = array(
                        'id' => $discount->ID,
                        'title' => $discount->post_title,
                        'settings' => $settings
                    );
                }
                
                return rest_ensure_response(array(
                    'success' => true,
                    'data' => $discounts_data,
                    'debug' => array(
                        'time' => current_time('mysql'),
                        'request_uri' => $_SERVER['REQUEST_URI']
                    )
                ));
            }
            
            public function register_routes() {
                register_rest_route('wc/v3', '/conditional-discounts', array(
                    'methods' => WP_REST_Server::READABLE,
                    'callback' => array($this, 'get_discounts'),
                    'permission_callback' => '__return_true'
                ));
            }
        };
    };
    return $namespaces;
});

// Force refresh of rewrite rules
add_action('init', function() {
    global $wp_rewrite;
    $wp_rewrite->flush_rules();
});

// Register REST API endpoint for WAD discount information
add_action('rest_api_init', function () {
    register_rest_route('wad/v1', '/discounts', array(
        'methods' => 'GET',
        'callback' => 'get_wad_discounts_data',
        'permission_callback' => '__return_true'
    ));
});

function get_wad_discounts_data() {
    if (!function_exists('wad_get_active_discounts')) {
        return new WP_Error('wad_not_active', 'Conditional Discounts plugin is not active', array('status' => 404));
    }
    
    // Debug information
    $debug = array(
        'plugin_active' => function_exists('wad_get_active_discounts'),
        'time' => current_time('mysql'),
        'request_url' => $_SERVER['REQUEST_URI']
    );
    
    try {
        $active_discount_ids = wad_get_active_discounts();
        $debug['active_discounts'] = $active_discount_ids;
        
        $discounts_data = array();
        
        foreach ($active_discount_ids as $discount_id) {
            $discount = new WAD_Discount($discount_id);
            
            if (!$discount->settings) {
                continue;
            }
            
            $discount_data = array(
                'id' => $discount_id,
                'title' => $discount->title,
                'type' => $discount->settings['action'],
                'amount' => isset($discount->settings['percentage-or-fixed-amount']) ? $discount->settings['percentage-or-fixed-amount'] : '',
                'start_date' => isset($discount->settings['start-date']) ? $discount->settings['start-date'] : '',
                'end_date' => isset($discount->settings['end-date']) ? $discount->settings['end-date'] : '',
                'rules' => array()
            );
            
            // Get rules information
            if (!empty($discount->settings['rules'])) {
                foreach ($discount->settings['rules'] as $rule) {
                    $discount_data['rules'][] = array(
                        'condition' => $rule['condition'],
                        'operator' => $rule['operator'],
                        'value' => $rule['value']
                    );
                }
            }
            
            // Get products list if it's a product-based discount
            if (isset($discount->settings['products-list']) && $discount->products_list) {
                $discount_data['products'] = $discount->products_list->get_products();
            }
            
            $discounts_data[] = $discount_data;
        }
        
        return rest_ensure_response(array(
            'success' => true,
            'data' => $discounts_data,
            'debug' => $debug
        ));
        
    } catch (Exception $e) {
        return rest_ensure_response(array(
            'success' => false,
            'error' => $e->getMessage(),
            'debug' => $debug
        ));
    }
}

// Test function to get discount data directly
function get_test_discount_data() {
    global $wpdb;
    
    // Get all discounts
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
        
        $discounts_data[] = array(
            'id' => $discount->ID,
            'title' => $discount->post_title,
            'settings' => $settings
        );
    }
    
    return $discounts_data;
}

// Register a simpler endpoint for testing
add_action('rest_api_init', function () {
    register_rest_route('wad/v1', '/test', array(
        'methods' => 'GET',
        'callback' => function() {
            return rest_ensure_response(array(
                'success' => true,
                'data' => get_test_discount_data()
            ));
        },
        'permission_callback' => '__return_true'
    ));
});

// Customize WooCommerce email footer text
add_filter('woocommerce_email_footer_text', function($text) {
    return 'Thanks for using groovygallerydesigns.com!';
});

// Flush rewrite rules on theme activation
function ggd_flush_rewrite_rules() {
    flush_rewrite_rules();
}
add_action('after_switch_theme', 'ggd_flush_rewrite_rules');

// Also flush rules when saving the permalinks
add_action('admin_init', function() {
    if (isset($_GET['settings-updated'])) {
        flush_rewrite_rules();
    }
});

// Add email marketing opt-in field to user profile
add_action('show_user_profile', 'add_email_marketing_field');
add_action('edit_user_profile', 'add_email_marketing_field');

function add_email_marketing_field($user) {
    $email_marketing_optin = get_user_meta($user->ID, 'email_marketing_optin', true);
    ?>
    <h3>Email Marketing Preferences</h3>
    <table class="form-table">
        <tr>
            <th><label for="email_marketing_optin">Email Marketing</label></th>
            <td>
                <input type="checkbox" name="email_marketing_optin" id="email_marketing_optin" value="1" <?php checked($email_marketing_optin, '1'); ?> />
                <label for="email_marketing_optin">Opt-in to receive marketing emails</label>
                <p class="description">Check this box to receive promotional emails and marketing communications.</p>
            </td>
        </tr>
    </table>
    <?php
}

// Save email marketing opt-in field
add_action('personal_options_update', 'save_email_marketing_field');
add_action('edit_user_profile_update', 'save_email_marketing_field');

function save_email_marketing_field($user_id) {
    if (!current_user_can('edit_user', $user_id)) {
        return false;
    }

    $email_marketing_optin = isset($_POST['email_marketing_optin']) ? '1' : '0';
    update_user_meta($user_id, 'email_marketing_optin', $email_marketing_optin);
}

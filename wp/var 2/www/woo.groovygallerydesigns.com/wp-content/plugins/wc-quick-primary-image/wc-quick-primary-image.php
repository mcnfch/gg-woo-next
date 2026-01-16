<?php
/**
 * Plugin Name: WooCommerce Quick Primary Image
 * Plugin URI: https://github.com/yourusername/wc-quick-primary-image
 * Description: Adds a "Set as Primary" button to product gallery images for quick primary image selection.
 * Version: 1.0.3
 * Author: Your Name
 * Author URI: https://yourwebsite.com
 * Text Domain: wc-quick-primary-image
 * Domain Path: /languages
 * Requires at least: 5.8
 * Requires PHP: 7.2
 * WC requires at least: 5.0
 * WC tested up to: 8.4
 * License: GPL v2 or later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 */

if (!defined('ABSPATH')) {
    exit; // Exit if accessed directly
}

// Check if WooCommerce is active
if (!function_exists('is_plugin_active')) {
    include_once(ABSPATH . 'wp-admin/includes/plugin.php');
}

// Only load the plugin if WooCommerce is active
if (!is_plugin_active('woocommerce/woocommerce.php')) {
    add_action('admin_notices', function() {
        ?>
        <div class="error">
            <p><?php 
                echo sprintf(
                    /* translators: %s: WooCommerce URL */
                    esc_html__('WooCommerce Quick Primary Image requires WooCommerce to be installed and active. You can download %s here.', 'wc-quick-primary-image'), 
                    '<a href="https://woocommerce.com/" target="_blank">WooCommerce</a>'
                ); 
            ?></p>
        </div>
        <?php
    });
    return;
}

add_action('before_woocommerce_init', function() {
    if (class_exists(\Automattic\WooCommerce\Utilities\FeaturesUtil::class)) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);
    }
});

class WC_Quick_Primary_Image {
    /**
     * Constructor.
     */
    public function __construct() {
        // Initialize the plugin
        add_action('init', array($this, 'init'));
    }

    /**
     * Initialize plugin features.
     */
    public function init() {
        // Add Set Primary button to product gallery items
        add_action('woocommerce_admin_after_product_gallery_item', array($this, 'add_set_primary_button'), 10, 2);
        
        // Add necessary styles and scripts
        add_action('admin_footer', array($this, 'add_admin_scripts'));
        
        // Handle AJAX request
        add_action('wp_ajax_update_primary_image', array($this, 'handle_update_primary_image'));
    }

    /**
     * Add Set Primary button to gallery items.
     */
    public function add_set_primary_button($product_id, $attachment_id) {
        // Ensure parameters are integers
        $product_id = absint($product_id);
        $attachment_id = absint($attachment_id);
        
        $tip = esc_attr__('Set as primary image', 'wc-quick-primary-image');
        $text = esc_html__('Set Primary', 'wc-quick-primary-image');
        
        printf(
            '<a href="#" class="set-primary tips" data-tip="%s" data-attachment-id="%d">%s</a>',
            esc_attr($tip),
            $attachment_id,
            $text
        );
    }

    /**
     * Add admin scripts and styles.
     */
    public function add_admin_scripts() {
        $screen = get_current_screen();
        if (!$screen || $screen->post_type !== 'product') return;
        ?>
        <style>
        .product_images .image .actions {
            display: flex !important;
            gap: 5px;
        }
        .product_images .image .set-primary {
            display: block;
            text-indent: -9999px;
            position: relative;
            height: 1em;
            width: 1em;
            font-size: 1.4em;
        }
        .product_images .image .set-primary::before {
            font-family: Dashicons;
            speak: none;
            font-weight: 400;
            font-variant: normal;
            text-transform: none;
            line-height: 1;
            -webkit-font-smoothing: antialiased;
            margin: 0;
            text-indent: 0;
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            text-align: center;
            content: "\f155";
            color: #999;
        }
        .product_images .image .set-primary:hover::before {
            color: #1d2327;
        }
        </style>
        <script>
        jQuery(function($) {
            $(document).on('click', '.set-primary', function(e) {
                e.preventDefault();
                var $link = $(this);
                var attachmentId = $link.data('attachment-id');
                
                $.ajax({
                    url: ajaxurl,
                    type: 'POST',
                    data: {
                        action: 'update_primary_image',
                        product_id: $('#post_ID').val(),
                        image_id: attachmentId,
                        nonce: '<?php echo wp_create_nonce("update_primary_image"); ?>'
                    },
                    beforeSend: function() {
                        $link.css('opacity', '0.5');
                    },
                    success: function(response) {
                        if (response.success) {
                            location.reload();
                        } else {
                            alert(response.data || 'Failed to set primary image');
                            $link.css('opacity', '1');
                        }
                    }
                });
            });
        });
        </script>
        <?php
    }

    /**
     * Handle AJAX request to update primary image.
     */
    public function handle_update_primary_image() {
        // Verify nonce with strict comparison
        if (!check_ajax_referer('update_primary_image', 'nonce', false)) {
            wp_send_json_error('Invalid nonce');
            return;
        }
        
        if (!current_user_can('edit_products')) {
            wp_send_json_error('Permission denied');
            return;
        }
        
        // Ensure POST parameters exist and are not null
        $product_id = isset($_POST['product_id']) ? absint($_POST['product_id']) : 0;
        $image_id = isset($_POST['image_id']) ? absint($_POST['image_id']) : 0;
        
        if (!$product_id || !$image_id) {
            wp_send_json_error('Invalid parameters');
            return;
        }
        
        try {
            // Get the product using WooCommerce's CRUD methods
            $product = wc_get_product($product_id);
            if (!$product instanceof \WC_Product) {
                wp_send_json_error('Invalid product');
                return;
            }
            
            // Set the new image ID using WooCommerce's CRUD methods
            $product->set_image_id($image_id);
            $product->save();
            
            wp_send_json_success();
        } catch (Exception $e) {
            wp_send_json_error($e->getMessage());
        }
    }
}

// Initialize the plugin
new WC_Quick_Primary_Image();

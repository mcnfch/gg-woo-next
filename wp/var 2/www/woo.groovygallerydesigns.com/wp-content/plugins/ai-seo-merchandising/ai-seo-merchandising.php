<?php
/**
 * Plugin Name: AI SEO Merchandising for WooCommerce
 * Plugin URI: https://groovygallerydesigns.com
 * Description: AI-powered SEO optimization for WooCommerce products
 * Version: 1.0.0
 * Author: GroovyGalleryDesigns
 * Author URI: https://groovygallerydesigns.com
 * Text Domain: ai-seo-merchandising
 * Domain Path: /languages
 * Requires at least: 5.8
 * Requires PHP: 7.4
 * WC requires at least: 5.0
 * WC tested up to: 9.6
 * License: GPL v2 or later
 */

if (!defined('ABSPATH')) {
    exit;
}

define('AISEO_VERSION', '1.0.0');
define('AISEO_PLUGIN_PATH', plugin_dir_path(__FILE__));
define('AISEO_PLUGIN_URL', plugin_dir_url(__FILE__));

// Autoloader for plugin classes
spl_autoload_register(function ($class) {
    $prefix = 'AiSeoMerchandising\\';
    $base_dir = AISEO_PLUGIN_PATH . 'includes/';

    $len = strlen($prefix);
    if (strncmp($prefix, $class, $len) !== 0) {
        return;
    }

    $relative_class = substr($class, $len);
    $file = $base_dir . str_replace('\\', '/', $relative_class) . '.php';

    if (file_exists($file)) {
        require $file;
    }
});

class AI_SEO_Merchandising {
    private static $instance = null;
    private $main_page = null;

    public static function get_instance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        add_action('init', array($this, 'init'));
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_enqueue_scripts', array($this, 'enqueue_admin_assets'));
        
        // Load required files
        require_once AISEO_PLUGIN_PATH . 'includes/class-ajax-handler.php';
        AISEO_Ajax_Handler::get_instance();

        // Initialize main admin page
        $this->main_page = new AiSeoMerchandising\Admin\MainPage();
    }

    public function init() {
        load_plugin_textdomain('ai-seo-merchandising', false, dirname(plugin_basename(__FILE__)) . '/languages');
    }

    public function add_admin_menu() {
        add_menu_page(
            __('AI SEO & Merchandising', 'ai-seo-merchandising'),
            __('AI SEO & Merchandising', 'ai-seo-merchandising'),
            'manage_woocommerce',
            'ai-seo-merchandising',
            array($this->main_page, 'display'),
            'dashicons-chart-area',
            56
        );
    }

    public function enqueue_admin_assets() {
        $screen = get_current_screen();
        if ($screen && strpos($screen->id, 'ai-seo-merchandising') !== false) {
            wp_enqueue_style('ai-seo-tabs', AISEO_PLUGIN_URL . 'assets/css/tabs.css', array(), AISEO_VERSION);
            wp_enqueue_script('ai-seo-admin', AISEO_PLUGIN_URL . 'assets/js/admin.js', array('jquery'), AISEO_VERSION, true);
            
            wp_localize_script('ai-seo-admin', 'aiSeoAdmin', array(
                'ajaxUrl' => admin_url('admin-ajax.php'),
                'nonce' => wp_create_nonce('ai-seo-admin-nonce')
            ));
        }
    }
}

// Initialize the plugin
add_action('plugins_loaded', array('AI_SEO_Merchandising', 'get_instance'));

# WordPress Plugin Development Guide: Creating Admin Pages with Tabs

## Overview
This guide covers best practices for developing WordPress plugins with tabbed admin interfaces, following official WordPress and WooCommerce standards.

## Table of Contents
1. [Basic Plugin Structure](#basic-plugin-structure)
2. [Admin Page Setup](#admin-page-setup)
3. [Creating Tabs](#creating-tabs)
4. [Settings API Integration](#settings-api-integration)
5. [JavaScript Handling](#javascript-handling)
6. [Security Best Practices](#security-best-practices)

## Basic Plugin Structure
```php
your-plugin/
├── your-plugin.php           # Main plugin file
├── includes/
│   ├── class-admin-page.php  # Admin page handler
│   └── class-settings.php    # Settings handler
├── templates/
│   ├── admin-page.php        # Main admin template
│   └── tabs/                 # Tab templates
│       ├── tab1.php
│       └── tab2.php
├── assets/
│   ├── js/
│   │   └── admin.js         # Admin JavaScript
│   └── css/
│       └── admin.css        # Admin styles
└── languages/               # Translations
```

## Admin Page Setup

### 1. Register Admin Menu
```php
function add_admin_menu() {
    add_menu_page(
        __('Plugin Name', 'text-domain'),
        __('Plugin Menu', 'text-domain'),
        'manage_options',
        'plugin-slug',
        array($this, 'render_admin_page'),
        'dashicons-admin-generic',
        56
    );
}
add_action('admin_menu', 'add_admin_menu');
```

### 2. Main Admin Template Structure
```php
<div class="wrap">
    <h1><?php echo esc_html(get_admin_page_title()); ?></h1>
    
    <nav class="nav-tab-wrapper">
        <?php
        foreach ($tabs as $tab_id => $tab_name) {
            $active = ($current_tab === $tab_id) ? ' nav-tab-active' : '';
            printf(
                '<a href="%s" class="nav-tab%s">%s</a>',
                esc_url(add_query_arg('tab', $tab_id)),
                esc_attr($active),
                esc_html($tab_name)
            );
        }
        ?>
    </nav>
    
    <div class="tab-content">
        <?php $this->render_tab_content($current_tab); ?>
    </div>
</div>
```

## Creating Tabs

### 1. Define Tab Structure
```php
protected $tabs = array(
    'general' => 'General Settings',
    'advanced' => 'Advanced Options',
    'tools' => 'Tools'
);
```

### 2. Tab Content Handler
```php
protected function render_tab_content($current_tab) {
    // Verify user capabilities
    if (!current_user_can('manage_options')) {
        return;
    }

    // Handle form submissions
    if (isset($_POST['submit'])) {
        check_admin_referer('plugin_settings', 'plugin_nonce');
        $this->save_tab_settings($current_tab);
    }

    // Load tab template
    $template_path = plugin_dir_path(__FILE__) . 'templates/tabs/' . $current_tab . '.php';
    if (file_exists($template_path)) {
        include $template_path;
    }
}
```

## Settings API Integration

### 1. Register Settings
```php
public function register_settings() {
    // Register setting for each tab
    register_setting(
        'plugin_settings',      // Option group
        'plugin_options',       // Option name
        array(
            'type' => 'array',
            'sanitize_callback' => array($this, 'sanitize_settings')
        )
    );

    // Add sections and fields for each tab
    add_settings_section(
        'general_section',
        __('General Settings', 'text-domain'),
        array($this, 'render_section_cb'),
        'plugin_general_page'
    );

    add_settings_field(
        'field_id',
        __('Field Label', 'text-domain'),
        array($this, 'render_field_cb'),
        'plugin_general_page',
        'general_section'
    );
}
```

### 2. Settings Fields Template
```php
<form method="post" action="options.php">
    <?php
    settings_fields('plugin_settings');
    do_settings_sections('plugin_general_page');
    submit_button();
    ?>
</form>
```

## JavaScript Handling

### 1. Enqueue Admin Scripts
```php
function enqueue_admin_assets($hook) {
    // Only load on plugin pages
    if (strpos($hook, 'plugin-slug') === false) {
        return;
    }

    wp_enqueue_style(
        'plugin-admin',
        plugin_dir_url(__FILE__) . 'assets/css/admin.css',
        array(),
        PLUGIN_VERSION
    );

    wp_enqueue_script(
        'plugin-admin',
        plugin_dir_url(__FILE__) . 'assets/js/admin.js',
        array('jquery'),
        PLUGIN_VERSION,
        true
    );

    wp_localize_script('plugin-admin', 'pluginAdmin', array(
        'ajaxUrl' => admin_url('admin-ajax.php'),
        'nonce' => wp_create_nonce('plugin-admin-nonce'),
        'strings' => array(
            'saved' => __('Settings saved successfully', 'text-domain'),
            'error' => __('Error saving settings', 'text-domain')
        )
    ));
}
add_action('admin_enqueue_scripts', 'enqueue_admin_assets');
```

### 2. Admin JavaScript
```javascript
jQuery(document).ready(function($) {
    // Handle tab navigation
    $('.nav-tab').on('click', function(e) {
        e.preventDefault();
        var url = $(this).attr('href');
        if (url) {
            window.location = url;
        }
    });

    // Handle form submissions via AJAX
    $('form.ajax-form').on('submit', function(e) {
        e.preventDefault();
        var $form = $(this);
        
        $.ajax({
            url: pluginAdmin.ajaxUrl,
            type: 'POST',
            data: {
                action: 'save_plugin_settings',
                nonce: pluginAdmin.nonce,
                formData: $form.serialize()
            },
            success: function(response) {
                if (response.success) {
                    alert(pluginAdmin.strings.saved);
                } else {
                    alert(pluginAdmin.strings.error);
                }
            }
        });
    });
});
```

## Security Best Practices

1. **Input Validation and Sanitization**
```php
public function sanitize_settings($input) {
    $sanitized = array();
    
    if (is_array($input)) {
        foreach ($input as $key => $value) {
            switch ($key) {
                case 'text_field':
                    $sanitized[$key] = sanitize_text_field($value);
                    break;
                case 'textarea_field':
                    $sanitized[$key] = sanitize_textarea_field($value);
                    break;
                case 'url_field':
                    $sanitized[$key] = esc_url_raw($value);
                    break;
            }
        }
    }
    
    return $sanitized;
}
```

2. **Capability Checks**
```php
// Always check user capabilities
if (!current_user_can('manage_options')) {
    wp_die(__('You do not have sufficient permissions to access this page.'));
}
```

3. **Nonce Verification**
```php
// In form
wp_nonce_field('plugin_action', 'plugin_nonce');

// When processing
if (!isset($_POST['plugin_nonce']) || 
    !wp_verify_nonce($_POST['plugin_nonce'], 'plugin_action')) {
    wp_die(__('Security check failed'));
}
```

4. **AJAX Security**
```php
add_action('wp_ajax_save_plugin_settings', function() {
    // Verify nonce
    if (!check_ajax_referer('plugin-admin-nonce', 'nonce', false)) {
        wp_send_json_error('Invalid nonce');
    }

    // Verify user capabilities
    if (!current_user_can('manage_options')) {
        wp_send_json_error('Insufficient permissions');
    }

    // Process the request
    $data = $_POST['formData'];
    // Sanitize and save data
    
    wp_send_json_success('Settings saved');
});
```

## Best Practices

1. Use meaningful tab names that reflect their content
2. Keep the number of tabs reasonable (3-7 is ideal)
3. Implement proper error handling and user feedback
4. Use WordPress coding standards
5. Make your plugin translation-ready
6. Follow the WordPress Plugin Directory guidelines
7. Document your code thoroughly
8. Use proper prefixing to avoid conflicts

## Additional Resources

1. [WordPress Plugin Handbook](https://developer.wordpress.org/plugins/)
2. [WordPress Coding Standards](https://developer.wordpress.org/coding-standards/)
3. [WordPress Settings API](https://developer.wordpress.org/plugins/settings/settings-api/)
4. [WooCommerce Settings API](https://woocommerce.com/document/settings-api/)
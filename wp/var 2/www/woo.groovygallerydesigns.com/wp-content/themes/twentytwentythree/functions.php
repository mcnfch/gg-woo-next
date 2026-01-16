<?php
function handle_update_primary_image() {
    // Verify nonce and permissions
    if (!check_ajax_referer('update_primary_image', 'nonce', false)) {
        wp_send_json_error('Invalid nonce');
        return;
    }
    
    if (!current_user_can('edit_products')) {
        wp_send_json_error('Permission denied');
        return;
    }
    
    // Get and validate parameters
    $product_id = intval($_POST['product_id']);
    $image_id = intval($_POST['image_id']);
    
    if (!$product_id || !$image_id) {
        wp_send_json_error('Invalid parameters');
        return;
    }
    
    // Get the product
    $product = wc_get_product($product_id);
    if (!$product) {
        wp_send_json_error('Invalid product');
        return;
    }
    
    // Set the new image ID
    $product->set_image_id($image_id);
    
    // Save the product
    $product->save();
    
    wp_send_json_success();
}
add_action('wp_ajax_update_primary_image', 'handle_update_primary_image');

// Add button and styles to the product gallery
add_action('admin_footer', function() {
    $screen = get_current_screen();
    if (!$screen || $screen->post_type !== 'product') return;
    ?>
    <script>
    jQuery(document).ready(function($) {
        // Add Set Primary button to each gallery image
        function addSetPrimaryButtons() {
            $('.woocommerce-product-gallery__image').each(function() {
                if (!$(this).find('.set-primary-btn').length) {
                    var $image = $(this).find('img');
                    var imageId = $image.attr('data-id') || $image.attr('data-attachment-id');
                    if (imageId) {
                        $(this).append(
                            $('<button>', {
                                'type': 'button',
                                'class': 'button set-primary-btn',
                                'text': 'Set as Primary',
                                'data-id': imageId
                            })
                        );
                    }
                }
            });
        }
        
        // Initial setup
        addSetPrimaryButtons();
        
        // Handle button click
        $(document).on('click', '.set-primary-btn', function(e) {
            e.preventDefault();
            var $btn = $(this);
            var imageId = $btn.data('id');
            var productId = $('#post_ID').val();
            
            $.ajax({
                url: ajaxurl,
                type: 'POST',
                data: {
                    action: 'update_primary_image',
                    product_id: productId,
                    image_id: imageId,
                    nonce: '<?php echo wp_create_nonce("update_primary_image"); ?>'
                },
                beforeSend: function() {
                    $btn.prop('disabled', true).text('Setting...');
                },
                success: function(response) {
                    if (response.success) {
                        location.reload();
                    } else {
                        alert('Failed to set primary image');
                        $btn.prop('disabled', false).text('Set as Primary');
                    }
                }
            });
        });
        
        // Watch for gallery changes
        var observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.addedNodes.length) {
                    addSetPrimaryButtons();
                }
            });
        });
        
        // Start observing the gallery
        var gallery = document.querySelector('.woocommerce-product-gallery');
        if (gallery) {
            observer.observe(gallery, { 
                childList: true,
                subtree: true 
            });
        }
    });
    </script>
    <style>
    .set-primary-btn {
        position: absolute !important;
        bottom: 5px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 100;
        background: #fff !important;
        border: 1px solid #007cba !important;
        color: #007cba !important;
        padding: 2px 8px !important;
        font-size: 12px !important;
        border-radius: 3px !important;
        cursor: pointer;
    }
    .set-primary-btn:hover {
        background: #007cba !important;
        color: #fff !important;
    }
    .woocommerce-product-gallery__image {
        position: relative;
    }
    </style>
    <?php
});

// Add Set Primary button to product gallery items
add_action('woocommerce_admin_after_product_gallery_item', function($product_id, $attachment_id) {
    echo '<a href="#" class="set-primary tips" data-tip="' . esc_attr__('Set as primary image') . '" data-attachment-id="' . esc_attr($attachment_id) . '">' . esc_html__('Set Primary') . '</a>';
}, 10, 2);

// Add necessary styles and scripts
add_action('admin_footer', function() {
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
                        alert('Failed to set primary image');
                        $link.css('opacity', '1');
                    }
                }
            });
        });
    });
    </script>
    <?php
});

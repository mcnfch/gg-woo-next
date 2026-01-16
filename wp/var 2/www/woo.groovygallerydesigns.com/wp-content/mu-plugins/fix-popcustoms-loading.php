<?php
/**
 * Plugin Name: Fix Popcustoms Loading
 * Description: Fixes the translation loading for Popcustoms plugin
 * Version: 1.0
 */

add_action('plugins_loaded', function() {
    remove_action('plugins_loaded', array('Popcustoms_Base', 'init'));
    add_action('init', function() {
        if (class_exists('Popcustoms_Base')) {
            $instance = new Popcustoms_Base();
            $instance->init();
        }
    }, 10);
}, 5);

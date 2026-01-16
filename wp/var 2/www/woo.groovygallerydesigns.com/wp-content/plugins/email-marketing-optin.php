<?php
/**
 * Plugin Name: Email Marketing Opt-in
 * Description: Adds an email marketing opt-in checkbox to user profiles
 * Version: 1.0
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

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

// Add email marketing opt-in field to REST API
add_action('rest_api_init', 'register_email_marketing_rest_field');

function register_email_marketing_rest_field() {
    register_rest_field('user', 'email_marketing_optin', array(
        'get_callback' => 'get_email_marketing_optin_rest',
        'update_callback' => 'update_email_marketing_optin_rest',
        'schema' => array(
            'description' => 'Email marketing opt-in preference',
            'type' => 'boolean'
        )
    ));
}

function get_email_marketing_optin_rest($user, $field_name, $request) {
    $value = get_user_meta($user['id'], 'email_marketing_optin', true);
    return $value === '1';
}

function update_email_marketing_optin_rest($value, $user, $field_name, $request) {
    if (!current_user_can('edit_user', $user->ID)) {
        return new WP_Error('rest_user_cannot_edit', 'Sorry, you are not allowed to edit this user.', array('status' => rest_authorization_required_code()));
    }

    $optin_value = $value ? '1' : '0';
    return update_user_meta($user->ID, 'email_marketing_optin', $optin_value);
}
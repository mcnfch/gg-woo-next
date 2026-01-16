<?php
/**
 * Plugin Name: GGD JWT Token Modifier
 * Description: Modifies JWT token expiration for WPGraphQL
 * Version: 1.0
 * Author: GGD
 */

add_filter('graphql_jwt_auth_expire', function() {
    // Set expiration to 10 years from now
    return time() + (10 * 365 * 24 * 60 * 60);
}, 10);

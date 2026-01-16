<?php
/**
 * Plugin Name: GG Woo REST Rating Count Override
 * Description: Override WooCommerce REST API product rating_count to reflect _wc_review_count without creating reviews.
 * Author: Groovy Gallery Designs
 * Version: 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * Filter the REST response for products to override rating_count.
 *
 * @param WP_REST_Response $response Response object.
 * @param WC_Product       $object   Product object.
 * @param WP_REST_Request  $request  Request object.
 * @return WP_REST_Response
 */
function gg_woo_override_rest_rating_count( $response, $object, $request ) {
    if ( ! ( $response instanceof WP_REST_Response ) ) {
        return $response;
    }

    // Only affect product endpoints
    $route = isset( $request ) && method_exists( $request, 'get_route' ) ? $request->get_route() : '';
    if ( is_string( $route ) && strpos( $route, '/wc/v' ) !== false && strpos( $route, '/products' ) !== false ) {
        $data = $response->get_data();

        $product_id = is_callable( [ $object, 'get_id' ] ) ? (int) $object->get_id() : 0;
        if ( $product_id ) {
            $review_count = get_post_meta( $product_id, '_wc_review_count', true );
            if ( $review_count === '' || $review_count === null ) {
                $review_count = 0;
            }
            $data['rating_count'] = (int) $review_count;

            // Optionally, also reflect _wc_average_rating if present to stay consistent
            $avg = get_post_meta( $product_id, '_wc_average_rating', true );
            if ( $avg !== '' && $avg !== null ) {
                // Ensure string with 2 decimals as Woo outputs
                $data['average_rating'] = wc_format_decimal( $avg, 2 );
            }

            $response->set_data( $data );
        }
    }

    return $response;
}
add_filter( 'woocommerce_rest_prepare_product_object', 'gg_woo_override_rest_rating_count', 10, 3 );

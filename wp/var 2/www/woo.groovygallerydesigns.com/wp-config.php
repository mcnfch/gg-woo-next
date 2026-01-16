<?php
/**
 * The base configuration for WordPress
 *
 * The wp-config.php creation script uses this file during the installation.
 * You don't have to use the web site, you can copy this file to "wp-config.php"
 * and fill in the values.
 *
 * This file contains the following configurations:
 *
 * * Database settings
 * * Secret keys
 * * Database table prefix
 * * Localized language
 * * ABSPATH
 *
 * @link https://wordpress.org/support/article/editing-wp-config-php/
 *
 * @package WordPress
 */

// Suppress deprecation warnings while keeping other error reporting
@ini_set('error_reporting', E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);
define( 'WP_DEBUG', true );
define( 'WP_DEBUG_LOG', true );
define( 'WP_DEBUG_DISPLAY', false );

// Custom error reporting configuration
//error_reporting(E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);
//ini_set('display_errors', 0);
//ini_set('log_errors', 1);
//ini_set('error_log', dirname(__FILE__) . '/wp-content/php-errors.log');

// ** Database settings - You can get this info from your web host ** //
/** The name of the database for WordPress */
define( 'DB_NAME', 'woo_groovy' );

/** Database username */
define( 'DB_USER', 'wpuser' );

/** Database password */
define( 'DB_PASSWORD', 'way2mcnfch@WSX' );

/** Database hostname */
define( 'DB_HOST', 'localhost' );

/** Database charset to use in creating database tables. */
define( 'DB_CHARSET', 'utf8' );

/** The database collate type. Don't change this if in doubt. */
define( 'DB_COLLATE', '' );

/**#@+
 * Authentication unique keys and salts.
 *
 * Change these to different unique phrases! You can generate these using
 * the {@link https://api.wordpress.org/secret-key/1.1/salt/ WordPress.org secret-key service}.
 *
 * You can change these at any point in time to invalidate all existing cookies.
 * This will force all users to have to log in again.
 *
 * @since 2.6.0
 */
define( 'AUTH_KEY',          '>W:nfO5C(i;JEo1cl*}4v8<ZBBeOpxQ6n.6v%yEy6]m%]o@#7#Z^ma;S_hY7jeb)' );
define( 'SECURE_AUTH_KEY',   'UMi0nmY|re F# [b}LXgv8M5K6U{O2UU<`Jb1uKOT6]vB+.$r(+jY&55D;h9vD$)' );
define( 'LOGGED_IN_KEY',     '0b(E7x{$(xQS+$jg]o?$_J:`>bi(~`]v!{OCbs|iGzuPE}lz6Eu6GyZksX?gt9YJ' );
define( 'NONCE_KEY',         'C<g!kS_Hd|DwRn6/-><RBtd<}l] C{a O,GJ=$9#QAoMij]=P@USnMO319@sVd!h' );
define( 'AUTH_SALT',         'XXW/^2wPov|!_JEf!oSV_v3]t[tohGFeQVSXQ/4)jP8O$PyE_]<D~vN(h5]mOQ`7' );
define( 'SECURE_AUTH_SALT',  '&B2`1pPP}C)QIC?~CMXe!d48SZ` CM+?$ %:2(Y/k:se68{ )kn)YYL!3fdIL 6K' );
define( 'LOGGED_IN_SALT',    '9|2-y~8k$mOdp=;ahU6m4aHwE:g#?.JPizZG([<1I1 Vr0J=f3E_*J%57>-<)E_D' );
define( 'NONCE_SALT',        'pHMjr*)TzM{=CFJ@zrNIu]p{JC&GS_utOe#I}Db6;LD(TP+R)E;^O:#kJ=wrC;W9' );
define( 'WP_CACHE_KEY_SALT', '!Sk,$u[;Ubn _ujijn}CK@H3WrDvBGGK7Pc@,Glj93tT=Vza&jsEZ4y0GS;>;Ue;' );
define('GRAPHQL_JWT_AUTH_SECRET_KEY', '2XI40KYHsct77XWSdC3rimyq_Bj8F4Um3L6SY3lFOijycE_WNNkN4ED98WyBRv_ozu0uAb77SG40xlDYgwL-Bw');

// Enable debugging
//define('WP_DEBUG', 'false');
//define('WP_DEBUG_LOG', 'true');
//define('WP_DEBUG_DISPLAY', 'false');

/**#@-*/

/**
 * WordPress database table prefix.
 *
 * You can have multiple installations in one database if you give each
 * a unique prefix. Only numbers, letters, and underscores please!
 */
$table_prefix = 'wp_';

/* Add any custom values between this line and the "stop editing" line. */

@ini_set('upload_max_filesize', '128M');
@ini_set('post_max_size', '128M');
@ini_set('memory_limit', '256M');
@ini_set('max_execution_time', '300');
@ini_set('max_input_time', '300');

define('WP_MEMORY_LIMIT', '256M');

// Handle multiple domains
if (isset($_SERVER['HTTP_HOST'])) {
    $http_host = $_SERVER['HTTP_HOST'];
    if ($http_host === 'groovygallerydesigns.com' || $http_host === 'www.groovygallerydesigns.com') {
        define('WP_HOME', 'https://groovygallerydesigns.com');
        define('WP_SITEURL', 'https://groovygallerydesigns.com');
    } else if ($http_host === 'woo.groovygallerydesigns.com') {
        define('WP_HOME', 'https://woo.groovygallerydesigns.com');
        define('WP_SITEURL', 'https://woo.groovygallerydesigns.com');
    } else if ($http_host === 'ggbe.groovygallerydesigns.com') {
        define('WP_HOME', 'https://ggbe.groovygallerydesigns.com');
        define('WP_SITEURL', 'https://ggbe.groovygallerydesigns.com');
    }
}

/**
 * For developers: WordPress debugging mode.
 *
 * Change this to true to enable the display of notices during development.
 * It is strongly recommended that plugin and theme developers use WP_DEBUG
 * in their development environments.
 *
 * For information on other constants that can be used for debugging,
 * visit the documentation.
 *
 * @link https://wordpress.org/support/article/debugging-in-wordpress/
 */

define( 'JWT_AUTH_SECRET_KEY', '2XI40KYHsct77XWSdC3rimyq_Bj8F4Um3L6SY3lFOijycE_WNNkN4ED98WyBRv_ozu0uAb77SG40xlDYgwL-Bw' );
define( 'JWT_AUTH_CORS_ENABLE', 'true' );

define('FS_METHOD', 'direct');

define( 'WP_GRAPHQL_CORS_ALLOW_CREDENTIALS', 'true' );
define( 'GRAPHQL_CORS_ALLOW_ORIGIN', '*' );

// Allow REST API access from any origin during development
define( 'WP_ENVIRONMENT_TYPE', 'development' );
header( 'Access-Control-Allow-Origin: *' );

/* SMTP Configuration */
define('SMTP_HOST', 'mail.festivalravegear.com');
define('SMTP_PORT', '587');
define('SMTP_USER', 'support@groovygallerydesigns.com');
define('SMTP_PASS', 'way2mcnfch!QAZ');
define('SMTP_FROM', 'support@groovygallerydesigns.com');
define('SMTP_FROM_NAME', 'Groovy Gallery Designs');
define('SMTP_SECURE', 'tls');
define('SMTP_AUTH', true);

/* That's all, stop editing! Happy publishing. */

/** Absolute path to the WordPress directory. */
if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}

/** Sets up WordPress vars and included files. */
require_once ABSPATH . 'wp-settings.php';

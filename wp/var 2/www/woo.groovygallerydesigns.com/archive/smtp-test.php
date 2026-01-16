<?php
require_once('wp-load.php');

$to = 'me@matt.forbush.biz';
$subject = 'SMTP Test Email';
$message = 'This is a test email sent using PHP mail() function.';
$headers = array(
    'From: support@groovygallerydesigns.com',
    'Content-Type: text/plain; charset=UTF-8'
);

$result = wp_mail($to, $subject, $message, $headers);
error_log('Mail result: ' . ($result ? 'success' : 'failed'));
echo 'Mail result: ' . ($result ? 'success' : 'failed');

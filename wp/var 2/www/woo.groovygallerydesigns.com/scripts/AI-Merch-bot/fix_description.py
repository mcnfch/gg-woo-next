#!/usr/bin/env python3
"""
Simple script to fix the description for product ID 10533 (LED glasses)
"""
import json
import os
import sys
import logging
import subprocess
from dotenv import load_dotenv

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger('description-fixer')

# Load environment variables
load_dotenv()

# The new optimized description (20-30 words focused on festival/rave keywords)
OPTIMIZED_DESCRIPTION = """Light up the night with these vibrant LED frame sunglasses. Perfect for raves, festivals, and parties - these neon glasses create an electrifying statement that turns heads."""

# Product ID to update
PRODUCT_ID = 10533

def main():
    """Update the description for the LED glasses product"""
    try:
        # Create a temporary PHP file to update the product
        php_script = f"""<?php
require_once('/var/www/woo.groovygallerydesigns.com/wp-load.php');

$product_id = {PRODUCT_ID};
$description = <<<EOD
{OPTIMIZED_DESCRIPTION}
EOD;

// Update the post content
$result = wp_update_post([
    'ID' => $product_id,
    'post_content' => $description
]);

if ($result) {{
    echo "Description updated successfully\\n";
    
    // Clear product cache
    if (function_exists('wc_delete_product_transients')) {{
        wc_delete_product_transients($product_id);
        echo "Product cache cleared\\n";
    }}
    
}} else {{
    echo "Failed to update description\\n";
}}

// Get updated content to verify
$post = get_post($product_id);
if ($post) {{
    echo "New description: " . substr($post->post_content, 0, 100) . "...\\n";
    echo "Description length: " . strlen($post->post_content) . " characters\\n";
}}
?>"""

        # Write the PHP script to a temporary file
        temp_php_file = '/var/www/woo.groovygallerydesigns.com/scripts/AI-Merch-bot/temp_update.php'
        with open(temp_php_file, 'w') as f:
            f.write(php_script)
        
        logger.info(f"Created temporary PHP script to update product {PRODUCT_ID}")
        
        # Execute the PHP script
        cmd = f"cd /var/www/woo.groovygallerydesigns.com && php {temp_php_file}"
        result = subprocess.check_output(cmd, shell=True)
        logger.info(f"Update result: {result.decode('utf-8').strip()}")
        
        # Remove the temporary PHP file
        os.remove(temp_php_file)
        logger.info("Removed temporary PHP file")
        
        logger.info("Description update completed successfully")
        
    except Exception as e:
        logger.error(f"Error updating description: {e}")

if __name__ == "__main__":
    main()

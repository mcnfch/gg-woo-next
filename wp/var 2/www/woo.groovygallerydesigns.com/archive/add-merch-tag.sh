#!/bin/bash

# Get all product IDs
PRODUCTS=$(wp post list --post_type=product --format=ids --allow-root --path=/var/www/woo.festivalravegear.com)

# Loop through each product ID
for ID in $PRODUCTS; do
    echo "Adding merch tag to product $ID"
    wp post term add $ID product_tag merch --allow-root --path=/var/www/woo.festivalravegear.com
done

echo "Done! Checking final tag count..."
wp term list product_tag --allow-root --path=/var/www/woo.festivalravegear.com

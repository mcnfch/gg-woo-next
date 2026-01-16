# Accessing WooCommerce Discount Data

This document explains how to access discount and sale information from the Groovy Gallery Designs WooCommerce store.

## Available Endpoints

### 1. Regular WooCommerce Sales
Endpoint: `/wp-json/wc/v3/products`
```bash
curl -X GET "https://woo.groovygallerydesigns.com/wp-json/wc/v3/products?on_sale=true" \
  -u ck_9fbfdb952b71771cd624e7e82bd9b26b55c51b22:cs_f26a1b4f70789242e28206e83f9af5e815cd533c
```
This endpoint returns all products that are currently on sale through WooCommerce's standard sale price feature.

### 2. Conditional Discounts
Endpoint: `/wad-api.php`
```bash
curl -X GET "https://woo.groovygallerydesigns.com/wad-api.php" \
  -u ck_9fbfdb952b71771cd624e7e82bd9b26b55c51b22:cs_f26a1b4f70789242e28206e83f9af5e815cd533c
```
This endpoint returns information about active discounts managed by the Conditional Discounts for WooCommerce plugin.

## Authentication

Both endpoints use WooCommerce REST API authentication. You'll need:
- Consumer Key: `ck_9fbfdb952b71771cd624e7e82bd9b26b55c51b22`
- Consumer Secret: `cs_f26a1b4f70789242e28206e83f9af5e815cd533c`

## Response Format

### Conditional Discounts Response
```json
{
  "success": true,
  "data": [
    {
      "id": "8495",
      "title": "Women's footwear sale",
      "type": "percentage-off-pprice",
      "amount": "30",
      "start_date": "2025/01/10 13:14",
      "end_date": "2025/01/31 13:14",
      "rules": [],
      "raw_settings": {
        "start-date": "2025/01/10 13:14",
        "end-date": "2025/01/31 13:14",
        "relationship": "AND",
        "action": "percentage-off-pprice",
        "percentage-or-fixed-amount": "30",
        "products-list": "8494",
        "disable-on-product-pages": "no"
      },
      "products_list": {
        "id": "8494",
        "settings": {
          "type": "custom-request",
          "tax_query": {
            "relation": "AND",
            "queries": [
              {
                "taxonomy": "product_cat",
                "operator": "IN",
                "terms": ["371"]
              }
            ]
          }
        }
      }
    }
  ]
}
```

### Response Fields Explained

1. **Basic Discount Information**
   - `id`: Unique identifier for the discount
   - `title`: Name of the discount
   - `type`: Type of discount (e.g., "percentage-off-pprice" for percentage off product price)
   - `amount`: Discount amount (percentage or fixed amount)
   - `start_date`: When the discount begins
   - `end_date`: When the discount ends

2. **Raw Settings**
   - `relationship`: How multiple conditions are combined ("AND"/"OR")
   - `action`: The type of discount action
   - `percentage-or-fixed-amount`: The discount value
   - `products-list`: ID of the associated products list
   - `disable-on-product-pages`: Whether the discount is hidden on product pages

3. **Products List**
   - `id`: ID of the products list
   - `settings`: Configuration of which products the discount applies to
   - `tax_query`: Product category filtering settings
     - `taxonomy`: Type of taxonomy (e.g., "product_cat" for product categories)
     - `operator`: How to match terms ("IN", "NOT IN", etc.)
     - `terms`: Array of category IDs

## Example Usage

### PHP
```php
$response = wp_remote_get('https://woo.groovygallerydesigns.com/wad-api.php', array(
    'headers' => array(
        'Authorization' => 'Basic ' . base64_encode('ck_9fbfdb952b71771cd624e7e82bd9b26b55c51b22:cs_f26a1b4f70789242e28206e83f9af5e815cd533c')
    )
));

$discounts = json_decode(wp_remote_retrieve_body($response), true);
```

### JavaScript
```javascript
fetch('https://woo.groovygallerydesigns.com/wad-api.php', {
    headers: {
        'Authorization': 'Basic ' + btoa('ck_9fbfdb952b71771cd624e7e82bd9b26b55c51b22:cs_f26a1b4f70789242e28206e83f9af5e815cd533c')
    }
})
.then(response => response.json())
.then(data => console.log(data));
```

## Current Active Discounts

As of January 10, 2025, there is one active discount:
- 30% off all products in the women's footwear category (ID: 371)
- Running from January 10, 2025 13:14 to January 31, 2025 13:14
- Applied automatically to all qualifying products
- No additional conditions or restrictions

## Error Handling

The API will return appropriate HTTP status codes:
- 200: Success
- 401: Unauthorized (invalid credentials)
- 404: No discounts found
- 500: Server error

## Notes

1. All dates are in the format YYYY/MM/DD HH:mm
2. Category IDs can be retrieved from the WooCommerce API
3. The API automatically handles timezone conversions
4. Discounts are checked and applied in real-time
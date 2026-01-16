#!/usr/bin/env python3
import json
import sys
from typing import Dict, List, Any
from urllib.parse import urlparse

def validate_url(url: str) -> bool:
    """Validate if a string is a proper URL."""
    try:
        result = urlparse(url)
        return all([result.scheme, result.netloc])
    except:
        return False

def validate_price(price: str) -> bool:
    """Validate if a string is a proper price format."""
    try:
        # Should be in format "XX.XX USD"
        amount, currency = price.split()
        float(amount)  # Should be convertible to float
        return currency == "USD"
    except:
        return False

def validate_product(product: Dict[str, Any], product_num: int) -> List[str]:
    """Validate a single product and its variants."""
    errors = []
    
    # Required fields for parent product
    required_fields = {
        'id': str,
        'title': str,
        'description': str,
        'availability': str,
        'condition': str,
        'price': str,
        'link': str,
        'image_link': str,
        'brand': str,
        'variants': list
    }
    
    # Validate required fields
    for field, field_type in required_fields.items():
        if field not in product:
            errors.append(f"Product {product_num}: Missing required field '{field}'")
        elif not isinstance(product[field], field_type):
            errors.append(f"Product {product_num}: Field '{field}' should be type {field_type.__name__}")
    
    # Validate URLs
    for url_field in ['link', 'image_link']:
        if url_field in product and not validate_url(product[url_field]):
            errors.append(f"Product {product_num}: Invalid URL in {url_field}: {product[url_field]}")
    
    # Validate price format
    if 'price' in product and not validate_price(product['price']):
        errors.append(f"Product {product_num}: Invalid price format: {product['price']}")
    
    # Validate variants
    if 'variants' in product:
        for i, variant in enumerate(product['variants']):
            variant_errors = validate_variant(variant, product_num, i)
            errors.extend(variant_errors)
    
    return errors

def validate_variant(variant: Dict[str, Any], product_num: int, variant_num: int) -> List[str]:
    """Validate a single variant."""
    errors = []
    
    # Required fields for variants
    required_fields = {
        'id': str,
        'availability': str,
        'quantity': int,
        'price': str,
        'inventory': int
    }
    
    # Validate required fields
    for field, field_type in required_fields.items():
        if field not in variant:
            errors.append(f"Product {product_num}, Variant {variant_num}: Missing required field '{field}'")
        elif not isinstance(variant[field], field_type):
            errors.append(f"Product {product_num}, Variant {variant_num}: Field '{field}' should be type {field_type.__name__}")
    
    # Validate price format
    if 'price' in variant and not validate_price(variant['price']):
        errors.append(f"Product {product_num}, Variant {variant_num}: Invalid price format: {variant['price']}")
    
    # Validate optional URLs
    if 'image_link' in variant and not validate_url(variant['image_link']):
        errors.append(f"Product {product_num}, Variant {variant_num}: Invalid URL in image_link: {variant['image_link']}")
    
    return errors

def main():
    try:
        # Read the feed file
        with open('meta-feed.json', 'r') as f:
            feed = json.load(f)
        
        if not isinstance(feed, dict) or 'data' not in feed:
            print("Error: Feed must contain a 'data' array")
            sys.exit(1)
        
        all_errors = []
        
        # Validate each product
        for i, product in enumerate(feed['data']):
            errors = validate_product(product, i + 1)
            all_errors.extend(errors)
        
        # Print results
        if all_errors:
            print("\nValidation Errors:")
            for error in all_errors:
                print(f"- {error}")
            print(f"\nTotal errors found: {len(all_errors)}")
            sys.exit(1)
        else:
            print("\nValidation successful! No errors found.")
            print(f"Validated {len(feed['data'])} products with their variants.")
            
            # Print some statistics
            total_variants = sum(len(p['variants']) for p in feed['data'])
            print(f"Total variants: {total_variants}")
            print(f"Average variants per product: {total_variants / len(feed['data']):.1f}")
            
    except FileNotFoundError:
        print("Error: meta-feed.json not found")
        sys.exit(1)
    except json.JSONDecodeError:
        print("Error: Invalid JSON in meta-feed.json")
        sys.exit(1)
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        sys.exit(1)

if __name__ == "__main__":
    main()

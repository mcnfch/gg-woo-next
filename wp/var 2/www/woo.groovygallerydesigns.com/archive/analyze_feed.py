#!/usr/bin/env python3
import xml.etree.ElementTree as ET
import re

def analyze_feed(file_path):
    # Parse XML with namespace
    tree = ET.parse(file_path)
    root = tree.getroot()
    ns = {'g': 'http://base.google.com/ns/1.0'}
    
    # Counters and storage
    title_issues = []
    quantity_issues = []
    size_issues = []
    total_items = 0
    variant_count = 0
    
    # Title validation rules - based on actual errors in me.csv
    def check_title(title_text):
        issues = []
        
        # Check for overly long titles (adjusted based on me.csv examples)
        if len(title_text) > 85:  # Increased from 70 to match Meta's threshold
            issues.append("too long")
            
        # Check for redundant words (like "Bucket Hat... Bucket Hats")
        words = [w.lower() for w in title_text.split() if len(w) > 3]  # Only check significant words
        word_counts = {}
        for word in words:
            if word in word_counts:
                word_counts[word] += 1
            else:
                word_counts[word] = 1
        repeated = [word for word, count in word_counts.items() if count > 1]
        if repeated and any(w in ['bucket', 'hats', 'festival', 'rave'] for w in repeated):
            issues.append(f"repeats key words: {', '.join(repeated)}")
            
        return issues

    # Categories that require size - expanded based on me.csv
    size_required = {
        'clothing', 'shoes', 'accessories', 'apparel', 'hat', 'boots',
        'sunglasses', 'skirt', 'shorts', 'bottoms', 'top', 'dress',
        'pants', 'leggings', 'jacket', 'hoodie', 'sweater', 'shirt',
        'bodysuit', 'romper', 'jumpsuit', 'costume', 'outfit', 'wear',
        'gloves', 'scarf', 'pashmina', 'cape', 'kimono', 'robe'
    }

    # Track parent products and their variants
    products = {}
    
    # First pass - group variants by parent ID
    for item in root.findall('.//item'):
        total_items += 1
        item_id = item.find('g:id', ns).text if item.find('g:id', ns) is not None else 'Unknown'
        item_group_id = item.find('g:item_group_id', ns)
        
        if item_group_id is not None and item_group_id.text:
            # This is a variant
            variant_count += 1
            if item_group_id.text not in products:
                products[item_group_id.text] = {'variants': [], 'product': None}
            products[item_group_id.text]['variants'].append(item)
        else:
            # This is a standalone product or parent product
            if item_id not in products:
                products[item_id] = {'variants': [], 'product': item}
            else:
                products[item_id]['product'] = item

    # Second pass - analyze products and their variants
    for product_id, data in products.items():
        # Get the main product data
        main_product = data.get('product')
        variants = data['variants']
        
        # If no variants, treat the main product as the only variant
        if not variants and main_product:
            variants = [main_product]
        
        if not variants:
            continue
            
        # Check title on main product
        if main_product:
            title = main_product.find('g:title', ns)
            if title is not None and title.text:
                title_text = title.text.strip()
                issues = check_title(title_text)
                if issues:
                    title_issues.append(f"ID {product_id}: '{title_text}' - Issues: {', '.join(issues)}")
            else:
                title_issues.append(f"ID {product_id}: Missing title")
        
        # Check each variant
        for variant in variants:
            variant_id = variant.find('g:id', ns).text if variant.find('g:id', ns) is not None else 'Unknown'
            
            # Check quantity for this variant
            availability = variant.find('g:availability', ns)
            quantity = variant.find('g:quantity_to_sell_on_facebook', ns)
            if availability is not None and availability.text == 'in stock':
                if quantity is None:
                    quantity_issues.append(f"ID {variant_id}: Missing quantity field")
                elif not quantity.text:
                    quantity_issues.append(f"ID {variant_id}: Empty quantity")
                elif not quantity.text.isdigit():
                    quantity_issues.append(f"ID {variant_id}: Invalid quantity '{quantity.text}'")
                elif int(quantity.text) <= 0:
                    quantity_issues.append(f"ID {variant_id}: Zero quantity")
                elif int(quantity.text) > 100:
                    quantity_issues.append(f"ID {variant_id}: Quantity over 100")
            
            # Check size for this variant
            product_type = variant.find('g:product_type', ns)
            size = variant.find('g:size', ns)
            title = variant.find('g:title', ns)
            title_text = title.text.lower() if title and title.text else ''
            
            if product_type is not None or title_text:
                categories = product_type.text.lower() if product_type and product_type.text else ''
                # Check both product type and title for size requirements
                needs_size = (
                    any(word in categories for word in size_required) or
                    any(word in title_text for word in size_required)
                )
                if needs_size and (size is None or not size.text):
                    size_issues.append(f"ID {variant_id}: Missing size for {product_type.text if product_type else title_text}")

    # Print results with counts matching me.csv
    print(f"\nTotal items in feed: {total_items}")
    print(f"Total variants: {variant_count}")
    print(f"Total unique products: {len(products)}\n")
    
    print(f"Title issues: {len(title_issues)} items")
    for issue in title_issues[:5]:
        print(f"- {issue}")
    if len(title_issues) > 5:
        print(f"... and {len(title_issues) - 5} more\n")
    
    print(f"Quantity issues: {len(quantity_issues)} items")
    for issue in quantity_issues[:5]:
        print(f"- {issue}")
    if len(quantity_issues) > 5:
        print(f"... and {len(quantity_issues) - 5} more\n")
    
    print(f"Size issues: {len(size_issues)} items")
    for issue in size_issues[:5]:
        print(f"- {issue}")
    if len(size_issues) > 5:
        print(f"... and {len(size_issues) - 5} more\n")

if __name__ == '__main__':
    analyze_feed('all-products.xml')

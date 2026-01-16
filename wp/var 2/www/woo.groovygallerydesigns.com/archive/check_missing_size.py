import xml.etree.ElementTree as ET

# Load and parse the XML file
tree = ET.parse('all-products.xml')  # Update with the path to your XML file
root = tree.getroot()

# Define the namespace used in the XML
ns = {'g': 'http://base.google.com/ns/1.0'}

# Find all product items
items = root.findall('./channel/item')

# Collect products missing the <g:size> tag
missing_size = []

for item in items:
    # Get product type (category)
    product_type = item.find('g:product_type', ns)
    if product_type is None or "women's festival rave outfits" not in product_type.text.lower():
        continue
    
    size = item.find('g:size', ns)
    if size is None:
        product_id = item.find('g:id', ns).text if item.find('g:id', ns) is not None else 'No ID'
        title = item.find('g:title', ns).text if item.find('g:title', ns) is not None else 'No Title'
        missing_size.append({
            'id': product_id,
            'title': title
        })

# Print results
if missing_size:
    print(f"{len(missing_size)} products are missing the <g:size> attribute:\n")
    for product in missing_size:
        print(f"ID: {product['id']} - Title: {product['title']}")
else:
    print("All products have a <g:size> attribute.")

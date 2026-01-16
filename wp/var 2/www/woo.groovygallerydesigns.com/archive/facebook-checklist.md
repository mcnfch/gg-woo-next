🔴 Required Fields Status:
✅ id - Using variation_id
❌ content_id - Missing! We need to add this
✅ title - Present
✅ description - Present
✅ availability - Present and using correct values
✅ condition - Present and set to "new"
✅ price - Present with currency
✅ link - Present
✅ image_link - Present
✅ brand - Present
✅ item_group_id - Present
🟡 Recommended Fields Status:
✅ additional_image_link - Present for gallery images
❌ sale_price - Missing, but we have this data in SQL
✅ product_type - Present (using categories)
✅ google_product_category - Present but hardcoded to 1604
✅ color - Present when available
✅ size - Present when applicable
❌ gender - Missing
❌ age_group - Missing
❌ material - Missing
❌ pattern - Missing
❌ shipping - Missing


Absolutely — when pushing products from **WooCommerce to Meta (Facebook/Instagram) Commerce Catalog**, **Meta expects specific fields** in the product feed (especially if you're using a CSV, XML, or API-based sync). If `content_id` is missing, that's typically the unique identifier for the product or variant — and it's crucial.

---

## ✅ **Meta Product Feed Required Fields Checklist**

Here's a comprehensive checklist of **required** and **recommended** fields for **WooCommerce → Meta Commerce**:

### 🔴 **REQUIRED FIELDS (MUST-HAVE)**

| Field         | Description |
|---------------|-------------|
| **id** or **content_id** | Unique ID for the product or variation (often SKU or variation ID) |
| **title**     | Product name |
| **description** | Product description |
| **availability** | Must be one of: `in stock`, `out of stock`, `preorder` |
| **condition** | Usually `new`, `refurbished`, or `used` |
| **price**     | Price with currency, e.g., `29.99 USD` |
| **link**      | URL to the product page |
| **image_link** | URL to main product image |
| **brand**     | Your store’s brand name or manufacturer |
| **item_group_id** | Group ID for variable products (same for all variations of the same product) |

### 🟡 **RECOMMENDED FIELDS (HIGHLY SUGGESTED)**

| Field         | Description |
|---------------|-------------|
| **additional_image_link** | Comma-separated list of additional images |
| **sale_price** | If on sale, use this field in addition to `price` |
| **product_type** | Internal categorization (e.g., `Hoodies > Streetwear`) |
| **google_product_category** | Meta uses Google’s taxonomy, e.g., `Apparel & Accessories > Clothing > Outerwear` |
| **color**     | Especially important for apparel |
| **size**      | Same as above |
| **gender**    | `male`, `female`, `unisex` |
| **age_group** | `adult`, `teen`, `kids`, `toddler`, `infant` |
| **material**  | If applicable |
| **pattern**   | If applicable |
| **shipping**  | Flat-rate or region-based shipping info |

---

## 🧠 About `content_id` vs `id`
- **Meta uses `content_id`** as the product’s unique identifier for tracking (especially with the Meta Pixel and Conversion API).
- If your feed is missing `content_id`, Meta won't be able to match on-site events (like ViewContent or Purchase) to catalog items.

### 👉 Recommended Strategy:
Use:
- `product ID` for simple products
- `variation ID` for variable products
- Or `SKU` if every variation has a unique SKU

---

## 🛠️ Example: Variable Product Feed Entry

```csv
id,title,description,availability,condition,price,link,image_link,brand,item_group_id,content_id,size,color
10465-M,"Whoopi Bubba Hoodie - M","Soft hoodie with Bubba Kush print","in stock","new","49.99 USD","https://site.com/p/10465","https://site.com/images/10465.jpg","Groovy Gallery","10465","10465-M","M","Black"
10465-L,"Whoopi Bubba Hoodie - L","Soft hoodie with Bubba Kush print","in stock","new","49.99 USD","https://site.com/p/10465","https://site.com/images/10465.jpg","Groovy Gallery","10465","10465-L","L","Black"
```

- `id` = `content_id` = your unique variation identifier
- `item_group_id` = parent product ID, used to group all sizes/colors under one product

---

## ✅ To Fix the “Missing `content_id`” for 210 Items:

### Check:
- Are you using **variation ID or SKU** for `content_id`?
- Are **variable products and all variations included** in the feed?
- Does each row in the feed include a valid `id`?

---

If you're building the feed with PHP, I can help you make sure your `content_id` is being populated correctly from WooCommerce — just show me the relevant part of your feed code and I’ll audit it.
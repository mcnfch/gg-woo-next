import mysql from 'mysql2/promise';
import fs from 'fs/promises';

// Database configuration from wp-config.php
const dbConfig = {
  host: 'localhost',
  user: 'wpuser',
  password: 'way2mcnfch@WSX',
  database: 'woo_groovy'
};

async function getAllProductsData() {
  try {
    const connection = await mysql.createConnection(dbConfig);

    // Get all products with their meta
    const [products] = await connection.execute(`
      SELECT 
        p.*,
        GROUP_CONCAT(
          DISTINCT CONCAT(pm.meta_key, ':', pm.meta_value)
          ORDER BY pm.meta_key
        ) as meta_data,
        (
          SELECT GROUP_CONCAT(
            CONCAT('gallery_image:', attach.guid)
            ORDER BY FIELD(attach.ID, gallery_meta.meta_value)
          )
          FROM wp_postmeta gallery_meta
          JOIN wp_posts attach ON FIND_IN_SET(attach.ID, gallery_meta.meta_value)
          WHERE gallery_meta.post_id = p.ID 
          AND gallery_meta.meta_key = '_product_image_gallery'
          AND attach.post_type = 'attachment'
        ) as gallery_images,
        (
          SELECT guid
          FROM wp_posts thumb
          JOIN wp_postmeta thumb_meta ON thumb_meta.meta_value = thumb.ID
          WHERE thumb_meta.post_id = p.ID 
          AND thumb_meta.meta_key = '_thumbnail_id'
          AND thumb.post_type = 'attachment'
          LIMIT 1
        ) as thumbnail_url
      FROM wp_posts p
      LEFT JOIN wp_postmeta pm ON p.ID = pm.post_id
      WHERE p.post_type = 'product'
      GROUP BY p.ID
    `);

    // Get all variations with their meta and images
    const [variations] = await connection.execute(`
      SELECT 
        v.*,
        v.post_parent as product_id,
        GROUP_CONCAT(
          DISTINCT CONCAT(vm.meta_key, ':', vm.meta_value)
          ORDER BY vm.meta_key
        ) as meta_data,
        (
          SELECT guid
          FROM wp_posts var_thumb
          JOIN wp_postmeta var_thumb_meta ON var_thumb_meta.meta_value = var_thumb.ID
          WHERE var_thumb_meta.post_id = v.ID 
          AND var_thumb_meta.meta_key = '_thumbnail_id'
          AND var_thumb.post_type = 'attachment'
          LIMIT 1
        ) as variation_image,
        (
          SELECT GROUP_CONCAT(
            DISTINCT CONCAT(
              attr.meta_key, ':', attr.meta_value
            )
          )
          FROM wp_postmeta attr
          WHERE attr.post_id = v.ID
          AND attr.meta_key LIKE 'attribute_%'
        ) as variation_attributes
      FROM wp_posts v
      LEFT JOIN wp_postmeta vm ON v.ID = vm.post_id
      WHERE v.post_type = 'product_variation'
      GROUP BY v.ID
    `);

    // Get all attributes (both global and custom)
    const [attributes] = await connection.execute(`
      SELECT 
        t.*,
        tt.taxonomy,
        tr.object_id as product_id,
        tax.attribute_label,
        tax.attribute_type
      FROM wp_terms t
      JOIN wp_term_taxonomy tt ON t.term_id = tt.term_id
      JOIN wp_term_relationships tr ON tt.term_taxonomy_id = tr.term_taxonomy_id
      LEFT JOIN wp_woocommerce_attribute_taxonomies tax 
        ON CONCAT('pa_', tax.attribute_name) = tt.taxonomy
      WHERE tt.taxonomy LIKE 'pa_%'
        OR tr.object_id IN (
          SELECT ID FROM wp_posts WHERE post_type = 'product'
        )
    `);

    // Get custom product attributes
    const [customAttributes] = await connection.execute(`
      SELECT 
        p.ID as product_id,
        pm.meta_value as attributes_data
      FROM wp_posts p
      JOIN wp_postmeta pm ON p.ID = pm.post_id
      WHERE p.post_type = 'product'
      AND pm.meta_key = '_product_attributes'
    `);

    // Close the connection
    await connection.end();

    // Process meta data into objects
    const processMetaData = (metaString) => {
      if (!metaString) return {};
      return metaString.split(',').reduce((acc, pair) => {
        const [key, value] = pair.split(':');
        if (key && value) acc[key] = value;
        return acc;
      }, {});
    };

    // Process custom attributes
    const processCustomAttributes = (attributesData) => {
      try {
        return JSON.parse(attributesData);
      } catch (e) {
        return {};
      }
    };

    // Function to remove non-varying attributes
    const removeNonVaryingAttributes = (variations) => {
      if (!variations || variations.length <= 1) return variations;

      // Get all attribute keys across all variations
      const allAttributeKeys = new Set();
      variations.forEach(variation => {
        if (variation.attributes) {
          Object.keys(variation.attributes).forEach(key => allAttributeKeys.add(key));
        }
      });

      // For each attribute, check if it varies
      const nonVaryingKeys = new Set();
      allAttributeKeys.forEach(key => {
        const values = new Set();
        variations.forEach(variation => {
          if (variation.attributes && variation.attributes[key]) {
            values.add(variation.attributes[key]);
          }
        });
        // If there's only one unique value, mark this attribute for removal
        if (values.size === 1) {
          nonVaryingKeys.add(key);
        }
      });

      // Remove non-varying attributes from each variation
      return variations.map(variation => ({
        ...variation,
        attributes: Object.fromEntries(
          Object.entries(variation.attributes || {})
            .filter(([key]) => !nonVaryingKeys.has(key))
        )
      }));
    };

    // Organize data by product
    const productData = products.reduce((acc, product) => {
      const productId = product.ID;
      const productMeta = processMetaData(product.meta_data);
      
      // Get variations for this product
      let productVariations = variations
        .filter(v => v.product_id === productId)
        .map(v => ({
          ...v,
          meta: processMetaData(v.meta_data),
          attributes: v.variation_attributes ? 
            processMetaData(v.variation_attributes) : {},
          image_url: v.variation_image || null
        }));

      // Remove non-varying attributes
      productVariations = removeNonVaryingAttributes(productVariations);

      // Get attributes for this product
      const productAttributes = attributes
        .filter(a => a.product_id === productId)
        .reduce((acc, attr) => {
          const taxonomyName = attr.taxonomy;
          if (!acc[taxonomyName]) {
            acc[taxonomyName] = {
              label: attr.attribute_label || taxonomyName,
              type: attr.attribute_type || 'select',
              values: []
            };
          }
          acc[taxonomyName].values.push({
            term_id: attr.term_id,
            name: attr.name,
            slug: attr.slug
          });
          return acc;
        }, {});

      // Get custom attributes
      const customProductAttributes = customAttributes
        .find(ca => ca.product_id === productId);
      
      if (!acc[productId]) {
        acc[productId] = {
          product: {
            ...product,
            meta: productMeta,
            thumbnail_url: product.thumbnail_url,
            gallery_images: product.gallery_images ? 
              product.gallery_images.split(',') : [],
          },
          variations: productVariations,
          attributes: {
            ...productAttributes,
            custom: customProductAttributes ? 
              processCustomAttributes(customProductAttributes.attributes_data) : {}
          }
        };
      }
      return acc;
    }, {});

    // Write to data.json
    await fs.writeFile('data.json', JSON.stringify(productData, null, 2));
    console.log('Data has been written to data.json');

    return productData;
  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
}

// Execute the function
getAllProductsData().catch(console.error);
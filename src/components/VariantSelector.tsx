'use client';
import React, { useState } from 'react';
import Image from 'next/image';

interface VariationImage {
  id: number;
  src: string;
  alt?: string;
}

interface Variation {
  id: number;
  sku?: string;
  image?: VariationImage;
  attributes: Array<{
    name: string;
    option: string;
  }>;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  stock_status: string;
}

interface Attribute {
  id: number;
  name: string;
  options: string[];
  variation?: boolean;
}

interface VariantSelectorProps {
  attributes: Attribute[];
  variations: Variation[];
  onVariantChange?: (variation: Variation | null) => void;
  onAttributeChange?: (attributeName: string, value: string) => void;
  primaryImage?: VariationImage;
  productSku?: string;
}

export default function VariantSelector({
  attributes,
  variations,
  onVariantChange,
  onAttributeChange,
  primaryImage,
  productSku,
}: VariantSelectorProps) {
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({});

  // Prefer an in-stock variation; otherwise fallback to the first
  const getDefaultVariation = () =>
    variations.find(v => v.stock_status === 'instock') || variations[0];

  // Get variations that have images
  const variationsWithImages = variations.filter(variation => variation.image?.src);
  const allVariantImagesIdentical = variationsWithImages.length > 0 && (
    new Set(variationsWithImages.map(v => v.image?.src).filter(Boolean)).size === 1
  );
  const fallbackImage = allVariantImagesIdentical && primaryImage ? primaryImage : null;
  const isStyleAttribute = (attr: { name: string }) =>
    /style|color|pattern|design|print|lenses|frame/i.test(attr.name);

  const isSizeAttribute = (attr: { name: string; option: string }) =>
    /size|waist|hip|chest|length|width|height|dimension|shoe|pant|short/i.test(attr.name) ||
    /\b(xs|s|m|l|xl|xxl|3xl|4xl|5xl|6xl)\b/i.test(attr.option);
  const isShippingAttribute = (attr: { name: string }) =>
    /ship(s)?\s*from/i.test(attr.name);
  const styleAttribute = attributes.find(attr => attr.variation && isStyleAttribute({ name: attr.name }));
  const styleAttributeName = styleAttribute?.name;

  const styleSwatchVariations = styleAttributeName
    ? variationsWithImages.reduce<Array<{ variation: Variation; option: string }>>((acc, variation) => {
        const attr = variation.attributes.find(a => a.name === styleAttributeName);
        if (!attr) return acc;
        const exists = acc.some(item => item.option === attr.option);
        if (!exists) acc.push({ variation, option: attr.option });
        return acc;
      }, [])
    : [];
  const swatchItems = styleAttributeName
    ? (styleSwatchVariations.length
        ? styleSwatchVariations
        : variationsWithImages.map(variation => {
            const attr = variation.attributes.find(a => a.name === styleAttributeName);
            return { variation, option: attr?.option || '' };
          }))
    : [];

  const getImageForStyleOption = (option: string) => {
    const variationWithStyle = variationsWithImages.find(v =>
      v.attributes.some(attr => attr.name === styleAttribute?.name && attr.option === option)
    );
    const img = variationWithStyle?.image;
    const displayImage = allVariantImagesIdentical ? (fallbackImage || img) : img;
    return displayImage || fallbackImage || img || undefined;
  };

  const withDisplayImage = (variation: Variation | null | undefined) => {
    if (!variation) return null;
    const displayImage = allVariantImagesIdentical ? (fallbackImage || variation.image) : variation.image;
    return displayImage ? { ...variation, image: displayImage } : variation;
  };

  // Handle attribute selection
  const handleAttributeSelect = (attributeName: string, value: string) => {
    const newAttributes = {
      ...selectedAttributes,
      [attributeName]: value,
    };
    setSelectedAttributes(newAttributes);

    // Find matching variation
    const matchingVariation = findBestVariation(newAttributes);

    onVariantChange?.(withDisplayImage(matchingVariation));
    onAttributeChange?.(attributeName, value);
  };

  // Find a variation that matches all selected attributes (partial allowed)
  const findBestVariation = (attrs: Record<string, string> = selectedAttributes) =>
    variations.find(variation =>
      Object.entries(attrs).every(([name, value]) =>
        variation.attributes.some(attr => attr.name === name && attr.option === value)
      )
    );

  const filterMeaningfulAttributes = (
    attrs: Array<{ name: string; option: string }>
  ) => attrs.filter(attr =>
    attr.option &&
    !/not include box/i.test(attr.option) &&
    !isShippingAttribute(attr)
  );

  const sortAttributesForDisplay = (
    attrs: Array<{ name: string; option: string }>
  ) => [...attrs].sort((a, b) => {
    const isStyleA = isStyleAttribute(a);
    const isStyleB = isStyleAttribute(b);
    if (isStyleA && !isStyleB) return -1;
    if (!isStyleA && isStyleB) return 1;
    return 0;
  });

  const formatAttributesForDisplay = (
    attrs: Array<{ name: string; option: string }>
  ) => sortAttributesForDisplay(filterMeaningfulAttributes(attrs))
    .map(attr => `${attr.name}: ${attr.option}`)
    .join(', ');

  // Get the label for a variation: prioritize a style/pattern-like attribute,
  // otherwise fall back to the first non-size attribute, then any attribute.
  const getVariationLabel = (variation: Variation) => {
    const meaningful = filterMeaningfulAttributes(variation.attributes);
    const primary =
      meaningful.find(isStyleAttribute) ||
      meaningful.find(attr => !isSizeAttribute(attr)) ||
      meaningful[0];
    return (primary?.option || '').trim();
  };

  const getPrimarySelectedValue = () => {
    const meaningfulEntries = Object.entries(selectedAttributes)
      .filter(([name, value]) =>
        value &&
        !/not include box/i.test(value) &&
        !isShippingAttribute({ name })
      )
      .map(([name, option]) => ({ name, option }));

    const primary =
      meaningfulEntries.find(isStyleAttribute) ||
      meaningfulEntries.find(entry => !isSizeAttribute(entry)) ||
      meaningfulEntries[0];

    return primary?.option || '';
  };

  const getSelectedLabel = () => {
    const matchingVariation = findBestVariation();
    const baseAttributes = matchingVariation
      ? matchingVariation.attributes
      : Object.entries(selectedAttributes).map(([name, option]) => ({ name, option }));

    const formatted = formatAttributesForDisplay(baseAttributes);
    if (formatted) return formatted;

    // Fallback to single primary value if formatting produced nothing
    return getPrimarySelectedValue();
  };

  const selectedLabel = getSelectedLabel();

  // Initialize with the first available variation so labels and selections are meaningful
  React.useEffect(() => {
    if (!variations.length || Object.keys(selectedAttributes).length > 0) return;
    const defaultVariation = getDefaultVariation();
    if (!defaultVariation) return;

    const initialAttrs: Record<string, string> = {};
    defaultVariation.attributes.forEach(attr => {
      initialAttrs[attr.name] = attr.option;
    });

    setSelectedAttributes(initialAttrs);
    onVariantChange?.(withDisplayImage(defaultVariation));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variations]);

  if (!attributes || attributes.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      {/* Image-based variant selector for style/color attributes */}
      {styleAttributeName && swatchItems.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
            Style:
          </label>
          <div className="flex flex-wrap gap-3">
            {swatchItems.map(({ variation, option }) => {
              const displayImage = allVariantImagesIdentical ? fallbackImage : variation.image;
              const styleAttrForVariation = variation.attributes.find(isStyleAttribute);
              const styleAttrName = styleAttrForVariation?.name || styleAttributeName;
              const styleOption = option || styleAttrForVariation?.option;
              const isSelected =
                !!styleAttrName &&
                selectedAttributes[styleAttrName] === styleOption;
              const isAvailable = variation.stock_status === 'instock';
              
              return (
                <button
                  key={variation.id}
                  onClick={() => {
                    if (!styleAttrName) return;
                    // Only update the style/color attribute; preserve other selections
                    const newAttributes: Record<string, string> = {
                      ...selectedAttributes,
                      [styleAttrName]: styleOption || selectedAttributes[styleAttrName] || ''
                    };

                    setSelectedAttributes(newAttributes);

                    const best = findBestVariation(newAttributes) || variation;
                    onVariantChange?.(withDisplayImage(best));
                  }}
                  disabled={!isAvailable}
                  className={`flex flex-col items-center p-2 rounded-lg transition-all duration-200 ${
                    isSelected
                      ? 'ring-2 ring-purple-500 bg-purple-50 dark:bg-purple-900/20'
                      : 'hover:bg-gray-50 dark:hover:bg-gray-800'
                  } ${
                    !isAvailable
                      ? 'opacity-50 cursor-not-allowed'
                      : 'cursor-pointer'
                  }`}
                >
                  <div
                    className={`relative w-12 h-12 rounded-md overflow-hidden border-2 transition-colors ${
                      isSelected
                        ? 'border-purple-500'
                        : 'border-gray-200 dark:border-gray-600'
                    }`}
                  >
                    {displayImage?.src && (
                      <Image
                        src={displayImage.src}
                        alt={displayImage.alt || getVariationLabel(variation)}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    )}
                    
                    {/* Out of stock overlay */}
                    {!isAvailable && (
                      <div className="absolute inset-0 bg-white/70 dark:bg-gray-900/70 flex items-center justify-center">
                        <span className="text-xs font-medium text-gray-500">
                          Out
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Variation label */}
                  <span className={`text-xs text-center mt-1 max-w-16 leading-tight ${
                    isSelected
                      ? 'text-purple-600 dark:text-purple-400 font-medium'
                      : 'text-gray-600 dark:text-gray-400'
                  }`}>
                    {getVariationLabel(variation)}
                  </span>
                  
                  {/* Price difference indicator */}
                  {variation.sale_price && variation.regular_price && (
                    <span className="text-xs text-red-600 font-medium">
                      ${variation.sale_price}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Traditional dropdown/button selectors for attributes without images */}
      {attributes.map((attribute) => {
        if (isShippingAttribute({ name: attribute.name })) return null;
        const attrIsStyle = isStyleAttribute({ name: attribute.name });
        const attrIsSize = isSizeAttribute({ name: attribute.name, option: '' });
        const hasImageVariants = variationsWithImages.length > 0 && attrIsStyle;

        // If styles are already represented by image swatches, skip rendering a duplicate block
        if (hasImageVariants) return null;

        return (
          <div key={attribute.name}>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-3">
              {attribute.name}:
            </label>
            {attrIsSize ? (
              <select
                className="w-full px-3 py-2 border-2 rounded-lg text-sm font-medium bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:border-purple-500 focus:ring-2 focus:ring-purple-500 focus:ring-opacity-20"
                value={selectedAttributes[attribute.name] || ''}
                onChange={(e) => handleAttributeSelect(attribute.name, e.target.value)}
              >
                <option value="" disabled>Select {attribute.name}</option>
                {attribute.options.map((option, index) => (
                  <option key={index} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex flex-wrap gap-2">
                {attribute.options.map((option, index) => {
                  const isSelected = selectedAttributes[attribute.name] === option;
                  const optionImage = attrIsStyle ? getImageForStyleOption(option) : undefined;
                  
                  return (
                    <button
                      key={index}
                      onClick={() => handleAttributeSelect(attribute.name, option)}
                      className={`px-3 py-2 border-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                        isSelected
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400'
                          : 'border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white hover:border-purple-500'
                      } focus:border-purple-500 focus:ring-2 focus:ring-purple-500 focus:ring-opacity-20`}
                    >
                      {optionImage && (
                        <span className="w-6 h-6 rounded overflow-hidden border border-gray-200 dark:border-gray-700 flex-shrink-0">
                          <Image
                            src={optionImage.src}
                            alt={optionImage.alt || option}
                            width={24}
                            height={24}
                            className="object-cover w-full h-full"
                          />
                        </span>
                      )}
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* Selected variation info */}
      {selectedLabel && (
        <div className="text-sm text-gray-600 dark:text-gray-400">
          <div>Selected: {selectedLabel}</div>
          {(findBestVariation()?.sku || productSku) && (
            <div className="mt-1">SKU: {findBestVariation()?.sku || productSku}</div>
          )}
        </div>
      )}
    </div>
  );
}
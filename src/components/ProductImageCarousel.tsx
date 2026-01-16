'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { EmblaOptionsType } from 'embla-carousel';
import useEmblaCarousel from 'embla-carousel-react';
import Image from 'next/image';

type ProductImage = {
  src: string;
  alt?: string;
  id?: number;
};

type PropType = {
  images: ProductImage[];
  productName: string;
  showSalesBadge?: boolean;
  activeIndex?: number;
  onImageChange?: (index: number) => void;
};

export default function ProductImageCarousel({
  images,
  productName,
  showSalesBadge = false,
  activeIndex = 0,
  onImageChange,
}: PropType) {
  const options: EmblaOptionsType = { dragFree: false, loop: false };
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [emblaMainRef, emblaMainApi] = useEmblaCarousel(options);
  const [emblaThumbsRef, emblaThumbsApi] = useEmblaCarousel({
    containScroll: 'keepSnaps',
    dragFree: true,
  });

  const onThumbClick = useCallback(
    (index: number) => {
      if (!emblaMainApi || !emblaThumbsApi) return;
      emblaMainApi.scrollTo(index);
    },
    [emblaMainApi, emblaThumbsApi]
  );

  const onSelect = useCallback(() => {
    if (!emblaMainApi || !emblaThumbsApi) return;
    const newIndex = emblaMainApi.selectedScrollSnap();
    setSelectedIndex(newIndex);
    emblaThumbsApi.scrollTo(newIndex);
    onImageChange?.(newIndex);
  }, [emblaMainApi, emblaThumbsApi, setSelectedIndex, onImageChange]);

  useEffect(() => {
    if (!emblaMainApi) return;
    onSelect();
    emblaMainApi.on('select', onSelect);
    emblaMainApi.on('reInit', onSelect);
  }, [emblaMainApi, onSelect]);

  // Update carousel when activeIndex prop changes
  useEffect(() => {
    if (!emblaMainApi || activeIndex === selectedIndex) return;
    emblaMainApi.scrollTo(activeIndex);
    setSelectedIndex(activeIndex);
  }, [activeIndex, emblaMainApi, selectedIndex]);

  if (!images || images.length === 0) {
    return (
      <div className="space-y-4">
        <div className="aspect-square relative overflow-hidden bg-gray-100 dark:bg-gray-800 rounded-lg">
          <div className="flex items-center justify-center h-full text-gray-400">
            No Images Available
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Main Image Carousel */}
      <div className="relative">
        <div className="overflow-hidden rounded-lg" ref={emblaMainRef}>
          <div className="flex">
            {images.map((image, index) => (
              <div key={index} className="flex-[0_0_100%] min-w-0">
                <div className="aspect-square relative overflow-hidden bg-gray-100 dark:bg-gray-800">
                  <Image
                    src={image.src}
                    alt={image.alt || productName}
                    fill
                    className="object-cover"
                    priority={index === 0}
                    fetchPriority={index === 0 ? 'high' : 'low'}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 600px"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hot Deal Badge */}
        {showSalesBadge && (
          <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium z-10">
            Hot Deal 🔥
          </div>
        )}

        {/* Navigation Arrows - Desktop only */}
        {images.length > 1 && (
          <>
            <button
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 rounded-full w-10 h-10 flex items-center justify-center shadow-lg transition-all duration-200 z-10 hidden md:flex"
              onClick={() => emblaMainApi?.scrollPrev()}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 rounded-full w-10 h-10 flex items-center justify-center shadow-lg transition-all duration-200 z-10 hidden md:flex"
              onClick={() => emblaMainApi?.scrollNext()}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        {/* Mobile Image Indicators */}
        {images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 md:hidden">
            {images.map((_, index) => (
              <button
                key={index}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === selectedIndex
                    ? 'bg-white'
                    : 'bg-white/60'
                }`}
                onClick={() => onThumbClick(index)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnail Gallery - Desktop only */}
      {images.length > 1 && (
        <div className="hidden md:block">
          <div className="overflow-hidden" ref={emblaThumbsRef}>
            <div className="flex gap-2">
              {images.map((image, index) => (
                <button
                  key={index}
                  className={`flex-[0_0_auto] w-20 h-20 relative overflow-hidden rounded-lg transition-all duration-200 ${
                    index === selectedIndex
                      ? 'ring-2 ring-purple-500 opacity-100'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                  onClick={() => onThumbClick(index)}
                >
                  <Image
                    src={image.src}
                    alt={image.alt || productName}
                    fill
                    className="object-cover"
                    loading="lazy"
                    sizes="80px"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
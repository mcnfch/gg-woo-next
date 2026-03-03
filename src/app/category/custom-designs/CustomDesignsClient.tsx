'use client';

import { useState, useCallback, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import Script from 'next/script';
import { useProductSearch, type SearchProduct } from '@/hooks/useProductSearch';
import { getConfigValue } from '@/lib/client-config';

type DesignType = 'remix' | 'upload' | 'full-custom' | null;
type Step = 'select' | 'creative' | 'product' | 'contact' | 'success';

interface FormData {
  type: DesignType;
  creative: {
    designUrl?: string;
    uploadedImage?: string;
    vision?: string;
  };
  productType: string;
  contact: {
    name: string;
    email: string;
    phone: string;
  };
}

export default function CustomDesignsClient() {
  const [step, setStep] = useState<Step>('select');
  const [formData, setFormData] = useState<FormData>({
    type: null,
    creative: {},
    productType: '',
    contact: { name: '', email: '', phone: '' },
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCatalog, setShowCatalog] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<{ name: string; preview: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string | null>(null);

  // Search state
  const [remixSearchQuery, setRemixSearchQuery] = useState('');
  const [remixSearchResults, setRemixSearchResults] = useState<SearchProduct[]>([]);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [productSearchResults, setProductSearchResults] = useState<SearchProduct[]>([]);
  const { loadProducts, search, isLoading, isReady } = useProductSearch();

  // Load Turnstile site key from server
  useEffect(() => {
    getConfigValue('turnstileSiteKey')
      .then((key) => {
        if (key) {
          setTurnstileSiteKey(key);
        }
      })
      .catch((err) => {
        console.error('[CustomDesigns] Failed to load Turnstile site key:', err);
      });
  }, []);

  // Load products on mount
  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Search for remix products
  useEffect(() => {
    if (remixSearchQuery.trim().length < 2 || !isReady) {
      setRemixSearchResults([]);
      return;
    }
    const results = search(remixSearchQuery, { inStock: true });
    setRemixSearchResults(results);
  }, [remixSearchQuery, search, isReady]);

  // Search for product selection
  useEffect(() => {
    if (productSearchQuery.trim().length < 2 || !isReady) {
      setProductSearchResults([]);
      return;
    }
    const results = search(productSearchQuery, { inStock: true });
    setProductSearchResults(results);
  }, [productSearchQuery, search, isReady]);

  // Render Turnstile widget when contact step loads and site key is available
  useEffect(() => {
    if (step !== 'contact' || !turnstileSiteKey) {
      setTurnstileToken(null);
      return;
    }

    const timer = setTimeout(() => {
      if (typeof window !== 'undefined' && (window as any).turnstile) {
        (window as any).turnstile.render('#turnstile-widget-custom-designs', {
          sitekey: turnstileSiteKey,
          callback: (token: string) => setTurnstileToken(token),
        });
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [step, turnstileSiteKey]);

  const handleTypeSelect = (type: DesignType) => {
    setFormData(prev => ({ ...prev, type }));
    setStep('creative');
  };

  const handleCreativeSubmit = () => {
    setStep('product');
  };

  const handleProductSelect = (productType: string) => {
    setFormData(prev => ({ ...prev, productType }));
    setStep('contact');
  };

  const handleBack = () => {
    if (step === 'creative') setStep('select');
    else if (step === 'product') setStep('creative');
    else if (step === 'contact') setStep('product');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    if (!turnstileToken) {
      setError('Please complete the security check');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/custom-designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, turnstileToken }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit');
      }

      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateCreative = useCallback((field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      creative: { ...prev.creative, [field]: value },
    }));
  }, []);

  const updateContact = useCallback((field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      contact: { ...prev.contact, [field]: value },
    }));
  }, []);

  const handleFileUpload = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, GIF, etc.)');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be less than 10MB');
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setUploadedFile({ name: file.name, preview: base64 });
      updateCreative('uploadedImage', base64);
    };
    reader.readAsDataURL(file);
  }, [updateCreative]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const removeUploadedFile = useCallback(() => {
    setUploadedFile(null);
    updateCreative('uploadedImage', '');
  }, [updateCreative]);

  // Progress indicator
  const getProgress = () => {
    switch (step) {
      case 'select': return 0;
      case 'creative': return 33;
      case 'product': return 66;
      case 'contact': return 90;
      case 'success': return 100;
      default: return 0;
    }
  };

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="lazyOnload"
      />
      <div className="min-h-screen bg-[var(--background)]">
        {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-cyan-900 via-purple-900 to-pink-900 py-12 md:py-16 overflow-hidden">
        <div className="absolute inset-0 bg-black/30"></div>
        <div className="relative container mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">
            Create Your Custom Design
          </h1>
          <p className="text-lg md:text-xl text-gray-200 max-w-2xl mx-auto">
            Your vision, your style. Let&apos;s make something unique together.
          </p>
        </div>
      </section>

      {/* Progress Bar */}
      {step !== 'success' && (
        <div className="bg-gray-100 dark:bg-gray-800">
          <div className="container mx-auto px-4 py-4">
            <div className="h-2 bg-gray-300 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500 ease-out"
                style={{ width: `${getProgress()}%` }}
              />
            </div>
            <div className="flex justify-between mt-2 text-sm text-gray-500 dark:text-gray-400">
              <span className={step === 'select' ? 'text-purple-500 font-medium' : ''}>Choose Path</span>
              <span className={step === 'creative' ? 'text-purple-500 font-medium' : ''}>Your Vision</span>
              <span className={step === 'product' ? 'text-purple-500 font-medium' : ''}>Product</span>
              <span className={step === 'contact' ? 'text-purple-500 font-medium' : ''}>Contact</span>
            </div>
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* Step 1: Choose Your Adventure */}
        {step === 'select' && (
          <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 text-gray-900 dark:text-white">
              Choose Your Adventure
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {/* Remix a Look */}
              <button
                onClick={() => handleTypeSelect('remix')}
                className="group bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border-2 border-transparent hover:border-purple-500 text-left"
              >
                <div className="text-5xl mb-4">🎨</div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white group-hover:text-purple-500">
                  Remix a Look
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Love one of our designs? Let&apos;s tweak it to make it yours—different colors, patterns, or styles.
                </p>
              </button>

              {/* Upload Your Art */}
              <button
                onClick={() => handleTypeSelect('upload')}
                className="group bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border-2 border-transparent hover:border-pink-500 text-left"
              >
                <div className="text-5xl mb-4">📤</div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white group-hover:text-pink-500">
                  I Have My Own Art
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Got your own design, logo, or artwork? Upload it and we&apos;ll bring it to life on your chosen product.
                </p>
              </button>

              {/* Full Custom */}
              <button
                onClick={() => handleTypeSelect('full-custom')}
                className="group bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border-2 border-transparent hover:border-cyan-500 text-left"
              >
                <div className="text-5xl mb-4">✨</div>
                <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white group-hover:text-cyan-500">
                  Design it For Me
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  Describe your dream design and let our artists create something completely unique just for you.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* Step 2: The Creative */}
        {step === 'creative' && (
          <div className="max-w-2xl mx-auto">
            <button
              onClick={handleBack}
              className="flex items-center text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 mb-6 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 md:p-8 shadow-lg">
              {/* Remix Path */}
              {formData.type === 'remix' && (
                <>
                  <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                    Which design caught your eye?
                  </h2>
                  <p className="text-gray-600 dark:text-gray-300 mb-6">
                    Share a link to the design you&apos;d like to remix, and tell us how you want to change it.
                  </p>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Search for a Design
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={remixSearchQuery}
                          onChange={(e) => setRemixSearchQuery(e.target.value)}
                          placeholder="Search our products..."
                          disabled={isLoading}
                          className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                        {isLoading && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            <svg className="animate-spin h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          </div>
                        )}
                        {/* Search Results Dropdown */}
                        {remixSearchResults.length > 0 && remixSearchQuery.trim().length >= 2 && (
                          <div className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-80 overflow-y-auto">
                            {remixSearchResults.map((product) => (
                              <button
                                key={product.id}
                                type="button"
                                onClick={() => {
                                  updateCreative('designUrl', `${window.location.origin}/pdp/${product.slug}`);
                                  setRemixSearchQuery('');
                                  setRemixSearchResults([]);
                                }}
                                className="w-full text-left px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                              >
                                {product.imageUrl && (
                                  <div className="flex-shrink-0 w-12 h-12 relative rounded overflow-hidden bg-gray-100">
                                    <Image
                                      src={product.imageUrl}
                                      alt={product.name}
                                      fill
                                      className="object-cover"
                                      sizes="48px"
                                    />
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                                    {product.name}
                                  </div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400">
                                    ${product.price}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {formData.creative.designUrl && (
                        <p className="mt-2 text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Design selected: {formData.creative.designUrl.split('/').pop()}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        How would you like to change it?
                      </label>
                      <textarea
                        value={formData.creative.vision || ''}
                        onChange={(e) => updateCreative('vision', e.target.value)}
                        placeholder="e.g., I love the pattern but want it in pink and blue instead of red..."
                        rows={4}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Upload Path */}
              {formData.type === 'upload' && (
                <>
                  <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                    Share your artwork
                  </h2>
                  <p className="text-gray-600 dark:text-gray-300 mb-6">
                    Upload your design from your computer or share a link.
                  </p>
                  <div className="space-y-4">
                    {/* File Upload Area */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Upload from Computer
                      </label>
                      {!uploadedFile ? (
                        <div
                          onDrop={handleDrop}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                            isDragging
                              ? 'border-pink-500 bg-pink-50 dark:bg-pink-900/20'
                              : 'border-gray-300 dark:border-gray-600 hover:border-pink-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                          }`}
                        >
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileUpload(file);
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          <div className="text-4xl mb-3">📤</div>
                          <p className="text-gray-700 dark:text-gray-300 font-medium mb-1">
                            Drop your image here or click to browse
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            PNG, JPG, GIF up to 10MB
                          </p>
                        </div>
                      ) : (
                        <div className="relative border border-gray-300 dark:border-gray-600 rounded-xl p-4 bg-gray-50 dark:bg-gray-700/50">
                          <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-600 flex-shrink-0">
                              <img
                                src={uploadedFile.preview}
                                alt="Preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 dark:text-white truncate">
                                {uploadedFile.name}
                              </p>
                              <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                Uploaded successfully
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={removeUploadedFile}
                              className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        By uploading, you confirm you have the rights to use this artwork.
                      </p>
                    </div>

                    {/* Or use URL */}
                    {!uploadedFile && (
                      <div>
                        <div className="flex items-center gap-3 my-4">
                          <div className="flex-1 h-px bg-gray-300 dark:bg-gray-600"></div>
                          <span className="text-sm text-gray-500 dark:text-gray-400">or paste a link</span>
                          <div className="flex-1 h-px bg-gray-300 dark:bg-gray-600"></div>
                        </div>
                        <input
                          type="url"
                          value={formData.creative.uploadedImage || ''}
                          onChange={(e) => updateCreative('uploadedImage', e.target.value)}
                          placeholder="https://drive.google.com/... or Dropbox link"
                          className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Any special instructions?
                      </label>
                      <textarea
                        value={formData.creative.vision || ''}
                        onChange={(e) => updateCreative('vision', e.target.value)}
                        placeholder="e.g., Place the logo on the front center, make it about 8 inches wide..."
                        rows={3}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-pink-500 focus:border-transparent resize-none"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Full Custom Path */}
              {formData.type === 'full-custom' && (
                <>
                  <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                    Tell us your vision
                  </h2>
                  <p className="text-gray-600 dark:text-gray-300 mb-6">
                    Describe your dream design. The more detail, the better!
                  </p>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Your Design Vision
                      </label>
                      <textarea
                        value={formData.creative.vision || ''}
                        onChange={(e) => updateCreative('vision', e.target.value)}
                        placeholder="e.g., I want a psychedelic mushroom design with neon colors and a galaxy background. Think vibrant pinks, purples, and blues with some sparkles..."
                        rows={6}
                        className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent resize-none"
                      />
                    </div>

                    {/* Reference Image Upload */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Reference Images <span className="text-gray-400">(optional)</span>
                      </label>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                        Upload inspiration images to help us understand your vision better
                      </p>
                      {!uploadedFile ? (
                        <div
                          onDrop={handleDrop}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
                            isDragging
                              ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20'
                              : 'border-gray-300 dark:border-gray-600 hover:border-cyan-400 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                          }`}
                        >
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileUpload(file);
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                          <div className="text-3xl mb-2">📤</div>
                          <p className="text-gray-700 dark:text-gray-300 font-medium mb-1 text-sm">
                            Drop reference image here or click to browse
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            PNG, JPG, GIF up to 10MB
                          </p>
                        </div>
                      ) : (
                        <div className="relative border border-gray-300 dark:border-gray-600 rounded-xl p-4 bg-gray-50 dark:bg-gray-700/50">
                          <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-600 flex-shrink-0">
                              <img
                                src={uploadedFile.preview}
                                alt="Preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 dark:text-white truncate">
                                {uploadedFile.name}
                              </p>
                              <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                </svg>
                                Uploaded successfully
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={removeUploadedFile}
                              className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              <button
                onClick={handleCreativeSubmit}
                disabled={!formData.creative.vision && !formData.creative.designUrl && !formData.creative.uploadedImage}
                className="w-full mt-6 px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue to Product Selection
              </button>
            </div>
          </div>
        )}

        {/* Step 3: The Canvas (Product Selection) */}
        {step === 'product' && (
          <div className="max-w-2xl mx-auto">
            <button
              onClick={handleBack}
              className="flex items-center text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 mb-6 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 md:p-8 shadow-lg">
              <h2 className="text-2xl md:text-3xl font-bold text-center mb-2 text-gray-900 dark:text-white">
                Choose Your Product
              </h2>
              <p className="text-center text-gray-600 dark:text-gray-300 mb-6">
                Search for the product you&apos;d like your design on
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Search for a Product
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={productSearchQuery}
                      onChange={(e) => setProductSearchQuery(e.target.value)}
                      placeholder="Search our products..."
                      disabled={isLoading}
                      className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                    {isLoading && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <svg className="animate-spin h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      </div>
                    )}
                    {/* Search Results Dropdown */}
                    {productSearchResults.length > 0 && productSearchQuery.trim().length >= 2 && (
                      <div className="absolute z-10 w-full mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-80 overflow-y-auto">
                        {productSearchResults.map((product) => (
                          <button
                            key={product.id}
                            type="button"
                            onClick={() => {
                              handleProductSelect(product.slug);
                              setProductSearchQuery('');
                              setProductSearchResults([]);
                            }}
                            className="w-full text-left px-4 py-3 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-3 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                          >
                            {product.imageUrl && (
                              <div className="flex-shrink-0 w-12 h-12 relative rounded overflow-hidden bg-gray-100">
                                <Image
                                  src={product.imageUrl}
                                  alt={product.name}
                                  fill
                                  className="object-cover"
                                  sizes="48px"
                                />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                                {product.name}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                ${product.price}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {formData.productType && (
                    <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <p className="text-sm text-green-700 dark:text-green-300 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span className="font-medium">Product selected:</span> {formData.productType}
                      </p>
                      <button
                        onClick={() => setStep('contact')}
                        className="w-full mt-3 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all"
                      >
                        Continue to Contact Info
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Contact Info */}
        {step === 'contact' && (
          <div className="max-w-xl mx-auto">
            <button
              onClick={handleBack}
              className="flex items-center text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 mb-6 transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>

            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 md:p-8 shadow-lg">
              <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">
                Almost there!
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6">
                Where should we send your design quote?
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.contact.name}
                    onChange={(e) => updateContact('name', e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.contact.email}
                    onChange={(e) => updateContact('email', e.target.value)}
                    placeholder="your@email.com"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Phone Number <span className="text-gray-400">(optional)</span>
                  </label>
                  <input
                    type="tel"
                    value={formData.contact.phone}
                    onChange={(e) => updateContact('phone', e.target.value)}
                    placeholder="(555) 123-4567"
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                {error && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
                    {error}
                  </div>
                )}

                <div id="turnstile-widget-custom-designs" className="flex justify-center my-4"></div>

                <button
                  type="submit"
                  disabled={isSubmitting || !formData.contact.name || !formData.contact.email || !turnstileToken}
                  className="w-full mt-4 px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    'Submit My Design Request'
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Success State */}
        {step === 'success' && (
          <div className="max-w-xl mx-auto text-center">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 md:p-12 shadow-lg">
              <div className="text-6xl mb-6">🎉</div>
              <h2 className="text-2xl md:text-3xl font-bold mb-4 text-gray-900 dark:text-white">
                Request Submitted!
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-8">
                We&apos;ve received your custom design request! Our team will review your vision and get back to you within 24-48 hours with a quote and mockup.
              </p>
              <div className="space-y-4">
                <Link
                  href="/shop"
                  className="block w-full px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold text-lg hover:from-purple-700 hover:to-pink-700 transition-all"
                >
                  Continue Shopping
                </Link>
                <Link
                  href="/"
                  className="block w-full px-6 py-4 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl font-semibold text-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
                >
                  Back to Home
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Catalog Modal */}
      {showCatalog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Browse Our Catalog</h3>
              <button
                onClick={() => setShowCatalog(false)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 h-[60vh] overflow-auto">
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Open our shop in a new tab to find the design you want to remix, then copy the URL and paste it above.
              </p>
              <a
                href="/shop"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Open Shop
                <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}

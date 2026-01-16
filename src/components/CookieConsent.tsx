'use client';

import { useState, useEffect } from 'react';
import Button from '@/components/ui/Button';

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    const hasConsented = localStorage.getItem('cookie-consent');
    if (!hasConsented) {
      setTimeout(() => {
        setIsVisible(true);
        setIsAnimating(true);
      }, 1000);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookie-consent', 'accepted');
    setIsAnimating(false);
    setTimeout(() => setIsVisible(false), 300);
  };

  const handleDecline = () => {
    localStorage.setItem('cookie-consent', 'declined');
    setIsAnimating(false);
    setTimeout(() => setIsVisible(false), 300);
  };

  if (!isVisible) return null;

  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-50 p-4 bg-white dark:bg-gray-800 shadow-2xl border-t border-gray-200 dark:border-gray-700 transform transition-transform duration-300 ease-in-out ${
        isAnimating ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            We use cookies to enhance your browsing experience, analyze site traffic, and personalize content.
            By clicking &quot;Accept All&quot;, you consent to our use of cookies for analytics and marketing purposes.
            <a
              href="/customer-service/privacy-policy"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline ml-1"
            >
              Learn more about our privacy practices
            </a>
          </p>
        </div>
        <div className="flex gap-3">
          <Button
            onClick={handleDecline}
            className="min-w-[100px] border-gray-700 bg-gray-700 text-white hover:bg-gray-600"
          >
            Decline
          </Button>
          <Button
            onClick={handleAccept}
            className="min-w-[100px] bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
          >
            Accept All
          </Button>
        </div>
      </div>
    </div>
  );
}

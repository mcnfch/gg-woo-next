'use client';

import { useState, useEffect } from 'react';

export default function DebugStoragePage() {
  const [localStorage, setLocalStorage] = useState<Record<string, string>>({});
  const [sessionStorage, setSessionStorage] = useState<Record<string, string>>({});

  useEffect(() => {
    // Get all localStorage items
    const localItems: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) {
        localItems[key] = window.localStorage.getItem(key) || '';
      }
    }
    setLocalStorage(localItems);

    // Get all sessionStorage items
    const sessionItems: Record<string, string> = {};
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const key = window.sessionStorage.key(i);
      if (key) {
        sessionItems[key] = window.sessionStorage.getItem(key) || '';
      }
    }
    setSessionStorage(sessionItems);
  }, []);

  const clearAllStorage = () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    setLocalStorage({});
    setSessionStorage({});
    alert('All storage cleared!');
  };

  const clearOrderStorage = () => {
    Object.keys(localStorage).forEach(key => {
      if (key.includes('order_processed_') || key.includes('12998')) {
        window.localStorage.removeItem(key);
      }
    });

    // Refresh the display
    const localItems: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key) {
        localItems[key] = window.localStorage.getItem(key) || '';
      }
    }
    setLocalStorage(localItems);

    alert('Order-related storage cleared!');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12">
      <div className="max-w-6xl mx-auto px-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Browser Storage Debug
          </h1>

          <div className="flex space-x-4 mb-8">
            <button
              onClick={clearAllStorage}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Clear All Storage
            </button>
            <button
              onClick={clearOrderStorage}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
            >
              Clear Order Storage Only
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* localStorage */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                localStorage ({Object.keys(localStorage).length} items)
              </h2>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {Object.entries(localStorage).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 dark:bg-gray-700 p-4 rounded border">
                    <div className="font-medium text-gray-900 dark:text-white break-all">
                      {key}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1 break-all">
                      {value.length > 200 ? `${value.substring(0, 200)}...` : value}
                    </div>
                    {key.includes('order_processed_') && (
                      <div className="mt-2">
                        <span className="inline-block bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                          ORDER DATA
                        </span>
                      </div>
                    )}
                  </div>
                ))}
                {Object.keys(localStorage).length === 0 && (
                  <div className="text-gray-500 dark:text-gray-400 italic">
                    No localStorage items
                  </div>
                )}
              </div>
            </div>

            {/* sessionStorage */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
                sessionStorage ({Object.keys(sessionStorage).length} items)
              </h2>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {Object.entries(sessionStorage).map(([key, value]) => (
                  <div key={key} className="bg-gray-50 dark:bg-gray-700 p-4 rounded border">
                    <div className="font-medium text-gray-900 dark:text-white break-all">
                      {key}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1 break-all">
                      {value.length > 200 ? `${value.substring(0, 200)}...` : value}
                    </div>
                  </div>
                ))}
                {Object.keys(sessionStorage).length === 0 && (
                  <div className="text-gray-500 dark:text-gray-400 italic">
                    No sessionStorage items
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <h3 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
              🔍 What to look for:
            </h3>
            <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
              <li>• Keys containing &quot;order_processed_&quot; (our order tracking)</li>
              <li>• Keys containing &quot;12998&quot; (the stuck order number)</li>
              <li>• Any cart-related storage</li>
              <li>• Session or checkout related data</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
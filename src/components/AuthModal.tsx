"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuthModal } from "@/contexts/AuthContext";
import Script from "next/script";
import { getConfigValue } from "@/lib/client-config";

function getFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export default function AuthModal() {
  const { isAuthOpen, closeAuth, refreshAuth } = useAuthModal();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string | null>(null);
  const router = useRouter();

  // Load Turnstile site key from server
  useEffect(() => {
    getConfigValue('turnstileSiteKey')
      .then((key) => {
        if (key) {
          setTurnstileSiteKey(key);
        }
      })
      .catch((err) => {
        console.error('[AuthModal] Failed to load Turnstile site key:', err);
      });
  }, []);

  // Reset and render Turnstile when modal opens and site key is available
  useEffect(() => {
    if (!isAuthOpen || !turnstileSiteKey) {
      setTurnstileToken(null);
      return;
    }

    setTurnstileToken(null);

    const timer = setTimeout(() => {
      const container = document.getElementById('turnstile-widget-login');

      if (container && typeof window !== 'undefined' && (window as any).turnstile) {
        container.innerHTML = '';
        (window as any).turnstile.render('#turnstile-widget-login', {
          sitekey: turnstileSiteKey,
          callback: (token: string) => setTurnstileToken(token),
        });
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [isAuthOpen, turnstileSiteKey]);

  if (!isAuthOpen) return null;

  const handleLogin = async (formData: FormData) => {
    setLoading(true);
    setError(null);

    if (!turnstileToken) {
      setError("Please complete the security check");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: getFormValue(formData, "username"),
          password: getFormValue(formData, "password"),
          turnstileToken,
        }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Login failed");
      }

      await refreshAuth();
      closeAuth();
      router.push("/account");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (formData: FormData) => {
    setLoading(true);
    setError(null);

    if (!turnstileToken) {
      setError("Please complete the security check");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: getFormValue(formData, "email"),
          password: getFormValue(formData, "password"),
          firstName: getFormValue(formData, "firstName"),
          lastName: getFormValue(formData, "lastName"),
          phone: getFormValue(formData, "phone"),
          addressLine1: getFormValue(formData, "addressLine1"),
          addressLine2: getFormValue(formData, "addressLine2"),
          city: getFormValue(formData, "city"),
          state: getFormValue(formData, "state"),
          zipCode: getFormValue(formData, "zipCode"),
          country: getFormValue(formData, "country") || "US",
          marketingOptIn: formData.get("marketingOptIn") === "on",
          turnstileToken,
        }),
      });

      if (response.status === 501) {
        throw new Error("Registration to be enabled soon. Please login if you already have an account.");
      }

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || "Registration failed");
      }

      await refreshAuth();
      closeAuth();
      router.push("/account");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Registration failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="lazyOnload"
      />
      <div className="fixed inset-0 z-[60] flex items-center justify-center">
        <div className="absolute inset-0 bg-black/50" onClick={closeAuth} />
        <div className="relative bg-white dark:bg-gray-900 rounded-xl shadow-xl w-[90%] max-w-md p-6 border border-gray-200 dark:border-gray-800">
        <div className="flex gap-2 mb-4">
          <button
            className={`px-3 py-1 rounded-md text-sm font-medium ${tab === "login" ? "bg-blue-600 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200"}`}
            onClick={() => setTab("login")}
          >
            Login
          </button>
          <button
            className={`px-3 py-1 rounded-md text-sm font-medium ${tab === "register" ? "bg-blue-600 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200"}`}
            onClick={() => setTab("register")}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-3 text-sm text-red-600 dark:text-red-400">{error}</div>
        )}

        {tab === "login" ? (
          <form action={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Username or Email</label>
              <input name="username" type="text" required className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm mb-1">Password</label>
              <input name="password" type="password" required className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2" />
            </div>
            <div id="turnstile-widget-login" className="flex justify-center"></div>
            <button disabled={loading || !turnstileToken} className="w-full rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2 font-medium">
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
        ) : (
          <form action={handleRegister} className="space-y-4 max-h-[70vh] overflow-y-auto">
            {/* Personal Information */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-1">Personal Information</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">First name *</label>
                  <input name="firstName" type="text" required className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Last name *</label>
                  <input name="lastName" type="text" required className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Email *</label>
                <input name="email" type="email" required className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Phone</label>
                <input name="phone" type="tel" className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" placeholder="(555) 123-4567" />
              </div>
              <div>
                <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Password *</label>
                <input name="password" type="password" required className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" minLength={8} />
              </div>
            </div>

            {/* Address Information */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-1">Address Information</h4>
              <div>
                <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Address Line 1</label>
                <input name="addressLine1" type="text" className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" placeholder="123 Main Street" />
              </div>
              <div>
                <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Address Line 2</label>
                <input name="addressLine2" type="text" className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" placeholder="Apt, Suite, Unit, etc." />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">City</label>
                  <input name="city" type="text" className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">State</label>
                  <select name="state" className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm">
                    <option value="">Select State</option>
                    <option value="AL">Alabama</option>
                    <option value="CA">California</option>
                    <option value="FL">Florida</option>
                    <option value="NY">New York</option>
                    <option value="TN">Tennessee</option>
                    <option value="TX">Texas</option>
                    {/* Add more states as needed */}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">ZIP Code</label>
                  <input name="zipCode" type="text" className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" pattern="[0-9]{5}(-[0-9]{4})?" placeholder="12345" />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Country</label>
                  <select name="country" className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm" defaultValue="US">
                    <option value="US">United States</option>
                    <option value="CA">Canada</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Preferences */}
            <div className="space-y-3">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-1">Preferences</h4>
              <div className="flex items-center space-x-2">
                <input type="checkbox" name="marketingOptIn" id="marketingOptIn" className="rounded border-gray-300 dark:border-gray-700" />
                <label htmlFor="marketingOptIn" className="text-sm text-gray-700 dark:text-gray-300">
                  I would like to receive promotional emails and updates
                </label>
              </div>
            </div>

            <button disabled={loading || !turnstileToken} className="w-full rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-2 font-medium text-sm">
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>
        )}
        </div>
      </div>
    </>
  );
}

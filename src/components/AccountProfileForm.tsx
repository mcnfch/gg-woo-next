"use client";

import { useEffect, useState, type FormEvent } from "react";

type Address = {
  first_name?: string;
  last_name?: string;
  phone?: string;
  address_1?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
};

type Customer = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  billing?: Address;
  shipping?: Address;
  meta_data?: Array<{key: string, value: string}>;
  email_marketing_optin?: boolean;
};

type FetchState = {
  data: Customer | null;
  loading: boolean;
};

// Helper function to get email marketing opt-in from WordPress user field
const getEmailMarketingOptin = (customer: Customer): boolean => {
  console.log('Email marketing optin value:', customer.email_marketing_optin);
  return customer.email_marketing_optin === true;
};

export default function AccountProfileForm() {
  const [state, setState] = useState<FetchState>({ data: null, loading: true });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Unable to load profile");
        }
        const customer = (await response.json()) as Customer;
        if (active) {
          setState({ data: customer, loading: false });
        }
      } catch (error) {
        console.error('Error loading profile:', error);
        if (active) {
          setState({ data: null, loading: false });
        }
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const updateCustomer = (updater: (prev: Customer) => Customer) => {
    setState((prev) => {
      if (!prev.data) {
        return prev;
      }
      return { ...prev, data: updater(prev.data) };
    });
  };

  const updateBilling = <T extends keyof Address>(field: T, value: Address[T]) => {
    updateCustomer((prev) => ({
      ...prev,
      billing: { ...(prev.billing ?? {}), [field]: value },
    }));
  };

  if (state.loading) {
    return <p className="text-sm text-gray-600 dark:text-gray-400">Loading profile…</p>;
  }

  const customer = state.data;

  if (!customer) {
    return <p className="text-sm text-gray-600 dark:text-gray-400">No profile data available.</p>;
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMsg(null);

    try {
      const payload = {
        email: customer.email,
        first_name: customer.first_name,
        last_name: customer.last_name,
        billing: customer.billing,
        shipping: customer.shipping,
        email_marketing_optin: customer.email_marketing_optin,
      };

      const response = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      setMsg("Profile updated");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Update failed";
      setMsg(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm mb-1">First name</label>
          <input
            value={customer.first_name || ""}
            onChange={(event) =>
              updateCustomer((prev) => ({ ...prev, first_name: event.target.value }))
            }
            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Last name</label>
          <input
            value={customer.last_name || ""}
            onChange={(event) =>
              updateCustomer((prev) => ({ ...prev, last_name: event.target.value }))
            }
            className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm mb-1">Email</label>
        <input
          type="email"
          value={customer.email || ""}
          onChange={(event) =>
            updateCustomer((prev) => ({ ...prev, email: event.target.value }))
          }
          className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
        />
      </div>

      <div>
        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={getEmailMarketingOptin(customer)}
            onChange={(event) => {
              updateCustomer((prev) => ({ ...prev, email_marketing_optin: event.target.checked }));
            }}
            className="rounded border-gray-300 dark:border-gray-700"
          />
          <span className="text-sm">I would like to receive promotional emails and updates</span>
        </label>
      </div>

      <fieldset className="border border-gray-200 dark:border-gray-800 rounded-md p-4">
        <legend className="px-2 text-sm font-medium">Billing Address</legend>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm mb-1">Address</label>
            <input
              value={customer.billing?.address_1 || ""}
              onChange={(event) => updateBilling("address_1", event.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">City</label>
            <input
              value={customer.billing?.city || ""}
              onChange={(event) => updateBilling("city", event.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">State</label>
            <input
              value={customer.billing?.state || ""}
              onChange={(event) => updateBilling("state", event.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Postal Code</label>
            <input
              value={customer.billing?.postcode || ""}
              onChange={(event) => updateBilling("postcode", event.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Country</label>
            <input
              value={customer.billing?.country || ""}
              onChange={(event) => updateBilling("country", event.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Phone</label>
            <input
              value={customer.billing?.phone || ""}
              onChange={(event) => updateBilling("phone", event.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
            />
          </div>
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <button
          disabled={saving}
          className="rounded-md bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 font-medium"
        >
          {saving ? "Saving…" : "Save Changes"}
        </button>
        {msg && <span className="text-sm text-gray-600 dark:text-gray-300">{msg}</span>}
      </div>
    </form>
  );
}

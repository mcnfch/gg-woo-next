'use client';

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

type AddressInfo = {
  first_name?: string;
  last_name?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
  phone?: string;
  email?: string;
};

type Order = {
  id: number;
  status: string;
  total: string;
  currency: string;
  date_created: string;
  billing?: AddressInfo;
  shipping?: AddressInfo;
  line_items?: {
    id: number;
    name: string;
    quantity: number;
    price: string;
    total: string;
  }[];
};

type UserProfile = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  username?: string;
  billing?: AddressInfo;
  shipping?: AddressInfo;
  email_marketing_optin?: boolean;
};

export default function Account() {
  const [activeTab, setActiveTab] = useState('user');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<UserProfile>>({});
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch user profile
        const profileRes = await fetch('/api/auth/me');
        if (!profileRes.ok) {
          if (profileRes.status === 401) {
            router.push('/');
            return;
          }
          throw new Error('Failed to fetch profile');
        }
        const profileData = await profileRes.json();
        setProfile(profileData);

        // Fetch orders
        const ordersRes = await fetch('/api/orders');
        if (ordersRes.ok) {
          const ordersData = await ordersRes.json();
          setOrders(ordersData);
        }
      } catch (error) {
        console.error('Failed to fetch account data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [router]);

  const startEditing = (section: string) => {
    setEditing(section);
    if (section === 'user') {
      setEditForm({
        first_name: profile?.first_name || '',
        last_name: profile?.last_name || '',
        email: profile?.email || ''
      });
    } else if (section === 'billing' && profile?.billing) {
      setEditForm({ billing: { ...profile.billing } });
    } else if (section === 'shipping' && profile?.shipping) {
      setEditForm({ shipping: { ...profile.shipping } });
    }
  };

  const cancelEditing = () => {
    setEditing(null);
    setEditForm({});
  };

  const saveChanges = async () => {
    if (!profile || !editing) return;

    try {
      const response = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editForm),
      });

      if (response.ok) {
        const updatedProfile = await response.json();
        setProfile(updatedProfile);
        setEditing(null);
        setEditForm({});
      } else {
        console.error('Failed to update profile');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-48 mb-6"></div>
          <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
          <div className="space-y-4">
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold mb-4 text-gray-900 dark:text-white">Account</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">Please sign in using the account icon in the header.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-2xl font-semibold mb-6 text-gray-900 dark:text-white">My Account</h1>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'user', label: 'User Information' },
            { id: 'billing', label: 'Billing Information' },
            { id: 'shipping', label: 'Shipping Information' },
            { id: 'orders', label: 'Orders' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

        {/* Tab Content */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          {activeTab === 'user' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">User Information</h2>
                {editing !== 'user' && (
                  <button
                    onClick={() => startEditing('user')}
                    className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Edit
                  </button>
                )}
              </div>

              {editing === 'user' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">First Name</label>
                    <input
                      type="text"
                      value={editForm.first_name || ''}
                      onChange={(e) => setEditForm({...editForm, first_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Last Name</label>
                    <input
                      type="text"
                      value={editForm.last_name || ''}
                      onChange={(e) => setEditForm({...editForm, last_name: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                    <input
                      type="email"
                      value={editForm.email || ''}
                      onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={saveChanges}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Save
                    </button>
                    <button
                      onClick={cancelEditing}
                      className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">First Name</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.first_name || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Last Name</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.last_name || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Email</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.email}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Username</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.username || 'Not set'}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'billing' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Billing Information</h2>
                {editing !== 'billing' && (
                  <button
                    onClick={() => startEditing('billing')}
                    className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Edit
                  </button>
                )}
              </div>
            {profile.billing ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">First Name</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.billing.first_name || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Last Name</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.billing.last_name || 'Not set'}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.billing.address_1 || 'Not set'}</p>
                  {profile.billing.address_2 && (
                    <p className="text-sm text-gray-900 dark:text-gray-100">{profile.billing.address_2}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">City</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.billing.city || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">State</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.billing.state || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">ZIP Code</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.billing.postcode || 'Not set'}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Phone</label>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.billing.phone || 'Not set'}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400">No billing information on file.</p>
            )}
          </div>
        )}

          {activeTab === 'shipping' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Shipping Information</h2>
                {editing !== 'shipping' && (
                  <button
                    onClick={() => startEditing('shipping')}
                    className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Edit
                  </button>
                )}
              </div>
            {profile.shipping ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">First Name</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.shipping.first_name || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Last Name</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.shipping.last_name || 'Not set'}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Address</label>
                  <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.shipping.address_1 || 'Not set'}</p>
                  {profile.shipping.address_2 && (
                    <p className="text-sm text-gray-900 dark:text-gray-100">{profile.shipping.address_2}</p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">City</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.shipping.city || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">State</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.shipping.state || 'Not set'}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">ZIP Code</label>
                    <p className="mt-1 text-sm text-gray-900 dark:text-gray-100">{profile.shipping.postcode || 'Not set'}</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400">No shipping information on file.</p>
            )}
          </div>
        )}

          {activeTab === 'orders' && (
            <div>
              <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Orders</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-gray-600 dark:text-gray-400">No recent orders found.</p>
              ) : (
                <div className="space-y-6">
                  {orders.map((order) => (
                    <div key={order.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-6 bg-gray-50 dark:bg-gray-800">
                      {/* Order Header */}
                      <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200 dark:border-gray-600">
                        <div>
                          <div className="font-semibold text-lg text-gray-900 dark:text-gray-100">Order #{order.id}</div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            Placed on {new Date(order.date_created).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium px-3 py-1 rounded-full ${
                            order.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                            order.status === 'processing' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                            order.status === 'pending' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                            'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                          }`}>
                            {order.status.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </div>
                          <div className="font-semibold text-lg text-gray-900 dark:text-gray-100 mt-1">
                            ${order.total} {order.currency?.toUpperCase()}
                          </div>
                        </div>
                      </div>

                      {/* Order Items */}
                      {order.line_items && order.line_items.length > 0 && (
                        <div className="mb-4">
                          <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">Items Ordered</h4>
                          <div className="space-y-2">
                            {order.line_items.map((item) => (
                              <div key={item.id} className="flex justify-between items-center py-2 px-3 bg-white dark:bg-gray-700 rounded">
                                <div className="flex-1">
                                  <div className="font-medium text-gray-900 dark:text-gray-100">{item.name}</div>
                                  <div className="text-sm text-gray-600 dark:text-gray-400">Quantity: {item.quantity}</div>
                                </div>
                                <div className="text-right">
                                  <div className="font-medium text-gray-900 dark:text-gray-100">${item.total}</div>
                                  <div className="text-sm text-gray-600 dark:text-gray-400">${item.price} each</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Addresses */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                        {order.billing && (
                          <div>
                            <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Billing Address</h5>
                            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                              <div>{order.billing.first_name} {order.billing.last_name}</div>
                              {order.billing.address_1 && <div>{order.billing.address_1}</div>}
                              {order.billing.address_2 && <div>{order.billing.address_2}</div>}
                              <div>{order.billing.city}, {order.billing.state} {order.billing.postcode}</div>
                              {order.billing.phone && <div>Phone: {order.billing.phone}</div>}
                            </div>
                          </div>
                        )}
                        {order.shipping && (
                          <div>
                            <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Shipping Address</h5>
                            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                              <div>{order.shipping.first_name} {order.shipping.last_name}</div>
                              {order.shipping.address_1 && <div>{order.shipping.address_1}</div>}
                              {order.shipping.address_2 && <div>{order.shipping.address_2}</div>}
                              <div>{order.shipping.city}, {order.shipping.state} {order.shipping.postcode}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

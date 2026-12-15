import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowLeft, ShoppingBag } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Cart({ cart, onUpdateQuantity, onRemoveFromCart, onClearCart }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [shippingAddress, setShippingAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const totalAmount = cart.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!shippingAddress.trim()) {
      setError('Please provide a shipping address.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        shipping_address: shippingAddress,
        items: cart.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
      };
      await api.post('/orders/', payload);
      onClearCart();
      alert('Order placed successfully!');
      navigate('/orders');
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.shipping_address?.[0] ||
        'Failed to place order. Please check item stock and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="inline-flex p-4 bg-indigo-50 text-indigo-600 rounded-full mb-4">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-6">Looks like you have not added any items to your cart yet.</p>
        <Link
          to="/products"
          className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-5 py-2.5 rounded-lg shadow-sm transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Explore Catalog</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Shopping Cart</h1>

      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-md">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {cart.map((item) => (
            <div
              key={item.product_id}
              className="bg-white border rounded-lg p-4 flex items-center justify-between shadow-sm"
            >
              <div className="flex-1 pr-4">
                <h3 className="font-semibold text-gray-900">{item.name}</h3>
                <p className="text-sm text-gray-500">${Number(item.price).toFixed(2)} each</p>
              </div>

              <div className="flex items-center space-x-3">
                <div className="flex items-center border rounded-md">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.product_id, item.quantity - 1)}
                    className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-l-md"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-sm font-medium">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.product_id, item.quantity + 1)}
                    className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-r-md"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="w-20 text-right font-semibold text-gray-900">
                  ${(Number(item.price) * item.quantity).toFixed(2)}
                </span>

                <button
                  type="button"
                  onClick={() => onRemoveFromCart(item.product_id)}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border rounded-lg p-6 shadow-sm h-fit">
          <h2 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">Order Summary</h2>
          <div className="flex justify-between items-center text-base font-bold text-gray-900 mb-6">
            <span>Total</span>
            <span>${totalAmount.toFixed(2)}</span>
          </div>

          <form onSubmit={handleCheckout} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Shipping Address</label>
              <textarea
                required
                rows={3}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Enter street, city, state, postal code..."
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-md shadow-sm transition disabled:opacity-50"
            >
              {submitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

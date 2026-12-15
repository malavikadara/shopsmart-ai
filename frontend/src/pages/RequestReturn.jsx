import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation, Link } from 'react-router-dom';
import { api } from '../api/client';
import { RotateCcw, ArrowLeft, AlertCircle, Package } from 'lucide-react';

export default function RequestReturn() {
  const { itemId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [item, setItem] = useState(location.state?.item || null);
  const [order, setOrder] = useState(location.state?.order || null);
  const [reasonCategory, setReasonCategory] = useState('Damaged or defective item');
  const [comments, setComments] = useState('');
  const [loading, setLoading] = useState(!item);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const checkItemAndReturns = async () => {
      try {
        const [ordersRes, returnsRes] = await Promise.allSettled([
          api.get('/orders/'),
          api.get('/returns/'),
        ]);

        if (returnsRes.status === 'fulfilled') {
          const returnList = Array.isArray(returnsRes.value.data)
            ? returnsRes.value.data
            : returnsRes.value.data?.results || [];
          const alreadyReturned = returnList.some(
            (r) => String(r.order_item_id || r.order_item) === String(itemId)
          );
          if (alreadyReturned) {
            setError('This item has already been submitted for return and is not eligible for another return.');
          }
        }

        if (!item && ordersRes.status === 'fulfilled') {
          const orders = ordersRes.value.data.results || ordersRes.value.data || [];
          for (const ord of orders) {
            const found = ord.items?.find((it) => String(it.id) === String(itemId));
            if (found) {
              setItem(found);
              setOrder(ord);
              break;
            }
          }
        }
      } catch {
        setError('Failed to load order item details.');
      } finally {
        setLoading(false);
      }
    };
    checkItemAndReturns();
  }, [itemId, item]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comments.trim()) {
      setError('Please provide details explaining why you are returning this item.');
      return;
    }

    setSubmitting(true);
    setError('');
    const fullReason = `${reasonCategory} - ${comments.trim()}`;

    try {
      await api.post('/returns/', {
        order_item_id: parseInt(itemId, 10),
        reason: fullReason,
      });
      navigate('/returns');
    } catch (err) {
      setError(
        err.response?.data?.[0] ||
        err.response?.data?.detail ||
        'Failed to submit return request. Please check if this item has already been returned or has exceeded the 30-day window.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="text-center py-16 text-gray-500">Loading order item...</div>;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Link
        to="/orders"
        className="inline-flex items-center space-x-1 text-sm text-gray-600 hover:text-indigo-600 mb-6 font-medium transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Orders</span>
      </Link>

      <div className="bg-white border rounded-xl shadow-sm p-6 sm:p-8">
        <div className="flex items-center space-x-3 mb-6 pb-4 border-b">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
            <RotateCcw className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Request Item Return</h1>
            <p className="text-sm text-gray-500">Submit a return request for evaluation by store administrators</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg flex items-start space-x-2">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {item && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6 border flex items-center space-x-3">
            <Package className="w-8 h-8 text-gray-400 shrink-0" />
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">{item.product_name || `Product #${item.product}`}</h3>
              <div className="text-xs text-gray-500 mt-1 flex flex-wrap gap-x-4">
                <span>Order: #{order?.id || 'N/A'}</span>
                <span>Qty: {item.quantity}</span>
                <span>Unit Price: ${item.unit_price}</span>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Return</label>
            <select
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Damaged or defective item">Damaged or defective item</option>
              <option value="Wrong item received">Wrong item received</option>
              <option value="Item does not match description">Item does not match description</option>
              <option value="Changed mind / No longer needed">Changed mind / No longer needed</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Detailed Explanation</label>
            <textarea
              required
              rows={4}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Please describe the issue or reason for the return in detail..."
              className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-3">
            <Link to="/orders" className="px-4 py-2 border rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</Link>
            <button
              type="submit"
              disabled={submitting || error.includes('already been submitted')}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-sm rounded-lg shadow-sm transition disabled:opacity-50"
            >
              {submitting ? 'Submitting Request...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
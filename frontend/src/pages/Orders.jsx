import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { RotateCcw, MapPin, XCircle, Edit3, X } from 'lucide-react';
import CustomerSupport from './CustomerSupport';

export default function Orders() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [returnedItemIds, setReturnedItemIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  // Address edit modal state
  const [editingOrder, setEditingOrder] = useState(null);
  const [newAddress, setNewAddress] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);

  const fetchOrders = async () => {
    try {
      const [ordersRes, returnsRes] = await Promise.allSettled([
        api.get('/orders/'),
        api.get('/returns/'),
      ]);
      if (ordersRes.status === 'fulfilled') {
        setOrders(ordersRes.value.data.results || ordersRes.value.data || []);
      }
      if (returnsRes.status === 'fulfilled') {
        const returnList = Array.isArray(returnsRes.value.data)
          ? returnsRes.value.data
          : returnsRes.value.data?.results || [];
        const ids = new Set(
          returnList.map((r) => r.order_item_id || r.order_item).filter(Boolean)
        );
        setReturnedItemIds(ids);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      await api.patch(`/orders/${orderId}/`, { status: newStatus });
      fetchOrders();
    } catch {
      alert('Failed to update order status');
    }
  };

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await api.patch(`/orders/${orderId}/`, { status: 'Cancelled' });
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to cancel order.');
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      await api.patch(`/orders/${editingOrder.id}/`, { shipping_address: newAddress });
      setEditingOrder(null);
      fetchOrders();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update shipping address.');
    } finally {
      setSavingAddress(false);
    }
  };


  if (loading) return <div className="text-center py-12">Loading orders...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {isAdmin ? 'All Customer Orders (Admin View)' : 'My Orders'}
      </h1>

      {orders.length === 0 ? (
        <p className="text-gray-500">No orders found.</p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white border rounded-lg p-5 shadow-sm">
              <div className="flex flex-wrap justify-between items-center border-b pb-3 mb-3">
                <div>
                  <span className="font-semibold text-gray-900">Order #{order.id}</span>
                  <span className="text-gray-500 text-sm ml-2">Date: {order.created_at}</span>
                  {isAdmin && <span className="text-indigo-600 text-sm ml-2">Customer ID: {order.customer}</span>}
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-gray-700">Status:</span>
                  {isAdmin ? (
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                      className="text-sm border-gray-300 rounded-md font-medium px-2 py-1 bg-gray-50"
                    >
                      <option value="Placed">Placed</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  ) : (
                    <span className="px-2.5 py-1 text-xs font-semibold rounded bg-blue-50 text-blue-700">
                      {order.status}
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y text-sm">
                {order.items?.map((item) => (
                  <div key={item.id} className="py-2 flex justify-between items-center">
                    <div>
                      <span className="font-medium">{item.product_name || `Product #${item.product}`}</span>
                      <span className="text-gray-500 ml-2">Qty: {item.quantity}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="font-semibold">${item.unit_price}</span>
                      {!isAdmin && order.status?.toLowerCase() === 'delivered' && (
                        returnedItemIds.has(item.id) ? (
                          <span className="inline-flex items-center space-x-1 text-xs text-gray-500 font-medium px-2.5 py-1 bg-gray-100 rounded cursor-not-allowed">
                            <RotateCcw className="w-3.5 h-3.5 text-gray-400" />
                            <span>Return Raised</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(`/returns/request/${item.id}`, { state: { order, item } })}
                            className="inline-flex items-center space-x-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 rounded transition"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Request Return</span>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <CustomerSupport />
    </div>
  );
}

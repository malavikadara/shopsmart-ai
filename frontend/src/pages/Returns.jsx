import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { RotateCcw, Check, XCircle, DollarSign, Clock } from 'lucide-react';

export default function Returns() {
  const { isAdmin } = useAuth();
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReturns = async () => {
    try {
      const res = await api.get('/returns/');
      setReturns(Array.isArray(res.data) ? res.data : res.data?.results || []);
    } catch (err) {
      console.error('Failed to load return requests', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  const handleUpdateStatus = async (returnId, newStatus) => {
    try {
      await api.patch(`/returns/${returnId}/`, { status: newStatus });
      fetchReturns();
    } catch (err) {
      const errorMsg =
        err.response?.data?.status?.[0] ||
        err.response?.data?.detail ||
        'Failed to update return status.';
      alert(errorMsg);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
        return <span className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded bg-green-50 text-green-700"><Check className="w-3.5 h-3.5" /><span>Approved</span></span>;
      case 'REJECTED':
        return <span className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded bg-red-50 text-red-700"><XCircle className="w-3.5 h-3.5" /><span>Rejected</span></span>;
      case 'REFUNDED':
        return <span className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded bg-purple-50 text-purple-700"><DollarSign className="w-3.5 h-3.5" /><span>Refunded</span></span>;
      default:
        return <span className="inline-flex items-center space-x-1 px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 text-amber-700"><Clock className="w-3.5 h-3.5" /><span>Requested</span></span>;
    }
  };

  if (loading) return <div className="text-center py-12">Loading return requests...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isAdmin ? 'Store Return Requests (Admin View)' : 'My Return Requests'}
          </h1>
          <p className="text-gray-500 text-sm">
            {isAdmin ? 'Review and approve customer item returns' : 'Track the progress of your requested item returns'}
          </p>
        </div>
      </div>

      {returns.length === 0 ? (
        <div className="bg-white border rounded-lg p-12 text-center text-gray-500">
          <RotateCcw className="w-10 h-10 mx-auto text-gray-400 mb-2" />
          <p>No return requests found.</p>
        </div>
      ) : (
        <div className="bg-white border rounded-lg shadow-sm overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">ID</th>
                <th className="px-4 py-3 text-left font-semibold">Order #</th>
                <th className="px-4 py-3 text-left font-semibold">Product</th>
                {isAdmin && <th className="px-4 py-3 text-left font-semibold">Customer</th>}
                <th className="px-4 py-3 text-left font-semibold">Reason</th>
                <th className="px-4 py-3 text-left font-semibold">Date</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                {isAdmin && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {returns.map((ret) => (
                <tr key={ret.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">#{ret.id}</td>
                  <td className="px-4 py-3 text-gray-600">Order #{ret.order_id}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{ret.product_name || 'Item'}</td>
                  {isAdmin && <td className="px-4 py-3 text-gray-600">{ret.customer_username}</td>}
                  <td className="px-4 py-3 text-gray-700 max-w-xs truncate">{ret.reason}</td>
                  <td className="px-4 py-3 text-gray-500">{ret.created_at}</td>
                  <td className="px-4 py-3">{getStatusBadge(ret.status)}</td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right space-x-2">
                      {ret.status === 'REQUESTED' && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(ret.id, 'APPROVED')}
                            className="px-2.5 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded font-medium shadow-sm transition"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(ret.id, 'REJECTED')}
                            className="px-2.5 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded font-medium shadow-sm transition"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {ret.status === 'APPROVED' && (
                        <button
                          onClick={() => handleUpdateStatus(ret.id, 'REFUNDED')}
                          className="px-2.5 py-1 text-xs bg-purple-600 hover:bg-purple-700 text-white rounded font-medium shadow-sm transition"
                        >
                          Mark Refunded
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

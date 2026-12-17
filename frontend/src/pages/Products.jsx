import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Plus, Edit2, Trash2, ShoppingCart, X, Settings } from 'lucide-react';
import CustomerSupport from './CustomerSupport';

export default function Products({ onAddToCart }) {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    price: '',
    stock: '',
    category: '',
    description: '',
    image_url: '',
  });

  const fetchData = async () => {
    try {
      const [prodRes, catRes] = await Promise.allSettled([
        api.get('/products/'),
        api.get('/category/'),
      ]);

      if (prodRes.status === 'fulfilled') {
        setProducts(Array.isArray(prodRes.value.data) ? prodRes.value.data : prodRes.value.data?.results || []);
      }
      if (catRes.status === 'fulfilled') {
        setCategories(Array.isArray(catRes.value.data) ? catRes.value.data : catRes.value.data?.results || []);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await api.patch(`/products/${editingProduct.id}/`, formData);
      } else {
        await api.post('/products/', formData);
      }
      setShowModal(false);
      setEditingProduct(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to save product');
    }
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await api.patch(`/category/${editingCategory.id}/`, { name: categoryName });
      } else {
        await api.post('/category/', { name: categoryName });
      }
      setCategoryName('');
      setEditingCategory(null);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.name?.[0] || err.response?.data?.detail || 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (window.confirm('Delete this category? Any associated products may also be affected.')) {
      try {
        await api.delete(`/category/${catId}/`);
        if (selectedCategory === String(catId)) setSelectedCategory('');
        fetchData();
      } catch (err) {
        alert(err.response?.data?.detail || 'Failed to delete category');
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this product?')) {
      try {
        await api.delete(`/products/${id}/`);
        setProducts((prev) => prev.filter((p) => p.id !== id));
      } catch {
        alert('Failed to delete product');
      }
    }
  };

  const productList = Array.isArray(products) ? products : [];
  const categoryList = Array.isArray(categories) ? categories : [];

  const filteredProducts = selectedCategory
    ? productList.filter((p) => {
        const catId = typeof p.category === 'object' && p.category !== null ? p.category.id : p.category;
        return String(catId) === String(selectedCategory);
      })
    : productList;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 text-sm">Browse our active collection</p>
        </div>
        {isAdmin && (
          <button
            onClick={() => {
              setEditingProduct(null);
              setFormData({ name: '', sku: '', price: '', stock: '', category: categoryList[0]?.id || '', description: '', image_url: '' });
              setShowModal(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-md flex items-center space-x-1 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 items-center">
        <button
          onClick={() => setSelectedCategory('')}
          className={`px-3 py-1.5 rounded-full text-sm font-medium ${selectedCategory === '' ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-700'}`}
        >
          All
        </button>
        {categoryList.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(String(cat.id))}
            className={`px-3 py-1.5 rounded-full text-sm font-medium ${selectedCategory === String(cat.id) ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-700'}`}
          >
            {cat.name}
          </button>
        ))}
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setCategoryName('');
              setShowCatModal(true);
            }}
            className="px-3 py-1.5 rounded-full text-sm font-medium bg-amber-100 text-amber-900 hover:bg-amber-200 flex items-center space-x-1 shrink-0 transition"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Manage Categories</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12">Loading products...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredProducts.map((p) => (
            <div key={p.id} className="bg-white rounded-lg shadow-sm border p-4 flex flex-col justify-between">
              <div>
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} className="w-full h-48 object-cover rounded-md mb-3" />
                ) : (
                  <div className="w-full h-48 bg-gray-100 rounded-md mb-3 flex items-center justify-center text-gray-400">No Image</div>
                )}
                <h3 className="font-semibold text-gray-900">{p.name}</h3>
                <p className="text-sm text-gray-500 line-clamp-2 mt-1">{p.description}</p>
                <div className="mt-2 flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">${p.price}</span>
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${p.stock > 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t flex justify-between items-center">
                {isAdmin ? (
                  <div className="flex space-x-2 w-full justify-end">
                    <button
                      type="button"
                      aria-label={`Edit ${p.name}`}
                      onClick={() => {
                        setEditingProduct(p);
                        setFormData({
                          name: p.name,
                          sku: p.sku,
                          price: p.price,
                          stock: p.stock,
                          category: p.category,
                          description: p.description,
                          image_url: p.image_url || '',
                        });
                        setShowModal(true);
                      }}
                      className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    disabled={p.stock <= 0}
                    onClick={() => onAddToCart && onAddToCart(p)}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-medium py-2 rounded flex items-center justify-center space-x-1"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h2 className="text-lg font-bold text-gray-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-1.5 border rounded-md text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full px-3 py-1.5 border rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3 py-1.5 border rounded-md text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Stock</label>
                  <input
                    type="number"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3 py-1.5 border rounded-md text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-1.5 border rounded-md text-sm"
                  >
                    {categoryList.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-1.5 border rounded-md text-sm"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-3 border-t">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">Cancel</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-medium">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCatModal && isAdmin && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
            <div className="flex justify-between items-center mb-4 border-b pb-2">
              <h2 className="text-lg font-bold text-gray-900">Manage Categories</h2>
              <button onClick={() => setShowCatModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="mb-6 flex gap-2">
              <input
                type="text"
                required
                placeholder="Category name"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-md text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-md text-sm transition"
              >
                {editingCategory ? 'Update' : 'Add Category'}
              </button>
              {editingCategory && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryName('');
                  }}
                  className="bg-gray-100 text-gray-700 px-3 py-2 rounded-md text-sm hover:bg-gray-200"
                >
                  Cancel
                </button>
              )}
            </form>

            <div className="max-h-60 overflow-y-auto divide-y border rounded-md">
              {categoryList.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">No categories found.</div>
              ) : (
                categoryList.map((cat) => (
                  <div key={cat.id} className="p-3 flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-900">{cat.name}</span>
                    <div className="flex space-x-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(cat);
                          setCategoryName(cat.name);
                        }}
                        className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      <CustomerSupport />
    </div>
  );
}

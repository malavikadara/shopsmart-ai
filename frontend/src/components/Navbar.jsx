import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShoppingBag, Package, RotateCcw, ShieldAlert, LogOut, LogIn, UserPlus } from 'lucide-react';

export default function Navbar({ cartCount = 0 }) {
  const { user, isAdmin, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2 text-indigo-600 font-bold text-xl">
              <ShoppingBag className="w-6 h-6" />
              <span>ShopSmart AI</span>
            </Link>

            <div className="hidden md:flex items-center space-x-4">
              <Link to="/products" className="text-gray-600 hover:text-indigo-600 font-medium px-3 py-2 text-sm rounded-md">
                Catalog
              </Link>
              {isAuthenticated && (
                <>
                  <Link to="/orders" className="text-gray-600 hover:text-indigo-600 font-medium px-3 py-2 text-sm rounded-md flex items-center space-x-1">
                    <Package className="w-4 h-4" />
                    <span>{isAdmin ? 'Manage Orders' : 'My Orders'}</span>
                  </Link>
                  <Link to="/returns" className="text-gray-600 hover:text-indigo-600 font-medium px-3 py-2 text-sm rounded-md flex items-center space-x-1">
                    <RotateCcw className="w-4 h-4" />
                    <span>{isAdmin ? 'Return Requests' : 'My Returns'}</span>
                  </Link>
                </>
              )}
              {isAdmin && (
                <Link to="/admin" className="text-amber-700 bg-amber-50 hover:bg-amber-100 font-medium px-3 py-2 text-sm rounded-md flex items-center space-x-1">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Admin Dashboard</span>
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {!isAdmin && (
              <Link to="/cart" className="relative p-2 text-gray-600 hover:text-indigo-600">
                <ShoppingBag className="w-6 h-6" />
                {cartCount > 0 && (
                  <span className="absolute top-0 right-0 bg-indigo-600 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                <span className="text-sm text-gray-700 font-medium">
                  {user?.username} {isAdmin && <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-semibold">Admin</span>}
                </span>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-sm text-red-600 hover:text-red-700 font-medium px-3 py-1.5 rounded-md hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link to="/login" className="flex items-center space-x-1 text-sm text-gray-700 hover:text-indigo-600 px-3 py-2 font-medium">
                  <LogIn className="w-4 h-4" />
                  <span>Login</span>
                </Link>
                <Link to="/register" className="flex items-center space-x-1 text-sm bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-md font-medium shadow-sm">
                  <UserPlus className="w-4 h-4" />
                  <span>Sign Up</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

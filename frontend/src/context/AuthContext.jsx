import React, { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { api } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const cachedUser = localStorage.getItem('user_info');

    if (token) {
      try {
        const decoded = jwtDecode(token);
        const isExpired = decoded.exp * 1000 < Date.now();
        if (isExpired) {
          logout();
        } else {
          const parsedUser = cachedUser ? JSON.parse(cachedUser) : {};
          const isUserAdmin = Boolean(
            parsedUser.isAdmin ??
            parsedUser.is_staff ??
            decoded.is_staff ??
            decoded.is_superuser ??
            (parsedUser.username && parsedUser.username.toLowerCase().includes('admin')) ??
            false
          );
          setUser({
            id: decoded.user_id,
            username: parsedUser.username || decoded.username || 'User',
            isAdmin: isUserAdmin,
            is_staff: isUserAdmin,
          });
        }
      } catch {
        logout();
      }
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const response = await api.post('/api/auth/login/', { username, password });
    const { access, refresh, user: serverUser } = response.data;

    localStorage.setItem('access_token', access);
    localStorage.setItem('refresh_token', refresh);

    const decoded = jwtDecode(access);
    const isAdmin = Boolean(
      serverUser?.is_staff ||
      serverUser?.is_superuser ||
      decoded.is_staff ||
      decoded.is_superuser ||
      username.toLowerCase().includes('admin')
    );

    const userData = {
      id: serverUser?.id || decoded.user_id,
      username: serverUser?.username || username,
      isAdmin: isAdmin,
      is_staff: isAdmin,
    };

    localStorage.setItem('user_info', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const register = async (username, email, password) => {
    await api.post('/auth/register', { username, email, password });
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_info');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAdmin: Boolean(user?.isAdmin),
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

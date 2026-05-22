import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      const adminToken = localStorage.getItem('adminToken');
      const savedAdmin = localStorage.getItem('adminData');

      if (token) {
        try {
          const res = await authAPI.getMe();
          setUser(res.data.client);
        } catch {
          localStorage.removeItem('token');
        }
      }

      if (adminToken && savedAdmin) {
        try {
          setAdmin(JSON.parse(savedAdmin));
        } catch {
          localStorage.removeItem('adminToken');
          localStorage.removeItem('adminData');
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const loginClient = (token, client) => {
    localStorage.setItem('token', token);
    setUser(client);
  };

  const loginAdmin = (token, adminData) => {
    localStorage.setItem('adminToken', token);
    localStorage.setItem('adminData', JSON.stringify(adminData));
    setAdmin(adminData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminData');
    setUser(null);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ user, admin, loading, loginClient, loginAdmin, logout, isAuthenticated: !!user, isAdmin: !!admin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};

export default AuthContext;

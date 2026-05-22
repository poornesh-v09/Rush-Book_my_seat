import React from 'react';
import ReactDOM from 'react-dom/client';
import { Toaster } from 'react-hot-toast';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: { background: '#1a1a2e', color: '#fff', borderRadius: '12px', padding: '14px 18px', fontSize: '14px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' },
          success: { iconTheme: { primary: '#c084fc', secondary: '#1a1a2e' } },
          error: { iconTheme: { primary: '#f87171', secondary: '#1a1a2e' } }
        }}
      />
    </AuthProvider>
  </React.StrictMode>
);

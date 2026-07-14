import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Pages
import Login from './pages/Login';
import WebApp from './pages/WebApp';
import Dashboard from './pages/admin/Dashboard';
import Branches from './pages/admin/Branches';
import Employees from './pages/admin/Employees';
import Reports from './pages/admin/Reports';

// Route Protection Component
import Protected from './components/Protected';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Admin Login Route */}
        <Route path="/login" element={<Login />} />

        {/* Telegram WebApp (Employee side) */}
        <Route path="/webapp" element={<WebApp />} />

        {/* Protected Web Admin Dashboard Routes */}
        <Route 
          path="/admin/dashboard" 
          element={
            <Protected>
              <Dashboard />
            </Protected>
          } 
        />
        <Route 
          path="/admin/branches" 
          element={
            <Protected>
              <Branches />
            </Protected>
          } 
        />
        <Route 
          path="/admin/employees" 
          element={
            <Protected>
              <Employees />
            </Protected>
          } 
        />
        <Route 
          path="/admin/reports" 
          element={
            <Protected>
              <Reports />
            </Protected>
          } 
        />

        {/* Fallback routing */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

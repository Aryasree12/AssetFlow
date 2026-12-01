import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import AdminDashboard from './pages/Admindashboard.jsx';
import EmployeeRequests from './pages/EmployeeRequests.jsx';
import TechnicianDashboard from './pages/TechnicianDashboard.jsx';

import Assets from './Assets.jsx';
import Users from './Users.jsx';
import AssetRequests from './AssetRequests.jsx';
import Maintenance from './Maintenance.jsx';
import Reports from './Reports.jsx';
import Settings from './Settings.jsx';

function getRoleHomePath(role) {
  if (role === 'admin') return '/dashboard';
  if (role === 'technician') return '/technician-dashboard';
  if (role === 'user') return '/employee-requests';

  return '/';
}

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem('assetflow_token');

  if (!token) {
    return <Navigate to="/" replace />;
  }

  let currentUser = {};

  try {
    currentUser = JSON.parse(localStorage.getItem('assetflow_user') || '{}');
  } catch {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={getRoleHomePath(currentUser.role)} replace />;
  }

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/technician-dashboard"
          element={
            <ProtectedRoute allowedRoles={['technician']}>
              <TechnicianDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/assets"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Assets />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Users />
            </ProtectedRoute>
          }
        />

        <Route
          path="/asset-requests"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AssetRequests />
            </ProtectedRoute>
          }
        />

        <Route
          path="/employee-requests"
          element={
            <ProtectedRoute allowedRoles={['user']}>
              <EmployeeRequests />
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Maintenance />
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Reports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Settings />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

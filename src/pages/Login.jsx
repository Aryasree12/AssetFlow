import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';
import './Login.css';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleLogin = async e => {
    e.preventDefault();

    try {
      setLoading(true);

      const response = await API.post('/auth/login', {
        email,
        password,
      });

      const data = response.data;

      if (!data.token || !data.user) {
        alert('Invalid response from server');
        return;
      }

      localStorage.setItem('assetflow_token', data.token);
      localStorage.setItem('assetflow_user', JSON.stringify(data.user));

      alert('Login successful!');

      if (data.user.role === 'admin') {
        navigate('/dashboard');
      } else if (data.user.role === 'technician') {
        navigate('/technician-dashboard');
      } else if (data.user.role === 'user') {
        navigate('/employee-requests');
      } else {
        alert('Invalid account role. Please contact the administrator.');
        localStorage.removeItem('assetflow_token');
        localStorage.removeItem('assetflow_user');
        navigate('/');
      }
    } catch (error) {
      console.error('Login error:', error);

      alert(
        error.response?.data?.message ||
          'Unable to connect to the server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="brand-logo">
          <div className="logo-icon">A</div>
          <h2>AssetFlow</h2>
        </div>

        <div className="brand-content">
          <span className="brand-tag">SMART IT MANAGEMENT</span>

          <h1>
            Manage your IT assets.
            <br />
            <span>Empower your business.</span>
          </h1>

          <p>
            A smarter way to manage, track and monitor your organization's IT
            assets from one centralized platform.
          </p>

          <div className="feature-list">
            <div>✓ Centralized Asset Management</div>
            <div>✓ Real-Time Asset Tracking</div>
            <div>✓ Simplified IT Operations</div>
          </div>
        </div>

        <div className="left-footer">
          © 2026 AssetFlow. All rights reserved.
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-wrapper">
          <div className="mobile-logo">
            <h2>AssetFlow</h2>
          </div>

          <span className="welcome-label">WELCOME BACK</span>

          <h1>Sign in to your account</h1>

          <p className="login-subtitle">
            Enter your credentials to access your dashboard.
          </p>

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>

              <input
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>

              <div className="password-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="show-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="login-options">
              <label className="remember-option">
                <input type="checkbox" />
                Remember me
              </label>

              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <button type="submit" className="login-button" disabled={loading}>
              {loading ? 'Signing In...' : 'Sign In'}
              {!loading && <span>→</span>}
            </button>
          </form>

          <div className="register-section">
            Don't have an account?
            <Link to="/register"> Create Account</Link>
          </div>

          <div className="login-bottom">
            Secure access to your IT management workspace.
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;

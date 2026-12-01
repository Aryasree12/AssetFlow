import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';
import './Register.css';

function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: '',
  });

  const handleChange = e => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRegister = async e => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }

    if (!formData.role) {
      alert('Please select a role');
      return;
    }

    try {
      setLoading(true);

      const response = await API.post('/auth/register', {
        name: formData.fullName,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
      });

      alert(response.data.message || 'Registration successful! Please login.');

      navigate('/');
    } catch (error) {
      console.error('Registration error:', error);

      alert(
        error.response?.data?.message ||
          'Unable to connect to the server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
      <div className="register-left">
        <div className="register-brand">
          <div className="register-logo-icon">A</div>
          <h2>AssetFlow</h2>
        </div>

        <div className="register-brand-content">
          <span className="register-tag">SMART IT MANAGEMENT</span>

          <h1>
            Everything you need
            <br />
            <span>in one workspace.</span>
          </h1>

          <p>
            Simplify your organization's IT operations with smarter asset
            tracking, management and support.
          </p>

          <div className="register-features">
            <div>✓ Manage IT resources efficiently</div>
            <div>✓ Track assets in one place</div>
            <div>✓ Improve team collaboration</div>
          </div>
        </div>

        <div className="register-left-footer">
          © 2026 AssetFlow. All rights reserved.
        </div>
      </div>

      <div className="register-right">
        <div className="register-form-wrapper">
          <div className="register-mobile-logo">
            <h2>AssetFlow</h2>
          </div>

          <span className="register-welcome">GET STARTED</span>

          <h1>Create your account</h1>

          <p className="register-subtitle">
            Enter your details to join AssetFlow.
          </p>

          <form onSubmit={handleRegister}>
            <div className="register-row">
              <div className="register-group">
                <label>Full Name</label>

                <input
                  type="text"
                  name="fullName"
                  placeholder="Enter your full name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="register-group">
                <label>Phone Number</label>

                <input
                  type="tel"
                  name="phone"
                  placeholder="Enter phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="register-group">
              <label>Email Address</label>

              <input
                type="email"
                name="email"
                placeholder="name@company.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="register-row">
              <div className="register-group">
                <label>Password</label>

                <div className="register-password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Create password"
                    value={formData.password}
                    onChange={handleChange}
                    minLength="8"
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              <div className="register-group">
                <label>Confirm Password</label>

                <div className="register-password-wrapper">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Confirm password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            </div>

            <div className="register-group">
              <label>Select Role</label>

              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                required
              >
                <option value="" disabled>
                  Choose your role
                </option>

                <option value="employee">Employee</option>
                <option value="support">IT Support Agent</option>
                <option value="manager">IT Manager</option>
              </select>
            </div>

            <button
              type="submit"
              className="register-button"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
              {!loading && <span>→</span>}
            </button>
          </form>

          <div className="register-login">
            Already have an account?
            <Link to="/"> Sign In</Link>
          </div>

          <div className="register-bottom">
            Secure access to your IT management workspace.
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;

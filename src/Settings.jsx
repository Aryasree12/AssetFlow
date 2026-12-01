import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from './services/api';
import './Settings.css';

function Settings() {
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingCompany, setSavingCompany] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [loadingCompany, setLoadingCompany] = useState(true);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('assetflow_user') || '{}');
    } catch {
      return {};
    }
  });

  const [profile, setProfile] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
  });

  const [company, setCompany] = useState({
    name: 'AssetFlow Technologies',
    email: 'support@assetflow.com',
    phone: '+91 98765 00000',
    address: 'Kochi, Kerala, India',
  });

  const [notifications, setNotifications] = useState({
    requests: true,
    maintenance: true,
    updates: false,
    email: true,
  });

  const [password, setPassword] = useState({
    current: '',
    newPassword: '',
    confirm: '',
  });

  const [message, setMessage] = useState('');

  const userName = currentUser.name || 'Administrator';
  const userEmail = currentUser.email || 'Admin Account';

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  useEffect(() => {
    const loadProfile = async () => {
      const userId = currentUser.id || currentUser._id;

      if (!userId) return;

      try {
        const response = await API.get(`/users/${userId}`);
        const user = response.data.user;

        setCurrentUser(user);
        localStorage.setItem('assetflow_user', JSON.stringify(user));

        setProfile({
          name: user.name || '',
          email: user.email || '',
          phone: user.phone || '',
          role: user.role === 'admin' ? 'System Administrator' : 'User',
        });
      } catch (error) {
        console.error('Load profile error:', error);

        setProfile({
          name: currentUser.name || '',
          email: currentUser.email || '',
          phone: currentUser.phone || '',
          role: currentUser.role === 'admin' ? 'System Administrator' : 'User',
        });
      }
    };

    const loadCompany = async () => {
      try {
        setLoadingCompany(true);

        const response = await API.get('/company-settings');

        if (response.data.settings) {
          const saved = response.data.settings;

          setCompany({
            name: saved.name || '',
            email: saved.email || '',
            phone: saved.phone || '',
            address: saved.address || '',
          });
        }
      } catch (error) {
        console.error('Load company settings error:', error);
        setMessage('Unable to load company information.');
      } finally {
        setLoadingCompany(false);
      }
    };

    const loadNotifications = async () => {
      try {
        const response = await API.get('/notification-settings');

        if (response.data.settings) {
          const saved = response.data.settings;

          setNotifications({
            requests: saved.requests,
            maintenance: saved.maintenance,
            updates: saved.updates,
            email: saved.email,
          });
        }
      } catch (error) {
        console.error('Load notification settings error:', error);
        setMessage('Unable to load notification preferences.');
      }
    };

    loadProfile();
    loadCompany();
    loadNotifications();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    navigate('/');
  };

  const updateProfile = async e => {
    e.preventDefault();
    setMessage('');

    const userId = currentUser.id || currentUser._id;

    if (!userId) {
      setMessage('User information not found. Please log in again.');
      return;
    }

    try {
      setSavingProfile(true);

      const response = await API.put(`/users/${userId}`, {
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
      });

      const updatedUser = response.data.user;

      localStorage.setItem('assetflow_user', JSON.stringify(updatedUser));
      setCurrentUser(updatedUser);

      setProfile(previous => ({
        ...previous,
        name: updatedUser.name || '',
        email: updatedUser.email || '',
        phone: updatedUser.phone || '',
      }));

      setMessage('Profile settings saved successfully!');
    } catch (error) {
      console.error('Update profile error:', error);

      setMessage(
        error.response?.data?.message ||
          'Failed to update profile. Please try again.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const updateCompany = async e => {
    e.preventDefault();
    setMessage('');

    try {
      setSavingCompany(true);

      const response = await API.put('/company-settings', {
        name: company.name.trim(),
        email: company.email.trim(),
        phone: company.phone.trim(),
        address: company.address.trim(),
      });

      const saved = response.data.settings;

      setCompany({
        name: saved.name || '',
        email: saved.email || '',
        phone: saved.phone || '',
        address: saved.address || '',
      });

      setMessage('Company information saved successfully in MongoDB!');
    } catch (error) {
      console.error('Save company settings error:', error);

      setMessage(
        error.response?.data?.message || 'Failed to save company information.'
      );
    } finally {
      setSavingCompany(false);
    }
  };

  const toggleNotification = async key => {
    if (savingNotifications) return;

    const updatedNotifications = {
      ...notifications,
      [key]: !notifications[key],
    };

    try {
      setSavingNotifications(true);
      setMessage('');

      const response = await API.put(
        '/notification-settings',
        updatedNotifications
      );

      const saved = response.data.settings;

      setNotifications({
        requests: saved.requests,
        maintenance: saved.maintenance,
        updates: saved.updates,
        email: saved.email,
      });

      setMessage('Notification preferences saved successfully!');
    } catch (error) {
      console.error('Save notification settings error:', error);

      setMessage(
        error.response?.data?.message ||
          'Failed to save notification preferences.'
      );
    } finally {
      setSavingNotifications(false);
    }
  };

  const updatePassword = async e => {
    e.preventDefault();
    setMessage('');

    if (!password.current || !password.newPassword || !password.confirm) {
      setMessage('Please fill in all password fields.');
      return;
    }

    if (password.newPassword !== password.confirm) {
      setMessage('New password and confirmation do not match.');
      return;
    }

    if (password.newPassword.length < 8) {
      setMessage('New password must contain at least 8 characters.');
      return;
    }

    try {
      setSavingPassword(true);

      const response = await API.post('/auth/change-password', {
        currentPassword: password.current,
        newPassword: password.newPassword,
        confirmPassword: password.confirm,
      });

      setMessage(response.data.message || 'Password changed successfully!');

      setPassword({
        current: '',
        newPassword: '',
        confirm: '',
      });
    } catch (error) {
      console.error('Change password error:', error);

      setMessage(
        error.response?.data?.message ||
          'Unable to change password. Please try again.'
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="settings-layout">
      <aside className="settings-sidebar">
        <div className="settings-brand">
          <div className="settings-brand-icon">A</div>
          <div>
            <h2>AssetFlow</h2>
            <p>IT Asset Management</p>
          </div>
        </div>

        <div className="settings-admin-profile">
          <div className="settings-avatar">{initials || 'AD'}</div>
          <div>
            <h4>{userName}</h4>
            <p>System Admin</p>
          </div>
          <span className="settings-online-dot"></span>
        </div>

        <p className="settings-menu-heading">MAIN MENU</p>

        <nav className="settings-navigation">
          <Link to="/dashboard" className="settings-nav-item">
            <span>▦</span> Dashboard
          </Link>
          <Link to="/assets" className="settings-nav-item">
            <span>▣</span> Assets
          </Link>
          <Link to="/users" className="settings-nav-item">
            <span>♙</span> Users
          </Link>
          <Link to="/asset-requests" className="settings-nav-item">
            <span>▤</span> Asset Requests
          </Link>
          <Link to="/maintenance" className="settings-nav-item">
            <span>⚙</span> Maintenance
          </Link>
          <Link to="/reports" className="settings-nav-item">
            <span>▥</span> Reports
          </Link>
          <Link to="/settings" className="settings-nav-item active">
            <span>⚙</span> Settings
          </Link>
        </nav>

        <div className="settings-sidebar-footer">
          <div className="settings-help-icon">?</div>
          <div>
            <h4>Need help?</h4>
            <p>Contact support</p>
          </div>
        </div>
      </aside>

      <main className="settings-main">
        <header className="settings-topbar">
          <div>
            <p className="settings-breadcrumb">ASSETFLOW / CONFIGURATION</p>
            <h3>Settings</h3>
          </div>

          <div className="settings-header-user">
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'inherit',
                  textAlign: 'left',
                }}
              >
                <div className="settings-header-avatar">{initials || 'AD'}</div>
                <div>
                  <h4>{userName}</h4>
                  <p>Admin Account</p>
                </div>
                <span>⌄</span>
              </button>

              {profileOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '55px',
                    right: '0',
                    width: '220px',
                    background: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '10px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                    padding: '12px',
                    zIndex: 1000,
                  }}
                >
                  <div style={{ padding: '8px 10px' }}>
                    <strong style={{ display: 'block', color: '#172033' }}>
                      {userName}
                    </strong>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        color: '#718096',
                        marginTop: '4px',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {userEmail}
                    </span>
                  </div>

                  <hr
                    style={{
                      border: 'none',
                      borderTop: '1px solid #e5e7eb',
                      margin: '8px 0',
                    }}
                  />

                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    style={{
                      display: 'block',
                      padding: '10px',
                      color: '#334155',
                      textDecoration: 'none',
                      borderRadius: '6px',
                    }}
                  >
                    Settings
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '10px',
                      border: 'none',
                      background: 'transparent',
                      color: '#dc2626',
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderRadius: '6px',
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <section className="settings-content">
          <div className="settings-page-heading">
            <div>
              <p className="settings-eyebrow">PREFERENCES</p>
              <h1>System Settings</h1>
              <p>
                Manage your account, company details and application
                preferences.
              </p>
            </div>
          </div>

          {message && (
            <div className="settings-message">
              {message}
              <button type="button" onClick={() => setMessage('')}>
                ×
              </button>
            </div>
          )}

          <section className="settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-section-icon blue">♙</div>
              <div>
                <h3>Administrator Profile</h3>
                <p>Manage your personal account information.</p>
              </div>
            </div>

            <form onSubmit={updateProfile}>
              <div className="settings-form-grid">
                <label>
                  Full Name
                  <input
                    value={profile.name}
                    onChange={e =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Email Address
                  <input
                    type="email"
                    value={profile.email}
                    onChange={e =>
                      setProfile({ ...profile, email: e.target.value })
                    }
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={e =>
                      setProfile({ ...profile, phone: e.target.value })
                    }
                    placeholder="Enter phone number"
                  />
                </label>

                <label>
                  Role
                  <input value={profile.role} readOnly />
                </label>
              </div>

              <div className="settings-form-actions">
                <button
                  type="submit"
                  className="settings-save-btn"
                  disabled={savingProfile}
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </section>

          <section className="settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-section-icon purple">▣</div>
              <div>
                <h3>Company Information</h3>
                <p>Update your organization details.</p>
              </div>
            </div>

            <form onSubmit={updateCompany}>
              <div className="settings-form-grid">
                <label>
                  Company Name
                  <input
                    value={company.name}
                    onChange={e =>
                      setCompany({ ...company, name: e.target.value })
                    }
                    required
                    disabled={loadingCompany}
                  />
                </label>

                <label>
                  Support Email
                  <input
                    type="email"
                    value={company.email}
                    onChange={e =>
                      setCompany({ ...company, email: e.target.value })
                    }
                    required
                    disabled={loadingCompany}
                  />
                </label>

                <label>
                  Contact Number
                  <input
                    value={company.phone}
                    onChange={e =>
                      setCompany({ ...company, phone: e.target.value })
                    }
                    disabled={loadingCompany}
                  />
                </label>

                <label>
                  Company Address
                  <input
                    value={company.address}
                    onChange={e =>
                      setCompany({ ...company, address: e.target.value })
                    }
                    disabled={loadingCompany}
                  />
                </label>
              </div>

              <div className="settings-form-actions">
                <button
                  type="submit"
                  className="settings-save-btn"
                  disabled={savingCompany || loadingCompany}
                >
                  {loadingCompany
                    ? 'Loading...'
                    : savingCompany
                      ? 'Saving...'
                      : 'Save Company Details'}
                </button>
              </div>
            </form>
          </section>

          <section className="settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-section-icon orange">♧</div>
              <div>
                <h3>Notification Preferences</h3>
                <p>Choose which notifications you want to receive.</p>
              </div>
            </div>

            <div className="settings-notification-list">
              {[
                {
                  key: 'requests',
                  title: 'Asset Requests',
                  description: 'Receive updates about new asset requests.',
                },
                {
                  key: 'maintenance',
                  title: 'Maintenance Alerts',
                  description: 'Get notified about maintenance activities.',
                },
                {
                  key: 'updates',
                  title: 'System Updates',
                  description: 'Receive information about system updates.',
                },
                {
                  key: 'email',
                  title: 'Email Notifications',
                  description: 'Enable notifications through email.',
                },
              ].map(item => (
                <div className="settings-notification-row" key={item.key}>
                  <div>
                    <h4>{item.title}</h4>
                    <p>{item.description}</p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifications[item.key]}
                    className={`settings-toggle ${notifications[item.key] ? 'enabled' : ''}`}
                    disabled={savingNotifications}
                    onClick={() => toggleNotification(item.key)}
                  >
                    <span></span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="settings-panel">
            <div className="settings-panel-heading">
              <div className="settings-section-icon green">◆</div>
              <div>
                <h3>Security Settings</h3>
                <p>Update your account password.</p>
              </div>
            </div>

            <form onSubmit={updatePassword}>
              <div className="settings-password-grid">
                <label>
                  Current Password
                  <input
                    type="password"
                    value={password.current}
                    onChange={e =>
                      setPassword({ ...password, current: e.target.value })
                    }
                    placeholder="Enter current password"
                    required
                  />
                </label>

                <label>
                  New Password
                  <input
                    type="password"
                    value={password.newPassword}
                    onChange={e =>
                      setPassword({ ...password, newPassword: e.target.value })
                    }
                    placeholder="Enter new password"
                    required
                  />
                </label>

                <label>
                  Confirm New Password
                  <input
                    type="password"
                    value={password.confirm}
                    onChange={e =>
                      setPassword({ ...password, confirm: e.target.value })
                    }
                    placeholder="Confirm new password"
                    required
                  />
                </label>
              </div>

              <div className="settings-form-actions">
                <button
                  type="submit"
                  className="settings-save-btn"
                  disabled={savingPassword}
                >
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </section>

          <p className="settings-footer-note">
            Profile, company information, notification preferences and password
            changes are connected to the backend.
          </p>
        </section>
      </main>
    </div>
  );
}

export default Settings;

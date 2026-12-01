import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from './services/api';
import './Users.css';

function Users() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [showForm, setShowForm] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const emptyForm = {
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'user',
  };

  const [formData, setFormData] = useState(emptyForm);

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('assetflow_user') || '{}');
    } catch {
      return {};
    }
  })();

  const currentUserId = String(currentUser.id || currentUser._id || '');

  const fetchUsers = async () => {
    try {
      setLoading(true);

      const response = await API.get('/users');
      const userList = response.data.users || response.data.data || [];

      setUsers(userList);
    } catch (error) {
      console.error('Fetch users error:', error);
      alert(error.response?.data?.message || 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    navigate('/');
  };

  const handleAddClick = () => {
    setFormData({ ...emptyForm });
    setEditingUserId(null);
    setShowForm(true);
  };

  const handleEditClick = user => {
    setFormData({
      name: user.name || '',
      email: user.email || '',
      password: '',
      phone: user.phone || '',
      role: user.role || 'user',
    });

    setEditingUserId(user._id);
    setShowForm(true);
  };

  const handleChange = e => {
    const { name, value } = e.target;

    setFormData(previous => ({
      ...previous,
      [name]: value,
    }));
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingUserId(null);
    setFormData({ ...emptyForm });
  };

  const handleSubmit = async e => {
    e.preventDefault();

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();

    if (!name || !email) {
      alert('Please enter the name and email address.');
      return;
    }

    if (!['user', 'technician', 'admin'].includes(formData.role)) {
      alert('Please select a valid account role.');
      return;
    }

    if (!editingUserId && formData.password.length < 8) {
      alert('Password must contain at least 8 characters.');
      return;
    }

    try {
      setSaving(true);

      if (editingUserId) {
        const response = await API.put(`/users/${editingUserId}`, {
          name,
          email,
          phone,
          role: formData.role,
        });

        alert(response.data.message || 'User updated successfully!');
      } else {
        const response = await API.post('/users', {
          name,
          email,
          password: formData.password,
          phone,
          role: formData.role,
        });

        alert(response.data.message || 'Account created successfully!');
      }

      closeForm();
      await fetchUsers();
    } catch (error) {
      console.error('Save user error:', error);

      alert(
        error.response?.data?.message ||
          'Unable to save user. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async userId => {
    if (String(userId) === currentUserId) {
      alert('You cannot delete your own admin account.');
      return;
    }

    const confirmDelete = window.confirm(
      'Are you sure you want to delete this user?'
    );

    if (!confirmDelete) return;

    try {
      await API.delete(`/users/${userId}`);

      alert('User deleted successfully!');

      await fetchUsers();
    } catch (error) {
      console.error('Delete user error:', error);

      alert(error.response?.data?.message || 'Unable to delete user.');
    }
  };

  const getRoleName = role => {
    if (role === 'admin') return 'Administrator';
    if (role === 'technician') return 'Technician';
    return 'Employee';
  };

  const getInitials = name =>
    String(name || 'User')
      .split(' ')
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();

  const filteredUsers = users.filter(user => {
    const searchMatch = `${user.name} ${user.email} ${user.role}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const roleMatch = roleFilter === 'All' || user.role === roleFilter;

    return searchMatch && roleMatch;
  });

  const adminCount = users.filter(user => user.role === 'admin').length;

  const employeeCount = users.filter(user => user.role === 'user').length;

  const technicianCount = users.filter(
    user => user.role === 'technician'
  ).length;

  const isEditingCurrentUser =
    editingUserId && String(editingUserId) === currentUserId;

  return (
    <div className="users-layout">
      <aside className="users-sidebar">
        <div className="users-brand">
          <h2>AssetFlow</h2>
          <p>IT Asset Management</p>
        </div>

        <div className="users-profile">
          <div className="users-avatar">
            {getInitials(currentUser.name || 'Admin')}
          </div>

          <div>
            <h4>{currentUser.name || 'Admin User'}</h4>
            <span>Administrator</span>
          </div>
        </div>

        <nav className="users-navigation">
          <p className="users-menu-heading">MENU</p>

          <Link to="/dashboard" className="users-menu-item">
            Dashboard
          </Link>

          <Link to="/assets" className="users-menu-item">
            Assets
          </Link>

          <Link to="/users" className="users-menu-item active">
            Users
          </Link>

          <Link to="/asset-requests" className="users-menu-item">
            Asset Requests
          </Link>

          <Link to="/maintenance" className="users-menu-item">
            Maintenance
          </Link>

          <Link to="/reports" className="users-menu-item">
            Reports
          </Link>

          <Link to="/settings" className="users-menu-item">
            Settings
          </Link>
        </nav>
      </aside>

      <main className="users-main">
        <header className="users-topbar">
          <div>
            <h2>User Management</h2>
            <p>Manage employees, technicians and their system access.</p>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setProfileOpen(!profileOpen)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 14px',
                border: '1px solid #e5e7eb',
                borderRadius: '10px',
                background: '#ffffff',
                cursor: 'pointer',
                color: '#1f2937',
                fontWeight: 600,
              }}
            >
              <span
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '50%',
                  background: '#e0e7ff',
                  color: '#3730a3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                }}
              >
                {getInitials(currentUser.name || 'Admin')}
              </span>

              <span>{currentUser.name || 'Admin User'}</span>
              <span>⌄</span>
            </button>

            {profileOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '52px',
                  right: 0,
                  width: '220px',
                  background: '#ffffff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '10px',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                  padding: '12px',
                  zIndex: 1000,
                }}
              >
                <div
                  style={{
                    padding: '8px',
                    borderBottom: '1px solid #e5e7eb',
                    marginBottom: '8px',
                  }}
                >
                  <strong>{currentUser.name || 'Admin User'}</strong>
                  <p
                    style={{
                      fontSize: '12px',
                      color: '#6b7280',
                      margin: '5px 0',
                    }}
                  >
                    {currentUser.email || ''}
                  </p>
                  <span style={{ fontSize: '12px', color: '#6b7280' }}>
                    Administrator
                  </span>
                </div>

                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  style={{
                    display: 'block',
                    padding: '10px',
                    textDecoration: 'none',
                    color: '#374151',
                    borderRadius: '6px',
                  }}
                >
                  Settings
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px',
                    border: 'none',
                    background: 'transparent',
                    color: '#dc2626',
                    cursor: 'pointer',
                    borderRadius: '6px',
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </header>

        <section className="users-content">
          <div className="users-breadcrumb">Dashboard / Users</div>

          <div className="users-stats">
            <div className="users-stat-card">
              <p>Total Accounts</p>
              <h2>{loading ? '...' : users.length}</h2>
            </div>

            <div className="users-stat-card">
              <p>Administrators</p>
              <h2>{loading ? '...' : adminCount}</h2>
            </div>

            <div className="users-stat-card">
              <p>Employees</p>
              <h2>{loading ? '...' : employeeCount}</h2>
            </div>

            <div className="users-stat-card">
              <p>Technicians</p>
              <h2>{loading ? '...' : technicianCount}</h2>
            </div>
          </div>

          <section className="users-table-section">
            <div className="users-section-heading">
              <div>
                <h2>All Users</h2>
                <p>View and manage registered employees and technicians.</p>
              </div>

              <button className="add-user-btn" onClick={handleAddClick}>
                + Add New User
              </button>
            </div>

            <div
              className="users-search"
              style={{
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                marginBottom: '16px',
                flexWrap: 'wrap',
              }}
            >
              <input
                type="text"
                placeholder="Search by name, email or role..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ flex: 1, minWidth: '180px' }}
              />

              <select
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                aria-label="Filter users by role"
                style={{
                  padding: '12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  background: '#ffffff',
                  minWidth: '150px',
                }}
              >
                <option value="All">All Roles</option>
                <option value="admin">Administrator</option>
                <option value="user">Employee</option>
                <option value="technician">Technician</option>
              </select>
            </div>

            <div className="users-table-wrapper">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Account</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="4" className="users-empty">
                        Loading users...
                      </td>
                    </tr>
                  ) : filteredUsers.length > 0 ? (
                    filteredUsers.map(user => (
                      <tr key={user._id}>
                        <td>
                          <div className="user-info">
                            <div className="user-table-avatar">
                              {getInitials(user.name)}
                            </div>

                            <div>
                              <strong>{user.name}</strong>
                              <span>{user.email}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className={`user-role-badge ${user.role}`}>
                            {getRoleName(user.role)}
                          </span>
                        </td>

                        <td>
                          <span className="user-status status-active">
                            Registered
                          </span>
                        </td>

                        <td>
                          <div className="user-actions">
                            <button
                              className="user-edit-btn"
                              type="button"
                              onClick={() => handleEditClick(user)}
                            >
                              Edit
                            </button>

                            <button
                              className="user-delete-btn"
                              type="button"
                              onClick={() => handleDeleteClick(user._id)}
                              disabled={String(user._id) === currentUserId}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="users-empty">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="users-count">
              Showing {filteredUsers.length} of {users.length} users
            </p>
          </section>
        </section>
      </main>

      {showForm && (
        <div className="users-modal-overlay">
          <div className="users-modal">
            <div className="users-modal-heading">
              <div>
                <h2>{editingUserId ? 'Edit User' : 'Add New Account'}</h2>
                <p>Enter the account information below.</p>
              </div>

              <button
                type="button"
                className="users-close-btn"
                onClick={closeForm}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="users-form-grid">
                <div>
                  <label>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div>
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter email address"
                    required
                  />
                </div>

                <div>
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>

                <div>
                  <label>Account Role</label>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    disabled={Boolean(isEditingCurrentUser)}
                    required
                  >
                    <option value="user">Employee</option>
                    <option value="technician">Technician</option>

                    {editingUserId && (
                      <option value="admin">Administrator</option>
                    )}
                  </select>

                  {isEditingCurrentUser && (
                    <small>
                      You cannot change your own administrator role here.
                    </small>
                  )}
                </div>

                {!editingUserId && (
                  <div>
                    <label>Password</label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Minimum 8 characters"
                      minLength="8"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="users-modal-actions">
                <button
                  type="button"
                  className="users-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="users-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingUserId
                      ? 'Update User'
                      : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Users;

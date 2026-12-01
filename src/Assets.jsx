import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from './services/api';
import './Assets.css';

function Assets() {
  const navigate = useNavigate();

  const [assets, setAssets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingAssetId, setEditingAssetId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const emptyForm = {
    id: '',
    name: '',
    category: '',
    brand: '',
    model: '',
    serial: '',
    purchaseDate: '',
    employee: '',
    department: '',
    location: '',
    status: 'Available',
  };

  const [formData, setFormData] = useState(emptyForm);

  const user = JSON.parse(localStorage.getItem('assetflow_user') || '{}');

  const formatAsset = asset => ({
    id: asset.assetId,
    name: asset.name,
    category: asset.category,
    brand: asset.brand || '',
    model: asset.model || '',
    serial: asset.serialNumber || '',
    purchaseDate: asset.purchaseDate
      ? new Date(asset.purchaseDate).toISOString().split('T')[0]
      : '',
    employee: asset.assignedUser?.name || asset.assignedTo || 'Unassigned',
    department: asset.department || '',
    location: asset.location || '',
    status: asset.status,
  });

  const fetchAssets = async () => {
    try {
      setLoading(true);

      const response = await API.get('/assets');

      const assetList = response.data.assets || response.data.data || [];

      setAssets(assetList.map(formatAsset));
    } catch (error) {
      console.error('Fetch assets error:', error);
      alert(
        error.response?.data?.message || 'Unable to load assets from server.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    alert('You have been logged out successfully!');
    navigate('/');
  };

  const handleAddClick = () => {
    setFormData({ ...emptyForm });
    setEditingAssetId(null);
    setShowForm(true);
  };

  const handleEditClick = asset => {
    setFormData({ ...asset });
    setEditingAssetId(asset.id);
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
    setEditingAssetId(null);
    setFormData({ ...emptyForm });
  };

  const handleSubmit = async e => {
    e.preventDefault();

    if (!formData.id.trim() || !formData.name.trim() || !formData.category) {
      alert('Please enter Asset ID, Name and Category.');
      return;
    }

    const assetData = {
      assetId: formData.id.trim(),
      name: formData.name.trim(),
      category: formData.category,
      brand: formData.brand.trim(),
      model: formData.model.trim(),
      serialNumber: formData.serial.trim(),
      purchaseDate: formData.purchaseDate || null,
      department: formData.department.trim(),
      location: formData.location.trim(),
      status: formData.status,
    };

    try {
      setSaving(true);

      if (editingAssetId) {
        await API.put(
          `/assets/${encodeURIComponent(editingAssetId)}`,
          assetData
        );

        alert('Asset updated successfully!');
      } else {
        await API.post('/assets', assetData);

        alert('Asset added successfully!');
      }

      closeForm();
      await fetchAssets();
    } catch (error) {
      console.error('Save asset error:', error);
      alert(error.response?.data?.message || 'Unable to save asset.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async assetId => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this asset?'
    );

    if (!confirmDelete) return;

    try {
      await API.delete(`/assets/${encodeURIComponent(assetId)}`);

      alert('Asset deleted successfully!');

      await fetchAssets();
    } catch (error) {
      console.error('Delete asset error:', error);
      alert(error.response?.data?.message || 'Unable to delete asset.');
    }
  };

  const filteredAssets = assets.filter(
    asset =>
      asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalAssets = assets.length;

  const assignedAssets = assets.filter(
    asset => asset.status === 'Assigned'
  ).length;

  const availableAssets = assets.filter(
    asset => asset.status === 'Available'
  ).length;

  const maintenanceAssets = assets.filter(
    asset => asset.status === 'Maintenance'
  ).length;

  return (
    <div className="assets-layout">
      <aside className="assets-sidebar">
        <div className="sidebar-brand">
          <h2>AssetFlow</h2>
          <p>IT Asset Management</p>
        </div>

        <div className="sidebar-profile">
          <div className="profile-avatar">AD</div>

          <div>
            <h4>{user.name || 'Admin User'}</h4>
            <span>Administrator</span>
          </div>
        </div>

        <nav className="assets-navigation">
          <p className="sidebar-heading">MENU</p>

          <Link to="/dashboard" className="menu-item">
            Dashboard
          </Link>

          <Link to="/assets" className="menu-item active">
            Assets
          </Link>

          <Link to="/users" className="menu-item">
            Users
          </Link>

          <Link to="/asset-requests" className="menu-item">
            Asset Requests
          </Link>

          <Link to="/maintenance" className="menu-item">
            <span>🛠</span> Maintenance
          </Link>

          <Link to="/reports" className="menu-item">
            Reports
          </Link>

          <Link to="/settings" className="menu-item">
            Settings
          </Link>
        </nav>
      </aside>

      <main className="assets-main">
        <header className="assets-topbar">
          <div>
            <h2>Asset Inventory</h2>
            <p>Manage and track your organization's IT assets.</p>
          </div>

          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="topbar-admin"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                font: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: '#e8efff',
                  color: '#3157a4',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '600',
                }}
              >
                AD
              </div>

              <div style={{ textAlign: 'left' }}>
                <strong>{user.name || 'Admin User'}</strong>
                <p style={{ margin: 0 }}>Administrator</p>
              </div>

              <span>{profileOpen ? '⌃' : '⌄'}</span>
            </button>

            {profileOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 12px)',
                  right: 0,
                  width: '260px',
                  background: '#ffffff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
                  padding: '16px',
                  zIndex: 1000,
                }}
              >
                <div style={{ paddingBottom: '12px' }}>
                  <strong style={{ display: 'block', color: '#172554' }}>
                    {user.name || 'Admin User'}
                  </strong>

                  <span
                    style={{
                      display: 'block',
                      color: '#64748b',
                      fontSize: '13px',
                      marginTop: '5px',
                    }}
                  >
                    {user.email || 'Email not available'}
                  </span>

                  <span
                    style={{
                      display: 'inline-block',
                      marginTop: '9px',
                      padding: '4px 9px',
                      background: '#eff6ff',
                      color: '#2563eb',
                      borderRadius: '6px',
                      fontSize: '12px',
                    }}
                  >
                    Administrator
                  </span>
                </div>

                <div
                  style={{
                    borderTop: '1px solid #e5e7eb',
                    paddingTop: '10px',
                  }}
                >
                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    style={{
                      display: 'block',
                      padding: '10px',
                      color: '#334155',
                      textDecoration: 'none',
                      borderRadius: '7px',
                    }}
                  >
                    ⚙ Settings
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      display: 'block',
                      width: '100%',
                      padding: '10px',
                      marginTop: '5px',
                      textAlign: 'left',
                      border: 'none',
                      borderRadius: '7px',
                      background: '#fff1f2',
                      color: '#dc2626',
                      cursor: 'pointer',
                      fontSize: '14px',
                    }}
                  >
                    ↪ Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <section className="assets-content">
          <div className="assets-breadcrumb">Dashboard / Assets</div>

          <div className="asset-stats">
            <div className="asset-stat-card">
              <p>Total Assets</p>
              <h2>{loading ? '...' : totalAssets}</h2>
            </div>

            <div className="asset-stat-card">
              <p>Assigned Assets</p>
              <h2>{loading ? '...' : assignedAssets}</h2>
            </div>

            <div className="asset-stat-card">
              <p>Available Assets</p>
              <h2>{loading ? '...' : availableAssets}</h2>
            </div>

            <div className="asset-stat-card">
              <p>Under Maintenance</p>
              <h2>{loading ? '...' : maintenanceAssets}</h2>
            </div>
          </div>

          <section className="asset-inventory">
            <div className="inventory-heading">
              <div>
                <h2>All Assets</h2>
                <p>View and manage registered IT assets.</p>
              </div>

              <button className="add-asset-btn" onClick={handleAddClick}>
                + Add New Asset
              </button>
            </div>

            <div className="inventory-toolbar">
              <input
                type="text"
                placeholder="Search by asset name or ID..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="asset-table-wrapper">
              <table className="asset-table">
                <thead>
                  <tr>
                    <th>Asset ID</th>
                    <th>Asset Name</th>
                    <th>Category</th>
                    <th>Assigned To</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="6">Loading assets...</td>
                    </tr>
                  ) : filteredAssets.length > 0 ? (
                    filteredAssets.map(asset => (
                      <tr key={asset.id}>
                        <td>{asset.id}</td>
                        <td>{asset.name}</td>
                        <td>{asset.category}</td>
                        <td>{asset.employee || 'Unassigned'}</td>
                        <td>
                          <span className="asset-status">{asset.status}</span>
                        </td>
                        <td>
                          <div className="asset-actions">
                            <button
                              className="edit-btn"
                              onClick={() => handleEditClick(asset)}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-btn"
                              onClick={() => handleDeleteClick(asset.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6">No assets found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="asset-count">
              Showing {filteredAssets.length} of {assets.length} assets
            </p>
          </section>
        </section>
      </main>

      {showForm && (
        <div className="asset-modal-overlay">
          <div className="asset-modal">
            <div className="modal-heading">
              <h2>{editingAssetId ? 'Edit Asset' : 'Add New Asset'}</h2>

              <button
                type="button"
                onClick={closeForm}
                className="modal-close-btn"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="asset-form-grid">
                <div>
                  <label>Asset ID</label>
                  <input
                    type="text"
                    name="id"
                    value={formData.id}
                    onChange={handleChange}
                    placeholder="Example: AST003"
                    disabled={Boolean(editingAssetId)}
                    required
                  />
                </div>

                <div>
                  <label>Asset Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter asset name"
                    required
                  />
                </div>

                <div>
                  <label>Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select category</option>
                    <option value="Laptop">Laptop</option>
                    <option value="Desktop">Desktop</option>
                    <option value="Printer">Printer</option>
                    <option value="Monitor">Monitor</option>
                    <option value="Accessory">Accessory</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label>Brand</label>
                  <input
                    type="text"
                    name="brand"
                    value={formData.brand}
                    onChange={handleChange}
                    placeholder="Enter brand"
                  />
                </div>

                <div>
                  <label>Model</label>
                  <input
                    type="text"
                    name="model"
                    value={formData.model}
                    onChange={handleChange}
                    placeholder="Enter model"
                  />
                </div>

                <div>
                  <label>Serial Number</label>
                  <input
                    type="text"
                    name="serial"
                    value={formData.serial}
                    onChange={handleChange}
                    placeholder="Enter serial number"
                  />
                </div>

                <div>
                  <label>Purchase Date</label>
                  <input
                    type="date"
                    name="purchaseDate"
                    value={formData.purchaseDate}
                    onChange={handleChange}
                  />
                </div>

                <div>
                  <label>Department</label>
                  <input
                    type="text"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="Enter department"
                  />
                </div>

                <div>
                  <label>Location</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="Enter location"
                  />
                </div>

                <div>
                  <label>Asset Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Available">Available</option>
                    <option value="Assigned">Assigned</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Retired">Retired</option>
                  </select>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-asset-btn"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingAssetId
                      ? 'Update Asset'
                      : 'Save Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Assets;

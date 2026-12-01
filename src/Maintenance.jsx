import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from './services/api';
import './Maintenance.css';

function Maintenance() {
  const navigate = useNavigate();

  const [assets, setAssets] = useState([]);
  const [repairRequests, setRepairRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('assetflow_user') || '{}');
    } catch {
      return {};
    }
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      const [assetResponse, requestResponse] = await Promise.all([
        API.get('/assets'),
        API.get('/asset-requests'),
      ]);

      setAssets(assetResponse.data.assets || []);
      setRepairRequests(requestResponse.data.requests || []);
    } catch (err) {
      console.error('Error fetching maintenance data:', err);

      setError(
        err.response?.data?.message ||
          'Unable to load maintenance records. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    navigate('/');
  };

  const totalAssets = assets.length;

  const maintenanceAssets = assets.filter(
    asset => asset.status === 'Maintenance'
  ).length;

  const availableAssets = assets.filter(
    asset => asset.status === 'Available'
  ).length;

  const assignedAssets = assets.filter(
    asset => asset.status === 'Assigned'
  ).length;

  const activeRepairRequests = repairRequests.filter(request => {
    if (
      request.requestType !== 'Repair Existing Asset' ||
      request.status !== 'Approved' ||
      request.repairStatus === 'Completed'
    ) {
      return false;
    }

    return assets.some(
      asset =>
        asset.assetId === request.assetId && asset.status === 'Maintenance'
    );
  });

  const completedRepairRequests = repairRequests.filter(
    request =>
      request.requestType === 'Repair Existing Asset' &&
      request.status === 'Approved' &&
      request.repairStatus === 'Completed'
  );

  const filteredAssets = assets.filter(asset => {
    const searchMatch =
      `${asset.assetId} ${asset.name} ${asset.category} ${asset.brand || ''} ${asset.assignedTo || ''}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

    const statusMatch = filterStatus === 'All' || asset.status === filterStatus;

    return searchMatch && statusMatch;
  });

  const updateAssetStatus = async (asset, newStatus) => {
    try {
      setUpdatingId(asset.assetId);
      setError('');

      await API.put(`/assets/${asset.assetId}`, {
        status: newStatus,
      });

      await fetchData();
    } catch (err) {
      console.error('Error updating asset:', err);

      setError(err.response?.data?.message || 'Unable to update asset status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const formatDate = date => {
    if (!date) return '-';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return '-';

    return parsedDate.toLocaleDateString('en-IN');
  };

  const initials = (currentUser.name || 'Admin').charAt(0).toUpperCase();

  return (
    <div className="maintenance-layout">
      <aside className="maintenance-sidebar">
        <div className="maintenance-brand">
          <div className="maintenance-brand-icon">A</div>
          <div>
            <h2>AssetFlow</h2>
            <p>IT Asset Management</p>
          </div>
        </div>

        <div className="maintenance-profile">
          <div className="maintenance-avatar">{initials}</div>
          <div>
            <h4>{currentUser.name || 'Admin User'}</h4>
            <span>Administrator</span>
          </div>
          <span className="maintenance-online-dot"></span>
        </div>

        <nav className="maintenance-navigation">
          <p className="maintenance-menu-heading">WORKSPACE</p>

          <Link to="/dashboard" className="maintenance-menu-item">
            <span className="menu-icon">▦</span>
            Dashboard
          </Link>

          <Link to="/assets" className="maintenance-menu-item">
            <span className="menu-icon">▣</span>
            Assets
          </Link>

          <Link to="/users" className="maintenance-menu-item">
            <span className="menu-icon">♙</span>
            Users
          </Link>

          <Link to="/asset-requests" className="maintenance-menu-item">
            <span className="menu-icon">▤</span>
            Asset Requests
          </Link>

          <Link to="/maintenance" className="maintenance-menu-item active">
            <span className="menu-icon">⚙</span>
            Maintenance
          </Link>

          <p className="maintenance-menu-heading secondary-heading">SYSTEM</p>

          <Link to="/reports" className="maintenance-menu-item">
            <span className="menu-icon">▥</span>
            Reports
          </Link>

          <Link to="/settings" className="maintenance-menu-item">
            <span className="menu-icon">⚙</span>
            Settings
          </Link>
        </nav>

        <div className="maintenance-sidebar-footer">
          <div className="footer-avatar">AF</div>
          <div>
            <strong>AssetFlow</strong>
            <small>Management System</small>
          </div>
        </div>
      </aside>

      <main className="maintenance-main">
        <header className="maintenance-header">
          <div className="header-heading">
            <span className="header-eyebrow">
              ASSET MANAGEMENT / OPERATIONS
            </span>
            <h1>Maintenance Management</h1>
            <p>Monitor and manage the maintenance status of your assets.</p>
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
                className="maintenance-header-avatar"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {initials}
              </span>

              <span>{currentUser.name || 'Admin User'}</span>
              <span>⌄</span>
            </button>

            {profileOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '55px',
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

        <section className="maintenance-content">
          <div className="maintenance-page-top">
            <div className="maintenance-breadcrumb">
              <Link to="/dashboard">Dashboard</Link>
              <span>/</span>
              <strong>Maintenance</strong>
            </div>

            <span className="maintenance-date-label">Maintenance overview</span>
          </div>

          <div className="maintenance-welcome">
            <div>
              <h2>Maintenance Overview</h2>
              <p>Manage the maintenance status of your registered assets.</p>
            </div>
          </div>

          <div className="maintenance-stats">
            <div className="maintenance-stat-card">
              <div className="maintenance-stat-top">
                <span className="stat-label">TOTAL ASSETS</span>
                <div className="maintenance-stat-icon blue">▤</div>
              </div>
              <h2>{loading ? '...' : totalAssets}</h2>
              <p className="stat-description">All registered assets</p>
            </div>

            <div className="maintenance-stat-card">
              <div className="maintenance-stat-top">
                <span className="stat-label">AVAILABLE</span>
                <div className="maintenance-stat-icon green">✓</div>
              </div>
              <h2>{loading ? '...' : availableAssets}</h2>
              <p className="stat-description">Ready for use</p>
            </div>

            <div className="maintenance-stat-card">
              <div className="maintenance-stat-top">
                <span className="stat-label">ASSIGNED</span>
                <div className="maintenance-stat-icon purple">♙</div>
              </div>
              <h2>{loading ? '...' : assignedAssets}</h2>
              <p className="stat-description">Currently assigned</p>
            </div>

            <div className="maintenance-stat-card">
              <div className="maintenance-stat-top">
                <span className="stat-label">MAINTENANCE</span>
                <div className="maintenance-stat-icon orange">⚙</div>
              </div>
              <h2>{loading ? '...' : maintenanceAssets}</h2>
              <p className="stat-description">Under maintenance</p>
            </div>
          </div>

          {error && (
            <p role="alert" style={{ color: 'red', padding: '10px' }}>
              {error}
              <button type="button" onClick={fetchData}>
                Retry
              </button>
            </p>
          )}

          {/* ACTIVE REPAIR REQUESTS */}

          <section className="maintenance-table-section">
            <div className="maintenance-section-header">
              <div>
                <span className="section-eyebrow">REPAIR REQUESTS</span>
                <h2>Approved Repair Requests</h2>
                <p>Approved repair requests currently under maintenance.</p>
              </div>

              <span className="maintenance-record-count">
                {activeRepairRequests.length} Repairs
              </span>
            </div>

            <div className="maintenance-table-wrapper">
              <table className="maintenance-table">
                <thead>
                  <tr>
                    <th>REQUEST ID</th>
                    <th>EMPLOYEE</th>
                    <th>DEPARTMENT</th>
                    <th>ASSET</th>
                    <th>ASSET ID</th>
                    <th>PROBLEM DESCRIPTION</th>
                    <th>TECHNICIAN</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="maintenance-empty">
                        Loading repair requests...
                      </td>
                    </tr>
                  ) : activeRepairRequests.length > 0 ? (
                    activeRepairRequests.map(request => (
                      <tr key={request._id}>
                        <td>
                          <strong className="maintenance-id">
                            {request.requestId}
                          </strong>
                        </td>

                        <td>
                          {request.employeeId?.name || request.employee || '-'}
                        </td>

                        <td>{request.department}</td>
                        <td>{request.asset}</td>
                        <td>{request.assetId}</td>
                        <td>{request.reason}</td>

                        <td>
                          {request.assignedTechnician?.name || 'Not assigned'}
                        </td>

                        <td>
                          <span className="maintenance-status in-progress">
                            {request.repairStatus || 'Under Maintenance'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="maintenance-empty">
                        <strong>No active repair requests</strong>
                        <p>
                          Approved repair requests will appear here when their
                          assets enter maintenance.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* COMPLETED MAINTENANCE HISTORY */}

          <section className="maintenance-table-section">
            <div className="maintenance-section-header">
              <div>
                <span className="section-eyebrow">MAINTENANCE RECORDS</span>
                <h2>Completed Maintenance History</h2>
                <p>
                  View previously completed repairs and technician work details.
                </p>
              </div>

              <span className="maintenance-record-count">
                {completedRepairRequests.length} Completed
              </span>
            </div>

            <div className="maintenance-table-wrapper">
              <table className="maintenance-table">
                <thead>
                  <tr>
                    <th>REQUEST ID</th>
                    <th>EMPLOYEE</th>
                    <th>ASSET</th>
                    <th>ASSET ID</th>
                    <th>TECHNICIAN</th>
                    <th>PROBLEM REPORTED</th>
                    <th>WORK PERFORMED</th>
                    <th>COMPLETED DATE</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="9" className="maintenance-empty">
                        Loading maintenance history...
                      </td>
                    </tr>
                  ) : completedRepairRequests.length > 0 ? (
                    completedRepairRequests.map(request => (
                      <tr key={request._id}>
                        <td>
                          <strong className="maintenance-id">
                            {request.requestId}
                          </strong>
                        </td>

                        <td>
                          {request.employeeId?.name || request.employee || '-'}
                        </td>

                        <td>{request.asset}</td>

                        <td>{request.assetId}</td>

                        <td>
                          {request.completedBy?.name ||
                            request.assignedTechnician?.name ||
                            'Not recorded'}
                        </td>

                        <td>{request.reason}</td>

                        <td style={{ minWidth: '180px', whiteSpace: 'normal' }}>
                          {request.technicianNotes || 'No work notes recorded'}
                        </td>

                        <td>{formatDate(request.completedAt)}</td>

                        <td>
                          <span
                            className="maintenance-status available"
                            style={{
                              background: '#e8f7ee',
                              color: '#15803d',
                            }}
                          >
                            Completed
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" className="maintenance-empty">
                        <div className="empty-state-icon">✓</div>
                        <strong>No completed repairs yet</strong>
                        <p>
                          Completed technician repair records will appear here.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="maintenance-table-footer">
              <span>
                Showing <strong>{completedRepairRequests.length}</strong>{' '}
                completed repair records
              </span>
              <span>AssetFlow Maintenance History</span>
            </div>
          </section>

          {/* REGISTERED ASSET RECORDS */}

          <section className="maintenance-table-section">
            <div className="maintenance-section-header">
              <div>
                <span className="section-eyebrow">ASSET MANAGEMENT</span>
                <h2>Asset Maintenance Records</h2>
                <p>
                  View all registered assets and update their maintenance
                  status.
                </p>
              </div>

              <span className="maintenance-record-count">
                {filteredAssets.length} Assets
              </span>
            </div>

            <div className="maintenance-toolbar">
              <div className="maintenance-search-wrap">
                <span>⌕</span>
                <input
                  type="text"
                  className="maintenance-search"
                  placeholder="Search by asset name, ID or category..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              <select
                className="maintenance-filter"
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Available">Available</option>
                <option value="Assigned">Assigned</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Retired">Retired</option>
              </select>
            </div>

            <div className="maintenance-table-wrapper">
              <table className="maintenance-table">
                <thead>
                  <tr>
                    <th>ASSET ID</th>
                    <th>ASSET DETAILS</th>
                    <th>CATEGORY</th>
                    <th>ASSIGNED TO</th>
                    <th>LOCATION</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="maintenance-empty">
                        Loading assets...
                      </td>
                    </tr>
                  ) : filteredAssets.length > 0 ? (
                    filteredAssets.map(asset => (
                      <tr key={asset._id}>
                        <td>
                          <strong className="maintenance-id">
                            {asset.assetId}
                          </strong>
                        </td>

                        <td>
                          <div className="maintenance-asset-info">
                            <strong>{asset.name}</strong>
                            <span>{asset.brand || 'N/A'}</span>
                          </div>
                        </td>

                        <td>{asset.category}</td>

                        <td>{asset.assignedTo || 'Unassigned'}</td>

                        <td>{asset.location || 'N/A'}</td>

                        <td>
                          <span
                            className={`maintenance-status ${
                              asset.status === 'Maintenance'
                                ? 'in-progress'
                                : asset.status.toLowerCase()
                            }`}
                          >
                            {asset.status}
                          </span>
                        </td>

                        <td>
                          <div className="maintenance-actions">
                            {asset.status === 'Available' && (
                              <button
                                type="button"
                                className="maintenance-edit-btn"
                                disabled={updatingId === asset.assetId}
                                onClick={() =>
                                  updateAssetStatus(asset, 'Maintenance')
                                }
                              >
                                {updatingId === asset.assetId
                                  ? 'Updating...'
                                  : 'Start Maintenance'}
                              </button>
                            )}

                            {asset.status === 'Maintenance' && (
                              <button
                                type="button"
                                className="maintenance-complete-btn"
                                disabled={updatingId === asset.assetId}
                                onClick={() =>
                                  updateAssetStatus(asset, 'Available')
                                }
                              >
                                {updatingId === asset.assetId
                                  ? 'Updating...'
                                  : 'Complete'}
                              </button>
                            )}

                            {asset.status === 'Assigned' && (
                              <span>Currently assigned</span>
                            )}

                            {asset.status === 'Retired' && (
                              <span>Not available</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="maintenance-empty">
                        <div className="empty-state-icon">⌕</div>
                        <strong>No assets found</strong>
                        <p>Try changing your search or filter.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="maintenance-table-footer">
              <span>
                Showing <strong>{filteredAssets.length}</strong> of{' '}
                <strong>{totalAssets}</strong> assets
              </span>
              <span>AssetFlow Maintenance</span>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default Maintenance;

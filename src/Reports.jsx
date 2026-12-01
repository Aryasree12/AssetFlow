import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from './services/api';
import './Reports.css';

function Reports() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [assets, setAssets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const navigate = useNavigate();

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('assetflow_user') || '{}');
    } catch {
      return {};
    }
  })();

  const userName = currentUser.name || 'Administrator';
  const userEmail = currentUser.email || 'Admin Account';

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const fetchReportData = async () => {
    try {
      setLoading(true);
      setError('');

      const [assetResponse, requestResponse] = await Promise.all([
        API.get('/assets'),
        API.get('/asset-requests'),
      ]);

      setAssets(assetResponse.data.assets || []);
      setRequests(requestResponse.data.requests || []);
    } catch (err) {
      console.error('Fetch report data error:', err);

      setError(
        err.response?.data?.message ||
          'Unable to load report data. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    navigate('/');
  };

  const totalAssets = assets.length;

  const availableAssets = assets.filter(
    asset => asset.status === 'Available'
  ).length;

  const assignedAssets = assets.filter(
    asset => asset.status === 'Assigned'
  ).length;

  const maintenanceAssets = assets.filter(
    asset => asset.status === 'Maintenance'
  ).length;

  const retiredAssets = assets.filter(
    asset => asset.status === 'Retired'
  ).length;

  const totalRequests = requests.length;

  const approvedRequests = requests.filter(
    request => request.status === 'Approved'
  ).length;

  const pendingRequests = requests.filter(
    request => request.status === 'Pending'
  ).length;

  const rejectedRequests = requests.filter(
    request => request.status === 'Rejected'
  ).length;

  const assetData = [
    {
      name: 'Available',
      count: availableAssets,
      color: 'available',
    },
    {
      name: 'Assigned',
      count: assignedAssets,
      color: 'assigned',
    },
    {
      name: 'Maintenance',
      count: maintenanceAssets,
      color: 'maintenance',
    },
  ];

  const requestData = [
    {
      label: 'Approved',
      count: approvedRequests,
      color: 'approved',
    },
    {
      label: 'Pending',
      count: pendingRequests,
      color: 'pending',
    },
    {
      label: 'Rejected',
      count: rejectedRequests,
      color: 'rejected',
    },
  ];

  const getPercentage = count => {
    if (!totalAssets) return 0;

    return Math.round((count / totalAssets) * 100);
  };

  const getRequestPercentage = count => {
    if (!totalRequests) return 0;

    return Math.round((count / totalRequests) * 100);
  };

  const formatDate = date => {
    if (!date) return '-';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return '-';

    return parsedDate.toLocaleDateString('en-IN');
  };

  const activities = [...assets]
    .sort((a, b) => {
      const dateA = new Date(
        a.updatedAt || a.createdAt || a.purchaseDate || 0
      ).getTime();

      const dateB = new Date(
        b.updatedAt || b.createdAt || b.purchaseDate || 0
      ).getTime();

      return dateB - dateA;
    })
    .slice(0, 5);

  const exportReport = () => {
    const rows = [
      ['AssetFlow - Live Asset Report'],
      [],
      ['ASSET SUMMARY'],
      ['Category', 'Count'],
      ['Total Assets', totalAssets],
      ['Available Assets', availableAssets],
      ['Assigned Assets', assignedAssets],
      ['Maintenance Assets', maintenanceAssets],
      ['Retired Assets', retiredAssets],
      [],
      ['ASSET REQUEST SUMMARY'],
      ['Request Status', 'Count'],
      ['Total Requests', totalRequests],
      ['Approved', approvedRequests],
      ['Pending', pendingRequests],
      ['Rejected', rejectedRequests],
      [],
      ['RECENT ASSET ACTIVITY'],
      ['Asset ID', 'Asset Name', 'Assigned To', 'Status', 'Last Updated'],
      ...activities.map(asset => [
        asset.assetId,
        asset.name,
        asset.assignedTo || 'Unassigned',
        asset.status,
        formatDate(asset.updatedAt || asset.createdAt || asset.purchaseDate),
      ]),
    ];

    const csv =
      '\uFEFF' +
      rows
        .map(row =>
          row
            .map(value => `"${String(value ?? '').replace(/"/g, '""')}"`)
            .join(',')
        )
        .join('\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'AssetFlow-Live-Report.csv';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="reports-layout">
      <aside className="reports-sidebar">
        <div className="reports-brand">
          <div className="reports-brand-icon">A</div>
          <div>
            <h2>AssetFlow</h2>
            <p>IT Asset Management</p>
          </div>
        </div>

        <div className="reports-admin-profile">
          <div className="reports-admin-avatar">{initials || 'AD'}</div>
          <div>
            <h4>{userName}</h4>
            <p>Administrator</p>
          </div>
          <span className="reports-online-dot"></span>
        </div>

        <p className="reports-menu-heading">MAIN MENU</p>

        <nav className="reports-navigation">
          <Link to="/dashboard" className="reports-nav-item">
            <span>▦</span> Dashboard
          </Link>

          <Link to="/assets" className="reports-nav-item">
            <span>▣</span> Assets
          </Link>

          <Link to="/users" className="reports-nav-item">
            <span>♙</span> Users
          </Link>

          <Link to="/asset-requests" className="reports-nav-item">
            <span>▤</span> Asset Requests
          </Link>

          <Link to="/maintenance" className="reports-nav-item">
            <span>⚙</span> Maintenance
          </Link>

          <Link to="/reports" className="reports-nav-item active">
            <span>▥</span> Reports
          </Link>

          <Link to="/settings" className="reports-nav-item">
            <span>⚙</span> Settings
          </Link>
        </nav>

        <div className="reports-sidebar-footer">
          <div className="reports-footer-icon">?</div>
          <div>
            <h4>Need help?</h4>
            <p>Contact support</p>
          </div>
        </div>
      </aside>

      <main className="reports-main">
        <header className="reports-topbar">
          <div>
            <p className="reports-topbar-label">ASSETFLOW / ANALYTICS</p>
            <h3>Reports & Analytics</h3>
          </div>

          <div className="reports-topbar-user">
            <div className="reports-notification">♧</div>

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
                  textAlign: 'left',
                  color: 'inherit',
                }}
              >
                <div className="reports-header-avatar">{initials || 'AD'}</div>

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

        <section className="reports-content">
          <div className="reports-page-heading">
            <div>
              <p className="reports-eyebrow">OVERVIEW</p>
              <h1>Reports</h1>
              <p className="reports-subtitle">
                Monitor asset performance and review your organization's
                activity.
              </p>
            </div>

            <button
              className="reports-export-btn"
              onClick={exportReport}
              disabled={loading || Boolean(error)}
            >
              ↓ Export Report
            </button>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                background: '#fff0f0',
                color: '#dc2626',
                padding: '12px 16px',
                borderRadius: '8px',
                marginBottom: '18px',
              }}
            >
              {error}
              <button
                type="button"
                onClick={fetchReportData}
                style={{
                  marginLeft: '12px',
                  border: 'none',
                  background: 'transparent',
                  color: '#dc2626',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Retry
              </button>
            </div>
          )}

          <div className="reports-stats-grid">
            <div className="reports-stat-card">
              <div className="reports-stat-icon blue">▣</div>
              <p>Total Assets</p>
              <h2>{loading ? '...' : totalAssets}</h2>
              <span>All registered assets</span>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-icon green">✓</div>
              <p>Available Assets</p>
              <h2>{loading ? '...' : availableAssets}</h2>
              <span>Ready for allocation</span>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-icon purple">♙</div>
              <p>Assigned Assets</p>
              <h2>{loading ? '...' : assignedAssets}</h2>
              <span>Currently in use</span>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-icon orange">⚙</div>
              <p>Under Maintenance</p>
              <h2>{loading ? '...' : maintenanceAssets}</h2>
              <span>Requires attention</span>
            </div>
          </div>

          <div className="reports-chart-grid">
            <section className="reports-panel">
              <div className="reports-panel-heading">
                <div>
                  <h3>Asset Distribution</h3>
                  <p>Overview of registered assets by status</p>
                </div>

                <span className="reports-panel-tag">Live Asset Summary</span>
              </div>

              <div className="reports-total-assets">
                <h2>{loading ? '...' : totalAssets}</h2>
                <p>Total registered assets</p>
              </div>

              <div className="reports-distribution-bar">
                {assetData.map(item => (
                  <div
                    key={item.name}
                    className={`reports-bar-segment ${item.color}`}
                    style={{
                      width: `${getPercentage(item.count)}%`,
                    }}
                  ></div>
                ))}
              </div>

              <div className="reports-legend">
                {assetData.map(item => (
                  <div className="reports-legend-item" key={item.name}>
                    <div className={`reports-legend-dot ${item.color}`}></div>

                    <div>
                      <p>{item.name}</p>
                      <h4>
                        {loading ? '...' : item.count}
                        <span> ({getPercentage(item.count)}%)</span>
                      </h4>
                    </div>
                  </div>
                ))}
              </div>

              <p style={{ marginTop: '15px', fontSize: '13px' }}>
                Retired assets: {loading ? '...' : retiredAssets}
              </p>
            </section>

            <section className="reports-panel">
              <div className="reports-panel-heading">
                <div>
                  <h3>Asset Request Summary</h3>
                  <p>Live employee request status overview</p>
                </div>

                <span className="reports-panel-tag">Live Request Summary</span>
              </div>

              <div className="reports-request-total">
                <h2>{loading ? '...' : totalRequests}</h2>
                <p>Total submitted requests</p>
              </div>

              <div className="reports-request-list">
                {requestData.map(item => (
                  <div className="reports-request-row" key={item.label}>
                    <div className="reports-request-label">
                      <span
                        className={`reports-request-dot ${item.color}`}
                      ></span>

                      {item.label}
                    </div>

                    <strong>{loading ? '...' : item.count}</strong>

                    <div className="reports-request-track">
                      <div
                        className={`reports-request-fill ${item.color}`}
                        style={{
                          width: `${getRequestPercentage(item.count)}%`,
                        }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="reports-panel reports-activity-panel">
            <div className="reports-panel-heading">
              <div>
                <h3>Recent Asset Activity</h3>
                <p>Latest registered and updated asset records</p>
              </div>

              <Link to="/assets" className="reports-view-all">
                View Assets →
              </Link>
            </div>

            <div className="reports-table-wrapper">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>ASSET ID</th>
                    <th>ASSET NAME</th>
                    <th>ASSIGNED TO</th>
                    <th>STATUS</th>
                    <th>LAST UPDATED</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="5">Loading asset activity...</td>
                    </tr>
                  ) : activities.length > 0 ? (
                    activities.map(asset => (
                      <tr key={asset._id}>
                        <td className="reports-asset-id">{asset.assetId}</td>

                        <td>{asset.name}</td>

                        <td>{asset.assignedTo || 'Unassigned'}</td>

                        <td>
                          <span
                            className={`reports-status ${String(asset.status || '').toLowerCase()}`}
                          >
                            {asset.status}
                          </span>
                        </td>

                        <td>
                          {formatDate(
                            asset.updatedAt ||
                              asset.createdAt ||
                              asset.purchaseDate
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5">No registered assets found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <p className="reports-disclaimer">
            All report statistics and recent asset activity are fetched directly
            from the AssetFlow database.
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: '12px',
            }}
          >
            <button
              type="button"
              className="reports-view-all"
              onClick={fetchReportData}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : '↻ Refresh Reports'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Reports;

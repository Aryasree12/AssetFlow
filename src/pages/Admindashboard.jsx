import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';
import './Admindashboard.css';

function AdminDashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalAssets: 0,
    availableAssets: 0,
    assignedAssets: 0,
    maintenanceAssets: 0,
    retiredAssets: 0,
    totalUsers: 0,
  });

  const [loading, setLoading] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const response = await API.get('/dashboard/stats');
        setStats(response.data.stats);
      } catch (error) {
        console.error('Dashboard statistics error:', error);
        alert('Unable to load dashboard statistics');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    alert('You have been logged out successfully!');
    navigate('/');
  };

  const user = JSON.parse(localStorage.getItem('assetflow_user') || '{}');

  const activities = [
    {
      name: 'Dell Latitude 5420',
      id: 'AST-001',
      employee: 'John Mathew',
      department: 'IT',
      status: 'Assigned',
      initials: 'JM',
    },
    {
      name: 'HP LaserJet Printer',
      id: 'AST-002',
      employee: 'Sarah Thomas',
      department: 'HR',
      status: 'Available',
      initials: 'ST',
    },
    {
      name: 'Lenovo ThinkPad',
      id: 'AST-003',
      employee: 'David Raj',
      department: 'Finance',
      status: 'Maintenance',
      initials: 'DR',
    },
    {
      name: 'Samsung Monitor',
      id: 'AST-004',
      employee: 'Anna Joseph',
      department: 'Operations',
      status: 'Assigned',
      initials: 'AJ',
    },
  ];

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">A</div>
          <div className="brand-details">
            <h2>AssetFlow</h2>
            <p>ASSET MANAGEMENT</p>
          </div>
        </div>

        <div className="sidebar-profile">
          <div className="admin-avatar">AD</div>
          <div className="profile-details">
            <h4>{user.name || 'Admin User'}</h4>
            <p>System Administrator</p>
          </div>
          <span className="online-indicator"></span>
        </div>

        <nav className="sidebar-menu">
          <p className="menu-heading">WORKSPACE</p>

          <Link to="/dashboard" className="menu-item active">
            <span className="menu-icon">▦</span>
            <span>Dashboard</span>
          </Link>

          <Link to="/assets" className="menu-item">
            <span className="menu-icon">▣</span>
            <span>Assets</span>
          </Link>

          <Link to="/users" className="menu-item">
            <span className="menu-icon">♙</span>
            <span>Users</span>
          </Link>

          <Link to="/asset-requests" className="menu-item">
            <span className="menu-icon">▤</span>
            <span>Asset Requests</span>
          </Link>

          <Link to="/maintenance" className="menu-item">
            <span className="menu-icon">⚙</span>
            <span>Maintenance</span>
          </Link>

          <p className="menu-heading management-heading">MANAGEMENT</p>

          <Link to="/reports" className="menu-item">
            <span className="menu-icon">▥</span>
            <span>Reports</span>
          </Link>

          <Link to="/settings" className="menu-item">
            <span className="menu-icon">⚙</span>
            <span>Settings</span>
          </Link>
        </nav>

        <button type="button" className="logout-button" onClick={handleLogout}>
          <span>↪</span>
          <span>Logout</span>
        </button>

        <div className="sidebar-footer">
          <div className="help-icon">?</div>
          <div>
            <strong>Need assistance?</strong>
            <p>Contact support team</p>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="dashboard-header">
          <div className="header-title">
            <h1>Dashboard</h1>
            <p>
              Welcome back, {user.name || 'Admin'}. Here's your workspace
              overview.
            </p>
          </div>

          <div className="header-right">
            <div className="header-date">
              <span>◷</span>
              <p>Asset Management</p>
            </div>

            <button
              className="notification-btn"
              type="button"
              aria-label="Notifications"
            >
              ♧<span></span>
            </button>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="header-admin"
                onClick={() => setProfileOpen(!profileOpen)}
                aria-expanded={profileOpen}
                style={{
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  font: 'inherit',
                  textAlign: 'left',
                }}
              >
                <div className="header-avatar">AD</div>

                <div>
                  <strong>{user.name || 'Admin User'}</strong>
                  <p>Administrator</p>
                </div>

                <span className="profile-arrow">{profileOpen ? '⌃' : '⌄'}</span>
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
          </div>
        </header>

        <section className="dashboard-page-content">
          <div className="dashboard-welcome">
            <div>
              <span className="dashboard-eyebrow">WORKSPACE OVERVIEW</span>
              <h2>Asset Management Overview</h2>
              <p>
                Track, manage and monitor your organization's IT assets from one
                centralized workspace.
              </p>
            </div>

            <Link to="/assets" className="dashboard-primary-btn">
              <span>＋</span> Manage Assets
            </Link>
          </div>

          <section className="stats-grid">
            <div className="stat-card">
              <div className="stat-card-top">
                <div>
                  <p>Total Assets</p>
                  <h2>{loading ? '...' : stats.totalAssets}</h2>
                </div>
                <div className="stat-icon blue">▣</div>
              </div>
              <div className="stat-bottom">
                <span>Total registered assets</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <div>
                  <p>Available Assets</p>
                  <h2>{loading ? '...' : stats.availableAssets}</h2>
                </div>
                <div className="stat-icon green">✓</div>
              </div>
              <div className="stat-bottom">
                <span>Ready for assignment</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <div>
                  <p>Assigned Assets</p>
                  <h2>{loading ? '...' : stats.assignedAssets}</h2>
                </div>
                <div className="stat-icon orange">♙</div>
              </div>
              <div className="stat-bottom">
                <span>Currently assigned</span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card-top">
                <div>
                  <p>Under Maintenance</p>
                  <h2>{loading ? '...' : stats.maintenanceAssets}</h2>
                </div>
                <div className="stat-icon red">⚠</div>
              </div>
              <div className="stat-bottom">
                <span className="stat-warning">Needs attention</span>
              </div>
            </div>
          </section>

          <section className="dashboard-content">
            <div className="dashboard-panel overview-panel">
              <div className="panel-header">
                <div>
                  <h3>Asset Distribution</h3>
                  <p>Overview of your current inventory</p>
                </div>
                <span className="panel-menu">•••</span>
              </div>

              <div className="overview-total">
                <span>Total Registered Assets</span>
                <h2>{loading ? '...' : stats.totalAssets}</h2>
              </div>

              <div className="overview-progress">
                <div
                  className="progress-available"
                  style={{
                    width: stats.totalAssets
                      ? `${(stats.availableAssets / stats.totalAssets) * 100}%`
                      : '0%',
                  }}
                ></div>

                <div
                  className="progress-assigned"
                  style={{
                    width: stats.totalAssets
                      ? `${(stats.assignedAssets / stats.totalAssets) * 100}%`
                      : '0%',
                  }}
                ></div>

                <div
                  className="progress-maintenance"
                  style={{
                    width: stats.totalAssets
                      ? `${(stats.maintenanceAssets / stats.totalAssets) * 100}%`
                      : '0%',
                  }}
                ></div>
              </div>

              <div className="overview-list">
                <div className="overview-item">
                  <div>
                    <span className="overview-dot blue-dot"></span>
                    Available
                  </div>
                  <strong>{loading ? '...' : stats.availableAssets}</strong>
                </div>

                <div className="overview-item">
                  <div>
                    <span className="overview-dot green-dot"></span>
                    Assigned
                  </div>
                  <strong>{loading ? '...' : stats.assignedAssets}</strong>
                </div>

                <div className="overview-item">
                  <div>
                    <span className="overview-dot orange-dot"></span>
                    Maintenance
                  </div>
                  <strong>{loading ? '...' : stats.maintenanceAssets}</strong>
                </div>
              </div>

              <Link to="/assets" className="overview-link">
                View complete inventory →
              </Link>
            </div>

            <div className="dashboard-panel activity-panel">
              <div className="panel-header">
                <div>
                  <h3>Recent Asset Activities</h3>
                  <p>Latest updates from your inventory</p>
                </div>

                <Link to="/assets" className="view-all-btn">
                  View All →
                </Link>
              </div>

              <div className="dashboard-table-wrapper">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>ASSET DETAILS</th>
                      <th>ASSET ID</th>
                      <th>ASSIGNED TO</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {activities.map(asset => (
                      <tr key={asset.id}>
                        <td>
                          <div className="asset-details">
                            <strong className="asset-name">{asset.name}</strong>
                            <span className="asset-department">
                              {asset.department} Department
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className="asset-id">{asset.id}</span>
                        </td>

                        <td>
                          <div className="employee-details">
                            <div className="employee-avatar">
                              {asset.initials}
                            </div>
                            <span>{asset.employee}</span>
                          </div>
                        </td>

                        <td>
                          <span
                            className={`status ${asset.status
                              .toLowerCase()
                              .replace(' ', '-')}`}
                          >
                            <span className="status-dot"></span>
                            {asset.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="activity-footer">
                Showing 4 sample asset records
              </div>
            </div>
          </section>

          <section className="quick-access-section">
            <div className="quick-access-heading">
              <div>
                <h3>Quick Access</h3>
                <p>Frequently used management tools</p>
              </div>
            </div>

            <div className="quick-access-grid">
              <Link to="/assets" className="quick-access-card">
                <div className="quick-access-icon blue">▣</div>
                <div>
                  <strong>Manage Assets</strong>
                  <p>View and update inventory</p>
                </div>
                <span className="quick-arrow">→</span>
              </Link>

              <Link to="/users" className="quick-access-card">
                <div className="quick-access-icon green">♙</div>
                <div>
                  <strong>Manage Users</strong>
                  <p>Manage employee details</p>
                </div>
                <span className="quick-arrow">→</span>
              </Link>

              <Link to="/asset-requests" className="quick-access-card">
                <div className="quick-access-icon orange">▤</div>
                <div>
                  <strong>Asset Requests</strong>
                  <p>Review employee requests</p>
                </div>
                <span className="quick-arrow">→</span>
              </Link>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from './services/api';
import './AssetRequests.css';

function AssetRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [assets, setAssets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [fulfillmentTarget, setFulfillmentTarget] = useState(null);
  const [assignmentTarget, setAssignmentTarget] = useState(null);

  const [selectedAssetId, setSelectedAssetId] = useState('');
  const [selectedTechnicianId, setSelectedTechnicianId] = useState('');

  const [profileOpen, setProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [fulfilling, setFulfilling] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('assetflow_user') || '{}');
    } catch {
      return {};
    }
  });

  const fetchRequests = async () => {
    try {
      const response = await API.get('/asset-requests');
      setRequests(response.data.requests || []);
    } catch (error) {
      console.error('Fetch requests error:', error);
      setErrorMessage(
        error.response?.data?.message || 'Unable to load asset requests.'
      );
    }
  };

  const fetchAssets = async () => {
    try {
      const response = await API.get('/assets');
      setAssets(response.data.assets || []);
    } catch (error) {
      console.error('Fetch assets error:', error);
    }
  };

  const fetchTechnicians = async () => {
    try {
      const response = await API.get('/asset-requests/technicians');
      setTechnicians(response.data.technicians || []);
    } catch (error) {
      console.error('Fetch technicians error:', error);
      setErrorMessage(
        error.response?.data?.message || 'Unable to load technicians.'
      );
    }
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setErrorMessage('');

      await Promise.all([fetchRequests(), fetchAssets(), fetchTechnicians()]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const availableAssets = assets.filter(
    asset =>
      asset.status === 'Available' &&
      !asset.assignedUser &&
      (!asset.assignedTo || asset.assignedTo === 'Unassigned')
  );

  const pending = requests.filter(r => r.status === 'Pending').length;
  const approved = requests.filter(r => r.status === 'Approved').length;
  const rejected = requests.filter(r => r.status === 'Rejected').length;

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    navigate('/');
  };

  const handleStatus = async (request, status) => {
    try {
      setUpdatingId(request._id);
      setErrorMessage('');
      setSuccessMessage('');

      const response = await API.put(`/asset-requests/${request._id}/status`, {
        status,
      });

      setSuccessMessage(response.data.message || 'Request status updated.');

      setSelectedRequest(null);
      await fetchRequests();
      await fetchAssets();
    } catch (error) {
      console.error('Update request error:', error);

      setErrorMessage(
        error.response?.data?.message || 'Unable to update request status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const openFulfillment = request => {
    setFulfillmentTarget(request);
    setSelectedAssetId('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleFulfill = async e => {
    e.preventDefault();

    if (!fulfillmentTarget || !selectedAssetId) {
      setErrorMessage('Please select an available asset.');
      return;
    }

    try {
      setFulfilling(true);
      setErrorMessage('');
      setSuccessMessage('');

      const response = await API.put(
        `/asset-requests/${fulfillmentTarget._id}/fulfill`,
        { assetId: selectedAssetId }
      );

      setSuccessMessage(
        response.data.message ||
          'Asset request fulfilled and assigned successfully!'
      );

      setFulfillmentTarget(null);
      setSelectedAssetId('');

      await fetchRequests();
      await fetchAssets();
    } catch (error) {
      console.error('Fulfill request error:', error);

      setErrorMessage(
        error.response?.data?.message || 'Unable to fulfill this request.'
      );
    } finally {
      setFulfilling(false);
    }
  };

  const openAssignment = request => {
    setAssignmentTarget(request);
    setSelectedTechnicianId(request.assignedTechnician?._id || '');
    setErrorMessage('');
    setSuccessMessage('');
  };

  const handleAssignTechnician = async e => {
    e.preventDefault();

    if (!assignmentTarget || !selectedTechnicianId) {
      setErrorMessage('Please select a technician.');
      return;
    }

    try {
      setAssigning(true);
      setErrorMessage('');
      setSuccessMessage('');

      const response = await API.put(
        `/asset-requests/${assignmentTarget._id}/assign-technician`,
        {
          technicianId: selectedTechnicianId,
        }
      );

      setAssignmentTarget(null);
      setSelectedTechnicianId('');

      setSuccessMessage(
        response.data.message || 'Repair assigned to technician successfully!'
      );

      await fetchRequests();
    } catch (error) {
      console.error('Assign technician error:', error);

      setErrorMessage(
        error.response?.data?.message || 'Unable to assign technician.'
      );
    } finally {
      setAssigning(false);
    }
  };

  const filteredRequests = requests.filter(request => {
    const searchText =
      `${request.requestId} ${request.employee} ${request.department} ${request.asset} ${request.status} ${request.requestType || ''} ${request.assetId || ''}`.toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === 'All' || request.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const getInitials = name =>
    String(name || 'User')
      .split(' ')
      .filter(Boolean)
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const formatDate = date => {
    if (!date) return '-';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return '-';

    return parsedDate.toLocaleDateString('en-IN');
  };

  const getFulfillmentLabel = request => {
    if (request.requestType === 'Repair Existing Asset') {
      return 'Not Applicable';
    }

    return request.fulfillmentStatus || 'Not Started';
  };

  const canAssignTechnician = request =>
    request.requestType === 'Repair Existing Asset' &&
    request.status === 'Approved' &&
    !['In Progress', 'Completed'].includes(request.repairStatus);

  return (
    <div className="requests-layout">
      <aside className="requests-sidebar">
        <div className="requests-brand">
          <div className="requests-brand-icon">A</div>
          <div>
            <h2>AssetFlow</h2>
            <p>IT Asset Management</p>
          </div>
        </div>

        <div className="requests-profile">
          <div className="requests-avatar">
            {getInitials(currentUser.name || 'Admin User')}
          </div>
          <div>
            <h4>{currentUser.name || 'Admin User'}</h4>
            <span>Administrator</span>
          </div>
          <span className="requests-online-dot"></span>
        </div>

        <nav className="requests-navigation">
          <p className="requests-menu-heading">WORKSPACE</p>

          <Link to="/dashboard" className="requests-menu-item">
            <span className="requests-nav-icon">▦</span>
            Dashboard
          </Link>

          <Link to="/assets" className="requests-menu-item">
            <span className="requests-nav-icon">▣</span>
            Assets
          </Link>

          <Link to="/users" className="requests-menu-item">
            <span className="requests-nav-icon">♙</span>
            Users
          </Link>

          <Link to="/asset-requests" className="requests-menu-item active">
            <span className="requests-nav-icon">▤</span>
            Asset Requests
            <span className="requests-nav-count">{pending}</span>
          </Link>

          <Link to="/maintenance" className="requests-menu-item">
            <span className="requests-nav-icon">⚙</span>
            Maintenance
          </Link>

          <p className="requests-menu-heading management-heading">MANAGEMENT</p>

          <Link to="/reports" className="requests-menu-item">
            <span className="requests-nav-icon">▥</span>
            Reports
          </Link>

          <Link to="/settings" className="requests-menu-item">
            <span className="requests-nav-icon">⚙</span>
            Settings
          </Link>
        </nav>

        <div className="requests-sidebar-footer">
          <div className="requests-help-icon">?</div>
          <div>
            <strong>Need help?</strong>
            <span>Contact support</span>
          </div>
        </div>
      </aside>

      <main className="requests-main">
        <header className="requests-topbar">
          <div className="requests-topbar-left">
            <span className="requests-mobile-brand">AssetFlow</span>
            <div className="requests-topbar-heading">
              <h1>Asset Requests</h1>
              <p>Manage and review employee asset requests</p>
            </div>
          </div>

          <div className="requests-topbar-right">
            <button
              className="requests-notification"
              type="button"
              aria-label="Notifications"
            >
              ♧{pending > 0 && <span></span>}
            </button>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setProfileOpen(!profileOpen)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: '10px',
                  background: '#ffffff',
                  cursor: 'pointer',
                  color: '#1f2937',
                  textAlign: 'left',
                }}
              >
                <div className="requests-admin-avatar">
                  {getInitials(currentUser.name || 'Admin User')}
                </div>

                <div>
                  <strong>{currentUser.name || 'Admin User'}</strong>
                  <span style={{ display: 'block' }}>Administrator</span>
                </div>

                <span>⌄</span>
              </button>

              {profileOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '58px',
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
                  <div style={{ padding: '8px' }}>
                    <strong>{currentUser.name || 'Admin User'}</strong>
                    <p style={{ fontSize: '12px', color: '#6b7280' }}>
                      {currentUser.email || ''}
                    </p>
                  </div>

                  <Link
                    to="/settings"
                    onClick={() => setProfileOpen(false)}
                    style={{
                      display: 'block',
                      padding: '10px',
                      textDecoration: 'none',
                      color: '#374151',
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
                    }}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <section className="requests-content">
          <div className="requests-breadcrumb">
            <Link to="/dashboard">Dashboard</Link>
            <span>/</span>
            <strong>Asset Requests</strong>
          </div>

          <div className="requests-page-heading">
            <div>
              <span className="requests-eyebrow">REQUEST MANAGEMENT</span>
              <h2>Request Overview</h2>
              <p>Track, review and manage all employee asset requests.</p>
            </div>
            <div className="requests-date-label">
              <span>◷</span> Request Center
            </div>
          </div>

          <div className="requests-stats">
            <div className="request-stat-card total-card">
              <div className="request-stat-top">
                <span>Total Requests</span>
                <div className="request-stat-icon">▤</div>
              </div>
              <h2>{loading ? '...' : requests.length}</h2>
              <p>All submitted requests</p>
            </div>

            <div className="request-stat-card pending-card">
              <div className="request-stat-top">
                <span>Pending</span>
                <div className="request-stat-icon">◷</div>
              </div>
              <h2>{loading ? '...' : pending}</h2>
              <p>Awaiting your review</p>
            </div>

            <div className="request-stat-card approved-card">
              <div className="request-stat-top">
                <span>Approved</span>
                <div className="request-stat-icon">✓</div>
              </div>
              <h2>{loading ? '...' : approved}</h2>
              <p>Requests approved</p>
            </div>

            <div className="request-stat-card rejected-card">
              <div className="request-stat-top">
                <span>Rejected</span>
                <div className="request-stat-icon">×</div>
              </div>
              <h2>{loading ? '...' : rejected}</h2>
              <p>Requests declined</p>
            </div>
          </div>

          {successMessage && (
            <div className="settings-message" role="status">
              {successMessage}
              <button type="button" onClick={() => setSuccessMessage('')}>
                ×
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="requests-empty" role="alert">
              {errorMessage}
              <button type="button" onClick={() => setErrorMessage('')}>
                ×
              </button>
            </div>
          )}

          <section className="requests-table-section">
            <div className="requests-section-heading">
              <div>
                <h2>All Asset Requests</h2>
                <p>Review, approve, assign and fulfill employee requests.</p>
              </div>

              <span className="requests-record-count">
                {loading ? 'Loading...' : `${filteredRequests.length} records`}
              </span>
            </div>

            <div className="requests-toolbar">
              <div className="requests-search">
                <span>⌕</span>
                <input
                  type="text"
                  placeholder="Search by employee, asset or request ID..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <select
                className="requests-filter"
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                aria-label="Filter requests by status"
              >
                <option value="All">All statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="requests-table-wrapper">
              <table className="requests-table">
                <thead>
                  <tr>
                    <th>REQUEST ID</th>
                    <th>EMPLOYEE</th>
                    <th>DEPARTMENT</th>
                    <th>REQUESTED ASSET</th>
                    <th>REQUEST DATE</th>
                    <th>STATUS</th>
                    <th>FULFILLMENT / REPAIR</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="8" className="requests-empty">
                        Loading requests...
                      </td>
                    </tr>
                  ) : filteredRequests.length > 0 ? (
                    filteredRequests.map(request => (
                      <tr key={request._id}>
                        <td>
                          <span className="requests-id">
                            {request.requestId}
                          </span>
                        </td>

                        <td>
                          <div className="requests-employee">
                            <div className="requests-employee-avatar">
                              {getInitials(request.employee)}
                            </div>
                            <strong>{request.employee}</strong>
                          </div>
                        </td>

                        <td>
                          <span className="requests-department">
                            {request.department}
                          </span>
                        </td>

                        <td>
                          <strong className="requests-asset-name">
                            {request.asset}
                          </strong>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '11px',
                              color: '#6b7280',
                              marginTop: '4px',
                            }}
                          >
                            {request.requestType || 'New Asset'}
                          </span>
                        </td>

                        <td>{formatDate(request.date)}</td>

                        <td>
                          <span
                            className={`request-status ${request.status.toLowerCase()}`}
                          >
                            <span className="request-status-dot"></span>
                            {request.status}
                          </span>
                        </td>

                        <td>
                          {request.requestType === 'Repair Existing Asset' ? (
                            <div>
                              <strong>
                                {request.repairStatus || 'Not Assigned'}
                              </strong>
                              {request.assignedTechnician?.name && (
                                <span
                                  style={{
                                    display: 'block',
                                    fontSize: '11px',
                                    color: '#6b7280',
                                    marginTop: '4px',
                                  }}
                                >
                                  {request.assignedTechnician.name}
                                </span>
                              )}
                            </div>
                          ) : (
                            <div>
                              <strong>{getFulfillmentLabel(request)}</strong>
                              {request.fulfilledAsset && (
                                <span
                                  style={{
                                    display: 'block',
                                    fontSize: '11px',
                                    color: '#6b7280',
                                    marginTop: '4px',
                                  }}
                                >
                                  {request.fulfilledAsset.assetId}
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        <td>
                          <div className="request-actions">
                            <button
                              className="request-view-btn"
                              type="button"
                              onClick={() => setSelectedRequest(request)}
                            >
                              View
                            </button>

                            {request.status === 'Pending' && (
                              <>
                                <button
                                  className="request-approve-btn"
                                  type="button"
                                  disabled={updatingId === request._id}
                                  onClick={() =>
                                    handleStatus(request, 'Approved')
                                  }
                                >
                                  ✓
                                </button>

                                <button
                                  className="request-reject-btn"
                                  type="button"
                                  disabled={updatingId === request._id}
                                  onClick={() =>
                                    handleStatus(request, 'Rejected')
                                  }
                                >
                                  ×
                                </button>
                              </>
                            )}

                            {canAssignTechnician(request) && (
                              <button
                                type="button"
                                className="request-approve-btn"
                                onClick={() => openAssignment(request)}
                                disabled={assigning}
                              >
                                {request.assignedTechnician
                                  ? 'Change Technician'
                                  : 'Assign Technician'}
                              </button>
                            )}

                            {request.status === 'Approved' &&
                              request.requestType === 'New Asset' &&
                              request.fulfillmentStatus !== 'Fulfilled' && (
                                <button
                                  type="button"
                                  className="request-approve-btn"
                                  disabled={fulfilling}
                                  onClick={() => openFulfillment(request)}
                                >
                                  Fulfill
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="requests-empty">
                        <div className="requests-empty-icon">⌕</div>
                        <strong>No requests found</strong>
                        <span>
                          No saved requests match your search or status filter.
                        </span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="requests-table-footer">
              Showing <strong>{filteredRequests.length}</strong> of{' '}
              <strong>{requests.length}</strong> requests
            </div>
          </section>
        </section>
      </main>

      {assignmentTarget && (
        <div
          className="request-modal-overlay"
          onClick={() => {
            if (!assigning) setAssignmentTarget(null);
          }}
        >
          <div className="request-modal" onClick={e => e.stopPropagation()}>
            <div className="request-modal-header">
              <div>
                <span className="requests-eyebrow">TECHNICIAN ASSIGNMENT</span>
                <h2>Assign Repair Job</h2>
                <p>{assignmentTarget.requestId}</p>
              </div>

              <button
                className="request-modal-x"
                type="button"
                disabled={assigning}
                onClick={() => setAssignmentTarget(null)}
              >
                ×
              </button>
            </div>

            <div className="request-detail-grid">
              <div>
                <span>Employee</span>
                <strong>{assignmentTarget.employee}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{assignmentTarget.department}</strong>
              </div>

              <div>
                <span>Asset</span>
                <strong>{assignmentTarget.asset}</strong>
              </div>

              <div>
                <span>Asset ID</span>
                <strong>{assignmentTarget.assetId}</strong>
              </div>

              <div className="request-detail-full">
                <span>Reported Problem</span>
                <strong>{assignmentTarget.reason}</strong>
              </div>
            </div>

            <form onSubmit={handleAssignTechnician}>
              <label
                style={{
                  display: 'block',
                  marginTop: '20px',
                  fontWeight: 600,
                  color: '#374151',
                }}
              >
                Select Technician
                <select
                  value={selectedTechnicianId}
                  onChange={e => setSelectedTechnicianId(e.target.value)}
                  required
                  disabled={assigning || technicians.length === 0}
                  style={{
                    display: 'block',
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '8px',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    background: '#ffffff',
                  }}
                >
                  <option value="">Choose a technician</option>

                  {technicians.map(technician => (
                    <option key={technician._id} value={technician._id}>
                      {technician.name} - {technician.email}
                    </option>
                  ))}
                </select>
              </label>

              {technicians.length === 0 && (
                <p
                  style={{
                    color: '#b45309',
                    fontSize: '13px',
                    marginTop: '10px',
                  }}
                >
                  No technician accounts found. Create a Technician account from
                  the Users page first.
                </p>
              )}

              <div className="request-modal-actions">
                <button
                  type="submit"
                  className="request-approve-btn"
                  disabled={assigning || !selectedTechnicianId}
                >
                  {assigning ? 'Assigning...' : 'Confirm Assignment'}
                </button>

                <button
                  type="button"
                  className="request-close-btn"
                  disabled={assigning}
                  onClick={() => setAssignmentTarget(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {fulfillmentTarget && (
        <div
          className="request-modal-overlay"
          onClick={() => {
            if (!fulfilling) setFulfillmentTarget(null);
          }}
        >
          <div className="request-modal" onClick={e => e.stopPropagation()}>
            <div className="request-modal-header">
              <div>
                <span className="requests-eyebrow">ASSET FULFILLMENT</span>
                <h2>Fulfill Asset Request</h2>
                <p>{fulfillmentTarget.requestId}</p>
              </div>

              <button
                className="request-modal-x"
                type="button"
                disabled={fulfilling}
                onClick={() => setFulfillmentTarget(null)}
              >
                ×
              </button>
            </div>

            <div className="request-detail-grid">
              <div>
                <span>Employee</span>
                <strong>{fulfillmentTarget.employee}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{fulfillmentTarget.department}</strong>
              </div>

              <div className="request-detail-full">
                <span>Requested Asset</span>
                <strong>{fulfillmentTarget.asset}</strong>
              </div>
            </div>

            <form onSubmit={handleFulfill}>
              <label
                style={{
                  display: 'block',
                  marginTop: '20px',
                  color: '#374151',
                  fontWeight: 600,
                }}
              >
                Select Available Registered Asset
                <select
                  value={selectedAssetId}
                  onChange={e => setSelectedAssetId(e.target.value)}
                  required
                  disabled={fulfilling || availableAssets.length === 0}
                  style={{
                    display: 'block',
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '8px',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    background: '#ffffff',
                  }}
                >
                  <option value="">Select an available asset</option>

                  {availableAssets.map(asset => (
                    <option key={asset._id} value={asset.assetId}>
                      {asset.assetId} - {asset.name} ({asset.category})
                    </option>
                  ))}
                </select>
              </label>

              {availableAssets.length === 0 && (
                <p style={{ color: '#b45309', fontSize: '13px' }}>
                  No unassigned available assets are currently registered.
                  Register an available asset before fulfilling.
                </p>
              )}

              <div className="request-modal-actions">
                <button
                  type="submit"
                  className="request-approve-btn"
                  disabled={fulfilling || !selectedAssetId}
                >
                  {fulfilling ? 'Processing...' : 'Confirm Fulfillment'}
                </button>

                <button
                  type="button"
                  className="request-close-btn"
                  disabled={fulfilling}
                  onClick={() => setFulfillmentTarget(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedRequest && (
        <div
          className="request-modal-overlay"
          onClick={() => setSelectedRequest(null)}
        >
          <div className="request-modal" onClick={e => e.stopPropagation()}>
            <div className="request-modal-header">
              <div>
                <span className="requests-eyebrow">REQUEST INFORMATION</span>
                <h2>Request Details</h2>
                <p>{selectedRequest.requestId}</p>
              </div>

              <button
                className="request-modal-x"
                type="button"
                onClick={() => setSelectedRequest(null)}
              >
                ×
              </button>
            </div>

            <div className="request-modal-employee">
              <div className="requests-employee-avatar large">
                {getInitials(selectedRequest.employee)}
              </div>
              <div>
                <strong>{selectedRequest.employee}</strong>
                <span>{selectedRequest.department} Department</span>
              </div>
            </div>

            <div className="request-detail-grid">
              <div>
                <span>Request Type</span>
                <strong>{selectedRequest.requestType || 'New Asset'}</strong>
              </div>

              <div>
                <span>Requested Asset</span>
                <strong>{selectedRequest.asset}</strong>
              </div>

              {selectedRequest.assetId && (
                <div>
                  <span>Asset ID</span>
                  <strong>{selectedRequest.assetId}</strong>
                </div>
              )}

              <div>
                <span>Request Date</span>
                <strong>{formatDate(selectedRequest.date)}</strong>
              </div>

              <div className="request-detail-full">
                <span>Reason for Request</span>
                <strong>{selectedRequest.reason}</strong>
              </div>

              <div className="request-detail-full">
                <span>Current Status</span>
                <strong>{selectedRequest.status}</strong>
              </div>

              {selectedRequest.requestType === 'Repair Existing Asset' && (
                <>
                  <div>
                    <span>Repair Status</span>
                    <strong>
                      {selectedRequest.repairStatus || 'Not Assigned'}
                    </strong>
                  </div>

                  <div>
                    <span>Assigned Technician</span>
                    <strong>
                      {selectedRequest.assignedTechnician?.name ||
                        'Not assigned'}
                    </strong>
                  </div>

                  {selectedRequest.completedAt && (
                    <div className="request-detail-full">
                      <span>Completed Date</span>
                      <strong>{formatDate(selectedRequest.completedAt)}</strong>
                    </div>
                  )}

                  {selectedRequest.technicianNotes && (
                    <div className="request-detail-full">
                      <span>Technician Notes</span>
                      <strong>{selectedRequest.technicianNotes}</strong>
                    </div>
                  )}
                </>
              )}

              {selectedRequest.requestType !== 'Repair Existing Asset' && (
                <div className="request-detail-full">
                  <span>Fulfillment Status</span>
                  <strong>{getFulfillmentLabel(selectedRequest)}</strong>
                </div>
              )}

              {selectedRequest.fulfilledAsset && (
                <div className="request-detail-full">
                  <span>Assigned Registered Asset</span>
                  <strong>
                    {selectedRequest.fulfilledAsset.assetId} -{' '}
                    {selectedRequest.fulfilledAsset.name}
                  </strong>
                </div>
              )}
            </div>

            {selectedRequest.status === 'Pending' && (
              <div className="request-modal-actions">
                <button
                  className="request-approve-btn"
                  type="button"
                  disabled={updatingId === selectedRequest._id}
                  onClick={() => handleStatus(selectedRequest, 'Approved')}
                >
                  ✓ Approve Request
                </button>

                <button
                  className="request-reject-btn"
                  type="button"
                  disabled={updatingId === selectedRequest._id}
                  onClick={() => handleStatus(selectedRequest, 'Rejected')}
                >
                  × Reject Request
                </button>
              </div>
            )}

            {canAssignTechnician(selectedRequest) && (
              <div className="request-modal-actions">
                <button
                  className="request-approve-btn"
                  type="button"
                  onClick={() => {
                    const request = selectedRequest;
                    setSelectedRequest(null);
                    openAssignment(request);
                  }}
                >
                  {selectedRequest.assignedTechnician
                    ? 'Change Technician'
                    : 'Assign Technician'}
                </button>
              </div>
            )}

            {selectedRequest.status === 'Approved' &&
              selectedRequest.requestType === 'New Asset' &&
              selectedRequest.fulfillmentStatus !== 'Fulfilled' && (
                <div className="request-modal-actions">
                  <button
                    className="request-approve-btn"
                    type="button"
                    onClick={() => {
                      const request = selectedRequest;
                      setSelectedRequest(null);
                      openFulfillment(request);
                    }}
                  >
                    Fulfill Request
                  </button>
                </div>
              )}

            <button
              type="button"
              onClick={() => setSelectedRequest(null)}
              className="request-close-btn"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AssetRequests;

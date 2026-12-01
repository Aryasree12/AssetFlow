import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import './TechnicianDashboard.css';

function TechnicianDashboard() {
  const navigate = useNavigate();

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('assetflow_user') || '{}');
    } catch {
      return {};
    }
  });

  const [repairs, setRepairs] = useState([]);
  const [notes, setNotes] = useState({});
  const [activeSection, setActiveSection] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);

  const fetchRepairs = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await API.get('/asset-requests/my-assigned-repairs');

      setRepairs(response.data.requests || []);
    } catch (err) {
      console.error('Fetch assigned repairs error:', err);

      setError(
        err.response?.data?.message ||
          'Unable to load your assigned repair jobs.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepairs();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    navigate('/');
  };

  const handleStartRepair = async request => {
    try {
      setBusyId(request._id);
      setError('');
      setMessage('');

      const response = await API.put(
        `/asset-requests/${request._id}/start-repair`
      );

      setMessage(response.data.message || 'Repair started successfully.');

      await fetchRepairs();
    } catch (err) {
      console.error('Start repair error:', err);

      setError(err.response?.data?.message || 'Unable to start this repair.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteRepair = async request => {
    const technicianNotes = (notes[request._id] || '').trim();

    if (!technicianNotes) {
      setError('Please enter the repair work performed before completing.');
      return;
    }

    const confirmed = window.confirm(
      'Are you sure this repair has been completed?'
    );

    if (!confirmed) return;

    try {
      setBusyId(request._id);
      setError('');
      setMessage('');

      const response = await API.put(
        `/asset-requests/${request._id}/complete-repair`,
        { technicianNotes }
      );

      setMessage(response.data.message || 'Repair completed successfully.');

      setNotes(previous => {
        const updated = { ...previous };
        delete updated[request._id];
        return updated;
      });

      await fetchRepairs();
    } catch (err) {
      console.error('Complete repair error:', err);

      setError(
        err.response?.data?.message || 'Unable to complete this repair.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const assignedCount = repairs.filter(
    repair => repair.repairStatus === 'Assigned'
  ).length;

  const inProgressCount = repairs.filter(
    repair => repair.repairStatus === 'In Progress'
  ).length;

  const getDate = date => {
    if (!date) return '-';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return '-';

    return parsedDate.toLocaleDateString('en-IN');
  };

  const initials = (currentUser.name || 'Technician')
    .split(' ')
    .filter(Boolean)
    .map(part => part[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  return (
    <div className="technician-layout">
      <aside className="technician-sidebar">
        <div className="technician-brand">
          <div className="technician-brand-icon">A</div>
          <div>
            <h2>AssetFlow</h2>
            <p>IT Asset Management</p>
          </div>
        </div>

        <div className="technician-profile">
          <div className="technician-avatar">{initials}</div>
          <div>
            <h4>{currentUser.name || 'Technician'}</h4>
            <span>Technician</span>
          </div>
          <span className="technician-online-dot"></span>
        </div>

        <p className="technician-menu-heading">WORKSPACE</p>

        <button
          type="button"
          className={`technician-menu-item ${
            activeSection === 'dashboard' ? 'active' : ''
          }`}
          onClick={() => {
            setActiveSection('dashboard');
            setMessage('');
            setError('');
          }}
        >
          <span>▦</span>
          My Dashboard
        </button>

        <button
          type="button"
          className={`technician-menu-item ${
            activeSection === 'jobs' ? 'active' : ''
          }`}
          onClick={() => {
            setActiveSection('jobs');
            setMessage('');
            setError('');
          }}
        >
          <span>⚙</span>
          My Repair Jobs
        </button>

        <div className="technician-sidebar-footer">
          <div className="technician-footer-icon">AF</div>
          <div>
            <strong>AssetFlow</strong>
            <span>Technician Workspace</span>
          </div>
        </div>
      </aside>

      <main className="technician-main">
        <header className="technician-topbar">
          <div>
            <span className="technician-eyebrow">TECHNICIAN WORKSPACE</span>

            <h1>
              {activeSection === 'dashboard'
                ? 'My Dashboard'
                : 'My Repair Jobs'}
            </h1>

            <p>
              {activeSection === 'dashboard'
                ? 'Overview of your repair activities.'
                : 'View and manage your assigned repair jobs.'}
            </p>
          </div>

          <div className="technician-user-menu">
            <button type="button" onClick={() => setProfileOpen(!profileOpen)}>
              <div className="technician-header-avatar">{initials}</div>
              <span>{currentUser.name || 'Technician'}</span>
              <span>⌄</span>
            </button>

            {profileOpen && (
              <div className="technician-dropdown">
                <strong>{currentUser.name || 'Technician'}</strong>
                <span>{currentUser.email || ''}</span>

                <button type="button" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        </header>

        <section className="technician-content">
          {message && (
            <div className="technician-success" role="status">
              {message}
              <button type="button" onClick={() => setMessage('')}>
                ×
              </button>
            </div>
          )}

          {error && (
            <div className="technician-error" role="alert">
              {error}
              <button type="button" onClick={() => setError('')}>
                ×
              </button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <>
              <div className="technician-welcome">
                <div>
                  <h2>Welcome, {currentUser.name || 'Technician'}!</h2>
                  <p>Here is an overview of your assigned repair activities.</p>
                </div>

                <button
                  type="button"
                  className="technician-refresh-btn"
                  onClick={fetchRepairs}
                  disabled={loading}
                >
                  {loading ? 'Loading...' : '↻ Refresh'}
                </button>
              </div>

              <div className="technician-stats">
                <div className="technician-stat-card">
                  <span>MY ASSIGNED JOBS</span>
                  <h2>{loading ? '...' : repairs.length}</h2>
                  <p>Total active repair jobs</p>
                </div>

                <div className="technician-stat-card">
                  <span>ASSIGNED</span>
                  <h2>{loading ? '...' : assignedCount}</h2>
                  <p>Waiting to be started</p>
                </div>

                <div className="technician-stat-card">
                  <span>IN PROGRESS</span>
                  <h2>{loading ? '...' : inProgressCount}</h2>
                  <p>Currently being repaired</p>
                </div>
              </div>

              <section className="technician-jobs-section">
                <div className="technician-section-heading">
                  <div>
                    <span>DASHBOARD OVERVIEW</span>
                    <h2>Repair Activity</h2>
                    <p>Keep track of the repair work assigned to you.</p>
                  </div>
                </div>

                {loading ? (
                  <div className="technician-empty">
                    Loading your dashboard...
                  </div>
                ) : (
                  <div style={{ padding: '15px 0' }}>
                    <h3>
                      {repairs.length === 0
                        ? 'No active repair jobs'
                        : `You have ${repairs.length} active repair job(s).`}
                    </h3>

                    <p style={{ color: '#8492a8', fontSize: '13px' }}>
                      {repairs.length === 0
                        ? 'New repair assignments from the Administrator will appear in My Repair Jobs.'
                        : 'Open My Repair Jobs to view the repair details and update their progress.'}
                    </p>

                    <button
                      type="button"
                      className="technician-start-btn"
                      style={{ marginTop: '12px' }}
                      onClick={() => setActiveSection('jobs')}
                    >
                      View My Repair Jobs
                    </button>
                  </div>
                )}
              </section>
            </>
          )}

          {activeSection === 'jobs' && (
            <>
              <div className="technician-welcome">
                <div>
                  <h2>My Assigned Repair Jobs</h2>
                  <p>
                    View employee details, asset information and reported
                    problems.
                  </p>
                </div>

                <button
                  type="button"
                  className="technician-refresh-btn"
                  onClick={fetchRepairs}
                  disabled={loading}
                >
                  {loading ? 'Loading...' : '↻ Refresh'}
                </button>
              </div>

              <section className="technician-jobs-section">
                <div className="technician-section-heading">
                  <div>
                    <span>REPAIR MANAGEMENT</span>
                    <h2>Assigned Repair Requests</h2>
                    <p>
                      Only repair jobs assigned to your technician account
                      appear here.
                    </p>
                  </div>

                  <span className="technician-job-count">
                    {repairs.length} Active Jobs
                  </span>
                </div>

                {loading ? (
                  <div className="technician-empty">
                    Loading assigned repair jobs...
                  </div>
                ) : repairs.length > 0 ? (
                  <div className="technician-job-list">
                    {repairs.map(request => (
                      <article
                        className="technician-job-card"
                        key={request._id}
                      >
                        <div className="technician-job-header">
                          <div>
                            <span className="technician-request-id">
                              {request.requestId}
                            </span>

                            <h3>{request.asset}</h3>

                            <p>Asset ID: {request.assetId || '-'}</p>
                          </div>

                          <span
                            className={`technician-job-status ${request.repairStatus.toLowerCase().replace(' ', '-')}`}
                          >
                            {request.repairStatus}
                          </span>
                        </div>

                        <div className="technician-job-details">
                          <div>
                            <span>EMPLOYEE</span>
                            <strong>
                              {request.employeeId?.name ||
                                request.employee ||
                                '-'}
                            </strong>
                          </div>

                          <div>
                            <span>DEPARTMENT</span>
                            <strong>{request.department}</strong>
                          </div>

                          <div>
                            <span>REQUEST DATE</span>
                            <strong>{getDate(request.date)}</strong>
                          </div>
                        </div>

                        <div className="technician-problem">
                          <span>REPORTED PROBLEM</span>
                          <p>{request.reason}</p>
                        </div>

                        {request.repairStatus === 'Assigned' && (
                          <button
                            type="button"
                            className="technician-start-btn"
                            disabled={busyId === request._id}
                            onClick={() => handleStartRepair(request)}
                          >
                            {busyId === request._id
                              ? 'Starting...'
                              : 'Start Repair'}
                          </button>
                        )}

                        {request.repairStatus === 'In Progress' && (
                          <div className="technician-completion-form">
                            <label htmlFor={`notes-${request._id}`}>
                              Repair Work Performed
                            </label>

                            <textarea
                              id={`notes-${request._id}`}
                              value={notes[request._id] || ''}
                              onChange={e =>
                                setNotes(previous => ({
                                  ...previous,
                                  [request._id]: e.target.value,
                                }))
                              }
                              placeholder="Describe the repair work completed..."
                              rows="3"
                            />

                            <button
                              type="button"
                              className="technician-complete-btn"
                              disabled={busyId === request._id}
                              onClick={() => handleCompleteRepair(request)}
                            >
                              {busyId === request._id
                                ? 'Completing...'
                                : 'Complete Repair'}
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="technician-empty">
                    <div className="technician-empty-icon">⚙</div>
                    <h3>No assigned repair jobs</h3>
                    <p>
                      Repair requests assigned to you by the Administrator will
                      appear here.
                    </p>
                  </div>
                )}
              </section>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default TechnicianDashboard;

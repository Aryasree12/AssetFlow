import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import './EmployeeRequests.css';

function EmployeeRequests() {
  const navigate = useNavigate();

  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('assetflow_user') || '{}');
    } catch {
      return {};
    }
  });

  const [formData, setFormData] = useState({
    requestType: 'New Asset',
    department: '',
    asset: '',
    assetId: '',
    reason: '',
  });

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchMyRequests = async () => {
    try {
      setHistoryLoading(true);
      const response = await API.get('/asset-requests/my');
      setRequests(response.data.requests || []);
    } catch (err) {
      console.error('Fetch employee requests error:', err);
      setError(
        err.response?.data?.message || 'Unable to load request history.'
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchMyRequests();
  }, []);

  const handleChange = e => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRequestTypeChange = e => {
    setFormData({
      requestType: e.target.value,
      department: formData.department,
      asset: '',
      assetId: '',
      reason: '',
    });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      setLoading(true);

      const requestData = {
        requestType: formData.requestType,
        department: formData.department,
        asset: formData.asset,
        reason: formData.reason,
      };

      if (formData.requestType === 'Repair Existing Asset') {
        requestData.assetId = formData.assetId.trim();
      }

      const response = await API.post('/asset-requests', requestData);

      setMessage(
        `Request ${response.data.request.requestId} submitted successfully!`
      );

      setFormData({
        requestType: 'New Asset',
        department: '',
        asset: '',
        assetId: '',
        reason: '',
      });

      await fetchMyRequests();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to submit your request. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('assetflow_token');
    localStorage.removeItem('assetflow_user');
    navigate('/');
  };

  const formatDate = date => {
    if (!date) return '-';

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return '-';

    return parsedDate.toLocaleDateString('en-IN');
  };

  return (
    <div className="employee-request-layout">
      <header className="employee-request-header">
        <div className="employee-request-brand">
          <div className="employee-request-logo">A</div>
          <div>
            <h2>AssetFlow</h2>
            <span>IT Asset Management</span>
          </div>
        </div>

        <div className="employee-request-user">
          <div>
            <strong>{currentUser.name || 'Employee'}</strong>
            <span>Employee Account</span>
          </div>

          <button type="button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="employee-request-content">
        <div className="employee-request-heading">
          <span>EMPLOYEE WORKSPACE</span>
          <h1>Request an IT Asset</h1>
          <p>
            Request new IT equipment or report a problem with an existing
            company asset.
          </p>
        </div>

        <section className="employee-request-card">
          <div className="employee-request-card-heading">
            <div className="employee-request-icon">▣</div>
            <div>
              <h2>New Request</h2>
              <p>Select your request type and enter the required details.</p>
            </div>
          </div>

          {message && <div className="employee-request-success">{message}</div>}

          {error && <div className="employee-request-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <label>
              Employee Name
              <input type="text" value={currentUser.name || ''} readOnly />
            </label>

            <label>
              Request Type
              <select
                name="requestType"
                value={formData.requestType}
                onChange={handleRequestTypeChange}
                required
              >
                <option value="New Asset">New Asset Request</option>
                <option value="Repair Existing Asset">
                  Repair Existing Asset
                </option>
              </select>
            </label>

            <label>
              Department
              <select
                name="department"
                value={formData.department}
                onChange={handleChange}
                required
              >
                <option value="">Select Department</option>
                <option value="IT">IT</option>
                <option value="HR">HR</option>
                <option value="Finance">Finance</option>
                <option value="Operations">Operations</option>
                <option value="Administration">Administration</option>
                <option value="Other">Other</option>
              </select>
            </label>

            {formData.requestType === 'Repair Existing Asset' && (
              <label>
                Existing Asset ID
                <input
                  type="text"
                  name="assetId"
                  value={formData.assetId}
                  onChange={handleChange}
                  placeholder="Example: AST-001"
                  required
                />
              </label>
            )}

            <label>
              {formData.requestType === 'New Asset'
                ? 'Requested Asset'
                : 'Existing Asset Name'}
              <input
                type="text"
                name="asset"
                value={formData.asset}
                onChange={handleChange}
                placeholder={
                  formData.requestType === 'New Asset'
                    ? 'Example: Dell Laptop'
                    : 'Example: Dell Latitude Laptop'
                }
                required
              />
            </label>

            <label>
              {formData.requestType === 'New Asset'
                ? 'Reason for Request'
                : 'Describe the Problem'}
              <textarea
                name="reason"
                value={formData.reason}
                onChange={handleChange}
                placeholder={
                  formData.requestType === 'New Asset'
                    ? 'Explain why you need this asset...'
                    : 'Explain the problem with your existing asset...'
                }
                rows="4"
                required
              />
            </label>

            <button
              type="submit"
              className="employee-request-submit"
              disabled={loading}
            >
              {loading ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>

          <p className="employee-request-note">
            Your request will have Pending status until the administrator
            reviews it.
          </p>
        </section>

        <section className="employee-history-card">
          <div className="employee-history-heading">
            <div>
              <h2>My Request History</h2>
              <p>Track the status of your submitted asset requests.</p>
            </div>

            <button type="button" onClick={fetchMyRequests}>
              Refresh
            </button>
          </div>

          {historyLoading ? (
            <p className="employee-history-empty">Loading your requests...</p>
          ) : requests.length > 0 ? (
            <div className="employee-history-table-wrapper">
              <table className="employee-history-table">
                <thead>
                  <tr>
                    <th>REQUEST ID</th>
                    <th>REQUEST TYPE</th>
                    <th>ASSET</th>
                    <th>ASSET ID</th>
                    <th>DATE</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {requests.map(request => (
                    <tr key={request._id}>
                      <td>{request.requestId}</td>
                      <td>{request.requestType || 'New Asset'}</td>
                      <td>{request.asset}</td>
                      <td>{request.assetId || '-'}</td>
                      <td>{formatDate(request.date)}</td>
                      <td>
                        <span
                          className={`employee-history-status ${request.status.toLowerCase()}`}
                        >
                          {request.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="employee-history-empty">
              You have not submitted any requests yet.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

export default EmployeeRequests;

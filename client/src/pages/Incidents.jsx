import { useState, useEffect, useCallback } from 'react';
import { incidentsAPI, referenceAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext'; 
import '../styles/incidents.css';

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  
  // НАВИГАТОР РЕДАКТИРОВАНИЯ (ДОБАВЛЕНО)
  const [editingId, setEditingId] = useState(null);
  const [editStatusId, setEditStatusId] = useState('');

  const { success: showSuccess, error: showError } = useToast();
  const { user } = useAuth();
  const role = user?.access_level_id; // Предполагаем: 1 = Охранник, 2 = Менеджер, 3 = Админ

  const loadData = useCallback(async () => {
    try {
      const [incRes, statusRes] = await Promise.all([
        incidentsAPI.getAll(),
        referenceAPI.getIncidentStatuses()
      ]);
      setIncidents(incRes.data.data);
      setStatuses(statusRes.data.data);
    } catch (err) {
      showError(err?.response?.data?.message || 'Failed to load incidents');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  // ФУНКЦИЯ ОБНОВЛЕНИЯ СТАТУСА (ДОБАВЛЕНО)
  const handleUpdateStatus = async (incidentId) => {
    try {
      const targetStatusId = parseInt(editStatusId);
      // Вызываем API обновления инцидента (передаем измененный статус)
      await incidentsAPI.update(incidentId, { status_id: targetStatusId });
      
      const updatedStatusName = statuses.find(s => s.status_id === targetStatusId)?.name || 'Unknown';

      // Обновляем локальный стейт, чтобы таблица сразу перерисовалась
      setIncidents(incidents.map(inc => 
        inc.incident_id === incidentId 
          ? { ...inc, status_id: targetStatusId, status_name: updatedStatusName }
          : inc
      ));
      
      setEditingId(null);
      showSuccess('Incident status updated successfully');
    } catch (err) {
      showError(err?.response?.data?.message || 'Failed to update incident status');
      console.error(err);
    }
  };

  const handleDeleteIncident = async (incidentId) => {
    if (!window.confirm('Are you sure you want to delete this incident?')) {
      return;
    }
    try {
      await incidentsAPI.delete(incidentId);
      setIncidents(incidents.filter(inc => inc.incident_id !== incidentId));
      showSuccess('Incident deleted successfully');
    } catch (err) {
      showError(err?.response?.data?.message || 'Failed to delete incident');
      console.error(err);
    }
  };

  const startEditing = (incident) => {
    setEditingId(incident.incident_id);
    setEditStatusId(incident.status_id.toString());
  };

  const filteredIncidents = incidents.filter(incident => {
    const matchesStatus = !filterStatus || incident.status_id === parseInt(filterStatus);
    const matchesSearch = !searchQuery || 
      incident.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.event_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incident.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });
  const pageCount = Math.max(1, Math.ceil(filteredIncidents.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleIncidents = filteredIncidents.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getStatusBadgeClass = (statusId) => {
    const status = statuses.find(s => s.status_id === statusId);
    if (!status) return '';
    const name = status.name.toLowerCase();
    if (name.includes('open') || name.includes('opened')) return 'badge-danger';
    if (name.includes('progress') || name.includes('processing')) return 'badge-warning';
    if (name.includes('closed') || name.includes('resolved')) return 'badge-success';
    return 'badge-info';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return <div className="incidents-container"><div className="loading">Loading incidents...</div></div>;
  }

  return (
    <div className="incidents-container">
      <div className="incidents-header">
        <h1>Incidents Management</h1>
        <div className="incidents-stats">
          <span className="stat">Total: <strong>{incidents.length}</strong></span>
          <span className="stat">Shown: <strong>{filteredIncidents.length}</strong></span>
        </div>
      </div>

      <div className="incidents-controls">
        <input
          type="text"
          placeholder="Search by incident name, event, or description..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          className="search-input"
        />
        <select
          value={filterStatus}
          onChange={(e) => {
            setFilterStatus(e.target.value);
            setPage(1);
          }}
          className="filter-select"
        >
          <option value="">All Statuses</option>
          {statuses.map(status => (
            <option key={status.status_id} value={status.status_id}>
              {status.name}
            </option>
          ))}
        </select>
      </div>

      {filteredIncidents.length === 0 ? (
        <div className="no-incidents">
          <p>No incidents found</p>
        </div>
      ) : (
        <div className="incidents-list">
          <div className="incidents-table-wrapper">
            <table className="incidents-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Event</th>
                  <th>Status</th>
                  <th>Venue</th>
                  <th>Reporter</th>
                  <th>Reported At</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleIncidents.map(incident => {
                  const isEditing = editingId === incident.incident_id;
                  return (
                    <tr key={incident.incident_id} className="incident-row">
                      <td className="incident-id">#{incident.incident_id}</td>
                      <td className="incident-name">{incident.name}</td>
                      <td className="incident-event">
                        {incident.event_title || 'Unknown'} 
                        {incident.event_type && <span className="event-type"> ({incident.event_type})</span>}
                      </td>
                      
                      {/* СТАТУС: обычный бейдж ИЛИ селект при редактировании */}
                      <td className="incident-status">
                        {isEditing ? (
                          <select 
                            value={editStatusId} 
                            onChange={(e) => setEditStatusId(e.target.value)}
                            className="table-inline-select"
                          >
                            {statuses.map(s => (
                              <option key={s.status_id} value={s.status_id}>{s.name}</option>
                            ))}
                          </select>
                        ) : (
                          <span className={`badge ${getStatusBadgeClass(incident.status_id)}`}>
                            {incident.status_name || 'Unknown'}
                          </span>
                        )}
                      </td>
                      
                      <td className="incident-venue">
                        {incident.venue_name || '—'}
                      </td>
                      <td className="incident-reporter">
                        {incident.reporter_surname && incident.reporter_name 
                          ? `${incident.reporter_surname} ${incident.reporter_name}`
                          : '—'}
                      </td>
                      <td className="incident-date">
                        {formatDate(incident.reported_at)}
                      </td>
                      <td className="incident-description">
                        {incident.description ? (
                          <span title={incident.description} className="description-preview">
                            {incident.description.substring(0, 50)}
                            {incident.description.length > 50 ? '...' : ''}
                          </span>
                        ) : '—'}
                      </td>
                      
                      {/* КОЛОНКА ДЕЙСТВИЙ */}
                      <td className="incident-actions">
                        <div className="actions-cell-buttons">
                          {isEditing ? (
                            <>
                              <button
                                className="btn btn-success btn-sm"
                                onClick={() => handleUpdateStatus(incident.incident_id)}
                              >
                                Save
                              </button>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              {/* Охранники (role >= 1) могут редактировать/закрывать */}
                              {role >= 1 && (
                                <button
                                  className="btn btn-primary btn-sm"
                                  onClick={() => startEditing(incident)}
                                  title="Edit status"
                                >
                                  Edit
                                </button>
                              )}
                              
                              {/* Менеджеры и Админы (role >= 2) могут удалять */}
                              {role >= 2 && (
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleDeleteIncident(incident.incident_id)}
                                  title="Delete incident"
                                >
                                  Delete
                                </button>
                              )}

                              {(!role || role < 1) && <span style={{ color: '#888', fontSize: '0.9em' }}>—</span>}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {filteredIncidents.length > 0 && (
        <div className="pagination-controls" aria-label="Incident pages">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPage(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <span>Page {currentPage} of {pageCount}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPage(currentPage + 1)}
            disabled={currentPage === pageCount}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
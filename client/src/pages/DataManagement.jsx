import { useCallback, useEffect, useMemo, useState } from 'react';
import { referenceAPI, venuesAPI, visitorsAPI } from '../services/api';
import { useToast } from '../context/ToastContext';
import '../styles/management.css';

const pageSize = 10;

const emptyVenue = {
  name: '',
  capacity: '',
  area: '',
  threat_level_id: '',
  is_open: false,
  map_x: null,
  map_y: null,
  map_zone: null
};

const emptyVisitor = {
  surname: '',
  name: '',
  patronymic: '',
  phone: '',
  passport_data: '',
  visitor_status_id: ''
};

export default function DataManagement() {
  const [activeTab, setActiveTab] = useState('venues');
  const [venues, setVenues] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [threatLevels, setThreatLevels] = useState([]);
  const [visitorStatuses, setVisitorStatuses] = useState([]);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(emptyVenue);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { error: showError, success: showSuccess } = useToast();

  const loadData = useCallback(async () => {
    try {
      const [venueResponse, visitorResponse, threatResponse, statusResponse] = await Promise.all([
        venuesAPI.getAll(),
        visitorsAPI.getAll(),
        referenceAPI.getThreatLevels(),
        referenceAPI.getVisitorStatuses()
      ]);
      setVenues(venueResponse.data.data);
      setVisitors(visitorResponse.data.data);
      setThreatLevels(threatResponse.data.data);
      setVisitorStatuses(statusResponse.data.data);
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to load management data');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    void Promise.resolve().then(loadData);
  }, [loadData]);

  const records = activeTab === 'venues' ? venues : visitors;
  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return records;
    return records.filter(record => Object.values(record).some(value =>
      String(value ?? '').toLowerCase().includes(normalizedQuery)
    ));
  }, [records, query]);
  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleRecords = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setQuery('');
    setPage(1);
    setFormOpen(false);
    setEditingId(null);
  };

  const openCreateForm = () => {
    setForm(activeTab === 'venues' ? emptyVenue : emptyVisitor);
    setEditingId(null);
    setFormOpen(true);
  };

  const openEditForm = (record) => {
    setForm(activeTab === 'venues'
      ? {
          name: record.name || '',
          capacity: record.capacity ?? '',
          area: record.area ?? '',
          threat_level_id: record.threat_level_id ?? '',
          is_open: Boolean(record.is_open),
          map_x: record.map_x ?? null,
          map_y: record.map_y ?? null,
          map_zone: record.map_zone ?? null
        }
      : {
          surname: record.surname || '',
          name: record.name || '',
          patronymic: record.patronymic || '',
          phone: record.phone || '',
          passport_data: record.passport_data || '',
          visitor_status_id: record.visitor_status_id ?? ''
        });
    setEditingId(activeTab === 'venues' ? record.venue_id : record.visitor_id);
    setFormOpen(true);
  };

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;
    setForm(current => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const isVenue = activeTab === 'venues';
    const api = isVenue ? venuesAPI : visitorsAPI;
    const payload = isVenue
      ? {
          ...form,
          capacity: Number(form.capacity),
          area: Number(form.area),
          threat_level_id: Number(form.threat_level_id)
        }
      : {
          ...form,
          visitor_status_id: Number(form.visitor_status_id)
        };

    try {
      if (editingId) {
        await api.update(editingId, payload);
        showSuccess(isVenue ? 'Venue updated' : 'Visitor updated');
      } else {
        await api.create(payload);
        showSuccess(isVenue ? 'Venue created' : 'Visitor created');
      }
      setFormOpen(false);
      setEditingId(null);
      await loadData();
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to save record');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record) => {
    const id = activeTab === 'venues' ? record.venue_id : record.visitor_id;
    if (!window.confirm(`Delete ${activeTab === 'venues' ? 'this venue' : 'this visitor'}?`)) return;
    try {
      await (activeTab === 'venues' ? venuesAPI : visitorsAPI).delete(id);
      showSuccess(activeTab === 'venues' ? 'Venue deleted' : 'Visitor deleted');
      await loadData();
    } catch (error) {
      showError(error.response?.data?.message || 'Failed to delete record');
    }
  };

  if (loading) return <div className="loading">Loading management data...</div>;

  return (
    <main className="management-container">
      <header className="management-header">
        <div>
          <h1>Data management</h1>
          <p>Manage venues and visitor records.</p>
        </div>
        <button type="button" className="management-primary" onClick={openCreateForm}>
          Add {activeTab === 'venues' ? 'venue' : 'visitor'}
        </button>
      </header>

      <div className="management-tabs" role="tablist" aria-label="Data type">
        <button type="button" role="tab" aria-selected={activeTab === 'venues'} onClick={() => switchTab('venues')}>
          Venues ({venues.length})
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'visitors'} onClick={() => switchTab('visitors')}>
          Visitors ({visitors.length})
        </button>
      </div>

      {formOpen && (
        <form className="management-form" onSubmit={handleSubmit}>
          <h2>{editingId ? 'Edit' : 'Add'} {activeTab === 'venues' ? 'venue' : 'visitor'}</h2>
          {activeTab === 'venues' ? (
            <>
              <label>
                Name
                <input name="name" value={form.name} onChange={handleChange} required maxLength="100" />
              </label>
              <label>
                Capacity
                <input name="capacity" type="number" min="1" value={form.capacity} onChange={handleChange} required />
              </label>
              <label>
                Area (m²)
                <input name="area" type="number" min="0.01" step="0.01" value={form.area} onChange={handleChange} required />
              </label>
              <label>
                Threat level
                <select name="threat_level_id" value={form.threat_level_id} onChange={handleChange} required>
                  <option value="">Select threat level</option>
                  {threatLevels.map(level => <option key={level.threat_level_id} value={level.threat_level_id}>{level.name}</option>)}
                </select>
              </label>
              <label className="management-checkbox">
                <input name="is_open" type="checkbox" checked={form.is_open} onChange={handleChange} />
                Open to visitors
              </label>
            </>
          ) : (
            <>
              <label>
                Surname
                <input name="surname" value={form.surname} onChange={handleChange} required maxLength="50" />
              </label>
              <label>
                Name
                <input name="name" value={form.name} onChange={handleChange} required maxLength="50" />
              </label>
              <label>
                Patronymic
                <input name="patronymic" value={form.patronymic} onChange={handleChange} maxLength="50" />
              </label>
              <label>
                Phone
                <input name="phone" type="tel" value={form.phone} onChange={handleChange} maxLength="20" />
              </label>
              <label>
                Passport data
                <input name="passport_data" value={form.passport_data} onChange={handleChange} maxLength="100" />
              </label>
              <label>
                Status
                <select name="visitor_status_id" value={form.visitor_status_id} onChange={handleChange} required>
                  <option value="">Select status</option>
                  {visitorStatuses.map(status => <option key={status.visitor_status_id} value={status.visitor_status_id}>{status.name}</option>)}
                </select>
              </label>
            </>
          )}
          <div className="management-form-actions">
            <button type="submit" className="management-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button type="button" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button>
          </div>
        </form>
      )}

      <div className="management-controls">
        <input
          type="search"
          value={query}
          onChange={event => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder={`Search ${activeTab}...`}
          aria-label={`Search ${activeTab}`}
        />
        <span>{filteredRecords.length} result(s)</span>
      </div>

      <div className="management-table-wrap">
        <table className="management-table">
          <thead>
            {activeTab === 'venues' ? (
              <tr><th>Name</th><th>Capacity</th><th>Area</th><th>Threat</th><th>Open</th><th>Actions</th></tr>
            ) : (
              <tr><th>Name</th><th>Phone</th><th>Passport data</th><th>Status</th><th>Actions</th></tr>
            )}
          </thead>
          <tbody>
            {visibleRecords.map(record => activeTab === 'venues' ? (
              <tr key={record.venue_id}>
                <td>{record.name}</td>
                <td>{record.capacity}</td>
                <td>{record.area}</td>
                <td>{record.threat_level_name}</td>
                <td>{record.is_open ? 'Yes' : 'No'}</td>
                <td className="management-actions">
                  <button type="button" onClick={() => openEditForm(record)}>Edit</button>
                  <button type="button" className="management-delete" onClick={() => handleDelete(record)}>Delete</button>
                </td>
              </tr>
            ) : (
              <tr key={record.visitor_id}>
                <td>{[record.surname, record.name, record.patronymic].filter(Boolean).join(' ')}</td>
                <td>{record.phone || '—'}</td>
                <td>{record.passport_data || '—'}</td>
                <td>{record.status_name}</td>
                <td className="management-actions">
                  <button type="button" onClick={() => openEditForm(record)}>Edit</button>
                  <button type="button" className="management-delete" onClick={() => handleDelete(record)}>Delete</button>
                </td>
              </tr>
            ))}
            {visibleRecords.length === 0 && (
              <tr><td colSpan="6" className="management-empty">No records found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {filteredRecords.length > 0 && (
        <div className="management-pagination">
          <button type="button" onClick={() => setPage(currentPage - 1)} disabled={currentPage === 1}>Previous</button>
          <span>Page {currentPage} of {pageCount}</span>
          <button type="button" onClick={() => setPage(currentPage + 1)} disabled={currentPage === pageCount}>Next</button>
        </div>
      )}
    </main>
  );
}

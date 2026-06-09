import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { incidentsAPI, referenceAPI, eventsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import '../styles/auth.css';

export default function IncidentForm() {
  const { id } = useParams(); // event id
  const navigate = useNavigate();
  const { user } = useAuth();
  const { error: showError, success: showSuccess } = useToast();

  // Убрали venue_id из стейта формы
  const [form, setForm] = useState({ name: '', status_id: '', description: '' });
  const [statuses, setStatuses] = useState([]);
  const [eventTitle, setEventTitle] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        // Запрашиваем только статусы инцидентов и инфу о самом событии
        const [sRes, eRes] = await Promise.all([
          referenceAPI.getIncidentStatuses(),
          eventsAPI.getById(id)
        ]);
        
        setStatuses(sRes.data.data);
        setEventTitle(eRes.data.data.title);
      } catch (err) {
        showError('Failed to load incident form data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (name === 'description' && e.target) {
      e.target.style.height = 'auto';
      e.target.style.height = e.target.scrollHeight + 'px';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Передаем данные без venue_id, бэкенд разберется с этим сам
      await incidentsAPI.create(id, { ...form, reported_by: user?.account_id });
      showSuccess('Incident created');
      navigate('/dashboard');
    } catch (err) {
      showError(err?.response?.data?.message || 'Failed to create incident');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Add Incident for «{eventTitle || `Event #${id}`}»</h1>
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Incident Name *</label>
            <input 
              name="name" 
              value={form.name} 
              onChange={handleChange} 
              placeholder="e.g., Equipment malfunction"
              required 
            />
          </div>

          <div className="form-group">
            <label>Status *</label>
            <select name="status_id" value={form.status_id} onChange={handleChange} required>
              <option value="">Select status</option>
              {statuses.map(s => <option key={s.status_id} value={s.status_id}>{s.name}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea 
              name="description" 
              value={form.description} 
              onChange={handleChange} 
              className="auto-resize-textarea" 
              placeholder="Describe what happened..."
              rows="4" 
            />
          </div>

          <button type="submit" className="auth-button">Create Incident</button>
        </form>
      </div>
    </div>
  );
}
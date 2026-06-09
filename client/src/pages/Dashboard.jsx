import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventsAPI, venuesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import '../styles/dashboard.css';

export default function Dashboard() {
  const { user } = useAuth();
  const { error: showError } = useToast();
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Вытаскиваем уровень доступа для удобства
  const role = user?.access_level_id;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [eventsRes, venuesRes] = await Promise.all([
        eventsAPI.getAll(),
        venuesAPI.getAll()
      ]);
      setEvents(eventsRes.data.data);
      setVenues(venuesRes.data.data);
    } catch (err) {
      showError('Failed to load data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getVenueName = (venueId) => {
    const venue = venues.find(v => Number(v.venue_id) === Number(venueId));
    return venue ? venue.name : `Venue #${venueId}`;
  };

  if (loading) return <div className="loading">Loading...</div>;

  console.log("Текущий юзер из контекста:", user);
  
  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div>
            <h1>Dashboard</h1>
            <p>Welcome, {user?.name} {user?.surname}!</p>
          </div>
          <div>
            {/* ИСПРАВЛЕНО: Панель администратора доступна СТРОГО Админу (3) */}
            {role === 3 && (
              <button 
                className="btn" 
                onClick={() => navigate('/admin-panel')} 
                style={{ marginRight: '12px', background: '#ffc107', color: '#000', fontWeight: '600' }}
              >
                Admin Panel
              </button>
            )}
            
            {/* ИСПРАВЛЕНО: Добавлять мероприятия могут только Менеджеры (2) и Админы (3) */}
            {role >= 2 && (
              <button className="btn btn-primary" onClick={() => navigate('/events/create')}>
                Add Event
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-value">{events.length}</div>
          <div className="stat-label">Total Events</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{venues.length}</div>
          <div className="stat-label">Total Venues</div>
        </div>
      </div>

      <div className="dashboard-vertical-stack" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
        
        <section className="data-section" style={{ width: '100%' }}>
          <h2>Recent Events</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Venue</th>
                  <th>Price</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 5).map(event => (
                  <tr key={event.event_id}>
                    <td style={{ fontWeight: '600' }}>{event.title}</td>
                    <td>{new Date(event.start_date).toLocaleDateString()}</td>
                    <td>
                      {event.end_date 
                        ? new Date(event.end_date).toLocaleDateString() 
                        : '—'
                      }
                    </td>
                    <td>{getVenueName(event.venue_id)}</td>
                    <td>
                      {new Intl.NumberFormat('ru-RU', { 
                        style: 'currency', 
                        currency: 'RUB',
                        maximumFractionDigits: 0 
                      }).format(event.ticket_price)}
                    </td>
                    <td>
                      {/* ИСПРАВЛЕНО: Редактировать могут только Менеджеры и Админы (2+) */}
                      {role >= 2 && (
                        <button 
                          className="btn btn-secondary" 
                          onClick={() => navigate(`/events/${event.event_id}/edit`)} 
                          style={{marginRight:8}}
                        >
                          Edit
                        </button>
                      )}

                      {/* Добавлять инциденты могут ВСЕ (Охранники, Менеджеры, Админы) */}
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => navigate(`/events/${event.event_id}/incidents/new`)} 
                        style={{marginRight:8}}
                      >
                        Add Incident
                      </button>

                      {/* ИСПРАВЛЕНО: Удалять могут только Менеджеры и Админы (2+) */}
                      {role >= 2 && (
                        <button 
                          className="btn btn-danger" 
                          onClick={async () => {
                            if (!confirm('Delete this event?')) return;
                            try {
                              await eventsAPI.delete(event.event_id);
                              loadData();
                            } catch (err) {
                              showError('Failed to delete event');
                            }
                          }}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {events.length === 0 && (
                  <tr>
                    <td colSpan="6" className="empty-row">No events found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="data-section" style={{ width: '100%' }}>
          <h2>Venues</h2>
          <div className="venues-grid">
            {venues.map(venue => (
              <div key={venue.venue_id} className="venue-card">
                <div className="venue-name">{venue.name}</div>
                <div className="venue-capacity">
                  <strong>Capacity:</strong> {venue.capacity} people
                </div>
                <div className="venue-area">
                  <strong>Area:</strong> {venue.area} m²
                </div>
                <div className="venue-threat">
                  <strong>Threat Level:</strong> {venue.threat_level_name}
                </div>
              </div>
            ))}
            {venues.length === 0 && (
              <div className="empty-state">No venues found</div>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
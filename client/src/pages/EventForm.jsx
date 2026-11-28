import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { eventsAPI, referenceAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import mapZones from '../data/mapZones';
import '../styles/auth.css'; 

export default function EventForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { error: showError, success: showSuccess } = useToast();

  const [form, setForm] = useState({
    title: '',
    venue_id: '',
    start_date: '',
    end_date: '',
    ticket_price: '',
    description: '',
    is_internal: false // false = внешнее (открытая), true = внутреннее (закрытый контур)
  });
  const [eventTypes, setEventTypes] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [etRes, venuesRes] = await Promise.all([
          referenceAPI.getEventTypes(),
          referenceAPI.getVenues()
        ]);
        setEventTypes(etRes.data.data);
        setVenues(venuesRes.data.data);

        if (isEdit) {
          const ev = await eventsAPI.getById(id);
          const data = ev.data.data;
          
          const isEventInternal = data.is_internal !== undefined 
            ? data.is_internal 
            : parseFloat(data.ticket_price) === 0;

          setForm({
            title: data.title || '',
            venue_id: data.venue_id || '',
            start_date: data.start_date ? data.start_date.replace(' ', 'T') : '',
            end_date: data.end_date ? data.end_date.replace(' ', 'T') : '',
            ticket_price: data.ticket_price,
            description: data.description || '',
            is_internal: isEventInternal
          });
        }
      } catch (err) {
        showError('Failed to load event form data');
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

  const handleScopeChange = (isInternal) => {
    setForm(prev => {
      const currentVenue = venues.find(v => Number(v.venue_id) === Number(prev.venue_id));
      const currentZoneId = currentVenue?.map_zone ?? prev.venue_id;
      const currentZone = mapZones.find(z => Number(z.id) === Number(currentZoneId));
      const isInvalidNow = currentZone && (isInternal ? currentZone.openAir : !currentZone.openAir);

      return {
        ...prev,
        is_internal: isInternal,
        ticket_price: isInternal ? '0' : '',
        venue_id: isInvalidNow ? '' : prev.venue_id
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Подбираем тип для бэка автоматически (поле ведь скрыли)
      const matchedType = eventTypes.find(et => 
        form.is_internal 
          ? et.name.toLowerCase().includes('внутр') 
          : et.name.toLowerCase().includes('внешн')
      );
      const computedEventTypeId = matchedType ? matchedType.event_type_id : (eventTypes[0]?.event_type_id || 1);

      const payload = {
        title: form.title,
        event_type_id: computedEventTypeId,
        venue_id: form.venue_id ? parseInt(form.venue_id) : null,
        incident_name: form.incident_name || null,
        start_date: form.start_date,
        end_date: form.end_date || null,
        ticket_price: form.is_internal ? 0 : parseFloat(form.ticket_price),
        description: form.description || null,
        responsible_id: user?.account_id,
        incident_status_id: 1, 
        is_internal: form.is_internal
      };

      if (isEdit) {
        await eventsAPI.update(id, payload);
        showSuccess('Событие обновлено');
      } else {
        await eventsAPI.create(payload);
        showSuccess('Событие создано');
      }

      navigate('/dashboard');
    } catch (err) {
      showError(err?.response?.data?.message || 'Failed to save event');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredVenues = venues.filter(v => {
    const zoneId = v.map_zone ?? v.venue_id;
    const zone = mapZones.find(z => Number(z.id) === Number(zoneId));
    if (!zone) return true;
    return form.is_internal ? !zone.openAir : zone.openAir;
  });

  // Константы светлой темы (как на твоем скриншоте)
  const lightInputStyle = {
    backgroundColor: '#ffffff',
    border: '1px solid #cccccc',
    borderRadius: '6px',
    color: '#333333',
    padding: '10px 12px',
    width: '100%',
    boxSizing: 'border-box',
    marginTop: '6px',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.2s'
  };

  const labelStyle = {
    color: '#333333',
    fontSize: '14px',
    fontWeight: '500',
    display: 'block',
    marginBottom: '4px'
  };

  if (loading) return <div className="loading" style={{ color: '#557fab' }}>Загрузка...</div>;

  return (
    <div className="auth-container" style={{ 
      backgroundColor: '#7da1b5', // Тот самый серо-голубой фон из скриншота
      minHeight: '100vh', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      padding: '40px 20px' 
    }}>
      <div className="auth-card" style={{ 
        backgroundColor: '#ffffff', 
        borderRadius: '8px', 
        padding: '40px', 
        maxWidth: '500px', 
        width: '100%',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
      }}>
        
        <h1 style={{ color: '#333333', fontSize: '28px', fontWeight: '700', margin: '0 0 24px 0', textAlign: 'center' }}>
          {isEdit ? 'Редактирование события' : 'Регистрация события'}
        </h1>
        
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Переключатель типа и контура */}
          <div className="form-group">
            <span style={labelStyle}>Тип и контур мероприятия *</span>
            <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => handleScopeChange(true)}
                style={{
                  flex: 1, padding: '12px 8px', borderRadius: '6px', border: 'none',
                  backgroundColor: form.is_internal ? '#2d3340' : '#557fab', // Темный сланец vs спокойный синий
                  color: '#ffffff', fontSize: '14px', fontWeight: '700', cursor: 'pointer', transition: 'background-color 0.2s'
                }}
              >
                Внутреннее (Закрытый контур)
              </button>
              <button
                type="button"
                onClick={() => handleScopeChange(false)}
                style={{
                  flex: 1, padding: '12px 8px', borderRadius: '6px', border: 'none',
                  backgroundColor: !form.is_internal ? '#2d3340' : '#557fab',
                  color: '#ffffff', fontSize: '14px', fontWeight: '700', cursor: 'pointer', transition: 'background-color 0.2s'
                }}
              >
                Внешнее (Открытая площадка)
              </button>
            </div>
          </div>

          {/* Название */}
          <div className="form-group">
            <label style={labelStyle}>Название события *</label>
            <input 
              name="title" 
              value={form.title} 
              onChange={handleChange} 
              style={lightInputStyle}
              required 
            />
          </div>

          {/* Локация (Дропдаун типов вырезан!) */}
          <div className="form-group">
            <label style={labelStyle}>Локация контура *</label>
            <select 
              name="venue_id" 
              value={form.venue_id} 
              onChange={handleChange} 
              style={{...lightInputStyle, cursor: 'pointer', height: '42px'}}
              required
            >
              <option value="">
                {form.is_internal ? 'Выберите здание контура' : 'Выберите открытую площадку'}
              </option>
              {filteredVenues.map(v => (
                <option key={v.venue_id} value={v.venue_id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          {/* Даты проведения */}
          <div style={{ display: 'flex', gap: '16px' }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label style={labelStyle}>Дата начала *</label>
              <input 
                type="datetime-local" 
                name="start_date" 
                value={form.start_date} 
                onChange={handleChange} 
                style={lightInputStyle}
                required 
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label style={labelStyle}>Дата окончания</label>
              <input 
                type="datetime-local" 
                name="end_date" 
                value={form.end_date} 
                onChange={handleChange} 
                style={lightInputStyle}
              />
            </div>
          </div>

          {/* Стоимость билета */}
          <div className="form-group">
            <label style={labelStyle}>Стоимость билета (Base Price, ₽) *</label>
            <input 
              type="number" 
              step="0.01"
              name="ticket_price" 
              value={form.ticket_price} 
              onChange={handleChange} 
              min={form.is_internal ? "0" : "500"} 
              max={form.is_internal ? "0" : "10000"} 
              disabled={form.is_internal}
              placeholder={form.is_internal ? "0" : "Сумма от 500 до 10000"}
              style={{
                ...lightInputStyle,
                backgroundColor: form.is_internal ? '#e2e8f0' : '#ffffff', // Мягкий серый цвет для залоченного поля
                color: form.is_internal ? '#64748b' : '#333333',
                cursor: form.is_internal ? 'not-allowed' : 'text'
              }}
              required 
            />
            {form.is_internal && (
              <small style={{ color: '#557fab', fontSize: '12px', marginTop: '6px', display: 'block', fontWeight: '500' }}>
                * Для внутренних мероприятий нельзя указать стоимость (вход по СКУД).
              </small>
            )}
          </div>

          {/* Описание */}
          <div className="form-group">
            <label style={labelStyle}>Описание / Служебные отметки</label>
            <textarea 
              name="description" 
              value={form.description} 
              onChange={handleChange}
              style={{...lightInputStyle, resize: 'none', minHeight: '100px'}}
              rows="3"
            />
          </div>

          {/* Кнопка отправки */}
          <button 
            type="submit" 
            disabled={loading} 
            style={{
              backgroundColor: '#557fab', // Твой фирменный сине-стальной цвет
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              padding: '14px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s',
              marginTop: '10px'
            }}
            onMouseEnter={(e) => !loading && (e.target.style.backgroundColor = '#436891')}
            onMouseLeave={(e) => !loading && (e.target.style.backgroundColor = '#557fab')}
          >
            {loading ? 'Сохранение...' : 'Сохранить событие'}
          </button>
        </form>
      </div>
    </div>
  );
}
import { useEffect, useState } from 'react';
import { eventsAPI, referenceAPI, venuesAPI } from '../services/api';
import '../styles/auth.css';

export default function InteractiveMap({ width = 900, height = 700, onVenueClick }) {
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  // Каждую минуту обновляем системное время, чтобы статусы ("Идет сейчас" / "Ожидается") переключались на лету
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [vRes, eRes] = await Promise.all([
          referenceAPI.getVenues ? referenceAPI.getVenues() : venuesAPI.getAll(),
          eventsAPI.getAll()
        ]);
        setVenues(vRes.data.data || vRes.data);
        setEvents(eRes.data.data || eRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading map...</div>;

  // Масштабирование точек (оставляем твой дефолтный расчет)
  const pts = venues.filter(v => v.map_x !== null && v.map_y !== null).map(v => ({ x: parseFloat(v.map_x), y: parseFloat(v.map_y) }));
  const evPts = events.filter(ev => ev.map_x && ev.map_y).map(ev => ({ x: parseFloat(ev.map_x), y: parseFloat(ev.map_y) }));
  const allPts = pts.concat(evPts);

  const padding = 40;
  let minX = 0, maxX = 1, minY = 0, maxY = 1;
  if (allPts.length > 0) {
    minX = Math.min(...allPts.map(p => p.x));
    maxX = Math.max(...allPts.map(p => p.x));
    minY = Math.min(...allPts.map(p => p.y));
    maxY = Math.max(...allPts.map(p => p.y));
    if (minX === maxX) { minX -= 1; maxX += 1; }
    if (minY === maxY) { minY -= 1; maxY += 1; }
  }

  const toSvgX = (x) => padding + ((x - minX) / (maxX - minX)) * (width - padding * 2);
  const toSvgY = (y) => padding + ((maxY - y) / (maxY - minY)) * (height - padding * 2);

  return (
    <div style={{ width, height, border: '1px solid #ddd', background: '#f5f7f9', borderRadius: '8px' }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <rect x="0" y="0" width={width} height={height} fill="#fff" />

        {venues.map(v => {
          if (v.map_x == null || v.map_y == null) return null;
          const cx = toSvgX(parseFloat(v.map_x));
          const cy = toSvgY(parseFloat(v.map_y));
          
          // Твои размеры блоков из прототипа со скрина
          const w = 140; 
          const h = 90;

          // Фильтруем события, привязанные к этому зданию
          const venueEvents = events.filter(ev => parseInt(ev.venue_id) === parseInt(v.venue_id));
          
          // Проверяем временные статусы событий
          let hasLiveEvent = false;
          let hasUpcomingEvent = false;

          venueEvents.forEach(ev => {
            const start = new Date(ev.start_date);
            const end = ev.end_date ? new Date(ev.end_date) : new Date(start.getTime() + 4 * 60 * 60 * 1000); // 4 часа дефолт, если нет end_date

            if (now >= start && now <= end) {
              hasLiveEvent = true;
            } else if (now < start) {
              hasUpcomingEvent = true;
            }
          });

          // Вычисляем цвет согласно правилам:
          let fill = '#b2bec3'; // 1. Дефолт: Серый (Не задействовано)
          let stroke = '#636e72';

          if (hasLiveEvent) {
            fill = '#e74c3c';   // 2. Идет сейчас: Яркий Красный
            stroke = '#c0392b';
          } else if (hasUpcomingEvent) {
            fill = '#2ecc71';   // 3. Запланировано: Зеленый
            stroke = '#27ae60';
          }

          return (
            <g 
              key={v.venue_id} 
              transform={`translate(${cx - w/2}, ${cy - h/2})`} 
              style={{ cursor: 'pointer' }} 
              onClick={() => onVenueClick && onVenueClick({ ...v, venueEvents })}
            >
              {/* Основное здание */}
              <rect x={0} y={0} width={w} height={h} rx={8} ry={8} fill={fill} stroke={stroke} strokeWidth={2} style={{ transition: 'fill 0.4s ease' }} />
              
              {/* Дефолтное жесткое имя из ДБ (Main Hall, VIP Lounge и т.д.) */}
              <text x={w/2} y={h/2} dominantBaseline="middle" textAnchor="middle" fontSize={13} fontWeight="bold" fill="#ffffff">
                {v.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
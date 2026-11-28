import React, { useEffect, useState } from 'react';
import mapZones from '../data/mapZones'; 
import venueDevices from '../data/venueDevices';
import { referenceAPI, eventsAPI } from '../services/api';
import '../styles/dashboard.css';
import WindyCamerasModal from './WindyCamerasModal';

const getVenueZoneId = venue => Number(venue.map_zone ?? venue.venue_id);

export default function SvgZoneMap({ width = 1200, height = 800 }) {
  const [venues, setVenues] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  const [activeZone, setActiveZone] = useState(null);
  const [selectedWindyCameraId, setSelectedWindyCameraId] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [venuesRes, eventsRes] = await Promise.all([
          referenceAPI.getVenues(),
          eventsAPI.getAll()
        ]);
        setVenues(venuesRes.data.data || venuesRes.data);
        setEvents(eventsRes.data.data || eventsRes.data);
      } catch (e) {
        console.error('Ошибка загрузки данных ИБ-карты:', e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const closePanel = () => setActiveZone(null);

  const handleZoneClick = (zone, venue, venueEvents) => {
    const dvc = venueDevices[zone.id] || { cameras: [], turnstiles: [] };
    setActiveZone({ zone, venue, devices: dvc, venueEvents });
  };

  const explicitlyLinkedIds = mapZones
    .map(zone => venues.find(v => getVenueZoneId(v) === Number(zone.id)))
    .filter(Boolean)
    .map(getVenueZoneId);

  const unassignedVenuesPool = venues.filter(v => !explicitlyLinkedIds.includes(getVenueZoneId(v)));

  const getVenueForZone = (zoneId, index) => {
    const directMatch = venues.find(v => getVenueZoneId(v) === Number(zoneId));
    if (directMatch) return directMatch;

    if (unassignedVenuesPool.length > 0) {
      const poolIndex = index % unassignedVenuesPool.length;
      return unassignedVenuesPool[poolIndex];
    }
    return null;
  };

  if (loading) {
    return <div style={{ color: '#fff', padding: '20px', textAlign: 'center' }}>Интеграция топологии зон и СКУД...</div>;
  }

  const MAIN_STREET_Y = 435;      
  const NORTH_STREET_Y = 220;      
  const CONNECTING_STREET_X = 730; 

  return (
    <div className="svg-map-block" style={{ position: 'relative' }}>
      <div className="svg-map-container" style={{ background: '#1e293b', padding: '20px', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)' }}>
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" className="svg-map">
          
          <defs>
            <pattern id="cyber-grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#334155" strokeWidth="0.8" opacity="0.6" />
            </pattern>
          </defs>
          <rect x="0" y="0" width={width} height={height} fill="#0f172a" rx="12" />
          <rect x="0" y="0" width={width} height={height} fill="url(#cyber-grid)" rx="12" />

          {/* ================= СЛОЙ 1: ДОРОЖНАЯ СЕТЬ ================= */}
          <g id="complex-road-network" opacity="0.9">
            <line x1="40" y1={MAIN_STREET_Y} x2={width - 40} y2={MAIN_STREET_Y} stroke="#475569" strokeWidth="16" strokeLinecap="round" />
            <line x1="45" y1={MAIN_STREET_Y} x2={width - 45} y2={MAIN_STREET_Y} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5,8" />
            <line x1="40" y1={NORTH_STREET_Y} x2={CONNECTING_STREET_X} y2={NORTH_STREET_Y} stroke="#334155" strokeWidth="10" strokeLinecap="round" />
            <line x1={CONNECTING_STREET_X} y1={NORTH_STREET_Y} x2={CONNECTING_STREET_X} y2={MAIN_STREET_Y} stroke="#334155" strokeWidth="10" strokeLinecap="round" />
          </g>

          {/* ================= СЛОЙ 2: ТРОТУАРЫ ПОДВОДКИ ================= */}
          {mapZones.map((zone) => {
            const centerX = zone.x + zone.w / 2;
            let startY, endY;

            if (zone.id === 1 || zone.id === 2 || zone.id === 3) {
              startY = zone.y + zone.h;
              endY = NORTH_STREET_Y;
            } else if (zone.id === 5 || zone.id === 13) {
              startY = zone.y + zone.h;
              endY = MAIN_STREET_Y;
            } else {
              startY = zone.y;
              endY = MAIN_STREET_Y;
            }

            return (
              <g id={`walkway-zone-${zone.id}`} key={`walk-${zone.id}`}>
                <line x1={centerX} y1={startY} x2={centerX} y2={endY} stroke="#38bdf8" strokeWidth="6" strokeLinecap="square" opacity="0.4" />
                <line x1={centerX} y1={startY} x2={centerX} y2={endY} stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3,3" />
              </g>
            );
          })}

          {/* ================= СЛОЙ 3: ЗДАНИЯ И ИНДИКАТОРЫ ДАТЧИКОВ ================= */}
          {mapZones.map((zone, idx) => {
            const currentVenue = getVenueForZone(zone.id, idx);
            const label = currentVenue ? currentVenue.name : `Зона ${zone.id}`;

            const venueEvents = currentVenue 
              ? events.filter(ev => Number(ev.venue_id) === Number(currentVenue.venue_id))
              : [];
            
            let hasLiveEvent = false;
            let hasUpcomingEvent = false;

            venueEvents.forEach(ev => {
              const start = new Date(ev.start_date);
              const end = ev.end_date ? new Date(ev.end_date) : new Date(start.getTime() + 4 * 60 * 60 * 1000);
              if (now >= start && now <= end) hasLiveEvent = true;
              else if (now < start) hasUpcomingEvent = true;
            });

            const isOpenAir = !!zone.openAir;

            let fill = '#1e293b';       
            let stroke = '#475569';     
            let strokeDasharray = 'none';
            let strokeWidth = 2;

            if (hasLiveEvent) {
              fill = '#451a03'; 
              stroke = '#f97316';       
            } else if (hasUpcomingEvent) {
              fill = '#064e3b';       
              stroke = '#10b981';       
            } else if (isOpenAir) {
              fill = '#0f172a';       
              stroke = '#38bdf8';
            }

            if (isOpenAir) {
              strokeDasharray = '6,4';
              strokeWidth = 2.5;
            }

            const centerX = zone.x + zone.w / 2;
            let entranceY = (zone.id === 1 || zone.id === 2 || zone.id === 3 || zone.id === 5 || zone.id === 13)
              ? zone.y + zone.h 
              : zone.y;

            const devices = venueDevices[zone.id] || { cameras: [], turnstiles: [] };

            return (
              <g key={zone.id} onClick={() => handleZoneClick(zone, currentVenue, venueEvents)} style={{ cursor: 'pointer' }}>
                {/* Корпус здания */}
                <rect 
                  x={zone.x} 
                  y={zone.y} 
                  width={zone.w} 
                  height={zone.h} 
                  rx={6} 
                  fill={fill} 
                  stroke={stroke} 
                  strokeWidth={strokeWidth} 
                  strokeDasharray={strokeDasharray}
                  style={{ transition: 'all 0.2s ease' }}
                  className="map-building-rect"
                />
                
                {/* Текст */}
                <foreignObject x={zone.x} y={zone.y} width={zone.w} height={zone.h}>
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px', boxSizing: 'border-box' }}>
                    <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', textAlign: 'center', fontSize: '12px', fontWeight: '600', color: isOpenAir && !hasLiveEvent && !hasUpcomingEvent ? '#38bdf8' : '#f8fafc', userSelect: 'none' }}>
                      {isOpenAir && !hasLiveEvent && !hasUpcomingEvent ? ` ${label}` : label}
                    </div>
                  </div>
                </foreignObject>

                {/* ТАКТИЧЕСКИЕ СВЕТОДИОДЫ ИБ-КОНТУРА (Только голубые камеры вразнобой) */}
                {devices.cameras.map((camera, cIdx) => {
                  const corners = [
                    { x: zone.x + 10, y: zone.y + 10 },                  // 0: Левый верхний
                    { x: zone.x + zone.w - 10, y: zone.y + 10 },         // 1: Правый верхний
                    { x: zone.x + zone.w - 10, y: zone.y + zone.h - 10 },// 2: Правый нижний
                    { x: zone.x + 10, y: zone.y + zone.h - 10 }          // 3: Левый нижний
                  ];

                  // Карта распределения углов для создания эффекта реальной расстановки
                  const layoutMap = {
                    1: [0, 1],   // Main Hall: Левый верхний + Правый верхний
                    2: [0, 1],   // Big Plaza: Левый верхний + Правый верхний
                    3: [1, 2],   // Conference Room: Правый верхний + Правый нижний
                    5: [0, 1],   // Open Area: Левый верхний + Правый верхний
                    8: [1, 2],   // VIP Lounge: Правый верхний + Правый нижний
                    10: [2, 3],  // Stands: Правый нижний + Левый нижний
                    13: [1]      // Loft: Только 1 камера в Правом верхнем углу
                  };

                  const selectedCorners = layoutMap[zone.id] || [0, 2];
                  const cornerIndex = selectedCorners[cIdx % selectedCorners.length];
                  const corner = corners[cornerIndex];

                  return (
                    <g key={camera.id || cIdx} transform={`translate(${corner.x}, ${corner.y})`}>
                      <circle r="3" fill="#22d3ee" />
                      <circle r="3" fill="#22d3ee" opacity="0.6">
                        <animate attributeName="r" values="3;7;3" dur="2.5s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.6;0;0.6" dur="2.5s" repeatCount="indefinite" />
                      </circle>
                    </g>
                  );
                })}

                {/* Бадж входа (КПП / СКУД) */}
                <g transform={`translate(${centerX - 22}, ${entranceY - 8})`} style={{ pointerEvents: 'none' }}>
                  <rect width="44" height="16" rx="4" fill="#0f172a" stroke={stroke} strokeWidth="1.5" />
                  <text x="22" y="11" textAnchor="middle" fontSize="9px" fill={hasLiveEvent ? '#f97316' : '#38bdf8'} fontWeight="bold" fontFamily="monospace">
                    {isOpenAir ? 'КПП' : 'СКУД'}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Правый Сидбар Информации */}
      {activeZone && (
        <div className="zone-info-sidebar" style={{
          position: 'absolute', top: '25px', right: '25px', backgroundColor: '#1e293b',
          border: '1px solid #334155', borderRadius: '12px', padding: '20px',
          boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)', zIndex: 101, width: '360px',
          maxHeight: '82vh', overflowY: 'auto', color: '#f8fafc'
        }}>
          <button onClick={closePanel} style={{ position: 'absolute', top: '12px', right: '15px', background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#94a3b8' }}>×</button>
          
          <h3 style={{ margin: '0 0 4px 0', fontSize: '18px', color: '#f8fafc', fontWeight: '700' }}>
            {activeZone.venue ? activeZone.venue.name : `Объект #${activeZone.zone.id}`}
          </h3>
          <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginBottom: '20px', fontFamily: 'monospace' }}>
            UUID_ZONE: 00{activeZone.zone.id} // {activeZone.zone.openAir ? 'OPEN_AIR' : 'CLOSED_STRUCTURE'}
          </span>
          
          <div style={{ fontSize: '13px' }}>
            <strong style={{ display: 'block', marginBottom: '10px', color: '#94a3b8', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>📹 Камеры Контура ({activeZone.devices.cameras.length})</strong>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px 0' }}>
              {activeZone.devices.cameras.length > 0 ? activeZone.devices.cameras.map((c, idx) => (
                <li key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', marginBottom: '8px', backgroundColor: '#0f172a', borderRadius: '6px', border: '1px solid #334155' }}>
                  <span style={{ fontSize: '12px', color: '#cbd5e1' }}>📹 {c.name} <small style={{color: '#64748b'}}>({c.location})</small></span>
                  <button onClick={() => setSelectedWindyCameraId(c.id)} style={{ padding: '4px 10px', fontSize: '11px', backgroundColor: '#0284c7', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Поток</button>
                </li>
              )) : (
                <li style={{ padding: '8px', color: '#64748b', background: '#0f172a', borderRadius: '6px', fontSize: '12px', textAlign: 'center' }}>Камеры ИБ не зарегистрированы</li>
              )}
            </ul>

            <strong style={{ display: 'block', marginBottom: '10px', color: '#94a3b8', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>⚡ Магистральные СКУД ({activeZone.devices.turnstiles.length})</strong>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px 0' }}>
              {activeZone.devices.turnstiles.length > 0 ? activeZone.devices.turnstiles.map(t => (
                <li key={t.id} style={{ padding: '10px', fontSize: '12px', backgroundColor: '#0f172a', marginBottom: '6px', borderRadius: '6px', borderLeft: '3px solid #2563eb', color: '#e2e8f0' }}>
                  🚪 {t.name} <span style={{ color: '#64748b', float: 'right' }}>[{t.location}]</span>
                </li>
              )) : (
                <li style={{ padding: '8px', color: '#64748b', backgroundColor: '#0f172a', borderRadius: '6px', fontSize: '12px', textAlign: 'center' }}>Контроллеры СКУД не обнаружены</li>
              )}
            </ul>

            <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid #334155' }}>
              <strong style={{ display: 'block', marginBottom: '10px', color: '#94a3b8', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Событийный стек локации</strong>
              <div style={{ maxHeight: '180px', overflowY: 'auto' }}>
                {activeZone.venueEvents && activeZone.venueEvents.length > 0 ? (
                  activeZone.venueEvents.map(ev => {
                    const isLive = now >= new Date(ev.start_date) && (!ev.end_date || now <= new Date(ev.end_date));
                    return (
                      <div key={ev.event_id} style={{ background: '#0f172a', padding: '10px', borderRadius: '6px', marginBottom: '8px', border: '1px solid #334155', borderLeft: isLive ? '4px solid #f97316' : '4px solid #10b981' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ fontSize: '10px', fontWeight: 'bold', color: isLive ? '#f97316' : '#10b981' }}>{isLive ? '● LIVE' : '○ SCHEDULED'}</span>
                          <span style={{ fontSize: '11px', color: '#f8fafc', fontWeight: 'bold' }}>{ev.ticket_price} ₽</span>
                        </div>
                        <div style={{ fontWeight: '600', fontSize: '12px', color: '#f8fafc', marginBottom: '4px' }}>{ev.title}</div>
                        <div style={{ color: '#94a3b8', fontSize: '11px' }}>🕒 {new Date(ev.start_date).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ fontSize: '11px', color: '#64748b', padding: '10px', textAlign: 'center', background: '#0f172a', borderRadius: '6px' }}>Активные мероприятия отсутствуют</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedWindyCameraId && (
        <WindyCamerasModal initialCameraId={selectedWindyCameraId} onClose={() => setSelectedWindyCameraId(null)} />
      )}
    </div>
  );
}
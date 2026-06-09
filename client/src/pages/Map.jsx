import React from 'react';
import '../styles/dashboard.css';
import SvgZoneMap from '../components/SvgZoneMap';

export default function MapPage() {
  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', color: '#f8fafc' }}>
      
      {/* Контейнер с картой */}
      <div style={{ marginBottom: '20px' }}>
        <SvgZoneMap width={1100} height={760} />
      </div>

      {/* Панель легенды карты */}
      <div style={{
        background: '#1e293b',
        border: '1px solid #334155',
        borderRadius: '16px',
        padding: '20px',
        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)'
      }}>
        <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8' }}>
          Легенда интерактивной топологии ИБ
        </h4>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
          
          {/* Секция: Статусы объектов */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', marginBottom: '10px', textTransform: 'uppercase' }}>Состояние зон</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: '#1e293b', border: '2px solid #475569', borderRadius: '4px' }}></div>
                <span>Объект в штатном режиме</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: '#451a03', border: '2px solid #f97316', borderRadius: '4px' }}></div>
                <span style={{ color: '#f97316', fontWeight: '600' }}>● Идет мероприятие (Live)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: '#064e3b', border: '2px solid #10b981', borderRadius: '4px' }}></div>
                <span style={{ color: '#10b981' }}>○ Запланировано событие</span>
              </div>
            </div>
          </div>

          {/* Секция: Типы площадок */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', marginBottom: '10px', textTransform: 'uppercase' }}>Тип периметра</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: '#1e293b', border: '2px solid #475569', borderRadius: '4px' }}></div>
                <span>Закрытый контур (Здание)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ width: '16px', height: '16px', backgroundColor: '#0f172a', border: '2.5px dashed #38bdf8', borderRadius: '4px' }}></div>
                <span style={{ color: '#38bdf8' }}>Открытая площадка (Open Air)</span>
              </div>
            </div>
          </div>

          {/* Секция: Технические средства охраны */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', marginBottom: '10px', textTransform: 'uppercase' }}>Оборудование ИБ</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {/* Камера видеонаблюдения */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ position: 'relative', width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: '6px', height: '6px', backgroundColor: '#22d3ee', borderRadius: '50%' }}></div>
                  <div style={{ position: 'absolute', width: '12px', height: '12px', border: '1px solid #22d3ee', borderRadius: '50%', opacity: 0.5 }}></div>
                </div>
                <span>Камера контура видеоаналитики</span>
              </div>
              {/* Точки доступа */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ padding: '2px 6px', backgroundColor: '#0f172a', border: '1px solid #475569', borderRadius: '4px', fontSize: '9px', fontWeight: 'bold', fontFamily: 'monospace', color: '#38bdf8' }}>СКУД</div>
                <span>Система контроля управления доступом</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <div style={{ padding: '2px 8px', backgroundColor: '#0f172a', border: '1px solid #475569', borderRadius: '4px', fontSize: '9px', fontWeight: 'bold', fontFamily: 'monospace', color: '#38bdf8' }}>КПП</div>
                <span>Контрольно-пропускной пункт</span>
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
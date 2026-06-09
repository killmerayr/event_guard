import React, { useState, useEffect } from 'react';

const YANDEX_MAP_API_KEY = 'c4c8fcfd-b25b-44ec-a2b2-188c0be44fa5';

export default function YandexStaticMap({ latitude = 55.7558, longitude = 37.6173, zoom = 10, events = [] }) {
  const [mapUrl, setMapUrl] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!latitude || !longitude) {
      setLoading(false);
      return;
    }

    // Build Static API URL
    let url = `https://static-maps.yandex.ru/1.x/`;
    
    // Center and zoom
    const params = new URLSearchParams();
    params.append('ll', `${longitude},${latitude}`);
    params.append('spn', `${(100 / zoom) * 0.5},${(100 / zoom) * 0.5}`); // Approximate zoom to span
    params.append('l', 'map'); // map, sat, skl (satellite, skeleton)
    params.append('size', '800,600');
    params.append('key', YANDEX_MAP_API_KEY);

    // Add event markers if provided
    if (events && events.length > 0) {
      const markers = events
        .filter(e => e.map_x && e.map_y)
        .slice(0, 10) // Static API limit
        .map(e => `${e.map_y},${e.map_x},pm2jal`) // Red markers
        .join('~');
      
      if (markers) {
        params.append('pt', markers);
      }
    }

    const fullUrl = `${url}?${params.toString()}`;
    setMapUrl(fullUrl);
    setLoading(false);
  }, [latitude, longitude, zoom, events]);

  if (loading) {
    return <div style={{ width: '100%', height: '600px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Загрузка карты...</div>;
  }

  if (!mapUrl) {
    return <div style={{ width: '100%', height: '600px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Ошибка загрузки карты</div>;
  }

  return (
    <div style={{ width: '100%', textAlign: 'center' }}>
      <img 
        src={mapUrl} 
        alt="Yandex Map" 
        style={{ 
          maxWidth: '100%', 
          height: 'auto',
          border: '1px solid #ddd',
          borderRadius: '4px'
        }}
        onError={() => console.error('Failed to load map image')}
      />
      <p style={{ fontSize: '12px', color: '#666', marginTop: '8px' }}>
        Ограничения: 25 000 запросов/день, макс 10 маркеров на запрос
      </p>
    </div>
  );
}

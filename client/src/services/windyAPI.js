const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

/**
 * Хелпер для нормализации данных веб-камер.
 * Адаптирован под плоскую структуру ответов бэкенда (где id приходит как webcamId).
 */
function normalizeResponse(data) {
  let rawWebcams = [];
  
  if (Array.isArray(data)) {
    rawWebcams = data;
  } else if (data?.result?.webcams) {
    rawWebcams = data.result.webcams;
  } else if (data?.result?.webcam) {
    rawWebcams = [data.result.webcam];
  } else if (data && typeof data === 'object') {
    rawWebcams = [data];
  }

  return rawWebcams.map(cam => {
    const id = cam?.id || cam?.webcamId;
    
    return {
      id: id,
      // ВАЖНО: сохраняем кастомное имя, если оно уже проброшено из venueDevices
      title: cam?.customName || cam?.title || 'Камера наблюдения',
      location: {
        latitude: cam?.location?.latitude || 0,
        longitude: cam?.location?.longitude || 0,
        city: cam?.location?.city || 'Неизвестно'
      },
      // Ссылка на чистый стрим без лишнего мусора Windy
      streamUrl: id ? `https://webcams.windy.com/webcams/public/embed/player/${id}/day?anims=0&controls=0&thumbs=0` : null,
      image: {
        current: null
      },
      url: cam?.url || '',
      timezone: cam?.timezone || '',
      status: cam?.status || 'active',
      lastUpdate: cam?.lastUpdate || cam?.lastUpdatedOn || ''
    };
  });
}

/**
 * Получить список случайных веб-камер
 */
export const fetchRandomWebcams = async (limit = 10) => {
  const url = `${API_BASE}/windy/webcams?limit=${encodeURIComponent(limit)}&order=random`;
  const resp = await fetch(url, { method: 'GET' });
  
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Proxy error: ${resp.status} ${resp.statusText} ${txt}`);
  }
  
  const data = await resp.json();
  console.log('Windy API response (Random):', data);
  return normalizeResponse(data);
};

/**
 * Получить конкретную камеру по её ID
 */
export const fetchWebcamById = async (id) => {
  const url = `${API_BASE}/windy/webcams/${encodeURIComponent(id)}`;
  const resp = await fetch(url, { method: 'GET' });
  
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Proxy error: ${resp.status} ${resp.statusText} ${txt}`);
  }
  
  const data = await resp.json();
  console.log('Дебаг ответа одной камеры:', data); 

  // Вычленяем сырой объект камеры из любого возможного места в ответе
  const cam = data?.result?.webcam || data?.result?.webcams?.[0] || (Array.isArray(data) ? data[0] : data);
  
  if (!cam || (!cam.id && !cam.webcamId)) {
    throw new Error('Webcam not found в ответе API');
  }
  
  // Нормализуем массив из одного элемента и отдаем этот элемент
  return normalizeResponse(cam)[0];
};

/**
 * Получить веб-камеры в рамках географических границ (карты)
 */
export const fetchWebcamsByBounds = async (bounds, limit = 50) => {
  const params = new URLSearchParams({
    north: String(bounds.north),
    south: String(bounds.south),
    east: String(bounds.east),
    west: String(bounds.west),
    limit: String(limit)
  });
  
  const url = `${API_BASE}/windy/webcams?${params.toString()}`;
  const resp = await fetch(url, { method: 'GET' });
  
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Proxy error: ${resp.status} ${resp.statusText} ${txt}`);
  }
  
  const data = await resp.json();
  console.log('Windy API response (Bounds):', data);
  return normalizeResponse(data);
};
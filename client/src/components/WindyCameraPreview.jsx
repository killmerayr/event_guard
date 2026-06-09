import React, { useEffect, useState } from 'react';
import '../styles/cctv-hud.css';

const WindyCameraPreview = ({ webcam, isLoading: externalLoading = false, error: externalError = null }) => {
  const [isLoading, setIsLoading] = useState(externalLoading);
  const [error, setError] = useState(externalError);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLiveIndicatorOn, setIsLiveIndicatorOn] = useState(true);

  // Ссылка на чистый плеер Windy (без кнопок и элементов управления)
  const streamUrl = webcam?.id 
    ? `https://webcams.windy.com/webcams/public/embed/player/${webcam.id}/day?anims=0&controls=0&thumbs=0` 
    : null;

  // Обновление часов каждую секунду
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Мигание индикатора LIVE (каждые 500мс)
  useEffect(() => {
    const blinker = setInterval(() => {
      setIsLiveIndicatorOn(prev => !prev);
    }, 500);

    return () => clearInterval(blinker);
  }, []);

  // Синхронизация внешних состояний загрузки
  useEffect(() => {
    setIsLoading(externalLoading);
    setError(externalError);
  }, [externalLoading, externalError]);

  const formatTime = (date) => {
    return date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('ru-RU', {
      year: '2-digit',
      month: '2-digit',
      day: '2-digit'
    });
  };

  return (
    <div className="cctv-camera-container" style={{ position: 'relative', overflow: 'hidden' }}>
      
      {/* Главный контейнер потока */}
      <div className="cctv-feed-wrapper" style={{ width: '100%', height: '400px', background: '#000', position: 'relative', overflow: 'hidden' }}>
        
        {streamUrl && !error ? (
          /* ХАК: Растягиваем iframe по ширине до 118% и увеличиваем масштаб, 
             чтобы вытолкнуть серую плашку Windy по центру за верхнюю границу экрана */
          <iframe
            src={streamUrl}
            title={webcam?.title}
            width="118%"
            height="550px" 
            onLoad={() => setIsLoading(false)}
            style={{ 
              border: 'none',
              position: 'absolute',
              top: '-118px', /* Прячет верхний логотип Windy и серую плашку с гео-названием */
              left: '-9%', /* Центрируем увеличенный поток относительно контейнера */
              pointerEvents: 'none', // Защита от кликов по плееру
              display: isLoading ? 'none' : 'block',
              transform: 'scale(1.17)', /* Зум кадра, срезающий ненужные текстовые вотермарки */
              transformOrigin: 'top center'
            }}
            allowFullScreen
          />
        ) : null}

        {/* Экраны загрузки */}
        {isLoading && !error && (
          <div className="cctv-loading-overlay" style={{ zIndex: 5 }}>
            <div className="cctv-spinner"></div>
            <div className="cctv-loading-text">Подключение к системе...</div>
          </div>
        )}

        {/* Экран ошибки */}
        {error && (
          <div className="cctv-error-overlay" style={{ zIndex: 5 }}>
            <div className="cctv-error-icon">!</div>
            <div className="cctv-error-text">{error}</div>
          </div>
        )}

        {/* ТВОЙ CCTV HUD ОВЕРЛЕЙ (рисуется прямо поверх видеопотока) */}
        <div className="cctv-hud-overlay" style={{ pointerEvents: 'none', zIndex: 10 }}>
          {/* Эффект сканирующих линий */}
          <div className="cctv-scanlines"></div>

          {/* Панели HUD */}
          <div className="cctv-hud-top">
            <div className={`cctv-live-indicator ${isLiveIndicatorOn ? 'active' : ''}`}>
              <span className="cctv-live-dot">●</span>
              <span className="cctv-live-text">LIVE</span>
            </div>

            {/* Выводим исключительно кастомное системное имя (например, Cam C1 - Stage) */}
            <div className="cctv-camera-title">{webcam?.customName || webcam?.title || 'Camera'}</div>

            <div className="cctv-timestamp">
              <div className="cctv-time">{formatTime(currentTime)}</div>
              <div className="cctv-date">{formatDate(currentTime)}</div>
            </div>
          </div>

          <div className="cctv-hud-bottom">
            <div className="cctv-location-info">
              <span className="cctv-location-label">Статус:</span>
              <span className="cctv-location-text" style={{ color: '#00ff00' }}> ПОДКЛЮЧЕНО</span>
            </div>

            <div className="cctv-recording-indicator">
              <span className="cctv-recording-dot">●</span>
              <span className="cctv-recording-text">REC</span>
            </div>
          </div>

          {/* Угловые маркеры рамки */}
          <div className="cctv-corner-marker top-left"></div>
          <div className="cctv-corner-marker top-right"></div>
          <div className="cctv-corner-marker bottom-left"></div>
          <div className="cctv-corner-marker bottom-right"></div>
        </div>
      </div>
    </div>
  );
};

export default WindyCameraPreview;
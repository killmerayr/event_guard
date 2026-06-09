import React, { useState, useEffect } from 'react';
import WindyCameraPreview from './WindyCameraPreview';
import { fetchRandomWebcams, fetchWebcamById } from '../services/windyAPI';
import '../styles/windy-modal.css';

const WindyCamerasModal = ({ onClose, initialCameraId = null, cameraName = null, onCameraSelect = null }) => {
  const [webcams, setWebcams] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCamera, setSelectedCamera] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    loadWebcamData();
  }, [retryCount, initialCameraId]);

  const loadWebcamData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      if (initialCameraId) {
        // Запрашиваем данные из API, прокидывая кастомное имя (например, "Cam C1 - Stage")
        const targetName = cameraName || 'Камера наблюдения';
        const cam = await fetchWebcamById(initialCameraId, targetName);
        
        // Принудительно гарантируем, что Windy не перепишет наше имя
        const finalizedCam = {
          ...cam,
          title: targetName,
          customName: targetName
        };

        setSelectedCamera(finalizedCam);
        setWebcams([finalizedCam]);
      } else {
        // Если ID нет (дефолтный режим списка случайных камер)
        const cams = await fetchRandomWebcams(10);
        setWebcams(cams);
        setSelectedCamera(cams[0] || null);
      }
    } catch (err) {
      console.error('Failed to load webcam:', err);
      setError(`Ошибка загрузки камеры: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = () => setRetryCount(prev => prev + 1);

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleCameraSelect = (camera) => {
    setSelectedCamera(camera);
    if (onCameraSelect) onCameraSelect(camera);
  };

  const isSingleMode = !!initialCameraId;

  return (
    <div className="windy-modal-overlay" onClick={handleBackdropClick}>
      <div className={`windy-modal-container ${isSingleMode ? 'single-mode' : ''}`}>
        
        {/* Header */}
        <div className="windy-modal-header">
          <h2 className="windy-modal-title">
            {/* Строго выводим кастомное системное имя */}
            {selectedCamera ? (selectedCamera.customName || selectedCamera.title) : 'Просмотр камеры'}
          </h2>
          <button className="windy-modal-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Main content */}
        <div className="windy-modal-content">
          <div className="windy-main-camera-section" style={{ width: isSingleMode ? '100%' : '' }}>
            {selectedCamera ? (
              <WindyCameraPreview
                webcam={selectedCamera}
                isLoading={isLoading}
              />
            ) : (
              <div className="windy-no-camera">
                <p>{isLoading ? 'Загрузка...' : 'Камера не найдена'}</p>
              </div>
            )}
          </div>

          {/* Сайдбар со списком скрываем в сингл-режиме безопасности */}
          {!isSingleMode && (
            <div className="windy-cameras-list-section">
              <div className="windy-list-header">
                <h3>Доступные камеры</h3>
                {isLoading && <span className="windy-loading-indicator">Загрузка...</span>}
              </div>

              {error ? (
                <div className="windy-error-message">
                  <p>{error}</p>
                  <button onClick={handleRetry} className="windy-retry-button">🔄 Повторить</button>
                </div>
              ) : (
                <div className="windy-cameras-grid">
                  {webcams.map(camera => (
                    <button
                      key={camera.id}
                      className={`windy-camera-item ${selectedCamera?.id === camera.id ? 'active' : ''}`}
                      onClick={() => handleCameraSelect(camera)}
                      title={camera.title}
                    >
                      <div className="windy-camera-item-thumbnail">
                        <div style={{ width: '100%', height: '100%', background: '#222', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666', fontSize: '10px' }}>
                          CAM
                        </div>
                      </div>
                      <div className="windy-camera-item-info">
                        <p className="windy-camera-item-title">{camera.title}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="windy-modal-footer">
          <p className="windy-footer-info">
            Система: Симуляция CCTV | Статус: {selectedCamera?.status === 'active' ? 'ONLINE' : 'OFFLINE'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default WindyCamerasModal;
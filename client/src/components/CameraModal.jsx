import React from 'react';
import CameraFeed from './CameraFeed';
import '../styles/camera.css';

const CameraModal = ({ eventName, onClose }) => {
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="camera-modal-overlay" onClick={handleBackdropClick}>
      <div className="camera-modal">
        <div className="camera-modal-header">
          <div className="camera-modal-title">
            <span className="camera-icon">📷</span>
            <span>{eventName} - Camera Feed</span>
          </div>
          <button className="camera-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="camera-modal-body">
          <CameraFeed 
            eventName={eventName}
            onRefresh={() => {
              // Callback при обновлении камеры
            }}
          />
        </div>

        <div className="camera-modal-footer">
          <div className="camera-info-text">
            Live camera feeds from around the world. 
            <br />
            <small>Image quality depends on camera availability</small>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CameraModal;

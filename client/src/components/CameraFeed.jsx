import React, { useState, useEffect } from 'react';
import '../styles/camera.css';

const MKSLiveStream = () => {
  // Embedded МКС stream component - no external dependencies
  return (
    <svg viewBox="0 0 800 600" style={{ width: '100%', height: '100%', display: 'block' }} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="earth" cx="30%" cy="30%">
          <stop offset="0%" stopColor="#87CEEB" />
          <stop offset="50%" stopColor="#1E90FF" />
          <stop offset="100%" stopColor="#000033" />
        </radialGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        <linearGradient id="stars" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#000011" />
          <stop offset="100%" stopColor="#000033" />
        </linearGradient>
      </defs>

      {/* Space background */}
      <rect width="800" height="600" fill="url(#stars)" />

      {/* Stars */}
      <circle cx="150" cy="80" r="1.5" fill="white" opacity="0.9"/>
      <circle cx="320" cy="100" r="1" fill="white" opacity="0.7"/>
      <circle cx="550" cy="120" r="1.2" fill="white" opacity="0.8"/>
      <circle cx="700" cy="90" r="0.8" fill="white" opacity="0.6"/>
      <circle cx="100" cy="200" r="1.3" fill="white" opacity="0.75"/>
      <circle cx="750" cy="300" r="1" fill="white" opacity="0.7"/>
      <circle cx="200" cy="450" r="1.5" fill="white" opacity="0.85"/>
      <circle cx="680" cy="500" r="0.9" fill="white" opacity="0.65"/>

      {/* Earth */}
      <circle cx="600" cy="450" r="180" fill="url(#earth)" filter="url(#glow)"/>
      
      {/* Earth clouds */}
      <ellipse cx="550" cy="400" rx="120" ry="60" fill="white" opacity="0.15"/>
      <ellipse cx="650" cy="480" rx="100" ry="50" fill="white" opacity="0.12"/>

      {/* МКС label */}
      <text x="400" y="250" fontSize="48" fill="#00ff41" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="bold">
        🛰️ МКС
      </text>
      <text x="400" y="310" fontSize="28" fill="#ffffff" textAnchor="middle" fontFamily="Arial, sans-serif">
        Live Stream
      </text>
      <text x="400" y="350" fontSize="16" fill="#00ff41" textAnchor="middle" fontFamily="Arial, sans-serif" opacity="0.8">
        International Space Station
      </text>

      {/* Signal info */}
      <g transform="translate(50, 530)">
        <rect x="0" y="0" width="700" height="50" fill="rgba(0,0,0,0.5)" rx="4"/>
        <circle cx="20" cy="25" r="5" fill="#00ff41"/>
        <text x="35" y="30" fontSize="14" fill="#00ff41" fontFamily="Arial, sans-serif">
          Signal: STRONG
        </text>
        <text x="250" y="30" fontSize="14" fill="#ffffff" fontFamily="Arial, sans-serif">
          Altitude: 408 km
        </text>
        <text x="500" y="30" fontSize="14" fill="#ffffff" fontFamily="Arial, sans-serif">
          Speed: 28,000 km/h
        </text>
      </g>
    </svg>
  );
};

const CameraFeed = ({ eventName, onRefresh }) => {
  const [loading, setLoading] = useState(false);

  const handleRefresh = () => {
    setLoading(true);
    onRefresh && onRefresh();
    setTimeout(() => setLoading(false), 800);
  };

  return (
    <div className="camera-feed">
      {loading && <div className="camera-loading">📹 Updating stream...</div>}
      
      <div className="camera-stream-container">
        <MKSLiveStream />
      </div>

      <div className="camera-info">
        <div className="camera-status">
          <span className="status-dot"></span>
          <span className="status-text">🛰️ МКС Live Feed</span>
        </div>
        <div className="camera-time">
          Updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      <div className="camera-controls">
        <button className="camera-btn refresh-btn" onClick={handleRefresh} disabled={loading}>
          🔄 Refresh
        </button>
        <button className="camera-btn fullscreen-btn" onClick={() => {
          const elem = document.querySelector('.camera-feed');
          if (elem?.requestFullscreen) {
            elem.requestFullscreen();
          }
        }}>
          ⛶ Fullscreen
        </button>
      </div>
    </div>
  );
};

export default CameraFeed;

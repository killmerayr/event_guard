 import React, { useEffect, useRef, useState } from 'react';
  import HLS from 'hls.js';
  import '../styles/camera.css';

  const CameraPreview = ({ cameraName, isDisabled = false }) => {
    const videoRef = useRef(null);
    const hlsRef = useRef(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [imageUrl, setImageUrl] = useState(null);

    // Stream URL can be provided by parent; if not provided, streaming is skipped
    const streamUrl = typeof cameraName === 'object' && cameraName?.streamUrl ? cameraName.streamUrl : null;
    const previewUrl = typeof cameraName === 'object' && cameraName?.image?.current ? cameraName.image.current : null;

    // If cameraName is a string, parent didn't pass streamUrl; consumer can pass streamUrl prop instead

    useEffect(() => {
      if (isDisabled || !videoRef.current) return;

      if (!streamUrl && !previewUrl) {
        setIsLoading(false);
        setError('Поток недоступен');
        return;
      }

      if (previewUrl) {
        setIsLoading(false);
        setImageUrl(previewUrl);
        return;
      }

      setIsLoading(true);
      setError(null);

      const video = videoRef.current;

      // Check if HLS is supported
      if (HLS.isSupported()) {
        if (hlsRef.current) {
          hlsRef.current.destroy();
        }

        const hls = new HLS({
          debug: false,
          enableWorker: true,
          lowLatencyMode: true,
        });

        hlsRef.current = hls;

        hls.loadSource(streamUrl);
        hls.attachMedia(video);

        hls.on(HLS.Events.MANIFEST_PARSED, () => {
          setIsLoading(false);
          video.play().catch(() => {
            setIsLoading(false);
          });
        });

        hls.on(HLS.Events.ERROR, (event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case HLS.ErrorTypes.NETWORK_ERROR:
                setError('Ошибка сети');
                break;
              case HLS.ErrorTypes.MEDIA_ERROR:
                setError('Ошибка воспроизведения');
                break;
              default:
                setError('Ошибка потока');
                break;
            }
            setIsLoading(false);
          }
        });

        return () => {
          if (hls) {
            hls.destroy();
          }
        };
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        // Native HLS support (Safari)
        video.src = streamUrl;
        video.addEventListener('loadedmetadata', () => {
          setIsLoading(false);
          video.play().catch(() => {
            setIsLoading(false);
          });
        });
        video.addEventListener('error', () => {
          setError('Ошибка при загрузке потока');
          setIsLoading(false);
        });
      } else {
        setError('HLS не поддерживается в вашем браузере');
        setIsLoading(false);
      }
    }, [isDisabled, previewUrl, streamUrl]);

    return (
      <div className="camera-preview-container">
        {isDisabled && (
          <div className="camera-overlay-disabled">
            <div className="camera-lock-icon"></div>
            <div className="camera-disabled-text">Камера недоступна</div>
          </div>
        )}

        {isLoading && !error && !imageUrl && (
          <div className="camera-loading-overlay">
            <div className="spinner"></div>
            <div className="loading-text">Подключение к потоку...</div>
          </div>
        )}

        {error && !imageUrl && (
          <div className="camera-error-overlay">
            <div className="error-icon">!</div>
            <div className="error-text">{error}</div>
          </div>
        )}

        {imageUrl && (
          <img
            src={imageUrl}
            alt="Camera Preview"
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#000',
              objectFit: 'contain',
            }}
          />
        )}

        {!imageUrl && (
          <video
            ref={videoRef}
            className="camera-video"
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#000',
              objectFit: 'contain',
            }}
          />
        )}

        <div className="camera-info-overlay">
          <div className="info-left">
            <span className="rec-indicator"></span>
            <span className="rec-text">LIVE</span>
            <span className="camera-name">{cameraName}</span>
          </div>
          <div className="info-right">
            <span className="time">{new Date().toLocaleTimeString('ru-RU')}</span>
          </div>
        </div>
      </div>
    );
  };

  export default CameraPreview;
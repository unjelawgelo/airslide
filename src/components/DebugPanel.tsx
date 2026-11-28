import React, { useEffect, useRef } from 'react';
import { DebugGestureInfo, HandLandmarks } from '../gesture/GestureTypes';
import { LANDMARK_INDEX } from '../gesture/PointingDetector';

export interface DebugPanelProps {
  debugInfo: DebugGestureInfo;
  landmarks: HandLandmarks | null;
  videoElement: HTMLVideoElement | null;
  currentIndex: number;
  totalPhotos: number;
  cameraStatus: string;
}

const HAND_CONNECTIONS = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [9, 10], [10, 11], [11, 12],
  // Ring finger
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm connections
  [5, 9], [9, 13], [13, 17],
];

export const DebugPanel: React.FC<DebugPanelProps> = ({
  debugInfo,
  landmarks,
  videoElement,
  currentIndex,
  totalPhotos,
  cameraStatus,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sync canvas resolution to its actual CSS display size to avoid blur/stretch
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const displayW = Math.round(rect.width * dpr) || 280;
    const displayH = Math.round(rect.height * dpr) || 158;
    if (canvas.width !== displayW || canvas.height !== displayH) {
      canvas.width = displayW;
      canvas.height = displayH;
    }

    const w = canvas.width;
    const h = canvas.height;

    // Draw camera frame if available
    if (videoElement && videoElement.readyState >= 2) {
      try {
        ctx.drawImage(videoElement, 0, 0, w, h);
      } catch {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
      }
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
    }

    // Draw hand landmarks and connections
    if (landmarks && landmarks.length >= 21) {
      ctx.strokeStyle = debugInfo.isValidPose ? 'rgba(0, 229, 255, 0.7)' : 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 2;

      for (const [start, end] of HAND_CONNECTIONS) {
        const p1 = landmarks[start];
        const p2 = landmarks[end];
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1.x * w, p1.y * h);
          ctx.lineTo(p2.x * w, p2.y * h);
          ctx.stroke();
        }
      }

      // Draw landmarks
      landmarks.forEach((lm, index) => {
        const x = lm.x * w;
        const y = lm.y * h;

        ctx.beginPath();
        if (index === LANDMARK_INDEX.INDEX_TIP || index === LANDMARK_INDEX.THUMB_TIP) {
          // Highlight thumb and index tips
          ctx.arc(x, y, debugInfo.isPinching ? 6 : 4, 0, Math.PI * 2);
          ctx.fillStyle = debugInfo.isPinching ? '#10b981' : '#00e5ff';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.fill();
        }
      });

      // Highlight Pinch Focal Point on Debug Canvas
      if (debugInfo.isPinching && debugInfo.anchorPoint) {
        const px = debugInfo.anchorPoint.x * w;
        const py = debugInfo.anchorPoint.y * h;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }, [landmarks, videoElement, debugInfo.isValidPose, debugInfo.isPinching, debugInfo.anchorPoint]);

  return (
    <div className="debug-panel">
      <div className="debug-header">
        <span className="debug-title">AIRSLIDE DEBUG</span>
        <span className={`badge-status ${debugInfo.phase.toLowerCase()}`}>
          {debugInfo.phase}
        </span>
      </div>

      <div className="debug-video-container">
        <canvas ref={canvasRef} className="debug-canvas" />
      </div>

      <div className="debug-metrics-grid">
        <div className="metric-item">
          <span className="metric-label">Hand Pose</span>
          <span className="metric-value" style={{ color: debugInfo.isValidPose ? '#10b981' : '#f59e0b' }}>
            {debugInfo.isPinching
              ? '👌 PINCH (ZOOM)'
              : debugInfo.poseType === 'OPEN_PALM'
              ? '✋ OPEN PALM'
              : debugInfo.poseType === 'POINTING'
              ? '👉 POINTING'
              : 'NONE'}
          </span>
        </div>

        <div className="metric-item">
          <span className="metric-label">Zoom Level</span>
          <span className="metric-value" style={{ color: debugInfo.isPinching ? '#10b981' : '#fff' }}>
            {debugInfo.zoomScale.toFixed(1)}x {debugInfo.isPinching ? '(Active)' : ''}
          </span>
        </div>

        <div className="metric-item">
          <span className="metric-label">FPS / Latency</span>
          <span className="metric-value">
            {debugInfo.fps} FPS ({debugInfo.inferenceTimeMs}ms)
          </span>
        </div>

        <div className="metric-item">
          <span className="metric-label">Photo Position</span>
          <span className="metric-value">
            {totalPhotos > 0 ? `${currentIndex + 1} of ${totalPhotos}` : '0 of 0'}
          </span>
        </div>
      </div>

      <div className="metric-item" style={{ gridColumn: 'span 2' }}>
        <span className="metric-label">Pinch Focal Target</span>
        <span className="metric-value" style={{ color: '#00e5ff' }}>
          {debugInfo.pinchFocalPoint
            ? `X: ${Math.round(debugInfo.pinchFocalPoint.x * 100)}%, Y: ${Math.round(debugInfo.pinchFocalPoint.y * 100)}%`
            : 'None (Full Frame)'}
        </span>
      </div>

      <div className="metric-item" style={{ gridColumn: 'span 2' }}>
        <span className="metric-label">Camera Status</span>
        <span className="metric-value" style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
          {cameraStatus}
        </span>
      </div>
    </div>
  );
};

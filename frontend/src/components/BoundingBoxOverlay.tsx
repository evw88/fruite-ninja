import React from 'react';
import { BoundingBox, DetectedEntity, ProposedSwipeRoute } from '../types';

interface BoundingBoxOverlayProps {
  boxes?: BoundingBox[];
  detections?: DetectedEntity[];
  proposedRoute?: ProposedSwipeRoute | null;
  width?: number;
  height?: number;
  showLabels?: boolean;
}

export const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({
  boxes,
  detections,
  proposedRoute,
  width = 1280,
  height = 720,
  showLabels = true
}) => {
  // Normalize detections to standard box format if detections provided
  const items = detections
    ? detections.map(d => ({
        id: d.id,
        class_id: d.class_id,
        class_name: d.class_name,
        confidence: d.confidence,
        // Normalized or absolute
        left: (d.bbox[0] / width) * 100,
        top: (d.bbox[1] / height) * 100,
        boxWidth: ((d.bbox[2] - d.bbox[0]) / width) * 100,
        boxHeight: ((d.bbox[3] - d.bbox[1]) / height) * 100,
        centerX: (d.center[0] / width) * 100,
        centerY: (d.center[1] / height) * 100
      }))
    : (boxes || []).map((b, idx) => ({
        id: idx + 1,
        class_id: b.class_id as 0 | 1,
        class_name: b.class_name,
        confidence: b.confidence,
        left: (b.x_center - b.width / 2) * 100,
        top: (b.y_center - b.height / 2) * 100,
        boxWidth: b.width * 100,
        boxHeight: b.height * 100,
        centerX: b.x_center * 100,
        centerY: b.y_center * 100
      }));

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {/* 1. Bounding Boxes */}
      {items.map(item => {
        const isBomb = item.class_id === 1;
        const color = isBomb ? '#ef4444' : '#22c55e';
        const label = isBomb ? 'BOMB' : 'FRUIT';

        return (
          <div
            key={item.id}
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              width: `${item.boxWidth}%`,
              height: `${item.boxHeight}%`,
              borderColor: color
            }}
            className="absolute border-2 rounded-sm shadow-sm transition-all duration-75"
          >
            {showLabels && (
              <div
                style={{ backgroundColor: color }}
                className="absolute -top-5 left-0 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-white uppercase tracking-wider flex items-center gap-1 shadow"
              >
                <span>{label}</span>
                {item.confidence !== undefined && (
                  <span className="opacity-90">{Math.round(item.confidence * 100)}%</span>
                )}
              </div>
            )}

            {/* Center dot marker */}
            <div
              style={{ backgroundColor: color }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
            />
          </div>
        );
      })}

      {/* 2. Proposed Swipe Route Overlay */}
      {proposedRoute && proposedRoute.waypoints.length >= 2 && (
        <svg className="absolute inset-0 w-full h-full">
          <polyline
            points={proposedRoute.waypoints
              .map(wp => `${(wp.x / width) * 100}%,${(wp.y / height) * 100}%`)
              .join(' ')}
            fill="none"
            stroke={proposedRoute.is_safe ? '#38bdf8' : '#ef4444'}
            strokeWidth="3.5"
            strokeDasharray={proposedRoute.is_safe ? '6,3' : '4,4'}
            strokeLinecap="round"
            className="animate-pulse"
          />
          {proposedRoute.waypoints.map((wp, idx) => (
            <circle
              key={idx}
              cx={`${(wp.x / width) * 100}%`}
              cy={`${(wp.y / height) * 100}%`}
              r="5"
              fill={proposedRoute.is_safe ? '#06b6d4' : '#ef4444'}
              stroke="#ffffff"
              strokeWidth="2"
            />
          ))}
        </svg>
      )}
    </div>
  );
};

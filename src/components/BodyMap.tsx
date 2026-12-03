import type { KeyboardEvent } from 'react';
import type { MeasurementField } from '../types/measurement';

interface BodyMapProps {
  activeField: MeasurementField | null;
  onSelect: (field: MeasurementField) => void;
}

const points: {
  key: MeasurementField;
  label: string;
  x: number;
  y: number;
  number: string;
}[] = [
  { key: 'upperArm', label: 'Upper arm', x: 225, y: 120, number: '1' },
  { key: 'forearm', label: 'Forearm', x: 235, y: 159, number: '2' },
  { key: 'bust', label: 'Bust', x: 160, y: 150, number: '3' },
  { key: 'underbust', label: 'Underbust', x: 160, y: 178, number: '4' },
  { key: 'waist', label: 'Waist / abdomen', x: 160, y: 214, number: '5' },
  { key: 'hips', label: 'Hips / buttocks', x: 160, y: 252, number: '6' },
  { key: 'upperThigh', label: 'Upper thigh', x: 139, y: 310, number: '7' },
  { key: 'lowerThigh', label: 'Lower thigh', x: 134, y: 354, number: '8' },
  { key: 'calf', label: 'Calf', x: 135, y: 420, number: '9' },
];

export function BodyMap({ activeField, onSelect }: BodyMapProps) {
  const handleKeyDown = (event: KeyboardEvent<SVGGElement>, field: MeasurementField) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(field);
    }
  };

  return (
    <div className="body-map-wrap">
      <svg
        className="body-map"
        viewBox="0 0 320 500"
        role="group"
        aria-label="Front-view body diagram with clickable measurement points"
      >
        <defs>
          <linearGradient id="bodyGradient" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#d9d8ff" />
            <stop offset="100%" stopColor="#b8c2f2" />
          </linearGradient>
        </defs>
        <circle cx="160" cy="43" r="24" fill="url(#bodyGradient)" />
        <path d="M145 66 L145 83 L175 83 L175 66" fill="url(#bodyGradient)" />
        <path
          d="M139 82 C120 81 107 91 98 110 L79 153 Q75 165 85 170 Q95 175 100 163 L116 134 L111 188 Q108 221 119 255 L132 278 L127 390 L122 445 Q121 461 137 463 Q151 465 154 448 L160 375 L166 448 Q169 465 183 463 Q199 461 198 445 L193 390 L188 278 L201 255 Q212 221 209 188 L204 134 L220 163 Q225 175 235 170 Q245 165 241 153 L222 110 C213 91 200 81 181 82 L176 84 L144 84 Z"
          fill="url(#bodyGradient)"
          stroke="#9ca8d8"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M116 149 Q160 163 204 149 M116 178 Q160 190 204 178 M119 214 Q160 224 201 214 M120 252 Q160 263 200 252" fill="none" stroke="#8d9bcf" strokeWidth="1.5" strokeDasharray="4 5" opacity="0.8" />
        <path d="M138 305 Q160 313 182 305 M133 352 Q160 360 187 352 M130 418 Q160 425 190 418" fill="none" stroke="#8d9bcf" strokeWidth="1.5" strokeDasharray="4 5" opacity="0.8" />

        {points.map((point) => {
          const isActive = activeField === point.key;
          return (
            <g
              key={point.key}
              className={`body-map-point${isActive ? ' is-active' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`Focus ${point.label} input`}
              onClick={() => onSelect(point.key)}
              onKeyDown={(event) => handleKeyDown(event, point.key)}
            >
              <circle cx={point.x} cy={point.y} r="12" className="point-hit-area" />
              <circle cx={point.x} cy={point.y} r="9" className="point-dot" />
              <text x={point.x} y={point.y + 3.5} textAnchor="middle" className="point-number">{point.number}</text>
            </g>
          );
        })}
      </svg>
      <p className="body-map-caption">Select a numbered point to jump to that measurement.</p>
    </div>
  );
}

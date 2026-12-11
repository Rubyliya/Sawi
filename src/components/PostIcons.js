import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function PhotoGalleryIcon({ color, accentColor, size = 36 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <Rect
        x={4}
        y={6}
        width={28}
        height={24}
        rx={5}
        stroke={color}
        strokeWidth={2}
      />
      <Circle cx={12} cy={14} r={2.5} stroke={accentColor || color} strokeWidth={1.8} />
      <Path
        d="M6.5 26L14 18.5L19.5 23.5L24 19L29.5 25"
        stroke={accentColor || color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ShieldCheckIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3L4.5 6.2V11.8C4.5 16.5 7.7 20.6 12 21.8C16.3 20.6 19.5 16.5 19.5 11.8V6.2L12 3Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M9 12.2L11.1 14.3L15.3 9.9"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function VideoCameraIcon({ color, size = 22 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={3}
        y={6.5}
        width={13}
        height={11}
        rx={2.5}
        stroke={color}
        strokeWidth={1.7}
      />
      <Path
        d="M16 10.2L20.5 7.7V16.3L16 13.8V10.2Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function DragGripIcon({ color, size = 14 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Circle cx={5.5} cy={3.5} r={1.1} fill={color} />
      <Circle cx={10.5} cy={3.5} r={1.1} fill={color} />
      <Circle cx={5.5} cy={8} r={1.1} fill={color} />
      <Circle cx={10.5} cy={8} r={1.1} fill={color} />
      <Circle cx={5.5} cy={12.5} r={1.1} fill={color} />
      <Circle cx={10.5} cy={12.5} r={1.1} fill={color} />
    </Svg>
  );
}

export function SuccessCheckBadgeIcon({
  strokeColor,
  fillColor,
  size = 64,
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Circle
        cx={32}
        cy={32}
        r={26}
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth={2.6}
      />
      <Path
        d="M22 33L29 40L43 24"
        stroke={strokeColor}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CheckMarkIcon({ color, size = 16 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12.5L9.8 17.2L19 7.5"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

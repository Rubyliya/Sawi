import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export function SettingsGearIcon({ color, size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={3.2} stroke={color} strokeWidth={1.7} />
      <Path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
        stroke={color}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function StarIcon({ color, filled = true, size = 14 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.8L14.9 8.7L21.4 9.6L16.7 14.2L17.8 20.7L12 17.6L6.2 20.7L7.3 14.2L2.6 9.6L9.1 8.7L12 2.8Z"
        stroke={color}
        fill={filled ? color : 'none'}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function StarBurstIcon({ strokeColor, size = 68 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 68 68" fill="none">
      <Path
        d="M38 14L43.2 24.6L54.8 26.3L46.4 34.5L48.4 46L38 40.5L27.6 46L29.6 34.5L21.2 26.3L32.8 24.6L38 14Z"
        stroke={strokeColor}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <Path
        d="M12 24H20M9 32H18M13 40H21"
        stroke={strokeColor}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function VerifiedBadgeIcon({ bgColor, checkColor, size = 22 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={11} fill={bgColor} />
      <Path
        d="M7.5 12.5L10.5 15.5L16.5 9"
        stroke={checkColor}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function BlockSlashIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.8} />
      <Path
        d="M5.7 5.7L18.3 18.3"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function GlobeIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.7} />
      <Path
        d="M3.5 12H20.5M12 3C14.6 5.6 16 8.7 16 12C16 15.3 14.6 18.4 12 21C9.4 18.4 8 15.3 8 12C8 8.7 9.4 5.6 12 3Z"
        stroke={color}
        strokeWidth={1.7}
      />
    </Svg>
  );
}

export function UserCardIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={3}
        y={5}
        width={18}
        height={14}
        rx={2.5}
        stroke={color}
        strokeWidth={1.7}
      />
      <Circle cx={9} cy={11} r={2.2} stroke={color} strokeWidth={1.5} />
      <Path
        d="M6.5 16C7.2 14.5 10.8 14.5 11.5 16M14 10H18M14 13.5H17"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

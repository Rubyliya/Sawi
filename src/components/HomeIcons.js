import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
export function SearchIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={1.8} />
      <Path
        d="M16.5 16.5L21 21"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function CrosshairIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={7} stroke={color} strokeWidth={1.7} />
      <Circle cx={12} cy={12} r={2.2} fill={color} />
      <Path
        d="M12 2V5M12 19V22M2 12H5M19 12H22"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function HeartIcon({ color, filled = false, size = 22 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 20.4C12 20.4 4 15.1 4 9.2C4 6.6 6 4.5 8.5 4.5C10.1 4.5 11.4 5.3 12 6.5C12.6 5.3 13.9 4.5 15.5 4.5C18 4.5 20 6.6 20 9.2C20 15.1 12 20.4 12 20.4Z"
        stroke={color}
        fill={filled ? color : 'none'}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function ShareIcon({ color, size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={18} cy={5} r={2.6} stroke={color} strokeWidth={1.7} />
      <Circle cx={6} cy={12} r={2.6} stroke={color} strokeWidth={1.7} />
      <Circle cx={18} cy={19} r={2.6} stroke={color} strokeWidth={1.7} />
      <Path
        d="M8.3 10.8L15.7 6.2M8.3 13.2L15.7 17.8"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function MoreVerticalIcon({ color, size = 20 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={6} r={1.6} fill={color} />
      <Circle cx={12} cy={12} r={1.6} fill={color} />
      <Circle cx={12} cy={18} r={1.6} fill={color} />
    </Svg>
  );
}
export function ChevronDownIcon({ color, size = 14 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 9L12 15L18 9"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function ChevronRightIcon({ color, size = 16 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 6L15 12L9 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function HomeTabIcon({ color, size = 22 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 10.5L12 4L20 10.5V19.5C20 20.1 19.6 20.5 19 20.5H5C4.4 20.5 4 20.1 4 19.5V10.5Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M9.5 20.5V14.5H14.5V20.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function CategoriesTabIcon({ color, size = 21 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x={3.5}
        y={3.5}
        width={7}
        height={7}
        rx={1.5}
        stroke={color}
        strokeWidth={1.7}
      />
      <Rect
        x={13.5}
        y={3.5}
        width={7}
        height={7}
        rx={1.5}
        stroke={color}
        strokeWidth={1.7}
      />
      <Rect
        x={3.5}
        y={13.5}
        width={7}
        height={7}
        rx={1.5}
        stroke={color}
        strokeWidth={1.7}
      />
      <Rect
        x={13.5}
        y={13.5}
        width={7}
        height={7}
        rx={1.5}
        stroke={color}
        strokeWidth={1.7}
      />
    </Svg>
  );
}
export function PlusIcon({ color, size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 5V19M5 12H19"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function MessagesTabIcon({ color, size = 21 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 6.5C4 5.1 5.1 4 6.5 4H17.5C18.9 4 20 5.1 20 6.5V15C20 16.4 18.9 17.5 17.5 17.5H9L5 20.5V17.5C4.4 17.1 4 16.1 4 15V6.5Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M8.5 9.5H15.5M8.5 12.8H13"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function ProfileTabIcon({ color, size = 22 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.7} />
      <Circle cx={12} cy={9.2} r={2.6} stroke={color} strokeWidth={1.6} />
      <Path
        d="M7.2 18.5C8.2 16.3 10 15.2 12 15.2C14 15.2 15.8 16.3 16.8 18.5"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function WarningTriangleIcon({ color, size = 16 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.5L21 19.5H3L12 3.5Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M12 10V14"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Circle cx={12} cy={16.8} r={0.9} fill={color} />
    </Svg>
  );
}
export function SearchEmptyIcon({ color, size = 24 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={1.8} />
      <Path
        d="M16.5 16.5L21 21M9 9L13 13M13 9L9 13"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function EmptyBoxIcon({
  strokeColor,
  badgeBgColor = '#0D0C0C',
  size = 80,
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <Path
        d="M40 12L64 25V53L40 66L16 53V25L40 12Z"
        stroke={strokeColor}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path
        d="M16 25L40 38L64 25"
        stroke={strokeColor}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path
        d="M40 38V66"
        stroke={strokeColor}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Circle
        cx={61}
        cy={59}
        r={13}
        fill={badgeBgColor}
        stroke={strokeColor}
        strokeWidth={3}
      />
      <Path
        d="M56.5 54.5L65.5 63.5M65.5 54.5L56.5 63.5"
        stroke={strokeColor}
        strokeWidth={2.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function CloseIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 6L18 18M18 6L6 18"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function FilterSlidersIcon({ color, size = 18 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 7H20M4 17H20"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Circle cx={9} cy={7} r={2.3} fill={color} />
      <Circle cx={15} cy={17} r={2.3} fill={color} />
    </Svg>
  );
}
export function FlameIcon({ color, size = 14 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12.5 3C12.5 3 17.5 6.8 17.5 12.2C17.5 16 14.9 19.2 11.8 19.5C8.7 19.2 6.5 16.5 6.5 13C6.5 10.6 7.8 8.5 9.2 7.2C9.1 9 10.1 10.3 11.4 10.5C11 7.8 11.8 5.2 12.5 3Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

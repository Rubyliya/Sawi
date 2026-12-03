// Design tokens from the SAWI Figma file (light / dark modes).

export const palette = {
  brand: '#46050D', // background/brand, button/bg (dark)
  gold: '#EAC271', // S - Alternative, button/bg (light)
  goldLight: '#EECF8F', // brand/secondary, text/tertiary
  goldTint: '#EBB33F', // soft-light photo tint (light)
  ink: '#0C0D0D', // text/primary (light)
  black: '#000000',
  white: '#FFFFFF',
  muted: '#505050',
};

export const fonts = {
  heading: 'Outfit-Medium', // H1 / Button
  regular: 'Outfit-Regular', // Input Tag / Input Data
  body: 'Jost-Regular', // Body 1
  bodyMedium: 'Jost-Medium',
};

export type ColorMode = 'light' | 'dark';

// Semantic colors used by the auth (login / sign-up) screens.
export const authColors = {
  light: {
    background: '#FBFBFB', // background/secondary
    text: palette.ink, // text/primary
    inputBg: '#F9F6F6', // background/primary
    inputBorder: 'rgba(136,142,145,0.12)', // borders/tertiary
    inputText: palette.ink,
    placeholder: 'rgba(80,80,80,0.75)', // text/secondary
    primaryBg: palette.gold, // button/bg
    primaryText: palette.ink, // button/text
    outline: palette.ink,
    checkbox: palette.gold, // background/tertiary-2
    link: palette.gold, // brand/secondary (light mode = #EAC271)
    legalLink: palette.gold,
    footerLink: palette.ink,
  },
  dark: {
    background: '#0D0C0C',
    text: palette.white,
    inputBg: palette.white,
    inputBorder: 'rgba(255,255,255,0.08)',
    inputText: palette.ink,
    placeholder: 'rgba(80,80,80,0.75)',
    primaryBg: palette.brand,
    primaryText: palette.white,
    outline: palette.white,
    checkbox: palette.goldLight,
    link: palette.goldLight,
    legalLink: palette.goldLight,
    footerLink: palette.goldLight,
  },
};

export type AuthColors = (typeof authColors)['light'];

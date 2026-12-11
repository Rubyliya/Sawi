import React, { useRef, useState } from 'react';
import {
  Animated,
  Image,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import LanguageToggle from '../components/LanguageToggle';
import { getDirectionStyle } from '../i18n';
import { authColors, fonts, palette } from '../theme';
import WavesDark from '../assets/onboarding/waves-dark.svg';
import WavesLight1 from '../assets/onboarding/waves-light-1.svg';
import WavesLight2 from '../assets/onboarding/waves-light-2.svg';
import WavesLight3 from '../assets/onboarding/waves-light-3.svg';
const carPhoto = require('../assets/onboarding/car.png');
const diningPhoto = require('../assets/onboarding/dining.png');
const shopperPhoto = require('../assets/onboarding/shopper.png');
const backdropPhoto = require('../assets/onboarding/backdrop.png');
// Figma frame size; every measurement below is in frame points and is scaled
// by (screen width / FRAME_W).
const FRAME_W = 390;
const FRAME_H = 844;
const WAVES_H = 283; // bottom "BG" panel; copy block starts at its top edge
const TEXT_BLOCK_H = 124; // 2-line title (2 x 35) + 8 gap + 2-line body (2 x 23)
const darkFade =
  'linear-gradient(180deg, rgba(0,0,0,0) 34.714%, #000000 72.818%)';
const lightFade =
  'linear-gradient(180deg, rgba(255,255,255,0) 34.714%, #FFFFFF 72.818%)';
const darkTint = height => ({ color: palette.brand, blend: 'overlay', height });
const lightTint = height => ({
  color: palette.goldTint,
  blend: 'soft-light',
  height,
});
const carBox = { left: -0.1197, top: 0, width: 1.2826, height: 0.8045 };
const diningBox = { left: -0.1943, top: 0, width: 1.1943, height: 0.8601 };
const shopperBox = {
  left: -0.1091,
  top: -0.0362,
  width: 1.1552,
  height: 0.7756,
};
const darkText = { titleColor: palette.white, bodyColor: palette.white };
const lightText = { titleColor: palette.ink, bodyColor: palette.ink };
const slides = [
  {
    key: 'find',
    titleKey: 'onboarding.findTitle',
    titleWidth: 292,
    descKey: 'onboarding.findDesc',
    hero: {
      dark: {
        frameColor: palette.brand,
        photo: carPhoto,
        photoBox: carBox,
        fade: darkFade,
        fadeEnd: palette.black,
        tint: darkTint(587),
        Waves: WavesDark,
        ...darkText,
      },
      light: {
        frameColor: palette.brand,
        photo: carPhoto,
        photoBox: carBox,
        fade: lightFade,
        fadeEnd: palette.white,
        tint: lightTint(587),
        Waves: WavesLight1,
        ...lightText,
      },
    },
  },
  {
    key: 'sell',
    titleKey: 'onboarding.sellTitle',
    titleWidth: 316,
    descKey: 'onboarding.sellDesc',
    hero: {
      dark: {
        frameColor: palette.brand,
        frameGradient:
          'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(0,0,0,0.69) 100%)',
        backdropTop: -63,
        photo: diningPhoto,
        photoBox: diningBox,
        fade: darkFade,
        fadeEnd: palette.black,
        tint: darkTint(587),
        Waves: WavesDark,
        ...darkText,
      },
      light: {
        frameColor: palette.brand,
        frameGradient:
          'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.69) 100%)',
        backdropTop: -63,
        photo: diningPhoto,
        photoBox: diningBox,
        fade: lightFade,
        fadeEnd: palette.white,
        tint: lightTint(587),
        Waves: WavesLight2,
        titleColor: palette.black,
        bodyColor: palette.muted,
      },
    },
  },
  {
    key: 'meet',
    titleKey: 'onboarding.meetTitle',
    titleWidth: 305,
    descKey: 'onboarding.meetDesc',
    hero: {
      dark: {
        frameColor: palette.black,
        backdropTop: -31,
        photo: shopperPhoto,
        photoBox: shopperBox,
        fade: 'linear-gradient(179.96deg, rgba(255,255,255,0) 0%, #000000 64.923%)',
        fadeEnd: palette.black,
        tint: darkTint(573),
        Waves: WavesDark,
        ...darkText,
      },
      light: {
        frameColor: palette.white,
        backdropTop: -31,
        photo: shopperPhoto,
        photoBox: shopperBox,
        fade: 'linear-gradient(180deg, rgba(255,255,255,0) 29.976%, #FFFFFF 72.278%)',
        fadeEnd: palette.white,
        tint: lightTint(639),
        Waves: WavesLight3,
        ...lightText,
      },
    },
  },
];
const chrome = {
  dark: {
    statusBar: 'light-content',
    dot: palette.white,
    dotsOpacity: 1,
    buttonBg: palette.brand,
    buttonText: palette.white,
    buttonHeight: 48,
  },
  light: {
    statusBar: 'dark-content',
    dot: palette.black,
    dotsOpacity: 0.78,
    buttonBg: palette.gold,
    buttonText: palette.ink,
    buttonHeight: 44,
  },
};
export default function OnboardingScreen({ onFinish }) {
  const { t, i18n } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const ui = chrome[mode];
  const isRtl = i18n.language === 'ar';
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [activeIndex, setActiveIndex] = useState(0);
  const scale = width / FRAME_W;
  // The frame reserves 34pt for the home indicator; only push content up
  // when the device's bottom inset is larger than that.
  const contentTop = height - WAVES_H * scale - Math.max(0, insets.bottom - 34);
  const sideMargin = (FRAME_W - 336) / 2;
  const isLast = activeIndex === slides.length - 1;
  const onMomentumScrollEnd = e => {
    setActiveIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };
  const onPrimaryPress = () => {
    if (isLast) {
      onFinish?.();
      return;
    }
    const next = activeIndex + 1;
    listRef.current?.scrollToIndex({ index: next, animated: true });
    setActiveIndex(next);
  };
  return (
    <View
      style={[
        styles.container,
        getDirectionStyle(isRtl),
        { backgroundColor: slides[0].hero[mode].fadeEnd },
      ]}
    >
      <StatusBar barStyle={ui.statusBar} />

      <View style={[styles.langBar, { top: insets.top + 12 }]}>
        <LanguageToggle mode={mode} colors={authColors[mode]} />
      </View>

      <Animated.FlatList
        ref={listRef}
        data={slides}
        keyExtractor={item => item.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false },
        )}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => {
          const hero = item.hero[mode];
          return (
            <View style={{ width, height }}>
              <Hero hero={hero} width={width} height={height} scale={scale} />

              <View
                style={[
                  styles.textBlock,
                  { top: contentTop, left: sideMargin * scale },
                ]}
              >
                <Text
                  style={[
                    styles.title,
                    { color: hero.titleColor, maxWidth: item.titleWidth },
                  ]}
                  numberOfLines={2}
                >
                  {t(item.titleKey)}
                </Text>
                <Text
                  style={[styles.description, { color: hero.bodyColor }]}
                  numberOfLines={2}
                >
                  {t(item.descKey)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <View
        pointerEvents="box-none"
        style={[
          styles.controls,
          {
            top: contentTop + TEXT_BLOCK_H + 29,
            left: sideMargin * scale,
            right: sideMargin * scale,
          },
        ]}
      >
        <View
          style={[styles.pagination, { opacity: ui.dotsOpacity }]}
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 1,
            max: slides.length,
            now: activeIndex + 1,
          }}
        >
          {slides.map((slide, i) => {
            const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
            return (
              <Animated.View
                key={slide.key}
                style={[
                  styles.dot,
                  {
                    backgroundColor: ui.dot,
                    width: scrollX.interpolate({
                      inputRange,
                      outputRange: [20, 82, 20],
                      extrapolate: 'clamp',
                    }),
                    opacity: scrollX.interpolate({
                      inputRange,
                      outputRange: [0.58, 1, 0.58],
                      extrapolate: 'clamp',
                    }),
                  },
                ]}
              />
            );
          })}
        </View>

        <Pressable
          onPress={onPrimaryPress}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.button,
            {
              height: ui.buttonHeight,
              backgroundColor: ui.buttonBg,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[styles.buttonText, { color: ui.buttonText }]}>
            {isLast ? t('onboarding.getStarted') : t('onboarding.next')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
function Hero({ hero, width, height, scale }) {
  const layerH = FRAME_H * scale;
  const { photoBox: box, Waves } = hero;
  const isDarkWaves = Waves === WavesDark;
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.hero,
        {
          backgroundColor: hero.frameColor,
          backgroundImage: hero.frameGradient,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {hero.backdropTop != null && (
        <Image
          source={backdropPhoto}
          resizeMode="cover"
          style={[
            styles.absolute,
            {
              left: -15 * scale,
              top: hero.backdropTop * scale,
              width: 419 * scale,
              height: 907 * scale,
            },
          ]}
        />
      )}

      <View style={[styles.photoLayer, { height: layerH }]}>
        <Image
          source={hero.photo}
          resizeMode="cover"
          style={[
            styles.absolute,
            {
              left: box.left * width,
              top: box.top * layerH,
              width: box.width * width,
              height: box.height * layerH,
            },
          ]}
        />
        <View
          style={[StyleSheet.absoluteFill, { backgroundImage: hero.fade }]}
        />
      </View>
      {height > layerH && (
        <View
          style={[
            styles.filler,
            { top: layerH, backgroundColor: hero.fadeEnd },
          ]}
        />
      )}

      <View
        style={[
          styles.tint,
          {
            height: hero.tint.height * scale,
            backgroundColor: hero.tint.color,
            mixBlendMode: hero.tint.blend,
          },
        ]}
      />

      {isDarkWaves ? (
        <Waves width={width} height={WAVES_H * scale} style={styles.waves} />
      ) : (
        <View
          style={[
            styles.waves,
            styles.wavesLight,
            { width, height: WAVES_H * scale },
          ]}
        >
          <Waves
            width={1174.593 * scale}
            height={409.414 * scale}
            style={[styles.absolute, { left: -259 * scale, top: 26 * scale }]}
          />
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  langBar: {
    position: 'absolute',
    right: 16,
    zIndex: 20,
  },
  absolute: {
    position: 'absolute',
  },
  hero: {
    overflow: 'hidden',
  },
  photoLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  filler: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  tint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  waves: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  wavesLight: {
    opacity: 0.21,
    overflow: 'hidden',
  },
  textBlock: {
    position: 'absolute',
    width: 316,
    height: TEXT_BLOCK_H,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 35,
  },
  description: {
    marginTop: 8,
    maxWidth: 284,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
  },
  controls: {
    position: 'absolute',
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
    height: 4,
  },
  dot: {
    height: 4,
    borderRadius: 13,
  },
  button: {
    marginTop: 38,
    borderRadius: 8,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontFamily: fonts.heading,
    fontSize: 16,
  },
});

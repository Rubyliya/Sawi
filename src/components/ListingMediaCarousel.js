import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import Video, { ViewType } from 'react-native-video';
import {
  getListingDetails,
  mapApiListing,
} from '../services/api/ListingApi';
import { palette } from '../theme';
import { VideoCameraIcon } from './PostIcons';

function MediaImage({ source, fallbackSource, ...rest }) {
  const [useFallback, setUseFallback] = useState(false);
  useEffect(() => {
    setUseFallback(false);
  }, [source]);
  return (
    <Image
      {...rest}
      source={useFallback || !source ? fallbackSource : source}
      onError={() => {
        if (!useFallback) {
          setUseFallback(true);
        }
      }}
    />
  );
}

function hasNativeVideoView() {
  try {
    return typeof UIManager?.hasViewManagerConfig === 'function'
      ? Boolean(UIManager.hasViewManagerConfig('RCTVideo'))
      : false;
  } catch {
    return false;
  }
}

function MediaVideo({
  source,
  width,
  height,
  resizeMode = 'contain',
  isActive = true,
  accessibilityLabel,
}) {
  const [hasError, setHasError] = useState(false);
  const nativeVideoReady = hasNativeVideoView();

  useEffect(() => {
    setHasError(false);
  }, [source?.uri]);

  if (hasError || !source?.uri || !nativeVideoReady) {
    return (
      <View
        style={[styles.videoSlide, { width, height }]}
        accessibilityLabel={accessibilityLabel}
      >
        <VideoCameraIcon color={palette.goldLight} size={46} />
        <Text style={styles.videoLabel}>
          {!nativeVideoReady ? 'Rebuild app to play video' : 'Video'}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.videoSlide, { width, height }]}>
      <Video
        testID="listing-media-video"
        source={source}
        resizeMode={resizeMode}
        paused={!isActive}
        repeat
        controls={false}
        viewType={ViewType?.TEXTURE ?? 0}
        style={[styles.videoPlayer, { width, height }]}
        accessibilityLabel={accessibilityLabel}
        onError={() => setHasError(true)}
      />
    </View>
  );
}

const mediaDetailsCache = new Map();

export function clearListingMediaCache() {
  mediaDetailsCache.clear();
}

export default function ListingMediaCarousel({
  item,
  width,
  height,
  accessToken,
  title,
  onMediaStateChange,
  showDots = true,
  dotsBottom = 14,
  imageResizeMode = 'contain',
  videoResizeMode = 'contain',
  isVisible = true,
}) {
  const [fetchedMedia, setFetchedMedia] = useState(() =>
    item?.rawId != null ? mediaDetailsCache.get(String(item.rawId)) || null : null,
  );
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
    if (!item?.rawId || item.hasFullMedia) {
      setFetchedMedia(null);
      return;
    }
    const cacheKey = String(item.rawId);
    if (mediaDetailsCache.has(cacheKey)) {
      setFetchedMedia(mediaDetailsCache.get(cacheKey));
      return;
    }
    let active = true;
    getListingDetails(item.rawId, accessToken ?? null, { showLoader: false })
      .then(res => {
        if (!active) {
          return;
        }
        const raw = res?.data?.listing ?? res?.data ?? res ?? null;
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          const mapped = mapApiListing(raw);
          if (mapped?.mediaItems?.length > 0) {
            mediaDetailsCache.set(cacheKey, mapped.mediaItems);
            setFetchedMedia(mapped.mediaItems);
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [accessToken, item?.hasFullMedia, item?.id, item?.rawId]);

  const mediaList = useMemo(() => {
    if (Array.isArray(fetchedMedia) && fetchedMedia.length > 0) {
      return fetchedMedia;
    }
    if (Array.isArray(item?.mediaItems) && item.mediaItems.length > 0) {
      return item.mediaItems;
    }
    if (item?.image) {
      return [
        {
          id: `fallback-${item.id || '0'}`,
          type: 'image',
          source: item.image,
          fallback: item.fallbackImage || item.image,
        },
      ];
    }
    return [];
  }, [fetchedMedia, item]);

  useEffect(() => {
    onMediaStateChange?.({
      index: activeIndex,
      total: mediaList.length || 1,
    });
  }, [activeIndex, mediaList.length, onMediaStateChange]);

  const handleScrollEnd = e => {
    const offsetX = e?.nativeEvent?.contentOffset?.x ?? 0;
    if (width > 0) {
      const nextIdx = Math.max(
        0,
        Math.min(mediaList.length - 1, Math.round(offsetX / width)),
      );
      setActiveIndex(nextIdx);
    }
  };

  if (mediaList.length <= 1) {
    const single = mediaList[0];
    if (!single) {
      return null;
    }
    if (single.type === 'video') {
      return (
        <MediaVideo
          source={single.source}
          width={width}
          height={height}
          resizeMode={videoResizeMode}
          isActive={isVisible}
          accessibilityLabel={`${title} video`}
        />
      );
    }
    return (
      <View style={[styles.imageSlide, { width, height }]}>
        <MediaImage
          source={single.source}
          fallbackSource={single.fallback}
          resizeMode={imageResizeMode}
          style={{ width, height }}
          accessibilityLabel={title}
        />
      </View>
    );
  }

  return (
    <View style={[styles.carouselWrap, { width, height }]}>
      <FlatList
        data={mediaList}
        keyExtractor={m => m.id}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        accessibilityLabel={`${title} media gallery`}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item: media, index }) =>
          media.type === 'video' ? (
            <MediaVideo
              source={media.source}
              width={width}
              height={height}
              resizeMode={videoResizeMode}
              isActive={index === activeIndex && isVisible}
              accessibilityLabel={`${title} video (${index + 1}/${mediaList.length})`}
            />
          ) : (
            <View style={[styles.imageSlide, { width, height }]}>
              <MediaImage
                source={media.source}
                fallbackSource={media.fallback}
                resizeMode={imageResizeMode}
                style={{ width, height }}
                accessibilityLabel={`${title} (${index + 1}/${mediaList.length})`}
              />
            </View>
          )
        }
      />

      {showDots && (
        <View
          pointerEvents="none"
          style={[styles.dotsRow, { bottom: dotsBottom }]}
        >
          {mediaList.map((m, idx) => (
            <View
              key={m.id}
              style={[
                styles.dot,
                idx === activeIndex ? styles.dotActive : styles.dotIdle,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  carouselWrap: {
    position: 'relative',
    backgroundColor: '#141212',
  },
  imageSlide: {
    backgroundColor: '#141212',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoSlide: {
    backgroundColor: '#141212',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  videoPlayer: {
    backgroundColor: '#141212',
  },
  videoLabel: {
    color: palette.goldLight,
    fontSize: 14,
    fontWeight: '600',
  },
  dotsRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    zIndex: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    backgroundColor: palette.goldLight,
    width: 16,
  },
  dotIdle: {
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
});

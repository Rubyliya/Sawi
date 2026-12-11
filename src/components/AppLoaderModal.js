import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { setLoaderCallbacks } from '../services/api/Client';
import { useAppDispatch, useAppSelector } from '../store';
import { startLoading, stopLoading } from '../store/loaderSlice';
import { authColors, palette } from '../theme';

export default function AppLoaderModal() {
  const { t } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const dispatch = useAppDispatch();
  const activeCount = useAppSelector(state => state.loader?.activeCount ?? 0);
  const alertVisible = useAppSelector(state => state.alert?.visible ?? false);

  useEffect(() => {
    setLoaderCallbacks?.({
      start: () => dispatch(startLoading()),
      stop: () => dispatch(stopLoading()),
    });
  }, [dispatch]);

  const visible = activeCount > 0 && !alertVisible;
  const cardBg = mode === 'dark' ? '#171515' : colors.background;
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.1)';
  const spinnerColor = mode === 'dark' ? palette.goldLight : palette.brand;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
    >
      <View
        style={styles.backdrop}
        accessibilityViewIsModal
        accessibilityLabel={t('common.loading')}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          <ActivityIndicator size="small" color={spinnerColor} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

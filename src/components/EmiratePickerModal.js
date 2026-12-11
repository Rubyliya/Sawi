import React from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { UAE_EMIRATES } from '../constants/emirates';
import { getDirectionStyle, pickLocalizedText } from '../i18n';
import { fonts } from '../theme';
export default function EmiratePickerModal({
  visible,
  selectedEmirate,
  colors,
  onSelect,
  onClose,
}) {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, getDirectionStyle(isRtl)]}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              paddingBottom: Math.max(20, insets.bottom + 12),
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('profile.selectEmirate')}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('profile.closeEmiratePicker')}
            >
              <Text style={[styles.closeText, { color: colors.link }]}>
                {t('common.close')}
              </Text>
            </Pressable>
          </View>

          <FlatList
            data={UAE_EMIRATES}
            keyExtractor={item => item.name}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const selected =
                item.name.toLowerCase() ===
                selectedEmirate.trim().toLowerCase();
              const label = pickLocalizedText(
                item.name,
                item.nameAr,
                i18n.language,
              );
              return (
                <Pressable
                  onPress={() => {
                    onSelect(item);
                    onClose();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('profile.emirate')} ${item.name}`}
                  style={({ pressed }) => [
                    styles.row,
                    selected && { backgroundColor: colors.primaryBg },
                    pressed && !selected && styles.rowPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.rowText,
                      { color: selected ? colors.primaryText : colors.text },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    maxHeight: '60%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  closeText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  row: {
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  rowPressed: {
    opacity: 0.7,
  },
  rowText: {
    fontFamily: fonts.regular,
    fontSize: 15,
  },
});

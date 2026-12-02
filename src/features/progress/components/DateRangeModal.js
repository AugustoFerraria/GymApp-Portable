import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Modal, Portal } from "react-native-paper";
import DatePicker from "./DatePicker";
import { typography } from "../../../shared/theme/design";
import { useAppTheme } from "../../../shared/theme/ThemeContext";

export default function DateRangeModal({
  visible,
  onDismiss,
  isDark,
  labelColor,
  borderColor,
  inputBg,
  tempStart,
  tempEnd,
  showStartPicker,
  showEndPicker,
  formatDate,
  onOpenStartPicker,
  onOpenEndPicker,
  onStartPickerChange,
  onEndPickerChange,
  onCancel,
  onApply,
  helpText,
  errorMessage,
}) {
  const { colors } = useAppTheme();
  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        dismissable={false}
        dismissableBackButton={false}
        theme={{ colors: { backdrop: "transparent" } }}
        contentContainerStyle={[
          styles.modalContainer,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.modalTitle, { color: labelColor }]}>
          Filtrar por rango de fechas
        </Text>

        <Text style={[styles.modalHelp, { color: colors.muted }]}>
          {helpText ?? 'Elegí un “desde” y “hasta”. El gráfico y la lista mostrarán los registros de ese período, incluyendo ambos días.'}
        </Text>

        <View style={styles.dateRow}>
          <TouchableOpacity
            style={[styles.dateBtn, { borderColor, backgroundColor: inputBg }]}
            onPress={onOpenStartPicker}
          >
            <Text style={[typography.meta, { color: labelColor }]}>Desde:</Text>
            <Text style={[typography.medium, { color: labelColor }]}>
              {formatDate(tempStart)}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.dateBtn, { borderColor, backgroundColor: inputBg }]}
            onPress={onOpenEndPicker}
          >
            <Text style={[typography.meta, { color: labelColor }]}>Hasta:</Text>
            <Text style={[typography.medium, { color: labelColor }]}>
              {formatDate(tempEnd)}
            </Text>
          </TouchableOpacity>
        </View>

        {showStartPicker && (
          <DatePicker
            value={tempStart ?? new Date()}
            onChange={onStartPickerChange}
            label="Fecha desde"
            isDark={isDark}
            borderColor={borderColor}
            textColor={labelColor}
          />
        )}

        {showEndPicker && (
          <DatePicker
            value={tempEnd ?? new Date()}
            onChange={onEndPickerChange}
            label="Fecha hasta"
            isDark={isDark}
            borderColor={borderColor}
            textColor={labelColor}
          />
        )}

        {errorMessage ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.modalError, { color: colors.danger }]}
          >
            {errorMessage}
          </Text>
        ) : null}

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={[styles.modalBtn, { backgroundColor: "transparent", borderColor }]}
            onPress={onCancel}
          >
            <Text style={[typography.button, { color: labelColor }]}>Cancelar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modalBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
            onPress={onApply}
          >
            <Text style={[typography.button, { color: colors.onPrimary }]}>Aplicar</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    marginHorizontal: 18,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  modalTitle: {
    ...typography.section,
    marginBottom: 6,
  },
  modalHelp: {
    ...typography.meta,
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  dateBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 14,
  },
  modalError: {
    ...typography.meta,
    marginTop: 8,
  },
  modalBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
});

import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import {
  FlatList,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  Modal,
} from 'react-native';
import { ROUTINE_ROUTES } from '../../../shared/navigation/routeNames';
import { useAppTheme } from '../../../shared/theme/ThemeContext';
import { typography } from '../../../shared/theme/design';
import { AppButton } from '../../../shared/components/AppButtons';
import useRoutineList from '../hooks/useRoutineList';

export default function ViewRoutineScreen({ navigation }) {
  const { colors } = useAppTheme();
  const { routines, loadError, confirmDeleteRoutine } = useRoutineList();
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState(null);

  const openMenu = routine => {
    setSelectedRoutine(routine);
    setModalVisible(true);
  };
  const bgScreen = colors.background;
  const cardBg = colors.surface;
  const labelColor = colors.text;
  const descColor = colors.muted;
  const modalBg = colors.surfaceRaised;
  const modalText = colors.text;

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.safe, { backgroundColor: bgScreen }]}>
      <FlatList
        data={routines}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, { backgroundColor: cardBg, borderColor: colors.border }]}
            onPress={() => openMenu(item)}
          >
            <Text style={[typography.section, styles.name, { color: labelColor }]}>
              {item.name}
            </Text>
            {item.description && (
              <Text style={[typography.body, styles.desc, { color: descColor }]}>
                {item.description}
              </Text>
            )}
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={[typography.body, styles.emptyText, { color: descColor }]}>
            {loadError ? 'No se pudieron cargar las rutinas.' : 'No tienes rutinas aún'}
          </Text>
        }
      />

      {selectedRoutine && (
        <Modal
          transparent
          animationType="fade"
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContainer, { backgroundColor: modalBg }]}>
              <Text style={[typography.section, styles.modalTitle, { color: modalText }]}>
                {selectedRoutine.name}
              </Text>
              <View style={styles.modalButtons}>
                <AppButton
                  label="Ver"
                  onPress={() => {
                    setModalVisible(false);
                    navigation.navigate(ROUTINE_ROUTES.EXERCISES, {
                      routine: selectedRoutine,
                    });
                  }}
                />
                <AppButton
                  label="Editar"
                  variant="secondary"
                  onPress={() => {
                    setModalVisible(false);
                    navigation.navigate(ROUTINE_ROUTES.EDIT, {
                      routineId: selectedRoutine.id,
                    });
                  }}
                />
                <AppButton
                  label="Eliminar"
                  variant="secondary"
                  style={{ backgroundColor: colors.dangerSurface, borderColor: colors.danger }}
                  onPress={() => confirmDeleteRoutine(selectedRoutine, () => setModalVisible(false))}
                />
                <AppButton
                  label="Cancelar"
                  variant="secondary"
                  onPress={() => setModalVisible(false)}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  list: { padding: 16 },
  card: {
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    elevation: 2,
  },
  name: { fontSize: 18, fontWeight: '600' },
  desc: { marginTop: 4 },
  emptyText: { textAlign: 'center', marginTop: 32 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '80%',
    borderRadius: 8,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalButtons: { marginTop: 10 },
});
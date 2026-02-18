import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMeasurementStore, MeasurementType } from '../../src/store/measurementStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState, Chip } from '../../src/components/UI';
import { colors, spacing, typography, borderRadius } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { VictoryChart, VictoryLine, VictoryTheme, VictoryAxis, VictoryScatter } from 'victory-native';
import { format, subDays } from 'date-fns';
import { tr } from 'date-fns/locale';

const screenWidth = Dimensions.get('window').width;

export default function MeasurementsScreen() {
  const router = useRouter();
  const { types, measurements, fetchTypes, addType, deleteType, fetchMeasurements, addMeasurement, deleteMeasurement, isLoading } = useMeasurementStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);
  const [addTypeModal, setAddTypeModal] = useState(false);
  const [addMeasurementModal, setAddMeasurementModal] = useState(false);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [typeForm, setTypeForm] = useState({
    name: '',
    unit: '',
    target_min: '',
    target_max: '',
  });
  const [measurementForm, setMeasurementForm] = useState({
    value: '',
    note: '',
  });

  useEffect(() => {
    loadData();
  }, [activeMemberId]);

  const loadData = async () => {
    try {
      await fetchTypes();
      await fetchMeasurements({ member_id: activeMemberId || undefined });
    } catch (error) {
      console.error('Error loading measurements:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleAddType = async () => {
    if (!typeForm.name.trim() || !typeForm.unit.trim()) {
      Alert.alert('Hata', 'Ölçüm adı ve birim zorunludur');
      return;
    }

    try {
      await addType({
        name: typeForm.name,
        unit: typeForm.unit,
        type: 'custom',
        target_min: typeForm.target_min ? parseFloat(typeForm.target_min) : undefined,
        target_max: typeForm.target_max ? parseFloat(typeForm.target_max) : undefined,
        icon: 'fitness',
      });
      setAddTypeModal(false);
      setTypeForm({ name: '', unit: '', target_min: '', target_max: '' });
      Alert.alert('Başarılı', 'Ölçüm tipi eklendi');
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
  };

  const handleAddMeasurement = async () => {
    if (!selectedTypeId || !measurementForm.value.trim()) {
      Alert.alert('Hata', 'Ölçüm tipi ve değer zorunludur');
      return;
    }

    try {
      await addMeasurement({
        measurement_type_id: selectedTypeId,
        member_id: activeMemberId || undefined,
        value: parseFloat(measurementForm.value),
        note: measurementForm.note || undefined,
      });
      setAddMeasurementModal(false);
      setSelectedTypeId(null);
      setMeasurementForm({ value: '', note: '' });
      await fetchMeasurements({ member_id: activeMemberId || undefined });
      Alert.alert('Başarılı', 'Ölçüm kaydedildi');
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
  };

  const getChartData = (typeId: string) => {
    const filtered = measurements
      .filter((m) => m.measurement_type_id === typeId)
      .sort((a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime())
      .slice(-10);

    return filtered.map((m) => ({
      x: format(new Date(m.measured_at), 'dd/MM'),
      y: m.value,
    }));
  };

  const quickTypes = [
    { name: 'Kan Şekeri', unit: 'mg/dL', icon: 'water' },
    { name: 'Tansiyon', unit: 'mmHg', icon: 'heart' },
    { name: 'Nabız', unit: 'bpm', icon: 'pulse' },
    { name: 'Ateş', unit: '°C', icon: 'thermometer' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Ölçümlerim</Text>
          <Text style={styles.subtitle}>Profil: {activeMemberName}</Text>
        </View>
        <Button title="Yeni Tip" onPress={() => setAddTypeModal(true)} icon="add" size="sm" />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {types.length === 0 ? (
          <EmptyState
            icon="fitness"
            title="Ölçüm tipi eklenmedi"
            description="Takip etmek istediğiniz ölçümleri ekleyin"
            actionLabel="Yeni Ölçüm Tipi"
            onAction={() => setAddTypeModal(true)}
          />
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Hızlı Ölçüm Ekle</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.quickTypes}>
                  {types.map((type) => (
                    <TouchableOpacity
                      key={type.id}
                      style={styles.quickType}
                      onPress={() => {
                        setSelectedTypeId(type.id);
                        setAddMeasurementModal(true);
                      }}
                    >
                      <View style={styles.quickTypeIcon}>
                        <Ionicons name="add-circle" size={24} color={colors.primary} />
                      </View>
                      <Text style={styles.quickTypeName}>{type.name}</Text>
                      <Text style={styles.quickTypeUnit}>{type.unit}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {types.map((type) => {
              const typeMeasurements = measurements.filter((m) => m.measurement_type_id === type.id);
              const latest = typeMeasurements[0];
              const chartData = getChartData(type.id);

              return (
                <AppCard key={type.id} style={styles.typeCard}>
                  <View style={styles.typeHeader}>
                    <View style={styles.typeInfo}>
                      <View style={styles.typeIconContainer}>
                        <Ionicons name="fitness" size={24} color={colors.primary} />
                      </View>
                      <View>
                        <Text style={styles.typeName}>{type.name}</Text>
                        {latest && (
                          <Text style={styles.latestValue}>
                            Son: {latest.value} {type.unit}
                          </Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.typeActions}>
                      <IconButton
                        icon="add-circle"
                        onPress={() => {
                          setSelectedTypeId(type.id);
                          setAddMeasurementModal(true);
                        }}
                        color={colors.primary}
                        size="sm"
                      />
                      <IconButton
                        icon="trash"
                        onPress={() => {
                          Alert.alert(
                            'Sil',
                            `${type.name} ölçüm tipini silmek istediğinizden emin misiniz?`,
                            [
                              { text: 'İptal', style: 'cancel' },
                              {
                                text: 'Sil',
                                style: 'destructive',
                                onPress: async () => {
                                  try {
                                    await deleteType(type.id);
                                    Alert.alert('Başarılı', 'Ölçüm tipi silindi');
                                  } catch (error: any) {
                                    Alert.alert('Hata', error.message);
                                  }
                                },
                              },
                            ]
                          );
                        }}
                        color={colors.error}
                        size="sm"
                      />
                    </View>
                  </View>

                  {chartData.length > 1 && (
                    <View style={styles.chartContainer}>
                      <VictoryChart
                        theme={VictoryTheme.material}
                        width={screenWidth - 64}
                        height={200}
                        padding={{ top: 20, bottom: 40, left: 50, right: 20 }}
                      >
                        <VictoryAxis
                          style={{
                            tickLabels: { fontSize: 10, fill: colors.textSecondary },
                          }}
                        />
                        <VictoryAxis
                          dependentAxis
                          style={{
                            tickLabels: { fontSize: 10, fill: colors.textSecondary },
                          }}
                        />
                        <VictoryLine
                          data={chartData}
                          style={{
                            data: { stroke: colors.primary, strokeWidth: 2 },
                          }}
                        />
                        <VictoryScatter
                          data={chartData}
                          size={4}
                          style={{
                            data: { fill: colors.primary },
                          }}
                        />
                      </VictoryChart>
                    </View>
                  )}

                  {typeMeasurements.length > 0 && (
                    <View style={styles.measurements}>
                      <Text style={styles.measurementsTitle}>Son Kayıtlar</Text>
                      {typeMeasurements.slice(0, 3).map((m) => (
                        <View key={m.id} style={styles.measurementRow}>
                          <View style={styles.measurementInfo}>
                            <Text style={styles.measurementValue}>
                              {m.value} {type.unit}
                            </Text>
                            <Text style={styles.measurementDate}>
                              {format(new Date(m.measured_at), 'dd MMM yyyy HH:mm', { locale: tr })}
                            </Text>
                            {m.note && <Text style={styles.measurementNote}>{m.note}</Text>}
                          </View>
                          <View
                            style={[
                              styles.measurementStatus,
                              { backgroundColor: m.is_normal ? colors.success : colors.warning },
                            ]}
                          />
                        </View>
                      ))}
                    </View>
                  )}
                </AppCard>
              );
            })}
          </>
        )}

        {/* Quick Add Preset Types */}
        {types.length === 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hızlı Başlangıç</Text>
            <View style={styles.presetTypes}>
              {quickTypes.map((preset, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.presetType}
                  onPress={async () => {
                    try {
                      await addType({
                        name: preset.name,
                        unit: preset.unit,
                        type: 'custom',
                        icon: preset.icon,
                      });
                      Alert.alert('Başarılı', `${preset.name} eklendi`);
                    } catch (error: any) {
                      Alert.alert('Hata', error.message);
                    }
                  }}
                >
                  <Ionicons name={preset.icon as any} size={32} color={colors.primary} />
                  <Text style={styles.presetTypeName}>{preset.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Add Type Modal */}
      <Modal visible={addTypeModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Ölçüm Tipi</Text>
              <IconButton icon="close" onPress={() => setAddTypeModal(false)} />
            </View>

            <ScrollView>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Ölçüm Adı *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: Kan Şekeri"
                  value={typeForm.name}
                  onChangeText={(text) => setTypeForm({ ...typeForm, name: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Birim *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: mg/dL"
                  value={typeForm.unit}
                  onChangeText={(text) => setTypeForm({ ...typeForm, unit: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Hedef Minimum (Opsiyonel)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="70"
                  value={typeForm.target_min}
                  onChangeText={(text) => setTypeForm({ ...typeForm, target_min: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Hedef Maksimum (Opsiyonel)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="120"
                  value={typeForm.target_max}
                  onChangeText={(text) => setTypeForm({ ...typeForm, target_max: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <Button title="Kaydet" onPress={handleAddType} fullWidth />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Measurement Modal */}
      <Modal visible={addMeasurementModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Ölçüm Ekle</Text>
              <IconButton icon="close" onPress={() => setAddMeasurementModal(false)} />
            </View>

            <ScrollView>
              {selectedTypeId && (
                <>
                  <View style={styles.selectedType}>
                    <Text style={styles.selectedTypeLabel}>Seçili:</Text>
                    <Chip
                      label={`${types.find((t) => t.id === selectedTypeId)?.name} (${
                        types.find((t) => t.id === selectedTypeId)?.unit
                      })`}
                      color={colors.primary}
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Değer *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="120"
                      value={measurementForm.value}
                      onChangeText={(text) => setMeasurementForm({ ...measurementForm, value: text })}
                      keyboardType="decimal-pad"
                    />
                  </View>

                  <View style={styles.inputContainer}>
                    <Text style={styles.label}>Not (Opsiyonel)</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      placeholder="Açlık, tokluk vb."
                      value={measurementForm.note}
                      onChangeText={(text) => setMeasurementForm({ ...measurementForm, note: text })}
                      multiline
                      numberOfLines={3}
                    />
                  </View>

                  <Button title="Kaydet" onPress={handleAddMeasurement} fullWidth />
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray300,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
  },
  section: {
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  quickTypes: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  quickType: {
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    minWidth: 100,
    gap: spacing.xs,
  },
  quickTypeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTypeName: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  quickTypeUnit: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  typeCard: {
    gap: spacing.md,
  },
  typeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  typeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  typeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeName: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  latestValue: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  typeActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chartContainer: {
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
  },
  measurements: {
    gap: spacing.sm,
  },
  measurementsTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  measurementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.sm,
    gap: spacing.md,
  },
  measurementInfo: {
    flex: 1,
  },
  measurementValue: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  measurementDate: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  measurementNote: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  measurementStatus: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  presetTypes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  presetType: {
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    width: (screenWidth - spacing.md * 3) / 2,
    gap: spacing.sm,
  },
  presetTypeName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: spacing.lg,
    borderTopRightRadius: spacing.lg,
    padding: spacing.lg,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  inputContainer: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    ...typography.body1,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  selectedType: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  selectedTypeLabel: {
    ...typography.body2,
    color: colors.textSecondary,
  },
});

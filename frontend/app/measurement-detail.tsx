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
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMeasurementStore } from '../src/store/measurementStore';
import { useActiveMemberStore } from '../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState } from '../src/components/UI';
import { colors, spacing, typography, borderRadius } from '../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { VictoryChart, VictoryLine, VictoryTheme, VictoryAxis, VictoryScatter, VictoryArea } from 'victory-native';
import { format, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';

const screenWidth = Dimensions.get('window').width;

export default function MeasurementDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const typeId = params.typeId as string;
  const initialAction = params.action as string;

  const { types, measurements, fetchTypes, fetchMeasurements, addMeasurement, deleteMeasurement } = useMeasurementStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);
  const [addModal, setAddModal] = useState(initialAction === 'add');
  const [measurementForm, setMeasurementForm] = useState({
    value: '',
    note: '',
  });

  const measurementType = types.find((t) => t.id === typeId);
  const typeMeasurements = measurements.filter((m) => m.measurement_type_id === typeId);

  useEffect(() => {
    loadData();
  }, [typeId, activeMemberId]);

  const loadData = async () => {
    try {
      await fetchTypes();
      await fetchMeasurements({ member_id: activeMemberId || undefined, type_id: typeId });
    } catch (error) {
      console.error('Error loading measurements:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleAddMeasurement = async () => {
    if (!measurementForm.value.trim()) {
      Alert.alert('Hata', 'Değer zorunludur');
      return;
    }

    try {
      await addMeasurement({
        measurement_type_id: typeId,
        member_id: activeMemberId || undefined,
        value: parseFloat(measurementForm.value),
        note: measurementForm.note || undefined,
      });
      setAddModal(false);
      setMeasurementForm({ value: '', note: '' });
      await loadData();
      Alert.alert('Başarılı', 'Ölçüm kaydedildi');
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Sil',
      'Bu ölçümü silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMeasurement(id);
              await loadData();
            } catch (error: any) {
              Alert.alert('Hata', error.message);
            }
          },
        },
      ]
    );
  };

  const getChartData = () => {
    const sorted = [...typeMeasurements]
      .sort((a, b) => new Date(a.measured_at).getTime() - new Date(b.measured_at).getTime())
      .slice(-15);

    return sorted.map((m) => ({
      x: format(parseISO(m.measured_at), 'dd/MM'),
      y: m.value,
    }));
  };

  const chartData = getChartData();
  const hasData = typeMeasurements.length > 0;

  if (!measurementType) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <IconButton icon="arrow-back" onPress={() => router.back()} />
          <Text style={styles.title}>Ölçüm bulunamadı</Text>
        </View>
      </SafeAreaView>
    );
  }

  const getStatusColor = (value: number) => {
    if (!measurementType.target_min && !measurementType.target_max) return colors.gray500;
    if (measurementType.target_min && value < measurementType.target_min) return colors.error;
    if (measurementType.target_max && value > measurementType.target_max) return colors.warning;
    return colors.success;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <IconButton icon="arrow-back" onPress={() => router.back()} />
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{measurementType.name}</Text>
          <Text style={styles.subtitle}>{activeMemberName}</Text>
        </View>
        <IconButton
          icon="add-circle"
          onPress={() => setAddModal(true)}
          color={colors.primary}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {!hasData ? (
          <EmptyState
            icon="bar-chart"
            title="Henüz ölçüm yok"
            description={`${measurementType.name} için ölçüm ekleyin ve grafiğinizi takip edin`}
            actionLabel="İlk Ölçümü Ekle"
            onAction={() => setAddModal(true)}
          />
        ) : (
          <>
            {/* Latest Value Card */}
            <AppCard style={styles.latestCard}>
              <View style={styles.latestHeader}>
                <Ionicons name="stats-chart" size={32} color={colors.primary} />
                <Text style={styles.latestLabel}>Son Değer</Text>
              </View>
              <View style={styles.latestValueContainer}>
                <Text style={styles.latestValue}>
                  {typeMeasurements[0].value}
                </Text>
                <Text style={styles.latestUnit}>{measurementType.unit}</Text>
              </View>
              <Text style={styles.latestDate}>
                {format(parseISO(typeMeasurements[0].measured_at), 'dd MMMM yyyy, HH:mm', { locale: tr })}
              </Text>
              {(measurementType.target_min || measurementType.target_max) && (
                <View style={styles.targetRange}>
                  <Text style={styles.targetRangeText}>
                    Hedef: {measurementType.target_min || '-'} - {measurementType.target_max || '-'} {measurementType.unit}
                  </Text>
                  <View
                    style={[
                      styles.statusIndicator,
                      { backgroundColor: getStatusColor(typeMeasurements[0].value) },
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {typeMeasurements[0].is_normal ? 'Normal' : 'Dikkat'}
                    </Text>
                  </View>
                </View>
              )}
            </AppCard>

            {/* Chart Card */}
            {chartData.length > 1 && (
              <AppCard style={styles.chartCard}>
                <Text style={styles.cardTitle}>Grafik</Text>
                <View style={styles.chartContainer}>
                  <VictoryChart
                    theme={VictoryTheme.material}
                    width={screenWidth - 64}
                    height={220}
                    padding={{ top: 30, bottom: 50, left: 60, right: 20 }}
                  >
                    <VictoryAxis
                      style={{
                        axis: { stroke: colors.gray300 },
                        tickLabels: { fontSize: 11, fill: colors.textSecondary },
                      }}
                    />
                    <VictoryAxis
                      dependentAxis
                      style={{
                        axis: { stroke: colors.gray300 },
                        tickLabels: { fontSize: 11, fill: colors.textSecondary },
                        grid: { stroke: colors.gray200, strokeDasharray: '4,4' },
                      }}
                    />
                    <VictoryArea
                      data={chartData}
                      style={{
                        data: {
                          fill: colors.primary + '30',
                          stroke: colors.primary,
                          strokeWidth: 2,
                        },
                      }}
                    />
                    <VictoryScatter
                      data={chartData}
                      size={5}
                      style={{
                        data: { fill: colors.primary },
                      }}
                    />
                  </VictoryChart>
                </View>
              </AppCard>
            )}

            {/* Statistics Card */}
            <AppCard style={styles.statsCard}>
              <Text style={styles.cardTitle}>İstatistikler</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Ionicons name="bar-chart" size={24} color={colors.primary} />
                  <Text style={styles.statValue}>{typeMeasurements.length}</Text>
                  <Text style={styles.statLabel}>Toplam Kayıt</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="arrow-up-circle" size={24} color={colors.success} />
                  <Text style={styles.statValue}>
                    {Math.max(...typeMeasurements.map((m) => m.value)).toFixed(1)}
                  </Text>
                  <Text style={styles.statLabel}>En Yüksek</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="arrow-down-circle" size={24} color={colors.error} />
                  <Text style={styles.statValue}>
                    {Math.min(...typeMeasurements.map((m) => m.value)).toFixed(1)}
                  </Text>
                  <Text style={styles.statLabel}>En Düşük</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="analytics" size={24} color={colors.secondary} />
                  <Text style={styles.statValue}>
                    {(typeMeasurements.reduce((sum, m) => sum + m.value, 0) / typeMeasurements.length).toFixed(1)}
                  </Text>
                  <Text style={styles.statLabel}>Ortalama</Text>
                </View>
              </View>
            </AppCard>

            {/* History Card */}
            <AppCard style={styles.historyCard}>
              <Text style={styles.cardTitle}>Geçmiş Kayıtlar</Text>
              <View style={styles.historyList}>
                {typeMeasurements.map((m) => (
                  <View key={m.id} style={styles.historyItem}>
                    <View style={styles.historyLeft}>
                      <View
                        style={[
                          styles.historyIndicator,
                          { backgroundColor: getStatusColor(m.value) },
                        ]}
                      />
                      <View style={styles.historyInfo}>
                        <Text style={styles.historyValue}>
                          {m.value} {measurementType.unit}
                        </Text>
                        <Text style={styles.historyDate}>
                          {format(parseISO(m.measured_at), 'dd MMM yyyy, HH:mm', { locale: tr })}
                        </Text>
                        {m.note && (
                          <Text style={styles.historyNote}>{m.note}</Text>
                        )}
                      </View>
                    </View>
                    <IconButton
                      icon="trash"
                      onPress={() => handleDelete(m.id)}
                      color={colors.error}
                      size="sm"
                    />
                  </View>
                ))}
              </View>
            </AppCard>
          </>
        )}
      </ScrollView>

      {/* Add Measurement Modal */}
      <Modal visible={addModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Ölçüm Ekle</Text>
              <IconButton icon="close" onPress={() => setAddModal(false)} />
            </View>

            <View style={styles.modalType}>
              <View style={styles.modalTypeIcon}>
                <Ionicons name={(measurementType.icon || 'fitness') as any} size={32} color={colors.primary} />
              </View>
              <View>
                <Text style={styles.modalTypeName}>{measurementType.name}</Text>
                <Text style={styles.modalTypeUnit}>Birim: {measurementType.unit}</Text>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Değer *</Text>
                <View style={styles.valueInputContainer}>
                  <TextInput
                    style={styles.valueInput}
                    placeholder="0"
                    value={measurementForm.value}
                    onChangeText={(text) => setMeasurementForm({ ...measurementForm, value: text })}
                    keyboardType="decimal-pad"
                  />
                  <Text style={styles.unitLabel}>{measurementType.unit}</Text>
                </View>
                {(measurementType.target_min || measurementType.target_max) && (
                  <Text style={styles.hint}>
                    Hedef aralık: {measurementType.target_min || '-'} - {measurementType.target_max || '-'}
                  </Text>
                )}
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Not (Opsiyonel)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Açlık, tokluk, ilaç sonrası vb."
                  value={measurementForm.note}
                  onChangeText={(text) => setMeasurementForm({ ...measurementForm, note: text })}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <Button
                title="Kaydet"
                onPress={handleAddMeasurement}
                fullWidth
                icon="checkmark-circle"
              />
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
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray300,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    ...typography.h4,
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
  latestCard: {
    backgroundColor: colors.primary + '10',
  },
  latestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  latestLabel: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  latestValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  latestValue: {
    ...typography.h1,
    color: colors.primary,
    fontWeight: '700',
  },
  latestUnit: {
    ...typography.h4,
    color: colors.primary,
  },
  latestDate: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  targetRange: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray300,
  },
  targetRangeText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  statusIndicator: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
  },
  statusText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  chartCard: {},
  cardTitle: {
    ...typography.h5,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  chartContainer: {
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  statsCard: {},
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
  },
  statValue: {
    ...typography.h4,
    color: colors.textPrimary,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  historyCard: {},
  historyList: {
    gap: spacing.md,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  historyIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  historyInfo: {
    flex: 1,
  },
  historyValue: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  historyDate: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  historyNote: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: spacing.xl,
    borderTopRightRadius: spacing.xl,
    padding: spacing.lg,
    maxHeight: '75%',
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
  modalType: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    marginBottom: spacing.lg,
  },
  modalTypeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTypeName: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  modalTypeUnit: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  inputContainer: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  valueInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.md,
    borderWidth: 2,
    borderColor: colors.primary,
    paddingRight: spacing.md,
  },
  valueInput: {
    flex: 1,
    padding: spacing.lg,
    ...typography.h3,
    color: colors.textPrimary,
  },
  unitLabel: {
    ...typography.h5,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  hint: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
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
});

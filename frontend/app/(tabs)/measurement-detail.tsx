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
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMeasurementStore } from '../../src/store/measurementStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState } from '../../src/components/UI';
import { colors, spacing, typography, borderRadius, shadows } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { VictoryChart, VictoryLine, VictoryAxis, VictoryScatter, VictoryArea, VictoryTheme } from 'victory-native';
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
      'Ölçümü Sil',
      'Bu ölçümü silmek istediğinizden emin misiniz?',
      [
        { text: 'Vazgeç', style: 'cancel' },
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
      .slice(-10);

    return sorted.map((m) => ({
      value: m.value,
      label: format(parseISO(m.measured_at), 'dd/MM'),
      dataPointText: String(m.value),
    }));
  };

  const chartData = getChartData();
  const hasData = typeMeasurements.length > 0;

  if (!measurementType) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>Ölçüm bulunamadı</Text>
          <View style={{ width: 40 }} />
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

  // İstatistikler
  const stats = {
    count: typeMeasurements.length,
    max: typeMeasurements.length > 0 ? Math.max(...typeMeasurements.map((m) => m.value)) : 0,
    min: typeMeasurements.length > 0 ? Math.min(...typeMeasurements.map((m) => m.value)) : 0,
    avg: typeMeasurements.length > 0
      ? typeMeasurements.reduce((sum, m) => sum + m.value, 0) / typeMeasurements.length
      : 0,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{measurementType.name}</Text>
          <Text style={styles.subtitle}>{activeMemberName}</Text>
        </View>
        <TouchableOpacity onPress={() => setAddModal(true)} style={styles.addButtonSmall}>
          <Ionicons name="add" size={24} color={colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        {!hasData ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="bar-chart-outline" size={80} color={colors.gray400} />
            <Text style={styles.emptyTitle}>Henüz ölçüm yok</Text>
            <Text style={styles.emptySubtext}>
              {measurementType.name} için ölçüm ekleyin ve grafiğinizi takip edin
            </Text>
            <Button
              title="İlk Ölçümü Ekle"
              onPress={() => setAddModal(true)}
              icon="add-circle"
              size="lg"
            />
          </View>
        ) : (
          <>
            {/* Son Değer Kartı */}
            <View style={styles.latestCard}>
              <View style={styles.latestHeader}>
                <View style={styles.latestIcon}>
                  <Ionicons name={(measurementType.icon || 'fitness') as any} size={32} color={colors.primary} />
                </View>
                <Text style={styles.latestLabel}>Son Değer</Text>
              </View>
              <View style={styles.latestValueRow}>
                <Text style={styles.latestValue}>{typeMeasurements[0].value}</Text>
                <Text style={styles.latestUnit}>{measurementType.unit}</Text>
              </View>
              <Text style={styles.latestDate}>
                {format(parseISO(typeMeasurements[0].measured_at), 'dd MMMM yyyy, HH:mm', { locale: tr })}
              </Text>
              
              {(measurementType.target_min || measurementType.target_max) && (
                <View style={styles.targetRow}>
                  <Text style={styles.targetText}>
                    Hedef: {measurementType.target_min || '-'} - {measurementType.target_max || '-'} {measurementType.unit}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(typeMeasurements[0].value) }]}>
                    <Text style={styles.statusText}>
                      {typeMeasurements[0].value >= (measurementType.target_min || 0) &&
                       typeMeasurements[0].value <= (measurementType.target_max || Infinity)
                        ? 'Normal'
                        : 'Dikkat'}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Grafik Kartı */}
            {chartData.length > 1 && (
              <View style={styles.chartCard}>
                <Text style={styles.cardTitle}>Grafik</Text>
                <View style={styles.chartWrapper}>
                  <VictoryChart
                    theme={VictoryTheme.material}
                    width={screenWidth - 64}
                    height={220}
                    padding={{ top: 20, bottom: 40, left: 50, right: 20 }}
                  >
                    <VictoryAxis
                      style={{
                        axis: { stroke: colors.gray300 },
                        tickLabels: { fontSize: 10, fill: colors.textSecondary },
                      }}
                    />
                    <VictoryAxis
                      dependentAxis
                      style={{
                        axis: { stroke: colors.gray300 },
                        tickLabels: { fontSize: 10, fill: colors.textSecondary },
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
              </View>
            )}

            {/* İstatistikler */}
            <View style={styles.statsCard}>
              <Text style={styles.cardTitle}>İstatistikler</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Ionicons name="bar-chart" size={24} color={colors.primary} />
                  <Text style={styles.statValue}>{stats.count}</Text>
                  <Text style={styles.statLabel}>Toplam</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="arrow-up-circle" size={24} color={colors.success} />
                  <Text style={styles.statValue}>{stats.max.toFixed(1)}</Text>
                  <Text style={styles.statLabel}>En Yüksek</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="arrow-down-circle" size={24} color={colors.error} />
                  <Text style={styles.statValue}>{stats.min.toFixed(1)}</Text>
                  <Text style={styles.statLabel}>En Düşük</Text>
                </View>
                <View style={styles.statItem}>
                  <Ionicons name="analytics" size={24} color={colors.secondary} />
                  <Text style={styles.statValue}>{stats.avg.toFixed(1)}</Text>
                  <Text style={styles.statLabel}>Ortalama</Text>
                </View>
              </View>
            </View>

            {/* Geçmiş Kayıtlar */}
            <View style={styles.historyCard}>
              <Text style={styles.cardTitle}>Geçmiş Kayıtlar</Text>
              {typeMeasurements.map((m) => (
                <View key={m.id} style={styles.historyItem}>
                  <View style={[styles.historyIndicator, { backgroundColor: getStatusColor(m.value) }]} />
                  <View style={styles.historyInfo}>
                    <Text style={styles.historyValue}>
                      {m.value} {measurementType.unit}
                    </Text>
                    <Text style={styles.historyDate}>
                      {format(parseISO(m.measured_at), 'dd MMM yyyy, HH:mm', { locale: tr })}
                    </Text>
                    {m.note && <Text style={styles.historyNote}>{m.note}</Text>}
                  </View>
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDelete(m.id)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Ölçüm Ekleme Modal */}
      <Modal visible={addModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Ölçüm</Text>
              <TouchableOpacity onPress={() => setAddModal(false)}>
                <Ionicons name="close" size={28} color={colors.gray600} />
              </TouchableOpacity>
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

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Değer *</Text>
              <View style={styles.valueInputContainer}>
                <TextInput
                  style={styles.valueInput}
                  placeholder="0"
                  placeholderTextColor={colors.gray500}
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

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Not (Opsiyonel)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Açlık, tokluk, ilaç sonrası vb."
                placeholderTextColor={colors.gray500}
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
              size="lg"
            />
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
    borderBottomColor: colors.gray200,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  addButtonSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  latestCard: {
    backgroundColor: colors.primary + '10',
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  latestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  latestIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  latestLabel: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  latestValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.sm,
  },
  latestValue: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.primary,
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
  targetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray300,
  },
  targetText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
  },
  statusText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  chartCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  chartWrapper: {
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  cardTitle: {
    ...typography.h5,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  statsCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.md,
  },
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
    marginTop: 2,
  },
  historyCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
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
    marginTop: 2,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.error + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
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
    ...typography.h4,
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
  inputGroup: {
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
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
});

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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMeasurementStore } from '../../src/store/measurementStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState } from '../../src/components/UI';
import { colors, spacing, typography, borderRadius } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';

export default function MeasurementsScreen() {
  const router = useRouter();
  const { types, measurements, fetchTypes, addType, deleteType, fetchMeasurements, isLoading } = useMeasurementStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);
  const [addTypeModal, setAddTypeModal] = useState(false);
  const [typeForm, setTypeForm] = useState({
    name: '',
    unit: '',
    target_min: '',
    target_max: '',
    icon: 'fitness',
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
        icon: typeForm.icon,
      });
      setAddTypeModal(false);
      setTypeForm({ name: '', unit: '', target_min: '', target_max: '', icon: 'fitness' });
      Alert.alert('Başarılı', 'Ölçüm tipi eklendi');
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
  };

  const getMeasurementCount = (typeId: string) => {
    return measurements.filter((m) => m.measurement_type_id === typeId).length;
  };

  const getLatestMeasurement = (typeId: string) => {
    const filtered = measurements.filter((m) => m.measurement_type_id === typeId);
    return filtered.length > 0 ? filtered[0] : null;
  };

  const quickTypes = [
    { name: 'Kan Şekeri', unit: 'mg/dL', icon: 'water', target_min: 70, target_max: 140 },
    { name: 'Tansiyon', unit: 'mmHg', icon: 'heart', target_min: 90, target_max: 140 },
    { name: 'Nabız', unit: 'bpm', icon: 'pulse', target_min: 60, target_max: 100 },
    { name: 'Ateş', unit: '°C', icon: 'thermometer', target_min: 36, target_max: 37.5 },
    { name: 'Kilo', unit: 'kg', icon: 'scale' },
    { name: 'Oksijen', unit: '%', icon: 'medical', target_min: 95, target_max: 100 },
  ];

  const iconOptions = ['fitness', 'water', 'heart', 'pulse', 'thermometer', 'scale', 'medical'];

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
          <View>
            <EmptyState
              icon="fitness"
              title="Ölçüm tipi eklenmedi"
              description="Takip etmek istediğiniz ölçümleri ekleyin"
            />

            <View style={styles.quickStartSection}>
              <Text style={styles.sectionTitle}>Hızlı Başlangıç</Text>
              <Text style={styles.sectionDescription}>Yaygın kullanılan ölçüm tiplerini hızlıca ekleyin</Text>
              <View style={styles.quickStartGrid}>
                {quickTypes.map((preset, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.quickStartCard}
                    onPress={async () => {
                      try {
                        await addType({
                          name: preset.name,
                          unit: preset.unit,
                          type: 'custom',
                          icon: preset.icon,
                          target_min: preset.target_min,
                          target_max: preset.target_max,
                        });
                        Alert.alert('Başarılı', `${preset.name} eklendi`);
                      } catch (error: any) {
                        Alert.alert('Hata', error.message);
                      }
                    }}
                  >
                    <View style={styles.quickStartIcon}>
                      <Ionicons name={preset.icon as any} size={28} color={colors.primary} />
                    </View>
                    <Text style={styles.quickStartName}>{preset.name}</Text>
                    <Text style={styles.quickStartUnit}>{preset.unit}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        ) : (
          <>
            <View style={styles.actionsSection}>
              <Text style={styles.sectionTitle}>Ölçüm Tipleri</Text>
              <View style={styles.typeCardsGrid}>
                {types.map((type) => {
                  const count = getMeasurementCount(type.id);
                  const latest = getLatestMeasurement(type.id);

                  return (
                    <AppCard key={type.id} style={styles.typeCard}>
                      <View style={styles.typeCardHeader}>
                        <View style={styles.typeIconLarge}>
                          <Ionicons name={(type.icon || 'fitness') as any} size={32} color={colors.primary} />
                        </View>
                        <IconButton
                          icon="trash"
                          onPress={() => {
                            Alert.alert(
                              'Sil',
                              `${type.name} ölçüm tipini silmek istediğinizden emin misiniz?\n\nBu tipe ait tüm kayıtlar silinecek.`,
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

                      <Text style={styles.typeCardName}>{type.name}</Text>
                      
                      {latest ? (
                        <View style={styles.latestValue}>
                          <Text style={styles.latestValueLabel}>Son Değer:</Text>
                          <Text style={styles.latestValueNumber}>
                            {latest.value} {type.unit}
                          </Text>
                        </View>
                      ) : (
                        <Text style={styles.noData}>Henüz ölçüm yok</Text>
                      )}

                      <View style={styles.typeCardStats}>
                        <View style={styles.stat}>
                          <Ionicons name="bar-chart" size={16} color={colors.textSecondary} />
                          <Text style={styles.statText}>{count} kayıt</Text>
                        </View>
                      </View>

                      <View style={styles.typeCardActions}>
                        <TouchableOpacity
                          style={[styles.actionButton, styles.actionButtonPrimary]}
                          onPress={() => {
                            router.push({
                              pathname: '/measurement-detail',
                              params: { typeId: type.id, action: 'add' },
                            });
                          }}
                        >
                          <Ionicons name="add-circle" size={20} color={colors.white} />
                          <Text style={styles.actionButtonText}>Ölçüm Ekle</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionButton, styles.actionButtonSecondary]}
                          onPress={() => {
                            router.push({
                              pathname: '/measurement-detail',
                              params: { typeId: type.id, action: 'view' },
                            });
                          }}
                        >
                          <Ionicons name="stats-chart" size={20} color={colors.primary} />
                          <Text style={[styles.actionButtonText, { color: colors.primary }]}>Grafik Gör</Text>
                        </TouchableOpacity>
                      </View>
                    </AppCard>
                  );
                })}
              </View>
            </View>
          </>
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

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>İkon Seç</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.iconSelector}>
                    {iconOptions.map((icon) => (
                      <TouchableOpacity
                        key={icon}
                        style={[
                          styles.iconOption,
                          typeForm.icon === icon && styles.iconOptionSelected,
                        ]}
                        onPress={() => setTypeForm({ ...typeForm, icon })}
                      >
                        <Ionicons name={icon as any} size={24} color={typeForm.icon === icon ? colors.white : colors.primary} />
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>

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

              <View style={styles.rangeInputs}>
                <View style={[styles.inputContainer, styles.rangeInput]}>
                  <Text style={styles.label}>Hedef Min</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="70"
                    value={typeForm.target_min}
                    onChangeText={(text) => setTypeForm({ ...typeForm, target_min: text })}
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={[styles.inputContainer, styles.rangeInput]}>
                  <Text style={styles.label}>Hedef Max</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="140"
                    value={typeForm.target_max}
                    onChangeText={(text) => setTypeForm({ ...typeForm, target_max: text })}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <Button title="Oluştur" onPress={handleAddType} fullWidth icon="checkmark-circle" />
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
    marginTop: spacing.xs,
  },
  scrollContent: {
    padding: spacing.md,
  },
  quickStartSection: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sectionDescription: {
    ...typography.body2,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  quickStartGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  quickStartCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    width: '47%',
    ...{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  },
  quickStartIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  quickStartName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  quickStartUnit: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  actionsSection: {
    marginBottom: spacing.md,
  },
  typeCardsGrid: {
    gap: spacing.md,
  },
  typeCard: {
    padding: spacing.lg,
  },
  typeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  typeIconLarge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeCardName: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  latestValue: {
    marginBottom: spacing.md,
  },
  latestValueLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  latestValueNumber: {
    ...typography.h3,
    color: colors.primary,
    fontWeight: '700',
  },
  noData: {
    ...typography.body2,
    color: colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: spacing.md,
  },
  typeCardStats: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  typeCardActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  actionButtonPrimary: {
    backgroundColor: colors.primary,
  },
  actionButtonSecondary: {
    backgroundColor: colors.primary + '15',
  },
  actionButtonText: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.white,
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
    maxHeight: '85%',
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
  rangeInputs: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  rangeInput: {
    flex: 1,
    marginBottom: 0,
  },
  iconSelector: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  iconOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
});

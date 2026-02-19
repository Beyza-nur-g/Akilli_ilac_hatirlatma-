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
import { useMedicationStore } from '../../src/store/medicationStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState, Chip } from '../../src/components/UI';
import { colors, spacing, typography, borderRadius, shadows } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { MedicationShape } from '../../src/models';

const { width } = Dimensions.get('window');

// İlaç şekilleri ve görselleri
const MEDICATION_SHAPES = [
  { id: MedicationShape.TABLET, label: 'Tablet', icon: 'ellipse' },
  { id: MedicationShape.CAPSULE, label: 'Kapsül', icon: 'git-commit' },
  { id: MedicationShape.SYRUP, label: 'Şurup', icon: 'water' },
  { id: MedicationShape.INJECTION, label: 'İğne', icon: 'fitness' },
  { id: MedicationShape.CREAM, label: 'Krem', icon: 'color-fill' },
  { id: MedicationShape.DROPS, label: 'Damla', icon: 'water-outline' },
];

// İlaç renkleri
const MEDICATION_COLORS = [
  { id: '#FF6B6B', label: 'Kırmızı' },
  { id: '#4ECDC4', label: 'Turkuaz' },
  { id: '#45B7D1', label: 'Mavi' },
  { id: '#96CEB4', label: 'Yeşil' },
  { id: '#FFEAA7', label: 'Sarı' },
  { id: '#DDA0DD', label: 'Mor' },
  { id: '#FFB347', label: 'Turuncu' },
  { id: '#FFFFFF', label: 'Beyaz' },
  { id: '#F8B4B4', label: 'Pembe' },
  { id: '#A0D2DB', label: 'Açık Mavi' },
];

// İlaç görsel komponenti
const MedicationVisual = ({ shape, color, size = 48 }: { shape: MedicationShape; color: string; size?: number }) => {
  const shapeData = MEDICATION_SHAPES.find((s) => s.id === shape) || MEDICATION_SHAPES[0];
  
  return (
    <View
      style={[
        styles.medicationVisual,
        {
          width: size,
          height: size,
          backgroundColor: color,
          borderRadius: shape === MedicationShape.CAPSULE ? size / 2 : size / 4,
        },
      ]}
    >
      <Ionicons
        name={shapeData.icon as any}
        size={size * 0.5}
        color={color === '#FFFFFF' ? colors.gray600 : colors.white}
      />
    </View>
  );
};

export default function MedicationsScreen() {
  const router = useRouter();
  const { medications, fetchMedications, addMedication, deleteMedication, isLoading } = useMedicationStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [step, setStep] = useState(1); // 1: Bilgiler, 2: Görünüm
  const [formData, setFormData] = useState({
    name: '',
    active_ingredient: '',
    dosage_text: '',
    usage_note: '',
    appearance: {
      shape: MedicationShape.TABLET,
      color: '#45B7D1',
    },
  });

  useEffect(() => {
    loadMedications();
  }, [activeMemberId]);

  const loadMedications = async () => {
    try {
      await fetchMedications();
    } catch (error) {
      console.error('Error loading medications:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMedications();
    setRefreshing(false);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      active_ingredient: '',
      dosage_text: '',
      usage_note: '',
      appearance: {
        shape: MedicationShape.TABLET,
        color: '#45B7D1',
      },
    });
    setStep(1);
  };

  const handleAddMedication = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Hata', 'İlaç adı zorunludur');
      return;
    }

    try {
      const newMed = await addMedication(formData);
      setModalVisible(false);
      resetForm();
      
      // İlaç eklendikten sonra hatırlatıcı ekleme ekranına yönlendir
      Alert.alert(
        'İlaç Eklendi!',
        'Şimdi bu ilaç için hatırlatıcı eklemek ister misiniz?',
        [
          { text: 'Daha Sonra', style: 'cancel' },
          {
            text: 'Hatırlatıcı Ekle',
            onPress: () => router.push('/(tabs)/reminders'),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'İlaç eklenemedi');
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'İlacı Sil',
      `"${name}" ilacını silmek istediğinizden emin misiniz?\n\nBu işlem geri alınamaz ve ilaca bağlı tüm hatırlatıcılar silinir.`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMedication(id);
            } catch (error: any) {
              Alert.alert('Hata', error.message || 'İlaç silinemedi');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const filteredMedications = medications.filter(
    (m) => (activeMemberId ? m.member_id === activeMemberId : !m.member_id)
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>İlaçlarım</Text>
          <Text style={styles.subtitle}>
            {activeMemberName} • {filteredMedications.length} ilaç
          </Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setModalVisible(true)}
        >
          <Ionicons name="add" size={24} color={colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        {filteredMedications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons name="medical-outline" size={80} color={colors.gray400} />
            </View>
            <Text style={styles.emptyTitle}>Henüz ilaç eklenmedi</Text>
            <Text style={styles.emptySubtext}>
              İlaçlarınızı ekleyerek hatırlatıcı kurabilir ve takibinizi kolaylaştırabilirsiniz.
            </Text>
            <Button
              title="İlk İlacı Ekle"
              onPress={() => setModalVisible(true)}
              icon="add-circle"
              size="lg"
            />
          </View>
        ) : (
          <View style={styles.medicationGrid}>
            {filteredMedications.map((med) => (
              <TouchableOpacity
                key={med.id}
                style={styles.medicationCard}
                activeOpacity={0.7}
              >
                <View style={styles.cardHeader}>
                  <MedicationVisual
                    shape={med.appearance?.shape || MedicationShape.TABLET}
                    color={med.appearance?.color || colors.primary}
                    size={56}
                  />
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(med.id, med.name)}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.medicationName} numberOfLines={2}>
                  {med.name}
                </Text>
                
                {med.dosage_text && (
                  <View style={styles.dosageChip}>
                    <Ionicons name="medical" size={12} color={colors.primary} />
                    <Text style={styles.dosageText}>{med.dosage_text}</Text>
                  </View>
                )}
                
                {med.active_ingredient && (
                  <Text style={styles.ingredientText} numberOfLines={1}>
                    {med.active_ingredient}
                  </Text>
                )}

                {med.usage_note && (
                  <Text style={styles.usageNote} numberOfLines={2}>
                    💡 {med.usage_note}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* İlaç Ekleme Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setModalVisible(false);
          resetForm();
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                {step > 1 && (
                  <TouchableOpacity onPress={() => setStep(step - 1)} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
                  </TouchableOpacity>
                )}
                <Text style={styles.modalTitle}>
                  {step === 1 ? 'Yeni İlaç' : 'İlaç Görünümü'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
              >
                <Ionicons name="close" size={28} color={colors.gray600} />
              </TouchableOpacity>
            </View>

            {/* Step Indicator */}
            <View style={styles.stepIndicator}>
              <View style={[styles.stepDot, step >= 1 && styles.stepDotActive]} />
              <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />
              <View style={[styles.stepDot, step >= 2 && styles.stepDotActive]} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
              {step === 1 ? (
                <>
                  {/* Step 1: Temel Bilgiler */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>İlaç Adı *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: Aspirin 100mg"
                      placeholderTextColor={colors.gray500}
                      value={formData.name}
                      onChangeText={(text) => setFormData({ ...formData, name: text })}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Etken Madde</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: Asetilsalisilik Asit"
                      placeholderTextColor={colors.gray500}
                      value={formData.active_ingredient}
                      onChangeText={(text) => setFormData({ ...formData, active_ingredient: text })}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Doz Bilgisi</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Örn: 100mg, 2 tablet"
                      placeholderTextColor={colors.gray500}
                      value={formData.dosage_text}
                      onChangeText={(text) => setFormData({ ...formData, dosage_text: text })}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Kullanım Notu</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      placeholder="Örn: Yemekten sonra alınmalı, bol su ile"
                      placeholderTextColor={colors.gray500}
                      value={formData.usage_note}
                      onChangeText={(text) => setFormData({ ...formData, usage_note: text })}
                      multiline
                      numberOfLines={3}
                    />
                  </View>

                  <Button
                    title="İleri: Görünüm Seç"
                    onPress={() => {
                      if (!formData.name.trim()) {
                        Alert.alert('Hata', 'İlaç adı zorunludur');
                        return;
                      }
                      setStep(2);
                    }}
                    fullWidth
                    icon="arrow-forward"
                  />
                </>
              ) : (
                <>
                  {/* Step 2: Görünüm Seçimi */}
                  <View style={styles.previewContainer}>
                    <MedicationVisual
                      shape={formData.appearance.shape}
                      color={formData.appearance.color}
                      size={100}
                    />
                    <Text style={styles.previewName}>{formData.name}</Text>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>İlaç Şekli</Text>
                    <View style={styles.shapeGrid}>
                      {MEDICATION_SHAPES.map((shape) => (
                        <TouchableOpacity
                          key={shape.id}
                          style={[
                            styles.shapeOption,
                            formData.appearance.shape === shape.id && styles.shapeOptionSelected,
                          ]}
                          onPress={() =>
                            setFormData({
                              ...formData,
                              appearance: { ...formData.appearance, shape: shape.id },
                            })
                          }
                        >
                          <Ionicons
                            name={shape.icon as any}
                            size={28}
                            color={formData.appearance.shape === shape.id ? colors.white : colors.primary}
                          />
                          <Text
                            style={[
                              styles.shapeLabel,
                              formData.appearance.shape === shape.id && styles.shapeLabelSelected,
                            ]}
                          >
                            {shape.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>İlaç Rengi</Text>
                    <View style={styles.colorGrid}>
                      {MEDICATION_COLORS.map((color) => (
                        <TouchableOpacity
                          key={color.id}
                          style={[
                            styles.colorOption,
                            { backgroundColor: color.id },
                            formData.appearance.color === color.id && styles.colorOptionSelected,
                            color.id === '#FFFFFF' && styles.colorOptionWhite,
                          ]}
                          onPress={() =>
                            setFormData({
                              ...formData,
                              appearance: { ...formData.appearance, color: color.id },
                            })
                          }
                        >
                          {formData.appearance.color === color.id && (
                            <Ionicons
                              name="checkmark"
                              size={20}
                              color={color.id === '#FFFFFF' || color.id === '#FFEAA7' ? colors.gray800 : colors.white}
                            />
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <Button
                    title="İlacı Kaydet"
                    onPress={handleAddMedication}
                    fullWidth
                    icon="checkmark-circle"
                    size="lg"
                  />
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
    borderBottomColor: colors.gray200,
  },
  title: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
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
  emptyIcon: {
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  medicationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  medicationCard: {
    width: (width - spacing.md * 3) / 2,
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...shadows.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  medicationVisual: {
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.error + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  medicationName: {
    ...typography.body1,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  dosageChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '15',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.round,
    alignSelf: 'flex-start',
    gap: 4,
    marginBottom: spacing.xs,
  },
  dosageText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  ingredientText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  usageNote: {
    ...typography.caption,
    color: colors.gray600,
    fontStyle: 'italic',
    marginTop: spacing.xs,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backButton: {
    padding: spacing.xs,
  },
  modalTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.gray300,
  },
  stepDotActive: {
    backgroundColor: colors.primary,
  },
  stepLine: {
    width: 40,
    height: 3,
    backgroundColor: colors.gray300,
    marginHorizontal: spacing.sm,
  },
  stepLineActive: {
    backgroundColor: colors.primary,
  },
  modalBody: {
    padding: spacing.lg,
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
    minHeight: 100,
    textAlignVertical: 'top',
  },
  previewContainer: {
    alignItems: 'center',
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  previewName: {
    ...typography.h5,
    color: colors.textPrimary,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  shapeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  shapeOption: {
    width: (width - spacing.lg * 2 - spacing.sm * 2) / 3,
    aspectRatio: 1,
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  shapeOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  shapeLabel: {
    ...typography.caption,
    color: colors.textPrimary,
    marginTop: spacing.xs,
    fontWeight: '500',
  },
  shapeLabelSelected: {
    color: colors.white,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  colorOption: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: colors.textPrimary,
  },
  colorOptionWhite: {
    borderWidth: 1,
    borderColor: colors.gray300,
  },
});

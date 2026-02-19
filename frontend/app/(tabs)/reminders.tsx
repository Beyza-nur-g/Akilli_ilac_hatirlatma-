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
  Switch,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMedicationStore } from '../../src/store/medicationStore';
import { useReminderStore } from '../../src/store/reminderStore';
import { useLogStore } from '../../src/store/logStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState, Chip } from '../../src/components/UI';
import { colors, spacing, typography, borderRadius, shadows } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { format, parseISO, isToday, isBefore, addMinutes } from 'date-fns';
import { tr } from 'date-fns/locale';
import { MedicationShape, LogAction } from '../../src/models';

const { width } = Dimensions.get('window');

// İlaç görseli
const MedicationVisual = ({ shape, color, size = 40 }: { shape: MedicationShape; color: string; size?: number }) => {
  const getIcon = () => {
    switch (shape) {
      case MedicationShape.TABLET: return 'ellipse';
      case MedicationShape.CAPSULE: return 'git-commit';
      case MedicationShape.SYRUP: return 'water';
      case MedicationShape.INJECTION: return 'fitness';
      case MedicationShape.CREAM: return 'color-fill';
      case MedicationShape.DROPS: return 'water-outline';
      default: return 'ellipse';
    }
  };

  return (
    <View
      style={[
        styles.medicationVisual,
        {
          width: size,
          height: size,
          backgroundColor: color || colors.primary,
          borderRadius: shape === MedicationShape.CAPSULE ? size / 2 : size / 4,
        },
      ]}
    >
      <Ionicons
        name={getIcon() as any}
        size={size * 0.5}
        color={color === '#FFFFFF' ? colors.gray600 : colors.white}
      />
    </View>
  );
};

export default function RemindersScreen() {
  const { medications, fetchMedications } = useMedicationStore();
  const { reminders, fetchReminders, addReminder, deleteReminder, toggleReminder } = useReminderStore();
  const { todayLogs, fetchTodayLogs, createLog, isMedicationTakenToday } = useLogStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    medication_id: '',
    start_date: format(new Date(), 'yyyy-MM-dd'),
    end_date: '',
    times: ['08:00'],
    frequency: 'daily',
    enabled: true,
  });

  useEffect(() => {
    loadData();
  }, [activeMemberId]);

  const loadData = async () => {
    try {
      await Promise.all([fetchMedications(), fetchReminders(), fetchTodayLogs()]);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleAddReminder = async () => {
    if (!formData.medication_id) {
      Alert.alert('Hata', 'Lütfen bir ilaç seçin');
      return;
    }
    if (formData.times.length === 0) {
      Alert.alert('Hata', 'En az bir saat ekleyin');
      return;
    }

    try {
      await addReminder({
        medication_id: formData.medication_id,
        start_date: formData.start_date,
        end_date: formData.end_date || undefined,
        times: formData.times,
        frequency: formData.frequency,
        enabled: formData.enabled,
      });
      setModalVisible(false);
      setFormData({
        medication_id: '',
        start_date: format(new Date(), 'yyyy-MM-dd'),
        end_date: '',
        times: ['08:00'],
        frequency: 'daily',
        enabled: true,
      });
      Alert.alert('Başarılı', 'Hatırlatıcı eklendi');
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Hatırlatıcı eklenemedi');
    }
  };

  const handleMarkAction = async (reminder: any, time: string, action: LogAction) => {
    const medication = medications.find((m) => m.id === reminder.medication_id);
    
    try {
      await createLog({
        reminder_id: reminder.id,
        medication_id: reminder.medication_id,
        scheduled_at: new Date().toISOString(),
        action: action,
      });
      
      Alert.alert(
        action === LogAction.TAKEN ? '✓ Alındı' : action === LogAction.SKIPPED ? 'Atlandı' : 'Ertelendi',
        `${medication?.name || 'İlaç'} ${time} dozu ${action === LogAction.TAKEN ? 'alındı olarak' : action === LogAction.SKIPPED ? 'atlandı olarak' : 'ertelendi olarak'} işaretlendi.`
      );
      
      await fetchTodayLogs();
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Hatırlatıcıyı Sil',
      'Bu hatırlatıcıyı silmek istediğinizden emin misiniz?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteReminder(id);
            } catch (error: any) {
              Alert.alert('Hata', error.message || 'Hatırlatıcı silinemedi');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const addTime = () => {
    const lastTime = formData.times[formData.times.length - 1] || '08:00';
    const [hours, mins] = lastTime.split(':').map(Number);
    const newHours = (hours + 6) % 24;
    const newTime = `${String(newHours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    setFormData({ ...formData, times: [...formData.times, newTime] });
  };

  const removeTime = (index: number) => {
    const newTimes = formData.times.filter((_, i) => i !== index);
    setFormData({ ...formData, times: newTimes });
  };

  const getReminderStatus = (reminder: any, time: string) => {
    const now = new Date();
    const [hours, mins] = time.split(':').map(Number);
    const scheduledTime = new Date();
    scheduledTime.setHours(hours, mins, 0, 0);
    
    // İlaç alındı mı kontrol et
    const isTaken = isMedicationTakenToday(reminder.medication_id, time);
    if (isTaken) return 'taken';
    
    // Zaman geçti mi?
    if (isBefore(scheduledTime, now)) return 'missed';
    
    // Yaklaşıyor mu? (30 dk içinde)
    if (isBefore(scheduledTime, addMinutes(now, 30))) return 'upcoming';
    
    return 'pending';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'taken': return colors.success;
      case 'missed': return colors.error;
      case 'upcoming': return colors.warning;
      default: return colors.gray400;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'taken': return 'checkmark-circle';
      case 'missed': return 'close-circle';
      case 'upcoming': return 'time';
      default: return 'ellipse-outline';
    }
  };

  const filteredReminders = reminders.filter((r) => {
    return activeMemberId ? r.member_id === activeMemberId : !r.member_id;
  });

  const takenCount = todayLogs.filter((l) => l.action === LogAction.TAKEN).length;
  const totalDoses = filteredReminders.reduce((sum, r) => sum + (r.enabled ? r.times.length : 0), 0);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Hatırlatıcılar</Text>
          <Text style={styles.subtitle}>{activeMemberName}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.historyButton}
            onPress={() => setHistoryModalVisible(true)}
          >
            <Ionicons name="time-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Günlük Özet */}
      <View style={styles.dailySummary}>
        <View style={styles.summaryLeft}>
          <Text style={styles.summaryDate}>{format(new Date(), 'dd MMMM yyyy', { locale: tr })}</Text>
          <Text style={styles.summaryText}>Bugünkü İlerleme</Text>
        </View>
        <View style={styles.summaryRight}>
          <Text style={styles.summaryCount}>
            <Text style={styles.summaryCountBold}>{takenCount}</Text>/{totalDoses}
          </Text>
          <Text style={styles.summaryLabel}>doz alındı</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
      >
        {filteredReminders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons name="alarm-outline" size={80} color={colors.gray400} />
            </View>
            <Text style={styles.emptyTitle}>Hatırlatıcı Yok</Text>
            <Text style={styles.emptySubtext}>
              İlaçlarınız için hatırlatıcı ekleyerek düzenli kullanımı sağlayın.
            </Text>
            <Button
              title="İlk Hatırlatıcıyı Ekle"
              onPress={() => setModalVisible(true)}
              icon="add-circle"
              size="lg"
            />
          </View>
        ) : (
          filteredReminders.map((reminder) => {
            const medication = medications.find((m) => m.id === reminder.medication_id);
            
            return (
              <View key={reminder.id} style={styles.reminderCard}>
                {/* Card Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <MedicationVisual
                      shape={medication?.appearance?.shape || MedicationShape.TABLET}
                      color={medication?.appearance?.color || colors.primary}
                      size={48}
                    />
                    <View style={styles.medInfo}>
                      <Text style={styles.medName}>{medication?.name || 'Bilinmiyor'}</Text>
                      {medication?.dosage_text && (
                        <Text style={styles.medDosage}>{medication.dosage_text}</Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.cardHeaderRight}>
                    <Switch
                      value={reminder.enabled}
                      onValueChange={() => toggleReminder(reminder.id)}
                      trackColor={{ false: colors.gray300, true: colors.success + '50' }}
                      thumbColor={reminder.enabled ? colors.success : colors.gray500}
                    />
                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleDelete(reminder.id)}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Tarih Bilgisi */}
                <View style={styles.dateInfo}>
                  <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                  <Text style={styles.dateText}>
                    {reminder.start_date} → {reminder.end_date || 'Süresiz'}
                  </Text>
                </View>

                {/* Saat Kartları */}
                <View style={styles.timesGrid}>
                  {reminder.times.map((time, index) => {
                    const status = reminder.enabled ? getReminderStatus(reminder, time) : 'disabled';
                    const statusColor = getStatusColor(status);
                    
                    return (
                      <View
                        key={index}
                        style={[
                          styles.timeCard,
                          { borderLeftColor: statusColor, borderLeftWidth: 4 },
                          status === 'taken' && styles.timeCardTaken,
                        ]}
                      >
                        <View style={styles.timeCardHeader}>
                          <View style={styles.timeInfo}>
                            <Ionicons name={getStatusIcon(status) as any} size={20} color={statusColor} />
                            <Text style={styles.timeText}>{time}</Text>
                          </View>
                          {status === 'taken' && (
                            <Chip label="Alındı" color={colors.success} />
                          )}
                        </View>
                        
                        {reminder.enabled && status !== 'taken' && (
                          <View style={styles.timeActions}>
                            <TouchableOpacity
                              style={[styles.actionBtn, styles.actionBtnTake]}
                              onPress={() => handleMarkAction(reminder, time, LogAction.TAKEN)}
                            >
                              <Ionicons name="checkmark" size={18} color={colors.white} />
                              <Text style={styles.actionBtnTextWhite}>Aldım</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.actionBtn, styles.actionBtnSkip]}
                              onPress={() => handleMarkAction(reminder, time, LogAction.SKIPPED)}
                            >
                              <Ionicons name="close" size={18} color={colors.error} />
                              <Text style={styles.actionBtnTextRed}>Atla</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Hatırlatıcı Ekleme Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Hatırlatıcı</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={28} color={colors.gray600} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
              {/* İlaç Seçimi */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>İlaç Seçin *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={formData.medication_id}
                    onValueChange={(value) => setFormData({ ...formData, medication_id: value })}
                    style={styles.picker}
                  >
                    <Picker.Item label="İlaç seçin..." value="" />
                    {medications.map((med) => (
                      <Picker.Item key={med.id} label={med.name} value={med.id} />
                    ))}
                  </Picker>
                </View>
              </View>

              {/* Tarihler */}
              <View style={styles.dateRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Başlangıç *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="2025-06-01"
                    placeholderTextColor={colors.gray500}
                    value={formData.start_date}
                    onChangeText={(text) => setFormData({ ...formData, start_date: text })}
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Bitiş</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Opsiyonel"
                    placeholderTextColor={colors.gray500}
                    value={formData.end_date}
                    onChangeText={(text) => setFormData({ ...formData, end_date: text })}
                  />
                </View>
              </View>

              {/* Saatler */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Hatırlatma Saatleri *</Text>
                  <TouchableOpacity onPress={addTime} style={styles.addTimeBtn}>
                    <Ionicons name="add-circle" size={24} color={colors.primary} />
                  </TouchableOpacity>
                </View>
                <View style={styles.timesInputGrid}>
                  {formData.times.map((time, index) => (
                    <View key={index} style={styles.timeInputWrapper}>
                      <TextInput
                        style={styles.timeInput}
                        value={time}
                        placeholder="08:00"
                        placeholderTextColor={colors.gray500}
                        onChangeText={(text) => {
                          const newTimes = [...formData.times];
                          newTimes[index] = text;
                          setFormData({ ...formData, times: newTimes });
                        }}
                      />
                      {formData.times.length > 1 && (
                        <TouchableOpacity
                          style={styles.removeTimeBtn}
                          onPress={() => removeTime(index)}
                        >
                          <Ionicons name="close-circle" size={20} color={colors.error} />
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              </View>

              {/* Sıklık */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Sıklık</Text>
                <View style={styles.frequencyOptions}>
                  {[
                    { id: 'daily', label: 'Her Gün', icon: 'today' },
                    { id: 'weekly', label: 'Haftalık', icon: 'calendar' },
                    { id: 'as_needed', label: 'Gerektiğinde', icon: 'hand-right' },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.frequencyOption,
                        formData.frequency === opt.id && styles.frequencyOptionSelected,
                      ]}
                      onPress={() => setFormData({ ...formData, frequency: opt.id })}
                    >
                      <Ionicons
                        name={opt.icon as any}
                        size={20}
                        color={formData.frequency === opt.id ? colors.white : colors.primary}
                      />
                      <Text
                        style={[
                          styles.frequencyLabel,
                          formData.frequency === opt.id && styles.frequencyLabelSelected,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Aktif/Pasif */}
              <View style={styles.switchRow}>
                <Text style={styles.label}>Hatırlatıcı Aktif</Text>
                <Switch
                  value={formData.enabled}
                  onValueChange={(value) => setFormData({ ...formData, enabled: value })}
                  trackColor={{ false: colors.gray300, true: colors.success + '50' }}
                  thumbColor={formData.enabled ? colors.success : colors.gray500}
                />
              </View>

              <Button
                title="Hatırlatıcı Oluştur"
                onPress={handleAddReminder}
                fullWidth
                icon="alarm"
                size="lg"
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Geçmiş Modal */}
      <Modal
        visible={historyModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setHistoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>İlaç Alım Geçmişi</Text>
              <TouchableOpacity onPress={() => setHistoryModalVisible(false)}>
                <Ionicons name="close" size={28} color={colors.gray600} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
              {todayLogs.length === 0 ? (
                <View style={styles.emptyHistory}>
                  <Ionicons name="document-text-outline" size={64} color={colors.gray400} />
                  <Text style={styles.emptyHistoryText}>Bugün henüz kayıt yok</Text>
                </View>
              ) : (
                todayLogs.map((log) => {
                  const medication = medications.find((m) => m.id === log.medication_id);
                  return (
                    <View key={log.id} style={styles.historyItem}>
                      <MedicationVisual
                        shape={medication?.appearance?.shape || MedicationShape.TABLET}
                        color={medication?.appearance?.color || colors.primary}
                        size={40}
                      />
                      <View style={styles.historyInfo}>
                        <Text style={styles.historyMedName}>{medication?.name || 'İlaç'}</Text>
                        <Text style={styles.historyTime}>
                          {format(parseISO(log.action_at), 'HH:mm', { locale: tr })}
                        </Text>
                      </View>
                      <Chip
                        label={log.action === LogAction.TAKEN ? 'Alındı' : log.action === LogAction.SKIPPED ? 'Atlandı' : 'Ertelendi'}
                        color={log.action === LogAction.TAKEN ? colors.success : colors.error}
                      />
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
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
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  historyButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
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
  dailySummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.primary + '10',
    borderBottomWidth: 1,
    borderBottomColor: colors.primary + '30',
  },
  summaryLeft: {},
  summaryDate: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  summaryText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  summaryRight: {
    alignItems: 'flex-end',
  },
  summaryCount: {
    ...typography.h4,
    color: colors.textSecondary,
  },
  summaryCountBold: {
    ...typography.h3,
    color: colors.primary,
    fontWeight: '700',
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.textSecondary,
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
  reminderCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  medicationVisual: {
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    ...typography.body1,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  medDosage: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  cardHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.error + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  dateText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  timesGrid: {
    gap: spacing.sm,
  },
  timeCard: {
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  timeCardTaken: {
    backgroundColor: colors.success + '10',
  },
  timeCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  timeText: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  timeActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  actionBtnTake: {
    backgroundColor: colors.success,
  },
  actionBtnSkip: {
    backgroundColor: colors.error + '15',
    borderWidth: 1,
    borderColor: colors.error,
  },
  actionBtnTextWhite: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.white,
  },
  actionBtnTextRed: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.error,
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
  modalTitle: {
    ...typography.h4,
    color: colors.textPrimary,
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
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  addTimeBtn: {
    padding: spacing.xs,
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
  pickerContainer: {
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.gray300,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  dateRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  timesInputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  timeInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeInput: {
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    ...typography.body1,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.gray300,
    width: 90,
    textAlign: 'center',
  },
  removeTimeBtn: {
    marginLeft: spacing.xs,
  },
  frequencyOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  frequencyOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: colors.gray100,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  frequencyOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  frequencyLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.primary,
  },
  frequencyLabelSelected: {
    color: colors.white,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
  },
  emptyHistory: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyHistoryText: {
    ...typography.body1,
    color: colors.textSecondary,
    marginTop: spacing.md,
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
  historyInfo: {
    flex: 1,
  },
  historyMedName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  historyTime: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { useMedicationStore } from '../../src/store/medicationStore';
import { useReminderStore } from '../../src/store/reminderStore';
import { useLogStore } from '../../src/store/logStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, Chip, EmptyState } from '../../src/components/UI';
import { colors, spacing, typography, borderRadius, shadows } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { format, isBefore, addMinutes } from 'date-fns';
import { tr } from 'date-fns/locale';
import { MedicationShape, LogAction } from '../../src/models';

const { width } = Dimensions.get('window');

// İlaç görsel komponenti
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

export default function DashboardScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { medications, fetchMedications } = useMedicationStore();
  const { reminders, fetchReminders } = useReminderStore();
  const { todayLogs, fetchTodayLogs, createLog, isMedicationTakenToday, getTodayTakenCount } = useLogStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);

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

  const filteredMedications = medications.filter(
    (m) => (activeMemberId ? m.member_id === activeMemberId : !m.member_id)
  );

  const filteredReminders = reminders.filter((r) => {
    if (!r.enabled) return false;
    return activeMemberId ? r.member_id === activeMemberId : !r.member_id;
  });

  // Bugünkü dozları hesapla
  const todayDoses = filteredReminders.flatMap((reminder) => {
    const medication = medications.find((m) => m.id === reminder.medication_id);
    return reminder.times.map((time) => ({
      reminder,
      medication,
      time,
      isTaken: isMedicationTakenToday(reminder.medication_id, time),
    }));
  }).sort((a, b) => a.time.localeCompare(b.time));

  const takenCount = getTodayTakenCount();
  const totalDoses = todayDoses.length;
  const progressPercent = totalDoses > 0 ? Math.round((takenCount / totalDoses) * 100) : 0;

  // Sonraki doz
  const now = new Date();
  const upcomingDoses = todayDoses.filter((dose) => {
    if (dose.isTaken) return false;
    const [hours, mins] = dose.time.split(':').map(Number);
    const doseTime = new Date();
    doseTime.setHours(hours, mins, 0, 0);
    return !isBefore(doseTime, now);
  });

  const nextDose = upcomingDoses[0];

  const handleTakeDose = async (reminder: any, medication: any, time: string) => {
    try {
      await createLog({
        reminder_id: reminder.id,
        medication_id: reminder.medication_id,
        scheduled_at: new Date().toISOString(),
        action: LogAction.TAKEN,
      });
      Alert.alert('✓ İlaç Alındı', `${medication?.name || 'İlaç'} ${time} dozu alındı olarak işaretlendi.`);
      await fetchTodayLogs();
    } catch (error: any) {
      Alert.alert('Hata', error.message);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Çıkış Yap',
      'Hesabınızdan çıkmak istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        { text: 'Çıkış Yap', style: 'destructive', onPress: logout },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.greeting}>Merhaba, {user?.full_name?.split(' ')[0]}!</Text>
          <Text style={styles.date}>{format(new Date(), 'dd MMMM yyyy, EEEE', { locale: tr })}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.push('/(tabs)/profile')}
          >
            <Ionicons name="person" size={24} color={colors.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Aktif Profil */}
      <TouchableOpacity
        style={styles.activeProfile}
        onPress={() => router.push('/(tabs)/family')}
      >
        <View style={styles.profileInfo}>
          <Ionicons name="person-circle" size={24} color={colors.primary} />
          <Text style={styles.activeLabel}>Aktif Profil:</Text>
          <Chip label={activeMemberName} icon="person" color={colors.primary} />
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.gray500} />
      </TouchableOpacity>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Günlük İlerleme Kartı */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Bugünkü İlerleme</Text>
            <Text style={styles.progressPercent}>{progressPercent}%</Text>
          </View>
          
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
          </View>
          
          <View style={styles.progressStats}>
            <View style={styles.statItem}>
              <Ionicons name="checkmark-circle" size={28} color={colors.success} />
              <Text style={styles.statNumber}>{takenCount}</Text>
              <Text style={styles.statLabel}>Alındı</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="time" size={28} color={colors.warning} />
              <Text style={styles.statNumber}>{totalDoses - takenCount}</Text>
              <Text style={styles.statLabel}>Kalan</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="medical" size={28} color={colors.primary} />
              <Text style={styles.statNumber}>{filteredMedications.length}</Text>
              <Text style={styles.statLabel}>İlaç</Text>
            </View>
          </View>
        </View>

        {/* Sonraki Doz */}
        {nextDose && (
          <View style={styles.nextDoseCard}>
            <View style={styles.nextDoseHeader}>
              <Ionicons name="alarm" size={24} color={colors.white} />
              <Text style={styles.nextDoseTitle}>Sonraki Doz</Text>
            </View>
            <View style={styles.nextDoseContent}>
              <MedicationVisual
                shape={nextDose.medication?.appearance?.shape || MedicationShape.TABLET}
                color={nextDose.medication?.appearance?.color || colors.primary}
                size={56}
              />
              <View style={styles.nextDoseInfo}>
                <Text style={styles.nextDoseMedName}>{nextDose.medication?.name || 'İlaç'}</Text>
                <Text style={styles.nextDoseTime}>
                  <Ionicons name="time-outline" size={16} color={colors.white} /> {nextDose.time}
                </Text>
                {nextDose.medication?.dosage_text && (
                  <Text style={styles.nextDoseDosage}>{nextDose.medication.dosage_text}</Text>
                )}
              </View>
              <TouchableOpacity
                style={styles.takeNowButton}
                onPress={() => handleTakeDose(nextDose.reminder, nextDose.medication, nextDose.time)}
              >
                <Ionicons name="checkmark" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Hızlı İşlemler */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/medications')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="add-circle" size={28} color={colors.primary} />
              </View>
              <Text style={styles.quickActionText}>İlaç Ekle</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/reminders')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.success + '20' }]}>
                <Ionicons name="alarm" size={28} color={colors.success} />
              </View>
              <Text style={styles.quickActionText}>Hatırlatıcı</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/measurements')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.secondary + '20' }]}>
                <Ionicons name="pulse" size={28} color={colors.secondary} />
              </View>
              <Text style={styles.quickActionText}>Ölçümler</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/chat')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.warning + '20' }]}>
                <Ionicons name="chatbubbles" size={28} color={colors.warning} />
              </View>
              <Text style={styles.quickActionText}>Asistan</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Bugünkü Dozlar */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Bugünkü Dozlar</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/reminders')}>
              <Text style={styles.seeAll}>Tümü</Text>
            </TouchableOpacity>
          </View>

          {todayDoses.length === 0 ? (
            <AppCard style={styles.emptyCard}>
              <EmptyState
                icon="calendar-outline"
                title="Bugün doz yok"
                description="Hatırlatıcı ekleyerek ilaç takibinizi kolaylaştırın"
                actionLabel="Hatırlatıcı Ekle"
                onAction={() => router.push('/(tabs)/reminders')}
              />
            </AppCard>
          ) : (
            <View style={styles.dosesList}>
              {todayDoses.slice(0, 5).map((dose, index) => {
                const isPast = (() => {
                  const [hours, mins] = dose.time.split(':').map(Number);
                  const doseTime = new Date();
                  doseTime.setHours(hours, mins, 0, 0);
                  return isBefore(doseTime, now);
                })();

                return (
                  <TouchableOpacity
                    key={`${dose.reminder.id}-${dose.time}-${index}`}
                    style={[
                      styles.doseCard,
                      dose.isTaken && styles.doseCardTaken,
                      !dose.isTaken && isPast && styles.doseCardMissed,
                    ]}
                    onPress={() => {
                      if (!dose.isTaken) {
                        handleTakeDose(dose.reminder, dose.medication, dose.time);
                      }
                    }}
                    disabled={dose.isTaken}
                  >
                    <MedicationVisual
                      shape={dose.medication?.appearance?.shape || MedicationShape.TABLET}
                      color={dose.medication?.appearance?.color || colors.primary}
                      size={44}
                    />
                    <View style={styles.doseInfo}>
                      <Text style={styles.doseMedName}>{dose.medication?.name || 'İlaç'}</Text>
                      <View style={styles.doseTimeRow}>
                        <Ionicons
                          name={dose.isTaken ? 'checkmark-circle' : isPast ? 'close-circle' : 'time-outline'}
                          size={16}
                          color={dose.isTaken ? colors.success : isPast ? colors.error : colors.textSecondary}
                        />
                        <Text style={[
                          styles.doseTime,
                          dose.isTaken && { color: colors.success },
                          !dose.isTaken && isPast && { color: colors.error },
                        ]}>
                          {dose.time}
                        </Text>
                      </View>
                    </View>
                    {dose.isTaken ? (
                      <View style={styles.takenBadge}>
                        <Text style={styles.takenBadgeText}>✓</Text>
                      </View>
                    ) : (
                      <Ionicons
                        name="chevron-forward"
                        size={20}
                        color={colors.gray400}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* İlaçlarım */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>İlaçlarım</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/medications')}>
              <Text style={styles.seeAll}>Tümü</Text>
            </TouchableOpacity>
          </View>

          {filteredMedications.length === 0 ? (
            <AppCard style={styles.emptyCard}>
              <EmptyState
                icon="medical-outline"
                title="İlaç eklenmedi"
                description="İlaçlarınızı ekleyerek takibinizi başlatın"
                actionLabel="İlaç Ekle"
                onAction={() => router.push('/(tabs)/medications')}
              />
            </AppCard>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.medsScroll}
            >
              {filteredMedications.slice(0, 5).map((med) => (
                <View key={med.id} style={styles.medCard}>
                  <MedicationVisual
                    shape={med.appearance?.shape || MedicationShape.TABLET}
                    color={med.appearance?.color || colors.primary}
                    size={48}
                  />
                  <Text style={styles.medName} numberOfLines={2}>{med.name}</Text>
                  {med.dosage_text && (
                    <Text style={styles.medDosage} numberOfLines={1}>{med.dosage_text}</Text>
                  )}
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Alerjiler Uyarısı */}
        {user?.allergies && user.allergies.length > 0 && (
          <View style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <Ionicons name="warning" size={24} color={colors.error} />
              <Text style={styles.warningTitle}>Alerjileriniz</Text>
            </View>
            <Text style={styles.warningText}>{user.allergies.join(', ')}</Text>
          </View>
        )}

        {/* Çıkış Butonu */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Çıkış Yap</Text>
        </TouchableOpacity>
      </ScrollView>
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
  },
  headerLeft: {},
  greeting: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  date: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  profileButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeProfile: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.primary + '10',
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  activeLabel: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  progressCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  progressTitle: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  progressPercent: {
    ...typography.h4,
    color: colors.primary,
    fontWeight: '700',
  },
  progressBar: {
    height: 10,
    backgroundColor: colors.gray200,
    borderRadius: 5,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.success,
    borderRadius: 5,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    ...typography.h4,
    color: colors.textPrimary,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  statDivider: {
    width: 1,
    height: '100%',
    backgroundColor: colors.gray200,
  },
  nextDoseCard: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.lg,
  },
  nextDoseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  nextDoseTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.white,
  },
  nextDoseContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  nextDoseInfo: {
    flex: 1,
  },
  nextDoseMedName: {
    ...typography.h5,
    color: colors.white,
    fontWeight: '700',
  },
  nextDoseTime: {
    ...typography.body1,
    color: colors.white,
    opacity: 0.9,
  },
  nextDoseDosage: {
    ...typography.caption,
    color: colors.white,
    opacity: 0.8,
  },
  takeNowButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  seeAll: {
    ...typography.body2,
    color: colors.primary,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickAction: {
    alignItems: 'center',
    width: (width - spacing.md * 2 - spacing.sm * 3) / 4,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  quickActionText: {
    ...typography.caption,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyCard: {
    paddingVertical: spacing.lg,
  },
  dosesList: {
    gap: spacing.sm,
  },
  doseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: spacing.md,
    ...shadows.sm,
  },
  doseCardTaken: {
    backgroundColor: colors.success + '15',
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  doseCardMissed: {
    backgroundColor: colors.error + '10',
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
  },
  medicationVisual: {
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  doseInfo: {
    flex: 1,
  },
  doseMedName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  doseTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  doseTime: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  takenBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  takenBadgeText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  medsScroll: {
    gap: spacing.md,
    paddingRight: spacing.md,
  },
  medCard: {
    width: 120,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: 'center',
    ...shadows.sm,
  },
  medName: {
    ...typography.body2,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  medDosage: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  warningCard: {
    backgroundColor: colors.error + '10',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
    marginBottom: spacing.md,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  warningTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.error,
  },
  warningText: {
    ...typography.body2,
    color: colors.textPrimary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  logoutText: {
    ...typography.body2,
    color: colors.error,
    fontWeight: '600',
  },
});

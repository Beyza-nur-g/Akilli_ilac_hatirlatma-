import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { useMedicationStore } from '../../src/store/medicationStore';
import { useReminderStore } from '../../src/store/reminderStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, Chip, EmptyState } from '../../src/components/UI';
import { colors, spacing, typography } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function DashboardScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { medications, fetchMedications } = useMedicationStore();
  const { reminders, fetchReminders } = useReminderStore();
  const { activeMemberId, activeMemberName } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeMemberId]);

  const loadData = async () => {
    try {
      await Promise.all([fetchMedications(), fetchReminders()]);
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Merhaba, {user?.full_name?.split(' ')[0]}!</Text>
          <Text style={styles.date}>{format(new Date(), 'dd MMMM yyyy', { locale: tr })}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/(tabs)/profile')}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color={colors.white} />
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.activeProfile}>
        <Text style={styles.activeLabel}>Aktif Profil:</Text>
        <Chip label={activeMemberName} icon="person" color={colors.primary} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <AppCard style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Ionicons name="medical" size={32} color={colors.primary} />
              <Text style={styles.summaryNumber}>{filteredMedications.length}</Text>
              <Text style={styles.summaryLabel}>İlaç</Text>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="alarm" size={32} color={colors.success} />
              <Text style={styles.summaryNumber}>{filteredReminders.length}</Text>
              <Text style={styles.summaryLabel}>Hatırlatıcı</Text>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="checkmark-circle" size={32} color={colors.secondary} />
              <Text style={styles.summaryNumber}>0</Text>
              <Text style={styles.summaryLabel}>Bugün Alındı</Text>
            </View>
          </View>
        </AppCard>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>
          </View>
          <View style={styles.quickActions}>
            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/medications')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.primary + '20' }]}>
                <Ionicons name="add-circle" size={32} color={colors.primary} />
              </View>
              <Text style={styles.quickActionText}>İlaç Ekle</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/reminders')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.success + '20' }]}>
                <Ionicons name="alarm" size={32} color={colors.success} />
              </View>
              <Text style={styles.quickActionText}>Hatırlatıcı</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/ocr')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.warning + '20' }]}>
                <Ionicons name="camera" size={32} color={colors.warning} />
              </View>
              <Text style={styles.quickActionText}>İlaç Tara</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickAction}
              onPress={() => router.push('/(tabs)/chat')}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.secondary + '20' }]}>
                <Ionicons name="chatbubbles" size={32} color={colors.secondary} />
              </View>
              <Text style={styles.quickActionText}>Asistan</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>İlaçlarım</Text>
          {filteredMedications.length === 0 ? (
            <AppCard>
              <EmptyState
                icon="medical"
                title="İlaç eklenmedi"
                description="İlaç ekleyerek hatırlatıcı kurabilirsiniz"
                actionLabel="İlaç Ekle"
                onAction={() => router.push('/(tabs)/medications')}
              />
            </AppCard>
          ) : (
            filteredMedications.slice(0, 3).map((med) => (
              <AppCard key={med.id} style={styles.medicationCard}>
                <View style={styles.medicationRow}>
                  <View
                    style={[
                      styles.medicationIcon,
                      { backgroundColor: med.appearance?.color || colors.primary },
                    ]}
                  >
                    <Ionicons name="medical" size={24} color={colors.white} />
                  </View>
                  <View style={styles.medicationInfo}>
                    <Text style={styles.medicationName}>{med.name}</Text>
                    {med.dosage_text && (
                      <Text style={styles.medicationDosage}>{med.dosage_text}</Text>
                    )}
                  </View>
                </View>
              </AppCard>
            ))
          )}
          {filteredMedications.length > 3 && (
            <Button
              title="Tümünü Gör"
              onPress={() => router.push('/(tabs)/medications')}
              variant="outline"
            />
          )}
        </View>

        {user?.allergies && user.allergies.length > 0 && (
          <AppCard style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <Ionicons name="warning" size={24} color={colors.error} />
              <Text style={styles.warningTitle}>Alerjileriniz</Text>
            </View>
            <Text style={styles.warningText}>{user.allergies.join(', ')}</Text>
          </AppCard>
        )}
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
  greeting: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  date: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.primary + '10',
    gap: spacing.sm,
  },
  activeLabel: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
  },
  summaryCard: {
    backgroundColor: colors.white,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  summaryNumber: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  summaryLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.sm,
  },
  quickActionIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionText: {
    ...typography.caption,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  medicationCard: {
    marginBottom: spacing.sm,
  },
  medicationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  medicationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medicationInfo: {
    flex: 1,
  },
  medicationName: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  medicationDosage: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  warningCard: {
    backgroundColor: colors.error + '10',
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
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
});

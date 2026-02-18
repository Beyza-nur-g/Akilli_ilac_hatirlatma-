import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { useMedicationStore } from '../../src/store/medicationStore';
import { useReminderStore } from '../../src/store/reminderStore';
import { Card } from '../../src/components/Common';
import { Ionicons } from '@expo/vector-icons';
import { format, isToday, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function DashboardScreen() {
  const { user } = useAuthStore();
  const { medications, fetchMedications } = useMedicationStore();
  const { reminders, fetchReminders } = useReminderStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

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

  // Bugunun hatirlaticilari
  const todayReminders = reminders.filter((r) => {
    if (!r.enabled) return false;
    const startDate = parseISO(r.start_date);
    const endDate = r.end_date ? parseISO(r.end_date) : null;
    const today = new Date();
    return today >= startDate && (!endDate || today <= endDate);
  });

  // Toplam doz sayisi
  const totalDosesToday = todayReminders.reduce((sum, r) => sum + r.times.length, 0);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>Merhaba, {user?.full_name?.split(' ')[0]}!</Text>
          <Text style={styles.date}>{format(new Date(), 'dd MMMM yyyy, EEEE', { locale: tr })}</Text>
        </View>

        <Card style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Ionicons name="medical" size={32} color="#2196F3" />
              <Text style={styles.summaryNumber}>{medications.length}</Text>
              <Text style={styles.summaryLabel}>İlaç</Text>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="alarm" size={32} color="#4CAF50" />
              <Text style={styles.summaryNumber}>{todayReminders.length}</Text>
              <Text style={styles.summaryLabel}>Aktif Hatırlatıcı</Text>
            </View>
            <View style={styles.summaryItem}>
              <Ionicons name="time" size={32} color="#FF9800" />
              <Text style={styles.summaryNumber}>{totalDosesToday}</Text>
              <Text style={styles.summaryLabel}>Bugünkü Doz</Text>
            </View>
          </View>
        </Card>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bugünkü Hatırlatıcılar</Text>
          {todayReminders.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>Bugün için aktif hatırlatıcı yok</Text>
            </Card>
          ) : (
            todayReminders.map((reminder) => {
              const medication = medications.find((m) => m.id === reminder.medication_id);
              return (
                <Card key={reminder.id} style={styles.reminderCard}>
                  <View style={styles.reminderHeader}>
                    <Text style={styles.medicationName}>{medication?.name || 'Bilinmiyor'}</Text>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: reminder.enabled ? '#4CAF50' : '#9E9E9E' },
                      ]}
                    >
                      <Text style={styles.statusText}>
                        {reminder.enabled ? 'Aktif' : 'Pasif'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.dosageText}>{medication?.dosage_text}</Text>
                  <View style={styles.timesContainer}>
                    {reminder.times.map((time, index) => (
                      <View key={index} style={styles.timePill}>
                        <Ionicons name="time-outline" size={16} color="#2196F3" />
                        <Text style={styles.timeText}>{time}</Text>
                      </View>
                    ))}
                  </View>
                </Card>
              );
            })
          )}
        </View>

        {user?.chronic_diseases && user.chronic_diseases.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sağlık Bilgileri</Text>
            <Card>
              <View style={styles.healthRow}>
                <Ionicons name="fitness" size={20} color="#f44336" />
                <Text style={styles.healthLabel}>Kronik Hastalıklar:</Text>
              </View>
              <Text style={styles.healthValue}>{user.chronic_diseases.join(', ')}</Text>
            </Card>
          </View>
        )}

        {user?.allergies && user.allergies.length > 0 && (
          <Card style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <Ionicons name="warning" size={24} color="#FF9800" />
              <Text style={styles.warningTitle}>Alerjileriniz</Text>
            </View>
            <Text style={styles.warningText}>{user.allergies.join(', ')}</Text>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  date: {
    fontSize: 16,
    color: '#757575',
  },
  summaryCard: {
    marginBottom: 24,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#757575',
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 12,
  },
  emptyText: {
    textAlign: 'center',
    color: '#757575',
    fontSize: 16,
  },
  reminderCard: {
    marginBottom: 12,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  medicationName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  dosageText: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 12,
  },
  timesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  timeText: {
    color: '#2196F3',
    fontSize: 14,
    fontWeight: '600',
  },
  healthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  healthLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
  },
  healthValue: {
    fontSize: 14,
    color: '#757575',
  },
  warningCard: {
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E65100',
  },
  warningText: {
    fontSize: 14,
    color: '#E65100',
  },
});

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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMedicationStore } from '../../src/store/medicationStore';
import { useReminderStore } from '../../src/store/reminderStore';
import { AppCard, Button } from '../../src/components/UI';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';

export default function RemindersScreen() {
  const { medications, fetchMedications } = useMedicationStore();
  const { reminders, fetchReminders, addReminder, deleteReminder, toggleReminder } = useReminderStore();
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    medication_id: '',
    start_date: '',
    end_date: '',
    times: '',
    frequency: 'daily',
    enabled: true,
  });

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

  const handleAddReminder = async () => {
    if (!formData.medication_id || !formData.start_date || !formData.times) {
      Alert.alert('Hata', 'Lütfen zorunlu alanları doldurun');
      return;
    }

    try {
      const times = formData.times.split(',').map((t) => t.trim());
      await addReminder({
        medication_id: formData.medication_id,
        start_date: formData.start_date,
        end_date: formData.end_date || undefined,
        times,
        frequency: formData.frequency,
        enabled: formData.enabled,
      });
      setModalVisible(false);
      setFormData({
        medication_id: '',
        start_date: '',
        end_date: '',
        times: '',
        frequency: 'daily',
        enabled: true,
      });
      Alert.alert('Başarılı', 'Hatırlatıcı eklendi');
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Hatırlatıcı eklenemedi');
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Sil',
      'Hatırlatıcıyı silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteReminder(id);
              Alert.alert('Başarılı', 'Hatırlatıcı silindi');
            } catch (error: any) {
              Alert.alert('Hata', error.message || 'Hatırlatıcı silinemedi');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleToggle = async (id: string) => {
    try {
      await toggleReminder(id);
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Durum değiştirilemedi');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Hatırlatıcılar</Text>
        <Button
          title="Yeni Hatırlatıcı"
          onPress={() => setModalVisible(true)}
          icon="add-circle"
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {reminders.length === 0 ? (
          <AppCard>
            <Text style={styles.emptyText}>Henüz hatırlatıcı eklenmedi</Text>
            <Text style={styles.emptySubtext}>Yukarıdaki butonu kullanarak hatırlatıcı ekleyin</Text>
          </AppCard>
        ) : (
          reminders.map((reminder) => {
            const medication = medications.find((m) => m.id === reminder.medication_id);
            return (
              <AppCard key={reminder.id} style={styles.reminderCard}>
                <View style={styles.reminderHeader}>
                  <View style={styles.reminderInfo}>
                    <Text style={styles.medicationName}>{medication?.name || 'Bilinmiyor'}</Text>
                    <Text style={styles.dateRange}>
                      {reminder.start_date} - {reminder.end_date || 'Süresiz'}
                    </Text>
                    <View style={styles.timesContainer}>
                      {reminder.times.map((time, index) => (
                        <View key={index} style={styles.timePill}>
                          <Ionicons name="time-outline" size={14} color="#2196F3" />
                          <Text style={styles.timeText}>{time}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                  <View style={styles.actions}>
                    <Switch
                      value={reminder.enabled}
                      onValueChange={() => handleToggle(reminder.id)}
                      trackColor={{ false: '#BDBDBD', true: '#4CAF50' }}
                    />
                    <Button
                      title=""
                      onPress={() => handleDelete(reminder.id)}
                      variant="danger"
                      icon="trash"
                    />
                  </View>
                </View>
              </AppCard>
            );
          })
        )}
      </ScrollView>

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
              <Text style={styles.modalTitle}>Yeni Hatırlatıcı Ekle</Text>
              <Button
                title=""
                onPress={() => setModalVisible(false)}
                variant="secondary"
                icon="close"
              />
            </View>

            <ScrollView>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>İlaç Seç *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={formData.medication_id}
                    onValueChange={(value) => setFormData({ ...formData, medication_id: value })}
                  >
                    <Picker.Item label="Seçiniz..." value="" />
                    {medications.map((med) => (
                      <Picker.Item key={med.id} label={med.name} value={med.id} />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Başlangıç Tarihi * (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="2026-02-18"
                  value={formData.start_date}
                  onChangeText={(text) => setFormData({ ...formData, start_date: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Bitiş Tarihi (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="2026-03-18"
                  value={formData.end_date}
                  onChangeText={(text) => setFormData({ ...formData, end_date: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Saatler * (virgülle ayırın)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="08:00, 14:00, 20:00"
                  value={formData.times}
                  onChangeText={(text) => setFormData({ ...formData, times: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Sıklık</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={formData.frequency}
                    onValueChange={(value) => setFormData({ ...formData, frequency: value })}
                  >
                    <Picker.Item label="Her Gün" value="daily" />
                    <Picker.Item label="Haftalık" value="weekly" />
                    <Picker.Item label="Gerektiğinde" value="as_needed" />
                  </Picker>
                </View>
              </View>

              <View style={styles.switchContainer}>
                <Text style={styles.label}>Etkin</Text>
                <Switch
                  value={formData.enabled}
                  onValueChange={(value) => setFormData({ ...formData, enabled: value })}
                />
              </View>

              <Button title="Kaydet" onPress={handleAddReminder} />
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
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 18,
    color: '#757575',
    marginBottom: 8,
  },
  emptySubtext: {
    textAlign: 'center',
    fontSize: 14,
    color: '#9E9E9E',
  },
  reminderCard: {
    marginBottom: 12,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reminderInfo: {
    flex: 1,
    marginRight: 12,
  },
  medicationName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  dateRange: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 8,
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
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  timeText: {
    color: '#2196F3',
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    gap: 8,
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
  },
  inputContainer: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#424242',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  pickerContainer: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
});

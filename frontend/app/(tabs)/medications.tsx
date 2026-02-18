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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMedicationStore } from '../../src/store/medicationStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState, Chip } from '../../src/components/UI';
import { colors, spacing, typography } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';

export default function MedicationsScreen() {
  const { medications, fetchMedications, addMedication, deleteMedication, isLoading } = useMedicationStore();
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    active_ingredient: '',
    dosage_text: '',
    usage_note: '',
  });

  useEffect(() => {
    loadMedications();
  }, []);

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

  const handleAddMedication = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Hata', 'İlaç adı zorunludur');
      return;
    }

    try {
      await addMedication(formData);
      setModalVisible(false);
      setFormData({ name: '', active_ingredient: '', dosage_text: '', usage_note: '' });
      Alert.alert('Başarılı', 'İlaç eklendi');
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'İlaç eklenemedi');
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Sil',
      `${name} ilacını silmek istediğinizden emin misiniz?`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMedication(id);
              Alert.alert('Başarılı', 'İlaç silindi');
            } catch (error: any) {
              Alert.alert('Hata', error.message || 'İlaç silinemedi');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>İlaçlarım</Text>
        <Button
          title="Yeni İlaç"
          onPress={() => setModalVisible(true)}
          icon="add-circle"
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {medications.length === 0 ? (
          <AppCard>
            <Text style={styles.emptyText}>Henüz ilaç eklenmedi</Text>
            <Text style={styles.emptySubtext}>Yukarıdaki butonu kullanarak ilaç ekleyin</Text>
          </AppCard>
        ) : (
          medications.map((med) => (
            <AppCard key={med.id} style={styles.medicationCard}>
              <View style={styles.medicationHeader}>
                <View style={styles.medicationInfo}>
                  <Text style={styles.medicationName}>{med.name}</Text>
                  {med.active_ingredient && (
                    <Text style={styles.ingredient}>{med.active_ingredient}</Text>
                  )}
                  {med.dosage_text && (
                    <Text style={styles.dosage}>{med.dosage_text}</Text>
                  )}
                  {med.usage_note && (
                    <Text style={styles.usageNote}>{med.usage_note}</Text>
                  )}
                </View>
                <Button
                  title=""
                  onPress={() => handleDelete(med.id, med.name)}
                  variant="danger"
                  icon="trash"
                />
              </View>
            </AppCard>
          ))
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
              <Text style={styles.modalTitle}>Yeni İlaç Ekle</Text>
              <Button
                title=""
                onPress={() => setModalVisible(false)}
                variant="secondary"
                icon="close"
              />
            </View>

            <ScrollView>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>İlaç Adı *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: Aspirin"
                  value={formData.name}
                  onChangeText={(text) => setFormData({ ...formData, name: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Etken Madde</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: Asetilsalisilik Asit"
                  value={formData.active_ingredient}
                  onChangeText={(text) => setFormData({ ...formData, active_ingredient: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Doz Bilgisi</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: 100mg"
                  value={formData.dosage_text}
                  onChangeText={(text) => setFormData({ ...formData, dosage_text: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Kullanım Notu</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Örn: Yemekten sonra alınmalı"
                  value={formData.usage_note}
                  onChangeText={(text) => setFormData({ ...formData, usage_note: text })}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <Button title="Kaydet" onPress={handleAddMedication} />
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
  medicationCard: {
    marginBottom: 12,
  },
  medicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  medicationInfo: {
    flex: 1,
    marginRight: 12,
  },
  medicationName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  ingredient: {
    fontSize: 14,
    color: '#2196F3',
    marginBottom: 4,
  },
  dosage: {
    fontSize: 14,
    color: '#757575',
    marginBottom: 4,
  },
  usageNote: {
    fontSize: 13,
    color: '#9E9E9E',
    fontStyle: 'italic',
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
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
});

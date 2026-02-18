import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { AppCard, Button } from '../../src/components/UI';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert(
      'Çıkış Yap',
      'Çıkış yapmak istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Çıkış Yap',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ],
      { cancelable: true }
    );
  };

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Profil</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <AppCard style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={48} color="#fff" />
            </View>
          </View>
          <Text style={styles.name}>{user.full_name}</Text>
          <Text style={styles.email}>{user.email}</Text>
        </AppCard>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Kişisel Bilgiler</Text>
          
          <AppCard style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="calendar-outline" size={20} color="#757575" />
              <Text style={styles.infoLabel}>Doğum Tarihi:</Text>
              <Text style={styles.infoValue}>{user.birth_date}</Text>
            </View>
          </AppCard>

          <AppCard style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Ionicons name="person-outline" size={20} color="#757575" />
              <Text style={styles.infoLabel}>Cinsiyet:</Text>
              <Text style={styles.infoValue}>
                {user.gender === 'male' ? 'Erkek' : user.gender === 'female' ? 'Kadın' : 'Diğer'}
              </Text>
            </View>
          </AppCard>

          {user.pregnancy_status && (
            <AppCard style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="heart-outline" size={20} color="#f44336" />
                <Text style={styles.infoLabel}>Hamilelik:</Text>
                <Text style={[styles.infoValue, { color: '#f44336' }]}>Evet</Text>
              </View>
            </AppCard>
          )}
        </View>

        {user.chronic_diseases && user.chronic_diseases.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Kronik Hastalıklar</Text>
            <AppCard>
              {user.chronic_diseases.map((disease, index) => (
                <View key={index} style={styles.listItem}>
                  <Ionicons name="medical" size={20} color="#f44336" />
                  <Text style={styles.listText}>{disease}</Text>
                </View>
              ))}
            </AppCard>
          </View>
        )}

        {user.allergies && user.allergies.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Alerjiler</Text>
            <AppCard style={styles.allergyCard}>
              {user.allergies.map((allergy, index) => (
                <View key={index} style={styles.listItem}>
                  <Ionicons name="warning" size={20} color="#FF9800" />
                  <Text style={styles.listText}>{allergy}</Text>
                </View>
              ))}
            </AppCard>
          </View>
        )}

        <Button
          title="Çıkış Yap"
          onPress={handleLogout}
          variant="danger"
          icon="log-out"
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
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
  profileCard: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    color: '#757575',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 12,
  },
  infoCard: {
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoLabel: {
    fontSize: 16,
    color: '#757575',
    flex: 1,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
  },
  allergyCard: {
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  listText: {
    fontSize: 16,
    color: '#212121',
  },
});

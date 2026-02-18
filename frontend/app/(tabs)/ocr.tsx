import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TextInput,
  Alert,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppCard, Button, EmptyState } from '../../src/components/UI';
import { colors, spacing, typography, borderRadius } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.backendUrl || 'https://health-tracker-pro-11.preview.emergentagent.com';

export default function OCRScreen() {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async (useCamera: boolean) => {
    const permissionResult = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('İzin Gerekli', 'Fotoğraf erişimi için izin vermeniz gerekiyor');
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
        });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setExtractedText('İlaç adı veya prospektüs metnini buraya yazın...');
      setAnalysis(null);
    }
  };

  const analyzeText = async () => {
    if (!extractedText.trim()) {
      Alert.alert('Hata', 'Lütfen analiz edilecek metni girin');
      return;
    }

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('access_token');
      const response = await axios.post(
        `${API_URL}/api/ocr/analyze`,
        { text: extractedText },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnalysis(response.data);
    } catch (error: any) {
      Alert.alert('Hata', 'Analiz yapılamadı');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>İlaç Tanıma</Text>
        <Text style={styles.subtitle}>Fotoğraftan ilaç bilgisi al</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!imageUri ? (
          <EmptyState
            icon="camera"
            title="Fotoğraf Çek veya Yükle"
            description="İlaç kutusunu veya prospektüsünü fotoğraflayın"
          />
        ) : (
          <Image source={{ uri: imageUri }} style={styles.image} resizeMode="contain" />
        )}

        <View style={styles.actions}>
          <Button
            title="Kamera"
            onPress={() => pickImage(true)}
            icon="camera"
            variant="primary"
          />
          <Button
            title="Galeri"
            onPress={() => pickImage(false)}
            icon="images"
            variant="secondary"
          />
        </View>

        {imageUri && (
          <View style={styles.textSection}>
            <Text style={styles.label}>Çıkarılan Metin:</Text>
            <TextInput
              style={styles.textArea}
              value={extractedText}
              onChangeText={setExtractedText}
              multiline
              placeholder="İlaç adı veya açıklama..."
            />
            <Button
              title="Analiz Et"
              onPress={analyzeText}
              loading={loading}
              fullWidth
              icon="search"
            />
          </View>
        )}

        {analysis && (
          <AppCard style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Ionicons name="medical" size={32} color={colors.primary} />
              <Text style={styles.resultTitle}>Analiz Sonucu</Text>
            </View>

            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>İlaç Adı:</Text>
              <Text style={styles.resultValue}>{analysis.detected_medicine_name}</Text>
            </View>

            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Kullanım Alanı:</Text>
              <Text style={styles.resultValue}>{analysis.usage_area}</Text>
            </View>

            <View style={styles.resultRow}>
              <Text style={styles.resultLabel}>Güven:</Text>
              <Text
                style={[
                  styles.resultValue,
                  {
                    color:
                      analysis.confidence === 'high'
                        ? colors.success
                        : analysis.confidence === 'medium'
                        ? colors.warning
                        : colors.error,
                  },
                ]}
              >
                {analysis.confidence === 'high'
                  ? 'Yüksek'
                  : analysis.confidence === 'medium'
                  ? 'Orta'
                  : 'Düşük'}
              </Text>
            </View>

            {analysis.warnings && analysis.warnings.length > 0 && (
              <View style={styles.warningsSection}>
                <Text style={styles.warningsTitle}>⚠️ Uyarılar:</Text>
                {analysis.warnings.map((warning: string, index: number) => (
                  <Text key={index} style={styles.warningText}>
                    • {warning}
                  </Text>
                ))}
              </View>
            )}

            <Button
              title="İlaç Olarak Ekle"
              onPress={() => Alert.alert('Bilgi', 'İlaç ekleme ekranına yönlendirileceksiniz')}
              variant="primary"
              fullWidth
              icon="add-circle"
            />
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
  content: {
    padding: spacing.md,
    gap: spacing.md,
  },
  image: {
    width: '100%',
    height: 300,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.gray100,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  textSection: {
    gap: spacing.md,
  },
  label: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  textArea: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    ...typography.body1,
    minHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  resultCard: {
    backgroundColor: colors.white,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  resultTitle: {
    ...typography.h4,
    color: colors.textPrimary,
  },
  resultRow: {
    marginBottom: spacing.md,
  },
  resultLabel: {
    ...typography.body2,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  resultValue: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  warningsSection: {
    backgroundColor: colors.warning + '10',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginVertical: spacing.md,
  },
  warningsTitle: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.warning,
    marginBottom: spacing.sm,
  },
  warningText: {
    ...typography.body2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
});

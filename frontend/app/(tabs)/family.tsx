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
import { useFamilyStore } from '../../src/store/familyStore';
import { useActiveMemberStore } from '../../src/store/activeMemberStore';
import { AppCard, Button, IconButton, EmptyState, Chip } from '../../src/components/UI';
import { colors, spacing, typography } from '../../src/theme';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { Relation } from '../../src/models';

export default function FamilyScreen() {
  const { members, fetchMembers, addMember, deleteMember, isLoading } = useFamilyStore();
  const { activeMemberId, activeMemberName, setActiveMember, clearActiveMember } = useActiveMemberStore();
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    relation: 'son' as Relation,
    birth_date: '',
    note: '',
  });

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      await fetchMembers();
    } catch (error) {
      console.error('Error loading family members:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMembers();
    setRefreshing(false);
  };

  const handleAddMember = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Hata', 'İsim zorunludur');
      return;
    }

    try {
      await addMember(formData);
      setModalVisible(false);
      setFormData({ name: '', relation: 'son', birth_date: '', note: '' });
      Alert.alert('Başarılı', 'Aile üyesi eklendi');
    } catch (error: any) {
      Alert.alert('Hata', error.message || 'Aile üyesi eklenemedi');
    }
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Üyeyi Sil',
      `${name} adlı üyeyi silmek istediğinizden emin misiniz?\n\n⚠️ Bu üyeye ait tüm ilaçlar, hatırlatıcılar ve kayıtlar silinecektir.`,
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteMember(id);
              if (activeMemberId === id) {
                clearActiveMember();
              }
              Alert.alert('Başarılı', 'Aile üyesi silindi');
            } catch (error: any) {
              Alert.alert('Hata', error.message || 'Aile üyesi silinemedi');
            }
          },
        },
      ]
    );
  };

  const handleSelectMember = (memberId: string | null, name: string) => {
    setActiveMember(memberId, name);
    Alert.alert('Profil Değiştirildi', `Aktif profil: ${name}`);
  };

  const getRelationLabel = (relation: string) => {
    const labels: { [key: string]: string } = {
      self: 'Ben',
      spouse: 'Eş',
      mother: 'Anne',
      father: 'Baba',
      son: 'Oğul',
      daughter: 'Kız',
      brother: 'Kardeş (Erkek)',
      sister: 'Kardeş (Kız)',
      other: 'Diğer',
    };
    return labels[relation] || relation;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Ailem</Text>
        <Button title="Yeni Üye" onPress={() => setModalVisible(true)} icon="add-circle" size="sm" />
      </View>

      <View style={styles.activeIndicator}>
        <Text style={styles.activeLabel}>Aktif Profil:</Text>
        <Chip
          label={activeMemberName}
          icon="person"
          color={colors.primary}
          variant="filled"
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Self Card */}
        <AppCard
          style={[
            styles.memberCard,
            activeMemberId === null && styles.memberCardActive,
          ]}
          onPress={() => handleSelectMember(null, 'Ben')}
        >
          <View style={styles.memberHeader}>
            <View style={styles.memberIconContainer}>
              <Ionicons name="person" size={32} color={colors.primary} />
            </View>
            <View style={styles.memberInfo}>
              <Text style={styles.memberName}>Ben</Text>
              <Text style={styles.memberRelation}>Birincil Hesap</Text>
            </View>
            {activeMemberId === null && (
              <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            )}
          </View>
        </AppCard>

        {members.length === 0 ? (
          <EmptyState
            icon="people"
            title="Henüz aile üyesi eklenmedi"
            description="Aile üyeleri ekleyerek onlar için de ilaç takibi yapabilirsiniz"
            actionLabel="Yeni Üye Ekle"
            onAction={() => setModalVisible(true)}
          />
        ) : (
          members.map((member) => (
            <AppCard
              key={member.id}
              style={[
                styles.memberCard,
                activeMemberId === member.id && styles.memberCardActive,
              ]}
              onPress={() => handleSelectMember(member.id, member.name)}
            >
              <View style={styles.memberHeader}>
                <View style={styles.memberIconContainer}>
                  <Ionicons name="people" size={32} color={colors.secondary} />
                </View>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  <Text style={styles.memberRelation}>{getRelationLabel(member.relation)}</Text>
                  {member.birth_date && (
                    <Text style={styles.memberBirthDate}>🎂 {member.birth_date}</Text>
                  )}
                </View>
                <View style={styles.memberActions}>
                  {activeMemberId === member.id && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                  )}
                  <IconButton
                    icon="trash"
                    onPress={() => handleDelete(member.id, member.name)}
                    color={colors.error}
                    size="sm"
                  />
                </View>
              </View>
              {member.note && <Text style={styles.memberNote}>📝 {member.note}</Text>}
            </AppCard>
          ))
        )}
      </ScrollView>

      {/* Add Member Modal */}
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
              <Text style={styles.modalTitle}>Yeni Aile Üyesi</Text>
              <IconButton icon="close" onPress={() => setModalVisible(false)} />
            </View>

            <ScrollView>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>İsim *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Örn: Ahmet"
                  value={formData.name}
                  onChangeText={(text) => setFormData({ ...formData, name: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>İlişki</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={formData.relation}
                    onValueChange={(value) => setFormData({ ...formData, relation: value })}
                  >
                    <Picker.Item label="Oğul" value="son" />
                    <Picker.Item label="Kız" value="daughter" />
                    <Picker.Item label="Eş" value="spouse" />
                    <Picker.Item label="Anne" value="mother" />
                    <Picker.Item label="Baba" value="father" />
                    <Picker.Item label="Kardeş (Erkek)" value="brother" />
                    <Picker.Item label="Kardeş (Kız)" value="sister" />
                    <Picker.Item label="Diğer" value="other" />
                  </Picker>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Doğum Tarihi (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="2010-05-15"
                  value={formData.birth_date}
                  onChangeText={(text) => setFormData({ ...formData, birth_date: text })}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Not</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Ek bilgiler..."
                  value={formData.note}
                  onChangeText={(text) => setFormData({ ...formData, note: text })}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <Button title="Kaydet" onPress={handleAddMember} fullWidth />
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
  activeIndicator: {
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
  memberCard: {
    marginBottom: spacing.sm,
  },
  memberCardActive: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  memberIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    ...typography.h5,
    color: colors.textPrimary,
  },
  memberRelation: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  memberBirthDate: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  memberActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memberNote: {
    ...typography.body2,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.white,
    borderTopLeftRadius: spacing.lg,
    borderTopRightRadius: spacing.lg,
    padding: spacing.lg,
    maxHeight: '80%',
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
    borderRadius: spacing.md,
    padding: spacing.md,
    ...typography.body1,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  pickerContainer: {
    backgroundColor: colors.gray100,
    borderRadius: spacing.md,
    borderWidth: 1,
    borderColor: colors.gray300,
    overflow: 'hidden',
  },
});

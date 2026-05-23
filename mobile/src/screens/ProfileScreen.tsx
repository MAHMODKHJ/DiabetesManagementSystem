import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';

export default function ProfileScreen() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    diabetesType: user?.diabetesType ?? '',
    targetGlucoseMin: String(user?.targetGlucoseMin ?? 70),
    targetGlucoseMax: String(user?.targetGlucoseMax ?? 180),
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await authService.updateProfile({
        name: form.name,
        phone: form.phone || undefined,
        diabetesType: form.diabetesType || undefined,
        targetGlucoseMin: Number(form.targetGlucoseMin),
        targetGlucoseMax: Number(form.targetGlucoseMax),
      });
      if (res.success && res.data) {
        updateUser(res.data);
        Alert.alert('Success', 'Profile updated');
      }
    } catch {
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0).toUpperCase() ?? 'U'}</Text>
        </View>
        <Text style={styles.avatarName}>{user?.name}</Text>
        <Text style={styles.avatarEmail}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{user?.role}</Text>
        </View>
      </View>

      {/* Form */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>

        {[
          { key: 'name', label: 'Full Name', placeholder: 'Your name' },
          { key: 'phone', label: 'Phone', placeholder: '+1 555 000 0000' },
          { key: 'diabetesType', label: 'Diabetes Type', placeholder: 'e.g. Type 2' },
        ].map(({ key, label, placeholder }) => (
          <View key={key} style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
              style={styles.input}
              placeholder={placeholder}
              placeholderTextColor="#9ca3af"
              value={(form as any)[key]}
              onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
            />
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Glucose Targets</Text>
        <View style={styles.row}>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={styles.label}>Min (mg/dL)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={form.targetGlucoseMin}
              onChangeText={(v) => setForm((f) => ({ ...f, targetGlucoseMin: v }))}
            />
          </View>
          <View style={{ width: 12 }} />
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={styles.label}>Max (mg/dL)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={form.targetGlucoseMax}
              onChangeText={(v) => setForm((f) => ({ ...f, targetGlucoseMax: v }))}
            />
          </View>
        </View>
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="checkmark-outline" size={18} color="#fff" />
            <Text style={styles.saveBtnText}>Save Profile</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 48 },
  avatarSection: { alignItems: 'center', paddingVertical: 28 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#3b82f6', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 32, fontWeight: '700', color: '#fff' },
  avatarName: { fontSize: 20, fontWeight: '700', color: '#111827' },
  avatarEmail: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  roleBadge: { marginTop: 8, backgroundColor: '#eff6ff', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  roleText: { fontSize: 12, color: '#3b82f6', fontWeight: '600', textTransform: 'capitalize' },
  section: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 16 },
  field: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827', backgroundColor: '#f9fafb' },
  row: { flexDirection: 'row' },
  saveBtn: { backgroundColor: '#3b82f6', borderRadius: 14, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

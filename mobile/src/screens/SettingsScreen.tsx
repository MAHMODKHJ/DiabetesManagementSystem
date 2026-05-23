import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Switch, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';

export default function SettingsScreen() {
  const { user, updateUser, logout } = useAuth();
  const [saving, setSaving] = useState(false);
  const [notif, setNotif] = useState({
    glucoseAlerts: user?.notificationPreferences?.glucoseAlerts ?? true,
    medicationReminders: user?.notificationPreferences?.medicationReminders ?? true,
    emailNotifications: user?.notificationPreferences?.emailNotifications ?? true,
    weeklyReports: user?.notificationPreferences?.weeklyReports ?? true,
  });

  const saveNotifSettings = async (updated: typeof notif) => {
    setSaving(true);
    try {
      const res = await authService.updateSettings({ notificationPreferences: { ...updated } });
      if (res.success && res.data) updateUser(res.data);
    } catch { Alert.alert('Error', 'Failed to save settings'); }
    finally { setSaving(false); }
  };

  const toggle = (key: keyof typeof notif) => {
    const updated = { ...notif, [key]: !notif[key] };
    setNotif(updated);
    saveNotifSettings(updated);
  };

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  const NOTIF_ITEMS = [
    { key: 'glucoseAlerts' as const, label: 'Glucose Alerts', desc: 'Alerts when glucose is out of range' },
    { key: 'medicationReminders' as const, label: 'Medication Reminders', desc: 'Reminders to take medications' },
    { key: 'emailNotifications' as const, label: 'Email Notifications', desc: 'Receive updates via email' },
    { key: 'weeklyReports' as const, label: 'Weekly Reports', desc: 'Weekly health summary' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Account Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.infoRow}>
          <Ionicons name="person-outline" size={18} color="#6b7280" />
          <Text style={styles.infoText}>{user?.name}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={18} color="#6b7280" />
          <Text style={styles.infoText}>{user?.email}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="medical-outline" size={18} color="#6b7280" />
          <Text style={styles.infoText}>{user?.diabetesType || 'Not set'}</Text>
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          {saving && <ActivityIndicator size="small" color="#3b82f6" />}
        </View>
        {NOTIF_ITEMS.map(({ key, label, desc }) => (
          <View key={key} style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleLabel}>{label}</Text>
              <Text style={styles.toggleDesc}>{desc}</Text>
            </View>
            <Switch
              value={notif[key]}
              onValueChange={() => toggle(key)}
              trackColor={{ true: '#bfdbfe' }}
              thumbColor={notif[key] ? '#3b82f6' : '#9ca3af'}
            />
          </View>
        ))}
      </View>

      {/* Glucose Unit */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences</Text>
        <View style={styles.infoRow}>
          <Ionicons name="beaker-outline" size={18} color="#6b7280" />
          <Text style={styles.infoText}>Glucose unit: {user?.settings?.glucoseUnit || 'mg/dL'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="language-outline" size={18} color="#6b7280" />
          <Text style={styles.infoText}>Language: {user?.settings?.language || 'en'}</Text>
        </View>
      </View>

      {/* Log out */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={20} color="#ef4444" />
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 48 },
  section: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 14 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  infoText: { fontSize: 14, color: '#374151' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  toggleInfo: { flex: 1, marginRight: 12 },
  toggleLabel: { fontSize: 14, fontWeight: '600', color: '#111827' },
  toggleDesc: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 14, paddingVertical: 16, borderWidth: 1, borderColor: '#fecaca' },
  logoutText: { fontSize: 16, fontWeight: '600', color: '#ef4444' },
});

import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import glucoseService from '../services/glucoseService';
import medicationService from '../services/medicationService';
import notificationService from '../services/notificationService';
import { GlucoseReading, Medication, Notification } from '../types';
import { MainStackParamList } from '../navigation/MainNavigator';
import { format } from 'date-fns';

type NavProp = NativeStackNavigationProp<MainStackParamList>;

export default function DashboardScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<NavProp>();
  const [latestGlucose, setLatestGlucose] = useState<GlucoseReading | null>(null);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [glucoseRes, medsRes, notifRes] = await Promise.all([
        glucoseService.getReadings({ limit: 1 }),
        medicationService.getMedications({ active: true }),
        notificationService.getNotifications({ unreadOnly: true }),
      ]);
      if (glucoseRes.data?.[0]) setLatestGlucose(glucoseRes.data[0]);
      if (medsRes.data) setMedications(medsRes.data.slice(0, 3));
      setUnreadCount(notifRes.unreadCount ?? notifRes.data?.length ?? 0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  const glucoseStatus = () => {
    if (!latestGlucose) return null;
    const v = latestGlucose.value;
    const min = user?.targetGlucoseMin ?? 70;
    const max = user?.targetGlucoseMax ?? 180;
    if (v < min) return { label: 'Low', color: '#ef4444' };
    if (v > max) return { label: 'High', color: '#f97316' };
    return { label: 'Normal', color: '#22c55e' };
  };

  const status = glucoseStatus();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good {getTimeOfDay()},</Text>
          <Text style={styles.name}>{user?.name?.split(' ')[0] ?? 'User'} 👋</Text>
        </View>
        <TouchableOpacity style={styles.notifBtn} onPress={() => navigation.navigate('Notifications')}>
          <Ionicons name="notifications-outline" size={24} color="#374151" />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Glucose Card */}
      <View style={[styles.card, styles.glucoseCard]}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Latest Glucose</Text>
          {status && (
            <View style={[styles.statusBadge, { backgroundColor: status.color + '20' }]}>
              <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
            </View>
          )}
        </View>
        {latestGlucose ? (
          <>
            <Text style={styles.glucoseValue}>
              {latestGlucose.value}
              <Text style={styles.glucoseUnit}> {latestGlucose.unit}</Text>
            </Text>
            <Text style={styles.glucoseTime}>
              {format(new Date(latestGlucose.createdAt), 'MMM d, h:mm a')} · {latestGlucose.readingType}
            </Text>
            <Text style={styles.glucoseTarget}>
              Target: {user?.targetGlucoseMin ?? 70}–{user?.targetGlucoseMax ?? 180} mg/dL
            </Text>
          </>
        ) : (
          <Text style={styles.emptyText}>No readings yet. Add your first reading!</Text>
        )}
      </View>

      {/* Quick Stats */}
      <View style={styles.statsRow}>
        <StatCard icon="restaurant-outline" label="Meals Today" value="Track" color="#f59e0b" onPress={() => {}} />
        <StatCard icon="bicycle-outline" label="Activities" value="Log" color="#8b5cf6" onPress={() => {}} />
      </View>

      {/* Medications */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today's Medications</Text>
        {medications.length === 0 ? (
          <Text style={styles.emptyText}>No active medications</Text>
        ) : (
          medications.map((med) => (
            <View key={med._id} style={styles.medItem}>
              <View style={styles.medIcon}>
                <Ionicons name="medical-outline" size={18} color="#3b82f6" />
              </View>
              <View style={styles.medInfo}>
                <Text style={styles.medName}>{med.name}</Text>
                <Text style={styles.medDose}>{med.dosage} · {med.frequency}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function StatCard({ icon, label, value, color, onPress }: {
  icon: keyof typeof Ionicons.glyphMap; label: string; value: string; color: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={[styles.statCard, { borderLeftColor: color }]} onPress={onPress}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  greeting: { fontSize: 14, color: '#6b7280' },
  name: { fontSize: 24, fontWeight: '700', color: '#111827' },
  notifBtn: { padding: 8 },
  badge: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: '#ef4444', borderRadius: 8, minWidth: 16, height: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  glucoseCard: { borderLeftWidth: 4, borderLeftColor: '#3b82f6' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#374151' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '600' },
  glucoseValue: { fontSize: 48, fontWeight: '700', color: '#111827' },
  glucoseUnit: { fontSize: 18, color: '#6b7280', fontWeight: '400' },
  glucoseTime: { fontSize: 13, color: '#9ca3af', marginTop: 4 },
  glucoseTarget: { fontSize: 12, color: '#6b7280', marginTop: 6, backgroundColor: '#f3f4f6', padding: 6, borderRadius: 8 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  statCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 16,
    borderLeftWidth: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    alignItems: 'flex-start',
  },
  statValue: { fontSize: 18, fontWeight: '700', color: '#111827', marginTop: 8 },
  statLabel: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  section: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 14 },
  medItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  medIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  medInfo: { flex: 1 },
  medName: { fontSize: 14, fontWeight: '600', color: '#111827' },
  medDose: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  emptyText: { fontSize: 14, color: '#9ca3af', textAlign: 'center', paddingVertical: 16 },
});

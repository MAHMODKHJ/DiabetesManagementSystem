import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import activityService from '../services/activityService';
import { Activity } from '../types';

const INTENSITIES = ['low', 'moderate', 'high'];
const INTENSITY_COLORS: Record<string, string> = { low: '#22c55e', moderate: '#f59e0b', high: '#ef4444' };
const ACTIVITY_ICONS: Record<string, string> = { running: '🏃', walking: '🚶', cycling: '🚴', swimming: '🏊', gym: '🏋️', yoga: '🧘', other: '⚡' };

export default function ActivitiesScreen() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ type: '', duration: '', intensity: 'moderate', caloriesBurned: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await activityService.getActivities({ limit: 30 });
      if (res.data) setActivities(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  const handleAdd = async () => {
    if (!form.type || !form.duration) { Alert.alert('Error', 'Activity type and duration are required'); return; }
    setSaving(true);
    try {
      await activityService.addActivity({
        type: form.type,
        duration: Number(form.duration),
        intensity: form.intensity,
        caloriesBurned: form.caloriesBurned ? Number(form.caloriesBurned) : undefined,
        notes: form.notes || undefined,
      });
      setShowModal(false);
      setForm({ type: '', duration: '', intensity: 'moderate', caloriesBurned: '', notes: '' });
      load();
    } catch { Alert.alert('Error', 'Failed to save activity'); }
    finally { setSaving(false); }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Remove this activity?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await activityService.deleteActivity(id);
        setActivities((prev) => prev.filter((a) => a._id !== id));
      }},
    ]);
  };

  const getIcon = (type: string) => ACTIVITY_ICONS[type.toLowerCase()] || ACTIVITY_ICONS.other;

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Activities</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {activities.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="bicycle-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No activities logged</Text>
          </View>
        ) : (
          activities.map((a) => (
            <View key={a._id} style={styles.card}>
              <View style={styles.actIcon}>
                <Text style={{ fontSize: 22 }}>{getIcon(a.type)}</Text>
              </View>
              <View style={styles.actInfo}>
                <Text style={styles.actType}>{a.type.charAt(0).toUpperCase() + a.type.slice(1)}</Text>
                <Text style={styles.actDetail}>{a.duration} min · {a.caloriesBurned ? `${a.caloriesBurned} kcal` : ''}</Text>
                <View style={[styles.intensityBadge, { backgroundColor: INTENSITY_COLORS[a.intensity] + '20' }]}>
                  <Text style={[styles.intensityText, { color: INTENSITY_COLORS[a.intensity] }]}>{a.intensity}</Text>
                </View>
                <Text style={styles.actTime}>{format(new Date(a.createdAt), 'MMM d, h:mm a')}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(a._id)}>
                <Ionicons name="trash-outline" size={18} color="#9ca3af" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalContent} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Log Activity</Text>

            <Text style={styles.label}>Activity Type *</Text>
            <TextInput style={styles.input} placeholder="e.g. Running, Walking, Cycling" placeholderTextColor="#9ca3af" value={form.type} onChangeText={(v) => setForm((f) => ({ ...f, type: v }))} />

            <Text style={styles.label}>Duration (minutes) *</Text>
            <TextInput style={styles.input} placeholder="e.g. 30" placeholderTextColor="#9ca3af" keyboardType="numeric" value={form.duration} onChangeText={(v) => setForm((f) => ({ ...f, duration: v }))} />

            <Text style={styles.label}>Intensity</Text>
            <View style={styles.typeRow}>
              {INTENSITIES.map((i) => (
                <TouchableOpacity
                  key={i}
                  style={[styles.typeChip, form.intensity === i && { backgroundColor: INTENSITY_COLORS[i] + '20', borderColor: INTENSITY_COLORS[i] }]}
                  onPress={() => setForm((f) => ({ ...f, intensity: i }))}
                >
                  <Text style={[styles.typeChipText, form.intensity === i && { color: INTENSITY_COLORS[i], fontWeight: '600' }]}>
                    {i.charAt(0).toUpperCase() + i.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Calories Burned</Text>
            <TextInput style={styles.input} placeholder="Optional" placeholderTextColor="#9ca3af" keyboardType="numeric" value={form.caloriesBurned} onChangeText={(v) => setForm((f) => ({ ...f, caloriesBurned: v }))} />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  pageTitle: { fontSize: 24, fontWeight: '700', color: '#111827' },
  addBtn: { backgroundColor: '#3b82f6', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  actIcon: { width: 46, height: 46, borderRadius: 12, backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  actInfo: { flex: 1 },
  actType: { fontSize: 15, fontWeight: '600', color: '#111827' },
  actDetail: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  intensityBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, marginTop: 4 },
  intensityText: { fontSize: 11, fontWeight: '600' },
  actTime: { fontSize: 11, color: '#9ca3af', marginTop: 4 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#374151', marginTop: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '85%' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827', backgroundColor: '#f9fafb', marginBottom: 14 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  typeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#f9fafb' },
  typeChipText: { fontSize: 13, color: '#6b7280' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8, paddingBottom: 16 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', alignItems: 'center' },
  cancelText: { fontSize: 15, color: '#6b7280', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#3b82f6', alignItems: 'center' },
  saveText: { fontSize: 15, color: '#fff', fontWeight: '600' },
});

import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import glucoseService from '../services/glucoseService';
import { GlucoseReading } from '../types';
import { useAuth } from '../context/AuthContext';

const READING_TYPES = ['fasting', 'postMeal', 'random', 'bedtime'];
const TYPE_LABELS: Record<string, string> = { fasting: 'Fasting', postMeal: 'Post Meal', random: 'Random', bedtime: 'Bedtime' };

export default function GlucoseScreen() {
  const { user } = useAuth();
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ value: '', readingType: 'fasting', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await glucoseService.getReadings({ limit: 20 });
      if (res.data) setReadings(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  const getStatus = (value: number) => {
    const min = user?.targetGlucoseMin ?? 70;
    const max = user?.targetGlucoseMax ?? 180;
    if (value < min) return { label: 'Low', color: '#ef4444' };
    if (value > max) return { label: 'High', color: '#f97316' };
    return { label: 'Normal', color: '#22c55e' };
  };

  const handleAdd = async () => {
    const val = Number(form.value);
    if (!val || val <= 0) { Alert.alert('Error', 'Enter a valid glucose value'); return; }
    setSaving(true);
    try {
      await glucoseService.addReading({ value: val, unit: 'mg/dL', readingType: form.readingType, notes: form.notes });
      setShowModal(false);
      setForm({ value: '', readingType: 'fasting', notes: '' });
      load();
    } catch {
      Alert.alert('Error', 'Failed to save reading');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Remove this reading?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await glucoseService.deleteReading(id);
        setReadings((prev) => prev.filter((r) => r._id !== id));
      }},
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Glucose Tracker</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {readings.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="water-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No readings yet</Text>
            <Text style={styles.emptySubtext}>Tap + to add your first glucose reading</Text>
          </View>
        ) : (
          readings.map((r) => {
            const s = getStatus(r.value);
            return (
              <View key={r._id} style={styles.card}>
                <View style={styles.cardLeft}>
                  <Text style={styles.readingValue}>{r.value} <Text style={styles.readingUnit}>mg/dL</Text></Text>
                  <Text style={styles.readingType}>{TYPE_LABELS[r.readingType] || r.readingType}</Text>
                  <Text style={styles.readingTime}>{format(new Date(r.createdAt), 'MMM d, h:mm a')}</Text>
                </View>
                <View style={styles.cardRight}>
                  <View style={[styles.statusBadge, { backgroundColor: s.color + '20' }]}>
                    <Text style={[styles.statusText, { color: s.color }]}>{s.label}</Text>
                  </View>
                  <TouchableOpacity onPress={() => handleDelete(r._id)} style={styles.deleteBtn}>
                    <Ionicons name="trash-outline" size={18} color="#9ca3af" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Add Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Glucose Reading</Text>

            <Text style={styles.label}>Glucose Value (mg/dL)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. 110"
              placeholderTextColor="#9ca3af"
              keyboardType="numeric"
              value={form.value}
              onChangeText={(v) => setForm((f) => ({ ...f, value: v }))}
            />

            <Text style={styles.label}>Reading Type</Text>
            <View style={styles.typeRow}>
              {READING_TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, form.readingType === t && styles.typeChipActive]}
                  onPress={() => setForm((f) => ({ ...f, readingType: t }))}
                >
                  <Text style={[styles.typeChipText, form.readingType === t && styles.typeChipTextActive]}>
                    {TYPE_LABELS[t]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput
              style={[styles.input, { height: 80, textAlignVertical: 'top' }]}
              placeholder="Any notes..."
              placeholderTextColor="#9ca3af"
              multiline
              value={form.notes}
              onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.saveText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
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
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 2 },
  cardLeft: { flex: 1 },
  cardRight: { alignItems: 'flex-end', gap: 8 },
  readingValue: { fontSize: 26, fontWeight: '700', color: '#111827' },
  readingUnit: { fontSize: 14, color: '#6b7280', fontWeight: '400' },
  readingType: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  readingTime: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '600' },
  deleteBtn: { padding: 4 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#374151', marginTop: 16 },
  emptySubtext: { fontSize: 14, color: '#9ca3af', marginTop: 6 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827', backgroundColor: '#f9fafb', marginBottom: 16 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#f9fafb' },
  typeChipActive: { backgroundColor: '#eff6ff', borderColor: '#3b82f6' },
  typeChipText: { fontSize: 13, color: '#6b7280' },
  typeChipTextActive: { color: '#3b82f6', fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', alignItems: 'center' },
  cancelText: { fontSize: 15, color: '#6b7280', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#3b82f6', alignItems: 'center' },
  saveText: { fontSize: 15, color: '#fff', fontWeight: '600' },
});

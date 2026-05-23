import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator, Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import medicationService from '../services/medicationService';
import { Medication } from '../types';

export default function MedicationsScreen() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', dosage: '', frequency: 'once daily', timesStr: '08:00', startDate: format(new Date(), 'yyyy-MM-dd'), notes: '' });
  const [saving, setSaving] = useState(false);
  const [takenToday, setTakenToday] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      const res = await medicationService.getMedications();
      if (res.data) {
        setMedications(res.data);
        // Pre-populate takenToday based on today's date in takenLog
        const todayStr = format(new Date(), 'yyyy-MM-dd');
        const takenSet = new Set<string>();
        (res.data as any[]).forEach((med: any) => {
          if (med.takenLog?.some((log: any) => log.date?.startsWith(todayStr) && log.taken)) {
            takenSet.add(med._id);
          }
        });
        setTakenToday(takenSet);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  const handleAdd = async () => {
    if (!form.name || !form.dosage) { Alert.alert('Error', 'Name and dosage are required'); return; }
    setSaving(true);
    try {
      await medicationService.addMedication({
        name: form.name,
        dosage: form.dosage,
        frequency: form.frequency,
        times: form.timesStr.split(',').map((t) => t.trim()),
        startDate: form.startDate,
        notes: form.notes || undefined,
      });
      setShowModal(false);
      setForm({ name: '', dosage: '', frequency: 'once daily', timesStr: '08:00', startDate: format(new Date(), 'yyyy-MM-dd'), notes: '' });
      load();
    } catch { Alert.alert('Error', 'Failed to save medication'); }
    finally { setSaving(false); }
  };

  const toggleActive = async (med: Medication) => {
    await medicationService.updateMedication(med._id, { isActive: !med.isActive });
    setMedications((prev) => prev.map((m) => m._id === med._id ? { ...m, isActive: !m.isActive } : m));
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Remove this medication?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await medicationService.deleteMedication(id);
        setMedications((prev) => prev.filter((m) => m._id !== id));
      }},
    ]);
  };

  const handleMarkTaken = async (id: string) => {
    if (takenToday.has(id)) return;
    try {
      await medicationService.markTaken(id);
      setTakenToday((prev) => new Set([...prev, id]));
      Alert.alert('Done', 'Medication marked as taken for today.');
    } catch {
      Alert.alert('Error', 'Failed to mark medication as taken.');
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Medications</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {medications.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="medical-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyText}>No medications yet</Text>
          </View>
        ) : (
          medications.map((med) => (
            <View key={med._id} style={[styles.card, !med.isActive && styles.cardInactive]}>
              <View style={styles.medIcon}>
                <Ionicons name="medical-outline" size={20} color={med.isActive ? '#3b82f6' : '#9ca3af'} />
              </View>
              <View style={styles.medInfo}>
                <Text style={[styles.medName, !med.isActive && styles.textMuted]}>{med.name}</Text>
                <Text style={styles.medDetail}>{med.dosage} · {med.frequency}</Text>
                <Text style={styles.medDetail}>Times: {med.times.join(', ')}</Text>
                <Text style={styles.medDate}>Since {format(new Date(med.startDate), 'MMM d, yyyy')}</Text>
                {med.isActive && (
                  <TouchableOpacity
                    style={[styles.markTakenBtn, takenToday.has(med._id) && styles.markTakenBtnDone]}
                    onPress={() => handleMarkTaken(med._id)}
                    disabled={takenToday.has(med._id)}
                  >
                    <Ionicons
                      name={takenToday.has(med._id) ? 'checkmark-circle' : 'checkmark-circle-outline'}
                      size={14}
                      color={takenToday.has(med._id) ? '#10b981' : '#3b82f6'}
                    />
                    <Text style={[styles.markTakenText, takenToday.has(med._id) && styles.markTakenTextDone]}>
                      {takenToday.has(med._id) ? 'Taken today' : 'Mark as taken'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.cardActions}>
                <Switch
                  value={med.isActive}
                  onValueChange={() => toggleActive(med)}
                  trackColor={{ true: '#bfdbfe' }}
                  thumbColor={med.isActive ? '#3b82f6' : '#9ca3af'}
                />
                <TouchableOpacity onPress={() => handleDelete(med._id)} style={{ marginTop: 8 }}>
                  <Ionicons name="trash-outline" size={18} color="#9ca3af" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalContent} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Add Medication</Text>

            {[
              { key: 'name', label: 'Medication Name *', placeholder: 'e.g. Metformin' },
              { key: 'dosage', label: 'Dosage *', placeholder: 'e.g. 500mg' },
              { key: 'frequency', label: 'Frequency', placeholder: 'e.g. twice daily' },
              { key: 'timesStr', label: 'Times (comma-separated)', placeholder: 'e.g. 08:00, 20:00' },
              { key: 'startDate', label: 'Start Date (YYYY-MM-DD)', placeholder: 'e.g. 2025-01-01' },
            ].map(({ key, label, placeholder }) => (
              <View key={key}>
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

            <Text style={styles.label}>Notes</Text>
            <TextInput style={[styles.input, { height: 70, textAlignVertical: 'top' }]} placeholder="Optional notes..." placeholderTextColor="#9ca3af" multiline value={form.notes} onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))} />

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
  cardInactive: { opacity: 0.6 },
  medIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#eff6ff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  medInfo: { flex: 1 },
  medName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  textMuted: { color: '#9ca3af' },
  medDetail: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  medDate: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  markTakenBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: '#eff6ff', borderRadius: 8, alignSelf: 'flex-start' },
  markTakenBtnDone: { backgroundColor: '#ecfdf5' },
  markTakenText: { fontSize: 11, color: '#3b82f6', fontWeight: '600' },
  markTakenTextDone: { color: '#10b981' },
  cardActions: { alignItems: 'center' },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#374151', marginTop: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827', backgroundColor: '#f9fafb', marginBottom: 14 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8, paddingBottom: 16 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', alignItems: 'center' },
  cancelText: { fontSize: 15, color: '#6b7280', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#3b82f6', alignItems: 'center' },
  saveText: { fontSize: 15, color: '#fff', fontWeight: '600' },
});

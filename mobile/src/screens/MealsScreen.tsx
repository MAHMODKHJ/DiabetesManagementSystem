import React, { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity,
  Modal, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import mealService from '../services/mealService';
import { Meal } from '../types';

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];
const MEAL_ICONS: Record<string, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snack: '🍎' };
const MEAL_COLORS: Record<string, string> = { breakfast: '#f59e0b', lunch: '#3b82f6', dinner: '#8b5cf6', snack: '#22c55e' };

export default function MealsScreen() {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', mealType: 'breakfast', calories: '', carbohydrates: '', protein: '', fat: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await mealService.getMeals({ limit: 30 });
      if (res.data) setMeals(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = () => { setRefreshing(true); load(); };

  const handleAdd = async () => {
    if (!form.name) { Alert.alert('Error', 'Meal name is required'); return; }
    setSaving(true);
    try {
      await mealService.addMeal({
        name: form.name,
        mealType: form.mealType,
        calories: form.calories ? Number(form.calories) : undefined,
        carbohydrates: form.carbohydrates ? Number(form.carbohydrates) : undefined,
        protein: form.protein ? Number(form.protein) : undefined,
        fat: form.fat ? Number(form.fat) : undefined,
        notes: form.notes || undefined,
      });
      setShowModal(false);
      setForm({ name: '', mealType: 'breakfast', calories: '', carbohydrates: '', protein: '', fat: '', notes: '' });
      load();
    } catch { Alert.alert('Error', 'Failed to save meal'); }
    finally { setSaving(false); }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Remove this meal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        await mealService.deleteMeal(id);
        setMeals((prev) => prev.filter((m) => m._id !== id));
      }},
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#3b82f6" /></View>;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Meals</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {meals.length === 0 ? (
          <View style={styles.empty}>
            <Text style={{ fontSize: 48 }}>🍽️</Text>
            <Text style={styles.emptyText}>No meals logged</Text>
            <Text style={styles.emptySubtext}>Tap + to log a meal</Text>
          </View>
        ) : (
          meals.map((m) => (
            <View key={m._id} style={styles.card}>
              <View style={[styles.mealTypeIcon, { backgroundColor: MEAL_COLORS[m.mealType] + '20' }]}>
                <Text style={{ fontSize: 22 }}>{MEAL_ICONS[m.mealType]}</Text>
              </View>
              <View style={styles.mealInfo}>
                <Text style={styles.mealName}>{m.name}</Text>
                <Text style={styles.mealType}>{m.mealType.charAt(0).toUpperCase() + m.mealType.slice(1)}</Text>
                {m.calories ? <Text style={styles.mealCalories}>{m.calories} kcal</Text> : null}
                <Text style={styles.mealTime}>{format(new Date(m.createdAt), 'MMM d, h:mm a')}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(m._id)}>
                <Ionicons name="trash-outline" size={18} color="#9ca3af" />
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView style={styles.modalContent} keyboardShouldPersistTaps="handled">
            <Text style={styles.modalTitle}>Log Meal</Text>

            <Text style={styles.label}>Meal Name *</Text>
            <TextInput style={styles.input} placeholder="e.g. Oatmeal with banana" placeholderTextColor="#9ca3af" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} />

            <Text style={styles.label}>Meal Type</Text>
            <View style={styles.typeRow}>
              {MEAL_TYPES.map((t) => (
                <TouchableOpacity key={t} style={[styles.typeChip, form.mealType === t && styles.typeChipActive]} onPress={() => setForm((f) => ({ ...f, mealType: t }))}>
                  <Text style={[styles.typeChipText, form.mealType === t && styles.typeChipTextActive]}>
                    {MEAL_ICONS[t]} {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.nutriRow}>
              {[['calories', 'Calories (kcal)'], ['carbohydrates', 'Carbs (g)'], ['protein', 'Protein (g)'], ['fat', 'Fat (g)']].map(([key, lbl]) => (
                <View key={key} style={styles.nutriField}>
                  <Text style={styles.label}>{lbl}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="0"
                    placeholderTextColor="#9ca3af"
                    keyboardType="numeric"
                    value={(form as any)[key]}
                    onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))}
                  />
                </View>
              ))}
            </View>

            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput style={[styles.input, { height: 70, textAlignVertical: 'top' }]} placeholder="Notes..." placeholderTextColor="#9ca3af" multiline value={form.notes} onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))} />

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
  mealTypeIcon: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  mealInfo: { flex: 1 },
  mealName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  mealType: { fontSize: 12, color: '#6b7280', marginTop: 1 },
  mealCalories: { fontSize: 12, color: '#3b82f6', marginTop: 1 },
  mealTime: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#374151', marginTop: 12 },
  emptySubtext: { fontSize: 14, color: '#9ca3af', marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: '#111827', backgroundColor: '#f9fafb', marginBottom: 14 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  typeChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#f9fafb' },
  typeChipActive: { backgroundColor: '#eff6ff', borderColor: '#3b82f6' },
  typeChipText: { fontSize: 13, color: '#6b7280' },
  typeChipTextActive: { color: '#3b82f6', fontWeight: '600' },
  nutriRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  nutriField: { width: '47%' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8, paddingBottom: 16 },
  cancelBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', alignItems: 'center' },
  cancelText: { fontSize: 15, color: '#6b7280', fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, backgroundColor: '#3b82f6', alignItems: 'center' },
  saveText: { fontSize: 15, color: '#fff', fontWeight: '600' },
});

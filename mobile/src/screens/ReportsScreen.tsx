import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format, subDays, subMonths } from 'date-fns';
import api from '../services/api';

type Period = 'weekly' | 'monthly';

interface ReportData {
  period: string;
  glucose?: {
    totalReadings: number;
    average: number;
    min: number;
    max: number;
    statusDistribution: Record<string, number>;
  };
  medications?: {
    adherenceRate: number;
    totalDoses: number;
    takenDoses: number;
  };
  meals?: {
    totalMeals: number;
    avgCalories: number;
    avgCarbs: number;
  };
  activities?: {
    totalActivities: number;
    totalDuration: number;
    totalCaloriesBurned: number;
  };
}

export default function ReportsScreen() {
  const [period, setPeriod] = useState<Period>('weekly');
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadReport = useCallback(async (selectedPeriod: Period = period) => {
    setLoading(true);
    try {
      const res = await api.get('/reports/generate', { params: { period: selectedPeriod } });
      if (res.data?.success) {
        setReport(res.data.data);
      }
    } catch {
      Alert.alert('Error', 'Failed to load report. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period]);

  const onRefresh = () => {
    setRefreshing(true);
    loadReport();
  };

  const handlePeriodChange = (p: Period) => {
    setPeriod(p);
    loadReport(p);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return '#10b981';
      case 'high': return '#f59e0b';
      case 'very_high': return '#ef4444';
      case 'low': return '#f59e0b';
      case 'very_low': return '#ef4444';
      default: return '#6b7280';
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>Health Reports</Text>
        </View>

        {/* Period Selector */}
        <View style={styles.periodRow}>
          {(['weekly', 'monthly'] as Period[]).map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.periodBtn, period === p && styles.periodBtnActive]}
              onPress={() => handlePeriodChange(p)}
            >
              <Text style={[styles.periodText, period === p && styles.periodTextActive]}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Generate Button */}
        {!report && !loading && (
          <TouchableOpacity style={styles.generateBtn} onPress={() => loadReport()}>
            <Ionicons name="bar-chart-outline" size={20} color="#fff" />
            <Text style={styles.generateText}>Generate Report</Text>
          </TouchableOpacity>
        )}

        {loading && (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.loadingText}>Generating report...</Text>
          </View>
        )}

        {report && !loading && (
          <>
            <Text style={styles.reportDate}>
              {period === 'weekly'
                ? `${format(subDays(new Date(), 7), 'MMM d')} – ${format(new Date(), 'MMM d, yyyy')}`
                : `${format(subMonths(new Date(), 1), 'MMM d')} – ${format(new Date(), 'MMM d, yyyy')}`}
            </Text>

            {/* Glucose Summary */}
            {report.glucose && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="water-outline" size={20} color="#3b82f6" />
                  <Text style={styles.sectionTitle}>Blood Glucose</Text>
                </View>
                <View style={styles.statsGrid}>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.glucose.average?.toFixed(1) ?? '—'}</Text>
                    <Text style={styles.statLabel}>Avg (mg/dL)</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={[styles.statValue, { color: '#10b981' }]}>{report.glucose.min ?? '—'}</Text>
                    <Text style={styles.statLabel}>Min</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={[styles.statValue, { color: '#ef4444' }]}>{report.glucose.max ?? '—'}</Text>
                    <Text style={styles.statLabel}>Max</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.glucose.totalReadings ?? 0}</Text>
                    <Text style={styles.statLabel}>Readings</Text>
                  </View>
                </View>

                {/* Status Distribution */}
                {report.glucose.statusDistribution && (
                  <View style={styles.distributionBox}>
                    <Text style={styles.subLabel}>Reading Distribution</Text>
                    {Object.entries(report.glucose.statusDistribution).map(([status, count]) =>
                      count > 0 ? (
                        <View key={status} style={styles.distRow}>
                          <View style={[styles.distDot, { backgroundColor: getStatusColor(status) }]} />
                          <Text style={styles.distLabel}>{status.replace('_', ' ')}</Text>
                          <Text style={styles.distCount}>{count}</Text>
                        </View>
                      ) : null
                    )}
                  </View>
                )}
              </View>
            )}

            {/* Medication Adherence */}
            {report.medications && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="medical-outline" size={20} color="#8b5cf6" />
                  <Text style={styles.sectionTitle}>Medication Adherence</Text>
                </View>
                <View style={styles.adherenceBox}>
                  <Text style={styles.adherenceRate}>
                    {report.medications.adherenceRate?.toFixed(0) ?? '—'}%
                  </Text>
                  <Text style={styles.adherenceSubtext}>
                    {report.medications.takenDoses ?? 0} of {report.medications.totalDoses ?? 0} doses taken
                  </Text>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(report.medications.adherenceRate ?? 0, 100)}%`,
                          backgroundColor:
                            (report.medications.adherenceRate ?? 0) >= 80 ? '#10b981' : '#f59e0b',
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>
            )}

            {/* Meals Summary */}
            {report.meals && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="restaurant-outline" size={20} color="#f59e0b" />
                  <Text style={styles.sectionTitle}>Nutrition Summary</Text>
                </View>
                <View style={styles.statsGrid}>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.meals.totalMeals ?? 0}</Text>
                    <Text style={styles.statLabel}>Meals</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.meals.avgCalories?.toFixed(0) ?? '—'}</Text>
                    <Text style={styles.statLabel}>Avg Cal</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.meals.avgCarbs?.toFixed(0) ?? '—'}g</Text>
                    <Text style={styles.statLabel}>Avg Carbs</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Activity Summary */}
            {report.activities && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="fitness-outline" size={20} color="#10b981" />
                  <Text style={styles.sectionTitle}>Physical Activity</Text>
                </View>
                <View style={styles.statsGrid}>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.activities.totalActivities ?? 0}</Text>
                    <Text style={styles.statLabel}>Sessions</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.activities.totalDuration ?? 0}</Text>
                    <Text style={styles.statLabel}>Min Total</Text>
                  </View>
                  <View style={styles.statCard}>
                    <Text style={styles.statValue}>{report.activities.totalCaloriesBurned ?? 0}</Text>
                    <Text style={styles.statLabel}>Cal Burned</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Refresh */}
            <TouchableOpacity style={styles.refreshBtn} onPress={() => loadReport()}>
              <Ionicons name="refresh-outline" size={16} color="#3b82f6" />
              <Text style={styles.refreshText}>Refresh Report</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  content: { padding: 20, paddingBottom: 40 },
  pageHeader: { marginBottom: 20 },
  pageTitle: { fontSize: 24, fontWeight: '700', color: '#111827' },
  periodRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  periodBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, backgroundColor: '#f3f4f6', alignItems: 'center' },
  periodBtnActive: { backgroundColor: '#3b82f6' },
  periodText: { fontSize: 14, fontWeight: '600', color: '#6b7280' },
  periodTextActive: { color: '#fff' },
  generateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#3b82f6', paddingVertical: 14, borderRadius: 14, marginBottom: 20 },
  generateText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  loadingBox: { alignItems: 'center', paddingVertical: 40 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#6b7280' },
  reportDate: { fontSize: 13, color: '#6b7280', marginBottom: 16, textAlign: 'center' },
  section: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: { flex: 1, minWidth: '20%', backgroundColor: '#f9fafb', borderRadius: 12, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '700', color: '#111827' },
  statLabel: { fontSize: 11, color: '#6b7280', marginTop: 2, textAlign: 'center' },
  distributionBox: { marginTop: 14, borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 12 },
  subLabel: { fontSize: 12, fontWeight: '600', color: '#6b7280', marginBottom: 8 },
  distRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  distDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  distLabel: { flex: 1, fontSize: 13, color: '#374151', textTransform: 'capitalize' },
  distCount: { fontSize: 13, fontWeight: '600', color: '#111827' },
  adherenceBox: { alignItems: 'center', paddingVertical: 8 },
  adherenceRate: { fontSize: 40, fontWeight: '800', color: '#111827' },
  adherenceSubtext: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  progressBar: { width: '100%', height: 8, backgroundColor: '#f3f4f6', borderRadius: 4, marginTop: 12, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
  refreshBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  refreshText: { fontSize: 14, color: '#3b82f6', fontWeight: '600' },
});

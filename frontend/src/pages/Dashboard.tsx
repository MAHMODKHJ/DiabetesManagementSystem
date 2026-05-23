import React, { useEffect, useState, useCallback } from 'react';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusBadge from '../components/common/StatusBadge';
import GlucoseChart from '../components/charts/GlucoseChart';
import reportService from '../services/reportService';
import glucoseService from '../services/glucoseService';
import { DashboardSummary, GlucoseAnalytics } from '../types';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import {
  BeakerIcon,
  ClipboardDocumentListIcon,
  FireIcon,
  HeartIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowTrendingUpIcon,
} from '@heroicons/react/24/outline';

// ─── Quick Stat Card ──────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.FC<React.SVGProps<SVGSVGElement>>;
  color: string;
  sub?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, unit, icon: Icon, color, sub }) => (
  <Card className="flex items-start gap-4">
    <div className={`p-3 rounded-xl ${color} flex-shrink-0`}>
      <Icon className="w-6 h-6 text-white" />
    </div>
    <div className="min-w-0">
      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">{label}</p>
      <div className="flex items-baseline gap-1 mt-0.5">
        <span className="text-2xl font-bold text-gray-900 dark:text-white">{value}</span>
        {unit && <span className="text-sm text-gray-500 dark:text-gray-400">{unit}</span>}
      </div>
      {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
    </div>
  </Card>
);

// ─── Dashboard Page ───────────────────────────────────────────────────────────
const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [analytics, setAnalytics] = useState<GlucoseAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [dashRes, analyticsRes] = await Promise.all([
        reportService.getDashboard(),
        glucoseService.getAnalytics('7d'),
      ]);
      if (dashRes.success && dashRes.data) setSummary(dashRes.data);
      if (analyticsRes.success && analyticsRes.data) setAnalytics(analyticsRes.data);
    } catch {
      // handled by axios interceptor
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return <Layout pageTitle="Dashboard"><LoadingSpinner text="Loading dashboard..." /></Layout>;

  const latestGlucose = summary?.latestGlucose;
  const glucoseStatus = latestGlucose?.status;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <Layout pageTitle="Dashboard">
      {/* Greeting */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {getGreeting()}, {user?.name?.split(' ')[0]} 👋
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Alerts */}
      {summary?.recentAlerts && summary.recentAlerts.length > 0 && (
        <Card className="mb-6 border-l-4 border-red-500 bg-red-50 dark:bg-red-900/20" padding="md">
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-700 dark:text-red-300 text-sm">
                {summary.recentAlerts.length} abnormal glucose reading{summary.recentAlerts.length > 1 ? 's' : ''} in the last 24 hours
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                {summary.recentAlerts.slice(0, 3).map((r) => (
                  <span key={r._id} className="inline-flex items-center gap-1 text-xs text-red-600 dark:text-red-300 bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded-lg">
                    {r.glucoseValue} {r.unit} — <StatusBadge status={r.status} />
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Latest Glucose"
          value={latestGlucose ? latestGlucose.glucoseValue : '—'}
          unit={latestGlucose?.unit || 'mg/dL'}
          icon={BeakerIcon}
          color={
            glucoseStatus === 'normal'
              ? 'bg-emerald-500'
              : glucoseStatus === 'high' || glucoseStatus === 'very_high'
              ? 'bg-red-500'
              : glucoseStatus === 'low' || glucoseStatus === 'very_low'
              ? 'bg-yellow-500'
              : 'bg-primary-600'
          }
          sub={latestGlucose ? format(new Date(latestGlucose.measurementTime), 'HH:mm') : 'No readings yet'}
        />
        <StatCard
          label="Today's Meals"
          value={summary?.todayMeals.mealCount ?? 0}
          unit="meals"
          icon={FireIcon}
          color="bg-orange-500"
          sub={`${summary?.todayMeals.totalCalories ?? 0} kcal`}
        />
        <StatCard
          label="Activity Today"
          value={summary?.todayActivities.totalDuration ?? 0}
          unit="min"
          icon={HeartIcon}
          color="bg-pink-500"
          sub={`${summary?.todayActivities.totalCalories ?? 0} cal burned`}
        />
        <StatCard
          label="Medications"
          value={`${summary?.todayMedications.filter((m) => m.taken).length ?? 0}/${summary?.todayMedications.length ?? 0}`}
          icon={ClipboardDocumentListIcon}
          color="bg-violet-500"
          sub="taken today"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Glucose Trend */}
        <Card className="lg:col-span-2" padding="md">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">Glucose Trend</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">Last 7 days</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 bg-red-400 inline-block border-dashed" />
                High ({user?.targetGlucoseMax ?? 180})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 bg-yellow-400 inline-block" />
                Low ({user?.targetGlucoseMin ?? 70})
              </span>
            </div>
          </div>
          <GlucoseChart
            data={analytics?.dailyAverages.map((d) => ({
              date: d.date,
              avgGlucose: Math.round(d.avgGlucose),
              minGlucose: Math.round(d.minGlucose),
              maxGlucose: Math.round(d.maxGlucose),
            })) || []}
            targetMin={user?.targetGlucoseMin}
            targetMax={user?.targetGlucoseMax}
          />
        </Card>

        {/* Glucose Status Distribution */}
        <Card padding="md">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Reading Status</h3>
          {analytics?.statusDistribution && analytics.statusDistribution.length > 0 ? (
            <div className="space-y-3">
              {analytics.statusDistribution.map((s) => {
                const total = analytics.statusDistribution.reduce((sum, d) => sum + d.count, 0);
                const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
                return (
                  <div key={s._id}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <StatusBadge status={s._id} />
                      <span className="text-gray-600 dark:text-gray-400 font-medium">{pct}%</span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          s._id === 'normal' ? 'bg-emerald-500' :
                          s._id === 'high' ? 'bg-orange-500' :
                          s._id === 'very_high' ? 'bg-red-600' :
                          s._id === 'low' ? 'bg-yellow-500' : 'bg-red-700'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-gray-400">
              <ArrowTrendingUpIcon className="w-10 h-10 mb-2 opacity-40" />
              <p className="text-sm">No readings this week</p>
            </div>
          )}
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Medications */}
        <Card padding="md">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Today's Medications</h3>
          {summary?.todayMedications.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <ClipboardDocumentListIcon className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No medications scheduled</p>
            </div>
          ) : (
            <div className="space-y-3">
              {summary?.todayMedications.slice(0, 5).map((med) => (
                <div
                  key={med._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-white">
                      {med.medicationName}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {med.dosage} · {med.intakeTimes.join(', ')}
                    </p>
                  </div>
                  {med.taken ? (
                    <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs font-medium">
                      <CheckCircleIcon className="w-4 h-4" />
                      Taken
                    </div>
                  ) : (
                    <span className="text-xs text-yellow-600 dark:text-yellow-400 font-medium bg-yellow-100 dark:bg-yellow-900/30 px-2 py-1 rounded-lg">
                      Pending
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Glucose Readings */}
        <Card padding="md">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Recent Readings</h3>
          {!analytics?.latestReading ? (
            <div className="text-center py-8 text-gray-400">
              <BeakerIcon className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No readings recorded yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {(analytics?.dailyAverages || []).slice(-5).reverse().map((d, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800 dark:text-white">
                      {format(new Date(d.date), 'MMM d, yyyy')}
                    </p>
                    <p className="text-xs text-gray-500">
                      {d.count} reading{d.count !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">
                      {Math.round(d.avgGlucose)} mg/dL
                    </p>
                    <p className="text-xs text-gray-500">avg</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
};

export default Dashboard;

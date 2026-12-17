import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import LoadingSpinner from '../components/common/LoadingSpinner';
import GlucoseChart from '../components/charts/GlucoseChart';
import reportService from '../services/reportService';
import glucoseService from '../services/glucoseService';
import mealService from '../services/mealService';
import activityService from '../services/activityService';
import { DashboardSummary, GlucoseAnalytics, GlucoseReading, Meal, Activity, Notification } from '../types';
import { useAuth } from '../context/AuthContext';
import { format, isToday, parseISO } from 'date-fns';
import {
  BeakerIcon,
  ClipboardDocumentListIcon,
  FireIcon,
  HeartIcon,
  ArrowRightIcon,
  PlusIcon,
  ClockIcon,
  ChevronRightIcon,
  CalendarDaysIcon,
  BoltIcon,
} from '@heroicons/react/24/outline';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

interface TimelineItem {
  id: string;
  time: Date;
  title: string;
  detail: string;
  kind: 'glucose' | 'meal' | 'activity' | 'medication';
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [analytics, setAnalytics] = useState<GlucoseAnalytics | null>(null);
  const [todayGlucose, setTodayGlucose] = useState<GlucoseReading[]>([]);
  const [todayMeals, setTodayMeals] = useState<Meal[]>([]);
  const [todayActivities, setTodayActivities] = useState<Activity[]>([]);
  const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
  const [recentGlucose, setRecentGlucose] = useState<GlucoseReading[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59).toISOString();
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6).toISOString();

    try {
      const [dashRes, analyticsRes, glucoseRes, recentGlucoseRes, mealRes, activityRes, notificationRes] = await Promise.all([
        reportService.getDashboard(),
        glucoseService.getAnalytics('7d'),
        glucoseService.getAll({ startDate: start, endDate: end, limit: 50 }),
        glucoseService.getAll({ startDate: weekStart, endDate: end, limit: 100 }),
        mealService.getAll({ startDate: start, endDate: end, limit: 50 }),
        activityService.getAll({ startDate: start, endDate: end, limit: 50 }),
        reportService.getNotifications({ limit: 4 }),
      ]);
      if (dashRes.success && dashRes.data) setSummary(dashRes.data);
      if (analyticsRes.success && analyticsRes.data) setAnalytics(analyticsRes.data);
      if (glucoseRes.success) setTodayGlucose(glucoseRes.data || []);
      if (recentGlucoseRes.success) setRecentGlucose(recentGlucoseRes.data || []);
      if (mealRes.success) setTodayMeals(mealRes.data || []);
      if (activityRes.success) setTodayActivities(activityRes.data || []);
      if (notificationRes.success) setRecentNotifications(notificationRes.data || []);
    } catch {
      // Requests are handled by the shared API interceptor.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return <Layout pageTitle="Dashboard"><LoadingSpinner text="Loading dashboard..." /></Layout>;

  const latestGlucose = summary?.latestGlucose;
  const takenMedications = summary?.todayMedications.filter((med) => med.taken).length ?? 0;
  const totalMedications = summary?.todayMedications.length ?? 0;
  const adherencePercent = totalMedications > 0 ? Math.round((takenMedications / totalMedications) * 100) : 0;
  const nutritionTotals = todayMeals.reduce((totals, meal) => {
    meal.foodItems.forEach((item) => {
      totals.carbs += item.carbohydrates || 0;
      totals.protein += item.protein || 0;
      totals.fat += item.fat || 0;
    });
    return totals;
  }, { carbs: 0, protein: 0, fat: 0 });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const timeline: TimelineItem[] = [];
  todayGlucose.forEach((reading) => {
    const time = parseISO(reading.measurementTime);
    if (isToday(time)) timeline.push({
      id: reading._id,
      time,
      title: 'Glucose reading',
      detail: `${reading.glucoseValue} ${reading.unit} · ${reading.context.replace('_', ' ')}`,
      kind: 'glucose',
    });
  });
  todayMeals.forEach((meal) => {
    const time = parseISO(meal.mealTime);
    if (isToday(time)) timeline.push({
      id: meal._id,
      time,
      title: `${meal.mealType.charAt(0).toUpperCase()}${meal.mealType.slice(1)}`,
      detail: `${meal.totalCalories} kcal · ${meal.totalCarbohydrates} g carbs`,
      kind: 'meal',
    });
  });
  todayActivities.forEach((activity) => {
    const time = parseISO(activity.activityDate);
    if (isToday(time)) timeline.push({
      id: activity._id,
      time,
      title: activity.activityType,
      detail: `${activity.duration} ${activity.durationUnit}${activity.caloriesBurned ? ` · ${activity.caloriesBurned} kcal` : ''}`,
      kind: 'activity',
    });
  });
  summary?.todayMedications.forEach((med) => {
    if (med.taken && med.takenAt) {
      const time = parseISO(med.takenAt);
      if (isToday(time)) timeline.push({
        id: med._id,
        time,
        title: med.medicationName,
        detail: `${med.dosage} · taken`,
        kind: 'medication',
      });
    }
  });
  timeline.sort((a, b) => b.time.getTime() - a.time.getTime());

  const timelineIcon = (kind: TimelineItem['kind']) => {
    const props = 'w-5 h-5';
    if (kind === 'glucose') return <BeakerIcon className={props} />;
    if (kind === 'meal') return <FireIcon className={props} />;
    if (kind === 'activity') return <HeartIcon className={props} />;
    return <ClipboardDocumentListIcon className={props} />;
  };

  const timelineColors: Record<TimelineItem['kind'], string> = {
    glucose: 'bg-[#DDEDF6] text-[#294D63]',
    meal: 'bg-[#FFF5D7] text-[#6D5B28]',
    activity: 'bg-[#E5F1EB] text-[#416654]',
    medication: 'bg-[#FFF1F6] text-[#72505E]',
  };

  const glucoseChartData = (() => {
    if (analytics?.dailyAverages?.length) {
      return analytics.dailyAverages.map((day) => ({
        date: day.date,
        avgGlucose: Math.round(Number(day.avgGlucose)),
        minGlucose: Math.round(Number(day.minGlucose)),
        maxGlucose: Math.round(Number(day.maxGlucose)),
      })).filter((day) => Number.isFinite(day.avgGlucose));
    }

    const grouped = new Map<string, number[]>();
    recentGlucose.forEach((reading) => {
      const date = new Date(reading.measurementTime);
      if (Number.isNaN(date.getTime())) return;
      const key = format(date, 'yyyy-MM-dd');
      grouped.set(key, [...(grouped.get(key) || []), Number(reading.glucoseValue)]);
    });
    return Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([date, values]) => {
      const numeric = values.filter(Number.isFinite);
      return {
        date,
        avgGlucose: numeric.length ? Math.round(numeric.reduce((sum, value) => sum + value, 0) / numeric.length) : 0,
        minGlucose: numeric.length ? Math.round(Math.min(...numeric)) : 0,
        maxGlucose: numeric.length ? Math.round(Math.max(...numeric)) : 0,
      };
    }).filter((day) => day.avgGlucose > 0);
  })();

  const quickActions = [
    { label: 'Add glucose', detail: 'Log a reading', icon: PlusIcon, to: '/glucose', color: 'bg-[#DDEDF6]' },
    { label: 'Log meal', detail: 'Record nutrition', icon: FireIcon, to: '/meals', color: 'bg-[#FFF5D7]' },
    { label: 'Add activity', detail: 'Track movement', icon: HeartIcon, to: '/activities', color: 'bg-[#E5F1EB]' },
  ];

  return (
    <Layout pageTitle="Overview">
      <div className="space-y-5">
        {/* Personalized health overview */}
        <section className="relative isolate overflow-hidden rounded-[32px] bg-gradient-to-br from-[#FBE4EF] via-[#E9DFF8] to-[#BFE3F8] px-6 py-6 sm:px-8 md:min-h-[220px] shadow-[0_24px_55px_-34px_rgba(136,104,166,0.62)]">
          <div className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full border-[48px] border-white/25" />
          <div className="relative z-10 grid items-center md:min-h-[172px] md:grid-cols-[58%_42%]">
            <div className="max-w-[620px]">
              {user?.email === 'demo@example.com' && <span className="mb-2 inline-flex rounded-full border border-white/80 bg-white/65 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8868A6]">Synthetic Demo Account</span>}
              <p className="mb-2 text-sm font-bold text-[#64748B]">{getGreeting()}, {user?.name?.split(' ')[0] || 'there'} · {format(new Date(), 'EEEE, MMMM d')}</p>
              <h1 className="text-[36px] font-extrabold leading-[1.08] tracking-tight sm:text-[38px] lg:text-[40px]">
                <span className="block text-[#26384A]">Your health. Your journey.</span>
                <span className="block text-[#8868A6]">All in one place.</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm font-medium text-[#64748B]">Track your glucose, manage medications, monitor nutrition, and stay active.</p>
            </div>
            <img
              src="/assets/diabetes-wellness-illustration.svg"
              alt="DiabetesManager healthcare illustration"
              className="mx-auto mt-4 h-[205px] w-full object-contain md:absolute md:right-0 md:top-1/2 md:mt-0 md:h-[205px] md:w-[38%] md:-translate-y-1/2 lg:h-[220px]"
            />
          </div>
        </section>

        {/* Compact summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <button onClick={() => navigate('/glucose')} className="min-h-[128px] rounded-[24px] bg-gradient-to-br from-[#F5FBFF] to-[#BFE3F8] p-4 text-left shadow-[0_14px_32px_-24px_rgba(63,119,153,.55)] transition-transform hover:-translate-y-1">
            <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/75 text-[#557C96]"><BeakerIcon className="h-5 w-5" /></span><span className="text-[10px] font-bold text-[#64748B]">Latest</span></div>
            <p className="mt-3 text-xs font-bold text-[#64748B]">Latest Blood Glucose</p><p className="mt-1 text-3xl font-extrabold text-[#26384A]">{latestGlucose?.glucoseValue ?? '—'} <span className="text-xs font-bold">{latestGlucose?.unit ?? 'mg/dL'}</span></p>
          </button>
          <button onClick={() => navigate('/medications')} className="min-h-[128px] rounded-[24px] bg-gradient-to-br from-[#F8F5FF] to-[#DCCFF8] p-4 text-left shadow-[0_14px_32px_-24px_rgba(136,104,166,.55)] transition-transform hover:-translate-y-1">
            <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/75 text-[#8868A6]"><ClipboardDocumentListIcon className="h-5 w-5" /></span><span className="text-[10px] font-bold text-[#64748B]">Today</span></div>
            <p className="mt-3 text-xs font-bold text-[#64748B]">Medication Adherence</p><p className="mt-1 text-3xl font-extrabold text-[#26384A]">{adherencePercent}%</p><p className="text-[11px] font-bold text-[#64748B]">{takenMedications}/{totalMedications} taken</p>
          </button>
          <button onClick={() => navigate('/meals')} className="min-h-[128px] rounded-[24px] bg-gradient-to-br from-[#FFFDF4] to-[#F9E7A8] p-4 text-left shadow-[0_14px_32px_-24px_rgba(154,128,64,.55)] transition-transform hover:-translate-y-1">
            <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/75 text-[#9A8040]"><FireIcon className="h-5 w-5" /></span><span className="text-[10px] font-bold text-[#64748B]">Today</span></div>
            <p className="mt-3 text-xs font-bold text-[#64748B]">Today's Nutrition</p><p className="mt-1 text-3xl font-extrabold text-[#26384A]">{summary?.todayMeals.totalCalories ?? 0} <span className="text-xs font-bold">kcal</span></p>
          </button>
          <button onClick={() => navigate('/activities')} className="min-h-[128px] rounded-[24px] bg-gradient-to-br from-[#F7FCF9] to-[#D8F0E4] p-4 text-left shadow-[0_14px_32px_-24px_rgba(65,102,84,.55)] transition-transform hover:-translate-y-1">
            <div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/75 text-[#416654]"><HeartIcon className="h-5 w-5" /></span><span className="text-[10px] font-bold text-[#64748B]">Today</span></div>
            <p className="mt-3 text-xs font-bold text-[#64748B]">Physical Activity</p><p className="mt-1 text-3xl font-extrabold text-[#26384A]">{summary?.todayActivities.totalDuration ?? 0} <span className="text-xs font-bold">min</span></p>
          </button>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Main glucose card */}
          <section className="relative overflow-hidden rounded-[28px] border border-white/80 bg-gradient-to-br from-[#F8FCFF] via-[#EEF7FC] to-[#DDEDF6] p-5 shadow-[0_20px_48px_-30px_rgba(41,77,99,0.48)] transition-transform duration-300 hover:-translate-y-0.5 xl:col-span-8 sm:p-6">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <p className="text-sm font-bold text-[#243C4E]">Blood glucose</p>
                <p className="mt-1 text-xs text-[#667085]">7-day trend</p>
              </div>
              <button onClick={() => navigate('/glucose')} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5F7F9] text-[#294D63] transition-colors hover:bg-[#DDEDF6]" aria-label="Open glucose tracker">
                <ChevronRightIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-4 lg:grid-cols-[180px_minmax(0,1fr)]">
              <div className="flex flex-col justify-between rounded-[22px] bg-[#DDEDF6] p-5">
                {latestGlucose ? (
                  <>
                    <div>
                      <div className="flex items-end gap-1.5">
                        <span className="text-[44px] font-bold leading-none tracking-tight text-[#243C4E]">{latestGlucose.glucoseValue}</span>
                        <span className="pb-1 text-sm font-semibold text-[#667085]">{latestGlucose.unit}</span>
                      </div>
                      <p className="mt-2 text-xs text-[#667085]">Latest reading</p>
                    </div>
                    <div className="mt-5">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#294D63]">
                        <ClockIcon className="h-4 w-4" />
                        {format(new Date(latestGlucose.measurementTime), 'h:mm a')}
                      </div>
                      <p className="mt-1 text-xs capitalize text-[#667085]">{latestGlucose.context.replace('_', ' ')}</p>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full min-h-36 flex-col justify-center">
                    <BeakerIcon className="mb-3 h-8 w-8 text-[#294D63]" />
                    <p className="font-bold text-[#243C4E]">No reading yet</p>
                    <button onClick={() => navigate('/glucose')} className="mt-3 text-left text-xs font-bold text-[#294D63]">Add your first reading →</button>
                  </div>
                )}
              </div>

              <div className="min-h-[180px] rounded-[22px] border border-[#EDF1F3] px-2 pt-2">
                <GlucoseChart data={glucoseChartData} targetMin={user?.targetGlucoseMin} targetMax={user?.targetGlucoseMax} height={220} />
              </div>
            </div>

            {summary?.todayGlucoseStats && summary.todayGlucoseStats.count > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#F5F7F9] p-3">
                <div><p className="text-xs text-[#667085]">Today average</p><p className="mt-1 font-bold text-[#243C4E]">{Math.round(summary.todayGlucoseStats.avgGlucose)} <span className="text-xs font-medium">mg/dL</span></p></div>
                <div className="border-l border-[#DDE3E7] pl-3"><p className="text-xs text-[#667085]">Low</p><p className="mt-1 font-bold text-[#243C4E]">{Math.round(summary.todayGlucoseStats.minGlucose)}</p></div>
                <div className="border-l border-[#DDE3E7] pl-3"><p className="text-xs text-[#667085]">High</p><p className="mt-1 font-bold text-[#243C4E]">{Math.round(summary.todayGlucoseStats.maxGlucose)}</p></div>
              </div>
            )}
          </section>

          {/* Reading Status visualization */}
          <section className="rounded-[26px] border border-white/80 bg-gradient-to-br from-[#FFF9FB] to-[#F1ECFB] p-5 shadow-[0_14px_32px_-24px_rgba(136,104,166,.48)] xl:col-span-4">
            <div className="flex items-start justify-between"><div><p className="text-sm font-bold text-[#26384A]">Reading Status</p><p className="mt-1 text-xs text-[#64748B]">7-day distribution</p></div><BeakerIcon className="h-5 w-5 text-[#8868A6]" /></div>
            {analytics?.statusDistribution?.length ? (
              <>
                <div className="mx-auto mt-2 h-[180px] max-w-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={analytics.statusDistribution.map((item) => ({ name: item._id.replace('_', ' '), value: item.count }))} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3} stroke="none">
                        {analytics.statusDistribution.map((item) => <Cell key={item._id} fill={item._id === 'normal' ? '#91C9A8' : item._id === 'low' || item._id === 'very_low' ? '#F4C96B' : '#F08FA6'} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {analytics.statusDistribution.map((item) => <div key={item._id} className="rounded-xl bg-white/55 px-3 py-2"><p className="text-[10px] font-bold capitalize text-[#64748B]">{item._id.replace('_', ' ')}</p><p className="mt-0.5 text-sm font-extrabold text-[#26384A]">{item.count}</p></div>)}
                </div>
              </>
            ) : <div className="flex h-[220px] items-center justify-center text-center text-xs font-bold text-[#64748B]">No readings in this period</div>}
          </section>
        </div>

        {/* Timeline and actions */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <section className="rounded-[26px] border border-white bg-white p-5 shadow-[0_12px_34px_-24px_rgba(36,60,78,0.35)] xl:col-span-8 sm:p-6">
            <div className="mb-5 flex items-center justify-between"><div><h2 className="text-base font-bold text-[#243C4E]">Today’s health timeline</h2><p className="mt-1 text-xs text-[#667085]">Chronological health records</p></div><CalendarDaysIcon className="h-5 w-5 text-[#667085]" /></div>
            {timeline.length === 0 ? (
              <div className="relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-[22px] border border-[#E8DDF7] bg-gradient-to-br from-[#FFF1F6] via-white to-[#DDEDF6] px-6 text-center">
                <div className="absolute -left-8 -bottom-10 h-24 w-24 rounded-full bg-[#F8C8DC]/35" />
                <div className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#DDEDF6]/50" />
                <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#294D63] shadow-[0_12px_24px_-16px_rgba(41,77,99,0.5)]">
                  <ClockIcon className="h-6 w-6" />
                </div>
                <p className="relative mt-3 font-bold text-[#243C4E]">A fresh day is waiting</p>
                <p className="relative mt-1 max-w-sm text-xs text-[#667085]">Add a glucose reading or log a meal, medication, or activity to start your timeline.</p>
                <button onClick={() => navigate('/glucose')} className="relative mt-4 rounded-xl bg-[#294D63] px-4 py-2.5 text-xs font-bold text-white shadow-[0_12px_22px_-16px_rgba(41,77,99,0.8)]">Add first record</button>
              </div>
            ) : (
              <div className="space-y-1">
                {timeline.slice(0, 8).map((item) => (
                  <div key={item.id} className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-[#F5F7F9]">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${timelineColors[item.kind]}`}>{timelineIcon(item.kind)}</div>
                    <div className="min-w-0 flex-1"><p className="text-sm font-bold text-[#243C4E]">{item.title}</p><p className="mt-0.5 truncate text-xs text-[#667085]">{item.detail}</p></div>
                    <time className="text-xs font-semibold text-[#667085]">{format(item.time, 'h:mm a')}</time>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[26px] border border-white bg-white p-5 shadow-[0_12px_34px_-24px_rgba(36,60,78,0.35)] xl:col-span-4 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-[#243C4E]">Quick actions</h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => (
                <button key={action.label} onClick={() => navigate(action.to)} className="group flex min-h-32 flex-col items-start justify-between rounded-[20px] border border-transparent bg-[#F5F7F9] p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:border-[#E1E7EA] hover:shadow-[0_12px_24px_-18px_rgba(36,60,78,0.5)]">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${action.color} text-[#294D63]`}><action.icon className="h-5 w-5" /></div>
                  <div><p className="text-sm font-bold text-[#243C4E]">{action.label}</p><p className="mt-1 text-[11px] text-[#667085]">{action.detail}</p></div>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-[26px] border border-white bg-white p-5 shadow-[0_12px_34px_-24px_rgba(36,60,78,0.35)] xl:col-span-4 sm:p-6">
            <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-bold text-[#243C4E]">Recent notifications</h3><button onClick={() => navigate('/notifications')} className="text-[11px] font-bold text-[#72505E]">View all</button></div>
            {recentNotifications.length > 0 ? (
              <div className="space-y-2">
                {recentNotifications.slice(0, 3).map((notification) => (
                  <button key={notification._id} onClick={() => navigate('/notifications')} className="flex w-full items-start gap-2 rounded-xl bg-[#FFF1F6]/70 px-3 py-2 text-left">
                    <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${notification.isRead ? 'bg-[#C6CFD5]' : 'bg-[#A86F86]'}`} />
                    <span className="min-w-0"><span className="block truncate text-xs font-bold text-[#243C4E]">{notification.title}</span><span className="mt-0.5 block truncate text-[10px] text-[#667085]">{notification.message.replace('[Synthetic demonstration data]', '')}</span></span>
                  </button>
                ))}
              </div>
            ) : <p className="rounded-xl bg-[#F5F7F9] px-3 py-4 text-center text-xs text-[#667085]">No recent notifications</p>}
          </section>
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;

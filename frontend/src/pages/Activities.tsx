import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ActivityChart from '../components/charts/ActivityChart';
import activityService, { ActivityInput } from '../services/activityService';
import { Activity } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { PlusIcon, PencilIcon, TrashIcon, HeartIcon } from '@heroicons/react/24/outline';

const COMMON_ACTIVITIES = [
  'Walking', 'Running', 'Cycling', 'Swimming', 'Yoga', 'Gym', 'Dancing',
  'Hiking', 'Tennis', 'Basketball', 'Football', 'Strength Training',
];

const intensityConfig: Record<string, { label: string; color: string }> = {
  light: { label: 'Light', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  moderate: { label: 'Moderate', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' },
  vigorous: { label: 'Vigorous', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
};

const Activities: React.FC = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<ActivityInput>({
    defaultValues: { durationUnit: 'minutes', intensity: 'moderate' },
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [activitiesRes, analyticsRes] = await Promise.all([
        activityService.getAll({ limit: 20 }),
        activityService.getAnalytics('7d'),
      ]);
      if (activitiesRes.success) setActivities(activitiesRes.data || []);
      if (analyticsRes.success) setAnalytics(analyticsRes.data);
    } catch {
      // The API interceptor already shows a toast for failed requests
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAddModal = () => {
    setEditingActivity(null);
    reset({
      activityDate: new Date().toISOString().slice(0, 16),
      durationUnit: 'minutes',
      intensity: 'moderate',
      caloriesBurned: undefined,
    });
    setModalOpen(true);
  };

  const openEditModal = (activity: Activity) => {
    setEditingActivity(activity);
    reset({
      activityType: activity.activityType,
      activityDate: activity.activityDate.slice(0, 16),
      duration: activity.duration,
      durationUnit: activity.durationUnit,
      caloriesBurned: activity.caloriesBurned,
      intensity: activity.intensity,
      heartRateAvg: activity.heartRateAvg,
      distanceKm: activity.distanceKm,
      steps: activity.steps,
      notes: activity.notes,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this activity?')) return;
    try {
      await activityService.delete(id);
      toast.success('Activity deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete activity');
    }
  };

  const onSubmit = async (data: ActivityInput) => {
    setSubmitting(true);
    try {
      if (editingActivity) {
        await activityService.update(editingActivity._id, data);
        toast.success('Activity updated');
      } else {
        await activityService.add(data);
        toast.success('Activity logged');
      }
      setModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save activity');
    } finally {
      setSubmitting(false);
    }
  };

  const stats = analytics?.totalStats;

  return (
    <Layout pageTitle="Activities">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Activity Tracker</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Log your physical activities</p>
        </div>
        <Button leftIcon={<PlusIcon className="w-4 h-4" />} onClick={openAddModal}>
          Log Activity
        </Button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Activities', value: stats.totalActivities },
            { label: 'Total Duration', value: `${Math.round(stats.totalDuration)} min` },
            { label: 'Calories Burned', value: `${Math.round(stats.totalCalories)} cal` },
            { label: 'Avg Duration', value: `${Math.round(stats.avgDuration)} min` },
          ].map((s) => (
            <Card key={s.label} padding="sm" className="text-center bg-gradient-to-br from-[#F7FBF9] to-[#E5F1EB] border-[#E5F1EB]">
              <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{s.value}</p>
            </Card>
          ))}
        </div>
      )}

      {/* Chart */}
      <Card className="mb-6" padding="md">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Activity Trend (7 days)</h3>
        <ActivityChart
          data={analytics?.dailyActivity?.map((d: any) => ({
            date: d.date,
            totalDuration: d.totalDuration,
            totalCalories: d.totalCalories,
            activityCount: d.activityCount,
          })) || []}
        />
      </Card>

      {/* Activity List */}
      {loading ? (
        <LoadingSpinner text="Loading activities..." />
      ) : activities.length === 0 ? (
        <Card className="relative overflow-hidden text-center py-16 bg-gradient-to-br from-[#F7FBF9] via-white to-[#E5F1EB]">
          <div className="absolute -left-10 -bottom-10 h-28 w-28 rounded-full bg-[#E5F1EB]" />
          <HeartIcon className="relative w-16 h-16 text-[#416654] mx-auto mb-4" />
          <h3 className="relative text-lg font-bold text-gray-900 dark:text-white mb-2">Start with a little movement</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">Log your first activity today!</p>
          <Button onClick={openAddModal} leftIcon={<PlusIcon className="w-4 h-4" />} className="mt-4">
            Log activity
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activities.map((activity) => {
            const intensity = intensityConfig[activity.intensity];
            return (
              <Card key={activity._id}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{activity.activityType}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {format(new Date(activity.activityDate), 'MMM d, yyyy HH:mm')}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEditModal(activity)} className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg transition-colors">
                      <PencilIcon className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(activity._id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors">
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${intensity?.color}`}>
                    {intensity?.label}
                  </span>
                  <span className="text-xs bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 px-2.5 py-1 rounded-full font-medium">
                    {activity.duration} {activity.durationUnit}
                  </span>
                  {activity.caloriesBurned > 0 && (
                    <span className="text-xs bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300 px-2.5 py-1 rounded-full font-medium">
                      {activity.caloriesBurned} cal
                    </span>
                  )}
                </div>

                {(activity.heartRateAvg || activity.distanceKm || activity.steps) && (
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-100 dark:border-gray-700 text-center text-xs">
                    {activity.heartRateAvg && (
                      <div>
                        <p className="font-bold text-red-600">{activity.heartRateAvg}</p>
                        <p className="text-gray-500">HR avg</p>
                      </div>
                    )}
                    {activity.distanceKm && (
                      <div>
                        <p className="font-bold text-primary-600">{activity.distanceKm}km</p>
                        <p className="text-gray-500">Distance</p>
                      </div>
                    )}
                    {activity.steps && (
                      <div>
                        <p className="font-bold text-green-600">{activity.steps}</p>
                        <p className="text-gray-500">Steps</p>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingActivity ? 'Edit Activity' : 'Log Activity'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button form="activity-form" type="submit" isLoading={submitting}>
              {editingActivity ? 'Update' : 'Log Activity'}
            </Button>
          </>
        }
      >
        <form id="activity-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
              Activity Type <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {COMMON_ACTIVITIES.slice(0, 8).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setValue('activityType', a)}
                  className="px-3 py-1 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-primary-100 hover:text-primary-700 dark:hover:bg-primary-900/30 dark:hover:text-primary-300 rounded-lg transition-colors"
                >
                  {a}
                </button>
              ))}
            </div>
            <Input
              placeholder="Or type custom activity..."
              error={errors.activityType?.message}
              {...register('activityType', { required: 'Activity type is required' })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Duration"
              type="number"
              required
              error={errors.duration?.message}
              {...register('duration', { required: 'Duration is required', min: 1, valueAsNumber: true })}
            />
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">Unit</label>
              <select
                className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                {...register('durationUnit')}
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
              Intensity <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['light', 'moderate', 'vigorous'] as const).map((level) => (
                <label
                  key={level}
                  className={`flex items-center justify-center p-2 rounded-xl border-2 cursor-pointer transition-all text-sm font-medium ${
                    intensityConfig[level].color
                  }`}
                >
                  <input type="radio" value={level} className="sr-only" {...register('intensity')} />
                  {intensityConfig[level].label}
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Calories burned" type="number" {...register('caloriesBurned', { valueAsNumber: true, min: 0 })} />
            <Input label="Avg heart rate" type="number" {...register('heartRateAvg', { valueAsNumber: true, min: 30, max: 250 })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Distance (km)" type="number" step="0.1" {...register('distanceKm', { valueAsNumber: true, min: 0 })} />
            <Input label="Steps" type="number" {...register('steps', { valueAsNumber: true, min: 0 })} />
          </div>

          <Input label="Date & Time" type="datetime-local" {...register('activityDate')} />

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">Notes</label>
            <textarea
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              rows={2}
              {...register('notes')}
            />
          </div>
        </form>
      </Modal>
    </Layout>
  );
};

export default Activities;

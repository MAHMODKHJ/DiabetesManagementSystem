import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StatusBadge from '../components/common/StatusBadge';
import GlucoseChart from '../components/charts/GlucoseChart';
import glucoseService, { GlucoseReadingInput } from '../services/glucoseService';
import pushNotificationService from '../services/pushNotificationService';
import { GlucoseReading, GlucoseAnalytics } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  BeakerIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline';

type Period = '7d' | '30d' | '90d';

const GlucoseTracker: React.FC = () => {
  const [readings, setReadings] = useState<GlucoseReading[]>([]);
  const [analytics, setAnalytics] = useState<GlucoseAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState<GlucoseReading | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [period, setPeriod] = useState<Period>('7d');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<GlucoseReadingInput & { notes: string }>();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [readingsRes, analyticsRes] = await Promise.all([
        glucoseService.getAll({ page, limit: 15 }),
        glucoseService.getAnalytics(period),
      ]);
      if (readingsRes.success) {
        setReadings(readingsRes.data || []);
        setTotalPages(readingsRes.pagination?.pages || 1);
      }
      if (analyticsRes.success && analyticsRes.data) setAnalytics(analyticsRes.data);
    } catch {
      // The API interceptor already shows a toast for failed requests
    } finally {
      setLoading(false);
    }
  }, [page, period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAddModal = () => {
    setEditingReading(null);
    reset({
      glucoseValue: undefined,
      context: 'random',
      unit: 'mg/dL',
      measurementTime: new Date().toISOString().slice(0, 16),
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (reading: GlucoseReading) => {
    setEditingReading(reading);
    reset({
      glucoseValue: reading.glucoseValue,
      context: reading.context,
      unit: reading.unit,
      measurementTime: reading.measurementTime.slice(0, 16),
      notes: reading.notes || '',
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this reading?')) return;
    try {
      await glucoseService.delete(id);
      toast.success('Reading deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete reading');
    }
  };

  const onSubmit = async (data: any) => {
    setSubmitting(true);
    try {
      if (editingReading) {
        await glucoseService.update(editingReading._id, data);
        toast.success('Reading updated');
      } else {
        const res = await glucoseService.add(data);
        toast.success('Glucose reading added');
        // SRS 3.2.6 — send browser push notification for abnormal values
        const added = res.data as GlucoseReading | undefined;
        if (added?.status === 'high' || added?.status === 'very_high') {
          pushNotificationService.sendGlucoseHighAlert(added.glucoseValue, added.unit);
        } else if (added?.status === 'low' || added?.status === 'very_low') {
          pushNotificationService.sendGlucoseLowAlert(added.glucoseValue, added.unit);
        }
      }
      setModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save reading');
    } finally {
      setSubmitting(false);
    }
  };

  const statusColorMap: Record<string, string> = {
    very_low: 'text-red-600',
    low: 'text-yellow-600',
    normal: 'text-emerald-600',
    high: 'text-orange-600',
    very_high: 'text-red-700',
  };

  return (
    <Layout pageTitle="Glucose Tracker">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Blood Glucose</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Track and monitor your glucose levels</p>
        </div>
        <Button leftIcon={<PlusIcon className="w-4 h-4" />} onClick={openAddModal}>
          Add Reading
        </Button>
      </div>

      {/* Analytics Section */}
      {analytics?.overall && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Average', value: `${Math.round(analytics.overall.avgGlucose)}`, unit: 'mg/dL' },
            { label: 'Minimum', value: `${Math.round(analytics.overall.minGlucose)}`, unit: 'mg/dL' },
            { label: 'Maximum', value: `${Math.round(analytics.overall.maxGlucose)}`, unit: 'mg/dL' },
            { label: 'Total Readings', value: analytics.overall.totalReadings, unit: '' },
          ].map((stat) => (
            <Card key={stat.label} padding="sm" className="text-center bg-gradient-to-br from-[#F8FCFF] to-[#DDEDF6] border-[#DDEDF6] !shadow-[0_14px_32px_-26px_rgba(41,77,99,0.48)]">
              <p className="text-xs text-gray-500 dark:text-gray-400">{stat.label}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">
                {stat.value}
                {stat.unit && <span className="text-sm font-normal text-gray-500 ml-1">{stat.unit}</span>}
              </p>
            </Card>
          ))}
        </div>
      )}

      {/* Chart */}
      <Card className="mb-6" padding="md">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="font-semibold text-gray-900 dark:text-white">Glucose Trend</h3>
          <div className="flex gap-2">
            {(['7d', '30d', '90d'] as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  period === p
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <GlucoseChart
          data={analytics?.dailyAverages.map((d) => ({
            date: d.date,
            avgGlucose: Math.round(d.avgGlucose),
            minGlucose: Math.round(d.minGlucose),
            maxGlucose: Math.round(d.maxGlucose),
          })) || []}
        />
      </Card>

      {/* Readings Table */}
      <Card padding="none">
        <div className="p-4 sm:p-5 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h3 className="font-semibold text-gray-900 dark:text-white">Reading History</h3>
          <button onClick={fetchData} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <ArrowPathIcon className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading readings..." />
        ) : readings.length === 0 ? (
          <div className="relative overflow-hidden text-center py-12 rounded-[20px] mx-4 my-4 bg-gradient-to-br from-[#F8FCFF] to-[#DDEDF6]">
            <BeakerIcon className="relative w-12 h-12 text-[#557C96] mx-auto mb-3" />
            <p className="relative font-bold text-[#243C4E]">Your glucose story starts here</p>
            <p className="relative mt-1 text-sm text-[#667085]">Add your first reading to begin tracking.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50">
                    {['Date & Time', 'Glucose', 'Status', 'Context', 'Notes', 'Actions'].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {readings.map((reading) => (
                    <tr key={reading._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                        {format(new Date(reading.measurementTime), 'MMM d, HH:mm')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-base font-bold ${statusColorMap[reading.status] || 'text-gray-900 dark:text-white'}`}>
                          {reading.glucoseValue}
                        </span>
                        <span className="text-xs text-gray-500 ml-1">{reading.unit}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={reading.status} />
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400 capitalize">
                        {reading.context.replace('_', ' ')}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 max-w-[150px] truncate">
                        {reading.notes || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditModal(reading)}
                            className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                          >
                            <PencilIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(reading._id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 p-4 border-t border-gray-100 dark:border-gray-700">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingReading ? 'Edit Glucose Reading' : 'Add Glucose Reading'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button form="glucose-form" type="submit" isLoading={submitting}>
              {editingReading ? 'Update' : 'Save Reading'}
            </Button>
          </>
        }
      >
        <form id="glucose-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Glucose Value"
              type="number"
              step="0.1"
              placeholder="e.g. 120"
              required
              error={errors.glucoseValue?.message}
              {...register('glucoseValue', {
                required: 'Glucose value is required',
                min: { value: 20, message: 'Too low' },
                max: { value: 600, message: 'Too high' },
                valueAsNumber: true,
              })}
            />
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                Unit <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                {...register('unit')}
              >
                <option value="mg/dL">mg/dL</option>
                <option value="mmol/L">mmol/L</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
              Context <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              {...register('context', { required: true })}
            >
              <option value="fasting">Fasting</option>
              <option value="before_meal">Before Meal</option>
              <option value="after_meal">After Meal</option>
              <option value="bedtime">Bedtime</option>
              <option value="random">Random</option>
              <option value="exercise">Exercise</option>
            </select>
          </div>

          <Input
            label="Measurement Time"
            type="datetime-local"
            required
            {...register('measurementTime', { required: true })}
          />

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">Notes</label>
            <textarea
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              rows={3}
              placeholder="Optional notes..."
              {...register('notes')}
            />
          </div>
        </form>
      </Modal>
    </Layout>
  );
};

export default GlucoseTracker;

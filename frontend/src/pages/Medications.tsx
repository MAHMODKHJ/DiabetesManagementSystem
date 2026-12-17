import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import medicationService, { MedicationInput } from '../services/medicationService';
import { Medication } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  ClockIcon,
  ClipboardDocumentListIcon,
} from '@heroicons/react/24/outline';

const frequencyLabel: Record<string, string> = {
  once_daily: 'Once daily',
  twice_daily: 'Twice daily',
  three_times_daily: '3x daily',
  four_times_daily: '4x daily',
  as_needed: 'As needed',
  weekly: 'Weekly',
};

const Medications: React.FC = () => {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [intakeTimes, setIntakeTimes] = useState<string[]>(['08:00']);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<MedicationInput>();
  const frequency = watch('frequency');

  const fetchMedications = useCallback(async () => {
    try {
      setLoading(true);
      const res = await medicationService.getAll();
      if (res.success) setMedications(res.data || []);
    } catch {
      // The API interceptor already shows a toast for failed requests
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMedications(); }, [fetchMedications]);

  const openAddModal = () => {
    setEditingMed(null);
    setIntakeTimes(['08:00']);
    reset({
      frequency: 'once_daily',
      dosageUnit: 'mg',
      reminderEnabled: true,
      startDate: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  };

  const openEditModal = (med: Medication) => {
    setEditingMed(med);
    setIntakeTimes(med.intakeTimes);
    reset({
      medicationName: med.medicationName,
      dosage: med.dosage,
      dosageUnit: med.dosageUnit,
      frequency: med.frequency,
      intakeTimes: med.intakeTimes,
      prescribedBy: med.prescribedBy,
      instructions: med.instructions,
      reminderEnabled: med.reminderEnabled,
      startDate: med.startDate?.slice(0, 10),
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this medication?')) return;
    try {
      await medicationService.delete(id);
      toast.success('Medication deleted');
      fetchMedications();
    } catch {
      toast.error('Failed to delete medication');
    }
  };

  const handleMarkTaken = async (id: string, taken: boolean) => {
    try {
      await medicationService.markTaken(id, { taken });
      toast.success(taken ? 'Medication marked as taken' : 'Medication marked as not taken');
      fetchMedications();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const onSubmit = async (data: MedicationInput) => {
    setSubmitting(true);
    try {
      // Empty date inputs send "", which would override the backend's default start date
      const payload = {
        ...data,
        intakeTimes,
        startDate: data.startDate || undefined,
        endDate: data.endDate || undefined,
      };
      if (editingMed) {
        await medicationService.update(editingMed._id, payload);
        toast.success('Medication updated');
      } else {
        await medicationService.add(payload);
        toast.success('Medication added');
      }
      setModalOpen(false);
      fetchMedications();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save medication');
    } finally {
      setSubmitting(false);
    }
  };

  const addIntakeTime = () => setIntakeTimes((prev) => [...prev, '12:00']);
  const removeIntakeTime = (idx: number) => setIntakeTimes((prev) => prev.filter((_, i) => i !== idx));
  const updateIntakeTime = (idx: number, val: string) => {
    setIntakeTimes((prev) => prev.map((t, i) => (i === idx ? val : t)));
  };

  const isTakenToday = (med: Medication) => {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayEnd = new Date(todayStart.getTime() + 86400000);
    return med.takenLog.some(
      (log) => new Date(log.date) >= todayStart && new Date(log.date) < todayEnd && log.taken
    );
  };

  return (
    <Layout pageTitle="Medications">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Medications</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Manage your medication schedule</p>
        </div>
        <Button leftIcon={<PlusIcon className="w-4 h-4" />} onClick={openAddModal}>
          Add Medication
        </Button>
      </div>

      {loading ? (
        <LoadingSpinner text="Loading medications..." />
      ) : medications.length === 0 ? (
        <Card className="relative overflow-hidden text-center py-16 bg-gradient-to-br from-[#FAF8FF] via-white to-[#EEEAFB]">
          <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#EEEAFB]" />
          <ClipboardDocumentListIcon className="relative w-16 h-16 text-[#75659A] mx-auto mb-4" />
          <h3 className="relative text-lg font-bold text-gray-900 dark:text-white mb-2">Build your medication plan</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">Start by adding your prescribed medications</p>
          <Button onClick={openAddModal} leftIcon={<PlusIcon className="w-4 h-4" />}>
            Add Medication
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {medications.map((med) => {
            const taken = isTakenToday(med);
            return (
              <Card key={med._id} className="relative overflow-hidden">
                <div className={`absolute top-0 left-0 w-1 h-full ${med.isActive ? 'bg-primary-500' : 'bg-gray-300'}`} />
                <div className="pl-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 dark:text-white truncate">{med.medicationName}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {med.dosage} {med.dosageUnit}
                      </p>
                    </div>
                    <div className="flex gap-1 ml-2">
                      <button
                        onClick={() => openEditModal(med)}
                        className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                      >
                        <PencilIcon className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(med._id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <ClockIcon className="w-4 h-4 flex-shrink-0" />
                      <span>{frequencyLabel[med.frequency]} · {med.intakeTimes.join(', ')}</span>
                    </div>
                    {med.prescribedBy && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Prescribed by: {med.prescribedBy}
                      </p>
                    )}
                    {med.instructions && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                        {med.instructions}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                    <span
                      className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                        med.isActive
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                      }`}
                    >
                      {med.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <Button
                      size="sm"
                      variant={taken ? 'success' : 'secondary'}
                      leftIcon={<CheckCircleIcon className="w-3.5 h-3.5" />}
                      onClick={() => handleMarkTaken(med._id, !taken)}
                    >
                      {taken ? 'Taken today' : 'Mark taken'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMed ? 'Edit Medication' : 'Add Medication'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button form="med-form" type="submit" isLoading={submitting}>
              {editingMed ? 'Update' : 'Add Medication'}
            </Button>
          </>
        }
      >
        <form id="med-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Medication name"
            placeholder="e.g. Metformin"
            required
            error={errors.medicationName?.message}
            {...register('medicationName', { required: 'Medication name is required' })}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Dosage"
              placeholder="e.g. 500"
              required
              error={errors.dosage?.message}
              {...register('dosage', { required: 'Dosage is required' })}
            />
            <Input
              label="Unit"
              placeholder="mg / mL / IU"
              {...register('dosageUnit')}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
              Frequency <span className="text-red-500">*</span>
            </label>
            <select
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
              {...register('frequency', { required: true })}
            >
              {Object.entries(frequencyLabel).map(([val, label]) => (
                <option key={val} value={val}>{label}</option>
              ))}
            </select>
          </div>

          {/* Intake Times */}
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
              Intake Times <span className="text-red-500">*</span>
            </label>
            {intakeTimes.map((time, idx) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input
                  type="time"
                  value={time}
                  onChange={(e) => updateIntakeTime(idx, e.target.value)}
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                {intakeTimes.length > 1 && (
                  <Button variant="ghost" size="sm" onClick={() => removeIntakeTime(idx)}>
                    ✕
                  </Button>
                )}
              </div>
            ))}
            <Button variant="ghost" size="sm" onClick={addIntakeTime} leftIcon={<PlusIcon className="w-3.5 h-3.5" />}>
              Add time
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Prescribed by"
              placeholder="Doctor's name"
              {...register('prescribedBy')}
            />
            <Input
              label="Start date"
              type="date"
              {...register('startDate')}
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
              Instructions
            </label>
            <textarea
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              rows={2}
              placeholder="e.g. Take with food"
              {...register('instructions')}
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 accent-primary-600"
              {...register('reminderEnabled')}
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Enable reminders</span>
          </label>
        </form>
      </Modal>
    </Layout>
  );
};

export default Medications;

import React, { useState, useEffect, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';
import MealChart from '../components/charts/MealChart';
import mealService, { MealInput } from '../services/mealService';
import { Meal } from '../types';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { PlusIcon, PencilIcon, TrashIcon, FireIcon } from '@heroicons/react/24/outline';

const mealTypeColors: Record<string, string> = {
  breakfast: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
  lunch: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  dinner: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  snack: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  other: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
};

const Meals: React.FC = () => {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<MealInput>({
    defaultValues: {
      mealType: 'breakfast',
      foodItems: [{ name: '', calories: undefined, carbohydrates: undefined, sugar: undefined }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'foodItems' });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [mealsRes, analyticsRes] = await Promise.all([
        mealService.getAll({ limit: 20 }),
        mealService.getAnalytics('7d'),
      ]);
      if (mealsRes.success) setMeals(mealsRes.data || []);
      if (analyticsRes.success) setAnalytics(analyticsRes.data);
    } catch {
      // The API interceptor already shows a toast for failed requests
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openAddModal = () => {
    setEditingMeal(null);
    reset({
      mealType: 'breakfast',
      mealTime: new Date().toISOString().slice(0, 16),
      foodItems: [{ name: '', calories: undefined, carbohydrates: undefined, sugar: undefined }],
    });
    setModalOpen(true);
  };

  const openEditModal = (meal: Meal) => {
    setEditingMeal(meal);
    reset({
      mealType: meal.mealType,
      mealTime: meal.mealTime.slice(0, 16),
      foodItems: meal.foodItems,
      notes: meal.notes,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this meal?')) return;
    try {
      await mealService.delete(id);
      toast.success('Meal deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete meal');
    }
  };

  const onSubmit = async (data: MealInput) => {
    setSubmitting(true);
    try {
      if (editingMeal) {
        await mealService.update(editingMeal._id, data);
        toast.success('Meal updated');
      } else {
        await mealService.add(data);
        toast.success('Meal logged');
      }
      setModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save meal');
    } finally {
      setSubmitting(false);
    }
  };

  // Build pie chart data from meal type distribution
  const mealTypeChartData = analytics?.mealTypeDistribution?.map((m: any) => ({
    name: m._id,
    value: m.count,
  })) || [];

  return (
    <Layout pageTitle="Meals">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Meal Tracking</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Log your meals and nutrition</p>
        </div>
        <Button leftIcon={<PlusIcon className="w-4 h-4" />} onClick={openAddModal}>
          Log Meal
        </Button>
      </div>

      {/* Analytics */}
      {analytics?.avgNutrition && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Meals (7d)', value: analytics.avgNutrition.totalMeals },
            { label: 'Avg Carbs/meal', value: `${Math.round(analytics.avgNutrition.avgCarbs || 0)}g` },
            { label: 'Avg Sugar/meal', value: `${Math.round(analytics.avgNutrition.avgSugar || 0)}g` },
            { label: 'Avg Calories/meal', value: `${Math.round(analytics.avgNutrition.avgCalories || 0)} kcal` },
          ].map((s) => (
            <Card key={s.label} padding="sm" className="text-center">
              <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
              <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{s.value}</p>
            </Card>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Meal type pie chart */}
        <Card padding="md">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Meal Distribution</h3>
          <MealChart data={mealTypeChartData} />
        </Card>

        {/* Daily nutrition trends */}
        <Card className="lg:col-span-2" padding="md">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Daily Nutrition (7 days)</h3>
          {analytics?.dailyNutrition?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-700">
                    {['Date', 'Meals', 'Carbs (g)', 'Sugar (g)', 'Calories'].map((h) => (
                      <th key={h} className="text-left pb-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                  {analytics.dailyNutrition.slice(-7).map((d: any, i: number) => (
                    <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="py-2 text-gray-700 dark:text-gray-300">{format(new Date(d.date), 'MMM d')}</td>
                      <td className="py-2 text-gray-700 dark:text-gray-300">{d.mealCount}</td>
                      <td className="py-2 font-medium text-orange-600">{Math.round(d.totalCarbs)}g</td>
                      <td className="py-2 font-medium text-pink-600">{Math.round(d.totalSugar)}g</td>
                      <td className="py-2 font-medium text-primary-600">{Math.round(d.totalCalories)} kcal</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-8">No data for the last 7 days</p>
          )}
        </Card>
      </div>

      {/* Meals List */}
      {loading ? (
        <LoadingSpinner text="Loading meals..." />
      ) : meals.length === 0 ? (
        <Card className="text-center py-16">
          <FireIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No meals logged yet</h3>
          <Button onClick={openAddModal} leftIcon={<PlusIcon className="w-4 h-4" />}>Log a meal</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {meals.map((meal) => (
            <Card key={meal._id}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${mealTypeColors[meal.mealType]}`}>
                    {meal.mealType}
                  </span>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {format(new Date(meal.mealTime), 'MMM d, HH:mm')}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEditModal(meal)} className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg transition-colors">
                    <PencilIcon className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(meal._id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors">
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Food items */}
              <div className="mb-3">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Foods</p>
                <div className="flex flex-wrap gap-1">
                  {meal.foodItems.slice(0, 4).map((item, i) => (
                    <span key={i} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded-lg">
                      {item.name}
                    </span>
                  ))}
                  {meal.foodItems.length > 4 && (
                    <span className="text-xs text-gray-500">+{meal.foodItems.length - 4} more</span>
                  )}
                </div>
              </div>

              {/* Nutrition summary */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-100 dark:border-gray-700 text-center">
                <div>
                  <p className="text-base font-bold text-orange-600">{meal.totalCarbohydrates}g</p>
                  <p className="text-xs text-gray-500">Carbs</p>
                </div>
                <div>
                  <p className="text-base font-bold text-pink-600">{meal.totalSugar}g</p>
                  <p className="text-xs text-gray-500">Sugar</p>
                </div>
                <div>
                  <p className="text-base font-bold text-primary-600">{meal.totalCalories}</p>
                  <p className="text-xs text-gray-500">kcal</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMeal ? 'Edit Meal' : 'Log Meal'}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button form="meal-form" type="submit" isLoading={submitting}>
              {editingMeal ? 'Update' : 'Log Meal'}
            </Button>
          </>
        }
      >
        <form id="meal-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                Meal Type <span className="text-red-500">*</span>
              </label>
              <select
                className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                {...register('mealType', { required: true })}
              >
                {['breakfast', 'lunch', 'dinner', 'snack', 'other'].map((t) => (
                  <option key={t} value={t} className="capitalize">{t}</option>
                ))}
              </select>
            </div>
            <Input
              label="Meal Time"
              type="datetime-local"
              {...register('mealTime')}
            />
          </div>

          {/* Food Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Food Items <span className="text-red-500">*</span>
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={<PlusIcon className="w-3.5 h-3.5" />}
                onClick={() => append({ name: '', calories: undefined, carbohydrates: undefined, sugar: undefined })}
              >
                Add food
              </Button>
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {fields.map((field, idx) => (
                <div key={field.id} className="grid grid-cols-5 gap-2 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                  <div className="col-span-5 sm:col-span-2">
                    <input
                      placeholder="Food name *"
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                      {...register(`foodItems.${idx}.name`, { required: true })}
                    />
                  </div>
                  <input
                    type="number"
                    placeholder="Carbs (g)"
                    className="col-span-2 sm:col-span-1 px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    {...register(`foodItems.${idx}.carbohydrates`, { valueAsNumber: true, min: 0 })}
                  />
                  <input
                    type="number"
                    placeholder="Cal"
                    className="col-span-2 sm:col-span-1 px-3 py-2 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    {...register(`foodItems.${idx}.calories`, { valueAsNumber: true, min: 0 })}
                  />
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(idx)}
                      className="text-red-400 hover:text-red-600 text-sm font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">Notes</label>
            <textarea
              className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
              rows={2}
              placeholder="Optional notes about the meal..."
              {...register('notes')}
            />
          </div>
        </form>
      </Modal>
    </Layout>
  );
};

export default Meals;

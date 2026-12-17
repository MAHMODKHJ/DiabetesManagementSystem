import React, { useCallback, useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { addDays, addWeeks, format, isSameDay, parseISO, startOfWeek, subWeeks } from 'date-fns';
import toast from 'react-hot-toast';
import {
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MoonIcon,
  PencilIcon,
  PlusIcon,
  ShoppingBagIcon,
  SparklesIcon,
  SunIcon,
  TrashIcon,
  CakeIcon,
  FireIcon,
} from '@heroicons/react/24/outline';
import Layout from '../components/layout/Layout';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Modal from '../components/common/Modal';
import mealService, { MealInput } from '../services/mealService';
import { Meal } from '../types';

const mealStyles: Record<string, { card: string; icon: string; iconType: React.FC<React.SVGProps<SVGSVGElement>> }> = {
  breakfast: { card: 'bg-gradient-to-br from-[#FFFDF4] to-[#FFF5D7]', icon: 'text-[#80642E]', iconType: SunIcon },
  lunch: { card: 'bg-gradient-to-br from-[#F7FCF9] to-[#E5F1EB]', icon: 'text-[#416654]', iconType: ShoppingBagIcon },
  snack: { card: 'bg-gradient-to-br from-[#FAF8FF] to-[#EEEAFB]', icon: 'text-[#75659A]', iconType: CakeIcon },
  dinner: { card: 'bg-gradient-to-br from-[#F5FBFF] to-[#DDEDF6]', icon: 'text-[#557C96]', iconType: MoonIcon },
  other: { card: 'bg-gradient-to-br from-[#FFF9FB] to-[#FFF1F6]', icon: 'text-[#72505E]', iconType: SparklesIcon },
};

const NutritionDiary: React.FC = () => {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekStart, setWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<MealInput>({
    defaultValues: { mealType: 'breakfast', foodItems: [{ name: '', calories: undefined, carbohydrates: undefined, sugar: undefined }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'foodItems' });

  const fetchMeals = useCallback(async () => {
    try {
      setLoading(true);
      const response = await mealService.getAll({ limit: 500 });
      if (response.success) setMeals(response.data || []);
    } catch {
      // Shared API interceptor handles request errors.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMeals(); }, [fetchMeals]);

  const openAddModal = () => {
    setEditingMeal(null);
    reset({ mealType: 'breakfast', mealTime: new Date().toISOString().slice(0, 16), foodItems: [{ name: '', calories: undefined, carbohydrates: undefined, sugar: undefined }] });
    setModalOpen(true);
  };

  const openEditModal = (meal: Meal) => {
    setEditingMeal(meal);
    reset({ mealType: meal.mealType, mealTime: meal.mealTime.slice(0, 16), foodItems: meal.foodItems, notes: meal.notes });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this meal?')) return;
    try {
      await mealService.delete(id);
      toast.success('Meal deleted');
      fetchMeals();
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
      fetchMeals();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to save meal');
    } finally {
      setSubmitting(false);
    }
  };

  const mealCalories = (meal: Meal) => meal.foodItems.length
    ? meal.foodItems.reduce((sum, item) => sum + (Number(item.calories) || 0), 0)
    : (Number(meal.totalCalories) || 0);
  const mealCarbs = (meal: Meal) => meal.foodItems.length
    ? meal.foodItems.reduce((sum, item) => sum + (Number(item.carbohydrates) || 0), 0)
    : (Number(meal.totalCarbohydrates) || 0);
  const mealSugar = (meal: Meal) => meal.foodItems.length
    ? meal.foodItems.reduce((sum, item) => sum + (Number(item.sugar) || 0), 0)
    : (Number(meal.totalSugar) || 0);

  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const selectedKey = format(selectedDate, 'yyyy-MM-dd');
  const selectedMeals = meals.filter((meal) => format(parseISO(meal.mealTime), 'yyyy-MM-dd') === selectedKey).sort((a, b) => parseISO(a.mealTime).getTime() - parseISO(b.mealTime).getTime());
  const totals = selectedMeals.reduce((sum, meal) => ({ calories: sum.calories + mealCalories(meal), carbs: sum.carbs + mealCarbs(meal), sugar: sum.sugar + mealSugar(meal) }), { calories: 0, carbs: 0, sugar: 0 });

  const grouped = meals.reduce<Record<string, Meal[]>>((result, meal) => {
    const key = format(parseISO(meal.mealTime), 'yyyy-MM-dd');
    result[key] = [...(result[key] || []), meal];
    return result;
  }, {});
  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));

  return (
    <Layout pageTitle="Nutrition">
      <div className="mb-5 flex items-center justify-between">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#8868A6]">Daily Nutrition</p><h2 className="mt-1 text-2xl font-extrabold text-[#26384A]">Nutrition Diary</h2></div>
        <Button leftIcon={<PlusIcon className="h-4 w-4" />} onClick={openAddModal}>Log Meal</Button>
      </div>

      <section className="mb-5 rounded-[26px] border border-white/80 bg-white/70 p-4 shadow-[0_16px_40px_-30px_rgba(76,67,105,.45)] backdrop-blur-xl">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => setWeekStart((date) => subWeeks(date, 1))} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F4FF] text-[#8868A6]" aria-label="Previous week"><ChevronLeftIcon className="h-5 w-5" /></button>
          <div className="flex items-center gap-2"><CalendarDaysIcon className="h-4 w-4 text-[#8868A6]" /><p className="text-sm font-extrabold text-[#26384A]">{format(weekStart, 'MMM d')} – {format(addDays(weekStart, 6), 'MMM d, yyyy')}</p></div>
          <div className="flex items-center gap-2"><button onClick={() => { setSelectedDate(new Date()); setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 })); }} className="rounded-xl bg-[#FBE4EF] px-3 py-2 text-xs font-bold text-[#8868A6]">Today</button><button onClick={() => setWeekStart((date) => addWeeks(date, 1))} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5FBFF] text-[#557C96]" aria-label="Next week"><ChevronRightIcon className="h-5 w-5" /></button></div>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const active = isSameDay(day, selectedDate);
            const count = meals.filter((meal) => format(parseISO(meal.mealTime), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd')).length;
            return (
              <button key={day.toISOString()} onClick={() => setSelectedDate(day)} className={`min-h-[76px] rounded-[18px] border px-1 py-2 text-center transition-all ${active ? 'border-[#DCCFF8] bg-[#EEEAFB]' : 'border-white/60 bg-white/50 hover:-translate-y-0.5'}`}>
                <p className="text-[10px] font-extrabold uppercase text-[#64748B]">{format(day, 'EEE')}</p><p className={`mt-1 text-lg font-extrabold ${active ? 'text-[#8868A6]' : 'text-[#26384A]'}`}>{format(day, 'd')}</p><p className="mt-1 text-[9px] font-bold text-[#64748B]">{count ? `${count} meal${count > 1 ? 's' : ''}` : '—'}</p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Calories', value: Math.round(totals.calories), unit: 'kcal', card: 'bg-gradient-to-br from-[#FFFDF4] to-[#FFF5D7]' },
          { label: 'Carbohydrates', value: Math.round(totals.carbs), unit: 'g', card: 'bg-gradient-to-br from-[#FFF9FB] to-[#FBE4EF]' },
          { label: 'Sugar', value: Math.round(totals.sugar), unit: 'g', card: 'bg-gradient-to-br from-[#FAF8FF] to-[#EEEAFB]' },
          { label: 'Meals', value: selectedMeals.length, unit: 'recorded', card: 'bg-gradient-to-br from-[#F5FBFF] to-[#DDEDF6]' },
        ].map((stat) => (
          <div key={stat.label} className={`rounded-[20px] p-4 ${stat.card}`}><p className="text-xs font-bold text-[#64748B]">{stat.label}</p><p className="mt-1 text-2xl font-extrabold text-[#26384A]">{stat.value} <span className="text-xs font-bold text-[#64748B]">{stat.unit}</span></p></div>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner text="Loading nutrition diary..." />
      ) : meals.length === 0 ? (
        <div className="rounded-[26px] border border-[#FFF5D7] bg-gradient-to-br from-[#FFFDF4] via-white to-[#FFF5D7] px-6 py-12 text-center"><FireIcon className="mx-auto mb-3 h-12 w-12 text-[#9A8040]" /><h3 className="text-lg font-extrabold text-[#26384A]">No meals recorded yet</h3><p className="mt-1 text-sm text-[#64748B]">Log your first meal to start the diary.</p><Button className="mt-4" onClick={openAddModal} leftIcon={<PlusIcon className="h-4 w-4" />}>Log a meal</Button></div>
      ) : (
        <div className="space-y-3">
          {dates.map((dateKey) => {
            const date = parseISO(`${dateKey}T12:00:00`);
            const dayMeals = [...grouped[dateKey]].sort((a, b) => parseISO(a.mealTime).getTime() - parseISO(b.mealTime).getTime());
            const isToday = dateKey === todayKey;
            const isOpen = isToday ? expandedDays[dateKey] !== false : expandedDays[dateKey] === true;
            const dayCalories = dayMeals.reduce((sum, meal) => sum + mealCalories(meal), 0);
            return (
              <section key={dateKey} className="overflow-hidden rounded-[24px] border border-white/80 bg-white/55 backdrop-blur-xl">
                <button onClick={() => setExpandedDays((current) => ({ ...current, [dateKey]: !isOpen }))} className="flex w-full items-center justify-between px-4 py-3 text-left sm:px-5">
                  <div><p className="text-sm font-extrabold text-[#26384A]">{isToday ? 'Today' : format(date, 'EEEE')} <span className="ml-1 text-xs font-bold text-[#64748B]">· {format(date, 'MMMM d, yyyy')}</span></p><p className="mt-0.5 text-[11px] font-bold text-[#8868A6]">{dayMeals.length} meal{dayMeals.length !== 1 ? 's' : ''} · {Math.round(dayCalories)} kcal</p></div>
                  <ChevronDownIcon className={`h-5 w-5 text-[#64748B] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="grid grid-cols-1 gap-3 px-3 pb-3 md:grid-cols-2 sm:px-4">
                    {dayMeals.map((meal) => {
                      const style = mealStyles[meal.mealType] || mealStyles.other;
                      const Icon = style.iconType;
                      return (
                        <article key={meal._id} className={`rounded-[20px] p-4 ${style.card}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/75 ${style.icon}`}><Icon className="h-5 w-5" /></span><div><p className="text-sm font-extrabold capitalize text-[#26384A]">{meal.mealType}</p><p className="mt-0.5 text-xs font-bold text-[#64748B]">{format(parseISO(meal.mealTime), 'h:mm a')}</p></div></div>
                            <div className="flex gap-1"><button onClick={() => openEditModal(meal)} className="rounded-lg p-1.5 text-[#64748B] hover:bg-white/70" aria-label="Edit meal"><PencilIcon className="h-4 w-4" /></button><button onClick={() => handleDelete(meal._id)} className="rounded-lg p-1.5 text-[#A86F86] hover:bg-white/70" aria-label="Delete meal"><TrashIcon className="h-4 w-4" /></button></div>
                          </div>
                          <p className="mt-3 truncate text-sm font-bold text-[#26384A]">{meal.foodItems.map((item) => item.name).filter(Boolean).join(', ') || 'Meal entry'}</p>
                          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/70 pt-3 text-center"><div><p className="text-base font-extrabold text-[#26384A]">{Math.round(mealCalories(meal))}</p><p className="text-[10px] font-bold text-[#64748B]">kcal</p></div><div><p className="text-base font-extrabold text-[#26384A]">{Math.round(mealCarbs(meal))}g</p><p className="text-[10px] font-bold text-[#64748B]">carbs</p></div><div><p className="text-base font-extrabold text-[#26384A]">{Math.round(mealSugar(meal))}g</p><p className="text-[10px] font-bold text-[#64748B]">sugar</p></div></div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingMeal ? 'Edit Meal' : 'Log Meal'} size="xl" footer={<><Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button><Button form="meal-form" type="submit" isLoading={submitting}>{editingMeal ? 'Update' : 'Log Meal'}</Button></>}>
        <form id="meal-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><div><label className="mb-1 block text-sm font-medium text-[#64748B]">Meal Type</label><select className="w-full rounded-xl border border-[#D0D5DD] px-3 py-2.5 text-sm" {...register('mealType', { required: true })}>{['breakfast','lunch','dinner','snack','other'].map((type) => <option key={type} value={type}>{type}</option>)}</select></div><Input label="Meal Time" type="datetime-local" {...register('mealTime')} /></div>
          <div><div className="mb-2 flex items-center justify-between"><label className="text-sm font-medium text-[#64748B]">Food Items</label><Button type="button" variant="ghost" size="sm" leftIcon={<PlusIcon className="h-3.5 w-3.5" />} onClick={() => append({ name: '', calories: undefined, carbohydrates: undefined, sugar: undefined })}>Add food</Button></div><div className="max-h-64 space-y-3 overflow-y-auto pr-1">{fields.map((field, index) => <div key={field.id} className="grid grid-cols-5 gap-2 rounded-xl bg-[#F5F7F9] p-3"><input placeholder="Food name *" className="col-span-5 rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm sm:col-span-2" {...register(`foodItems.${index}.name`, { required: true })} /><input type="number" placeholder="Carbs (g)" className="col-span-2 rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm sm:col-span-1" {...register(`foodItems.${index}.carbohydrates`, { valueAsNumber: true, min: 0 })} /><input type="number" placeholder="Calories" className="col-span-2 rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm sm:col-span-1" {...register(`foodItems.${index}.calories`, { valueAsNumber: true, min: 0 })} /><input type="number" placeholder="Sugar (g)" className="col-span-2 rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm sm:col-span-1" {...register(`foodItems.${index}.sugar`, { valueAsNumber: true, min: 0 })} />{fields.length > 1 && <button type="button" onClick={() => remove(index)} className="text-sm font-bold text-[#A86F86]">✕</button>}</div>)}</div></div>
          <div><label className="mb-1 block text-sm font-medium text-[#64748B]">Notes</label><textarea className="w-full resize-none rounded-xl border border-[#D0D5DD] px-3 py-2.5 text-sm" rows={2} placeholder="Optional notes about the meal..." {...register('notes')} /></div>
        </form>
      </Modal>
    </Layout>
  );
};

export default NutritionDiary;

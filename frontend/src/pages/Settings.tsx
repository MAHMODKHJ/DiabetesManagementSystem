import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import authService from '../services/authService';
import toast from 'react-hot-toast';
import {
  SunIcon,
  MoonIcon,
  BellIcon,
  BeakerIcon,
  ShieldCheckIcon,
  UserCircleIcon,
  LanguageIcon,
} from '@heroicons/react/24/outline';

const Settings: React.FC = () => {
  const { user, updateUser } = useAuth();
  const { theme, toggleTheme, fontSize, setFontSize } = useTheme();
  const [savingSettings, setSavingSettings] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: {
      glucoseUnit: user?.settings?.glucoseUnit || 'mg/dL',
      language: user?.settings?.language || 'en',
      targetGlucoseMin: user?.targetGlucoseMin || 70,
      targetGlucoseMax: user?.targetGlucoseMax || 180,
      notifyGlucoseAlerts: user?.notificationPreferences?.glucoseAlerts ?? true,
      notifyMedicationReminders: user?.notificationPreferences?.medicationReminders ?? true,
    },
  });

  const onSubmit = async (data: any) => {
    setSavingSettings(true);
    try {
      const [settingsRes, profileRes] = await Promise.all([
        authService.updateSettings({
          settings: {
            glucoseUnit: data.glucoseUnit as 'mg/dL' | 'mmol/L',
            language: data.language,
            theme: theme,
            fontSize: fontSize,
          },
          notificationPreferences: {
            emailNotifications: user?.notificationPreferences?.emailNotifications ?? true,
            glucoseAlerts: data.notifyGlucoseAlerts,
            medicationReminders: data.notifyMedicationReminders,
            weeklyReports: user?.notificationPreferences?.weeklyReports ?? true,
          },
        }),
        authService.updateProfile({
          targetGlucoseMin: Number(data.targetGlucoseMin),
          targetGlucoseMax: Number(data.targetGlucoseMax),
        }),
      ]);
      const updated = profileRes.data || settingsRes.data;
      if ((settingsRes.success || profileRes.success) && updated) {
        updateUser(updated);
        toast.success('Settings saved');
      }
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  if (!user) return <Layout pageTitle="Settings"><LoadingSpinner /></Layout>;

  return (
    <Layout pageTitle="Settings">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Settings</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Manage your app preferences</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
        {/* Appearance */}
        <Card padding="md">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-xl">
              <SunIcon className="w-5 h-5 text-primary-600" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">Appearance</h3>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-white">Dark Mode</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Switch between light and dark theme</p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                theme === 'dark' ? 'bg-primary-600' : 'bg-gray-300'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform flex items-center justify-center ${
                  theme === 'dark' ? 'translate-x-6' : ''
                }`}
              >
                {theme === 'dark' ? (
                  <MoonIcon className="w-3 h-3 text-primary-600" />
                ) : (
                  <SunIcon className="w-3 h-3 text-gray-400" />
                )}
              </span>
            </button>
          </div>

          {/* Font Size */}
          <div className="mt-4">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-2">
              Font Size
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['small', 'normal', 'large', 'xlarge'] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setFontSize(size)}
                  className={`py-2 rounded-xl text-sm font-medium border transition-colors capitalize ${
                    fontSize === size
                      ? 'bg-primary-600 text-white border-primary-600'
                      : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:border-primary-400'
                  }`}
                >
                  {size === 'small' ? 'A' : size === 'normal' ? 'A' : size === 'large' ? 'A' : 'A'}
                  <span className="block text-xs mt-0.5 capitalize">{size}</span>
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Glucose Settings */}
        <Card padding="md">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <BeakerIcon className="w-5 h-5 text-blue-600" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">Glucose Settings</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                Glucose Unit
              </label>
              <select
                className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                {...register('glucoseUnit')}
              >
                <option value="mg/dL">mg/dL</option>
                <option value="mmol/L">mmol/L</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Target Min (mg/dL)"
                type="number"
                error={errors.targetGlucoseMin?.message}
                {...register('targetGlucoseMin', { min: { value: 50, message: 'Min 50' }, max: { value: 150, message: 'Max 150' }, valueAsNumber: true })}
              />
              <Input
                label="Target Max (mg/dL)"
                type="number"
                error={errors.targetGlucoseMax?.message}
                {...register('targetGlucoseMax', { min: { value: 100, message: 'Min 100' }, max: { value: 300, message: 'Max 300' }, valueAsNumber: true })}
              />
            </div>
          </div>
        </Card>

        {/* Notifications */}
        <Card padding="md">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl">
              <BellIcon className="w-5 h-5 text-yellow-600" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">Notifications</h3>
          </div>

          <div className="space-y-3">
            {[
              { key: 'notifyGlucoseAlerts', label: 'Glucose alerts', desc: 'Get notified when glucose is outside target range' },
              { key: 'notifyMedicationReminders', label: 'Medication reminders', desc: 'Reminders to take your medications' },
            ].map(({ key, label, desc }) => (
              <label key={key} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-white">{label}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{desc}</p>
                </div>
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-primary-600"
                  {...register(key as any)}
                />
              </label>
            ))}
          </div>
        </Card>

        {/* Language */}
        <Card padding="md">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <LanguageIcon className="w-5 h-5 text-green-600" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-white">Language</h3>
          </div>
          <select
            className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
            {...register('language')}
          >
            <option value="en">English</option>
            <option value="he">עברית (Hebrew)</option>
            <option value="ar">العربية (Arabic)</option>
            <option value="fr">Français (French)</option>
            <option value="es">Español (Spanish)</option>
          </select>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" isLoading={savingSettings}>
            Save Settings
          </Button>
        </div>
      </form>
    </Layout>
  );
};

export default Settings;

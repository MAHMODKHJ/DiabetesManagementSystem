import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import Layout from '../components/layout/Layout';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../context/AuthContext';
import authService from '../services/authService';
import toast from 'react-hot-toast';
import { UserCircleIcon, LockClosedIcon, ShareIcon } from '@heroicons/react/24/outline';

const DIABETES_TYPES = ['Type 1', 'Type 2', 'Gestational', 'LADA', 'MODY', 'Pre-diabetes', 'Other'];

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState<'info' | 'password' | 'share'>('info');
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingShare, setSavingShare] = useState(false);

  const { register: regInfo, handleSubmit: handleInfo, formState: { errors: infoErrors } } = useForm({
    defaultValues: {
      name: user?.name || '',
      phone: user?.phone || '',
      dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '',
      diabetesType: user?.diabetesType || '',
    },
  });

  const { register: regPw, handleSubmit: handlePw, watch: watchPw, reset: resetPw, formState: { errors: pwErrors } } = useForm<{ currentPassword: string; newPassword: string; confirmPassword: string }>();

  const { register: regShare, handleSubmit: handleShare, reset: resetShare, formState: { errors: shareErrors } } = useForm<{ email: string }>();

  const onInfoSubmit = async (data: any) => {
    setSavingInfo(true);
    try {
      const res = await authService.updateProfile(data);
      if (res.success && res.data) { updateUser(res.data); toast.success('Profile updated'); }
    } catch { toast.error('Failed to update profile'); }
    finally { setSavingInfo(false); }
  };

  const onPasswordSubmit = async (data: { currentPassword: string; newPassword: string; confirmPassword: string }) => {
    setSavingPassword(true);
    try {
      await authService.changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success('Password changed');
      resetPw();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to change password');
    } finally { setSavingPassword(false); }
  };

  const onShareSubmit = async (data: { email: string }) => {
    setSavingShare(true);
    try {
      await authService.shareWith(data.email);
      toast.success(`Data shared with ${data.email}`);
      resetShare();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to share data');
    } finally { setSavingShare(false); }
  };

  const newPassword = watchPw('newPassword');

  return (
    <Layout pageTitle="Profile">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Profile</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Manage your account information</p>
      </div>

      {/* Avatar Card */}
      <Card className="mb-6" padding="md">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white text-lg">{user?.name}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email}</p>
            <span className="inline-block mt-1 px-2.5 py-0.5 text-xs font-medium rounded-full bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300 capitalize">
              {user?.role}
            </span>
          </div>
        </div>
      </Card>

      {/* Tab Bar */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-700 rounded-xl mb-6 w-fit">
        {([
          { key: 'info', label: 'Profile Info', icon: UserCircleIcon },
          { key: 'password', label: 'Password', icon: LockClosedIcon },
          { key: 'share', label: 'Share Data', icon: ShareIcon },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === key
                ? 'bg-white dark:bg-gray-800 text-primary-600 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="max-w-2xl">
        {/* Profile Info Tab */}
        {tab === 'info' && (
          <Card padding="md">
            <form onSubmit={handleInfo(onInfoSubmit)} className="space-y-4">
              <Input
                label="Full Name"
                required
                error={infoErrors.name?.message}
                {...regInfo('name', { required: 'Name is required' })}
              />
              <Input label="Phone Number" type="tel" {...regInfo('phone')} />
              <Input label="Date of Birth" type="date" {...regInfo('dateOfBirth')} />

              {user?.role === 'patient' && (
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 block mb-1">
                    Diabetes Type
                  </label>
                  <select
                    className="w-full px-3 py-2.5 text-sm bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                    {...regInfo('diabetesType')}
                  >
                    <option value="">Select type...</option>
                    {DIABETES_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button type="submit" isLoading={savingInfo}>Save Changes</Button>
              </div>
            </form>
          </Card>
        )}

        {/* Password Tab */}
        {tab === 'password' && (
          <Card padding="md">
            <form onSubmit={handlePw(onPasswordSubmit)} className="space-y-4">
              <Input
                label="Current Password"
                type="password"
                required
                error={pwErrors.currentPassword?.message}
                {...regPw('currentPassword', { required: 'Current password is required' })}
              />
              <Input
                label="New Password"
                type="password"
                required
                error={pwErrors.newPassword?.message}
                {...regPw('newPassword', {
                  required: 'New password is required',
                  minLength: { value: 8, message: 'At least 8 characters' },
                  pattern: {
                    value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                    message: 'Must have upper, lower, and digit',
                  },
                })}
              />
              <Input
                label="Confirm New Password"
                type="password"
                required
                error={pwErrors.confirmPassword?.message}
                {...regPw('confirmPassword', {
                  required: 'Confirm your password',
                  validate: (val) => val === newPassword || 'Passwords do not match',
                })}
              />
              <div className="flex justify-end pt-2">
                <Button type="submit" isLoading={savingPassword}>Change Password</Button>
              </div>
            </form>
          </Card>
        )}

        {/* Share Data Tab */}
        {tab === 'share' && (
          <Card padding="md">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Share your health data with a doctor or family member. They'll be able to view your readings and reports.
            </p>

            {user?.sharedWith && user.sharedWith.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                  Currently sharing with
                </p>
                <div className="space-y-2">
                  {user.sharedWith.map((email: string, idx: number) => (
                    <div key={idx} className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                      <UserCircleIcon className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{email}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleShare(onShareSubmit)} className="space-y-4">
              <Input
                label="Email to share with"
                type="email"
                placeholder="doctor@example.com"
                required
                error={shareErrors.email?.message}
                {...regShare('email', {
                  required: 'Email is required',
                  pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email' },
                })}
              />
              <Button type="submit" isLoading={savingShare} leftIcon={<ShareIcon className="w-4 h-4" />}>
                Share Data
              </Button>
            </form>
          </Card>
        )}
      </div>
    </Layout>
  );
};

export default Profile;

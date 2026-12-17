import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { HeartIcon, EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';

interface LoginFormData {
  email: string;
  password: string;
}

const Login: React.FC = () => {
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>();

  const onSubmit = async (data: LoginFormData) => {
    const success = await login(data.email, data.password);
    if (success) navigate('/dashboard');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#FFF1F6] via-[#F7F4FF] to-[#DDEDF6] flex items-center justify-center p-4">
      <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-[#F8C8DC]/45 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#B5DDF5]/45 blur-3xl" />

      <div className="relative z-10 w-full max-w-md animate-float-in">
        {/* Logo */}
        <div className="text-center mb-7">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#F8C8DC] to-[#B5DDF5] rounded-[1.35rem] shadow-[0_14px_30px_-16px_rgba(112,94,146,.55)] mb-4 ring-4 ring-white/50">
            <HeartIcon className="w-8 h-8 text-[#714a5a]" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#35404a] dark:text-white">
            DiabetesManager
          </h1>
          <p className="text-[#7d898f] mt-1">Your smart health companion</p>
        </div>

        {/* Card */}
        <div className="pastel-card p-7 sm:p-8">
          <h2 className="text-xl font-extrabold text-[#35404a] dark:text-white mb-6">
            Welcome back
          </h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="your@email.com"
              autoComplete="email"
              error={errors.email?.message}
              {...register('email', {
                required: 'Email is required',
                pattern: {
                  value: /^\S+@\S+\.\S+$/,
                  message: 'Please enter a valid email',
                },
              })}
            />

            <div className="flex items-center justify-between mt-1 mb-1">
              <span className="text-sm font-bold text-[#4b5660]">Password</span>
              <Link
                to="/forgot-password"
                className="text-xs text-[#5d9cbf] hover:text-[#42758f] font-bold"
              >
                Forgot password?
              </Link>
            </div>
            <Input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              error={errors.password?.message}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#91a1a9] hover:text-[#5d9cbf] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeSlashIcon className="w-5 h-5" />
                  ) : (
                    <EyeIcon className="w-5 h-5" />
                  )}
                </button>
              }
              {...register('password', { required: 'Password is required' })}
            />

            <Button
              type="submit"
              fullWidth
              size="lg"
              isLoading={isLoading}
              className="mt-6"
            >
              Sign in
            </Button>
          </form>

          <p className="text-center text-sm text-[#7d898f] mt-6">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="text-[#5d9cbf] hover:text-[#42758f] font-bold"
            >
              Create one
            </Link>
          </p>
        </div>

        {/* Demo credentials hint */}
        <div className="mt-4 p-4 bg-[#FFF2B2]/80 rounded-2xl border border-[#eadf9d]">
          <p className="text-xs text-[#806725] text-center font-bold">
            New to the app? Register a free account to get started
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;

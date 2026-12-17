import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-[#294D63] to-[#668DA5] hover:from-[#243F52] hover:to-[#557C96] active:scale-[0.98] text-white shadow-[0_12px_24px_-14px_rgba(41,77,99,0.8)] disabled:bg-[#AABAC4]',
  secondary:
    'bg-[#FFFCFA] hover:bg-[#FFF2B2]/60 text-[#4c5962] border border-[#eadfe2] shadow-sm disabled:opacity-50',
  danger:
    'bg-[#d98e96] hover:bg-[#ca7b84] text-white shadow-sm disabled:bg-[#edccd0]',
  ghost:
    'bg-transparent hover:bg-[#F8C8DC]/35 text-[#5c6670] disabled:opacity-50',
  success:
    'bg-[#95cab1] hover:bg-[#7eb99d] text-[#28483b] shadow-sm disabled:bg-[#d7eadf]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs rounded-xl',
  md: 'px-4 py-2.5 text-sm rounded-2xl',
  lg: 'px-6 py-3.5 text-base rounded-2xl',
};

const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className = '',
  ...props
}) => {
  return (
    <button
      disabled={disabled || isLoading}
      className={`
        inline-flex items-center justify-center gap-2
        font-bold tracking-[0.01em]
        transition-all duration-200
        active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#B5DDF5]/50 focus:ring-offset-2
        disabled:cursor-not-allowed
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {isLoading ? (
        <>
          <svg
            className="animate-spin h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          Loading...
        </>
      ) : (
        <>
          {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
          {children}
          {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
        </>
      )}
    </button>
  );
};

export default Button;

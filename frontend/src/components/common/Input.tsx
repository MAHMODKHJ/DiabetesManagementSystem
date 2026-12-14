import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerClassName?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    { label, error, helperText, leftIcon, rightIcon, containerClassName = '', className = '', id, ...props },
    ref
  ) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    return (
      <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-bold text-[#4b5660] dark:text-[#dce8ed]"
          >
            {label}
            {props.required && (
              <span className="text-[#b95f70] ml-1" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#91a1a9] pointer-events-none">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={!!error}
            className={`
              w-full px-4 py-3 text-sm
              bg-[#F5F9FD] dark:bg-[#F5F9FD]
              border rounded-2xl
              text-[#344054] dark:text-[#344054]
              placeholder-[#667085]
              transition-all duration-200
              shadow-[0_4px_14px_-12px_rgba(75,86,96,0.5)]
              focus:outline-none focus:ring-4 focus:ring-[#B5DDF5]/45 focus:border-[#91cbe9]
              disabled:opacity-50 disabled:cursor-not-allowed
              ${error ? 'border-[#d98e96] focus:ring-[#d98e96]/20' : 'border-[#e8dfe2] dark:border-[#596775]'}
              ${leftIcon ? 'pl-11' : ''}
              ${rightIcon ? 'pr-11' : ''}
              ${className}
            `}
            {...props}
          />
          {rightIcon && (
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#91a1a9]">
              {rightIcon}
            </div>
          )}
        </div>
        {error && (
          <p className="text-xs font-semibold text-[#a84d5b]" role="alert">
            {error}
          </p>
        )}
        {helperText && !error && (
          <p className="text-xs text-[#7d898f] dark:text-[#b8c4ca]">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;

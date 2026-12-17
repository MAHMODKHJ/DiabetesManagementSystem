import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg' | 'none';
  hover?: boolean;
  onClick?: () => void;
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

const Card: React.FC<CardProps> = ({
  children,
  className = '',
  padding = 'md',
  hover = false,
  onClick,
}) => (
  <div
    onClick={onClick}
    className={`
      pastel-card bg-white/95 border border-white/80
      ${paddingClasses[padding]}
      ${hover ? 'hover:shadow-[0_22px_44px_-24px_rgba(91,76,99,0.38)] hover:-translate-y-1 transition-all duration-300 cursor-pointer' : 'transition-all duration-300'}
      ${onClick ? 'cursor-pointer' : ''}
      ${className}
    `}
  >
    {children}
  </div>
);

export default Card;

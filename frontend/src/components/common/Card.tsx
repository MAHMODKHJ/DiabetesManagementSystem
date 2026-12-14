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
      pastel-card bg-[#FFFCFA] border border-[#EAECF0]
      ${paddingClasses[padding]}
      ${hover ? 'hover:shadow-cardHover hover:-translate-y-1 transition-all duration-300 cursor-pointer' : 'transition-all duration-300'}
      ${onClick ? 'cursor-pointer' : ''}
      ${className}
    `}
  >
    {children}
  </div>
);

export default Card;

import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'mint' | 'alert' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center font-bold rounded-full transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const sizeStyles = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-5 py-2.5 gap-2',
    lg: 'text-base px-6 py-3.5 gap-2.5',
  };

  const variantStyles = {
    primary: 'bg-v-blue dark:bg-sky-500 text-white hover:bg-[#0369a1] dark:hover:bg-sky-400 shadow-sm',
    accent: 'bg-v-yellow dark:bg-amber-500 text-white hover:bg-[#d97706] dark:hover:bg-amber-400 shadow-sm',
    mint: 'bg-v-mint dark:bg-emerald-500 text-white hover:bg-[#059669] dark:hover:bg-emerald-400 shadow-sm',
    alert: 'bg-v-rose dark:bg-rose-500 text-white hover:bg-[#e11d48] dark:hover:bg-rose-400 shadow-sm',
    outline: 'border-2 border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-v-slate dark:text-[#FFFBF2] hover:bg-slate-50 dark:hover:bg-[#333B63]',
    ghost: 'bg-transparent text-v-slate dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-v-night-elevated',
  };

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${widthStyle} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

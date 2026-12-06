import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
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
  const baseStyles =
    'inline-flex items-center justify-center font-bold rounded-full select-none transition-all duration-200 ease-out hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none disabled:hover:translate-y-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-v-blue dark:focus-visible:ring-sky-300 dark:focus-visible:ring-offset-v-night-bg';

  const sizeStyles = {
    sm: 'min-h-[36px] text-xs px-3.5 py-2 gap-1.5',
    md: 'min-h-[44px] text-sm px-5 py-2.5 gap-2',
    lg: 'min-h-[50px] text-sm sm:text-base px-6 py-3.5 gap-2.5',
  };

  const variantStyles = {
    primary:
      'bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] hover:from-[#0284C7] hover:to-[#0369A1] text-white shadow-[0_4px_14px_-3px_rgba(2,132,199,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] hover:shadow-[0_8px_20px_-4px_rgba(2,132,199,0.45),inset_0_1px_0_rgba(255,255,255,0.32)] dark:from-sky-500 dark:to-[#0284C7] dark:hover:from-sky-400 dark:hover:to-sky-500 dark:ring-1 dark:ring-sky-300/30 dark:shadow-[0_6px_18px_-4px_rgba(14,165,233,0.4),inset_0_1px_0_rgba(255,255,255,0.25)]',
    accent:
      'bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:from-[#D97706] hover:to-[#B45309] text-white shadow-[0_4px_14px_-3px_rgba(245,158,11,0.36),inset_0_1px_0_rgba(255,255,255,0.28)] hover:shadow-[0_8px_20px_-4px_rgba(245,158,11,0.44)] dark:from-amber-400 dark:to-amber-500 dark:hover:from-amber-300 dark:hover:to-amber-400 dark:text-[#171B2E] dark:ring-1 dark:ring-amber-200/35',
    mint:
      'bg-gradient-to-b from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white shadow-[0_4px_14px_-3px_rgba(16,185,129,0.36),inset_0_1px_0_rgba(255,255,255,0.25)] hover:shadow-[0_8px_20px_-4px_rgba(16,185,129,0.44)] dark:from-emerald-500 dark:to-emerald-600 dark:hover:from-emerald-400 dark:hover:to-emerald-500 dark:ring-1 dark:ring-emerald-300/30',
    alert:
      'bg-gradient-to-b from-[#F43F5E] to-[#E11D48] hover:from-[#E11D48] hover:to-[#BE123C] text-white shadow-[0_4px_14px_-3px_rgba(244,63,94,0.36),inset_0_1px_0_rgba(255,255,255,0.25)] hover:shadow-[0_8px_20px_-4px_rgba(244,63,94,0.44)] dark:from-rose-500 dark:to-rose-600 dark:hover:from-rose-400 dark:hover:to-rose-500 dark:ring-1 dark:ring-rose-300/30',
    outline:
      'border-[1.5px] border-slate-200 dark:border-v-night-border bg-white dark:bg-v-night-elevated text-v-slate-dark dark:text-[#FFFBF2] shadow-xs hover:bg-slate-50 hover:border-v-sky dark:hover:bg-v-night-hover dark:hover:border-sky-400/50 hover:shadow-sm',
    ghost:
      'bg-transparent text-v-slate dark:text-slate-300 hover:bg-slate-100/80 hover:text-v-slate-dark dark:hover:bg-v-night-elevated dark:hover:text-[#FFFBF2]',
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

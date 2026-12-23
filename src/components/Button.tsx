import React from 'react';

export type ButtonVariant = 'primary' | 'dark' | 'coral' | 'blue' | 'yellow' | 'outline' | 'subtle' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg' | 'xl';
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
    'inline-flex items-center justify-center font-bold rounded-full transition-all duration-200 active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none cursor-pointer select-none whitespace-nowrap';

  const sizeStyles = {
    sm: 'text-xs px-4 py-2 gap-1.5 min-h-[36px]',
    md: 'text-sm px-5 py-2.5 gap-2 min-h-[44px]',
    lg: 'text-sm sm:text-base px-7 py-3.5 gap-2.5 min-h-[52px]',
    xl: 'text-base sm:text-lg px-8 py-4 gap-3 min-h-[58px]',
  };

  const variantStyles: Record<ButtonVariant, string> = {
    primary: 'bg-k-mint text-white hover:bg-k-mint-deep shadow-cta-mint hover:-translate-y-0.5',
    dark: 'bg-k-ink text-white hover:bg-[#333336] shadow-cta-dark hover:-translate-y-0.5',
    coral: 'bg-k-coral text-white hover:bg-k-coral-deep shadow-sm hover:-translate-y-0.5',
    blue: 'bg-k-blue text-white hover:bg-k-blue-deep shadow-sm hover:-translate-y-0.5',
    yellow: 'bg-k-yellow text-k-ink hover:bg-[#F5AD18] shadow-sm hover:-translate-y-0.5',
    outline: 'border-2 border-k-ink/15 bg-white text-k-ink hover:border-k-ink/40 hover:bg-k-surface shadow-xs',
    subtle: 'bg-white text-k-ink hover:bg-k-surface border-2 border-k-border shadow-card-clean',
    ghost: 'bg-transparent text-k-slate hover:bg-k-surface hover:text-k-ink',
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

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
    primary: 'bg-v-blue text-white hover:bg-[#0369a1] shadow-sm',
    accent: 'bg-v-yellow text-white hover:bg-[#d97706] shadow-sm',
    mint: 'bg-v-mint text-white hover:bg-[#059669] shadow-sm',
    alert: 'bg-v-rose text-white hover:bg-[#e11d48] shadow-sm',
    outline: 'border-2 border-slate-200 bg-white text-v-slate hover:bg-slate-50',
    ghost: 'bg-transparent text-v-slate hover:bg-slate-100',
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

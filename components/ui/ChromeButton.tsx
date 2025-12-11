import React from 'react';

interface ChromeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  icon?: React.ReactNode;
  active?: boolean;
}

export const ChromeButton: React.FC<ChromeButtonProps> = ({ children, icon, active, className = '', ...props }) => {
  return (
    <button
      className={`
        relative flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold transition-all duration-200
        ${active 
          ? 'bg-sphere-accent text-black shadow-[0_0_20px_rgba(163,230,53,0.4)]' 
          : 'bg-chrome-gradient text-zinc-900 shadow-[inset_0_2px_4px_rgba(255,255,255,0.8),0_4px_12px_rgba(0,0,0,0.5)] hover:translate-y-[-1px] active:translate-y-[1px]'}
        ${className}
      `}
      {...props}
    >
      {/* Inner shine for 3D effect */}
      {!active && <div className="absolute inset-0 rounded-full shadow-[inset_0_-2px_4px_rgba(0,0,0,0.1)] pointer-events-none" />}
      
      {icon && <span className="relative z-10">{icon}</span>}
      <span className="relative z-10">{children}</span>
    </button>
  );
};
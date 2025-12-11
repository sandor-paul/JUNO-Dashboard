
import React from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  title?: string;
  action?: React.ReactNode;
}

export const GlassCard: React.FC<GlassCardProps> = ({ children, className = '', title, action, ...props }) => {
  return (
    <div 
      className={`relative group rounded-[2rem] bg-sphere-card backdrop-blur-xl border border-white/10 shadow-2xl overflow-hidden transition-all duration-300 hover:border-white/20 ${className}`}
      {...props}
    >
      {/* Glossy shine effect on top */}
      <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent opacity-50 pointer-events-none" />
      
      <div className="relative z-10 p-6 h-full flex flex-col">
        {(title || action) && (
          <div className="flex justify-between items-center mb-6">
            {title && (
              <h3 className="text-xl font-medium tracking-tight text-sphere-text flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-sphere-accent shadow-[0_0_10px_rgba(163,230,53,0.5)]"></span>
                {title}
              </h3>
            )}
            {action && <div>{action}</div>}
          </div>
        )}
        <div className="flex-1 w-full">
          {children}
        </div>
      </div>
    </div>
  );
};

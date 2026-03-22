import React from 'react';
import { Bot, Cpu, Zap, Target, Scan, ShieldCheck, Radio } from 'lucide-react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ className = "", size = 'md' }) => {
  const dimensions = {
    sm: 'w-10 h-10',
    md: 'w-40 h-40',
    lg: 'w-64 h-64'
  };

  const iconSizes = {
    sm: 20,
    md: 80,
    lg: 120
  };

  return (
    <div className={`relative flex items-center justify-center ${dimensions[size]} ${className}`}>
      {/* Dynamic Background Glow */}
      <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-[60px] animate-pulse" />
      
      {/* Rotating Tech Rings */}
      <div className="absolute inset-0 border-2 border-emerald-500/10 rounded-full animate-[spin_20s_linear_infinite]" />
      <div className="absolute inset-4 border border-emerald-500/30 rounded-full border-dashed animate-[spin_30s_linear_reverse_infinite]" />
      
      {/* Precision Reticle Corners */}
      <div className="absolute inset-0">
        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-500 rounded-tl-xl shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-500 rounded-tr-xl shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-500 rounded-bl-xl shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-500 rounded-br-xl shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
      </div>
      
      {/* Main Shield Body */}
      <div className="relative w-full h-full bg-gradient-to-br from-emerald-950 via-emerald-900 to-black rounded-3xl border-2 border-emerald-400/30 flex items-center justify-center overflow-hidden shadow-2xl">
        {/* Animated Scanning Line */}
        <div className="absolute inset-0 w-full h-1 bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent animate-[scan_3s_ease-in-out_infinite] z-10" />
        
        {/* Hexagonal Grid Overlay */}
        <div className="absolute inset-0 opacity-10 pointer-events-none" 
             style={{ 
               backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 10 L5 0 L15 0 L20 10 L15 20 L5 20 Z' fill='none' stroke='%2310b981' stroke-width='1'/%3E%3C/svg%3E")`,
               backgroundSize: '30px 30px'
             }} 
        />
        
        {/* Central Iconography */}
        <div className="relative flex flex-col items-center z-20">
          <div className="relative group">
            <div className="absolute inset-0 bg-emerald-400/20 blur-xl group-hover:bg-emerald-400/40 transition-all duration-500" />
            <Bot size={iconSizes[size]} className="text-emerald-400 drop-shadow-[0_0_20_rgba(16,185,129,0.8)] transform group-hover:scale-110 transition-transform duration-500" />
            
            {/* Precision Overlay */}
            <div className="absolute inset-0 flex items-center justify-center">
              <Target size={iconSizes[size] * 1.2} className="text-emerald-500/20 animate-[spin_10s_linear_infinite]" />
              <Scan size={iconSizes[size] * 0.8} className="text-emerald-300/40 animate-pulse" />
            </div>
          </div>

          {size !== 'sm' && (
            <div className="mt-4 flex flex-col items-center">
              <div className="flex items-center gap-3 px-3 py-1 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                <Cpu size={14} className="text-emerald-400" />
                <div className="w-1 h-1 rounded-full bg-emerald-500 animate-ping" />
                <Zap size={14} className="text-emerald-400" />
              </div>
              <div className="mt-2 flex flex-col items-center">
                <span className="text-[10px] font-black text-emerald-400 tracking-[0.5em] uppercase">Paddy Bot</span>
                <span className="text-[7px] font-bold text-emerald-500/40 tracking-[0.2em] uppercase mt-0.5">Autonomous Vision System</span>
              </div>
            </div>
          )}
        </div>

        {/* Corner Status Indicators */}
        <div className="absolute top-2 right-2">
          <Radio size={12} className="text-emerald-500/40" />
        </div>
        <div className="absolute bottom-2 left-2">
          <ShieldCheck size={12} className="text-emerald-500/40" />
        </div>
      </div>

      {/* Floating Particles */}
      {size === 'lg' && (
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(6)].map((_, i) => (
            <div 
              key={i}
              className="absolute w-1 h-1 bg-emerald-400 rounded-full animate-pulse"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animationDelay: `${i * 0.5}s`
              }}
            />
          ))}
        </div>
      )}

      <style>{`
        @keyframes scan {
          0%, 100% { transform: translateY(0); opacity: 0; }
          50% { transform: translateY(${size === 'lg' ? '256px' : size === 'md' ? '160px' : '40px'}); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

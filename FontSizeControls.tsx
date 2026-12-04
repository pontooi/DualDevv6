import React from 'react';
import { Type } from 'lucide-react';
import { useDualDev } from '../context/DualDevContext';

interface FontSizeControlsProps {
  compact?: boolean;
}

export const FontSizeControls: React.FC<FontSizeControlsProps> = ({ compact = false }) => {
  const { fontScale, increaseFontScale, decreaseFontScale, resetFontScale } = useDualDev();

  return (
    <div
      role="group"
      aria-label="Controle de tamanho da fonte para acessibilidade"
      className="inline-flex items-center rounded-md bg-[#131d2e] border border-slate-700/80 p-0.5 text-xs"
    >
      {!compact && (
        <span
          title="Acessibilidade: Tamanho da fonte"
          className="hidden lg:inline-flex items-center pl-1.5 pr-1 text-slate-400"
        >
          <Type className="h-3.5 w-3.5 text-[#9FD6F2]" />
        </span>
      )}

      <button
        type="button"
        onClick={decreaseFontScale}
        disabled={fontScale <= 80}
        aria-label="Diminuir tamanho da fonte"
        title="Diminuir fonte (A-)"
        className="px-2 py-1 rounded text-[11px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        A-
      </button>

      <button
        type="button"
        onClick={resetFontScale}
        aria-label={`Restaurar fonte padrão (atual ${fontScale}%)`}
        title="Restaurar tamanho padrão (100%)"
        className={`px-1.5 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
          fontScale === 100
            ? 'text-slate-400 hover:text-white'
            : 'text-[#ffbe82] font-bold bg-[#ffbe82]/10'
        }`}
      >
        {fontScale}%
      </button>

      <button
        type="button"
        onClick={increaseFontScale}
        disabled={fontScale >= 130}
        aria-label="Aumentar tamanho da fonte"
        title="Aumentar fonte (A+)"
        className="px-2 py-1 rounded text-[11px] font-bold text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        A+
      </button>
    </div>
  );
};

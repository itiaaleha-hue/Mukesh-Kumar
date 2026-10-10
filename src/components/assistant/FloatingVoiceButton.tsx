import React, { useEffect } from 'react';
import { Mic, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const FloatingVoiceButton: React.FC = () => {
  const { isVoiceAssistantOpen, setIsVoiceAssistantOpen } = useApp();

  // Keyboard shortcut: Alt + V or Ctrl + Space to toggle Voice Assistant
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.altKey && (e.key === 'v' || e.key === 'V')) || (e.ctrlKey && e.key === 'j')) {
        e.preventDefault();
        setIsVoiceAssistantOpen(!isVoiceAssistantOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVoiceAssistantOpen, setIsVoiceAssistantOpen]);

  return (
    <div className="fixed bottom-20 md:bottom-8 right-4 md:right-8 z-40 flex items-center select-none group">
      {/* Tooltip hint on hover */}
      <div className="hidden lg:flex items-center gap-1.5 mr-3 px-3 py-1.5 bg-slate-900 text-white text-xs rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        <span>Shop Assistant (Voice &amp; Chat)</span>
        <kbd className="ml-1 px-1 py-0.5 bg-slate-800 text-[10px] font-mono rounded text-slate-300">
          Alt+V
        </kbd>
      </div>

      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => setIsVoiceAssistantOpen(!isVoiceAssistantOpen)}
        className={`relative flex items-center justify-center w-14 h-14 rounded-full shadow-2xl transition-all duration-300 cursor-pointer focus:outline-none focus:ring-4 focus:ring-blue-300 ${
          isVoiceAssistantOpen
            ? 'bg-blue-900 text-white scale-105 ring-4 ring-blue-400'
            : 'bg-linear-to-r from-blue-700 to-indigo-800 text-white hover:scale-110 hover:shadow-blue-500/30'
        }`}
        aria-label="Open Shop Assistant Voice AI"
        title="Open Shop Assistant AI Voice & Text (Alt+V)"
      >
        {/* Pulsing ring animation */}
        {!isVoiceAssistantOpen && (
          <span className="absolute -inset-1 rounded-full bg-blue-500/30 animate-ping opacity-75 pointer-events-none" />
        )}

        <div className="relative flex items-center justify-center">
          <Mic className="w-6 h-6 stroke-[2.2]" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
        </div>
      </button>
    </div>
  );
};


import React from 'react';
import { LayersIcon } from './Icons';

interface NavbarProps {
  currentMode: 'plagiarism' | 'paraphraser' | 'grammar' | 'ai-detector';
  setMode: (mode: 'plagiarism' | 'paraphraser' | 'grammar' | 'ai-detector') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentMode, setMode }) => {
  const getLinkClass = (mode: string) => {
    const isActive = currentMode === mode;
    return isActive 
      ? "relative text-brand-700 font-bold text-sm px-4 py-2 bg-brand-50 rounded-lg transition-all"
      : "relative text-gray-600 hover:text-gray-900 font-medium text-sm px-4 py-2 hover:bg-gray-50 rounded-lg transition-all cursor-pointer";
  };

  return (
    <nav className="sticky top-0 z-50 w-full glass-panel shadow-sm no-print">
      <div className="max-w-[1400px] w-full mx-auto px-6 h-[72px] flex items-center justify-between">
        
        {/* Logo Area */}
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setMode('plagiarism')}>
          <div className="flex items-center gap-2">
            <div className="bg-brand-600 text-white p-1.5 rounded-lg">
                <LayersIcon />
            </div>
            <div className="flex flex-col justify-center">
                <span className="text-2xl font-bold text-gray-800 tracking-tight leading-none">Turn<span className="text-brand-600">Detect</span></span>
            </div>
          </div>
        </div>
        
        {/* Navigation Links */}
        <div className="hidden md:flex items-center gap-1">
          <button onClick={() => setMode('plagiarism')} className={getLinkClass('plagiarism')}>
            Plagiarism Checker
          </button>
           <button onClick={() => setMode('ai-detector')} className={getLinkClass('ai-detector')}>
            AI Detector
          </button>
          <button onClick={() => setMode('paraphraser')} className={getLinkClass('paraphraser')}>
            Paraphraser
          </button>
          <button onClick={() => setMode('grammar')} className={getLinkClass('grammar')}>
            Grammar
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full border border-green-100 text-xs font-bold">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            <span>No Repository (Safe)</span>
          </div>
          <button className="bg-gray-900 hover:bg-black text-white px-5 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">
            Log In
          </button>
        </div>
      </div>
    </nav>
  );
};

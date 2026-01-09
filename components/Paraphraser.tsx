import React, { useState } from 'react';
import { ParaphraseMode } from '../types';
import { paraphraseText } from '../services/geminiService';
import { CopyIcon, RefreshIcon } from './Icons';

export const Paraphraser: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [mode, setMode] = useState<ParaphraseMode>('Standard');
  const [isLoading, setIsLoading] = useState(false);

  const modes: ParaphraseMode[] = ['Standard', 'Fluency', 'Formal', 'Academic', 'Simple', 'Creative', 'Expand', 'Shorten'];

  const handleParaphrase = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    try {
      const result = await paraphraseText(inputText, mode);
      setOutputText(result);
    } catch (e) {
      alert("Error paraphrasing text");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto p-4 md:p-8 font-sans">
      
      {/* Modes Bar */}
      <div className="mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap justify-center gap-1.5 p-1.5 bg-white rounded-2xl border border-gray-200 shadow-sm w-full md:w-auto">
           {modes.map(m => (
             <button
               key={m}
               onClick={() => setMode(m)}
               className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
                 mode === m 
                 ? 'text-white bg-brand-600 shadow-md' 
                 : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
               }`}
             >
               {m}
             </button>
           ))}
        </div>
        <button 
           onClick={handleParaphrase}
           disabled={isLoading || !inputText}
           className="w-full md:w-auto bg-accent-500 hover:bg-accent-600 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-accent-500/20 disabled:opacity-50 transition-all transform active:scale-95"
        >
          {isLoading ? 'جاري المعالجة...' : 'إعادة الصياغة'}
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6 min-h-[500px]">
        {/* Input */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 flex flex-col focus-within:ring-2 ring-brand-100 transition-all overflow-hidden group">
          <div className="bg-gray-50 px-6 py-3 border-b border-gray-100 text-xs font-bold text-gray-400 uppercase tracking-widest flex justify-between">
            <span>النص الأصلي</span>
            <span className="text-gray-300 group-focus-within:text-brand-500 transition-colors">كتابة...</span>
          </div>
          <textarea 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="ألصق النص المراد إعادة صياغته هنا..."
            className="flex-1 p-6 resize-none focus:outline-none text-lg leading-9 text-gray-700 placeholder-gray-300 font-sans"
            spellCheck="false"
            dir="auto"
          />
          <div className="px-6 py-3 border-t border-gray-50 text-xs text-gray-400 flex justify-between items-center">
            <span>{inputText.split(/\s+/).filter(w=>w).length} كلمة</span>
          </div>
        </div>

        {/* Output */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-200 flex flex-col relative overflow-hidden">
           <div className="bg-brand-50/50 px-6 py-3 border-b border-brand-100/50 text-xs font-bold text-brand-600 uppercase tracking-widest">
            النص المعدل
           </div>
           
           {isLoading && (
             <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-20 backdrop-blur-sm">
               <div className="flex flex-col items-center gap-3">
                  <div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-100 border-t-brand-600"></div>
                  <span className="text-sm font-bold text-brand-600 animate-pulse">Verbum AI يفكر...</span>
               </div>
             </div>
           )}
           
           <div className="flex-1 p-6 text-lg leading-9 text-gray-800 overflow-y-auto font-sans" dir="auto">
             {outputText ? (
               <p className="animate-fade-in">{outputText}</p>
             ) : (
               <div className="h-full flex flex-col items-center justify-center text-gray-300 select-none">
                 <p>ستظهر النتيجة هنا</p>
               </div>
             )}
           </div>

           <div className="px-4 py-3 border-t border-gray-100 flex justify-end gap-2 bg-gray-50/50">
              <button 
                onClick={() => navigator.clipboard.writeText(outputText)} 
                className="p-2.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-white border border-transparent hover:border-gray-200 transition-all shadow-sm"
                title="نسخ"
              >
                <CopyIcon />
              </button>
              <button 
                onClick={handleParaphrase}
                className="p-2.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-white border border-transparent hover:border-gray-200 transition-all shadow-sm"
                title="إعادة المحاولة"
              >
                <RefreshIcon />
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};
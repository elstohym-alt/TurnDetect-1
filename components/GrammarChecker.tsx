import React, { useState } from 'react';
import { checkGrammar } from '../services/geminiService';
import { GrammarResult, GrammarError } from '../types';
import { CheckIcon } from './Icons';

export const GrammarChecker: React.FC = () => {
  const [text, setText] = useState('');
  const [result, setResult] = useState<GrammarResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [acceptedErrors, setAcceptedErrors] = useState<Set<string>>(new Set());

  const handleCheck = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    setAcceptedErrors(new Set());
    try {
      const res = await checkGrammar(text);
      setResult(res);
    } catch (e) {
      alert("Error checking grammar");
    } finally {
      setIsLoading(false);
    }
  };

  const applyFix = (error: GrammarError) => {
    if (!result) return;
    const newText = text.replace(error.text, error.suggestion);
    setText(newText);
    setAcceptedErrors(prev => new Set(prev).add(error.id));
  };

  const activeErrors = result?.errors.filter(e => !acceptedErrors.has(e.id)) || [];

  return (
    <div className="max-w-[1400px] mx-auto p-4 md:p-8 font-sans h-[calc(100vh-100px)]">
      
      <div className="flex h-full gap-6">
        {/* Editor Area */}
        <div className="flex-1 flex flex-col bg-white rounded-3xl shadow-sm border border-gray-200 overflow-hidden relative">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
             <h2 className="text-lg font-bold text-gray-800">محرر النصوص</h2>
             <div className="flex gap-3">
                <button 
                  onClick={handleCheck} 
                  disabled={isLoading || !text}
                  className="bg-brand-600 hover:bg-brand-700 text-white px-5 py-2 rounded-xl font-bold shadow-lg shadow-brand-500/20 flex items-center gap-2 transition-all disabled:opacity-50 text-sm"
                >
                  {isLoading ? 'جاري الفحص...' : 'تدقيق لغوي'}
                  {!isLoading && <CheckIcon />}
                </button>
             </div>
          </div>

          <textarea
            value={text}
            onChange={(e) => { setText(e.target.value); setResult(null); }}
            placeholder="اكتب أو الصق النص هنا للتدقيق..."
            className="flex-1 p-8 resize-none focus:outline-none text-lg leading-9 text-gray-700 placeholder-gray-300 w-full"
            spellCheck="false"
            dir="auto"
          />
          
          {result && activeErrors.length === 0 && !isLoading && (
            <div className="absolute bottom-6 left-6 right-6">
               <div className="bg-green-50 text-green-700 px-4 py-3 rounded-xl border border-green-100 flex items-center justify-center gap-2 animate-fade-in shadow-sm">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg>
                  <span className="font-bold">نص سليم! لا توجد أخطاء لغوية.</span>
               </div>
            </div>
          )}
        </div>

        {/* Sidebar for Errors */}
        <div className="w-[350px] flex-shrink-0 flex flex-col bg-gray-50/50 rounded-3xl border border-gray-200/60 overflow-hidden">
           <div className="p-4 border-b border-gray-200/60 bg-white/60 backdrop-blur-sm">
             <h3 className="font-bold text-gray-800 flex items-center gap-2">
               المقترحات
               {activeErrors.length > 0 && (
                 <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{activeErrors.length}</span>
               )}
             </h3>
           </div>
           
           <div className="flex-1 overflow-y-auto p-4 space-y-4">
             {activeErrors.length === 0 && !isLoading && (
               <div className="text-center py-10 text-gray-400">
                 <p className="text-sm">الأخطاء والمقترحات ستظهر هنا</p>
               </div>
             )}

             {activeErrors.map((err) => (
                <div key={err.id} className="bg-white p-4 rounded-xl border-l-4 border-red-500 shadow-sm hover:shadow-md transition-all group animate-fade-in">
                   <div className="flex justify-between items-start mb-3">
                     <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 border border-gray-100 px-2 py-0.5 rounded bg-gray-50">{err.type}</span>
                     <button onClick={() => setAcceptedErrors(prev => new Set(prev).add(err.id))} className="text-gray-300 hover:text-gray-500 text-lg leading-none">&times;</button>
                   </div>
                   
                   <div className="mb-3 space-y-1">
                     <div className="text-red-400 line-through text-sm decoration-red-300 decoration-2">{err.text}</div>
                     <div className="text-green-600 font-bold text-lg">{err.suggestion}</div>
                   </div>
                   
                   <p className="text-xs text-gray-500 mb-4 leading-relaxed bg-gray-50 p-2 rounded-lg">{err.explanation}</p>
                   
                   <button 
                     onClick={() => applyFix(err)}
                     className="w-full py-2 bg-brand-600 text-white rounded-lg font-bold text-sm hover:bg-brand-700 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                   >
                     تطبيق التصحيح
                   </button>
                </div>
             ))}
           </div>
        </div>
      </div>
    </div>
  );
};
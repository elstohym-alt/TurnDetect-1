
import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { InputSection } from './components/InputSection';
import { ResultsSection } from './components/ResultsSection';
import { Paraphraser } from './components/Paraphraser';
import { GrammarChecker } from './components/GrammarChecker';
import { AIDetector } from './components/AIDetector';
import { analyzeText } from './services/geminiService';
import { AnalysisResult } from './types';

type AppMode = 'plagiarism' | 'paraphraser' | 'grammar' | 'ai-detector';

function App() {
  const [mode, setMode] = useState<AppMode>('plagiarism');
  
  // Plagiarism State
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [fileName, setFileName] = useState<string>("document.txt");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [plagError, setPlagError] = useState<string | null>(null);

  const handleAnalyze = async (text: string, name?: string) => {
    setIsAnalyzing(true);
    setPlagError(null);
    if (name) setFileName(name);
    
    try {
      // فحص الانتحال فقط عند استخدامه من واجهة الانتحال
      const analysisData = await analyzeText(text);
      setResult(analysisData);
    } catch (err: any) {
      setPlagError(err.message || "An unexpected error occurred");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setPlagError(null);
    setFileName("document.txt");
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleModeChange = (newMode: AppMode) => {
    setMode(newMode);
    // تصفير النتائج عند تبديل الوضع لضمان الاستقلال
    if (newMode !== 'plagiarism') {
       setResult(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc]">
      <Navbar currentMode={mode} setMode={handleModeChange} />
      
      <main className="flex-grow w-full">
        {mode === 'paraphraser' && (
           <div className="animate-fade-in">
             <div className="text-center mt-10 mb-6 px-4">
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">AI Paraphrasing Engine</h1>
                <p className="text-gray-500 mt-2">Rewrite and refine your content seamlessly.</p>
             </div>
             <Paraphraser />
           </div>
        )}

        {mode === 'grammar' && (
           <div className="animate-fade-in">
             <div className="text-center mt-10 mb-6 px-4">
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Academic Grammar Checker</h1>
                <p className="text-gray-500 mt-2">Perfect your syntax and spelling with AI.</p>
             </div>
             <GrammarChecker />
           </div>
        )}

        {mode === 'ai-detector' && (
           <div className="animate-fade-in">
             <div className="text-center mt-10 mb-6 px-4">
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">AI Content Authenticity Scan</h1>
                <p className="text-gray-500 mt-2">Differentiate between human and machine-generated writing.</p>
             </div>
             <AIDetector />
           </div>
        )}

        {mode === 'plagiarism' && (
           <div className="animate-fade-in">
             {plagError && (
              <div className="max-w-4xl mx-auto mt-6 bg-red-50 text-red-700 p-4 rounded-lg border border-red-200 flex items-center justify-between">
                <span>{plagError}</span>
                <button onClick={() => setPlagError(null)} className="text-sm font-bold">Dismiss</button>
              </div>
            )}

            {!result ? (
              <InputSection onAnalyze={handleAnalyze} isAnalyzing={isAnalyzing} />
            ) : (
              <ResultsSection result={result} fileName={fileName} onReset={handleReset} />
            )}
           </div>
        )}
      </main>
      
      {!result && mode === 'plagiarism' && (
        <footer className="py-10 text-center text-gray-400 text-xs font-bold uppercase tracking-[0.2em] border-t border-gray-100 bg-white">
          &copy; {new Date().getFullYear()} TurnDetect Integrity Systems
        </footer>
      )}
    </div>
  );
}

export default App;

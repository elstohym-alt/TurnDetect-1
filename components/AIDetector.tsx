
import React, { useState, useRef } from 'react';
import { detectAIContent } from '../services/geminiService';
import { AIDetectionResult } from '../types';
import { CpuIcon, UploadIcon, DownloadIcon, RefreshIcon } from './Icons';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

declare var html2pdf: any;
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs';

const ReportLogo = () => (
   <div className="flex items-center gap-1 opacity-90">
      <span className="text-2xl font-black text-gray-800 tracking-tighter">Turn<span className="text-brand-600">Detect</span></span>
  </div>
);

export const AIDetector: React.FC = () => {
  const [text, setText] = useState('');
  const [result, setResult] = useState<AIDetectionResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setIsLoading(true);
    setResult(null);
    try {
      let extractedText = "";
      if (file.type === 'application/pdf') {
         const arrayBuffer = await file.arrayBuffer();
         const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
         for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            extractedText += content.items.map((it:any) => it.str).join(' ') + '\n';
         }
      } else if (file.name.endsWith('.docx')) {
         const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
         extractedText = res.value;
      } else {
         extractedText = await file.text();
      }
      setText(extractedText);
    } catch (error) {
      alert("Error processing file.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDetect = async () => {
    if (text.length < 100) return alert("Please enter at least 100 characters.");
    setIsLoading(true);
    try {
      const res = await detectAIContent(text);
      setResult(res);
    } catch (e) {
      alert("Detection failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!result) return;
    setIsExporting(true);
    await new Promise(r => setTimeout(r, 800));
    
    const element = pdfRef.current;
    const opt = {
      margin: 0,
      filename: `${(fileName || "Document").split('.')[0]}_AI_Full_Report.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] }
    };
    try {
      await html2pdf().from(element).set(opt).save();
    } finally {
      setIsExporting(false);
    }
  };

  const wordCount = text.trim().split(/\s+/).filter(w => w).length;
  const verdict = result ? (result.aiScore >= 70 ? 'AI Writing Detected' : result.aiScore >= 30 ? 'Potentially Mixed' : 'Likely Human') : '';
  const verdictColor = result ? (result.aiScore >= 70 ? 'text-red-600' : result.aiScore >= 30 ? 'text-orange-600' : 'text-green-600') : '';

  return (
    <div className="max-w-[1400px] mx-auto p-4 md:p-8 font-sans">
       {isExporting && (
         <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-white/20 border-t-purple-500 mb-4"></div>
            <h3 className="text-xl font-bold">Generating Full AI Report...</h3>
         </div>
       )}

       <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 no-print">
          <div className="lg:col-span-8 flex flex-col min-h-[650px]">
            <div className="bg-white rounded-3xl shadow-xl border border-gray-100 flex flex-col h-full overflow-hidden">
                <div className="px-6 py-4 bg-gray-50/50 border-b flex justify-between items-center">
                   <span className="text-xs font-bold text-gray-400 uppercase">{wordCount} Words</span>
                   {result ? (
                      <button onClick={handleDownload} className="text-purple-600 font-bold text-sm flex items-center gap-2"><DownloadIcon /> AI PDF Report</button>
                   ) : (
                      <button onClick={() => fileInputRef.current?.click()} className="text-gray-500 font-bold text-sm flex items-center gap-2"><UploadIcon /> Load File</button>
                   )}
                </div>
                <div className="flex-1 overflow-y-auto p-8 md:p-12">
                   {!result ? (
                     <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste full text here..." className="w-full h-full min-h-[400px] resize-none focus:outline-none text-lg leading-relaxed text-gray-800" spellCheck="false" dir="auto" />
                   ) : (
                     <div className="text-lg leading-[2.6] text-gray-800 font-sans text-justify">
                        {result.segments.map((seg, idx) => (
                           <span key={idx} className={seg.isAI ? 'bg-purple-100 border-b-2 border-purple-300' : ''}>{seg.text}{' '}</span>
                        ))}
                     </div>
                   )}
                </div>
                {!result && (
                  <div className="p-6 bg-gray-50 border-t flex justify-center">
                     <button onClick={handleDetect} disabled={isLoading || text.length < 100} className="px-12 py-4 rounded-2xl font-bold text-white bg-purple-600 hover:bg-purple-700 shadow-xl disabled:bg-gray-300 transition-all">
                        {isLoading ? 'Scanning for AI Patterns...' : 'Check Authenticity'}
                     </button>
                  </div>
                )}
            </div>
          </div>

          <div className="lg:col-span-4">
             <div className="bg-white rounded-3xl p-10 shadow-xl border border-gray-100 sticky top-24 text-center">
                {result ? (
                   <div className="w-full">
                      <div className="relative w-48 h-48 mx-auto mb-10">
                         <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                            <circle cx="50" cy="50" r="45" fill="none" stroke="#f3f4f6" strokeWidth="7" />
                            <circle cx="50" cy="50" r="45" fill="none" stroke="#9333ea" strokeWidth="7" strokeDasharray="283" strokeDashoffset={283 - (283 * result.aiScore / 100)} strokeLinecap="round" />
                         </svg>
                         <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-6xl font-black text-purple-600 leading-none">{result.aiScore}%</span>
                            <span className="text-[10px] font-bold text-gray-400 mt-2 uppercase">AI Probability</span>
                         </div>
                      </div>
                      <h2 className={`text-2xl font-black mb-4 ${verdictColor}`}>{verdict}</h2>
                      <div className="pt-8 border-t grid grid-cols-2 gap-4">
                         <div className="text-center"><div className="text-[9px] font-bold text-gray-400 uppercase mb-1">Perplexity</div><div className="text-sm font-black">{result.perplexityScore}%</div></div>
                         <div className="text-center"><div className="text-[9px] font-bold text-gray-400 uppercase mb-1">Burstiness</div><div className="text-sm font-black">{result.burstinessScore}%</div></div>
                      </div>
                   </div>
                ) : (
                   <div className="flex flex-col items-center gap-6 opacity-40 py-20">
                      <CpuIcon />
                      <p className="text-sm font-medium">Authenticity scores will appear here.</p>
                   </div>
                )}
             </div>
          </div>
       </div>

       {/* Hidden Full AI PDF Report */}
       <div className="fixed -left-[9999px] top-0">
          <div ref={pdfRef} className="bg-white p-[2.5cm] w-[794px]">
             <div className="flex justify-between items-center border-b pb-10 mb-16">
                <ReportLogo />
                <div className="text-right">
                    <div className="font-black text-gray-900 uppercase">AI Writing Report</div>
                    <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-1">Authenticity assessment</div>
                </div>
             </div>
             
             <div className="text-center mb-24">
                <div className="text-4xl font-black text-gray-900 mb-8">{fileName || "Document Scan"}</div>
                <div className="flex justify-center gap-20 py-20 bg-purple-50 rounded-[4rem] border border-purple-100">
                    <div className="text-center">
                        <div className="text-8xl font-black text-purple-600 leading-none">{result?.aiScore}%</div>
                        <div className="text-xs font-bold text-purple-400 uppercase tracking-widest mt-3">AI Score</div>
                    </div>
                    <div className="w-px bg-purple-200"></div>
                    <div className="text-center">
                        <div className="text-8xl font-black text-gray-800 leading-none">{result?.humanScore}%</div>
                        <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-3">Human Score</div>
                    </div>
                </div>
             </div>

             <div className="text-justify leading-[2.8] text-[12.5pt] font-serif pt-10 border-t">
                {result?.segments.map((seg, idx) => (
                    <span key={idx} style={seg.isAI ? { backgroundColor: '#f3e8ff', borderBottom: '2px solid #d8b4fe' } : {}}>{seg.text} </span>
                ))}
             </div>
          </div>
       </div>
       <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.docx,.txt" />
    </div>
  );
};

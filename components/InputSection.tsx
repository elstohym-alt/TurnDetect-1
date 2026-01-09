import React, { useState, useRef, useEffect } from 'react';
import { UploadIcon, FileIcon, CheckIcon } from './Icons';
import * as pdfjsLib from 'pdfjs-dist';
import mammoth from 'mammoth';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs';

interface InputSectionProps {
  onAnalyze: (text: string, fileName?: string) => void;
  isAnalyzing: boolean;
}

export const InputSection: React.FC<InputSectionProps> = ({ onAnalyze, isAnalyzing }) => {
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isFileProcessing, setIsFileProcessing] = useState(false);
  const [scanStep, setScanStep] = useState(0); 
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [text]);

  // Simulate progress
  useEffect(() => {
    if (isAnalyzing) {
      setScanStep(0);
      const timer1 = setTimeout(() => setScanStep(1), 1500);
      const timer2 = setTimeout(() => setScanStep(2), 3500);
      const timer3 = setTimeout(() => setScanStep(3), 5500);
      return () => { clearTimeout(timer1); clearTimeout(timer2); clearTimeout(timer3); };
    }
  }, [isAnalyzing]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    if (e.target.value === '' && fileName) {
      setFileName(null);
    }
  };

  const extractTextFromPdf = async (file: File): Promise<string> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const items = textContent.items as any[];
        let lastY = -1;
        let pageText = '';
        for (const item of items) {
            if (lastY !== -1 && Math.abs(item.transform[5] - lastY) > 5) {
                pageText += '\n';
            }
            pageText += item.str + ' ';
            lastY = item.transform[5];
        }
        fullText += pageText + '\n\n';
      }
      return fullText;
    } catch (e) {
      throw new Error("Failed to parse PDF.");
    }
  };

  const extractTextFromDocx = async (file: File): Promise<string> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      return result.value;
    } catch (e) {
      throw new Error("Failed to parse DOCX.");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsFileProcessing(true);
    setText(""); 

    try {
      let extractedText = "";
      if (file.type === 'application/pdf') {
        extractedText = await extractTextFromPdf(file);
      } else if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
        extractedText = await extractTextFromDocx(file);
      } else {
        extractedText = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.readAsText(file);
        });
      }
      setText(extractedText);
    } catch (error: any) {
      alert("Error reading file.");
      setFileName(null);
    } finally {
      setIsFileProcessing(false);
      e.target.value = '';
    }
  };

  const wordCount = text.trim().split(/\s+/).filter(w => w.length > 0).length;
  const minWords = 30;

  return (
    <div className="max-w-[1000px] mx-auto mb-16 mt-12 px-4 font-sans">
      <div className="text-center mb-10 animate-fade-in">
        <h1 className="text-4xl md:text-6xl font-black text-gray-900 mb-6 tracking-tight">
          Turn<span className="text-brand-600">Detect</span>
        </h1>
        <p className="text-gray-600 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-6 font-medium">
          Free Plagiarism Checker & AI Detector. Trusted by students and professionals.
        </p>
      </div>

      <div className="bg-white rounded-3xl shadow-xl border border-gray-200 overflow-hidden relative min-h-[500px] flex flex-col transition-all hover:shadow-2xl ring-1 ring-gray-100">
        
        {/* PROGRESS OVERLAY */}
        {(isAnalyzing || isFileProcessing) && (
           <div className="absolute inset-0 bg-white/95 z-50 flex flex-col items-center justify-center backdrop-blur-sm transition-all">
              <div className="w-full max-w-md px-8 text-center">
                 <div className="flex justify-between text-[11px] font-bold text-gray-400 mb-4 uppercase tracking-widest">
                    <span className={scanStep >= 0 ? "text-brand-600 transition-colors" : ""}>Initializing</span>
                    <span className={scanStep >= 1 ? "text-brand-600 transition-colors" : ""}>Web Crawl</span>
                    <span className={scanStep >= 2 ? "text-brand-600 transition-colors" : ""}>Deep Match</span>
                    <span className={scanStep >= 3 ? "text-brand-600 transition-colors" : ""}>Report</span>
                 </div>
                 <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-8">
                    <div 
                      className="h-full bg-brand-600 transition-all duration-700 ease-in-out" 
                      style={{ width: scanStep === 0 ? '15%' : (scanStep === 1 ? '45%' : (scanStep === 2 ? '80%' : '100%')) }}
                    ></div>
                 </div>
                 <h3 className="text-3xl font-bold text-gray-800 mb-3">Checking Plagiarism...</h3>
                 <p className="text-gray-500">
                   {isFileProcessing ? "Extracting text..." : 
                    (scanStep === 0 ? "Connecting to database..." : 
                    (scanStep === 1 ? `Scanning ${wordCount} words against web...` : 
                    (scanStep === 2 ? "Analyzing sentence structure..." : "Generating TurnDetect report...")))}
                 </p>
              </div>
           </div>
        )}

        {/* Text Area */}
        <div className="flex-grow p-8 md:p-10 relative bg-gray-50/30">
           <textarea
             ref={textareaRef}
             value={text}
             onChange={handleTextChange}
             placeholder="Paste your paper title and text here..."
             className="w-full min-h-[350px] bg-transparent resize-none focus:outline-none text-lg text-gray-800 leading-9 placeholder-gray-300 font-sans"
             dir="auto"
             spellCheck="false"
             style={{ height: 'auto' }}
           ></textarea>
           
           {text.length === 0 && !isFileProcessing && (
             <div 
                className="absolute top-0 left-0 right-0 bottom-0 flex items-center justify-center cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
             >
                <div className="text-center p-12 border-2 border-dashed border-gray-300 group-hover:border-brand-400 group-hover:bg-brand-50/50 transition-all rounded-3xl bg-white max-w-sm">
                   <div className="w-16 h-16 bg-brand-50 text-brand-500 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform shadow-sm">
                     <FileIcon />
                   </div>
                   <h3 className="text-gray-900 font-bold text-lg mb-2">Upload your file</h3>
                   <p className="text-gray-400 text-sm font-medium">Drag & drop or click to browse</p>
                   <div className="mt-4 flex gap-2 justify-center text-[10px] text-gray-400 uppercase font-bold tracking-wider">
                      <span>PDF</span>
                      <span>DOCX</span>
                      <span>TXT</span>
                   </div>
                </div>
             </div>
           )}
        </div>

        {/* Footer Bar */}
        <div className="bg-white border-t border-gray-100 p-4 md:px-8 md:py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 w-full sm:w-auto">
               <button 
                 onClick={() => fileInputRef.current?.click()}
                 className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-50 hover:bg-white border border-gray-200 rounded-xl text-gray-600 hover:border-brand-500 hover:text-brand-600 transition-all text-sm font-bold w-full sm:w-auto"
               >
                 <UploadIcon />
                 <span>Upload File</span>
               </button>
               {fileName && (
                 <div className="flex items-center gap-2 bg-brand-50 text-brand-700 px-3 py-1.5 rounded-lg border border-brand-100 shadow-sm animate-fade-in">
                    <span className="text-xs font-bold truncate max-w-[150px]">{fileName}</span>
                 </div>
               )}
            </div>

            <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
               <div className={`hidden sm:block text-xs font-bold uppercase tracking-wider px-3 py-2 rounded-lg border ${wordCount < minWords ? 'bg-red-50 text-red-500 border-red-100' : 'bg-green-50 text-green-600 border-green-100'}`}>
                 {wordCount} Words {wordCount < minWords && `(Min ${minWords})`}
               </div>
               
               <button
                 onClick={() => onAnalyze(text, fileName || undefined)}
                 disabled={isAnalyzing || isFileProcessing || wordCount < minWords}
                 className={`
                   w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold text-white text-sm shadow-lg shadow-brand-500/30
                   transition-all duration-200 transform hover:-translate-y-0.5
                   ${isAnalyzing || isFileProcessing || wordCount < minWords
                     ? 'bg-gray-300 cursor-not-allowed shadow-none' 
                     : 'bg-gradient-to-r from-brand-600 to-brand-500 hover:to-brand-600'
                   }
                 `}
               >
                 Check Plagiarism
               </button>
            </div>
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept=".pdf,.doc,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
          />
      </div>
    </div>
  );
};
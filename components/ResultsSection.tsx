
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AnalysisResult, TextSegment } from '../types';
import { DownloadIcon, FilterIcon, LayersIcon, TextInfoIcon, RefreshIcon } from './Icons';

declare var html2pdf: any;

interface ResultsSectionProps {
  result: AnalysisResult;
  onReset: () => void;
  fileName: string;
}

const ReportLogo = () => (
  <div className="flex items-center gap-1 opacity-90">
      <span className="text-2xl font-black text-gray-800 tracking-tighter">Turn<span className="text-brand-600">Detect</span></span>
  </div>
);

export const ResultsSection: React.FC<ResultsSectionProps> = ({ result: initialResult, onReset, fileName }) => {
  const [baseResult] = useState<AnalysisResult>(initialResult);
  const [activeTab, setActiveTab] = useState<'matches' | 'filters'>('matches');
  const [isPreparingPDF, setIsPreparingPDF] = useState(false);
  
  const [filters, setFilters] = useState({
    excludeQuotes: false,
    excludeCitations: false,
    excludeBibliography: false,
    smallMatchThreshold: 0,
    smallSourceThreshold: 0
  });
  
  const textContainerRef = useRef<HTMLDivElement>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => {
    const data = JSON.parse(JSON.stringify(baseResult)) as AnalysisResult;
    let totalWords = 0; 
    let matchedWords = 0;    
    let isInsideBib = false;
    const sourceWordCounts = new Map<number, number>();

    // First pass: calculate total valid words and source counts based on basic filters
    data.segments = data.segments.map(seg => {
        const wc = seg.text.trim().split(/\s+/).filter(w => w.length > 0).length;
        const lower = seg.text.trim().toLowerCase();
        
        // Simple heuristic for bibliography detection
        if (!isInsideBib && (lower.includes('references') || lower.includes('bibliography') || lower.includes('المراجع') || lower.includes('المصادر'))) {
            // Check if it's a heading-like segment (short, or newline preceded) - simplified here
            if(wc < 5) isInsideBib = true;
        }

        let shouldExclude = false;
        if (filters.excludeBibliography && isInsideBib) shouldExclude = true;
        if (filters.excludeQuotes && seg.isQuote) shouldExclude = true;
        if (filters.excludeCitations && seg.isCitation) shouldExclude = true;
        
        // Word count threshold for individual segments
        if (filters.smallMatchThreshold > 0 && wc < filters.smallMatchThreshold && seg.matchType !== 'none') shouldExclude = true;

        if (shouldExclude) {
            seg.matchType = 'none';
            // We keep sourceId undefined if excluded to prevent coloring
            delete seg.sourceId; 
        } else {
            totalWords += wc;
            if (seg.matchType !== 'none' && seg.sourceId) {
                sourceWordCounts.set(seg.sourceId, (sourceWordCounts.get(seg.sourceId) || 0) + wc);
            }
        }
        return seg;
    });

    // Second pass: Filter sources based on percentage threshold
    const excludedSources = new Set<number>();
    sourceWordCounts.forEach((count, id) => {
        const percent = totalWords > 0 ? (count / totalWords) * 100 : 0;
        if (filters.smallSourceThreshold > 0 && percent < filters.smallSourceThreshold) {
            excludedSources.add(id);
        }
    });

    // Third pass: Remove matches linked to excluded sources
    data.segments = data.segments.map(seg => {
        if (seg.sourceId && excludedSources.has(seg.sourceId)) {
            seg.matchType = 'none';
            delete seg.sourceId;
        }
        if (seg.matchType !== 'none' && seg.sourceId) {
            const wc = seg.text.trim().split(/\s+/).filter(w => w.length > 0).length;
            matchedWords += wc;
        }
        return seg;
    });

    data.similarityScore = totalWords > 0 ? Math.min(Math.round((matchedWords / totalWords) * 100), 100) : 0;
    data.wordCount = totalWords;
    
    // Filter the sources list for display
    data.sources = data.sources
        .filter(src => !excludedSources.has(src.id) && (sourceWordCounts.get(src.id) || 0) > 0)
        .map(src => ({
            ...src,
            similarityPercentage: totalWords > 0 ? Math.round(((sourceWordCounts.get(src.id) || 0) / totalWords) * 100) : 0
        }))
        .sort((a,b) => b.similarityPercentage - a.similarityPercentage);
    
    return data;
  }, [baseResult, filters]);

  const handleDownload = async () => {
    setIsPreparingPDF(true);
    await new Promise(r => setTimeout(r, 800));
    
    const element = pdfRef.current;
    if (!element) return;

    const opt = {
      margin: 0,
      filename: `${fileName.split('.')[0]}_Similarity_Full_Report.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] }
    };

    try {
      await html2pdf().from(element).set(opt).save();
    } catch (e) {
      console.error(e);
      window.print();
    } finally {
      setIsPreparingPDF(false);
    }
  };

  const sourceColors = ['#cf102d', '#e67e22', '#f1c40f', '#16a085', '#2980b9', '#8e44ad', '#2c3e50', '#7f8c8d'];
  const getSourceColor = (sourceId: number) => {
    const idx = result.sources.findIndex(s => s.id === sourceId);
    return idx === -1 ? '#ccc' : sourceColors[idx % sourceColors.length];
  };

  return (
    <div className="flex flex-col h-screen bg-[#f1f1f1] overflow-hidden font-sans">
      {isPreparingPDF && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-white">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-white/20 border-t-brand-500 mb-4"></div>
            <h3 className="text-xl font-bold">Preparing FULL Plagiarism Report...</h3>
            <p className="text-sm opacity-60">This includes all detected matching text.</p>
        </div>
      )}

      {/* Header */}
      <div className="h-14 bg-[#1e1e1e] text-white flex items-center justify-between px-4 shrink-0 z-20 shadow-md no-print">
        <div className="flex items-center gap-4">
           <button onClick={onReset} className="text-gray-400 hover:text-white"><RefreshIcon /></button>
           <div className="flex flex-col border-l border-gray-600 pl-4">
             <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">TurnDetect | Similarity Report</span>
             <span className="text-sm font-semibold truncate max-w-[300px]">{fileName}</span>
           </div>
        </div>
        <div className="flex items-center gap-6">
           <div className="text-center">
              <span className="block text-[9px] text-gray-400 font-bold uppercase">Similarity Index</span>
              <span className="text-2xl font-black text-[#cf102d] leading-none">{result.similarityScore}%</span>
           </div>
           <button onClick={handleDownload} className="bg-brand-600 hover:bg-brand-700 px-6 py-2 rounded text-xs font-bold transition-all flex items-center gap-2 shadow-lg">
             <DownloadIcon /> Export Full Report
           </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden relative no-print">
        <div className="flex-1 overflow-y-auto bg-[#e8e8e8] p-4 sm:p-10 flex justify-center" ref={textContainerRef}>
           <div className="w-full max-w-[900px] bg-white min-h-screen shadow-2xl relative mb-20 p-12 md:p-20">
              <div className="text-[17px] leading-[2.6] text-gray-800 font-serif text-justify dir-auto" dir="auto">
                {result.segments.map((seg, idx) => {
                  const isMatch = seg.matchType !== 'none' && seg.sourceId;
                  const style = isMatch ? { backgroundColor: `${getSourceColor(seg.sourceId!)}22`, borderBottom: `2px solid ${getSourceColor(seg.sourceId!)}44` } : {};
                  return (
                    <span key={idx} className="transition-all" style={style}>
                      {seg.text}
                      {isMatch && (
                        <sup style={{ backgroundColor: getSourceColor(seg.sourceId!), color: 'white' }} className="font-bold text-[9px] px-1 rounded-sm ml-0.5">
                            {result.sources.findIndex(s => s.id === seg.sourceId) + 1}
                        </sup>
                      )}
                      {' '}
                    </span>
                  );
                })}
              </div>
           </div>
        </div>

        <div className="w-[320px] bg-[#f8f8f8] border-l border-[#ddd] flex flex-col shrink-0 z-30 shadow-xl transition-all">
           {/* Sidebar Tabs */}
           <div className="bg-white border-b px-3 py-3 shadow-sm z-10">
              <div className="flex bg-gray-100 p-1 rounded-lg">
                 <button 
                   onClick={() => setActiveTab('matches')} 
                   className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all ${activeTab === 'matches' ? 'bg-white shadow text-brand-700' : 'text-gray-500 hover:text-gray-700'}`}
                 >
                   <LayersIcon /> Sources
                 </button>
                 <button 
                   onClick={() => setActiveTab('filters')} 
                   className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-[11px] font-bold uppercase tracking-wider transition-all ${activeTab === 'filters' ? 'bg-white shadow text-brand-700' : 'text-gray-500 hover:text-gray-700'}`}
                 >
                   <FilterIcon /> Filters
                 </button>
              </div>
           </div>
           
           <div className="flex-1 overflow-y-auto">
             {activeTab === 'matches' ? (
                <>
                  <div className="px-6 py-4 border-b bg-gray-50/50">
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest flex justify-between">
                       <span>Matched Sources</span>
                       <span className="bg-gray-200 text-gray-600 px-1.5 rounded text-[10px]">{result.sources.length}</span>
                    </h3>
                  </div>
                  {result.sources.length === 0 && (
                     <div className="p-10 text-center text-gray-400 text-sm">
                        No sources match the current criteria.
                     </div>
                  )}
                  {result.sources.map((source, idx) => (
                      <div key={source.id} className="px-6 py-4 border-b hover:bg-white transition-all cursor-pointer group">
                        <div className="flex justify-between items-center mb-1">
                            <div className="flex items-center gap-3">
                              <span className="w-5 h-5 flex items-center justify-center text-white text-[10px] font-bold rounded-sm shadow-sm" style={{ backgroundColor: getSourceColor(source.id) }}>{idx + 1}</span>
                              <span className="text-sm font-bold text-gray-700 group-hover:text-brand-600 truncate max-w-[150px] transition-colors">{source.title}</span>
                            </div>
                            <span className="text-sm font-black text-[#cf102d]">{source.similarityPercentage}%</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                           <div className="text-[10px] text-gray-400 font-bold uppercase ml-8">{source.type}</div>
                           <div className="text-[10px] text-gray-300 font-bold">{source.matchCount} matches</div>
                        </div>
                      </div>
                  ))}
                </>
             ) : (
                <div className="p-6 space-y-8 animate-fade-in">
                   <div>
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <FilterIcon /> Exclusions
                      </h3>
                      
                      {/* Toggles */}
                      <div className="space-y-4">
                         <div className="flex items-center justify-between group cursor-pointer" onClick={() => setFilters(prev => ({...prev, excludeQuotes: !prev.excludeQuotes}))}>
                            <div>
                               <div className="text-sm font-bold text-gray-700">Exclude Quotes</div>
                               <div className="text-[10px] text-gray-400">Ignore text within quotation marks</div>
                            </div>
                            <div className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${filters.excludeQuotes ? 'bg-brand-500' : 'bg-gray-200'}`}>
                               <div className={`bg-white h-4 w-4 rounded-full shadow-sm transform transition-transform duration-200 ease-in-out ${filters.excludeQuotes ? 'translate-x-5' : 'translate-x-0'}`}></div>
                            </div>
                         </div>

                         <div className="flex items-center justify-between group cursor-pointer" onClick={() => setFilters(prev => ({...prev, excludeBibliography: !prev.excludeBibliography}))}>
                            <div>
                               <div className="text-sm font-bold text-gray-700">Exclude Bibliography</div>
                               <div className="text-[10px] text-gray-400">Ignore references section</div>
                            </div>
                            <div className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${filters.excludeBibliography ? 'bg-brand-500' : 'bg-gray-200'}`}>
                               <div className={`bg-white h-4 w-4 rounded-full shadow-sm transform transition-transform duration-200 ease-in-out ${filters.excludeBibliography ? 'translate-x-5' : 'translate-x-0'}`}></div>
                            </div>
                         </div>
                         
                         <div className="flex items-center justify-between group cursor-pointer" onClick={() => setFilters(prev => ({...prev, excludeCitations: !prev.excludeCitations}))}>
                            <div>
                               <div className="text-sm font-bold text-gray-700">Exclude Citations</div>
                               <div className="text-[10px] text-gray-400">Ignore in-text citations</div>
                            </div>
                            <div className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${filters.excludeCitations ? 'bg-brand-500' : 'bg-gray-200'}`}>
                               <div className={`bg-white h-4 w-4 rounded-full shadow-sm transform transition-transform duration-200 ease-in-out ${filters.excludeCitations ? 'translate-x-5' : 'translate-x-0'}`}></div>
                            </div>
                         </div>
                      </div>
                   </div>

                   <div className="border-t border-gray-100 pt-6">
                      <h3 className="text-xs font-bold text-gray-900 uppercase tracking-widest mb-4">Thresholds</h3>
                      
                      <div className="space-y-6">
                         <div>
                            <div className="flex justify-between mb-2">
                               <label className="text-xs font-bold text-gray-600">Exclude matches &lt; {filters.smallMatchThreshold} words</label>
                            </div>
                            <input 
                              type="range" 
                              min="0" 
                              max="20" 
                              step="1"
                              value={filters.smallMatchThreshold}
                              onChange={(e) => setFilters(prev => ({...prev, smallMatchThreshold: parseInt(e.target.value)}))}
                              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
                            />
                            <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                               <span>0 (Off)</span>
                               <span>20 Words</span>
                            </div>
                         </div>

                         <div>
                            <div className="flex justify-between mb-2">
                               <label className="text-xs font-bold text-gray-600">Exclude sources &lt; {filters.smallSourceThreshold}%</label>
                            </div>
                            <input 
                              type="range" 
                              min="0" 
                              max="10" 
                              step="1"
                              value={filters.smallSourceThreshold}
                              onChange={(e) => setFilters(prev => ({...prev, smallSourceThreshold: parseInt(e.target.value)}))}
                              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-600"
                            />
                            <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                               <span>0% (Off)</span>
                               <span>10%</span>
                            </div>
                         </div>
                      </div>
                   </div>
                   
                   <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                      <div className="flex gap-2">
                         <div className="text-blue-500 mt-0.5"><TextInfoIcon /></div>
                         <div className="text-[11px] text-blue-800 leading-relaxed">
                            <span className="font-bold">Note:</span> Adjusting filters recalculates the Similarity Index instantly. Excluded matches will appear as regular text.
                         </div>
                      </div>
                   </div>
                </div>
             )}
           </div>
        </div>
      </div>

      {/* Hidden Export PDF Component */}
      <div className="fixed -left-[9999px] top-0">
        <div ref={pdfRef} className="bg-white w-[794px]">
            {/* Cover Page */}
            <div className="h-[1123px] p-[2.5cm] flex flex-col justify-between border-b-[20px] border-[#cf102d]">
               <div>
                  <ReportLogo />
                  <div className="mt-40">
                     <div className="text-5xl font-black text-gray-900 mb-6 leading-tight">{fileName}</div>
                     <div className="text-sm text-gray-400 uppercase tracking-[0.3em] font-bold">Similarity Assessment Report</div>
                  </div>
               </div>
               <div className="flex gap-24 py-24 border-y-2 border-gray-100">
                  <div className="text-center">
                      <div className="text-9xl font-black text-[#cf102d] leading-none mb-4">{result.similarityScore}%</div>
                      <div className="text-sm font-bold text-gray-400 uppercase tracking-widest">Total Similarity</div>
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-10 text-xs font-bold text-gray-500 uppercase tracking-wider">
                  <div>Submission Date: {new Date().toLocaleDateString()}</div>
                  <div>Word Count: {result.wordCount}</div>
                  <div>Report ID: TD-{Math.floor(100000 + Math.random() * 900000)}</div>
                  {/* Show active filters in PDF */}
                  {(filters.excludeQuotes || filters.excludeBibliography || filters.smallMatchThreshold > 0) && (
                     <div className="col-span-2 mt-4 text-brand-600">
                        Filters Applied: 
                        {filters.excludeQuotes && " [No Quotes]"}
                        {filters.excludeBibliography && " [No Bib]"}
                        {filters.smallMatchThreshold > 0 && ` [>${filters.smallMatchThreshold} words]`}
                     </div>
                  )}
               </div>
            </div>

            {/* Document Content Pages */}
            <div className="p-[2.5cm] pt-[1.5cm] min-h-[1123px]">
               <div className="text-justify leading-[2.6] font-serif text-[12.5pt] text-gray-900">
                  {result.segments.map((seg, idx) => {
                    const isMatch = seg.matchType !== 'none' && seg.sourceId;
                    const style = isMatch ? { backgroundColor: `${getSourceColor(seg.sourceId!)}15`, borderBottom: `1px solid ${getSourceColor(seg.sourceId!)}25` } : {};
                    return <span key={idx} style={style}>{seg.text} </span>;
                  })}
               </div>

               {/* Sources Appendix */}
               {result.sources.length > 0 && (
                 <div className="mt-32 pt-12 border-t border-gray-100">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-8">Primary Sources Overview</h3>
                    <div className="space-y-4">
                       {result.sources.map((src, i) => (
                         <div key={i} className="flex justify-between items-center border-b border-gray-50 pb-3 text-xs">
                            <span className="font-bold text-gray-700">{i+1}. {src.title}</span>
                            <span className="font-black text-[#cf102d]">{src.similarityPercentage}%</span>
                         </div>
                       ))}
                    </div>
                 </div>
               )}
            </div>
        </div>
      </div>
    </div>
  );
};

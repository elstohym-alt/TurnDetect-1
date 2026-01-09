
export interface MatchedSource {
  id: number;
  title: string;
  url: string;
  similarityPercentage: number;
  matchCount: number;
  type: 'internet' | 'publication' | 'student-paper';
}

export type MatchType = 'identical' | 'minor' | 'paraphrased' | 'none';

export interface TextSegment {
  text: string;
  matchType: MatchType;
  sourceId?: number;
  score?: number;
  isQuote?: boolean; // True if segment is a quote
  isCitation?: boolean; // True if segment is a citation
  isAI?: boolean; // True if segment is AI-generated
}

export interface AnalysisResult {
  similarityScore: number; 
  uniqueScore: number;
  aiScore: number; // New: Overall AI probability
  segments: TextSegment[];
  sources: MatchedSource[];
  wordCount: number;
  detectedLanguage: string;
  analysisDate: string;
}

// --- Paraphraser & Grammar ---

export type ParaphraseMode = 'Standard' | 'Fluency' | 'Formal' | 'Academic' | 'Simple' | 'Creative' | 'Expand' | 'Shorten';

export interface GrammarError {
  id: string;
  text: string; 
  suggestion: string; 
  type: 'spelling' | 'grammar' | 'punctuation';
  explanation: string;
  index: number; 
  length: number;
}

export interface GrammarResult {
  originalText: string;
  errors: GrammarError[];
  correctedText: string;
}

// --- AI Detector Standalone ---

export interface AIDetectionSegment {
  text: string;
  isAI: boolean; 
  confidence: number; 
}

export interface AIDetectionResult {
  aiScore: number; 
  humanScore: number;
  perplexityScore: number; 
  burstinessScore: number; 
  segments: AIDetectionSegment[];
  text: string;
}

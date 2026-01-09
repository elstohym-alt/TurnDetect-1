
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult, MatchedSource, TextSegment, MatchType, ParaphraseMode, GrammarResult, AIDetectionResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * دالة ذكية لإصلاح ملفات JSON المقتطعة. 
 * تقوم بإغلاق الأقواس المفتوحة لضمان عرض أكبر قدر ممكن من النص المحلل.
 */
const parseGeminiJson = (text: string) => {
  let cleaned = text.trim();
  cleaned = cleaned.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
  
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.warn("Truncated JSON detected, repairing...");
    const stack: string[] = [];
    let inString = false;
    let escaped = false;

    if ((cleaned.match(/"/g) || []).length % 2 !== 0) cleaned += '"';

    for (let i = 0; i < cleaned.length; i++) {
      const char = cleaned[i];
      if (char === '"' && !escaped) inString = !inString;
      if (!inString) {
        if (char === '{') stack.push('}');
        else if (char === '[') stack.push(']');
        else if (char === '}' || char === ']') stack.pop();
      }
      escaped = char === '\\' && !escaped;
    }

    cleaned = cleaned.replace(/,\s*$/, "");
    while (stack.length > 0) cleaned += stack.pop();

    try {
      return JSON.parse(cleaned);
    } catch (innerE) {
      throw new Error("المستند طويل جداً. يرجى محاولة تقسيم النص لضمان تحليل كامل.");
    }
  }
};

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    detectedLanguage: { type: Type.STRING },
    sources: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          title: { type: Type.STRING },
          url: { type: Type.STRING },
          type: { type: Type.STRING, enum: ["internet", "publication", "student-paper"] }
        },
        required: ["id", "title", "url", "type"]
      }
    },
    segments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          matchType: { type: Type.STRING, enum: ["identical", "minor", "none"] },
          sourceId: { type: Type.INTEGER, nullable: true },
          isQuote: { type: Type.BOOLEAN },
          isCitation: { type: Type.BOOLEAN }
        },
        required: ["text", "matchType", "isQuote", "isCitation"]
      }
    }
  },
  required: ["segments", "sources", "detectedLanguage"]
};

export const analyzeText = async (text: string): Promise<AnalysisResult> => {
  if (!text || text.trim().length < 15) throw new Error("النص قصير جداً.");
  const originalWordCount = text.trim().split(/\s+/).length;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `
        Analyze for Plagiarism ONLY. 
        Input Text: """${text}"""
        
        CRITICAL RULES:
        1. FULL REPRODUCTION: Return EVERY SINGLE WORD of the input text in the 'segments' array.
        2. NO SUMMARIZATION: Do not skip any paragraph or sentence.
        3. SOURCE MATCHING: Identify matches against global web sources.
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.1,
        maxOutputTokens: 25000, 
        thinkingConfig: { thinkingBudget: 2000 }
      },
    });

    const rawData = parseGeminiJson(response.text || "");
    let matchedWordsCount = 0;
    const sourceStats = new Map<number, { wordCount: number, matchCount: number }>();

    const processedSegments: TextSegment[] = (rawData.segments || []).map((seg: any) => {
      const segText = seg.text || "";
      const segWordCount = segText.trim().split(/\s+/).filter(w => w.length > 0).length;

      const isMatch = seg.matchType !== 'none' && seg.sourceId && !seg.isQuote && !seg.isCitation;
      if (isMatch) {
        matchedWordsCount += segWordCount;
        const current = sourceStats.get(seg.sourceId!) || { wordCount: 0, matchCount: 0 };
        sourceStats.set(seg.sourceId!, { 
          wordCount: current.wordCount + segWordCount, 
          matchCount: current.matchCount + 1 
        });
      }

      return { 
        text: segText, 
        matchType: (seg.matchType as MatchType) || 'none', 
        sourceId: seg.sourceId,
        isQuote: !!seg.isQuote, 
        isCitation: !!seg.isCitation,
        isAI: false 
      };
    });

    const finalSimilarityScore = Math.min(Math.round((matchedWordsCount / originalWordCount) * 100), 100);

    const enrichedSources: MatchedSource[] = (rawData.sources || []).map((src: any) => {
      const stats = sourceStats.get(src.id) || { wordCount: 0, matchCount: 0 };
      return {
        id: src.id,
        title: src.title || "Source " + src.id,
        url: src.url || "#",
        similarityPercentage: Math.round((stats.wordCount / originalWordCount) * 100),
        matchCount: stats.matchCount,
        type: src.type || 'internet'
      };
    }).filter(s => s.matchCount > 0).sort((a, b) => b.similarityPercentage - a.similarityPercentage);

    return {
      similarityScore: finalSimilarityScore,
      uniqueScore: 100 - finalSimilarityScore,
      aiScore: 0, 
      sources: enrichedSources,
      segments: processedSegments,
      wordCount: originalWordCount,
      detectedLanguage: rawData.detectedLanguage || "auto",
      analysisDate: new Date().toISOString()
    };
  } catch (error: any) {
    throw new Error(error.message || "فشل تحليل الانتحال.");
  }
};

export const detectAIContent = async (text: string): Promise<AIDetectionResult> => {
   const schema: Schema = {
      type: Type.OBJECT,
      properties: {
         perplexityScore: { type: Type.NUMBER },
         burstinessScore: { type: Type.NUMBER },
         segments: {
            type: Type.ARRAY,
            items: {
               type: Type.OBJECT,
               properties: {
                  text: { type: Type.STRING },
                  isAI: { type: Type.BOOLEAN },
                  confidence: { type: Type.NUMBER }
               },
               required: ["text", "isAI", "confidence"]
            }
         }
      },
      required: ["perplexityScore", "burstinessScore", "segments"]
   };

   try {
     const response = await ai.models.generateContent({
       model: 'gemini-3-pro-preview', 
       contents: `
        Analyze for AI Content ONLY.
        Text: """${text}"""
        RULE: Return the FULL text in segments. Mark AI parts clearly.
       `,
       config: { 
         responseMimeType: "application/json", 
         responseSchema: schema, 
         maxOutputTokens: 25000 
       }
     });

     const result = parseGeminiJson(response.text || "");
     let totalWords = 0;
     let aiWords = 0;
     const segments = result.segments || [];
     
     segments.forEach((seg: any) => {
        const count = seg.text.trim().split(/\s+/).filter(w => w.length > 0).length;
        totalWords += count;
        if (seg.isAI && (seg.confidence || 0) > 0.5) aiWords += count;
     });

     return {
        aiScore: totalWords > 0 ? Math.round((aiWords / totalWords) * 100) : 0,
        humanScore: totalWords > 0 ? 100 - Math.round((aiWords / totalWords) * 100) : 100,
        perplexityScore: result.perplexityScore || 0,
        burstinessScore: result.burstinessScore || 0,
        segments: segments,
        text: text
     };
   } catch (error) {
     throw new Error("فشل فحص الذكاء الاصطناعي.");
   }
};

export const paraphraseText = async (text: string, mode: ParaphraseMode = 'Standard'): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Paraphrase this text in ${mode} mode: "${text}"`,
    });
    return response.text.trim();
  } catch (error) {
    throw new Error("Failed to paraphrase text.");
  }
};

export const checkGrammar = async (text: string): Promise<GrammarResult> => {
   const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      errors: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            text: { type: Type.STRING },
            suggestion: { type: Type.STRING },
            type: { type: Type.STRING, enum: ["spelling", "grammar", "punctuation"] },
            explanation: { type: Type.STRING },
            index: { type: Type.INTEGER },
            length: { type: Type.INTEGER }
          },
          required: ["id", "text", "suggestion", "type", "explanation", "index", "length"]
        }
      },
      correctedText: { type: Type.STRING }
    },
    required: ["errors", "correctedText"]
  };
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Fix grammar for: "${text}"`,
      config: { responseMimeType: "application/json", responseSchema: schema }
    });
    const result = parseGeminiJson(response.text || "");
    return { originalText: text, errors: result.errors || [], correctedText: result.correctedText || text };
  } catch (error) {
    throw new Error("Failed to check grammar.");
  }
};

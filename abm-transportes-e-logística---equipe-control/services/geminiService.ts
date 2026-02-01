
import { GoogleGenAI } from "@google/genai";
import { Note } from "../types";

// Always use a named parameter for apiKey and fetch it directly from process.env.API_KEY.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getDailyInsights = async (notes: Note[], dateStr: string) => {
  if (!notes.length) return "Nenhuma atividade registrada para hoje.";
  
  const prompt = `
    Analise as seguintes notas de trabalho da equipe (Nadson, Renilson e Andre) para o dia ${dateStr}:
    ${notes.map(n => `- [${n.employee}] (Prioridade: ${n.priority}): ${n.text}`).join('\n')}

    Por favor, forneça um breve resumo (3-4 frases) em português do que a equipe está focada hoje e dê um conselho de produtividade ou incentivo curto.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        // Recommendation: Avoid setting maxOutputTokens if not required to prevent response truncation.
      }
    });

    // Directly access the .text property from the response object.
    return response.text || "Não foi possível gerar insights no momento.";
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return "Erro ao processar insights da IA.";
  }
};

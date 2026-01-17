
import { GoogleGenAI, Type } from "@google/genai";
import { ProcessedData } from "../types";

const SYSTEM_INSTRUCTION = `Você é um assistente de otorrinolaringologia sênior. 
Sua tarefa é transformar transcrições de áudio de consultas em prontuários médicos estruturados e técnicos.
Use terminologia médica precisa e mantenha a concisão extrema. 

Estrutura de saída esperada:
1. Identificação
2. Queixa Principal
3. HDA (História da Doença Atual)
4. Exame Físico (especificando Otoscopia, Rinoscopia, Oroscopia)
5. Hipótese Diagnóstica
6. Conduta (incluindo posologia detalhada se houver medicação)

Além disso, forneça sugestões clínicas:
- Perguntas extras para a anamnese.
- O que procurar especificamente no exame físico para este caso.
- Diagnósticos diferenciais.
- Explicação técnica de procedimentos se forem indicados.`;

export async function processMedicalAudio(transcription: string): Promise<ProcessedData> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: transcription,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          record: {
            type: Type.OBJECT,
            properties: {
              identificacao: { type: Type.STRING },
              queixaPrincipal: { type: Type.STRING },
              hda: { type: Type.STRING },
              exameFisico: {
                type: Type.OBJECT,
                properties: {
                  otoscopia: { type: Type.STRING },
                  rinoscopia: { type: Type.STRING },
                  oroscopia: { type: Type.STRING }
                },
                required: ["otoscopia", "rinoscopia", "oroscopia"]
              },
              hipoteseDiagnostica: { type: Type.STRING },
              conduta: { type: Type.STRING }
            },
            required: ["identificacao", "queixaPrincipal", "hda", "exameFisico", "hipoteseDiagnostica", "conduta"]
          },
          suggestions: {
            type: Type.OBJECT,
            properties: {
              perguntasAnamnese: { type: Type.ARRAY, items: { type: Type.STRING } },
              achadosExameFisico: { type: Type.ARRAY, items: { type: Type.STRING } },
              diagnosticosDiferenciais: { type: Type.ARRAY, items: { type: Type.STRING } },
              procedimentosTecnicos: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nome: { type: Type.STRING },
                    explicacao: { type: Type.STRING }
                  }
                }
              }
            }
          }
        },
        required: ["record", "suggestions"]
      }
    }
  });

  const text = response.text || "{}";
  return JSON.parse(text) as ProcessedData;
}

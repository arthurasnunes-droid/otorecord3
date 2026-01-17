
export interface MedicalRecord {
  identificacao: string;
  queixaPrincipal: string;
  hda: string;
  exameFisico: {
    otoscopia: string;
    rinoscopia: string;
    oroscopia: string;
  };
  hipoteseDiagnostica: string;
  conduta: string;
}

export interface AiSuggestions {
  perguntasAnamnese: string[];
  achadosExameFisico: string[];
  diagnosticosDiferenciais: string[];
  procedimentosTecnicos: {
    nome: string;
    explicacao: string;
  }[];
}

export interface ProcessedData {
  record: MedicalRecord;
  suggestions: AiSuggestions;
}

export interface Shortcuts {
  toggleRecording: string;
  copyClipboard: string;
}

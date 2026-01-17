
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { OtoIcon, DEFAULT_SHORTCUTS } from './constants.tsx';
import { ProcessedData, Shortcuts } from './types.ts';
import { processMedicalAudio } from './services/geminiService.ts';

const App: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [result, setResult] = useState<ProcessedData | null>(null);
  const [timer, setTimer] = useState(0);
  const [shortcuts] = useState<Shortcuts>(DEFAULT_SHORTCUTS);
  const [showPermissionHint, setShowPermissionHint] = useState(false);
  
  const recognitionRef = useRef<any>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const silenceTimeoutRef = useRef<number | null>(null);

  // Initialize Web Speech API
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'pt-BR';

      recognitionRef.current.onstart = () => {
        setShowPermissionHint(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        if (event.error === 'not-allowed') {
          alert('Permissão de microfone negada. Por favor, habilite o microfone nas configurações do navegador.');
        }
        setIsRecording(false);
        setShowPermissionHint(false);
      };

      recognitionRef.current.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const currentText = (finalTranscript || interimTranscript).toLowerCase();
        setTranscription(prev => prev + ' ' + finalTranscript);

        const farewells = ['tchau', 'até logo', 'obrigado doutor', 'obrigada doutor', 'passar bem', 'até a próxima'];
        const detectedFarewell = farewells.some(word => currentText.includes(word));

        if (detectedFarewell) {
          if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
          silenceTimeoutRef.current = window.setTimeout(() => {
            stopRecording();
          }, 3000);
        }
      };
    }
  }, []);

  const startRecording = useCallback(() => {
    if (!recognitionRef.current) return;
    setTranscription('');
    setResult(null);
    setTimer(0);
    setIsRecording(true);
    setShowPermissionHint(true);
    
    try {
      recognitionRef.current.start();
      timerIntervalRef.current = window.setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    } catch (e) {
      console.error(e);
      setIsRecording(false);
      setShowPermissionHint(false);
    }
  }, []);

  const stopRecording = useCallback(async () => {
    if (!recognitionRef.current) return;
    setIsRecording(false);
    setShowPermissionHint(false);
    try {
      recognitionRef.current.stop();
    } catch (e) {}
    
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
    
    setIsProcessing(true);
    try {
      const processed = await processMedicalAudio(transcription);
      setResult(processed);
    } catch (error) {
      console.error("Erro no processamento:", error);
      alert("Houve um erro ao processar o prontuário. Verifique sua conexão e chave de API.");
    } finally {
      setIsProcessing(false);
    }
  }, [transcription]);

  const toggleRecording = useCallback(() => {
    if (isRecording) stopRecording();
    else startRecording();
  }, [isRecording, startRecording, stopRecording]);

  const copyToClipboard = useCallback(() => {
    if (!result) return;
    const text = `
PRONTUÁRIO MÉDICO - OTORRINOLARINGOLOGIA
---------------------------------------
IDENTIFICAÇÃO: ${result.record.identificacao}
QUEIXA PRINCIPAL: ${result.record.queixaPrincipal}
HDA: ${result.record.hda}

EXAME FÍSICO:
- Otoscopia: ${result.record.exameFisico.otoscopia}
- Rinoscopia: ${result.record.exameFisico.rinoscopia}
- Oroscopia: ${result.record.exameFisico.oroscopia}

HIPÓTESE DIAGNÓSTICA: ${result.record.hipoteseDiagnostica}
CONDUTA: ${result.record.conduta}
    `.trim();

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => alert('Prontuário copiado!'));
    } else {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      alert('Prontuário copiado!');
    }
  }, [result]);

  const shareOnWhatsApp = () => {
    const text = "Olá Colega! Estou usando o OtoRecord para gerar prontuários de otorrino via IA. É incrível! Teste aqui: " + window.location.href;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === shortcuts.toggleRecording) {
        e.preventDefault();
        toggleRecording();
      }
      if (e.key === shortcuts.copyClipboard) {
        e.preventDefault();
        copyToClipboard();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts, toggleRecording, copyToClipboard]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 relative">
      {showPermissionHint && (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-md flex items-start justify-center pt-20 px-4">
          <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-md w-full text-center border-4 border-blue-500 animate-in zoom-in duration-300">
            <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="fas fa-microphone text-3xl animate-bounce"></i>
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-4">Permissão Necessária</h3>
            <p className="text-slate-600 mb-6 leading-relaxed">
              Para gravar a consulta, clique em <strong>"Permitir"</strong> na caixa que aparece no topo do seu navegador.
            </p>
            <div className="p-4 bg-blue-50 rounded-xl text-blue-700 text-sm font-medium">
              Aguardando acesso ao microfone...
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <OtoIcon className="w-10 h-10 text-blue-600" />
          <h1 className="text-2xl font-bold tracking-tight text-blue-600">OtoRecord</h1>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <button 
            onClick={shareOnWhatsApp}
            className="flex items-center gap-2 px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-xs md:text-sm font-semibold transition-all shadow-sm"
            title="Compartilhar com Colegas"
          >
            <i className="fab fa-whatsapp text-lg"></i>
            <span className="hidden sm:inline">Compartilhar</span>
          </button>
          <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium border border-blue-100">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            Dr. Especialista
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200 flex flex-col items-center text-center">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 transition-all duration-500 ${isRecording ? 'bg-red-50 text-red-500 ring-8 ring-red-50/50' : 'bg-blue-50 text-blue-600'}`}>
              <i className={`fas ${isRecording ? 'fa-microphone pulse-red' : 'fa-microphone-lines'} text-4xl`}></i>
            </div>
            
            <h2 className="text-xl font-bold mb-2">
              {isRecording ? 'Gravando Anamnese...' : isProcessing ? 'Processando IA...' : 'Pronto para Gravar'}
            </h2>
            <p className="text-slate-500 text-sm mb-6 leading-relaxed">
              Pressione <span className="font-bold bg-slate-100 px-1 rounded">{shortcuts.toggleRecording}</span> para {isRecording ? 'parar' : 'iniciar'}. O OtoRecord detectará o fim da consulta automaticamente.
            </p>

            <div className="text-4xl font-mono font-bold text-slate-800 mb-8 tabular-nums">
              {formatTime(timer)}
            </div>

            <button
              onClick={toggleRecording}
              disabled={isProcessing}
              className={`w-full py-4 rounded-2xl font-bold text-lg transition-all active:scale-95 shadow-lg ${
                isRecording 
                  ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-200' 
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200'
              } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isRecording ? 'Parar Agora' : 'Iniciar Consulta'}
            </button>
          </div>

          {result && (
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <i className="fas fa-lightbulb text-amber-500"></i>
                Sugestões Clínicas
              </h3>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">Dúvidas a Esclarecer</h4>
                  <ul className="space-y-2">
                    {result.suggestions.perguntasAnamnese.map((p, i) => (
                      <li key={i} className="text-sm bg-slate-50 p-3 rounded-xl border border-slate-100">{p}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-400 mb-2">Atenção no Exame</h4>
                  <ul className="space-y-2">
                    {result.suggestions.achadosExameFisico.map((a, i) => (
                      <li key={i} className="text-sm bg-slate-50 p-3 rounded-xl border border-slate-100">{a}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-8">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden min-h-[600px] flex flex-col">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white/50 backdrop-blur-md">
              <h2 className="font-bold text-lg">Prontuário Estruturado</h2>
              {result && (
                <button 
                  onClick={copyToClipboard}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-all"
                >
                  <i className="fas fa-copy"></i>
                  Copiar ({shortcuts.copyClipboard})
                </button>
              )}
            </div>

            <div className="flex-1 p-8 space-y-8 overflow-y-auto">
              {isProcessing ? (
                <div className="flex flex-col items-center justify-center h-full space-y-4">
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-slate-500 animate-pulse font-medium">A IA está estruturando seu prontuário...</p>
                </div>
              ) : result ? (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase text-blue-500 tracking-wider">Identificação</label>
                      <p className="text-slate-800 leading-relaxed font-medium">{result.record.identificacao}</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase text-blue-500 tracking-wider">Queixa Principal</label>
                      <p className="text-slate-800 leading-relaxed font-medium">{result.record.queixaPrincipal}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-blue-500 tracking-wider">HDA</label>
                    <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">{result.record.hda}</p>
                  </div>

                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4">
                    <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">Exame Físico Detalhado</label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-slate-500">Otoscopia</span>
                        <p className="text-sm text-slate-800">{result.record.exameFisico.otoscopia}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-slate-500">Rinoscopia</span>
                        <p className="text-sm text-slate-800">{result.record.exameFisico.rinoscopia}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs font-semibold text-slate-500">Oroscopia</span>
                        <p className="text-sm text-slate-800">{result.record.exameFisico.oroscopia}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100/50 space-y-2">
                      <label className="text-xs font-bold uppercase text-blue-600 tracking-wider">Hipótese Diagnóstica</label>
                      <p className="text-slate-900 font-bold leading-relaxed">{result.record.hipoteseDiagnostica}</p>
                    </div>
                    <div className="bg-green-50/50 p-6 rounded-2xl border border-green-100/50 space-y-2">
                      <label className="text-xs font-bold uppercase text-green-600 tracking-wider">Conduta e Prescrição</label>
                      <p className="text-slate-900 leading-relaxed whitespace-pre-wrap text-sm">{result.record.conduta}</p>
                    </div>
                  </div>

                  {result.suggestions.procedimentosTecnicos.length > 0 && (
                    <div className="pt-8 border-t border-slate-100 space-y-4">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Guia de Procedimentos</h3>
                      <div className="grid grid-cols-1 gap-4">
                        {result.suggestions.procedimentosTecnicos.map((proc, i) => (
                          <details key={i} className="group bg-slate-50 rounded-xl overflow-hidden border border-slate-100">
                            <summary className="p-4 cursor-pointer font-semibold text-slate-700 flex justify-between items-center list-none">
                              {proc.nome}
                              <i className="fas fa-chevron-down group-open:rotate-180 transition-transform"></i>
                            </summary>
                            <div className="px-4 pb-4 text-sm text-slate-600 leading-relaxed">
                              {proc.explicacao}
                            </div>
                          </details>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-30">
                  <OtoIcon className="w-24 h-24" />
                  <div>
                    <p className="text-lg font-medium">Nenhum prontuário gerado ainda.</p>
                    <p className="text-sm">Inicie a gravação para capturar a consulta.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;


import React from 'react';
import { Shortcuts } from '../types';

interface SettingsProps {
  shortcuts: Shortcuts;
  setShortcuts: (s: Shortcuts) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ shortcuts, setShortcuts, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">Configurações e Ajuda</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
             <i className="fas fa-times text-xl"></i>
          </button>
        </div>
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          <section>
            <h3 className="text-sm font-bold text-blue-600 uppercase mb-3">Atalhos de Teclado</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Iniciar/Parar Gravação</label>
                <input 
                  type="text" 
                  value={shortcuts.toggleRecording}
                  onChange={(e) => setShortcuts({ ...shortcuts, toggleRecording: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Copiar Prontuário</label>
                <input 
                  type="text" 
                  value={shortcuts.copyClipboard}
                  onChange={(e) => setShortcuts({ ...shortcuts, copyClipboard: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
              </div>
            </div>
          </section>

          <section className="pt-4 border-t border-gray-100">
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
              <h3 className="text-sm font-bold text-blue-800 mb-1">Informações</h3>
              <p className="text-xs text-blue-600 leading-relaxed">
                O OtoRecord utiliza IA avançada para converter sua voz em documentos médicos técnicos. Os atalhos definidos acima permitem operar o sistema sem tirar as mãos do teclado durante o atendimento.
              </p>
            </div>
          </section>
        </div>
        <div className="p-6 bg-gray-50 flex justify-end">
          <button 
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
          >
            Salvar e Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

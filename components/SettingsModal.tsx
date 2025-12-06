
import React from 'react';
import { X, Save } from 'lucide-react';
import { AppSettings } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const [localSettings, setLocalSettings] = React.useState<AppSettings>(settings);

  // Sync internal state when settings prop changes
  React.useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-slate-700 bg-slate-800/50">
          <h2 className="text-xl font-bold text-white">Pengaturan Kamera</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          
          {/* Resolution */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Resolusi Gambar</label>
            <div className="grid grid-cols-3 gap-2">
              {['high', 'medium', 'low'].map((opt) => (
                <button
                  key={opt}
                  onClick={() => setLocalSettings(prev => ({ ...prev, resolution: opt as any }))}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                    localSettings.resolution === opt 
                    ? 'bg-indigo-600 border-indigo-500 text-white' 
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {opt === 'high' ? 'Tinggi' : opt === 'medium' ? 'Sedang' : 'Rendah'}
                </button>
              ))}
            </div>
          </div>

          {/* Aspect Ratio */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Rasio Aspek</label>
            <div className="grid grid-cols-3 gap-2">
              {['16:9', '4:3', '1:1'].map((opt) => (
                <button
                  key={opt}
                  onClick={() => setLocalSettings(prev => ({ ...prev, aspectRatio: opt as any }))}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                    localSettings.aspectRatio === opt 
                    ? 'bg-indigo-600 border-indigo-500 text-white' 
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Timer */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Timer (Penghitung Waktu)</label>
            <div className="grid grid-cols-4 gap-2">
              {[0, 3, 5, 10].map((sec) => (
                <button
                  key={sec}
                  onClick={() => setLocalSettings(prev => ({ ...prev, timerDelay: sec }))}
                  className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                    localSettings.timerDelay === sec 
                    ? 'bg-indigo-600 border-indigo-500 text-white' 
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  {sec === 0 ? 'Mati' : `${sec}s`}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-800/50 border-t border-slate-700 flex justify-end space-x-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-slate-300 hover:text-white font-medium transition-colors"
          >
            Batal
          </button>
          <button 
            onClick={handleSave}
            className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium flex items-center space-x-2 transition-all shadow-lg shadow-indigo-500/20"
          >
            <Save size={18} />
            <span>Simpan</span>
          </button>
        </div>
      </div>
    </div>
  );
};

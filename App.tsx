
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Camera, RefreshCw, Wifi, WifiOff, Image as ImageIcon, Zap, UploadCloud, ExternalLink, Settings } from 'lucide-react';
import { analyzePhoto } from './services/geminiService';
import { PhotoData, SyncStatus, AppSettings } from './types';
import { RecentFeed } from './components/RecentFeed';
import { StatsCard } from './components/StatsCard';
import { SettingsModal } from './components/SettingsModal';

const ALBUM_URL = "https://photos.app.goo.gl/nR1PgRpnsvKjCaTY8";

const DEFAULT_SETTINGS: AppSettings = {
  resolution: 'high',
  aspectRatio: '16:9',
  timerDelay: 0
};

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [processingQueue, setProcessingQueue] = useState<string[]>([]);
  const [online, setOnline] = useState(navigator.onLine);
  
  // Settings & UI State
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('lensaNikahSettings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Stats derivation
  const totalShots = photos.length;
  const pendingSync = photos.filter(p => p.syncStatus !== SyncStatus.COMPLETED).length;
  const avgRating = photos.reduce((acc, curr) => acc + (curr.aiAnalysis?.rating || 0), 0) / (photos.length || 1);

  // Network listener
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Save settings to local storage
  const handleSaveSettings = (newSettings: AppSettings) => {
    setSettings(newSettings);
    localStorage.setItem('lensaNikahSettings', JSON.stringify(newSettings));
  };

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment', 
          width: { ideal: 3840 }, // Request high res, we crop later
          height: { ideal: 2160 } 
        } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsCameraActive(true);
    } catch (err) {
      console.error("Camera access denied:", err);
      alert("Tidak dapat mengakses kamera. Mohon cek izin akses.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };

  // Simulate Album Upload
  const uploadToAlbum = useCallback(async (photoId: string, filename: string) => {
    setPhotos(prev => prev.map(p => p.id === photoId ? { ...p, syncStatus: SyncStatus.UPLOADING } : p));
    
    await new Promise(resolve => setTimeout(resolve, 2500 + Math.random() * 2000)); // Simulate upload time

    setPhotos(prev => prev.map(p => p.id === photoId ? { ...p, syncStatus: SyncStatus.COMPLETED } : p));
  }, []);

  const takeShot = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    
    // Ensure video is ready
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return;

    // Aspect Ratio Logic (Crop)
    const ratioMap: Record<string, number> = { '16:9': 16/9, '4:3': 4/3, '1:1': 1 };
    const targetRatio = ratioMap[settings.aspectRatio];
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const srcRatio = srcW / srcH;

    let cropW, cropH, cropX, cropY;

    if (srcRatio > targetRatio) {
      // Source is wider than target, crop width (sides)
      cropH = srcH;
      cropW = srcH * targetRatio;
      cropX = (srcW - cropW) / 2;
      cropY = 0;
    } else {
      // Source is taller, crop height (top/bottom)
      cropW = srcW;
      cropH = srcW / targetRatio;
      cropX = 0;
      cropY = (srcH - cropH) / 2;
    }

    // Resolution Logic (Scaling)
    let scale = 1;
    if (settings.resolution === 'medium') scale = 0.75;
    if (settings.resolution === 'low') scale = 0.5;

    const canvas = canvasRef.current;
    canvas.width = cropW * scale;
    canvas.height = cropH * scale;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw cropped image
    ctx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const newId = crypto.randomUUID();

    const newPhoto: PhotoData = {
      id: newId,
      url: dataUrl,
      timestamp: Date.now(),
      syncStatus: SyncStatus.PENDING,
    };

    setPhotos(prev => [newPhoto, ...prev]);
    setProcessingQueue(prev => [...prev, newId]);

    // AI Analysis
    try {
      const analysis = await analyzePhoto(dataUrl);
      
      setPhotos(prev => prev.map(p => {
        if (p.id === newId) {
          return { ...p, aiAnalysis: analysis };
        }
        return p;
      }));
      setProcessingQueue(prev => prev.filter(id => id !== newId));

      if (navigator.onLine) {
        uploadToAlbum(newId, analysis.suggestedFilename);
      }
    } catch (e) {
      console.error("Pipeline failed", e);
      setProcessingQueue(prev => prev.filter(id => id !== newId));
      setPhotos(prev => prev.map(p => p.id === newId ? { ...p, syncStatus: SyncStatus.FAILED } : p));
    }
  }, [settings, uploadToAlbum]);

  const triggerCapture = () => {
    if (settings.timerDelay > 0) {
      setCountdown(settings.timerDelay);
      let currentCount = settings.timerDelay;
      
      const timer = setInterval(() => {
        currentCount--;
        setCountdown(currentCount);
        if (currentCount <= 0) {
          clearInterval(timer);
          setCountdown(null);
          takeShot();
        }
      }, 1000);
    } else {
      takeShot();
    }
  };

  // Retry uploads effect
  useEffect(() => {
    if (online) {
      const pendingPhotos = photos.filter(p => p.syncStatus === SyncStatus.PENDING && p.aiAnalysis);
      pendingPhotos.forEach(p => {
        uploadToAlbum(p.id, p.aiAnalysis!.suggestedFilename);
      });
    }
  }, [online, photos, uploadToAlbum]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-indigo-500/30">
      
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        settings={settings}
        onSave={handleSaveSettings}
      />

      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Camera className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-none">LensaNikah AI</h1>
              <p className="text-xs text-slate-400">Asisten Foto Pernikahan</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border ${online ? 'border-green-500/30 bg-green-500/10 text-green-400' : 'border-red-500/30 bg-red-500/10 text-red-400'}`}>
              {online ? <Wifi size={14} /> : <WifiOff size={14} />}
              <span className="text-xs font-bold hidden sm:inline">{online ? 'TERHUBUNG' : 'OFFLINE'}</span>
            </div>
            
            {processingQueue.length > 0 && (
              <div className="flex items-center space-x-2 text-indigo-400 animate-pulse">
                <RefreshCw size={16} className="animate-spin" />
                <span className="text-xs hidden sm:inline">Memproses AI...</span>
              </div>
            )}

            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Settings size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Camera & Controls */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Viewfinder Area */}
          <div className="relative rounded-2xl overflow-hidden bg-black shadow-2xl border border-slate-800 aspect-video group">
            {!isCameraActive ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 space-y-4 bg-slate-900/50">
                <div className="p-4 rounded-full bg-slate-800">
                  <Camera size={48} className="opacity-50" />
                </div>
                <p>Kamera Dijeda</p>
                <button 
                  onClick={startCamera}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium transition-colors"
                >
                  Aktifkan Kamera
                </button>
              </div>
            ) : (
              <>
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted
                  className="w-full h-full object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
                
                {/* Timer Overlay */}
                {countdown !== null && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-20 backdrop-blur-sm">
                    <span className="text-9xl font-bold text-white animate-bounce drop-shadow-2xl">
                      {countdown}
                    </span>
                  </div>
                )}

                {/* Overlay Controls */}
                <div className="absolute bottom-6 left-0 right-0 flex justify-center items-center space-x-8 z-10">
                  <button 
                    onClick={stopCamera}
                    className="p-3 rounded-full bg-slate-900/50 backdrop-blur text-white hover:bg-red-500/80 transition-all border border-white/10"
                    title="Matikan Kamera"
                  >
                    <WifiOff size={20} />
                  </button>

                  <button 
                    onClick={triggerCapture}
                    disabled={countdown !== null}
                    className="p-1 rounded-full border-2 border-white/80 hover:scale-105 active:scale-95 transition-transform disabled:opacity-50 disabled:scale-100"
                  >
                    <div className="w-16 h-16 rounded-full bg-white border-4 border-slate-900 shadow-lg flex items-center justify-center">
                      {settings.timerDelay > 0 && countdown === null && (
                        <span className="text-slate-900 font-bold text-xs">{settings.timerDelay}s</span>
                      )}
                    </div>
                  </button>
                  
                  <div className="p-3 rounded-full bg-slate-900/50 backdrop-blur text-white border border-white/10">
                    <span className="text-xs font-mono">{photos.length} FOTO</span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
             <StatsCard 
               label="Total Foto" 
               value={totalShots} 
               icon={ImageIcon} 
               color="text-indigo-400"
             />
             <StatsCard 
               label="Antrean Cloud" 
               value={pendingSync} 
               icon={UploadCloud} 
               subtext={online ? "Menyinkronkan..." : "Menunggu koneksi"}
               color={pendingSync > 0 ? "text-amber-400" : "text-green-400"}
             />
             <StatsCard 
               label="Kualitas AI" 
               value={avgRating > 0 ? avgRating.toFixed(1) : "-"} 
               icon={Zap} 
               subtext="Skor Komposisi"
               color="text-yellow-400"
             />
          </div>

          {/* Integration Note */}
          <div className="bg-indigo-900/20 border border-indigo-500/20 rounded-lg p-4 flex items-start space-x-3">
             <UploadCloud className="text-indigo-400 mt-1 flex-shrink-0" size={20} />
             <div className="flex-1">
               <h3 className="text-indigo-200 font-medium text-sm">Sinkronisasi Otomatis ke Google Photos</h3>
               <p className="text-indigo-300/70 text-xs mt-1 mb-2">
                 Foto dianalisis secara otomatis, diberi nama oleh AI, dan diunggah ke album pernikahan bersama.
               </p>
               <a 
                 href={ALBUM_URL} 
                 target="_blank" 
                 rel="noopener noreferrer"
                 className="inline-flex items-center text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors bg-indigo-500/10 px-2 py-1 rounded border border-indigo-500/20"
               >
                 Lihat Album Bersama <ExternalLink size={12} className="ml-1.5" />
               </a>
             </div>
          </div>

        </div>

        {/* Right Col: Feed */}
        <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-xl flex flex-col overflow-hidden h-[600px] lg:h-auto">
          <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-800/50">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <ImageIcon size={16} /> Foto Terbaru
            </h2>
            <span className="text-xs text-slate-500 font-mono">FEED LANGSUNG</span>
          </div>
          <div className="flex-1 overflow-hidden relative">
            <RecentFeed photos={photos} />
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  Home, 
  Play, 
  Square, 
  Save, 
  Cpu, 
  Activity, 
  Leaf, 
  Zap,
  ChevronLeft,
  Settings,
  AlertCircle,
  Flashlight,
  Volume2,
  VolumeX,
  Battery,
  Clock,
  Search
} from 'lucide-react';
import { useVisionProcessor } from './hooks/useVisionProcessor';
import { useWebSerial } from './hooks/useWebSerial';
import { Logo } from './components/Logo';
import { TrainingSimulator } from './components/TrainingSimulator';
import { Brain } from 'lucide-react';

type Screen = 'home' | 'detector';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [manualBrush, setManualBrush] = useState(false);
  const [flashlight, setFlashlight] = useState(false);
  const [voiceAlerts, setVoiceAlerts] = useState(true);
  const [debugMode, setDebugMode] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const { canvasRef, stats, sensitivity, setSensitivity, zoom, setZoom } = useVisionProcessor(videoRef, isCameraActive, debugMode);
  const { connected, connect, disconnect, sendData, error: serialError } = useWebSerial();

  // Real-time clock effect
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDateTime = () => {
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    };
    return currentTime.toLocaleDateString('en-US', options);
  };

  // Voice Alerts Logic
  const speak = (text: string) => {
    if (!voiceAlerts) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.2;
    window.speechSynthesis.speak(utterance);
  };

  // Sync data to Arduino when stats or manual control change
  useEffect(() => {
    if (connected && isCameraActive) {
      const finalBrush = manualBrush ? 'ON' : stats.brush;
      sendData({ ...stats, brush: finalBrush });
      
      // Voice alert for weed detection
      if (stats.weed > 0 && stats.paddy === 0) {
        // Debounce voice alerts
        if (!window.speechSynthesis.speaking) {
          speak("Weed detected. Clearing.");
        }
      }
    }
  }, [stats, connected, isCameraActive, manualBrush]);

  const startCamera = async () => {
    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
      } catch (e) {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsCameraActive(true);
        setSessionStartTime(Date.now());
        speak("System active. Monitoring field.");
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      alert('Could not access camera. Please ensure permissions are granted.');
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsCameraActive(false);
      setSessionStartTime(null);
      speak("System stopped.");
    }
  };

  const toggleFlashlight = async () => {
    if (!videoRef.current || !videoRef.current.srcObject) return;
    const track = (videoRef.current.srcObject as MediaStream).getVideoTracks()[0];
    try {
      // @ts-ignore - torch might not be in types
      await track.applyConstraints({ advanced: [{ torch: !flashlight }] });
      setFlashlight(!flashlight);
    } catch (e) {
      console.error("Flashlight not supported on this device");
      alert("Flashlight not supported on this device.");
    }
  };

  const getSessionDuration = () => {
    if (!sessionStartTime) return "00:00:00";
    const diff = Math.floor((Date.now() - sessionStartTime) / 1000);
    const hrs = Math.floor(diff / 3600);
    const mins = Math.floor((diff % 3600) / 60);
    const secs = diff % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex flex-col overflow-hidden relative">
      {/* Background Image Layer */}
      <div 
        className="absolute inset-0 z-[-1] opacity-20 grayscale"
        style={{ 
          backgroundImage: 'url("https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&q=80&w=2000")',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
      />
      
      <AnimatePresence mode="wait">
        {currentScreen === 'home' ? (
          <motion.div
            key="home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center p-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mb-12"
            >
              <div className="relative mx-auto mb-6">
                <Logo size="lg" className="mx-auto" />
                <div className="mt-8">
                  <h1 className="text-4xl font-bold tracking-tighter text-emerald-500">
                    SMART WEEDING SYSTEM
                  </h1>
                  <p className="text-[10px] font-bold text-emerald-400/60 tracking-[0.4em] mt-2 uppercase">Precision Vision Engine v2.5</p>
                </div>
              </div>
              
              <div className="flex flex-col items-center gap-1">
                <div className="hardware-card px-6 py-2 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-mono text-emerald-400 uppercase tracking-[0.2em]">
                    {formatDateTime()}
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setCurrentScreen('detector')}
              className="px-12 py-4 bg-emerald-600 text-white font-bold rounded-lg shadow-lg hover:bg-emerald-500 transition-colors flex items-center gap-3"
            >
              <Play className="w-5 h-5 fill-current" />
              LAUNCH SYSTEM
            </motion.button>

            <div className="mt-12 grid grid-cols-3 gap-8 opacity-40">
              <div className="flex flex-col items-center">
                <Cpu className="w-6 h-6 mb-2" />
                <span className="text-[10px] uppercase">Arduino Sync</span>
              </div>
              <div className="flex flex-col items-center">
                <Activity className="w-6 h-6 mb-2" />
                <span className="text-[10px] uppercase">AI Vision</span>
              </div>
              <div className="flex flex-col items-center">
                <Zap className="w-6 h-6 mb-2" />
                <span className="text-[10px] uppercase">Auto Brush</span>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="detector"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="flex-1 flex flex-col"
          >
            {/* Header */}
            <header className="p-4 flex items-center justify-between border-b border-emerald-500/20 bg-emerald-950/20">
              <button 
                onClick={() => {
                  stopCamera();
                  setCurrentScreen('home');
                }}
                className="p-2 hover:bg-emerald-500/10 rounded-full transition-colors text-emerald-500"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              
              <div className="flex items-center gap-3">
                <Logo size="sm" />
                <div className="flex flex-col items-start">
                  <h2 className="text-[10px] font-bold uppercase tracking-widest text-emerald-500/60 leading-none mb-1">System Status</h2>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full transition-all duration-300 ${connected ? 'bg-emerald-500 animate-pulse status-glow' : 'bg-red-500 danger-glow'}`} />
                    <span className={`text-[9px] font-bold uppercase tracking-tighter ${connected ? 'text-emerald-500' : 'text-red-500'}`}>
                      {connected ? 'Arduino Connected' : 'Arduino Offline'}
                    </span>
                  </div>
                </div>
              </div>

              <button 
                onClick={() => setShowSettings(true)}
                className="p-2 hover:bg-emerald-500/10 rounded-full transition-colors text-emerald-500"
              >
                <Settings className="w-5 h-5" />
              </button>
            </header>

            {/* Main Viewport */}
            <main className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
              <video 
                ref={videoRef}
                autoPlay 
                playsInline 
                muted
                className={`absolute inset-0 w-full h-full object-contain z-0 ${isCameraActive ? 'opacity-100' : 'opacity-0'}`}
              />
              <canvas 
                ref={canvasRef}
                className={`absolute inset-0 w-full h-full object-contain z-10 pointer-events-none ${isCameraActive ? 'opacity-100' : 'opacity-0'}`}
              />
              
              {!isCameraActive && (
                <div 
                  onClick={startCamera}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-emerald-950/40 backdrop-blur-sm cursor-pointer group"
                >
                  <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-4 border border-emerald-500/30 group-hover:bg-emerald-500/20 transition-colors"
                  >
                    <Camera className="w-10 h-10 text-emerald-500" />
                  </motion.div>
                  <p className="text-emerald-500 text-sm font-bold uppercase tracking-widest">Tap to Start Vision</p>
                  <p className="text-emerald-500/40 text-[10px] uppercase mt-2">Camera Access Required</p>
                </div>
              )}

              {/* HUD Overlays */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                <div className="hardware-card px-3 py-1 flex items-center gap-2">
                  <Brain className="w-3 h-3 text-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-bold text-emerald-400">NEURAL: ACTIVE</span>
                </div>
                <div className="hardware-card px-3 py-1 flex items-center gap-2">
                  <Activity className="w-3 h-3 text-emerald-500" />
                  <span className="text-[10px] font-bold">FPS: {stats.fps}</span>
                </div>
                <div className="hardware-card px-3 py-1 flex items-center gap-2">
                  <Battery className="w-3 h-3 text-emerald-500" />
                  <span className="text-[10px] font-bold">PWR: 12.4V</span>
                </div>
                <div className="hardware-card px-3 py-1">
                  <span className="text-[9px] font-mono text-emerald-400/80">
                    {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
              </div>

              <div className="absolute top-4 right-4 flex flex-col gap-2">
                <div className={`hardware-card px-3 py-1 flex items-center gap-2 ${
                  (stats.brush === 'ON' || manualBrush) ? 'border-red-500/50 danger-glow' : 
                  stats.brush === 'SAFETY' ? 'border-yellow-500/50 warning-glow' : ''
                }`}>
                  <Zap className={`w-3 h-3 ${
                    (stats.brush === 'ON' || manualBrush) ? 'text-red-500' : 
                    stats.brush === 'SAFETY' ? 'text-yellow-500' : 'text-emerald-500'
                  }`} />
                  <span className={`text-[10px] font-bold ${
                    (stats.brush === 'ON' || manualBrush) ? 'text-red-500' : 
                    stats.brush === 'SAFETY' ? 'text-yellow-500' : ''
                  }`}>
                    BRUSH: {manualBrush ? 'MANUAL ON' : stats.brush}
                  </span>
                </div>
                <div className="hardware-card px-3 py-1 flex items-center gap-2">
                  <Clock className="w-3 h-3 text-emerald-500" />
                  <span className="text-[10px] font-bold uppercase tracking-tighter">
                    RUNTIME: <span className="font-mono">{getSessionDuration()}</span>
                  </span>
                </div>
              </div>
            </main>

            {/* Stats Panel */}
            <div className="p-4 grid grid-cols-3 gap-4 bg-emerald-950/40 border-t border-emerald-500/20">
              <div className="hardware-card p-3 flex flex-col items-center justify-center">
                <span className="text-[8px] uppercase text-emerald-500/60 mb-1">Paddy</span>
                <span className="text-xl font-bold text-emerald-500">{stats.paddy}</span>
              </div>
              <div className="hardware-card p-3 flex flex-col items-center justify-center">
                <span className="text-[8px] uppercase text-emerald-500/60 mb-1">Weed</span>
                <span className="text-xl font-bold text-red-500">{stats.weed}</span>
              </div>
              <div className="hardware-card p-3 flex flex-col items-center justify-center">
                <span className="text-[8px] uppercase text-emerald-500/60 mb-1">Total Cleared</span>
                <span className="text-xl font-bold text-emerald-500">{stats.sessionWeeds}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="p-6 flex items-center justify-around bg-emerald-950/60">
              <button 
                onClick={toggleFlashlight}
                disabled={!isCameraActive}
                className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all ${flashlight ? 'bg-yellow-500 border-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.4)]' : 'bg-emerald-500/10 border-emerald-500/30'}`}
              >
                <Flashlight className={`w-5 h-5 ${flashlight ? 'text-black' : 'text-emerald-500'}`} />
              </button>

              {!isCameraActive ? (
                <button 
                  onClick={startCamera}
                  className="w-16 h-16 bg-emerald-600 rounded-full flex items-center justify-center shadow-lg status-glow"
                >
                  <Play className="w-8 h-8 text-white fill-current" />
                </button>
              ) : (
                <button 
                  onClick={stopCamera}
                  className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center shadow-lg"
                >
                  <Square className="w-8 h-8 text-white fill-current" />
                </button>
              )}
              
              <button 
                onClick={() => setManualBrush(!manualBrush)}
                className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all ${manualBrush ? 'bg-red-500 border-red-400 danger-glow' : 'bg-emerald-500/10 border-emerald-500/30'}`}
              >
                <Zap className={`w-5 h-5 ${manualBrush ? 'text-white' : 'text-emerald-500'}`} />
              </button>
            </div>

            {/* Settings Modal */}
            <AnimatePresence>
              {showSettings && (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20 }}
                  className="absolute inset-0 z-50 bg-black/90 backdrop-blur-xl p-6 flex flex-col"
                >
                  <div className="flex items-center justify-between mb-8 border-b border-emerald-500/20 pb-4">
                    <div className="flex items-center gap-3">
                      <Settings className="w-6 h-6 text-emerald-500" />
                      <h3 className="text-xl font-bold text-emerald-500 uppercase tracking-[0.2em]">System Config</h3>
                    </div>
                    <button 
                      onClick={() => setShowSettings(false)} 
                      className="p-2 hover:bg-emerald-500/10 rounded-full transition-colors text-emerald-500"
                    >
                      <Square className="w-6 h-6 rotate-45" />
                    </button>
                  </div>

                  <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                    {/* Neural Engine Section */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-emerald-500/40 uppercase tracking-widest ml-1">Neural Engine (YOLOv8)</h4>
                      <div className="hardware-card p-4">
                        <TrainingSimulator />
                      </div>
                    </div>

                    {/* Hardware Section */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-emerald-500/40 uppercase tracking-widest ml-1">Hardware Interface</h4>
                      <div className="hardware-card p-4 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Cpu className="w-4 h-4 text-emerald-500" />
                              <span className="text-sm font-bold">Arduino Controller</span>
                            </div>
                            <p className="text-[10px] text-emerald-500/60 leading-relaxed">
                              Establish a serial connection with the physical weeding robot for real-time motor and brush control.
                            </p>
                          </div>
                          <button 
                            onClick={connected ? disconnect : connect}
                            className={`px-4 py-2 rounded text-[10px] font-bold uppercase tracking-widest transition-all ${connected ? 'bg-red-500/20 text-red-500 border border-red-500/30' : 'bg-emerald-500 text-black'}`}
                          >
                            {connected ? 'Disconnect' : 'Connect'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Vision Section */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-emerald-500/40 uppercase tracking-widest ml-1">Vision Engine</h4>
                      <div className="hardware-card p-4 space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Activity className="w-4 h-4 text-emerald-500" />
                              <span className="text-sm font-bold">Detection Sensitivity</span>
                            </div>
                            <span className="text-xs font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">{sensitivity}</span>
                          </div>
                          <p className="text-[10px] text-emerald-500/60 leading-relaxed">
                            Adjust the threshold for green color detection. Higher values are more selective, lower values detect more subtle growth.
                          </p>
                          <input 
                            type="range" 
                            min="10" 
                            max="200" 
                            value={sensitivity}
                            onChange={(e) => setSensitivity(parseInt(e.target.value))}
                            className="w-full h-1.5 bg-emerald-950 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                          />
                        </div>

                        <div className="space-y-3 pt-4 border-t border-emerald-500/10">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Search className="w-4 h-4 text-emerald-500" />
                              <span className="text-sm font-bold">Optical Zoom</span>
                            </div>
                            <span className="text-xs font-mono text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded">{zoom.toFixed(1)}x</span>
                          </div>
                          <p className="text-[10px] text-emerald-500/60 leading-relaxed">
                            Digitally crop the camera feed to focus on specific areas. Useful for detecting small weeds in the distance.
                          </p>
                          <input 
                            type="range" 
                            min="1" 
                            max="3" 
                            step="0.1"
                            value={zoom}
                            onChange={(e) => setZoom(parseFloat(e.target.value))}
                            className="w-full h-1.5 bg-emerald-950 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                          />
                        </div>

                        <div className="pt-4 border-t border-emerald-500/10 flex items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Cpu className="w-4 h-4 text-emerald-500" />
                              <span className="text-sm font-bold">Debug Vision Mask</span>
                            </div>
                            <p className="text-[10px] text-emerald-500/60 leading-relaxed">
                              Visualize the raw green pixels the system is processing. Helps in calibrating sensitivity.
                            </p>
                          </div>
                          <button 
                            onClick={() => setDebugMode(!debugMode)}
                            className={`w-12 h-6 rounded-full relative transition-all ${debugMode ? 'bg-emerald-500' : 'bg-emerald-950 border border-emerald-500/20'}`}
                          >
                            <motion.div 
                              animate={{ x: debugMode ? 24 : 4 }}
                              className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Feedback Section */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-emerald-500/40 uppercase tracking-widest ml-1">Audio & Feedback</h4>
                      <div className="hardware-card p-4">
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              {voiceAlerts ? <Volume2 className="w-4 h-4 text-emerald-500" /> : <VolumeX className="w-4 h-4 text-emerald-500/40" />}
                              <span className="text-sm font-bold">Voice Status Alerts</span>
                            </div>
                            <p className="text-[10px] text-emerald-500/60 leading-relaxed">
                              Receive spoken notifications for system status changes and critical weed detection events.
                            </p>
                          </div>
                          <button 
                            onClick={() => setVoiceAlerts(!voiceAlerts)}
                            className={`w-12 h-6 rounded-full relative transition-all ${voiceAlerts ? 'bg-emerald-500' : 'bg-emerald-950 border border-emerald-500/20'}`}
                          >
                            <motion.div 
                              animate={{ x: voiceAlerts ? 24 : 4 }}
                              className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm"
                            />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Data Section */}
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-bold text-emerald-500/40 uppercase tracking-widest ml-1">Analytics & Logs</h4>
                      <div className="hardware-card p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Save className="w-4 h-4 text-emerald-500" />
                              <span className="text-sm font-bold">Session Reporting</span>
                            </div>
                            <p className="text-[10px] text-emerald-500/60 leading-relaxed">
                              Export current session statistics including weed counts and operational duration to a text file.
                            </p>
                          </div>
                          <button 
                            onClick={() => {
                              const data = `Session Report\nDate: ${new Date().toLocaleDateString()}\nTotal Weeds: ${stats.sessionWeeds}\nDuration: ${getSessionDuration()}`;
                              const blob = new Blob([data], { type: 'text/plain' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = 'weeding-report.txt';
                              a.click();
                            }}
                            className="p-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 rounded hover:bg-emerald-500/20 transition-colors"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto pt-6 border-t border-emerald-500/20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <p className="text-[10px] text-emerald-500/40 uppercase tracking-[0.2em]">System v2.5 Online</p>
                    </div>
                    <p className="text-[10px] text-emerald-500/20 font-mono">UID: SWS-77-K</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


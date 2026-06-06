import React, { useState, useEffect, useRef, useCallback } from 'react';
import { CameraFeed } from './components/CameraFeed';
import { HudControls } from './components/HudControls';
import { AIConsole } from './components/AIConsole';
import { AudioVisualizer } from './components/AudioVisualizer';
import { useGeminiVision } from './hooks/useGeminiVision';
import { useSpeechControl } from './hooks/useSpeechControl';
import { synth } from './components/SoundSynthesizer';
import { Eye, Wifi, Cpu, UserCheck } from 'lucide-react';

export const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<string>('Tactical');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [detectedObjects, setDetectedObjects] = useState<string[]>([]);
  const [logs, setLogs] = useState<string[]>([
    "[SYSTEM ONLINE] Chronos AI Vision Core booting...",
    "[SYSTEM ONLINE] Local graphics sub-arrays loaded successfully.",
    "[DIAGNOSTICS] Standard tracking modules ready."
  ]);

  // Hook references to call actions across child nodes without forcing re-renders
  const triggerAnalyzeRef = useRef<any>(null);
  const clearSketchRef = useRef<any>(null);

  // Gemini Vision Engine Hook
  const { apiKey, updateApiKey, analyzing, analysisResult, analyzeScene } = useGeminiVision();

  const addLog = useCallback((logMessage: string) => {
    const time = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${time}] ${logMessage}`]);
  }, []);

  // Web Speech & Voice Command Engine Hook
  const { isListening, toggleListening, speak, stopSpeaking, isSpeaking, voiceVolume } = useSpeechControl({
    onModeSwitch: (mode) => {
      setActiveMode(mode);
      addLog(`[SYSTEM MATRIX] Operator command: Switched to matrix [${mode.toUpperCase()}].`);
    },
    onAnalyzeTrigger: () => {
      handleCognitiveAnalyze();
    },
    onClearSketch: () => {
      if (clearSketchRef.current) clearSketchRef.current();
    },
    currentMode: activeMode
  });

  // Action: Take canvas snapshot, trigger Gemini or simulation, vocalize results
  const handleCognitiveAnalyze = async (customQuery: string = '') => {
    if (!triggerAnalyzeRef.current) return;
    
    try {
      addLog("[SYSTEM BRIDGE] Triggering optical feed capture. Commencing reasoning cycle...");
      // Capture canvas snapshot base64
      const base64Data = await triggerAnalyzeRef.current(customQuery);
      
      if (base64Data) {
        // Run Gemini or Simulation
        const analysis = await analyzeScene(base64Data, activeMode, detectedObjects, customQuery);
        // Spoken audio feedback from Aegis
        speak(analysis);
      }
    } catch (err: any) {
      addLog(`[SYSTEM ERROR] Cognitive reasoning request failed. ${err.message || err}`);
    }
  };

  // Auto Greeting on Startup for jaw-dropping sci-fi experience
  useEffect(() => {
    // Sound FX on page ready
    const timer = setTimeout(() => {
      synth.playScannerSweep();
      synth.startAmbientHum();
      speak("Chronos AI visual intelligence system initialized and fully operational. Standing by for surveillance.");
      addLog("[SYSTEM ONLINE] C.A.V.I.S. Core successfully online. Ambient carriers activated.");
    }, 1800);

    return () => {
      clearTimeout(timer);
      synth.stopAmbientHum();
      stopSpeaking();
    };
  }, [speak, stopSpeaking]);

  return (
    <div className="relative w-screen h-screen flex flex-col bg-[#040409] text-slate-100 overflow-hidden select-none crt-flicker">
      
      {/* 1. Futuristic HUD Header Panel */}
      <header className="h-[60px] bg-[#07070c] border-b border-[#00f0ff]/20 px-6 flex items-center justify-between z-30 shadow-2xl relative">
        <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-[#00f0ff] to-transparent" />
        
        {/* Brand Label */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center">
            <span className="absolute w-6 h-6 bg-[#00f0ff]/10 rounded-full animate-ping" />
            <Eye className="w-6 h-6 text-[#00f0ff] animate-pulse" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-lg font-hud font-extrabold tracking-[0.25em] text-[#00f0ff] shadow-sm">
              C.A.V.I.S. <span className="text-[10px] text-slate-400 font-mono tracking-widest font-normal">v3.5 // VISION INTELLIGENCE</span>
            </h1>
            <span className="text-[9px] text-[#ff003c] font-mono tracking-widest uppercase">
              Chronos Advanced Vision Surveillance
            </span>
          </div>
        </div>

        {/* Global Hardware status items */}
        <div className="flex items-center gap-6 font-mono text-[10px] text-[#00f0ff]/80">
          <div className="hidden md:flex items-center gap-1.5 border border-[#00f0ff]/20 px-2 py-0.5 rounded bg-[#0a0a14]">
            <Cpu className="w-3.5 h-3.5" />
            <span>NEURAL_ACCELERATOR: WEB_GPU</span>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 border border-[#00f0ff]/20 px-2 py-0.5 rounded bg-[#0a0a14]">
            <Wifi className="w-3.5 h-3.5 text-[#00ff66]" />
            <span>LINK: EXCELLENT</span>
          </div>
          <div className="flex items-center gap-1.5 border border-[#ff003c]/20 px-2 py-0.5 rounded bg-[#140a0f] text-[#ff003c]">
            <UserCheck className="w-3.5 h-3.5" />
            <span>OPERATOR: OJAS TEJAS</span>
          </div>
        </div>
      </header>

      {/* 2. Main Cyber Dashboard Layout */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4 p-4 min-h-0 z-20">
        
        {/* Left Side: Real-time Camera Feed Overlay (3/4 grid width) */}
        <section className="lg:col-span-3 flex flex-col gap-4 min-h-0">
          {/* Main Visual Stream */}
          <div className="flex-1 min-h-0 relative">
            <CameraFeed
              activeMode={activeMode}
              isMuted={isMuted}
              onObjectsDetected={setDetectedObjects}
              onLogAdd={addLog}
              onSnapshotReady={() => {}}
              triggerAnalyzeRef={triggerAnalyzeRef}
              clearSketchRef={clearSketchRef}
            />
          </div>

          {/* Lower HUD Section: Scrolling terminal log and Gemini visual response */}
          <div className="h-[250px] shrink-0">
            <AIConsole
              logs={logs}
              onClearLogs={() => setLogs([])}
              cognitiveAnalysis={analysisResult}
              analyzing={analyzing}
            />
          </div>
        </section>

        {/* Right Side: Operational settings & Visual synthesizer waves (1/4 grid width) */}
        <section className="lg:col-span-1 flex flex-col gap-4 min-h-0 overflow-y-auto pr-1">
          {/* Waveform graphic matching AI vocal speech */}
          <AudioVisualizer
            active={isSpeaking}
            intensity={voiceVolume}
          />
          
          {/* Operations switches & settings forms */}
          <HudControls
            activeMode={activeMode}
            onModeChange={setActiveMode}
            isMuted={isMuted}
            onMuteToggle={setIsMuted}
            apiKey={apiKey}
            onApiKeyChange={updateApiKey}
            isListening={isListening}
            onVoiceToggle={toggleListening}
            detectedObjects={detectedObjects}
            onManualAnalyze={handleCognitiveAnalyze}
            analyzing={analyzing}
          />
        </section>

      </main>

      {/* Beautiful Scanline static border graphics overlay */}
      <div className="absolute inset-0 border border-[#00f0ff]/10 pointer-events-none z-40" />
    </div>
  );
};

export default App;

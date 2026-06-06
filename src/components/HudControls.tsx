import React, { useState } from 'react';
import { Eye, Shield, BrainCircuit, Mic, Volume2, VolumeX, Terminal, Key, Trash } from 'lucide-react';
import { synth } from './SoundSynthesizer';

interface HudControlsProps {
  activeMode: string;
  onModeChange: (mode: string) => void;
  isMuted: boolean;
  onMuteToggle: (muted: boolean) => void;
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  isListening: boolean;
  onVoiceToggle: () => void;
  detectedObjects: string[];
  onManualAnalyze: (customQuery?: string) => void;
  analyzing: boolean;
}

export const HudControls: React.FC<HudControlsProps> = ({
  activeMode,
  onModeChange,
  isMuted,
  onMuteToggle,
  apiKey,
  onApiKeyChange,
  isListening,
  onVoiceToggle,
  detectedObjects,
  onManualAnalyze,
  analyzing
}) => {
  const [customQueryInput, setCustomQueryInput] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const handleModeSwitch = (mode: string) => {
    synth.playSelect();
    onModeChange(mode);
  };

  const handleMuteChange = () => {
    synth.playBeep(isMuted ? 880 : 330, 0.08, 'triangle');
    onMuteToggle(!isMuted);
  };

  const triggerAnalyzeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    synth.playBeep(980, 0.1, 'sine');
    onManualAnalyze(customQueryInput);
    setCustomQueryInput('');
  };

  const modes = [
    { name: 'Tactical', label: 'Tactical Main', colorClass: 'cyber-button', icon: Eye },
    { name: 'Detective', label: 'Detective CSI', colorClass: 'cyber-button-magenta', icon: Terminal },
    { name: 'Security', label: 'Security Shield', colorClass: 'cyber-button-magenta', icon: Shield },
    { name: 'Study', label: 'Smart Study', colorClass: 'cyber-button-yellow', icon: BrainCircuit },
    { name: 'Streamer', label: 'Streamer AR', colorClass: 'cyber-button-green', icon: Trash },
    { name: 'Accessibility', label: 'Assist Mode', colorClass: 'cyber-button-green', icon: Mic }
  ];

  return (
    <div className="w-full flex flex-col gap-4">
      {/* 1. System Matrix Mode Selector */}
      <div className="cyber-panel p-4 flex flex-col gap-3">
        <h2 className="text-[#00f0ff] font-hud text-xs font-bold tracking-widest uppercase border-b border-[#00f0ff]/20 pb-2 flex items-center justify-between">
          <span>OPERATIONAL MATRIX CONTROLS</span>
          <span className="text-[10px] text-slate-400 font-mono">Select Active Mode</span>
        </h2>
        
        <div className="grid grid-cols-2 gap-2">
          {modes.map(mode => {
            const Icon = mode.icon;
            const isActive = activeMode === mode.name;
            return (
              <button
                key={mode.name}
                onClick={() => handleModeSwitch(mode.name)}
                className={`cyber-button w-full justify-start ${mode.colorClass} ${isActive ? 'active' : ''}`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Visual AI Dialogue Console */}
      <div className="cyber-panel p-4 flex flex-col gap-3">
        <h2 className="text-[#00f0ff] font-hud text-xs font-bold tracking-widest uppercase border-b border-[#00f0ff]/20 pb-2">
          VISUAL COGNITIVE REASONER
        </h2>

        <form onSubmit={triggerAnalyzeSubmit} className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Query Gemini (e.g. Describe this scene)..."
              value={customQueryInput}
              onChange={(e) => setCustomQueryInput(e.target.value)}
              className="flex-1 bg-[#0a0a14] border border-[#00f0ff]/20 text-[#00f0ff] px-3 py-1.5 text-xs rounded-sm focus:outline-none focus:border-[#00f0ff]/65 font-mono"
            />
            <button
              type="submit"
              disabled={analyzing}
              className="cyber-button active"
            >
              {analyzing ? 'Reasoning...' : 'Submit'}
            </button>
          </div>
          <div className="text-[10px] text-slate-400 font-mono flex items-center justify-between">
            <span>Voice Wake Word: "CHRONOS..."</span>
            <span>Shortcut: "Analyze scene"</span>
          </div>
        </form>
      </div>

      {/* 3. Real-Time Telemetry Monitor */}
      <div className="cyber-panel p-4 flex flex-col gap-3">
        <h2 className="text-[#00f0ff] font-hud text-xs font-bold tracking-widest uppercase border-b border-[#00f0ff]/20 pb-2 flex items-center justify-between">
          <span>CLIENT-SIDE TARGETS</span>
          <span className="bg-[#00f0ff]/10 text-[#00f0ff] font-mono px-1.5 py-0.5 rounded text-[8px]">
            {detectedObjects.length} Nodes Found
          </span>
        </h2>
        
        {detectedObjects.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
            {detectedObjects.map((obj, i) => (
              <span 
                key={i} 
                className="bg-[#0a0a14] border border-[#00f0ff]/30 text-[#00f0ff] px-2 py-0.5 rounded-sm font-mono text-[10px] tracking-wide"
              >
                {obj.toUpperCase()}
              </span>
            ))}
          </div>
        ) : (
          <div className="text-slate-500 font-mono text-xs italic py-2">
            Awaiting optical targets...
          </div>
        )}
      </div>

      {/* 4. Peripheral Configurations */}
      <div className="cyber-panel p-4 flex flex-col gap-3">
        <h2 className="text-[#00f0ff] font-hud text-xs font-bold tracking-widest uppercase border-b border-[#00f0ff]/20 pb-2">
          PERIPHERAL MODULE SETTINGS
        </h2>

        <div className="flex items-center justify-between gap-2 border-b border-[#00f0ff]/5 pb-2">
          <div className="flex flex-col">
            <span className="text-xs text-slate-200 font-bold uppercase tracking-wider">Audio Soundscape</span>
            <span className="text-[9px] text-slate-400 font-mono">Synthesizer FX output</span>
          </div>
          <button
            onClick={handleMuteChange}
            className={`cyber-button ${isMuted ? 'cyber-button-magenta border-red-500/50 text-red-400' : 'cyber-button-green border-green-500/50 text-green-400'}`}
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>Active</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 border-b border-[#00f0ff]/5 pb-2">
          <div className="flex flex-col">
            <span className="text-xs text-slate-200 font-bold uppercase tracking-wider">Vocal Surveillance</span>
            <span className="text-[9px] text-slate-400 font-mono">Continuous Speech Recognition</span>
          </div>
          <button
            onClick={onVoiceToggle}
            className={`cyber-button ${isListening ? 'active' : ''}`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{isListening ? 'ONLINE' : 'OFFLINE'}</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-xs text-slate-200 font-bold uppercase tracking-wider">Gemini Vision Node</span>
              <span className="text-[9px] text-slate-400 font-mono">
                {apiKey ? 'API Connected (Live Mode)' : 'Local Simulator Mode Active'}
              </span>
            </div>
            <button
              onClick={() => {
                synth.playSelect();
                setShowKeyInput(!showKeyInput);
              }}
              className={`cyber-button ${apiKey ? 'cyber-button-green border-green-500/50 text-green-400' : ''}`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>{apiKey ? 'CONNECTED' : 'CONFIG'}</span>
            </button>
          </div>

          {showKeyInput && (
            <div className="flex flex-col gap-1.5 p-2 bg-[#0a0a14] border border-[#00f0ff]/20 rounded-sm">
              <label className="text-[9px] text-slate-400 font-mono uppercase tracking-widest">Google Gemini API Key</label>
              <div className="flex gap-1.5">
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={apiKey}
                  onChange={(e) => onApiKeyChange(e.target.value)}
                  className="flex-1 bg-[#020205] border border-[#00f0ff]/20 text-[#00f0ff] px-2 py-1 text-xs rounded-sm focus:outline-none focus:border-[#00f0ff]/50 font-mono"
                />
                {apiKey && (
                  <button
                    onClick={() => {
                      synth.playBeep(440, 0.1, 'sawtooth');
                      onApiKeyChange('');
                    }}
                    className="p-1 border border-red-500/30 text-red-500 rounded hover:bg-red-500/10"
                    title="Remove API Key"
                  >
                    <Trash className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-[8px] text-slate-500 font-mono">
                Key stored locally in browser storage. Required for advanced deep-learning vision reasoning.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

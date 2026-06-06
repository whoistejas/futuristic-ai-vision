import React, { useEffect, useRef, useState } from 'react';
import { Terminal, Sparkles, RefreshCw, Trash2 } from 'lucide-react';
import { synth } from './SoundSynthesizer';

interface AIConsoleProps {
  logs: string[];
  onClearLogs: () => void;
  cognitiveAnalysis: string;
  analyzing: boolean;
}

export const AIConsole: React.FC<AIConsoleProps> = ({
  logs,
  onClearLogs,
  cognitiveAnalysis,
  analyzing
}) => {
  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const [typedAnalysis, setTypedAnalysis] = useState('');
  
  // Custom Typewriter sweep animation for futuristic console outputs
  useEffect(() => {
    setTypedAnalysis('');
    if (!cognitiveAnalysis) return;

    let idx = 0;
    let accumulated = '';
    
    // Quick pacing to prevent bottleneck with long outputs
    const speed = cognitiveAnalysis.length > 300 ? 2 : 4; 

    const interval = setInterval(() => {
      if (idx < cognitiveAnalysis.length) {
        accumulated += cognitiveAnalysis.charAt(idx);
        setTypedAnalysis(accumulated);
        
        // Dynamic tick sound effect at intervals to sound like a digital printer!
        if (idx % 12 === 0) {
          synth.playBeep(1800, 0.008, 'sine', 0.01);
        }
        idx++;
      } else {
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [cognitiveAnalysis]);

  // Keep logs scrolled down
  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full w-full">
      
      {/* 1. Core Visual Cognitive AI Intelligence readout (Left 2 Columns) */}
      <div className="lg:col-span-2 cyber-panel p-4 flex flex-col justify-between h-[250px] lg:h-full">
        <div className="flex flex-col h-full overflow-hidden">
          <h2 className="text-[#ff003c] font-hud text-xs font-bold tracking-widest uppercase border-b border-[#ff003c]/20 pb-2 mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#ff003c] animate-pulse" />
              <span>CAVIS // COGNITIVE ANALYSIS CO-PROCESSOR</span>
            </span>
            <span className="font-mono text-[9px] text-slate-400">
              {analyzing ? 'INFERENCE ACTIVE' : 'ORBITAL BRIDGE ONLINE'}
            </span>
          </h2>

          <div className="flex-1 overflow-y-auto pr-1">
            {analyzing ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400 font-mono text-xs">
                <RefreshCw className="w-8 h-8 text-[#00f0ff] animate-spin" />
                <span className="animate-pulse tracking-wider uppercase">Receiving Vision Telemetry Stream...</span>
              </div>
            ) : (
              <div className="font-mono text-xs text-[#00f0ff] leading-relaxed whitespace-pre-wrap">
                {typedAnalysis ? (
                  typedAnalysis
                ) : (
                  <span className="text-slate-500 italic">
                    [Awaiting telemetry feed] Click "SUBMIT" in settings, trigger hand gestures, or speak voice commands to dispatch vision analytics.
                  </span>
                )}
                {/* Simulated pulsing blinking cyber terminal cursor */}
                <span className="inline-block w-1.5 h-3.5 bg-[#00f0ff] ml-1 animate-pulse" />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Unified System Terminal Log Ticker (Right 1 Column) */}
      <div className="cyber-panel p-4 flex flex-col justify-between h-[200px] lg:h-full">
        <div className="flex flex-col h-full overflow-hidden">
          <h2 className="text-[#00f0ff] font-hud text-xs font-bold tracking-widest uppercase border-b border-[#00f0ff]/20 pb-2 mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              <span>SYSTEM EVENT DIARY</span>
            </span>
            <button
              onClick={() => {
                synth.playBeep(440, 0.05, 'triangle');
                onClearLogs();
              }}
              className="text-slate-400 hover:text-[#ff003c] transition-colors"
              title="Purge logs"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </h2>

          <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-1.5 font-mono text-[9px] text-[#00f0ff]/80">
            {logs.map((log, i) => {
              let color = 'text-[#00f0ff]/80';
              if (log.includes('WARNING') || log.includes('ALARM')) color = 'text-[#ff003c] font-bold';
              if (log.includes('ERROR')) color = 'text-red-500 font-bold';
              if (log.includes('ONLINE') || log.includes('connected')) color = 'text-[#00ff66]';
              if (log.includes('Study') || log.includes('POSTURE')) color = 'text-[#f3e300]';

              return (
                <div key={i} className={`border-b border-[#00f0ff]/5 pb-1 leading-normal ${color}`}>
                  {log}
                </div>
              );
            })}
            <div ref={terminalEndRef} />
          </div>
        </div>
      </div>

    </div>
  );
};

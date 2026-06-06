import React, { useEffect, useRef } from 'react';

interface AudioVisualizerProps {
  active: boolean;
  intensity: number; // 0 to 100
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ active, intensity }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const phaseRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Responsive sizing
    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || 200;
      canvas.height = 40;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      // Draw digital grids in background
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();

      // Render glowing waveforms
      phaseRef.current += active ? 0.25 : 0.05;
      
      const numWaves = 3;
      const maxAmplitude = active ? (intensity / 100) * (height / 2.2) : 2.5;

      for (let w = 0; w < numWaves; w++) {
        ctx.beginPath();
        ctx.lineWidth = w === 0 ? 2 : 1;
        
        // Custom neon palettes
        if (w === 0) {
          ctx.strokeStyle = active ? 'rgba(0, 240, 255, 0.85)' : 'rgba(0, 240, 255, 0.45)';
          ctx.shadowBlur = 6;
          ctx.shadowColor = 'rgba(0, 240, 255, 0.8)';
        } else if (w === 1) {
          ctx.strokeStyle = active ? 'rgba(255, 0, 60, 0.65)' : 'rgba(255, 0, 60, 0.2)';
          ctx.shadowBlur = 0;
        } else {
          ctx.strokeStyle = active ? 'rgba(243, 227, 0, 0.45)' : 'rgba(243, 227, 0, 0.15)';
          ctx.shadowBlur = 0;
        }

        const waveOffset = w * (Math.PI / 2.5);
        const waveFrequency = active ? 0.02 + w * 0.005 : 0.015;

        for (let x = 0; x < width; x++) {
          // Standard synthetic modulating oscillator wave formula
          const amplitudeScale = Math.sin((x / width) * Math.PI); // tapering off at the ends
          const y = centerY + Math.sin(x * waveFrequency + phaseRef.current + waveOffset) * maxAmplitude * amplitudeScale;
          
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      ctx.shadowBlur = 0; // reset shadow
      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [active, intensity]);

  return (
    <div className="w-full flex flex-col gap-1 items-center justify-center p-1 bg-[#0a0a14] border border-[#00f0ff]/10 rounded-sm">
      <canvas ref={canvasRef} className="w-full block" />
      <div className="flex justify-between w-full px-2 text-[10px] text-[#00f0ff]/40 font-mono tracking-widest uppercase">
        <span>Audio In</span>
        <span>{active ? 'Vocal Synthesis Active' : 'Calibrating frequency'}</span>
        <span>DB-Level: {active ? intensity : 0}</span>
      </div>
    </div>
  );
};

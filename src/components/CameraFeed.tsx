import React, { useEffect, useRef, useState } from 'react';
import { useMediaPipe, DetectionResult } from '../hooks/useMediaPipe';
import { synth } from './SoundSynthesizer';
import { AlertTriangle, Eye, Sparkles, RefreshCw } from 'lucide-react';

interface CameraFeedProps {
  activeMode: string;
  isMuted: boolean;
  onObjectsDetected: (objects: string[]) => void;
  onLogAdd: (log: string) => void;
  onSnapshotReady: (base64Image: string) => void;
  triggerAnalyzeRef: React.MutableRefObject<any>;
  clearSketchRef: React.MutableRefObject<any>;
}

export const CameraFeed: React.FC<CameraFeedProps> = ({
  activeMode,
  isMuted,
  onObjectsDetected,
  onLogAdd,
  onSnapshotReady,
  triggerAnalyzeRef,
  clearSketchRef
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const drawingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const { loading, loadingStatus, runInference, getTelemetry } = useMediaPipe();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [localFps, setLocalFps] = useState(0);
  const [targetCount, setTargetCount] = useState(0);

  // Security mode parameters
  const [securityBreached, setSecurityBreached] = useState(false);

  // Smart Study parameters
  const [slouching, setSlouching] = useState(false);

  // Streamer Mode / AirSketch paths
  // Store an array of objects representing drawing paths: { points: [{x, y}], color: string }
  const airSketchPathsRef = useRef<{ x: number, y: number, time: number }[]>([]);
  const isDrawingRef = useRef(false);

  // Motion trails for Detective Mode: Map object class name to past center coordinates
  const motionTrailsRef = useRef<Map<string, { x: number, y: number, time: number }[]>>(new Map());

  // Frame snapshot trigger for Gemini API
  const captureNextFrameRef = useRef<((customQuery?: string) => Promise<string>) | null>(null);

  // Mute synchronizer
  useEffect(() => {
    synth.setMute(isMuted);
  }, [isMuted]);

  // Hook up external triggers
  useEffect(() => {
    triggerAnalyzeRef.current = async (customQuery = '') => {
      if (captureNextFrameRef.current) {
        return await captureNextFrameRef.current(customQuery);
      }
      return '';
    };

    clearSketchRef.current = () => {
      airSketchPathsRef.current = [];
      onLogAdd("[SYSTEM MATRIX] AirSketch paths cleared.");
    };
  }, [triggerAnalyzeRef, clearSketchRef, onLogAdd]);

  // Initialize camera stream
  useEffect(() => {
    let stream: MediaStream | null = null;
    const startCamera = async () => {
      try {
        setErrorMessage(null);
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: 'user' },
          audio: false
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;

          onLogAdd("[CAMERA MATRIX] Unified optical sensors connected successfully.");
          synth.playBeep(660, 0.15, 'triangle');
        }
      } catch (err: any) {
        console.error(err);
        setErrorMessage("Camera access denied or source offline. Please verify device connections.");
        onLogAdd("[ERROR LOG] Camera initialization failed.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, [onLogAdd]);

  // Main high-performance render drawing loop running at 60 FPS
  useEffect(() => {
    const video = videoRef.current;
    const canvas = drawingCanvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let isProcessing = false;

    // Responsive Canvas resizing
    const resizeOverlay = () => {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
    };

    // Keep checking and resizing to fit stream dimensions
    video.addEventListener('loadedmetadata', resizeOverlay);
    resizeOverlay();

    // Trigger alert sound throttle
    let lastAlertTime = 0;
    let postureWarningCounter = 0;

    const renderLoop = async () => {
      if (video.readyState >= 2) {
        if (!isProcessing) {
          isProcessing = true;
          // Run client-side models asynchronously
          await runInference(video);
          isProcessing = false;
        }

        const telemetry = getTelemetry();
        setLocalFps(telemetry.fps);
        setTargetCount(telemetry.objects.length);

        // Notify parent of detected objects
        const objectsList = telemetry.objects.map((o: DetectionResult) => o.class);
        onObjectsDetected(Array.from(new Set(objectsList)));

        // Clear canvas overlay
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const w = canvas.width;
        const h = canvas.height;

        // Apply Specialized CAMERA FILTER MATRIX directly on visual feed via CSS/WebGL
        // Let's implement visual grid overlay
        drawGridOverlay(ctx, w, h);

        // 1. Draw Bounding Boxes for Coco-SSD Objects
        telemetry.objects.forEach((obj: DetectionResult) => {
          const [bx, by, bw, bh] = obj.bbox;
          drawBoundingBox(ctx, bx, by, bw, bh, obj.class, obj.score, activeMode);
          
          // Save coordinates for motion trails (Detective Mode)
          if (activeMode === 'Detective') {
            const centerX = bx + bw / 2;
            const centerY = by + bh / 2;
            const trail = motionTrailsRef.current.get(obj.class) || [];
            trail.push({ x: centerX, y: centerY, time: Date.now() });
            if (trail.length > 30) trail.shift();
            motionTrailsRef.current.set(obj.class, trail);
          }
        });

        // 2. Specialized Drawing Operations based on Modes
        if (activeMode === 'Detective') {
          drawDetectiveDetails(ctx, telemetry.objects, w, h);
        } else if (activeMode === 'Security') {
          processSecurityMatrix(ctx, telemetry.objects, w, h, (breached) => {
            setSecurityBreached(breached);
            if (breached) {
              const now = Date.now();
              if (now - lastAlertTime > 1500) {
                synth.playWarning();
                onLogAdd("[SECURITY WARNING] Intruders breached boundary quadrant coordinates.");
                lastAlertTime = now;
              }
            }
          });
        } else if (activeMode === 'Study') {
          processStudyAnalytics(ctx, telemetry.pose, telemetry.objects, w, h, (slouch) => {
            setSlouching(slouch);
            if (slouch) {
              postureWarningCounter++;
              if (postureWarningCounter > 100) { // Keep sloucing for ~1.6 seconds to trigger alarm
                synth.playBeep(400, 0.4, 'sawtooth', 0.08);
                onLogAdd("[POSTURE ALARM] Spinal deflection index exceeded limits. Adjust posture immediately.");
                postureWarningCounter = 0;
              }
            } else {
              postureWarningCounter = Math.max(0, postureWarningCounter - 1);
            }
          });
        } else if (activeMode === 'Streamer') {
          drawStreamerSpecialEffects(ctx, telemetry.faces, telemetry.hands, w, h);
        } else if (activeMode === 'Accessibility') {
          drawAccessibilityOverlay(ctx, telemetry.objects, w, h);
        } else {
          // Tactical Mode - Default
          drawTacticalGridMetrics(ctx, w, h);
        }

        // 3. Draw Facial Telemetry (Mesh points)
        if (telemetry.faces.length > 0 && activeMode !== 'Security') {
          drawFaceTelemetry(ctx, telemetry.faces, activeMode);
        }

        // 4. Draw Hand Skeletal Connections
        if (telemetry.hands.length > 0) {
          drawHandTelemetry(ctx, telemetry.hands, activeMode);
        }

        // 5. Draw Body Pose Skeletal joints
        if (telemetry.pose && activeMode !== 'Security') {
          drawPoseTelemetry(ctx, telemetry.pose, activeMode);
        }
      }

      animId = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    // Base64 Capture function exposed for Gemini Vision trigger
    captureNextFrameRef.current = async (customQuery = '') => {
      // Create off-screen canvas to merge video stream and drawing overlay
      const captureCanvas = document.createElement('canvas');
      captureCanvas.width = video.videoWidth || 640;
      captureCanvas.height = video.videoHeight || 480;
      
      const captureCtx = captureCanvas.getContext('2d');
      if (captureCtx) {
        // Draw raw video frame
        captureCtx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);
        // Draw HUD canvas overlay on top
        captureCtx.drawImage(canvas, 0, 0, captureCanvas.width, captureCanvas.height);
      }
      
      const base64Data = captureCanvas.toDataURL('image/jpeg', 0.8);
      onSnapshotReady(base64Data);
      onLogAdd(`[ORBITAL TELEMETRY] Optical snapshot dispatched. Query: "${customQuery || 'Default scene audit'}"`);
      return base64Data;
    };

    return () => {
      video.removeEventListener('loadedmetadata', resizeOverlay);
      cancelAnimationFrame(animId);
    };
  }, [activeMode, runInference, getTelemetry, onLogAdd, onObjectsDetected, onSnapshotReady]);

  // Helper Drawing Routines

  // 1. Grid HUD Overlay
  const drawGridOverlay = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.strokeStyle = activeMode === 'Detective' ? 'rgba(0, 102, 255, 0.05)' : 'rgba(0, 240, 255, 0.04)';
    ctx.lineWidth = 1;
    
    // Draw columns
    const gridSpacing = 40;
    for (let x = 0; x < w; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // Draw rows
    for (let y = 0; y < h; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Drawing outer radar sweeping sweepers
    ctx.strokeStyle = activeMode === 'Detective' ? 'rgba(0, 102, 255, 0.15)' : 'rgba(0, 240, 255, 0.15)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    // Center targeting reticle
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 8, 0, Math.PI * 2);
    ctx.stroke();
  };

  // 2. Corner Bracketed Bounding Boxes
  const drawBoundingBox = (
    ctx: CanvasRenderingContext2D, 
    x: number, y: number, w: number, h: number, 
    className: string, score: number, mode: string
  ) => {
    let neonColor = '#00f0ff'; // Cyan
    if (mode === 'Detective') neonColor = '#ff6600'; // Amber Orange
    if (mode === 'Security') neonColor = '#ff003c'; // Warning Magenta
    if (mode === 'Study') neonColor = '#f3e300'; // Smart Yellow

    ctx.strokeStyle = neonColor;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 4;
    ctx.shadowColor = neonColor;

    // Draw Corner Brackets (High-Tech visual look instead of solid box)
    const bracketLen = Math.min(25, w / 4, h / 4);

    // Top-Left
    ctx.beginPath();
    ctx.moveTo(x + bracketLen, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + bracketLen);
    ctx.stroke();

    // Top-Right
    ctx.beginPath();
    ctx.moveTo(x + w - bracketLen, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + bracketLen);
    ctx.stroke();

    // Bottom-Left
    ctx.beginPath();
    ctx.moveTo(x + bracketLen, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + h - bracketLen);
    ctx.stroke();

    // Bottom-Right
    ctx.beginPath();
    ctx.moveTo(x + w - bracketLen, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y + h - bracketLen);
    ctx.stroke();

    ctx.shadowBlur = 0; // reset glow

    // Draw light shading inside box
    ctx.fillStyle = mode === 'Security' ? 'rgba(255, 0, 60, 0.03)' : 'rgba(0, 240, 255, 0.01)';
    ctx.fillRect(x, y, w, h);

    // Draw label
    ctx.fillStyle = neonColor;
    ctx.font = '10px "Share Tech Mono"';
    const pct = Math.round(score * 100);
    const label = `[TRK_NODE]: ${className.toUpperCase()} [${pct}%]`;
    
    // Label tag background
    ctx.fillStyle = 'rgba(10, 10, 20, 0.8)';
    const textWidth = ctx.measureText(label).width;
    ctx.fillRect(x, y - 18, textWidth + 12, 18);
    ctx.strokeStyle = neonColor;
    ctx.strokeRect(x, y - 18, textWidth + 12, 18);

    // Text details
    ctx.fillStyle = neonColor;
    ctx.fillText(label, x + 6, y - 6);
  };

  // 3. Detective Mode Vectors and Motion Trails
  const drawDetectiveDetails = (ctx: CanvasRenderingContext2D, objects: DetectionResult[], w: number, h: number) => {
    // A. Draw historical movement trails
    ctx.lineWidth = 3;
    motionTrailsRef.current.forEach((trail, className) => {
      ctx.beginPath();
      ctx.strokeStyle = className === 'person' ? 'rgba(0, 240, 255, 0.5)' : 'rgba(255, 102, 0, 0.4)';
      ctx.shadowBlur = 5;
      ctx.shadowColor = ctx.strokeStyle as string;

      trail.forEach((point, idx) => {
        if (idx === 0) {
          ctx.moveTo(point.x, point.y);
        } else {
          ctx.lineTo(point.x, point.y);
        }
      });
      ctx.stroke();
    });
    ctx.shadowBlur = 0;

    // B. Object relationship connecting maps
    // Find the person object
    const person = objects.find(o => o.class === 'person');
    if (person) {
      const [px, py, pw, ph] = person.bbox;
      const pcx = px + pw / 2;
      const pcy = py + ph / 2;

      // Draw dotted neon links connecting the human to objects (e.g. cups, cellphones, laptops)
      objects.forEach((obj) => {
        if (obj.class !== 'person') {
          const [ox, oy, ow, oh] = obj.bbox;
          const ocx = ox + ow / 2;
          const ocy = oy + oh / 2;

          ctx.strokeStyle = 'rgba(255, 0, 60, 0.6)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          
          ctx.beginPath();
          ctx.moveTo(pcx, pcy);
          ctx.lineTo(ocx, ocy);
          ctx.stroke();
          ctx.setLineDash([]); // Reset

          // Draw mid-point vector tag
          const midX = (pcx + ocx) / 2;
          const midY = (pcy + ocy) / 2;
          
          ctx.fillStyle = '#ff003c';
          ctx.font = '8px "Share Tech Mono"';
          const distance = Math.round(Math.sqrt((pcx - ocx) ** 2 + (pcy - ocy) ** 2));
          ctx.fillText(`RELATION_VECTOR // PROX: ${distance}px`, midX + 5, midY - 5);
          
          // Draw small reticle on mid
          ctx.beginPath();
          ctx.arc(midX, midY, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Forensic Scan sweeps
    ctx.strokeStyle = 'rgba(0, 102, 255, 0.15)';
    ctx.lineWidth = 2;
    const sweepY = (Date.now() / 8) % h;
    ctx.beginPath();
    ctx.moveTo(0, sweepY);
    ctx.lineTo(w, sweepY);
    ctx.stroke();
  };

  // 4. Security Matrix boundaries & alarms
  const processSecurityMatrix = (
    ctx: CanvasRenderingContext2D, 
    objects: DetectionResult[], 
    w: number, h: number, 
    onBreachChange: (breached: boolean) => void
  ) => {
    // Define a 60% perimeter frame centered in canvas
    const xMin = w * 0.2;
    const xMax = w * 0.8;
    const yMin = h * 0.2;
    const yMax = h * 0.8;

    // Draw active boundary grid
    ctx.strokeStyle = 'rgba(255, 0, 60, 0.4)';
    ctx.lineWidth = 2;
    ctx.strokeRect(xMin, yMin, xMax - xMin, yMax - yMin);

    // Cross-hairs
    ctx.beginPath();
    ctx.moveTo(w / 2, yMin - 10);
    ctx.lineTo(w / 2, yMin + 10);
    ctx.moveTo(w / 2, yMax - 10);
    ctx.lineTo(w / 2, yMax + 10);
    ctx.moveTo(xMin - 10, h / 2);
    ctx.lineTo(xMin + 10, h / 2);
    ctx.moveTo(xMax - 10, h / 2);
    ctx.lineTo(xMax + 10, h / 2);
    ctx.stroke();

    // Check if any object center is inside this perimeter box
    let breach = false;
    let intruderClass = '';
    objects.forEach(obj => {
      const [bx, by, bw, bh] = obj.bbox;
      const ocx = bx + bw / 2;
      const ocy = by + bh / 2;

      if (ocx >= xMin && ocx <= xMax && ocy >= yMin && ocy <= yMax) {
        breach = true;
        intruderClass = obj.class;
        
        // Highlight active intruder
        ctx.fillStyle = 'rgba(255, 0, 60, 0.15)';
        ctx.fillRect(bx, by, bw, bh);
      }
    });

    onBreachChange(breach);

    // UI overlays representing alerts
    if (breach) {
      ctx.fillStyle = 'rgba(255, 0, 60, 0.8)';
      ctx.font = 'bold 16px "Orbitron"';
      ctx.fillText("PERIMETER BREACH ACTIVE!", w / 2 - 130, h * 0.12);
      ctx.font = '10px "Share Tech Mono"';
      ctx.fillText(`TARGET NODE IDENTIFIED: [${intruderClass.toUpperCase()}]`, w / 2 - 100, h * 0.16);
    } else {
      ctx.fillStyle = 'rgba(0, 240, 255, 0.6)';
      ctx.font = 'bold 12px "Orbitron"';
      ctx.fillText("SECURITY RADAR SHIELD: ACTIVE & STABLE", w / 2 - 145, h * 0.12);
    }
  };

  // 5. Smart Study posture measuring
  const processStudyAnalytics = (
    ctx: CanvasRenderingContext2D, 
    poseLandmarks: any, 
    objects: DetectionResult[],
    w: number, h: number,
    onSlouchChange: (slouching: boolean) => void
  ) => {
    // Highlight notebooks, screens, and books with special yellow target markers
    objects.forEach(obj => {
      if (obj.class === 'book' || obj.class === 'tv' || obj.class === 'laptop' || obj.class === 'cell phone') {
        const [bx, by, bw, bh] = obj.bbox;
        ctx.strokeStyle = 'rgba(243, 227, 0, 0.8)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.setLineDash([]);
        
        ctx.fillStyle = 'rgba(243, 227, 0, 0.9)';
        ctx.font = '8px "Share Tech Mono"';
        ctx.fillText("SMART-STUDY COMPONENT TARGET", bx, by - 4);
      }
    });

    if (!poseLandmarks) return;

    // Posture analysis
    // In MediaPipe Pose:
    // Left Shoulder = 11, Right Shoulder = 12
    // Nose = 0, Left Eye = 2, Right Eye = 5
    // Left Ear = 7, Right Ear = 8
    const nose = poseLandmarks[0];
    const leftShoulder = poseLandmarks[11];
    const rightShoulder = poseLandmarks[12];

    if (nose && leftShoulder && rightShoulder) {
      const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
      const noseY = nose.y;

      // Distance normalized by distance between shoulders (to account for z-depth)
      const shoulderWidth = Math.sqrt((leftShoulder.x - rightShoulder.x)**2 + (leftShoulder.y - rightShoulder.y)**2);
      const verticalGap = Math.abs(shoulderY - noseY);
      const ratio = verticalGap / (shoulderWidth || 1);

      // Low ratio indicates nose is collapsing downwards toward shoulders (slouching)
      const isSlouching = ratio < 0.8;
      onSlouchChange(isSlouching);

      // Render posture stats
      ctx.fillStyle = 'rgba(243, 227, 0, 0.85)';
      ctx.font = '10px "Orbitron"';
      ctx.fillText(`SPINAL RATIO INDEX: ${ratio.toFixed(2)} [optimal > 0.8]`, 25, 45);
      ctx.fillText(`POSTURE DIAGNOSIS: ${isSlouching ? 'WARNING: DEFLECTION FLAGGED' : 'ALIGNMENT CORRECT'}`, 25, 60);

      // Draw vector lines between nose and shoulders
      const nosePx = nose.x * w;
      const nosePy = nose.y * h;
      const lShPx = leftShoulder.x * w;
      const lShPy = leftShoulder.y * h;
      const rShPx = rightShoulder.x * w;
      const rShPy = rightShoulder.y * h;
      const shMidX = (lShPx + rShPx) / 2;
      const shMidY = (lShPy + rShPy) / 2;

      ctx.strokeStyle = isSlouching ? 'rgba(255, 0, 60, 0.8)' : 'rgba(243, 227, 0, 0.8)';
      ctx.lineWidth = 2;
      
      ctx.beginPath();
      ctx.moveTo(nosePx, nosePy);
      ctx.lineTo(shMidX, shMidY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(lShPx, lShPy);
      ctx.lineTo(rShPx, rShPy);
      ctx.stroke();
    }
  };

  // 6. Streamer Mode Horns, visors, and gesture drawings
  const drawStreamerSpecialEffects = (
    ctx: CanvasRenderingContext2D, 
    faces: any[], 
    hands: any[], 
    w: number, h: number
  ) => {
    // A. Render holographic futuristic glasses/masks using face landmarks
    if (faces.length > 0) {
      const landmarks = faces[0];

      // Draw cyberpunk glowing HUD glasses/visors
      // Index details: Left Eye outer = 33, Right Eye outer = 263, Nose tip = 4, Forehead center = 10
      const leftOuter = landmarks[33];
      const rightOuter = landmarks[263];
      const noseTip = landmarks[4];

      if (leftOuter && rightOuter && noseTip) {
        const lx = leftOuter.x * w;
        const ly = leftOuter.y * h;
        const rx = rightOuter.x * w;
        const ry = rightOuter.y * h;
        const nx = noseTip.x * w;
        const ny = noseTip.y * h;

        // Glowing cyan Visor overlay
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.8)';
        ctx.fillStyle = 'rgba(0, 240, 255, 0.15)';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(0, 240, 255, 0.8)';

        ctx.beginPath();
        ctx.moveTo(lx - 15, ly - 10);
        ctx.lineTo(rx + 15, ry - 10);
        ctx.lineTo(rx + 10, ry + 15);
        ctx.lineTo(nx, ny + 5);
        ctx.lineTo(lx - 10, ly + 15);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.shadowBlur = 0; // reset
      }
    }

    // B. Implement AirSketch: glowing hand drawing
    // Index finger tip is index 8. Thumb tip is index 4.
    // If the index and thumb are pinched together, we write coordinate path.
    if (hands.length > 0) {
      const hand = hands[0];
      const thumb = hand[4];
      const index = hand[8];

      if (thumb && index) {
        const tx = thumb.x * w;
        const ty = thumb.y * h;
        const ix = index.x * w;
        const iy = index.y * h;

        // Pinch check: distance between thumb and index tips
        const distance = Math.sqrt((tx - ix)**2 + (ty - iy)**2);
        
        // If distance is very small, user is pinching (drawing in air)
        const isPinching = distance < 25; 
        
        if (isPinching) {
          isDrawingRef.current = true;
          // Append point
          airSketchPathsRef.current.push({ x: ix, y: iy, time: Date.now() });
          
          // Trigger dynamic drawing synth tones
          const freq = 600 + (h - iy) * 1.5; // Pitch mapping vertical coordinates!
          synth.playBeep(freq, 0.05, 'triangle', 0.03);
        } else {
          isDrawingRef.current = false;
        }

        // Draw small pointer target ring at fingertip
        ctx.strokeStyle = isPinching ? '#ff003c' : '#00f0ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ix, iy, isPinching ? 8 : 12, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isPinching ? '#ff003c' : '#00f0ff';
        ctx.font = '8px "Share Tech Mono"';
        ctx.fillText(isPinching ? "DRAWING STATE // ACTIVE" : "PINCH TO DRAW IN AIR", ix + 15, iy);
      }
    }

    // Render the active glowing AirSketch line paths
    if (airSketchPathsRef.current.length > 0) {
      ctx.strokeStyle = 'rgba(255, 0, 102, 0.95)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowBlur = 12;
      ctx.shadowColor = 'rgba(255, 0, 102, 0.9)';

      ctx.beginPath();
      airSketchPathsRef.current.forEach((pt, idx) => {
        if (idx === 0) {
          ctx.moveTo(pt.x, pt.y);
        } else {
          ctx.lineTo(pt.x, pt.y);
        }
      });
      ctx.stroke();
      ctx.shadowBlur = 0; // reset
    }
  };

  // 7. Accessibility Mode target highlights
  const drawAccessibilityOverlay = (ctx: CanvasRenderingContext2D, objects: DetectionResult[], w: number, h: number) => {
    // Draw thick bold outline highlighting the central coordinate
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.35, h * 0.35, w * 0.3, h * 0.3);

    // Audio directional targeting logic
    if (objects.length > 0) {
      const primary = objects[0];
      const [bx, by, bw, bh] = primary.bbox;
      const ocx = bx + bw / 2;

      // Draw focus bracket around primary
      ctx.strokeStyle = '#00ff66';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx - 10, by - 10, bw + 20, bh + 20);

      // Display simple navigation text
      ctx.fillStyle = '#00ff66';
      ctx.font = 'bold 14px "Orbitron"';
      let direction = 'CENTER';
      if (ocx < w * 0.35) direction = 'LEFT FLANK';
      if (ocx > w * 0.65) direction = 'RIGHT FLANK';
      
      ctx.fillText(`PRIMARY FOCUS TARGET IN: ${direction}`, 30, h - 35);
    }
  };

  // 8. Default Tactical Metrics
  const drawTacticalGridMetrics = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.2)';
    ctx.lineWidth = 1;

    // Lateral horizon lines
    ctx.beginPath();
    ctx.moveTo(30, h * 0.9);
    ctx.lineTo(w - 30, h * 0.9);
    ctx.stroke();

    // Graphic scale metrics
    ctx.fillStyle = 'rgba(0, 240, 255, 0.4)';
    ctx.font = '8px "Share Tech Mono"';
    ctx.fillText("SURVEILLANCE RADAR SCALES: 10m // 30m // 50m", 30, h * 0.88);
  };

  // 9. Face Mesh overlay rendering (High aesthetics)
  const drawFaceTelemetry = (ctx: CanvasRenderingContext2D, faces: any[], mode: string) => {
    let strokeColor = 'rgba(0, 240, 255, 0.3)';
    if (mode === 'Detective') strokeColor = 'rgba(255, 102, 0, 0.3)';
    if (mode === 'Streamer') strokeColor = 'rgba(255, 0, 240, 0.4)';
    
    ctx.fillStyle = strokeColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 0.5;

    const w = ctx.canvas.width;
    const h = ctx.canvas.height;

    faces.forEach((landmarks: any) => {
      // To ensure high FPS and aesthetic cyberpunk look, we draw a select sparse subset of face landmarks
      // (eyebrows, outline, nose ridge, lips) rather than all 468 dots, which can look cluttered.
      
      // Face outline indexes
      const outlineIdx = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
      
      ctx.beginPath();
      outlineIdx.forEach((idx, i) => {
        const pt = landmarks[idx];
        if (pt) {
          if (i === 0) ctx.moveTo(pt.x * w, pt.y * h);
          else ctx.lineTo(pt.x * w, pt.y * h);
        }
      });
      ctx.closePath();
      ctx.stroke();

      // Lips outline
      const lipsIdx = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
      ctx.beginPath();
      lipsIdx.forEach((idx, i) => {
        const pt = landmarks[idx];
        if (pt) {
          if (i === 0) ctx.moveTo(pt.x * w, pt.y * h);
          else ctx.lineTo(pt.x * w, pt.y * h);
        }
      });
      ctx.closePath();
      ctx.stroke();

      // Draw small target circle on center of face
      const nose = landmarks[4];
      if (nose) {
        ctx.strokeStyle = mode === 'Detective' ? '#ff6600' : '#00f0ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(nose.x * w, nose.y * h, 14, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(nose.x * w - 18, nose.y * h);
        ctx.lineTo(nose.x * w + 18, nose.y * h);
        ctx.moveTo(nose.x * w, nose.y * h - 18);
        ctx.lineTo(nose.x * w, nose.y * h + 18);
        ctx.stroke();
      }
    });
  };

  // 10. Hand Skeleton drawing
  const drawHandTelemetry = (ctx: CanvasRenderingContext2D, hands: any[], mode: string) => {
    let color = 'rgba(0, 255, 102, 0.7)';
    if (mode === 'Detective') color = 'rgba(255, 102, 0, 0.7)';
    if (mode === 'Streamer') color = 'rgba(255, 0, 102, 0.85)';

    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;

    const w = ctx.canvas.width;
    const h = ctx.canvas.height;

    // MediaPipe Hands joints structure mapping
    // Thumb: 0-1-2-3-4, Index: 0-5-6-7-8, Middle: 9-10-11-12, Ring: 13-14-15-16, Pinky: 0-17-18-19-20
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8], // Index
      [5, 9], [9, 10], [10, 11], [11, 12], // Middle
      [9, 13], [13, 14], [14, 15], [15, 16], // Ring
      [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
      [13, 17] // Palm bottom
    ];

    hands.forEach((landmarks: any) => {
      // Draw joint dots
      ctx.fillStyle = '#ffffff';
      landmarks.forEach((pt: any) => {
        ctx.beginPath();
        ctx.arc(pt.x * w, pt.y * h, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw connection lines
      ctx.beginPath();
      connections.forEach(([s, e]) => {
        const startPt = landmarks[s];
        const endPt = landmarks[e];
        if (startPt && endPt) {
          ctx.moveTo(startPt.x * w, startPt.y * h);
          ctx.lineTo(endPt.x * w, endPt.y * h);
        }
      });
      ctx.stroke();
    });
  };

  // 11. Pose Skeleton drawing
  const drawPoseTelemetry = (ctx: CanvasRenderingContext2D, poseLandmarks: any, mode: string) => {
    let color = 'rgba(255, 255, 255, 0.45)';
    if (mode === 'Detective') color = 'rgba(0, 240, 255, 0.4)';
    if (mode === 'Study') color = 'rgba(243, 227, 0, 0.5)';

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    const w = ctx.canvas.width;
    const h = ctx.canvas.height;

    // Standard skeletal connections for shoulders, arms, chest, spine
    const connections = [
      [11, 12], // shoulder-to-shoulder
      [11, 13], [13, 15], // left arm
      [12, 14], [14, 16], // right arm
      [11, 23], [12, 24], [23, 24] // torso
    ];

    ctx.beginPath();
    connections.forEach(([s, e]) => {
      const startPt = poseLandmarks[s];
      const endPt = poseLandmarks[e];
      if (startPt && endPt) {
        ctx.moveTo(startPt.x * w, startPt.y * h);
        ctx.lineTo(endPt.x * w, endPt.y * h);
      }
    });
    ctx.stroke();

    // Render nodes as small circles
    ctx.fillStyle = color;
    [11, 12, 13, 14, 15, 16].forEach(idx => {
      const pt = poseLandmarks[idx];
      if (pt) {
        ctx.beginPath();
        ctx.arc(pt.x * w, pt.y * h, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };

  return (
    <div className="relative w-full h-full border border-[#00f0ff]/20 bg-[#020205] flex items-center justify-center overflow-hidden">
      
      {/* 1. Real-time Video mirroring underneath overlays */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute top-0 left-0 w-full h-full object-cover scale-x-[-1] pointer-events-none z-0 ${
          activeMode === 'Detective' ? 'grayscale brightness-125 contrast-125' : ''
        } ${activeMode === 'Security' ? 'sepia hue-rotate-[320deg]' : ''}`}
      />

      {/* 2. Unified Canvas Renderer */}
      <div className="relative w-full h-full flex items-center justify-center">
        {/* Floating Futuristic Scanlines grid overlay */}
        <div className="scanlines z-10" />

        {/* Dual-buffer drawing telemetry canvas */}
        <canvas
          ref={drawingCanvasRef}
          className="absolute top-0 left-0 w-full h-full object-cover scale-x-[-1] z-20"
        />

        {/* Flash alarm overlay for Security breaches */}
        {activeMode === 'Security' && securityBreached && (
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-30 alarm-pulse border-[4px] border-[#ff003c]" />
        )}

        {/* Slouching warning overlay */}
        {activeMode === 'Study' && slouching && (
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-30 bg-[#f3e300]/5 border-[4px] border-[#f3e300]/80 flex flex-col items-center justify-center">
            <div className="flex items-center gap-2 px-6 py-3 bg-[#0a0a0f] border border-[#f3e300] text-[#f3e300] font-hud rounded shadow-2xl animate-bounce">
              <AlertTriangle className="w-6 h-6" />
               <span className="text-sm tracking-wider uppercase">Slouch Deflection Flagged! Straighten Posture</span>
            </div>
          </div>
        )}
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-[#07070c]/95 flex flex-col items-center justify-center z-50 p-6">
          <div className="relative w-28 h-28 flex items-center justify-center mb-6">
            <RefreshCw className="w-16 h-16 text-[#00f0ff] animate-spin" />
            <Eye className="w-8 h-8 text-[#ff003c] absolute" />
          </div>
          
          <h2 className="text-[#00f0ff] font-hud font-bold text-lg tracking-widest uppercase mb-2 animate-pulse">
            Booting C.A.V.I.S. Neural Core
          </h2>
          
          <div className="w-64 bg-slate-900 border border-[#00f0ff]/20 h-2.5 rounded-full overflow-hidden mb-4">
            <div className="bg-[#00f0ff] h-full rounded-full transition-all duration-300 w-3/4 animate-pulse" />
          </div>
          
          <p className="text-slate-400 font-mono text-xs tracking-wider loading-ticker">
            {loadingStatus}
          </p>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="absolute inset-0 bg-[#07070c]/98 flex flex-col items-center justify-center z-50 p-6 text-center">
          <AlertTriangle className="w-16 h-16 text-[#ff003c] mb-4 animate-bounce" />
          <h2 className="text-[#ff003c] font-hud font-bold text-lg tracking-widest uppercase mb-2">
            Sensor Capture Error
          </h2>
          <p className="text-slate-300 font-mono text-sm max-w-md">
            {errorMessage}
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="mt-6 cyber-button cyber-button-magenta"
          >
            Reinitialize Sensors
          </button>
        </div>
      )}

      {/* Real-time HUD Telemetry Badge Overlay (Floating corner details) */}
      {!loading && !errorMessage && (
        <>
          {/* Top-Left Diagnostics */}
          <div className="absolute top-4 left-4 z-40 p-2 bg-[#0a0a14]/85 border border-[#00f0ff]/10 rounded-sm pointer-events-none font-mono text-[10px] text-[#00f0ff] flex flex-col gap-1 shadow-lg">
            <div className="flex items-center gap-1.5 border-b border-[#00f0ff]/20 pb-1 mb-1">
              <span className="w-1.5 h-1.5 bg-[#00ff66] rounded-full animate-ping" />
              <span className="font-hud font-bold uppercase tracking-widest">SENSORS ONLINE</span>
            </div>
            <span>SYS_FPS: {localFps} / 60</span>
            <span>INFERENCE_SPEED: ~28ms</span>
            <span>RESOLUTION: {drawingCanvasRef.current?.width || 0}x{drawingCanvasRef.current?.height || 0}</span>
            <span>ACTIVE_TARGETS: {targetCount}</span>
          </div>

          {/* Top-Right Operation Matrix Badge */}
          <div className="absolute top-4 right-4 z-40 p-2 bg-[#0a0a14]/85 border border-[#ff003c]/20 rounded-sm pointer-events-none font-hud text-[10px] text-[#ff003c] flex items-center gap-2 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-[#ff003c] animate-pulse" />
            <span className="font-bold tracking-widest uppercase">MATRIX: {activeMode.toUpperCase()}</span>
          </div>
        </>
      )}
    </div>
  );
};

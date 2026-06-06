import { useState, useEffect, useCallback, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';

export interface DetectionResult {
  bbox: [number, number, number, number]; // [x, y, width, height]
  class: string;
  score: number;
}

export interface UnifiedTelemetry {
  objects: DetectionResult[];
  faces: any[];
  hands: any[];
  pose: any;
  fps: number;
}

export const useMediaPipe = () => {
  // loading=true only blocks the canvas inference loop, NOT the page render
  const [loading, setLoading] = useState(true);
  const [loadingStatus, setLoadingStatus] = useState<string>('Initializing neural systems...');
  const cocoModelRef = useRef<cocoSsd.ObjectDetection | null>(null);

  const faceMeshRef = useRef<any>(null);
  const handsRef = useRef<any>(null);
  const poseRef = useRef<any>(null);

  const latestResults = useRef<UnifiedTelemetry>({
    objects: [],
    faces: [],
    hands: [],
    pose: null,
    fps: 0
  });

  const lastFrameTimeRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);

  useEffect(() => {
    let active = true;

    const waitForGlobal = (name: string, timeoutMs = 8000): Promise<boolean> => {
      return new Promise(resolve => {
        if ((window as any)[name]) { resolve(true); return; }
        const start = Date.now();
        const interval = setInterval(() => {
          if ((window as any)[name]) { clearInterval(interval); resolve(true); }
          else if (Date.now() - start > timeoutMs) { clearInterval(interval); resolve(false); }
        }, 200);
      });
    };

    const initializeModels = async () => {
      try {
        // Step 1: TensorFlow.js backend — critical, must succeed
        setLoadingStatus('Booting TensorFlow.js WebGL accelerator...');
        await tf.ready();
        try {
          await tf.setBackend('webgl');
        } catch {
          await tf.setBackend('cpu');
        }

        if (!active) return;

        // Step 2: COCO-SSD object detector — load it but don't block indefinitely
        setLoadingStatus('Loading COCO-SSD object detector...');
        try {
          const model = await Promise.race([
            cocoSsd.load({ base: 'lite_mobilenet_v2' }),
            new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 30000))
          ]) as cocoSsd.ObjectDetection;
          cocoModelRef.current = model;
        } catch (e) {
          console.warn('COCO-SSD load failed or timed out, object detection disabled.', e);
        }

        if (!active) return;

        // Step 3: MediaPipe models — optional, skip gracefully if CDN unavailable
        setLoadingStatus('Connecting to MediaPipe vision engines...');

        const faceAvail = await waitForGlobal('FaceMesh', 8000);
        if (faceAvail && active) {
          try {
            const FaceMesh = (window as any).FaceMesh;
            const faceMesh = new FaceMesh({
              locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`
            });
            faceMesh.setOptions({ maxNumFaces: 2, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
            faceMesh.onResults((results: any) => { latestResults.current.faces = results.multiFaceLandmarks || []; });
            faceMeshRef.current = faceMesh;
            setLoadingStatus('Face mesh online...');
          } catch (e) { console.warn('FaceMesh init failed', e); }
        }

        const handsAvail = await waitForGlobal('Hands', 6000);
        if (handsAvail && active) {
          try {
            const Hands = (window as any).Hands;
            const hands = new Hands({
              locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
            });
            hands.setOptions({ maxNumHands: 2, modelComplexity: 1, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
            hands.onResults((results: any) => { latestResults.current.hands = results.multiHandLandmarks || []; });
            handsRef.current = hands;
            setLoadingStatus('Hand tracker online...');
          } catch (e) { console.warn('Hands init failed', e); }
        }

        const poseAvail = await waitForGlobal('Pose', 6000);
        if (poseAvail && active) {
          try {
            const Pose = (window as any).Pose;
            const pose = new Pose({
              locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
            });
            pose.setOptions({ modelComplexity: 1, smoothLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
            pose.onResults((results: any) => { latestResults.current.pose = results.poseLandmarks || null; });
            poseRef.current = pose;
            setLoadingStatus('Pose estimation online...');
          } catch (e) { console.warn('Pose init failed', e); }
        }

        if (!active) return;
        setLoading(false);
        setLoadingStatus('All systems nominal. C.A.V.I.S. fully online.');

      } catch (err: any) {
        console.error('Model initialization error:', err);
        if (active) {
          // Even if something fails, unlock the UI so the camera still shows
          setLoading(false);
          setLoadingStatus(`Partial load — some modules offline: ${err.message}`);
        }
      }
    };

    initializeModels();

    return () => {
      active = false;
      try { if (faceMeshRef.current) faceMeshRef.current.close(); } catch (_) {}
      try { if (handsRef.current) handsRef.current.close(); } catch (_) {}
      try { if (poseRef.current) poseRef.current.close(); } catch (_) {}
    };
  }, []);

  const runInference = useCallback(async (videoEl: HTMLVideoElement) => {
    if (!videoEl || videoEl.readyState < 2) return latestResults.current;

    // FPS counter
    const now = performance.now();
    frameCountRef.current++;
    const elapsed = now - lastFrameTimeRef.current;
    if (elapsed >= 1000) {
      latestResults.current.fps = Math.round((frameCountRef.current * 1000) / elapsed);
      frameCountRef.current = 0;
      lastFrameTimeRef.current = now;
    }

    try {
      if (cocoModelRef.current) {
        const predictions = await cocoModelRef.current.detect(videoEl);
        latestResults.current.objects = predictions.map(p => ({
          bbox: p.bbox,
          class: p.class,
          score: p.score
        }));
      }

      if (faceMeshRef.current) {
        try { await faceMeshRef.current.send({ image: videoEl }); } catch (_) {}
      }
      if (handsRef.current) {
        try { await handsRef.current.send({ image: videoEl }); } catch (_) {}
      }
      if (poseRef.current) {
        try { await poseRef.current.send({ image: videoEl }); } catch (_) {}
      }
    } catch (err) {
      console.warn('Inference frame skipped:', err);
    }

    return latestResults.current;
  }, []);

  return {
    loading,
    loadingStatus,
    runInference,
    getTelemetry: () => latestResults.current
  };
};

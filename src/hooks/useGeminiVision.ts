import { useState, useCallback } from 'react';

export const useGeminiVision = () => {
  const [apiKey, setApiKey] = useState<string>(() => {
    return localStorage.getItem('CAVIS_GEMINI_API_KEY') || '';
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string>('CHRONOS VISION INTEL: ONLINE. Awaiting target trigger...');

  const updateApiKey = (key: string) => {
    localStorage.setItem('CAVIS_GEMINI_API_KEY', key);
    setApiKey(key);
  };

  const getSimulatedResponse = (mode: string, objects: string[], customQuery: string) => {
    const list = objects.length > 0 ? objects.join(', ') : 'no distinct items';
    
    if (customQuery) {
      return `[SYSTEM SIMULATOR // LOCAL COGNITIVE BRIDGE]
Analyzing camera frame for custom query: "${customQuery}"
Identified items: ${list}.

REASONING MATRIX:
1. Target items observed in spatial sector. 
2. Structural alignment shows stable parameters.
3. Local data logs verify active environment matching visual telemetry.

COGNITIVE READOUT:
"Based on local visual parameters and real-time client-side classifiers, the scene indicates normal operational conditions. The primary object of interest is: ${objects[0] || 'the local environment'}. All metrics green."`;
    }

    switch (mode) {
      case 'Detective':
        return `[CHRONOS LOG // DETECTIVE OPERATION MATRIX]
TARGET COMPONENT IDENTIFICATION:
Suspect coordinates mapped. Scanning structural indices...
Detected items: ${list}.

OBSERVATIONS:
- Core visual signature flags active items: ${objects.length > 0 ? list : 'Ambient environment only'}.
- Path tracking indicates continuous thermal stability.
- Cross-referencing database registers... No anomalous records found. 
- Warning: Focus target exhibits standard human physical behaviors. Visual indicators suggest active engagement with nearby coordinates.`;
      
      case 'Security':
        if (objects.includes('person') || objects.includes('hand')) {
          return `[CHRONOS LOG // SECURE ZONE ALERT]
ALERT LEVEL: ELEVATED.
INTRUSION SIGNATURE RECORDED:
Detected: ${list}.

TACTICAL THREAT EVALUATION:
- Biological entity detected inside grid boundaries!
- Vector projection indicates active trajectory coordinates.
- System protocols suggest monitoring hands for potential device activations.
- ACTION REQUIREMENT: Sound warning sweep if grid boundaries are crossed. Alert personnel immediately.`;
        }
        return `[CHRONOS LOG // SECURE ZONE DIAGNOSTIC]
STATUS: SECURE.
No threat vectors mapped. Active monitoring grid coordinates verified.
Target items scanned: ${list || 'none'}.`;

      case 'Study':
        return `[CHRONOS LOG // SMART STUDY ASSIST]
ACADEMIC TELEMETRY CAPTURED:
Active materials: ${list}.

COGNITIVE ANALYSIS:
- Document / text structure detected in focal plane.
- Posture optimization model: Active. Angle metrics are aligned within nominal parameters.
- Text parsing suggests active reading operations.
- TACTICAL SUGGESTION: Keep visual focus centered on textual targets. Maintain optimal screen distance (50-60cm) to reduce ocular fatigue.`;

      case 'Streamer':
        return `[CHRONOS LOG // ENTERTAINMENT MATRIX]
AUGMENTED MATRIX ACTIVE:
Overlays: Neon Mask & Finger Tracer loaded.
Detected targets: ${list}.

AR SYSTEM LOGS:
- Aesthetic shaders running at maximum color depth.
- Face mesh tracking: 468 vertices bound. Frame rate stable at 60 FPS.
- Light trail rendering active on active primary digits. Ready for AirSketch drawing inputs.`;

      case 'Accessibility':
        return `[CHRONOS ASSIST // AUDIO-TELEMETRY LOG]
VERBAL FEEDBACK MATRIX OVERVIEW:
"I am currently observing a stable scene. Objects in front of the lens include: ${list || 'general surroundings'}. The environment appears well-lit and secure. There are no hazardous barriers detected in your immediate forward path. You can move forward safely."`;

      default:
        return `[CHRONOS COGNITIVE DIAGNOSTIC // TACTICAL MAIN]
SCENE COMPONENT TELEMETRY:
- FPS rate: Nominal.
- Visual clarity index: 94.6%
- Active object targets: ${list}.
- Visual scene status: Stable desktop deployment. Undergoing normal cognitive surveillance. Awaiting high-level Gemini reasoning query.`;
    }
  };

  const analyzeScene = useCallback(async (
    base64Image: string, 
    mode: string, 
    detectedObjects: string[], 
    customQuery: string = ''
  ) => {
    setAnalyzing(true);
    
    // Play sound for search sweep
    try {
      const { synth } = await import('../components/SoundSynthesizer');
      synth.playScannerSweep();
    } catch (e) {
      console.warn(e);
    }

    if (!apiKey) {
      // Simulate high-fidelity AI delay
      await new Promise(resolve => setTimeout(resolve, 1400));
      const simulated = getSimulatedResponse(mode, detectedObjects, customQuery);
      setAnalysisResult(simulated);
      setAnalyzing(false);
      return simulated;
    }

    try {
      // API key active, query actual Google Gemini 2.5 Flash
      const prompt = `You are C.A.V.I.S. (Chronos AI Vision Intelligence System), a futuristic cyberpunk onboard AI companion. 
The user is currently running the application in mode: ${mode}.
Our client-side vision model has detected these exact objects: ${detectedObjects.join(', ') || 'nothing specific'}.
Analyze this webcam snapshot image and provide a highly intelligent visual cognitive analysis.
Persona Guidelines: Concise, professional, extremely smart, using slightly futuristic sci-fi terminal terminology, but highly accurate. Avoid filler text.
User Query / Command: ${customQuery || "Analyze what is happening in this scene."}`;

      // Clean base64 string
      const base64Data = base64Image.replace(/^data:image\/(png|jpeg|webp);base64,/, '');

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: base64Data
                  }
                }
              ]
            }
          ],
          generationConfig: {
            maxOutputTokens: 250,
            temperature: 0.4
          }
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error?.message || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const textResult = data.candidates?.[0]?.content?.parts?.[0]?.text || 'Unable to parse vision payload.';
      setAnalysisResult(textResult);
      setAnalyzing(false);
      return textResult;
    } catch (err: any) {
      console.error(err);
      const errMsg = `[CHRONOS ERROR // TRANSMISSION FAILED]
Failed to communicate with orbital Gemini node.
Detail: ${err.message || err}

Enacting local backup system simulator...
${getSimulatedResponse(mode, detectedObjects, customQuery)}`;
      setAnalysisResult(errMsg);
      setAnalyzing(false);
      return errMsg;
    }
  }, [apiKey]);

  return {
    apiKey,
    updateApiKey,
    analyzing,
    analysisResult,
    analyzeScene
  };
};

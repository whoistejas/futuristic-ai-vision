import { useState, useEffect, useRef, useCallback } from 'react';

interface UseSpeechControlProps {
  onModeSwitch: (mode: string) => void;
  onAnalyzeTrigger: () => void;
  onClearSketch: () => void;
  currentMode: string;
}

export const useSpeechControl = ({
  onModeSwitch,
  onAnalyzeTrigger,
  onClearSketch,
  currentMode
}: UseSpeechControlProps) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceVolume, setVoiceVolume] = useState(0); // For graphic audio visualization
  
  const recognitionRef = useRef<any>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakVisualizerTimerRef = useRef<number | null>(null);
  const currentModeRef = useRef(currentMode);

  // Sync mode ref
  useEffect(() => {
    currentModeRef.current = currentMode;
  }, [currentMode]);

  // Voice Speech Synthesizer (TTS)
  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;

    // Stop active speech
    window.speechSynthesis.cancel();
    if (speakVisualizerTimerRef.current) {
      clearInterval(speakVisualizerTimerRef.current);
    }

    // Strip out Markdown codes like [CHRONOS LOG] or asterisks to make it speak cleanly
    const cleanedText = text
      .replace(/\[.*?\]/g, '')
      .replace(/\*+/g, '')
      .replace(/[-#_]/g, ' ')
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utteranceRef.current = utterance;

    // Cyberpunk voice configuration: slightly fast, medium-high pitch for artificial tone
    utterance.rate = 1.05;
    utterance.pitch = 0.95;

    // Set voice to an English-speaking one if available
    const voices = window.speechSynthesis.getVoices();
    const targetVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) ||
                        voices.find(v => v.lang.startsWith('en')) ||
                        voices[0];
    if (targetVoice) {
      utterance.voice = targetVoice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      // Simulate real-time vocal audio wave data for HUD visualizer
      speakVisualizerTimerRef.current = window.setInterval(() => {
        setVoiceVolume(Math.random() * 40 + 60); // fluctuate between 60% and 100% volume
      }, 70);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setVoiceVolume(0);
      if (speakVisualizerTimerRef.current) {
        clearInterval(speakVisualizerTimerRef.current);
      }
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setVoiceVolume(0);
      if (speakVisualizerTimerRef.current) {
        clearInterval(speakVisualizerTimerRef.current);
      }
    };

    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setVoiceVolume(0);
    if (speakVisualizerTimerRef.current) {
      clearInterval(speakVisualizerTimerRef.current);
    }
  }, []);

  // Voice Command Recognizer (STT)
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition is not supported in this browser version. Voice commands disabled.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      console.log("Voice surveillance online. Awaiting keywords ('chronos', 'aegis')...");
    };

    recognition.onresult = (event: any) => {
      const resultIndex = event.resultIndex;
      const transcript = event.results[resultIndex][0].transcript.toLowerCase().trim();
      console.log(`STT Capture: "${transcript}"`);

      // Commands can be wake-word prefixed or direct
      const isAddressed = transcript.includes('chronos') || transcript.includes('aegis') || transcript.includes('system');

      if (isAddressed || true) { // Allow direct commands too for high ease of use
        if (transcript.includes('tactical') || transcript.includes('default')) {
          onModeSwitch('Tactical');
          speak("Reverting system parameters to main tactical overlay.");
        } else if (transcript.includes('detective') || transcript.includes('crime')) {
          onModeSwitch('Detective');
          speak("Initiating crime scene detective sweep mode.");
        } else if (transcript.includes('security') || transcript.includes('perimeter')) {
          onModeSwitch('Security');
          speak("Securing zone. Active intrusion defenses deployed.");
        } else if (transcript.includes('study') || transcript.includes('book') || transcript.includes('notes')) {
          onModeSwitch('Study');
          speak("Smart study algorithms initialized. Posture warning activated.");
        } else if (transcript.includes('streamer') || transcript.includes('sketch')) {
          onModeSwitch('Streamer');
          speak("Streaming HUD overlays and vector air sketch system loaded.");
        } else if (transcript.includes('accessibility') || transcript.includes('assist')) {
          onModeSwitch('Accessibility');
          speak("Accessibility assist online. Active descriptive telemetry running.");
        } else if (transcript.includes('analyze') || transcript.includes('capture') || transcript.includes('identify')) {
          onAnalyzeTrigger();
        } else if (transcript.includes('clear') || transcript.includes('erase')) {
          onClearSketch();
          speak("AirSketch canvases cleared.");
        }
      }
    };

    recognition.onerror = (err: any) => {
      if (err.error !== 'no-speech') {
        console.warn("STT Engine Error", err);
      }
    };

    recognition.onend = () => {
      // Auto-restart continuous surveillance if active
      if (isListening) {
        try {
          recognition.start();
        } catch (e) {
          // Already running or blocked
        }
      }
    };

    recognitionRef.current = recognition;

    // Auto start
    try {
      recognition.start();
    } catch (e) {
      console.warn("Speech recognition blocked until user interaction", e);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }
    };
  }, [onModeSwitch, onAnalyzeTrigger, onClearSketch, speak]);

  const toggleListening = () => {
    if (!recognitionRef.current) return;
    if (isListening) {
      setIsListening(false);
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.warn(e);
      }
    }
  };

  return {
    isListening,
    toggleListening,
    speak,
    stopSpeaking,
    isSpeaking,
    voiceVolume
  };
};

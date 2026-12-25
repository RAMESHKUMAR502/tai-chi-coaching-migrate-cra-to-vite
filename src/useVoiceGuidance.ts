import { useCallback, useEffect, useRef, useState } from 'react';

const SPEECH_COOLDOWN_MS = 5000;

function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis?.speak === 'function' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function useVoiceGuidance(feedback: string, sessionActive: boolean) {
  const supported = isSpeechSynthesisSupported();
  const [enabled, setEnabled] = useState(false);
  const [muted, setMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSpeakingRef = useRef(false);
  const previousFeedbackRef = useRef<string | null>(null);
  const lastSpokenFeedbackRef = useRef<string | null>(null);
  const lastSpokenAtRef = useRef(Number.NEGATIVE_INFINITY);

  const stopSpeaking = useCallback(() => {
    if (!supported) return;

    window.speechSynthesis.cancel();
    isSpeakingRef.current = false;
    setIsSpeaking(false);
  }, [supported]);

  const toggleEnabled = useCallback(() => {
    setEnabled((current) => !current);
  }, []);

  const toggleMuted = useCallback(() => {
    setMuted((current) => !current);
  }, []);

  useEffect(() => {
    if (!supported || !sessionActive || !enabled || muted) {
      stopSpeaking();
    }
  }, [enabled, muted, sessionActive, stopSpeaking, supported]);

  useEffect(() => {
    const text = feedback.trim();
    const isNewFeedback = text !== previousFeedbackRef.current;
    previousFeedbackRef.current = text;

    if (
      !isNewFeedback ||
      !text ||
      !supported ||
      !sessionActive ||
      !enabled ||
      muted ||
      text === lastSpokenFeedbackRef.current
    ) {
      return;
    }

    const speechSynthesis = window.speechSynthesis;
    const now = Date.now();
    if (
      isSpeakingRef.current ||
      speechSynthesis.speaking ||
      speechSynthesis.pending ||
      now - lastSpokenAtRef.current < SPEECH_COOLDOWN_MS
    ) {
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.7;
      utterance.volume = 1;
      utterance.lang = 'en-US';
      const englishVoices = speechSynthesis.getVoices().filter(
        (voice) => voice.lang.toLowerCase() === 'en-us'
      );
      const voice = englishVoices.find((option) => option.default) ?? englishVoices[0];
      if (voice) utterance.voice = voice;
      utterance.onend = () => {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
      };
      utterance.onerror = (event) => {
        isSpeakingRef.current = false;
        setIsSpeaking(false);
        if (event.error !== 'canceled' && event.error !== 'interrupted') {
          setError('Voice playback failed. Check your browser speech settings.');
        }
      };

      isSpeakingRef.current = true;
      lastSpokenFeedbackRef.current = text;
      lastSpokenAtRef.current = now;
      setError(null);
      setIsSpeaking(true);
      speechSynthesis.speak(utterance);
    } catch {
      isSpeakingRef.current = false;
      setIsSpeaking(false);
      setError('Voice playback failed. Check your browser speech settings.');
    }
  }, [enabled, feedback, muted, sessionActive, supported]);

  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  return {
    supported,
    enabled,
    muted,
    isSpeaking,
    error,
    toggleEnabled,
    toggleMuted,
    stopSpeaking,
  };
}

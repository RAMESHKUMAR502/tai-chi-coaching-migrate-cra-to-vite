import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVoiceGuidance } from './useVoiceGuidance';

const spokenUtterances: SpeechSynthesisUtterance[] = [];
let speechIsActive = false;

const speechSynthesisMock = {
  speak: vi.fn((utterance: SpeechSynthesisUtterance) => {
    spokenUtterances.push(utterance);
    speechIsActive = true;
  }),
  cancel: vi.fn(() => {
    speechIsActive = false;
  }),
  getVoices: vi.fn<() => SpeechSynthesisVoice[]>(() => []),
  get speaking() {
    return speechIsActive;
  },
  pending: false,
};

class MockSpeechSynthesisUtterance {
  readonly text: string;
  rate = 1;
  volume = 1;
  lang = '';
  onend: SpeechSynthesisUtterance['onend'] = null;
  onerror: SpeechSynthesisUtterance['onerror'] = null;

  constructor(text: string) {
    this.text = text;
  }
}

function finishUtterance(utterance: SpeechSynthesisUtterance) {
  speechIsActive = false;
  act(() => {
    utterance.onend?.call(utterance, new Event('end') as SpeechSynthesisEvent);
  });
}

describe('useVoiceGuidance', () => {
  let dateNow: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    spokenUtterances.length = 0;
    speechIsActive = false;
    speechSynthesisMock.speak.mockClear();
    speechSynthesisMock.cancel.mockClear();
    speechSynthesisMock.getVoices.mockReset().mockReturnValue([]);
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: speechSynthesisMock,
    });
    vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);
    dateNow = vi.spyOn(Date, 'now').mockReturnValue(10_000);
  });

  afterEach(() => {
    Reflect.deleteProperty(window, 'speechSynthesis');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('speaks new feedback once with the configured voice settings and cooldown', () => {
    const { result, rerender } = renderHook(
      ({ feedback }) => useVoiceGuidance(feedback, true),
      { initialProps: { feedback: 'Stand in front of the camera.' } }
    );

    act(() => result.current.toggleEnabled());
    expect(speechSynthesisMock.speak).not.toHaveBeenCalled();

    rerender({ feedback: 'Slowly raise your left arm.' });
    expect(spokenUtterances).toHaveLength(1);
    expect(spokenUtterances[0]).toMatchObject({
      rate: 0.7,
      volume: 1,
      lang: 'en-US',
      text: 'Slowly raise your left arm.',
    });

    rerender({ feedback: 'Keep your back straight.' });
    expect(spokenUtterances).toHaveLength(1);

    finishUtterance(spokenUtterances[0]);
    dateNow.mockReturnValue(14_999);
    rerender({ feedback: 'Slowly raise your left arm.' });
    expect(spokenUtterances).toHaveLength(1);

    dateNow.mockReturnValue(15_000);
    rerender({ feedback: 'Shift your weight to your right leg.' });
    expect(spokenUtterances).toHaveLength(2);
  });

  it('uses the default US English voice when available', () => {
    const voice: SpeechSynthesisVoice = {
      default: true,
      lang: 'en-US',
      localService: true,
      name: 'English',
      voiceURI: 'english',
    };
    speechSynthesisMock.getVoices.mockReturnValue([
      { ...voice, default: false, name: 'Other' },
      voice,
    ]);
    const { result, rerender } = renderHook(
      ({ feedback }) => useVoiceGuidance(feedback, true),
      { initialProps: { feedback: 'Starting position.' } }
    );

    act(() => result.current.toggleEnabled());
    rerender({ feedback: 'Relax your shoulders.' });
    expect(spokenUtterances[0].voice).toBe(voice);
  });

  it('stops speech when muted, guidance is disabled, or the session ends', () => {
    const { result, rerender } = renderHook(
      ({ feedback, active }) => useVoiceGuidance(feedback, active),
      { initialProps: { feedback: 'Starting position.', active: true } }
    );

    act(() => result.current.toggleEnabled());
    rerender({ feedback: 'Relax your shoulders.', active: true });
    expect(speechSynthesisMock.speak).toHaveBeenCalledOnce();

    speechSynthesisMock.cancel.mockClear();
    act(() => result.current.toggleMuted());
    expect(speechSynthesisMock.cancel).toHaveBeenCalledOnce();
    expect(result.current.isSpeaking).toBe(false);

    speechSynthesisMock.cancel.mockClear();
    rerender({ feedback: 'Shift your weight to your right leg.', active: true });
    expect(speechSynthesisMock.speak).toHaveBeenCalledOnce();

    act(() => result.current.toggleMuted());
    expect(speechSynthesisMock.speak).toHaveBeenCalledOnce();

    dateNow.mockReturnValue(15_000);
    rerender({ feedback: 'Bend your knees slightly.', active: true });
    expect(speechSynthesisMock.speak).toHaveBeenCalledTimes(2);

    speechSynthesisMock.cancel.mockClear();
    act(() => result.current.toggleEnabled());
    expect(speechSynthesisMock.cancel).toHaveBeenCalledOnce();
    expect(result.current.isSpeaking).toBe(false);

    act(() => result.current.toggleEnabled());
    dateNow.mockReturnValue(20_000);
    rerender({ feedback: 'Keep your shoulders relaxed.', active: true });
    expect(speechSynthesisMock.speak).toHaveBeenCalledTimes(3);

    speechSynthesisMock.cancel.mockClear();
    rerender({ feedback: 'Bend your knees slightly.', active: false });
    expect(speechSynthesisMock.cancel).toHaveBeenCalledOnce();
    expect(result.current.isSpeaking).toBe(false);
  });

  it('cancels speech when the hook unmounts', () => {
    const { result, rerender, unmount } = renderHook(
      ({ feedback }) => useVoiceGuidance(feedback, true),
      { initialProps: { feedback: 'Starting position.' } }
    );

    act(() => result.current.toggleEnabled());
    rerender({ feedback: 'Keep your back straight.' });
    speechSynthesisMock.cancel.mockClear();

    unmount();
    expect(speechSynthesisMock.cancel).toHaveBeenCalledOnce();
  });

  it('reports speech as unsupported when the API is unavailable', () => {
    vi.stubGlobal('SpeechSynthesisUtterance', undefined);
    const { result } = renderHook(() => useVoiceGuidance('Feedback', true));

    expect(result.current.supported).toBe(false);
  });

  it('reports speech errors without throwing', () => {
    const { result, rerender } = renderHook(
      ({ feedback }) => useVoiceGuidance(feedback, true),
      { initialProps: { feedback: 'Starting position.' } }
    );

    act(() => result.current.toggleEnabled());
    rerender({ feedback: 'Relax your shoulders.' });
    const utterance = spokenUtterances[0];
    act(() => {
      utterance.onerror?.call(utterance, {
        error: 'audio-busy',
      } as SpeechSynthesisErrorEvent);
    });

    expect(result.current.isSpeaking).toBe(false);
    expect(result.current.error).toMatch(/voice playback failed/i);
  });
});

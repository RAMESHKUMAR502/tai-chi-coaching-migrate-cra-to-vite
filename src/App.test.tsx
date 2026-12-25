import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('@mediapipe/pose', () => ({
  Pose: class {
    setOptions() {}
    onResults() {}
    close() {
      return Promise.resolve();
    }
    send() {
      return Promise.resolve();
    }
  },
  POSE_CONNECTIONS: [],
}));

vi.mock('@mediapipe/camera_utils', () => ({
  Camera: class {
    start() {
      return Promise.resolve();
    }
    stop() {
      return Promise.resolve();
    }
  },
}));

vi.mock('@mediapipe/drawing_utils', () => ({
  drawConnectors() {},
  drawLandmarks() {},
}));

class MockSpeechSynthesisUtterance {
  constructor(readonly text: string) {}
  rate = 1;
  volume = 1;
  lang = '';
}

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(window, 'speechSynthesis');
  vi.unstubAllGlobals();
});

it('renders the Tai Chi practice start screen', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /tai chi/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /begin practice/i })).toBeInTheDocument();
});

it('provides voice guidance, mute, and stop controls during practice', () => {
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: {
      speak: vi.fn(),
      cancel: vi.fn(),
      speaking: false,
      pending: false,
    },
  });
  vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);

  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /begin practice/i }));

  const enableButton = screen.getByRole('button', { name: 'Voice Guidance: Off' });
  expect(enableButton).toBeEnabled();
  fireEvent.click(enableButton);
  expect(screen.getByRole('button', { name: 'Voice Guidance: On' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  fireEvent.click(screen.getByRole('button', { name: 'Mute' }));
  expect(screen.getByRole('button', { name: 'Unmute' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(screen.getByRole('button', { name: 'Stop Speaking' })).toBeDisabled();
});

it('disables voice controls when speech synthesis is unavailable', () => {
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: undefined,
  });
  vi.stubGlobal('SpeechSynthesisUtterance', undefined);

  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /begin practice/i }));

  expect(screen.getByRole('button', { name: 'Voice Guidance: Off' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Mute' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Stop Speaking' })).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent(
    /voice guidance is not supported/i
  );
});

import { useRef, useEffect, useState, useCallback } from 'react';
import { Pose } from '@mediapipe/pose';
import type { NormalizedLandmarkList } from '@mediapipe/pose';
import { Camera } from '@mediapipe/camera_utils';
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils';
import { POSE_CONNECTIONS } from '@mediapipe/pose';
import { useVoiceGuidance } from './useVoiceGuidance';
import './App.css';

const TAI_CHI_SYSTEM_PROMPT = `You are a Tai Chi form coach specializing in the Yang 24 form. 
You receive body landmark data from a pose detection system and provide brief, calm, specific coaching feedback.
Each landmark has x, y coordinates (0-1 range, relative to frame).
Key landmarks: 11=left shoulder, 12=right shoulder, 13=left elbow, 14=right elbow, 
15=left wrist, 16=right wrist, 23=left hip, 24=right hip, 25=left knee, 26=right knee.
Give ONE specific, actionable coaching tip in 1-2 sentences. 
Be calm, encouraging, and precise. Focus on posture, alignment, and flow.
Examples: "Relax your shoulders down away from your ears." 
"Bend your knees slightly deeper to lower your center of gravity."
"Let your wrists lead the movement with soft, flowing energy."`;

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<Camera | null>(null);
  const poseRef = useRef<Pose | null>(null);
  const lastCallRef = useRef<number>(0);
  const landmarksRef = useRef<NormalizedLandmarkList | null>(null);

  const [started, setStarted] = useState(false);
  const [feedback, setFeedback] = useState('Stand in front of the camera. Begin your form when ready.');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const voiceGuidance = useVoiceGuidance(feedback, started);

  const getClaudeFeedback = useCallback(async (landmarks: NormalizedLandmarkList) => {
    const now = Date.now();
    if (now - lastCallRef.current < 5000 || isAnalyzing) return;
    lastCallRef.current = now;
    setIsAnalyzing(true);

    const keyPoints = {
      left_shoulder: landmarks[11],
      right_shoulder: landmarks[12],
      left_elbow: landmarks[13],
      right_elbow: landmarks[14],
      left_wrist: landmarks[15],
      right_wrist: landmarks[16],
      left_hip: landmarks[23],
      right_hip: landmarks[24],
      left_knee: landmarks[25],
      right_knee: landmarks[26],
      left_ankle: landmarks[27],
      right_ankle: landmarks[28],
    };

    const simplified = Object.entries(keyPoints).reduce<Record<string, {
      x: string;
      y: string;
      visibility: string | undefined;
    }>>((acc, [key, val]) => {
      if (val) acc[key] = { x: val.x.toFixed(2), y: val.y.toFixed(2), visibility: val.visibility?.toFixed(2) };
      return acc;
    }, {});

    try {
      const response = await fetch('https://claudeproxy.clashworldgame88.workers.dev', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1000,
          system: TAI_CHI_SYSTEM_PROMPT,
          messages: [{
            role: 'user',
            content: `Current pose landmarks (x,y are 0-1 normalized coordinates, y increases downward):\n${JSON.stringify(simplified, null, 2)}\n\nProvide one coaching tip for this tai chi practitioner.`
          }]
        })
      });

      const data = await response.json();
      const tip = data.content?.[0]?.text || 'Keep flowing. Maintain your center.';
      setFeedback(tip);
    } catch (error) {
      console.error('Claude API error:', error);
      setFeedback('Stay present. Continue your form with slow, deliberate movement.');
    } finally {
      setIsAnalyzing(false);
    }
  }, [isAnalyzing]);

  useEffect(() => {
    if (!started) return;

    const pose = new Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
    });

    pose.setOptions({
      modelComplexity: 1,
      smoothLandmarks: true,
      enableSegmentation: false,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });

    pose.onResults((results) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = results.image.width;
      canvas.height = results.image.height;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (results.poseLandmarks) {
        drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, {
          color: '#4ade80',
          lineWidth: 2,
        });
        drawLandmarks(ctx, results.poseLandmarks, {
          color: '#ffffff',
          lineWidth: 1,
          radius: 4,
        });

        landmarksRef.current = results.poseLandmarks;
        getClaudeFeedback(results.poseLandmarks);
      }
    });

    poseRef.current = pose;

    const video = videoRef.current;
    if (!video) {
      void pose.close();
      return;
    }

    const camera = new Camera(video, {
      onFrame: async () => {
        if (poseRef.current && videoRef.current) {
          await poseRef.current.send({ image: videoRef.current });
        }
      },
      width: 1280,
      height: 720,
    });

    camera.start();
    cameraRef.current = camera;

    return () => {
      void camera.stop();
      void pose.close();
    };
  }, [started, getClaudeFeedback]);

  const handleStart = () => setStarted(true);

  return (
    <div className="app">
      {!started ? (
        <div className="start-screen">
          <h1>太極拳 Tai Chi</h1>
          <p>AI Form Coach — Yang 24 Style</p>
          <button className="start-btn" onClick={handleStart}>
            BEGIN PRACTICE
          </button>
        </div>
      ) : (
        <div className="camera-container">
          <video ref={videoRef} autoPlay playsInline muted />
          <canvas ref={canvasRef} />
          <div className="status-bar">
            <div className="status-dot" />
            <span className="status-text">
              {isAnalyzing ? 'ANALYZING...' : 'TRACKING'}
            </span>
          </div>
          <div className="voice-guidance-controls" aria-label="Voice guidance controls">
            <button
              type="button"
              aria-pressed={voiceGuidance.enabled}
              disabled={!voiceGuidance.supported}
              onClick={voiceGuidance.toggleEnabled}
            >
              Voice Guidance: {voiceGuidance.enabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              aria-pressed={voiceGuidance.muted}
              disabled={!voiceGuidance.supported || !voiceGuidance.enabled}
              onClick={voiceGuidance.toggleMuted}
            >
              {voiceGuidance.muted ? 'Unmute' : 'Mute'}
            </button>
            <button
              type="button"
              disabled={!voiceGuidance.supported || !voiceGuidance.isSpeaking}
              onClick={voiceGuidance.stopSpeaking}
            >
              Stop Speaking
            </button>
            {!voiceGuidance.supported && (
              <span className="voice-guidance-message" role="status">
                Voice guidance is not supported in this browser.
              </span>
            )}
            {voiceGuidance.error && (
              <span className="voice-guidance-message" role="status">
                {voiceGuidance.error}
              </span>
            )}
          </div>
          <div className="feedback-panel">
            <div className="label">Coach</div>
            <div className="tip">{feedback}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
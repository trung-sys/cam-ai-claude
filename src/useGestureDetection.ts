import React, { useEffect, useRef, useState } from 'react';
import { useAppContext } from './AppContext';
import { FilesetResolver, GestureRecognizer } from '@mediapipe/tasks-vision';

export function useGestureDetection(videoRef: React.RefObject<HTMLVideoElement | null>, canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const { sensitivity } = useAppContext();
  const [currentGesture, setCurrentGesture] = useState<string>('NONE');
  const [gestureConfidence, setGestureConfidence] = useState<number>(0);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(true);
  
  const handLandmarksRef = useRef<any[]>([]);
  
  const detectRef = useRef<number | null>(null);
  const gestureRecognizer = useRef<GestureRecognizer | null>(null);
  const lastVideoTime = useRef<number>(-1);
  const lastDetectionTime = useRef<number>(0);
  const gestureHistory = useRef<{name: string, score: number}[]>([]);

  useEffect(() => {
    let active = true;

    const initializeAi = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );

        if (!active) return;

        gestureRecognizer.current = await GestureRecognizer.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 4
        });

        if (active) {
          setIsAiLoading(false);
        }
      } catch (err) {
        console.error("Failed to initialize AI:", err);
      }
    };

    initializeAi();

    return () => {
      active = false;
      if (gestureRecognizer.current) {
        gestureRecognizer.current.close();
      }
    };
  }, []);

  useEffect(() => {
    const detectFrame = () => {
      if (!videoRef.current || videoRef.current.videoWidth === 0 || isAiLoading) return;
      
      const now = performance.now();
      if (now - lastDetectionTime.current < 33) {
        // Limit AI detection to ~30 FPS to reduce main thread blocking and drop frames
        detectRef.current = requestAnimationFrame(detectFrame);
        return;
      }
      lastDetectionTime.current = now;

      const video = videoRef.current;
      const startTimeMs = now;

      if (lastVideoTime.current !== video.currentTime) {
        lastVideoTime.current = video.currentTime;
        setIsDetecting(true);

        try {
          let bestGestureName = 'NONE';
          let bestGestureScore = 0;

          const dist = (p1: any, p2: any) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
          const checkCustomShapes = (landmarksArray: any[]) => {
            if (landmarksArray.length >= 2) {
              const h1 = landmarksArray[0];
              const h2 = landmarksArray[1];
              const h1t = h1[4], h1i = h1[8], h2t = h2[4], h2i = h2[8];
              
              const touchThresh = 0.08;
              const dTt = dist(h1t, h2t);
              const dIi = dist(h1i, h2i);
              const dt1i2 = dist(h1t, h2i);
              const di1t2 = dist(h1i, h2t);

              if (dTt < touchThresh && dIi < touchThresh) {
                if (dist(h1t, h1i) > 0.1 && dist(h2t, h2i) > 0.1) {
                  return { shape: "TRIANGLE_SHAPE", score: Math.max(0.6, 1 - (dTt + dIi) * 4) };
                }
              }
              if (dt1i2 < touchThresh && di1t2 < touchThresh) {
                if (dist(h1t, h1i) > 0.1 && dist(h2t, h2i) > 0.1) {
                  return { shape: "SQUARE_SHAPE", score: Math.max(0.6, 1 - (dt1i2 + di1t2) * 4) };
                }
              }
            }
            if (landmarksArray.length >= 1) {
              for (const h of landmarksArray) {
                const t = h[4], idx = h[8], m = h[12];
                const d = dist(t, idx);
                if (d < 0.05 && dist(idx, m) > 0.08) {
                    return { shape: "CIRCLE_SHAPE", score: Math.max(0.6, 1 - d * 10) };
                }
              }
            }
            return null;
          };

          if (gestureRecognizer.current) {
             const gestureResults = gestureRecognizer.current.recognizeForVideo(video, startTimeMs);
             if (gestureResults.landmarks) {
               handLandmarksRef.current = gestureResults.landmarks;
               const customShape = checkCustomShapes(gestureResults.landmarks);
               if (customShape && customShape.score >= sensitivity) {
                 bestGestureName = customShape.shape;
                 bestGestureScore = customShape.score;
               } else if (gestureResults.gestures && gestureResults.gestures.length > 0) {
                 const bestGesture = gestureResults.gestures[0][0];
                 if (bestGesture.categoryName !== 'None' && bestGesture.score >= sensitivity) {
                   bestGestureName = bestGesture.categoryName.toUpperCase();
                   bestGestureScore = bestGesture.score;
                 }
               }
             } else {
               handLandmarksRef.current = [];
             }
          }

          // Multi-frame verification buffer
          gestureHistory.current.push({ name: bestGestureName, score: bestGestureScore });
          if (gestureHistory.current.length > 10) {
            gestureHistory.current.shift();
          }

          let verifiedGesture = 'NONE';
          let verifiedScore = 0;

          if (bestGestureName !== 'NONE') {
            const occurrences = gestureHistory.current.filter(g => g.name === bestGestureName);
            if (occurrences.length >= 4) { // Needs 4 out of last 10 frames (~60ms-120ms validity) to avoid false positives
              verifiedGesture = bestGestureName;
              verifiedScore = occurrences.reduce((a, b) => a + b.score, 0) / occurrences.length;
            }
          }

          // Only update state if gesture changed or score changed significantly (by 5%) to reduce re-renders
          setCurrentGesture(prev => {
            if (prev !== verifiedGesture) {
               setGestureConfidence(verifiedScore);
               return verifiedGesture;
            }
            setGestureConfidence(prevScore => {
              if (Math.abs(prevScore - verifiedScore) > 0.05) return verifiedScore;
              return prevScore;
            });
            return prev;
          });

        } catch (err) {
          console.error("Error during detection:", err);
        }
      }

      detectRef.current = requestAnimationFrame(detectFrame);
    };

    if (!isAiLoading) {
      detectRef.current = requestAnimationFrame(detectFrame);
    }
    
    return () => {
      if (detectRef.current) cancelAnimationFrame(detectRef.current);
    };
  }, [videoRef, isAiLoading, sensitivity]);

  return { currentGesture, gestureConfidence, isDetecting, isAiLoading, handLandmarksRef };
}

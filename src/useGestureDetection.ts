import React, { useEffect, useRef, useState } from 'react';
import { useAppContext } from './AppContext';
import { FilesetResolver, GestureRecognizer, FaceLandmarker } from '@mediapipe/tasks-vision';

export function useGestureDetection(videoRef: React.RefObject<HTMLVideoElement | null>, canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const { faceMode, sensitivity } = useAppContext();
  const [currentGesture, setCurrentGesture] = useState<string>('NONE');
  const [gestureConfidence, setGestureConfidence] = useState<number>(0);
  const [isDetecting, setIsDetecting] = useState(false);
  const [faceLandmarks, setFaceLandmarks] = useState<any[]>([]);
  const [handLandmarks, setHandLandmarks] = useState<any[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(true);
  
  const detectRef = useRef<number | null>(null);
  const gestureRecognizer = useRef<GestureRecognizer | null>(null);
  const faceLandmarker = useRef<FaceLandmarker | null>(null);
  const lastVideoTime = useRef<number>(-1);
  const lastDetectionTime = useRef<number>(0);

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

        faceLandmarker.current = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numFaces: 4,
          outputFaceBlendshapes: true
        });

        if (active) {
          setIsAiLoading(false);
        }
      } catch (err) {
        console.error("Failed to load AI models", err);
      }
    };

    initializeAi();

    return () => {
      active = false;
      if (gestureRecognizer.current) {
        gestureRecognizer.current.close();
      }
      if (faceLandmarker.current) {
        faceLandmarker.current.close();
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
              if (dist(h1t, h2t) < touchThresh && dist(h1i, h2i) < touchThresh) {
                if (dist(h1t, h1i) > 0.1 && dist(h2t, h2i) > 0.1) return "TRIANGLE_SHAPE";
              }
              if (dist(h1t, h2i) < touchThresh && dist(h1i, h2t) < touchThresh) {
                if (dist(h1t, h1i) > 0.1 && dist(h2t, h2i) > 0.1) return "SQUARE_SHAPE";
              }
            }
            if (landmarksArray.length >= 1) {
              for (const h of landmarksArray) {
                const t = h[4], idx = h[8], m = h[12];
                if (dist(t, idx) < 0.05 && dist(idx, m) > 0.08) return "CIRCLE_SHAPE";
              }
            }
            return null;
          };

          if (gestureRecognizer.current) {
            const gestureResults = gestureRecognizer.current.recognizeForVideo(video, startTimeMs);
            if (gestureResults.landmarks) {
              setHandLandmarks(gestureResults.landmarks);
              const customShape = checkCustomShapes(gestureResults.landmarks);
              if (customShape) {
                bestGestureName = customShape;
                bestGestureScore = 0.99;
              } else if (gestureResults.gestures && gestureResults.gestures.length > 0) {
                const bestGesture = gestureResults.gestures[0][0];
                if (bestGesture.categoryName !== 'None' && bestGesture.score >= sensitivity) {
                  bestGestureName = bestGesture.categoryName.toUpperCase();
                  bestGestureScore = bestGesture.score;
                }
              }
            }
          }

          if (faceLandmarker.current && faceMode) {
            const faceResults = faceLandmarker.current.detectForVideo(video, startTimeMs);
            if (faceResults.faceLandmarks) {
              setFaceLandmarks(faceResults.faceLandmarks);
              
              // Parse face gestures using blendshapes if no strong hand gesture is detected
              if (bestGestureScore < sensitivity && faceResults.faceBlendshapes && faceResults.faceBlendshapes.length > 0) {
                const shapes = faceResults.faceBlendshapes[0].categories;
                const jawOpen = shapes.find(c => c.categoryName === 'jawOpen')?.score || 0;
                const blinkLeft = shapes.find(c => c.categoryName === 'eyeBlinkLeft')?.score || 0;
                const blinkRight = shapes.find(c => c.categoryName === 'eyeBlinkRight')?.score || 0;
                
                if (jawOpen > 0.6) {
                  bestGestureName = 'MOUTH_OPEN';
                  bestGestureScore = jawOpen;
                } else if (blinkLeft > 0.6 && blinkRight < 0.2) {
                  bestGestureName = 'BLINK';
                  bestGestureScore = blinkLeft;
                } else if (blinkRight > 0.6 && blinkLeft < 0.2) {
                  bestGestureName = 'BLINK';
                  bestGestureScore = blinkRight;
                }
              }
              
            } else {
              setFaceLandmarks([]);
            }
          } else {
            setFaceLandmarks([]);
          }

          setCurrentGesture(bestGestureName);
          setGestureConfidence(bestGestureScore);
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
  }, [videoRef, isAiLoading, faceMode, sensitivity]);

  return { currentGesture, gestureConfidence, isDetecting, isAiLoading, handLandmarks, faceLandmarks };
}

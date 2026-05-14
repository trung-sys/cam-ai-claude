import React, { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../AppContext';
import { useGestureDetection } from '../useGestureDetection';
import { Camera, RefreshCcw, Image as ImageIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { FilterStrip } from './FilterStrip';

export const CameraView: React.FC = () => {
  const { 
    activeFilter, 
    faceMode, 
    sensitivity, 
    captureDelay, 
    cameraDeviceId, 
    addPhoto, 
    updateState, 
    photos 
  } = useAppContext();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [captureAnim, setCaptureAnim] = useState<{ src: string, id: number } | null>(null);

  const { currentGesture, gestureConfidence, handLandmarks, faceLandmarks, isDetecting, isAiLoading } = useGestureDetection(videoRef, canvasRef);
  const trackingCanvasRef = useRef<HTMLCanvasElement>(null);
  
  // Render AI Tracking overlay
  useEffect(() => {
    const canvas = trackingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let scanOffset = 0;

    const renderTracking = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isDetecting) {
        // AI Scan effect (scanning line)
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, scanOffset);
        ctx.lineTo(canvas.width, scanOffset);
        ctx.stroke();

        ctx.fillStyle = 'rgba(0, 255, 255, 0.1)';
        ctx.fillRect(0, scanOffset - 20, canvas.width, 20);

        scanOffset += 4;
        if (scanOffset > canvas.height) scanOffset = 0;
      }

      if (handLandmarks && handLandmarks.length > 0) {
        const HAND_LINES = [
          0,1, 1,2, 2,3, 3,4,
          0,5, 5,6, 6,7, 7,8,
          5,9, 9,10, 10,11, 11,12,
          9,13, 13,14, 14,15, 15,16,
          13,17, 17,18, 18,19, 19,20,
          0,17
        ];
        const MAJOR_JOINTS = [0, 4, 8, 12, 16, 20];

        handLandmarks.forEach((landmarks: any[]) => {
          let minX = 1, minY = 1, maxX = 0, maxY = 0;
          
          landmarks.forEach(lm => {
            minX = Math.min(minX, lm.x);
            minY = Math.min(minY, lm.y);
            maxX = Math.max(maxX, lm.x);
            maxY = Math.max(maxY, lm.y);
          });

          // Draw skeleton lines
          ctx.beginPath();
          for (let i = 0; i < HAND_LINES.length; i += 2) {
            const p1 = landmarks[HAND_LINES[i]];
            const p2 = landmarks[HAND_LINES[i+1]];
            ctx.moveTo((1 - p1.x) * canvas.width, p1.y * canvas.height);
            ctx.lineTo((1 - p2.x) * canvas.width, p2.y * canvas.height);
          }
          ctx.strokeStyle = 'rgba(0, 255, 221, 0.7)';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Draw joints
          ctx.beginPath();
          MAJOR_JOINTS.forEach(j => {
            const lm = landmarks[j];
            ctx.rect((1 - lm.x) * canvas.width - 2.5, lm.y * canvas.height - 2.5, 5, 5);
          });
          ctx.fillStyle = '#00FFDD';
          ctx.fill();

          // Draw Bounding Box (AI tracking frame)
          const bx = (1 - maxX) * canvas.width;
          const by = minY * canvas.height;
          const bw = (maxX - minX) * canvas.width;
          const bh = (maxY - minY) * canvas.height;
          
          ctx.strokeStyle = 'rgba(138, 43, 226, 0.5)';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx - 5, by - 5, bw + 10, bh + 10);
        });
      }

      // Draw Face Landmarks (eyes, nose, mouth)
      if (faceMode && faceLandmarks && faceLandmarks.length > 0) {
        const FACE_KEYPOINTS = [
          33, 133, 362, 263, // Outer/Inner eye corners
          1, 4, 195, // Nose line
          61, 291, 0, 17, // Mouth corners and center
          10, 152, 234, 454 // Top, bottom, sides of face
        ];

        faceLandmarks.forEach((landmarks: any[]) => {
          let minX = 1, minY = 1, maxX = 0, maxY = 0;

          // Pure math for bounding box
          landmarks.forEach(lm => {
            minX = Math.min(minX, lm.x);
            minY = Math.min(minY, lm.y);
            maxX = Math.max(maxX, lm.x);
            maxY = Math.max(maxY, lm.y);
          });

          // Draw points
          ctx.beginPath();
          FACE_KEYPOINTS.forEach(idx => {
            if (landmarks[idx]) {
              const lm = landmarks[idx];
              ctx.rect((1 - lm.x) * canvas.width - 1.5, lm.y * canvas.height - 1.5, 3, 3);
            }
          });
          ctx.fillStyle = 'rgba(255, 0, 255, 0.9)';
          ctx.fill();

          // Draw Face Bounding Box
          const bx = (1 - maxX) * canvas.width;
          const by = minY * canvas.height;
          const bw = (maxX - minX) * canvas.width;
          const bh = (maxY - minY) * canvas.height;
          
          ctx.strokeStyle = 'rgba(255, 0, 255, 0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.rect(bx - 10, by - 10, bw + 20, bh + 20);
          ctx.stroke();
          
          // Corners of scanning frame
          const length = 15;
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          // Top Left
          ctx.moveTo(bx - 10, by - 10 + length); ctx.lineTo(bx - 10, by - 10); ctx.lineTo(bx - 10 + length, by - 10);
          // Top Right
          ctx.moveTo(bx + bw + 10 - length, by - 10); ctx.lineTo(bx + bw + 10, by - 10); ctx.lineTo(bx + bw + 10, by - 10 + length);
          // Bottom Left
          ctx.moveTo(bx - 10, by + bh + 10 - length); ctx.lineTo(bx - 10, by + bh + 10); ctx.lineTo(bx - 10 + length, by + bh + 10);
          // Bottom Right
          ctx.moveTo(bx + bw + 10 - length, by + bh + 10); ctx.lineTo(bx + bw + 10, by + bh + 10); ctx.lineTo(bx + bw + 10, by + bh + 10 - length);
          ctx.stroke();
        });
      }

      animId = requestAnimationFrame(renderTracking);
    };

    animId = requestAnimationFrame(renderTracking);
    return () => cancelAnimationFrame(animId);
  }, [handLandmarks, faceLandmarks, isDetecting, faceMode]);

  // Handle start video
  useEffect(() => {
    async function startCamera() {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
      try {
        const constraints = {
          video: cameraDeviceId ? { deviceId: { exact: cameraDeviceId } } : { facingMode: 'user' }
        };
        const s = await navigator.mediaDevices.getUserMedia(constraints);
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      } catch (err) {
        console.error("Camera access denied or error:", err);
      }
    }
    startCamera();
    return () => {
      stream?.getTracks().forEach(t => t.stop());
    };
  }, [cameraDeviceId]);

  // Render video to canvas continuously
  useEffect(() => {
    let animId: number;
    const render = () => {
      if (videoRef.current && canvasRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          // Keep canvas dimensions matching video
          if (canvasRef.current.width !== videoRef.current.videoWidth) {
             canvasRef.current.width = videoRef.current.videoWidth;
             canvasRef.current.height = videoRef.current.videoHeight;
          }
          
          ctx.filter = activeFilter.css;
          ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
          
          // Noise overlay for film grain
          if (activeFilter.hasNoise) {
             const imgData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
             const data = imgData.data;
             for (let i = 0; i < data.length; i += 4) {
               const noise = (Math.random() - 0.5) * 50;
               data[i] += noise;
               data[i+1] += noise;
               data[i+2] += noise;
             }
             ctx.putImageData(imgData, 0, 0);
          }
        }
      }
      animId = requestAnimationFrame(render);
    };
    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [activeFilter]);

  // Handle Gesture Triggers
  const inCooldown = useRef(false);
  useEffect(() => {
    if (inCooldown.current || countdown !== null) return;
    
    let isTrigger = false;
    // We only trigger automatically when the recognized shapes are formed
    const isHandShape = ['SQUARE_SHAPE', 'TRIANGLE_SHAPE', 'CIRCLE_SHAPE'].includes(currentGesture);
    const isFaceGesture = faceMode && ['BLINK', 'MOUTH_OPEN'].includes(currentGesture);

    if (isHandShape) {
      isTrigger = true;
    } else if (isFaceGesture && gestureConfidence >= Math.max(0.6, sensitivity)) {
      isTrigger = true;
    }

    if (isTrigger) {
      takePhotoSequence();
    }
  }, [currentGesture, gestureConfidence, sensitivity, faceMode, countdown]);

  const playShutterSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(800, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.1);
    } catch(e) {}
  };

  const captureFrame = () => {
    if (!canvasRef.current) return;
    let dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.85);
    
    // Play shutter sound & flash
    playShutterSound();
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 300);

    const id = Date.now().toString();
    addPhoto({
      id,
      timestamp: Date.now(),
      filterName: activeFilter.name,
      dataUrl
    });

    setCaptureAnim({ src: dataUrl, id: Date.now() });
    setTimeout(() => setCaptureAnim(null), 600); // clear animation
  };

  const takePhotoSequence = () => {
    inCooldown.current = true;
    if (captureDelay > 0) {
      let current = captureDelay;
      setCountdown(current);
      const timer = setInterval(() => {
        current -= 1;
        if (current > 0) {
          setCountdown(current);
        } else {
          clearInterval(timer);
          setCountdown(null);
          captureFrame();
          setTimeout(() => { inCooldown.current = false; }, 3000);
        }
      }, 1000);
    } else {
      captureFrame();
      setTimeout(() => { inCooldown.current = false; }, 3000);
    }
  };

  return (
    <>
      <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10 hidden-scrollbar">
        {/* Hidden original video feed */}
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="hidden" 
        />

        {/* Detection Pill & Real-time Info */}
        <AnimatePresence>
          {isAiLoading ? (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute top-10 flex items-center gap-3 px-6 py-2.5 bg-black/50 border border-white/20 rounded-full backdrop-blur-xl z-30"
            >
              <div className="w-4 h-4 border-2 border-white/20 border-t-emerald-400 rounded-full animate-spin" />
              <span className="text-sm font-semibold text-white uppercase tracking-widest">LOADING AI MODELS...</span>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute top-10 flex flex-col gap-2 pointer-events-none z-30 items-center"
            >
              <div className="flex items-center gap-3 px-6 py-2.5 bg-violet-500/20 border border-violet-500/40 rounded-full backdrop-blur-xl">
                <div className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                <span className="text-sm font-semibold text-violet-100 uppercase tracking-widest">AI ACTIVE</span>
                <span className="text-xs text-violet-400 border-l border-violet-500/50 pl-3">
                  {handLandmarks.length} HANDS • {faceLandmarks.length} FACES
                </span>
              </div>
              
              {currentGesture !== 'NONE' && (
                <div className={`flex items-center gap-2 px-4 py-1.5 border rounded-full backdrop-blur-xl transition-colors ${
                  ['SQUARE_SHAPE', 'TRIANGLE_SHAPE', 'CIRCLE_SHAPE'].includes(currentGesture) 
                    ? 'bg-emerald-500/20 border-emerald-500/40' 
                    : 'bg-white/10 border-white/20'
                }`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${
                    ['SQUARE_SHAPE', 'TRIANGLE_SHAPE', 'CIRCLE_SHAPE'].includes(currentGesture) 
                      ? 'text-emerald-100'
                      : 'text-white/80'
                  }`}>
                    {['SQUARE_SHAPE', 'TRIANGLE_SHAPE', 'CIRCLE_SHAPE'].includes(currentGesture) 
                      ? currentGesture.replace(/_/g, ' ') 
                      : 'TRACKING...'}
                  </span>
                  {['SQUARE_SHAPE', 'TRIANGLE_SHAPE', 'CIRCLE_SHAPE'].includes(currentGesture) && (
                    <span className="text-[10px] text-emerald-400 animate-pulse">DETECTED</span>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative w-full h-full max-w-[800px] max-h-[450px] bg-[#151515] rounded-[32px] overflow-hidden border border-white/10 shadow-[0_0_100px_rgba(0,0,0,0.5)]">
          <canvas 
            ref={canvasRef} 
            className="w-full h-full object-cover transform scale-x-[-1] absolute inset-0 z-0" 
          />
          <canvas 
            ref={trackingCanvasRef}
            className="w-full h-full object-cover absolute inset-0 z-10 pointer-events-none"
            width={800}
            height={450}
          />
          
          <div className="absolute inset-0 bg-gradient-to-tr from-[#1a1a2a]/30 to-[#252535]/30 pointer-events-none z-10" />

          {/* Frame Guides */}
          <div className="absolute top-8 left-8 w-12 h-12 border-t-2 border-l-2 border-white/60 z-20 pointer-events-none" />
          <div className="absolute top-8 right-8 w-12 h-12 border-t-2 border-r-2 border-white/60 z-20 pointer-events-none" />
          <div className="absolute bottom-8 left-8 w-12 h-12 border-b-2 border-l-2 border-white/60 z-20 pointer-events-none" />
          <div className="absolute bottom-8 right-8 w-12 h-12 border-b-2 border-r-2 border-white/60 z-20 pointer-events-none" />

          {/* Face Landmarks Decoration */}
          <AnimatePresence>
            {faceMode && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
              >
                 <div className="relative w-48 h-64 border-2 border-violet-500/30 rounded-full flex flex-col items-center pt-16">
                    <div className="flex gap-12 animate-pulse">
                      <div className="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                      <div className="w-2 h-2 bg-emerald-400 rounded-full shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                    </div>
                    <div className="mt-8 w-1 h-1 bg-emerald-400 rounded-full animate-pulse delay-75" />
                    <div className="mt-10 w-8 h-4 border-b-2 border-emerald-400/50 rounded-full animate-pulse delay-150" />
                 </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Countdown Overlay */}
          <AnimatePresence>
            {countdown !== null && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.5 }}
                className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none"
              >
                <div className="text-9xl font-bold tracking-tighter text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
                  {countdown}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pulse Ring (Detected state) */}
          <AnimatePresence>
            {currentGesture !== 'NONE' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 border-4 border-emerald-500/20 rounded-[32px] animate-pulse z-40 pointer-events-none" 
              />
            )}
          </AnimatePresence>

          {/* Flash Overlay */}
          <div className={`absolute inset-0 bg-white pointer-events-none z-50 transition-opacity duration-300 ${isFlashing ? 'opacity-100' : 'opacity-0'}`} />
        </div>

        {/* Capture Animation Widget */}
        <AnimatePresence>
          {captureAnim && (
            <>
              <motion.img 
                key={captureAnim.id}
                src={captureAnim.src}
                initial={{ scale: 1, opacity: 1, x: '-50%', y: '-50%', top: '50%', left: '50%' }}
                animate={{ scale: 0, opacity: 0, top: '90%', left: '10%' }}
                transition={{ duration: 0.6, ease: "easeIn" }}
                className="absolute rounded-2xl shadow-2xl z-50 pointer-events-none object-cover aspect-video w-48 border border-white/20"
              />
              <motion.div 
                key={`toast-${captureAnim.id}`}
                initial={{ opacity: 0, y: 20, x: '-50%' }}
                animate={{ opacity: 1, y: 0, x: '-50%' }}
                exit={{ opacity: 0, y: 10, x: '-50%' }}
                className="absolute bottom-10 left-1/2 bg-white text-black px-6 py-2 rounded-full font-bold text-sm shadow-2xl flex items-center gap-2 z-50 pointer-events-none"
              >
                <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"/></svg>
                PHOTO SAVED!
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Interface */}
      <footer className="bg-black/60 backdrop-blur-2xl border-t border-white/5 relative z-40 shrink-0">
        <FilterStrip />
        <div className="h-24 px-12 flex items-center justify-between">
          {/* Library */}
          <button 
            onClick={() => updateState({ showLibrary: true })}
            className="relative group flex flex-col items-center"
          >
            <div className="w-14 h-14 bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-xl">
              {photos.length > 0 ? (
                <img src={photos[0].dataUrl} className="w-full h-full object-cover" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/40 to-violet-500/40" />
              )}
            </div>
            {photos.length > 0 && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-violet-500 text-[10px] flex items-center justify-center rounded-full font-bold border-2 border-[#0A0A0A]">
                {photos.length}
              </div>
            )}
            <span className="text-[9px] uppercase tracking-tighter text-white/40 block mt-1 font-bold">Library</span>
          </button>

          {/* Shutter */}
          <button 
            onClick={() => takePhotoSequence()}
            className="relative flex flex-col items-center justify-center group"
          >
            <div className="w-20 h-20 rounded-full border-[3px] border-white p-1 hover:scale-95 transition-transform">
              <div className="w-full h-full bg-white rounded-full" />
            </div>
            <div className="absolute -bottom-6 text-[10px] font-bold text-white/60 tracking-widest uppercase opacity-0 group-hover:opacity-100 transition-opacity">Manual Trigger</div>
          </button>

          {/* Flip Camera */}
          <button 
            onClick={() => {}}
            className="flex flex-col items-center gap-1 group"
          >
            <div className="w-14 h-14 bg-white/5 border border-white/10 rounded-full flex items-center justify-center backdrop-blur-xl hover:bg-white/10 transition-colors">
              <RefreshCcw className="w-6 h-6 text-white" />
            </div>
            <span className="text-[9px] uppercase tracking-tighter text-white/40 font-bold">Flip Camera</span>
          </button>
        </div>
      </footer>
    </>
  );
};

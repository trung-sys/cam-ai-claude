# Gesture Detection AI Camera

A high-performance, real-time hand and face gesture detection camera web application designed with modern React architecture, MediaPipe AI, and production-ready deployments.

## Features
- **Real-Time AI Tracking:** Multi-threaded AI detection of hand landmarks and face blendshapes using `@mediapipe/tasks-vision`.
- **Target Tracking Formats**: Detects specific geometric formations like `SQUARE_SHAPE`, `TRIANGLE_SHAPE`, and `CIRCLE_SHAPE` dynamically based on bone structure distances to bypass MediaPipe's limitations and prevent false positive.
- **60fps Optimized:** Canvas drawing loop operates natively on `requestAnimationFrame`, separated from the AI evaluation loop (~30fps limit) to guarantee non-blocking, fluid UI.
- **Auto-Retry & Error Fallbacks:** Graceful camera degradation and AI model loading alerts.
- **Production Infrastructure:** Contains configuration files for Docker, PM2, and Nginx.

## Architecture & Code Structure

```text
/src
 ├── /components
 │    ├── CameraView.tsx     # Core UI and Canvas Renderer. Implements UI rendering loop separate from processing
 │    ├── TopBar.tsx         # User controls & Device configurations
 │    ├── Sidebar.tsx        # Filters & settings
 │    └── ...
 ├── AppContext.tsx          # Global logic state management
 ├── useGestureDetection.ts  # Complex AI processing hook. Calculates shapes and manages prediction history
 └── main.tsx                # Entrypoint
/Dockerfile                  # Multi-stage containerized build config
/docker-compose.yml          # Container orchestrator config
/deploy.sh                   # Deployment automation for Ubuntu VPS
/nginx.conf                  # Web-server Reverse Proxy configuration
/ecosystem.config.cjs        # PM2 Cluster mode optimizations
```

## Setup Instructions

### Local Development
1. **Requires Node.js 18+**.
2. Run `npm install` (or `npm ci` for determinism).
3. Open `.env.example` to review required config, no keys needed for AI models as they load directly from Google CDNs.
4. Run `npm run dev` to start Vite. Available locally on `http://localhost:3000`.

### Docker (Recommended)
You can directly run the containerized equivalent without installing local dependencies.
1. `docker-compose up -d --build`
2. App will be up at port `3000`. Stop with `docker-compose down`.

### VPS Production Deployment
A fully automated deployment script is available for Ubuntu nodes.
1. SSH into VPS.
2. Clone repository.
3. Run `chmod +x deploy.sh` and execute `./deploy.sh`.
4. Run `sudo certbot --nginx -d yourdomain.com` to provision free wildcard/SSL certs.

*The script manages PM2 daemonization, Nginx routing, firewall operations, and OS updates.*

## Optimization Checklists (Completed)
- [x] Memory Leaks: Evaluated `useRef` usages throughout `useGestureDetection` preventing re-allocations on frames.
- [x] Lazy Loading AI: Uses `.mjs` Wasm bundles dynamically queried.
- [x] Smooth FPS: Strict UI boundaries isolate React from high-frequency Canvas rendering context. AI `requestAnimationFrame` constrained under 33ms execution cap.
- [x] False Positives Fixes: Gesture verification now queues array stacks `[10 frames]`. Only triggers when 4+ matching classifications confirm within 150ms buffer window.

## License
MIT

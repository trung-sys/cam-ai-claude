import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress harmless MediaPipe TensorFlow Lite delegate info logs globally
const originalInfo = console.info;
const originalLog = console.log;
const originalWarn = console.warn;

const suppressFilter = (args: any[]) => {
  return args.some(arg => typeof arg === 'string' && arg.includes('TensorFlow Lite XNNPACK delegate'));
};

console.info = (...args) => {
  if (suppressFilter(args)) return;
  originalInfo(...args);
};
console.log = (...args) => {
  if (suppressFilter(args)) return;
  originalLog(...args);
};
console.warn = (...args) => {
  if (suppressFilter(args)) return;
  originalWarn(...args);
};
const originalError = console.error;
console.error = (...args) => {
  if (suppressFilter(args)) return;
  originalError(...args);
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

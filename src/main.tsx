import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Capture beforeinstallprompt early before React mounts
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__IEP_DEFERRED_INSTALL__ = e as Window['__IEP_DEFERRED_INSTALL__'];
});

// Register native PWA service worker only in production; in dev, clear any stale SW so edits load fresh
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    if (import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        // Ignore when service workers are unsupported in restricted environments
      });
    } else {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((reg) => reg.unregister().catch(() => {}));
      }).catch(() => {});
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);

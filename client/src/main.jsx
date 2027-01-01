import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import SitePopups from './components/SitePopups';
import './styles.css';
import './phone.css';

// Register PWA & Local Cache Service Worker with instant update activation on new deploys
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        reg.update().catch(() => {});
      })
      .catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <SitePopups />
  </React.StrictMode>
);

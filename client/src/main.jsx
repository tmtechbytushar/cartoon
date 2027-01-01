import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import SitePopups from './components/SitePopups';
import WindowsLogin, { windowsRequest } from './components/WindowsLogin';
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

const windowsLogin = windowsRequest();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {windowsLogin ? <WindowsLogin request={windowsLogin} /> : <><App /><SitePopups /></>}
  </React.StrictMode>
);

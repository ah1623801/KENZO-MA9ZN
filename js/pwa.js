/**
 * KENZO PWA & Service Worker Controller
 */

let deferredPrompt = null;

window.addEventListener('DOMContentLoaded', () => {
  // 1. Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then((reg) => {
        console.log('KENZO Service Worker registered successfully:', reg.scope);
      })
      .catch((err) => {
        console.warn('Service Worker registration failed:', err);
      });
  }

  // 2. Capture install prompt
  const installBtn = document.getElementById('btnInstallApp');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) {
      installBtn.style.display = 'inline-flex';
    }
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`User response to install prompt: ${outcome}`);
        deferredPrompt = null;
        installBtn.style.display = 'none';
      }
    });
  }

  window.addEventListener('appinstalled', () => {
    console.log('KENZO App installed on device');
    if (installBtn) installBtn.style.display = 'none';
    if (window.showToast) window.showToast('تم تثبيت تطبيق KENZO بنجاح على جهازك!', 'success');
  });

  // 3. Online / Offline status listener
  const updateOnlineStatus = () => {
    const isOnline = navigator.onLine;
    const badge = document.getElementById('networkStatusBadge');
    if (badge) {
      if (isOnline) {
        badge.innerHTML = '<span class="status-dot online"></span> متصل';
        badge.className = 'status-badge online';
      } else {
        badge.innerHTML = '<span class="status-dot offline"></span> غير متصل (أوفلاين)';
        badge.className = 'status-badge offline';
      }
    }
  };

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();
});

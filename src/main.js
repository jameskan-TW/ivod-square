import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import Alpine from 'alpinejs';
import './main.scss';

// Header：當前頁 tab 自動加 .active
document.addEventListener('DOMContentLoaded', () => {
  const path = location.pathname;
  const currentIsHome = path === '/' || path === '/index.html';
  document.querySelectorAll('.sq-tab').forEach((tab) => {
    const href = tab.getAttribute('href') || '';
    const tabPath = href.split('?')[0];
    const tabIsHome = tabPath === '/' || tabPath === '/index.html';
    if (tabIsHome && currentIsHome) tab.classList.add('active');
    else if (!tabIsHome && path === tabPath) tab.classList.add('active');
  });
});

window.Alpine = Alpine;
Alpine.start();

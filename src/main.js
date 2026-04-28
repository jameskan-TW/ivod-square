import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import Alpine from 'alpinejs';
import './main.scss';

// Header：當前頁 tab 自動加 .active
// pageGroup 把單數複數歸到同 group：/member.html ≈ /members.html 都算「member」section
function pageGroup(p) {
  if (p === '/' || p === '/index.html') return 'home';
  return (p || '').replace(/^\//, '').replace(/\.html$/, '').replace(/s$/, '');
}

document.addEventListener('DOMContentLoaded', () => {
  const currentGroup = pageGroup(location.pathname);
  document.querySelectorAll('.sq-tab').forEach((tab) => {
    if (tab.tagName !== 'A') return; // button.sq-tab（黨派 filter）不做 nav active
    const tabPath = (tab.getAttribute('href') || '').split('?')[0];
    if (pageGroup(tabPath) === currentGroup) tab.classList.add('active');
  });
});

window.Alpine = Alpine;
Alpine.start();

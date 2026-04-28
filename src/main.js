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
  // Active tab
  const currentGroup = pageGroup(location.pathname);
  document.querySelectorAll('.sq-tab').forEach((tab) => {
    if (tab.tagName !== 'A') return; // button.sq-tab（黨派 filter）不做 nav active
    const tabPath = (tab.getAttribute('href') || '').split('?')[0];
    if (pageGroup(tabPath) === currentGroup) tab.classList.add('active');
  });

  // 把 URL 的 ?q= 帶進所有搜尋 input（讓使用者看到當前查詢字）
  const q = new URLSearchParams(location.search).get('q');
  if (q) {
    document.querySelectorAll('input[type="search"][name="q"]').forEach((el) => {
      if (!el.value) el.value = q;
    });
  }
});

window.Alpine = Alpine;
Alpine.start();

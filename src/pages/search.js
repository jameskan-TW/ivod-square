// ============================================================================
// 搜尋頁 Alpine 元件
//
// URL: /search.html?q=<keyword>&page=<n>
// LYAPI `?q=` 全文搜尋，含 highlight 欄位（會議名稱:highlight、transcript.whisperx.text:highlight）
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

const PAGE_SIZE = 20;

document.addEventListener('alpine:init', () => {
  Alpine.data('searchPage', () => ({
    loading: false,
    error: null,
    query: '',
    ivods: [],
    total: 0,
    page: 1,
    totalPage: 0,

    async init() {
      const params = new URLSearchParams(location.search);
      const q = (params.get('q') || '').trim();
      const p = Math.max(1, Number(params.get('page')) || 1);
      this.query = q;
      this.page = p;
      if (q) await this.runSearch(q, p);
    },

    async runSearch(q, page = 1) {
      this.loading = true;
      this.error = null;
      try {
        const [legCache, result] = await Promise.all([
          ly.loadLegislatorsCache(),
          ly.search(q, page, PAGE_SIZE),
        ]);
        this.total = result.total;
        this.totalPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
        this.ivods = result.ivods.map((iv) => ({
          ...iv,
          黨籍: legCache.get(iv['委員名稱'])?.['黨籍'] || null,
        }));
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },

    /** 換頁：直接 redirect 帶 ?q&page，URL 可分享 */
    goPage(p) {
      const target = Math.min(this.totalPage, Math.max(1, p));
      if (target === this.page) return;
      const url = new URL('/search.html', location.origin);
      url.searchParams.set('q', this.query);
      url.searchParams.set('page', String(target));
      location.href = url.toString();
    },

    formatDuration(s) {
      if (s == null || s === '') return '—';
      if (typeof s === 'string' && s.includes(':')) return s;
      const n = Number(s);
      if (Number.isNaN(n)) return String(s);
      const m = Math.floor(n / 60);
      const sec = Math.floor(n % 60);
      return `${m}:${String(sec).padStart(2, '0')}`;
    },

    partyClass(party) {
      if (!party) return 'party-ind';
      if (party.includes('民主進步黨') || party.includes('民進黨')) return 'party-dpp';
      if (party.includes('中國國民黨') || party.includes('國民黨')) return 'party-kmt';
      if (party.includes('台灣民眾黨') || party.includes('民眾黨')) return 'party-tpp';
      return 'party-ind';
    },

    avatarPartyDotClass(party) {
      return this.partyClass(party) + '-dot';
    },
  }));
});

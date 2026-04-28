// ============================================================================
// 搜尋頁 Alpine 元件
//
// URL: /search.html?q=<keyword>
// LYAPI `?q=` 支援全文搜尋（遍及多欄位含 transcript.whisperx.text）
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('searchPage', () => ({
    loading: false,
    error: null,
    query: '',
    ivods: [],
    total: 0,

    async init() {
      const params = new URLSearchParams(location.search);
      const q = (params.get('q') || '').trim();
      this.query = q;
      if (q) await this.runSearch(q);
    },

    async runSearch(q) {
      this.loading = true;
      this.error = null;
      try {
        const [legCache, result] = await Promise.all([
          ly.loadLegislatorsCache(),
          ly.search(q, 1, 20),
        ]);
        this.total = result.total;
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

// ============================================================================
// 首頁 Alpine 元件
//
// 兩欄 dashboard：最新議程 + 最新發言（IVOD）
// 兩個區塊獨立抓資料、獨立 loading / error（一邊壞不要影響另一邊）
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('homePage', () => ({
    loadingMeets: true,
    loadingIvods: true,
    errorMeets: null,
    errorIvods: null,
    meets: [],
    ivods: [],

    async init() {
      ly.latestMeets(5)
        .then((m) => { this.meets = m; })
        .catch((e) => { this.errorMeets = e.message; })
        .finally(() => { this.loadingMeets = false; });

      // ivods 並行載 cache + ivods，再 join 補上「黨籍」（IVOD 列表沒帶）
      Promise.all([ly.loadLegislatorsCache(), ly.latestIvods(5)])
        .then(([cache, ivods]) => {
          this.ivods = ivods.map((iv) => ({
            ...iv,
            黨籍: cache.get(iv['委員名稱'])?.['黨籍'] || null,
          }));
        })
        .catch((e) => { this.errorIvods = e.message; })
        .finally(() => { this.loadingIvods = false; });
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

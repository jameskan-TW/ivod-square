// ============================================================================
// 議程頁 Alpine 元件
//
// URL: /schedule.html
// 顯示最新 20 場會議（API 預設升序，我們拿最後一頁 + reverse）
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('schedulePage', () => ({
    loading: true,
    error: null,
    meets: [],

    async init() {
      try {
        this.meets = await ly.latestMeets(20);
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },

    /** 依日期分組（方便 UI 呈現「同一天的會議放一起」） */
    get meetsByDate() {
      const groups = {};
      for (const m of this.meets) {
        const d = m['日期'] || '—';
        if (!groups[d]) groups[d] = [];
        groups[d].push(m);
      }
      return Object.entries(groups).map(([date, items]) => ({ date, items }));
    },
  }));
});

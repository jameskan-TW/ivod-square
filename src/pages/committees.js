// ============================================================================
// 委員會列表頁 Alpine 元件
//
// URL: /committees.html
// 列出 18 個委員會，按類別分組（常設 / 特種 / 舊）
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('committeesPage', () => ({
    loading: true,
    error: null,
    committees: [],

    async init() {
      try {
        this.committees = await ly.committees();
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },

    /** 按類別分組（常設=1、特種=2、舊=3） */
    get committeesByCategory() {
      const groups = { '1': [], '2': [], '3': [] };
      for (const c of this.committees) {
        const cat = String(c['委員會類別'] || '');
        if (groups[cat]) groups[cat].push(c);
      }
      return [
        { label: '常設委員會', cat: '1', items: groups['1'] },
        { label: '特種委員會', cat: '2', items: groups['2'] },
        { label: '舊委員會（國會改革前）', cat: '3', items: groups['3'] },
      ].filter((g) => g.items.length > 0);
    },
  }));
});

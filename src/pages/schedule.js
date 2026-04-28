// ============================================================================
// 議程頁 Alpine 元件
//
// URL: /schedule.html?committee=<代號>&session=<N>
// 進階 filter：委員會 + 會期，change 即送出 reload URL（可分享）
// ============================================================================

import Alpine from 'alpinejs';
import { ly, CURRENT_TERM } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('schedulePage', () => ({
    loading: true,
    error: null,
    meets: [],
    total: 0,
    committees: [],
    filter: {
      committeeId: '',
      session: '',
    },

    async init() {
      const params = new URLSearchParams(location.search);
      this.filter.committeeId = params.get('committee') || '';
      this.filter.session = params.get('session') || '';

      try {
        const [comms, result] = await Promise.all([
          ly.committees(),
          ly.filterMeets({
            term: CURRENT_TERM,
            session: this.filter.session || undefined,
            committeeId: this.filter.committeeId || undefined,
            limit: 50,
          }),
        ]);
        // dropdown 只列常設委員會（排除舊 / 特種，避免雜亂）
        this.committees = comms.filter((c) => String(c['委員會類別']) === '1');
        this.meets = result.meets;
        this.total = result.total;
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },

    apply() {
      const url = new URL('/schedule.html', location.origin);
      if (this.filter.committeeId) url.searchParams.set('committee', this.filter.committeeId);
      if (this.filter.session) url.searchParams.set('session', this.filter.session);
      location.href = url.toString();
    },

    clearFilter() {
      this.filter = { committeeId: '', session: '' };
      this.apply();
    },

    get hasFilter() {
      return Boolean(this.filter.committeeId || this.filter.session);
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

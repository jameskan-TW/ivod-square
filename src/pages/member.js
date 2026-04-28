// ============================================================================
// 委員頁 Alpine 元件
//
// URL: /member.html?name=<委員姓名>&session=<N>
// 預設 fallback：陳昭姿、所有會期
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('memberPage', () => ({
    loading: true,
    error: null,
    member: null,
    ivods: [],
    totalIvods: 0,
    name: '',
    selectedSession: '',

    async init() {
      const params = new URLSearchParams(location.search);
      const raw = params.get('name') || '陳昭姿';
      // 去掉 URL 尾端常見標點（中文輸入法常自動加句號）
      this.name = raw.replace(/[。．.,，、;;:：!！?？\s]+$/u, '');
      this.selectedSession = params.get('session') || '';

      try {
        const [member, result] = await Promise.all([
          ly.legislator(this.name),
          ly.legislatorIvods(this.name, 1, 20, {
            session: this.selectedSession || undefined,
          }),
        ]);
        this.member = member;
        this.ivods = result.ivods;
        this.totalIvods = result.total;
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },

    /** 切換會期：reload URL（可分享） */
    changeSession(s) {
      const url = new URL('/member.html', location.origin);
      url.searchParams.set('name', this.name);
      if (s) url.searchParams.set('session', s);
      location.href = url.toString();
    },

    /** 統計條帶資料（client-side 算）*/
    get stats() {
      const totalDuration = this.ivods.reduce((sum, iv) => {
        const len = iv['影片長度'];
        if (typeof len === 'string' && len.includes(':')) {
          const parts = len.split(':').reverse();
          return sum + parts.reduce((s, p, i) => s + Number(p) * Math.pow(60, i), 0);
        }
        return sum + (Number(len) || 0);
      }, 0);
      return {
        total: this.totalIvods,
        recentDuration: totalDuration,
        latest: this.ivods[0]?.['日期'] || '—',
        committees: (this.member?.['委員會'] || []).length,
      };
    },

    formatTotalDuration(s) {
      if (!s) return '—';
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      if (h > 0) return `${h}h ${m}m`;
      return `${m}m`;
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

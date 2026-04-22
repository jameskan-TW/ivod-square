// ============================================================================
// 委員頁 Alpine 元件
//
// URL: /member.html?name=<委員姓名>
// 預設 fallback：陳昭姿
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('memberPage', () => ({
    loading: true,
    error: null,
    member: null,
    ivods: [],

    async init() {
      const params = new URLSearchParams(location.search);
      const raw = params.get('name') || '陳昭姿';
      // 去掉 URL 尾端常見標點（中文輸入法常自動加句號）
      const name = raw.replace(/[。．.,，、;；:：!！?？\s]+$/u, '');

      try {
        const [member, ivods] = await Promise.all([
          ly.legislator(name),
          ly.legislatorIvods(name, 1, 20),
        ]);
        this.member = member;
        this.ivods = ivods || [];
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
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

    formatDuration(s) {
      if (s == null || s === '') return '—';
      if (typeof s === 'string' && s.includes(':')) return s; // 已是 "0:06:54" 格式
      const n = Number(s);
      if (Number.isNaN(n)) return String(s);
      const m = Math.floor(n / 60);
      const sec = Math.floor(n % 60);
      return `${m}:${String(sec).padStart(2, '0')}`;
    },
  }));
});

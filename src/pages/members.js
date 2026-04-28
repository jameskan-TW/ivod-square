// ============================================================================
// 立委列表頁 Alpine 元件
//
// URL: /members.html
// 列出當屆所有立委，可按黨派 filter
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('membersPage', () => ({
    loading: true,
    error: null,
    allMembers: [],
    filter: 'all', // all / dpp / kmt / tpp / ind

    async init() {
      try {
        const cache = await ly.loadLegislatorsCache();
        this.allMembers = Array.from(cache.values());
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

    get filteredMembers() {
      if (this.filter === 'all') return this.allMembers;
      const target = 'party-' + this.filter;
      return this.allMembers.filter((m) => this.partyClass(m['黨籍']) === target);
    },

    get counts() {
      const c = { all: 0, dpp: 0, kmt: 0, tpp: 0, ind: 0 };
      for (const m of this.allMembers) {
        c.all++;
        const key = this.partyClass(m['黨籍']).replace('party-', '');
        if (key in c) c[key]++;
      }
      return c;
    },
  }));
});

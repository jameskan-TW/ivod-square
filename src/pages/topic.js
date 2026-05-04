// ============================================================================
// 單議題頁 Alpine 元件
//
// URL: /topic.html?id=<topic_id>&page=<n>
// - 讀 /topics.json 找 topic 設定（primary_query / aliases / category）
// - 用 ly.search(primary_query) 撈 IVOD（同 search 頁的 highlight）
// - 額外撈一次 100 筆當統計樣本，算 Top 5 發言委員 + 30 天提及次數
// ============================================================================

import Alpine from 'alpinejs';
import { ly } from '../lib/api.js';

const PAGE_SIZE = 20;
const STATS_SAMPLE = 100;

document.addEventListener('alpine:init', () => {
  Alpine.data('topicPage', () => ({
    loading: true,
    error: null,
    topic: null,
    category: null,
    page: 1,
    total: 0,
    totalPage: 0,
    ivods: [],
    topMembers: [],   // [{ name, count, party }]
    recentCount: 0,   // 30 天內提及次數（樣本內）
    sampleSize: 0,    // 統計樣本實際筆數

    async init() {
      const params = new URLSearchParams(location.search);
      const id = (params.get('id') || '').trim();
      const p = Math.max(1, Number(params.get('page')) || 1);
      this.page = p;

      try {
        const topicsRes = await fetch('/topics.json');
        if (!topicsRes.ok) throw new Error(`topics.json HTTP ${topicsRes.status}`);
        const data = await topicsRes.json();

        const topic = (data.topics || []).find((t) => t.id === id);
        if (!topic) throw new Error(`找不到議題：${id}`);
        this.topic = topic;
        this.category =
          (data.categories || []).find((c) => c.id === topic.category) || null;
        document.title = `${topic.name} · 立院廣場`;

        await Promise.all([
          this.loadPage(p),
          p === 1 ? this.loadStats() : Promise.resolve(),
        ]);
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },

    async loadPage(page) {
      const [legCache, result] = await Promise.all([
        ly.loadLegislatorsCache(),
        ly.search(this.topic.primary_query, page, PAGE_SIZE),
      ]);
      this.total = result.total;
      this.totalPage = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
      this.ivods = result.ivods.map((iv) => ({
        ...iv,
        黨籍: legCache.get(iv['委員名稱'])?.['黨籍'] || null,
      }));
    },

    async loadStats() {
      try {
        const [legCache, result] = await Promise.all([
          ly.loadLegislatorsCache(),
          ly.search(this.topic.primary_query, 1, STATS_SAMPLE),
        ]);
        const sample = result.ivods || [];
        this.sampleSize = sample.length;

        // Top 5 委員
        const counter = new Map();
        for (const iv of sample) {
          const name = iv['委員名稱'];
          if (!name) continue;
          counter.set(name, (counter.get(name) || 0) + 1);
        }
        this.topMembers = [...counter.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name, count]) => ({
            name,
            count,
            party: legCache.get(name)?.['黨籍'] || null,
          }));

        // 30 天內提及次數（用 IVOD 日期欄位）
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        this.recentCount = sample.filter((iv) => {
          const d = iv['日期'];
          if (!d) return false;
          const t = Date.parse(d);
          return !Number.isNaN(t) && t >= cutoff;
        }).length;
      } catch {
        // 統計失敗不阻擋主要顯示
      }
    },

    goPage(p) {
      const target = Math.min(this.totalPage, Math.max(1, p));
      if (target === this.page) return;
      const url = new URL('/topic.html', location.origin);
      url.searchParams.set('id', this.topic.id);
      url.searchParams.set('page', String(target));
      location.href = url.toString();
    },

    /** 點 alias chip → 跳到搜尋頁帶該關鍵字 */
    aliasUrl(alias) {
      const url = new URL('/search.html', location.origin);
      url.searchParams.set('q', alias);
      return url.toString();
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

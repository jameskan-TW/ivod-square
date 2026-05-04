// ============================================================================
// 議題列表頁 Alpine 元件
//
// URL: /topics.html
// 從 /topics.json 讀 categories + topics，分 featured 區與按 category 分組 grid
// ============================================================================

import Alpine from 'alpinejs';

document.addEventListener('alpine:init', () => {
  Alpine.data('topicsPage', () => ({
    loading: true,
    error: null,
    categories: [],
    topics: [],

    async init() {
      try {
        const res = await fetch('/topics.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        this.categories = data.categories || [];
        this.topics = data.topics || [];
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },

    get featured() {
      return this.topics
        .filter((t) => t.featured)
        .sort((a, b) => (a.priority || 99) - (b.priority || 99));
    },

    get groupedByCategory() {
      const byCat = new Map();
      for (const cat of this.categories) byCat.set(cat.id, []);
      for (const t of this.topics) {
        if (byCat.has(t.category)) byCat.get(t.category).push(t);
      }
      return this.categories
        .map((cat) => ({
          ...cat,
          items: (byCat.get(cat.id) || []).sort(
            (a, b) => (a.priority || 99) - (b.priority || 99)
          ),
        }))
        .filter((g) => g.items.length > 0);
    },
  }));
});

// ============================================================================
// 委員會列表頁 Alpine 元件
//
// URL: /committees.html
// 列出當屆現行委員會（從 meets 資料推導）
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
        this.committees = await ly.activeCommittees();
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },
  }));
});

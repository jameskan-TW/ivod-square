// ============================================================================
// 錄影頁 Alpine 元件
//
// URL: /meeting.html?id=<IVOD_ID>
// 預設 fallback id：168659（陳昭姿，海巡署組織法，2026-04-22）
// ============================================================================

import Alpine from 'alpinejs';
import Hls from 'hls.js';
import { ly } from '../lib/api.js';

document.addEventListener('alpine:init', () => {
  Alpine.data('meetingPage', () => ({
    loading: true,
    error: null,
    ivod: null,
    transcript: [],
    currentTime: 0,
    activeIdx: -1,
    hls: null,

    async init() {
      const params = new URLSearchParams(location.search);
      const id = params.get('id') || '168659';

      try {
        this.ivod = await ly.ivod(id);
        this.transcript = this.ivod?.transcript?.whisperx || [];
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }

      this.$nextTick(() => this.setupVideo());
    },

    setupVideo() {
      const video = this.$refs.video;
      const url = this.ivod?.video_url;
      if (!video || !url) return;

      if (Hls.isSupported()) {
        this.hls = new Hls();
        this.hls.loadSource(url);
        this.hls.attachMedia(video);
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = url;
      }

      video.addEventListener('timeupdate', () => {
        this.currentTime = video.currentTime;
        this.updateActive();
      });
    },

    updateActive() {
      const t = this.currentTime;
      const idx = this.transcript.findIndex((s) => t >= s.start && t < s.end);
      if (idx !== this.activeIdx) {
        this.activeIdx = idx;
        this.scrollToActive();
      }
    },

    scrollToActive() {
      if (this.activeIdx < 0) return;
      const el = document.querySelector(`[data-seg-idx="${this.activeIdx}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },

    seekTo(start) {
      const video = this.$refs.video;
      if (!video) return;
      video.currentTime = start;
      video.play();
    },

    formatTime(s) {
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60);
      return `${m}:${sec.toString().padStart(2, '0')}`;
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

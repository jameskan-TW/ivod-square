// ============================================================================
// 錄影頁 Alpine 元件
//
// URL: /meeting.html?id=<IVOD_ID>
// 預設 fallback id：168659
//
// 功能：
// - HLS 影片播放（hls.js）+ 自製大圓播放 overlay
// - whisperx + pyannote 對應 → 每段 transcript 標 speaker、用顏色條區分
// - 逐字稿內搜尋（client-side filter，標 matched 高亮）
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
    isPlaying: false,
    searchQuery: '',
    hls: null,

    async init() {
      const params = new URLSearchParams(location.search);
      const id = params.get('id') || '168659';

      try {
        const [legCache, ivod] = await Promise.all([
          ly.loadLegislatorsCache(),
          ly.ivod(id),
        ]);
        if (ivod) {
          ivod['黨籍'] = legCache.get(ivod['委員名稱'])?.['黨籍'] || null;
        }
        this.ivod = ivod;

        // whisperx 段對應 pyannote 找 speaker
        const w = this.ivod?.transcript?.whisperx || [];
        const p = this.ivod?.transcript?.pyannote || [];
        this.transcript = w.map((seg) => ({
          ...seg,
          speaker: p.find((ps) => seg.start >= ps.start && seg.start < ps.end)?.speaker || null,
        }));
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
      video.addEventListener('play', () => { this.isPlaying = true; });
      video.addEventListener('pause', () => { this.isPlaying = false; });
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

    togglePlay() {
      const video = this.$refs.video;
      if (!video) return;
      if (video.paused) video.play();
      else video.pause();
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

    /** 為 SPEAKER_NN 配色（前 6 種固定，超過循環） */
    speakerColor(speaker) {
      if (!speaker) return 'transparent';
      const palette = ['#2f8abf', '#2fa04a', '#bf2f8a', '#e88c2a', '#7a4abf', '#bfa12f'];
      const num = parseInt(String(speaker).replace(/\D/g, ''), 10) || 0;
      return palette[num % palette.length];
    },

    speakerLabel(speaker) {
      if (!speaker) return '?';
      const num = parseInt(String(speaker).replace(/\D/g, ''), 10) || 0;
      return `發言者 ${num + 1}`;
    },

    speakerChanged(idx) {
      if (idx === 0) return Boolean(this.transcript[idx]?.speaker);
      return this.transcript[idx]?.speaker !== this.transcript[idx - 1]?.speaker;
    },

    /** 搜尋命中的 transcript 段 index */
    get matchedIndexes() {
      if (!this.searchQuery) return new Set();
      const q = this.searchQuery;
      const matches = new Set();
      this.transcript.forEach((seg, idx) => {
        if (seg.text.includes(q)) matches.add(idx);
      });
      return matches;
    },
  }));
});

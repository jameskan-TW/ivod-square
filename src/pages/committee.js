// ============================================================================
// 委員會頁 Alpine 元件
//
// URL: /committee.html?id=<委員會代號>
// 預設 fallback：committees list 的第一筆
// ============================================================================

import Alpine from 'alpinejs';
import { ly, CURRENT_TERM } from '../lib/api.js';

/**
 * 找出該 legislator 在當屆「最新會期」所屬的委員會清單。
 * 「委員會」欄位格式：`第11屆第N會期：xxx委員會`，
 * 立委每會期可能換委員會，所以要看 max session。
 */
function getLatestCommittees(committeeArr) {
  const sessionMap = {};
  for (const c of committeeArr || []) {
    const m = String(c).match(/^第(\d+)屆第(\d+)會期：(.+)$/);
    if (m && Number(m[1]) === CURRENT_TERM) {
      const sess = Number(m[2]);
      if (!sessionMap[sess]) sessionMap[sess] = [];
      sessionMap[sess].push(m[3]);
    }
  }
  const sessions = Object.keys(sessionMap).map(Number);
  if (sessions.length === 0) return [];
  return sessionMap[Math.max(...sessions)];
}

document.addEventListener('alpine:init', () => {
  Alpine.data('committeePage', () => ({
    loading: true,
    error: null,
    committee: null,
    members: [],
    meets: [],
    totalMeets: 0,

    async init() {
      const params = new URLSearchParams(location.search);
      const requestedId = params.get('id');

      try {
        const [allComm, legCache] = await Promise.all([
          ly.committees(),
          ly.loadLegislatorsCache(),
        ]);

        // 解析 id：URL 沒給就找第一個常設委員會（類別=1）
        // list 前幾筆是「舊委員會」（類別=3），沒當屆常駐委員
        const firstActive = allComm.find((c) => String(c['委員會類別']) === '1');
        const id = requestedId || String(firstActive?.['委員會代號'] || allComm[0]?.['委員會代號'] || '');
        this.committee = allComm.find(
          (c) => String(c['委員會代號']) === String(id)
        );

        // 拿該委員會會議（filter `會議資料.委員會代碼` dot syntax）
        if (id) {
          try {
            const mResult = await ly.committeeMeets(id, 1, 20);
            this.meets = mResult.meets;
            this.totalMeets = mResult.total;
          } catch (e) {
            // filter 失敗（可能 dot syntax 不支援）→ 不報全頁錯，留空列表
            console.warn('committeeMeets filter failed:', e.message);
          }
        }

        // 常駐委員：找「最新會期」所屬委員會 === cName 的立委
        const cName = this.committee?.['委員會名稱'];
        if (cName) {
          this.members = Array.from(legCache.values()).filter((leg) =>
            getLatestCommittees(leg['委員會']).includes(cName)
          );
        }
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

    categoryLabel(cat) {
      // API 回傳是數字字串（dataly 文件：常設=1、特種=2、舊=3）
      const c = String(cat || '');
      if (c === '1') return '常設委員會';
      if (c === '2') return '特種委員會';
      if (c === '3') return '舊委員會';
      return '其他';
    },
  }));
});

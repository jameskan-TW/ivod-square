// ============================================================================
// LYAPI (v2.ly.govapi.tw) fetch helper
//
// 回應結構分兩類：
// - 單筆查詢：`{ error, id, data: {...}, supported_relations, relations }`
// - 列表查詢：`{ total, page, limit, filter, ivods/legislators/meets/committees: [...], ... }`
//
// Filter syntax：直接把欄位名當 query param，如 `?委員名稱=陳昭姿`
//
// 欄位名跨 endpoint 不一致：
// - `/ivods` 用「委員名稱」
// - `/legislators` 用「委員姓名」
//
// 當屆期變更時，更新下面的 CURRENT_TERM 常數。
// ============================================================================

const BASE = 'https://v2.ly.govapi.tw';
export const CURRENT_TERM = 11;

// 當屆委員 cache（按姓名 lookup 黨籍 / 委員會 / 照片）
let _legCache = null;
let _legCacheLoading = null;

// 所有委員會 cache（只 18 筆）
let _commCache = null;
let _commCacheLoading = null;

// 當屆現行委員會 cache（從 meets 資料推導）
let _activeCommCache = null;
let _activeCommCacheLoading = null;

async function req(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`LYAPI ${res.status}: ${path}`);
  const json = await res.json();
  if (json.error) throw new Error(json.message || `LYAPI error: ${path}`);
  return json;
}

export const ly = {
  /** 單筆 IVOD（含 transcript.whisperx / transcript.pyannote） */
  ivod: async (id) => {
    const r = await req(`/ivods/${id}`);
    return r.data;
  },

  /** 最新 IVOD 列表 */
  latestIvods: async (limit = 20) => {
    const r = await req(`/ivods?屆=${CURRENT_TERM}&limit=${limit}`);
    return r.ivods || [];
  },

  /** 單一委員（依姓名） */
  legislator: async (name) => {
    const r = await req(
      `/legislators?委員姓名=${encodeURIComponent(name)}&limit=1`
    );
    return r.legislators?.[0];
  },

  /** 委員的 IVOD（回傳 {total, ivods}）；可選 opts.session 篩會期 */
  legislatorIvods: async (name, page = 1, limit = 20, opts = {}) => {
    const params = [
      `委員名稱=${encodeURIComponent(name)}`,
      `page=${page}`,
      `limit=${limit}`,
    ];
    if (opts.session) params.push(`會期=${encodeURIComponent(opts.session)}`);
    const r = await req(`/ivods?${params.join('&')}`);
    return { total: r.total || 0, ivods: r.ivods || [] };
  },

  /** 最新會議（filter 當屆，page 1 已是最新在前） */
  latestMeets: async (limit = 20) => {
    const r = await req(`/meets?屆=${CURRENT_TERM}&limit=${limit}`);
    return r.meets || [];
  },

  /** 議程進階 filter（屆 / 會期 / 委員會代號 任一可選） */
  filterMeets: async ({ term, session, committeeId, page = 1, limit = 50 } = {}) => {
    const params = [];
    if (term) params.push(`屆=${term}`);
    if (session) params.push(`會期=${encodeURIComponent(session)}`);
    if (committeeId) params.push(`委員會代號=${encodeURIComponent(committeeId)}`);
    params.push(`page=${page}`);
    params.push(`limit=${limit}`);
    const r = await req(`/meets?${params.join('&')}`);
    return { total: r.total || 0, meets: r.meets || [] };
  },

  /** 載入當屆委員 cache */
  loadLegislatorsCache: async () => {
    if (_legCache) return _legCache;
    if (_legCacheLoading) return _legCacheLoading;
    _legCacheLoading = (async () => {
      try {
        const r = await req(`/legislators?屆=${CURRENT_TERM}&limit=200`);
        const map = new Map();
        for (const leg of r.legislators || []) {
          map.set(leg['委員姓名'], leg);
        }
        _legCache = map;
        return map;
      } catch {
        _legCache = new Map();
        return _legCache;
      }
    })();
    return _legCacheLoading;
  },

  /** 所有委員會（cache，只 18 筆） */
  committees: async () => {
    if (_commCache) return _commCache;
    if (_commCacheLoading) return _commCacheLoading;
    _commCacheLoading = (async () => {
      try {
        const r = await req('/committees?limit=30');
        _commCache = r.committees || [];
        return _commCache;
      } catch {
        _commCache = [];
        return _commCache;
      }
    })();
    return _commCacheLoading;
  },

  /** 委員會的會議（filter 屆 + 委員會代號） */
  committeeMeets: async (committeeId, page = 1, limit = 20) => {
    const r = await req(
      `/meets?屆=${CURRENT_TERM}&委員會代號=${committeeId}&page=${page}&limit=${limit}`
    );
    return { total: r.total || 0, meets: r.meets || [] };
  },

  /** 當屆現行委員會（從 meets 推導；/committees 只有舊式委員會） */
  activeCommittees: async () => {
    if (_activeCommCache) return _activeCommCache;
    if (_activeCommCacheLoading) return _activeCommCacheLoading;
    _activeCommCacheLoading = (async () => {
      try {
        const r = await req(`/meets?屆=${CURRENT_TERM}&limit=200`);
        const seen = new Map();
        for (const m of r.meets || []) {
          const codes = m['委員會代號'];
          const strs = m['委員會代號:str'];
          if (Array.isArray(codes) && Array.isArray(strs)) {
            for (let i = 0; i < codes.length; i++) {
              if (codes[i] != null && !seen.has(codes[i])) {
                seen.set(codes[i], strs[i]);
              }
            }
          }
        }
        _activeCommCache = Array.from(seen.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([code, name]) => ({ '委員會代號': code, '委員會名稱': name }));
        return _activeCommCache;
      } catch {
        _activeCommCache = [];
        return _activeCommCache;
      }
    })();
    return _activeCommCacheLoading;
  },

  /** 全文搜尋 IVOD（LYAPI 支援 `?q=`，遍及 transcript.whisperx.text） */
  search: async (q, page = 1, limit = 20) => {
    const r = await req(
      `/ivods?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`
    );
    return { total: r.total || 0, ivods: r.ivods || [] };
  },
};

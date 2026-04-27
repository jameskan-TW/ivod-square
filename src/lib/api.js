// ============================================================================
// LYAPI (v2.ly.govapi.tw) fetch helper
//
// 回應結構分兩類：
// - 單筆查詢：`{ error, id, data: {...}, supported_relations, relations }`
// - 列表查詢：`{ total, page, limit, filter, ivods/legislators/meets: [...], ... }`
//
// Filter syntax：直接把欄位名當 query param，如 `?委員名稱=陳昭姿`
// （不是 `filter=欄位:=:值`，也不是 `filter[欄位]=值`）
//
// 欄位名在不同 endpoint 不一致：
// - `/ivods` 用「委員名稱」
// - `/legislators` 用「委員姓名」
//
// 當屆期變更時，更新下面的 CURRENT_TERM 常數。
// ============================================================================

const BASE = 'https://v2.ly.govapi.tw';
const CURRENT_TERM = 11;

// In-memory cache：當屆委員（按姓名 lookup 黨籍）。
// IVOD 列表沒帶「黨籍」欄位，靠這個 cache 補。
let _legCache = null;
let _legCacheLoading = null;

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

  /** 最新 IVOD 列表（filter 當屆，page 1 已是最新在前） */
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

  /** 委員的 IVOD（回傳 {total, ivods}，total 是該委員的全部發言筆數） */
  legislatorIvods: async (name, page = 1, limit = 20) => {
    const r = await req(
      `/ivods?委員名稱=${encodeURIComponent(name)}&page=${page}&limit=${limit}`
    );
    return { total: r.total || 0, ivods: r.ivods || [] };
  },

  /** 最新會議（filter 當屆，page 1 已是最新在前） */
  latestMeets: async (limit = 20) => {
    const r = await req(`/meets?屆=${CURRENT_TERM}&limit=${limit}`);
    return r.meets || [];
  },

  /** 載入當屆委員 cache（in-memory；首次呼叫才 fetch；給發言卡查黨派用） */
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
};

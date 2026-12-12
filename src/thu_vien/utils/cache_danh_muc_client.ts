export type LoaiDanhMucCache =
  | 'chi_nhanh'
  | 'phong_ban'
  | 'nhan_su'
  | 'san_pham_dich_vu'
  | 'ho_so_du_an'
  | 'khach_hang'
  | 'nguoi_lien_he';

const PREFIX_CACHE = 'ebms_dm_cache_v1_';
const TTL_CLIENT_MS = 3 * 60 * 1000; // 3 phút cache client để tránh F5/chuyển trang đọc lại Firestore
const inflightRequests = new Map<LoaiDanhMucCache, Promise<any[] | null>>();
const memoryCache = new Map<LoaiDanhMucCache, { items: any[]; ts: number }>();

function docCacheClient(loai: LoaiDanhMucCache): any[] | null {
  const mem = memoryCache.get(loai);
  if (mem && Date.now() - mem.ts < TTL_CLIENT_MS) {
    return mem.items;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${PREFIX_CACHE}${loai}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { items?: any[]; ts?: number };
    if (parsed && Array.isArray(parsed.items) && typeof parsed.ts === 'number') {
      if (Date.now() - parsed.ts < TTL_CLIENT_MS) {
        memoryCache.set(loai, { items: parsed.items, ts: parsed.ts });
        return parsed.items;
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}

function ghiCacheClient(loai: LoaiDanhMucCache, items: any[]): void {
  const entry = { items, ts: Date.now() };
  memoryCache.set(loai, entry);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${PREFIX_CACHE}${loai}`, JSON.stringify(entry));
  } catch {
    /* ignore quota errors */
  }
}

export async function layDanhMucTuServerCache(loai: LoaiDanhMucCache): Promise<any[] | null> {
  if (typeof window === 'undefined') return null;

  const cached = docCacheClient(loai);
  if (cached) return cached;

  const pending = inflightRequests.get(loai);
  if (pending) return pending;

  const req = (async () => {
    try {
      const res = await fetch(`/api/danh-muc-chung?loai=${encodeURIComponent(loai)}`);
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.items)) {
        ghiCacheClient(loai, data.items);
        return data.items;
      }
      return null;
    } catch {
      return null;
    } finally {
      inflightRequests.delete(loai);
    }
  })();

  inflightRequests.set(loai, req);
  return req;
}

export function xoaCacheServerDanhMuc(loai: LoaiDanhMucCache): void {
  memoryCache.delete(loai);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`${PREFIX_CACHE}${loai}`);
    } catch {
      /* ignore */
    }
    void fetch(`/api/danh-muc-chung?loai=${encodeURIComponent(loai)}`, { method: 'DELETE' }).catch(() => {});
  }
}

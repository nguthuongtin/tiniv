'use client';

import {
  addDoc,
  deleteDoc,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  type DocumentData
} from 'firebase/firestore';
import type { LichGapKH, TrangThaiLichGap } from '../../thu_vien/types/lich_gap_kh';
import {
  dongBoLichSangTienDoDuAn,
  xoaDongBoLichSangTienDoDuAn
} from '../ho_so_du_an/dich_vu_tien_do_du_an';
import {
  thamChieuCollection,
  thamChieuBanGhi,
  ghiNhatKyHoatDong
} from '../../thu_vien/firebase/client_firebase';

const TEN_COLLECTION = 'lich_gap_kh' as const;
const formatNgayLocal = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const COLLECTION_FALLBACK = 'cong_viec' as const;
const LOAI_BAN_GHI_LICH = 'lich_gap_kh' as const;
const _idDaXoaTrongPhien = new Set<string>();
const layDanhSachIdDaXoa = (): Set<string> => _idDaXoaTrongPhien;
const ghiNhanIdDaXoa = (id: string) => { if (id) _idDaXoaTrongPhien.add(id); };
const GIOI_HAN_MAC_DINH = 400;

export interface DieuKienLocLichGap {
  tuKhoa?: string | null;
  trang_thai?: TrangThaiLichGap | 'tat_ca' | null;
  nguoi_phu_trach_id?: string | null;
  chi_nhanh_id?: string | null;
  tu_ngay?: string | null;
  den_ngay?: string | null;
}

export type TaoMoiLichGapDTO = Omit<LichGapKH, 'id' | 'ngay_tao' | 'ngay_cap_nhat' | 'da_xoa'>;
export type CapNhatLichGapDTO = Partial<TaoMoiLichGapDTO>;

let _cacheDanhSachLich: { data: LichGapKH[]; time: number } | null = null;
let _suDungFallbackCongViec = false;
let _daTaiFallbackCongViec = false;
const CACHE_TTL_MS = 60_000;

const docCacheLocal = (): LichGapKH[] => _cacheDanhSachLich?.data ?? [];
const ghiCacheLocal = (ds: LichGapKH[]) => { _cacheDanhSachLich = { data: ds, time: Date.now() }; };

const phatSuKienCapNhat = (lich?: LichGapKH) => {
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent('ebms_cap_nhat_lich_gap', { detail: lich }));
    } catch {}
  }
};

export const xoaCacheLichGapKH = () => {
  _cacheDanhSachLich = null;
};

const chuyenDoiDocThanhLichGap = (id: string, raw: DocumentData | undefined | null): LichGapKH => {
  const r = (raw ?? {}) as Partial<LichGapKH>;
  const now = new Date().toISOString();
  return {
    id,
    tieu_de: r.tieu_de || `Gặp KH ${r.ten_khach_hang || ''}`.trim(),
    khach_hang_id: r.khach_hang_id || null,
    ten_khach_hang: r.ten_khach_hang || '',
    nguoi_lien_he_id: r.nguoi_lien_he_id || null,
    ten_nguoi_lien_he: r.ten_nguoi_lien_he || null,
    so_dien_thoai: r.so_dien_thoai || null,
    nguoi_phu_trach_id: r.nguoi_phu_trach_id || (raw as any)?.nguoi_thuc_hien_id || '',
    nguoi_tham_gia_ids: Array.isArray(r.nguoi_tham_gia_ids) ? r.nguoi_tham_gia_ids : [],
    chi_nhanh_id: r.chi_nhanh_id || null,
    ngay: r.ngay || now.slice(0, 10),
    gio_bat_dau: r.gio_bat_dau || '09:00',
    gio_ket_thuc: r.gio_ket_thuc || '10:30',
    dia_diem: r.dia_diem || null,
    noi_dung: r.noi_dung || null,
    ket_qua: r.ket_qua || null,
    trang_thai: (r.trang_thai as TrangThaiLichGap) || 'sap_toi',
    la_phat_sinh: Boolean(r.la_phat_sinh),
    la_tiep_can_moi: Boolean(r.la_tiep_can_moi),
    loai_lich: r.loai_lich || 'cong_tac_di_chuyen',
    loai_viec_vp: r.loai_viec_vp || undefined,
    ghi_chu_duyet: r.ghi_chu_duyet || null,
    nguoi_duyet_id: r.nguoi_duyet_id || null,
    ten_nguoi_duyet: r.ten_nguoi_duyet || null,
    ngay_duyet: r.ngay_duyet || null,
    ly_do_doi_huy: r.ly_do_doi_huy || null,
    nguon_lead_id: r.nguon_lead_id || null,
    du_an_id: r.du_an_id || null,
    nguoi_tao_id: r.nguoi_tao_id || '',
    ngay_tao: typeof r.ngay_tao === 'string' ? r.ngay_tao : now,
    ngay_cap_nhat: typeof r.ngay_cap_nhat === 'string' ? r.ngay_cap_nhat : now,
    da_xoa: Boolean(r.da_xoa)
  };
};

export const danhSachLichGapKH = async (
  dieuKien?: DieuKienLocLichGap
): Promise<LichGapKH[]> => {
  const dsIdDaXoa = layDanhSachIdDaXoa();
  if (!dieuKien && _cacheDanhSachLich && Date.now() - _cacheDanhSachLich.time < CACHE_TTL_MS) {
    return _cacheDanhSachLich.data.filter((x) => !x.da_xoa && !dsIdDaXoa.has(x.id));
  }
  const local = docCacheLocal().filter((x) => !x.da_xoa && !dsIdDaXoa.has(x.id));
  const map = new Map<string, LichGapKH>();
  local.forEach((x) => {
    if (x && x.id && !dsIdDaXoa.has(x.id)) map.set(x.id, x);
  });

  // 1. Luôn đọc từ collection chính 'lich_gap_kh'
  try {
    const tuNgayMacDinh = dieuKien?.tu_ngay || formatNgayLocal(new Date(Date.now() - 60 * 24 * 60 * 60 * 1000));
    const q = query(
      thamChieuCollection(TEN_COLLECTION),
      where('ngay', '>=', tuNgayMacDinh),
      orderBy('ngay', 'desc'),
      limit(GIOI_HAN_MAC_DINH)
    );
    const snap = await getDocs(q);
    snap.docs.forEach((d) => {
      const lich = chuyenDoiDocThanhLichGap(d.id, d.data());
      if (lich.da_xoa || dsIdDaXoa.has(lich.id)) {
        map.delete(lich.id);
      } else {
        map.set(lich.id, lich);
      }
    });
  } catch (err) {
    console.warn('[danhSachLichGapKH] Đọc lich_gap_kh:', err);
  }

  // 2. Đồng thời đọc từ collection fallback 'cong_viec' (nơi lưu các lịch công tác cũ)
  try {
    const qFallback = query(
      thamChieuCollection(COLLECTION_FALLBACK),
      where('loai_ban_ghi', '==', LOAI_BAN_GHI_LICH),
      limit(GIOI_HAN_MAC_DINH)
    );
    const snapFallback = await getDocs(qFallback);
    snapFallback.docs.forEach((d) => {
      const lich = chuyenDoiDocThanhLichGap(d.id, d.data());
      if (lich.da_xoa || dsIdDaXoa.has(lich.id)) {
        map.delete(lich.id);
      } else if (!map.has(lich.id)) {
        map.set(lich.id, lich);
      }
    });
  } catch (err) {
    console.warn('[danhSachLichGapKH] Đọc cong_viec fallback:', err);
  }

  // Loại trừ dứt điểm các ID đã bị xóa
  dsIdDaXoa.forEach((id) => map.delete(id));

  let dsGoc = Array.from(map.values()).sort((a, b) => {
    if (a.ngay !== b.ngay) return a.ngay.localeCompare(b.ngay);
    return a.gio_bat_dau.localeCompare(b.gio_bat_dau);
  });

  _cacheDanhSachLich = { data: dsGoc, time: Date.now() };
  ghiCacheLocal(dsGoc);

  let ketQua = [...dsGoc];

  if (dieuKien) {
    if (dieuKien.trang_thai && dieuKien.trang_thai !== 'tat_ca') {
      ketQua = ketQua.filter((x) => x.trang_thai === dieuKien.trang_thai);
    }
    if (dieuKien.nguoi_phu_trach_id && dieuKien.nguoi_phu_trach_id !== 'tat_ca') {
      const nptId = dieuKien.nguoi_phu_trach_id;
      ketQua = ketQua.filter(
        (x) =>
          x.nguoi_phu_trach_id === nptId ||
          x.nguoi_tao_id === nptId ||
          (Array.isArray(x.nguoi_tham_gia_ids) && x.nguoi_tham_gia_ids.includes(nptId))
      );
    }
    if (dieuKien.chi_nhanh_id && dieuKien.chi_nhanh_id !== 'tat_ca') {
      ketQua = ketQua.filter((x) => x.chi_nhanh_id === dieuKien.chi_nhanh_id);
    }
    if (dieuKien.tu_ngay) {
      ketQua = ketQua.filter((x) => x.ngay >= dieuKien.tu_ngay!);
    }
    if (dieuKien.den_ngay) {
      ketQua = ketQua.filter((x) => x.ngay <= dieuKien.den_ngay!);
    }
    if (dieuKien.tuKhoa?.trim()) {
      const kw = dieuKien.tuKhoa.trim().toLowerCase();
      ketQua = ketQua.filter(
        (x) =>
          x.ten_khach_hang.toLowerCase().includes(kw) ||
          x.tieu_de.toLowerCase().includes(kw) ||
          (x.ten_nguoi_lien_he && x.ten_nguoi_lien_he.toLowerCase().includes(kw)) ||
          (x.dia_diem && x.dia_diem.toLowerCase().includes(kw)) ||
          (x.noi_dung && x.noi_dung.toLowerCase().includes(kw))
      );
    }
  }

  return ketQua;
};

export const langNgheLichGapKH = (
  callback: (danhSach: LichGapKH[]) => void
): (() => void) => {
  // 1. Phục vụ ngay từ cache (0 read) và chỉ đọc fallback cong_viec tối đa 1 lần/phiên
  const cached = docCacheLocal().filter((x) => !x.da_xoa && !layDanhSachIdDaXoa().has(x.id));
  if (cached.length > 0) {
    callback(cached);
  }
  if (!_daTaiFallbackCongViec) {
    _daTaiFallbackCongViec = true;
    const dsIdDaXoa = layDanhSachIdDaXoa();
    getDocs(
      query(
        thamChieuCollection(COLLECTION_FALLBACK),
        where('loai_ban_ghi', '==', LOAI_BAN_GHI_LICH),
        limit(GIOI_HAN_MAC_DINH)
      )
    )
      .then((snapFallback) => {
        if (snapFallback.empty) return;
        const map = new Map<string, LichGapKH>();
        docCacheLocal().forEach((x) => {
          if (x && x.id && !x.da_xoa && !dsIdDaXoa.has(x.id)) map.set(x.id, x);
        });
        snapFallback.docs.forEach((d) => {
          const lich = chuyenDoiDocThanhLichGap(d.id, d.data());
          if (!lich.da_xoa && !dsIdDaXoa.has(lich.id) && !map.has(lich.id)) {
            map.set(lich.id, lich);
          }
        });
        const merged = Array.from(map.values()).sort((a, b) =>
          a.ngay !== b.ngay ? a.ngay.localeCompare(b.ngay) : a.gio_bat_dau.localeCompare(b.gio_bat_dau)
        );
        ghiCacheLocal(merged);
        callback(merged);
      })
      .catch(() => {});
  }

  // 2. Lắng nghe real-time qua onSnapshot trên Firestore
  let unsubFirestore = () => {};
  try {
    const tuNgayMacDinh = formatNgayLocal(new Date(Date.now() - 60 * 24 * 60 * 60 * 1000));
    const q = query(
      thamChieuCollection(TEN_COLLECTION),
      where('ngay', '>=', tuNgayMacDinh),
      orderBy('ngay', 'desc'),
      limit(GIOI_HAN_MAC_DINH)
    );
    unsubFirestore = onSnapshot(
      q,
      (snap) => {
        const dsIdDaXoa = layDanhSachIdDaXoa();
        const tuRemote: LichGapKH[] = [];
        const dsDaXoaIds = new Set<string>(dsIdDaXoa);
        snap.forEach((d) => {
          const l = chuyenDoiDocThanhLichGap(d.id, d.data());
          if (l.da_xoa || dsIdDaXoa.has(l.id)) {
            dsDaXoaIds.add(l.id);
          } else {
            tuRemote.push(l);
          }
        });
        const currentLocal = docCacheLocal().filter((x) => !x.da_xoa && !dsDaXoaIds.has(x.id));
        const map = new Map<string, LichGapKH>();
        currentLocal.forEach((x) => {
          if (!dsDaXoaIds.has(x.id)) map.set(x.id, x);
        });
        tuRemote.forEach((x) => {
          if (!dsDaXoaIds.has(x.id)) map.set(x.id, x);
        });
        dsDaXoaIds.forEach((id) => map.delete(id));
        const merged = Array.from(map.values()).sort((a, b) => {
          if (a.ngay !== b.ngay) return a.ngay.localeCompare(b.ngay);
          return a.gio_bat_dau.localeCompare(b.gio_bat_dau);
        });
        ghiCacheLocal(merged);
        _cacheDanhSachLich = { data: merged, time: Date.now() };
        callback(merged);
      },
      (err) => {
        console.warn('[langNgheLichGapKH] Lỗi onSnapshot Firestore:', err);
      }
    );
  } catch (err) {
    console.warn('[langNgheLichGapKH] Không thể khởi tạo onSnapshot:', err);
  }

  // 3. Lắng nghe event cục bộ cùng tab (phản hồi tức thì 0ms)
  const handleCustomEvent = (ev: Event) => {
    const custom = ev as CustomEvent<LichGapKH | undefined>;
    const updated = custom.detail;
    const dsIdDaXoa = layDanhSachIdDaXoa();
    const current = docCacheLocal();
    let next: LichGapKH[];
    if (updated && updated.id) {
      if (updated.da_xoa || dsIdDaXoa.has(updated.id)) {
        next = current.filter((x) => x.id !== updated.id);
      } else {
        next = current.some((x) => x.id === updated.id)
          ? current.map((x) => (x.id === updated.id ? updated : x))
          : [updated, ...current];
      }
    } else {
      next = current;
    }
    const valid = next.filter((x) => !x.da_xoa && !dsIdDaXoa.has(x.id)).sort((a, b) => {
      if (a.ngay !== b.ngay) return a.ngay.localeCompare(b.ngay);
      return a.gio_bat_dau.localeCompare(b.gio_bat_dau);
    });
    ghiCacheLocal(valid);
    _cacheDanhSachLich = { data: valid, time: Date.now() };
    callback(valid);
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('ebms_cap_nhat_lich_gap', handleCustomEvent);
  }

  return () => {
    unsubFirestore();
    if (typeof window !== 'undefined') {
      window.removeEventListener('ebms_cap_nhat_lich_gap', handleCustomEvent);
    }
  };
};

export const taoLichGapKHMoi = async (dto: TaoMoiLichGapDTO): Promise<LichGapKH> => {
  const now = new Date().toISOString();
  const payload = {
    ...dto,
    tieu_de: dto.tieu_de?.trim() || `Gặp KH ${dto.ten_khach_hang}`,
    loai_ban_ghi: LOAI_BAN_GHI_LICH,
    nguoi_thuc_hien_id: dto.nguoi_phu_trach_id || dto.nguoi_tao_id,
    ngay_tao: now,
    ngay_cap_nhat: now,
    da_xoa: false
  };

  let docId = `lich_${Date.now()}`;
  let daLuuCloud = false;

  if (!_suDungFallbackCongViec) {
    try {
      const docRef = await addDoc(thamChieuCollection(TEN_COLLECTION), payload);
      docId = docRef.id;
      daLuuCloud = true;
    } catch {
      _suDungFallbackCongViec = true;
    }
  }

  if (!daLuuCloud) {
    try {
      const docRef = await addDoc(thamChieuCollection(COLLECTION_FALLBACK), payload);
      docId = docRef.id;
      daLuuCloud = true;
    } catch {
      // Fallback local cache
    }
  }

  const banGhiMoi = chuyenDoiDocThanhLichGap(docId, payload);
  const dsHienTai = [...docCacheLocal().filter((x) => x.id !== docId), banGhiMoi];
  ghiCacheLocal(dsHienTai);
  phatSuKienCapNhat(banGhiMoi);

  await ghiNhatKyHoatDong(
    dto.nguoi_tao_id,
    'lich_gap_kh',
    'tao_moi',
    docId,
    `Đăng ký lịch gặp KH "${dto.ten_khach_hang}" vào ${dto.gio_bat_dau} ngày ${dto.ngay}`
  );

  if (dto.du_an_id && (dto.ket_qua || dto.trang_thai === 'da_hoan_thanh')) {
    void dongBoLichSangTienDoDuAn({
      lich: banGhiMoi,
      nguoiThucHienId: dto.nguoi_tao_id
    });
  }

  if (dto.khach_hang_id) {
    void ghiNhatKyHoatDong(
      dto.nguoi_tao_id,
      'khach_hang',
      'cap_nhat',
      dto.khach_hang_id,
      `Đặt lịch hẹn gặp vào ${dto.gio_bat_dau} ngày ${dto.ngay}${dto.dia_diem ? ` tại ${dto.dia_diem}` : ''}`
    );
  }

  return banGhiMoi;
};

export const capNhatLichGapKH = async (
  id: string,
  dto: CapNhatLichGapDTO,
  nguoiCapNhatId?: string
): Promise<void> => {
  const now = new Date().toISOString();
  const patch: Record<string, any> = {
    ...dto,
    ngay_cap_nhat: now
  };
  if (dto.nguoi_phu_trach_id) {
    patch.nguoi_thuc_hien_id = dto.nguoi_phu_trach_id;
  }

  let daCapNhat = false;
  if (!_suDungFallbackCongViec) {
    try {
      await setDoc(thamChieuBanGhi(TEN_COLLECTION, id), patch, { merge: true });
      daCapNhat = true;
    } catch {
      _suDungFallbackCongViec = true;
    }
  }

  if (!daCapNhat) {
    try {
      await setDoc(thamChieuBanGhi(COLLECTION_FALLBACK, id), patch, { merge: true });
    } catch {
      // Fallback local cache
    }
  }

  const dsLocal = docCacheLocal().map((x) => (x.id === id ? { ...x, ...patch } : x));
  ghiCacheLocal(dsLocal);
  let banGhiCapNhat = dsLocal.find((x) => x.id === id);
  if (!banGhiCapNhat) {
    try {
      const snap = await getDoc(thamChieuBanGhi(TEN_COLLECTION, id));
      if (snap.exists()) {
        banGhiCapNhat = chuyenDoiDocThanhLichGap(snap.id, { ...snap.data(), ...patch });
        ghiCacheLocal([...dsLocal, banGhiCapNhat]);
      }
    } catch {}
  }
  if (banGhiCapNhat) {
    phatSuKienCapNhat(banGhiCapNhat);
    void dongBoLichSangTienDoDuAn({
      lich: banGhiCapNhat,
      nguoiThucHienId: nguoiCapNhatId
    });
  }

  if (nguoiCapNhatId) {
    await ghiNhatKyHoatDong(
      nguoiCapNhatId,
      'lich_gap_kh',
      'cap_nhat',
      id,
      `Cập nhật lịch gặp KH ${dto.ten_khach_hang || ''}`.trim()
    );

    const khId = dto.khach_hang_id || dsLocal.find((x) => x.id === id)?.khach_hang_id;
    if (khId && (dto.ket_qua || dto.trang_thai)) {
      const noiDungKQ = dto.ket_qua
        ? `Kết quả lịch hẹn: ${dto.ket_qua}`
        : dto.trang_thai === 'da_hoan_thanh'
        ? 'Hoàn thành lịch gặp'
        : `Cập nhật trạng thái lịch hẹn: ${dto.trang_thai}`;
      void ghiNhatKyHoatDong(
        nguoiCapNhatId,
        'khach_hang',
        'cap_nhat',
        khId,
        noiDungKQ
      );
    }
  }
};

export const doiTrangThaiLichGapKH = async (
  id: string,
  trang_thai: TrangThaiLichGap,
  ket_qua?: string | null
): Promise<void> => {
  const payload: Record<string, any> = { trang_thai };
  if (ket_qua !== undefined) payload.ket_qua = ket_qua;
  await capNhatLichGapKH(id, payload);
};

export const xoaLichGapKH = async (id: string, nguoiXoaId?: string): Promise<void> => {
  if (!id) return;
  ghiNhanIdDaXoa(id);

  const patch = {
    da_xoa: true,
    trang_thai: 'huy',
    ngay_cap_nhat: new Date().toISOString()
  };

  // 1. Cập nhật và xóa trên collection chính
  try {
    await setDoc(thamChieuBanGhi(TEN_COLLECTION, id), patch, { merge: true });
  } catch (e) {
    console.warn('[xoaLichGapKH] setDoc da_xoa tren lich_gap_kh:', e);
  }
  try {
    await deleteDoc(thamChieuBanGhi(TEN_COLLECTION, id));
  } catch (errDelete) {
    console.warn('[xoaLichGapKH] deleteDoc tren lich_gap_kh:', errDelete);
  }

  // 2. Cập nhật và xóa trên collection fallback (cong_viec)
  try {
    await setDoc(thamChieuBanGhi(COLLECTION_FALLBACK, id), patch, { merge: true });
  } catch (e) {
    console.warn('[xoaLichGapKH] setDoc da_xoa tren cong_viec fallback:', e);
  }
  try {
    await deleteDoc(thamChieuBanGhi(COLLECTION_FALLBACK, id));
  } catch {
    // fallback collection
  }

  // 3. Dọn sạch khỏi cache local (giữ nguyên các lịch khác để phản hồi 0ms)
  const dsLocal = docCacheLocal().filter((x) => x.id !== id);
  ghiCacheLocal(dsLocal);

  // 4. Phát event cập nhật tức thời 0ms cho các component đang mở
  phatSuKienCapNhat({ id, da_xoa: true } as any);

  if (nguoiXoaId) {
    await ghiNhatKyHoatDong(nguoiXoaId, 'lich_gap_kh', 'xoa', id, 'Xóa lịch làm việc / công tác');
  }

  // 5. Gỡ bỏ bản ghi tiến độ tương ứng trong Hồ sơ dự án nếu có
  void xoaDongBoLichSangTienDoDuAn(id, nguoiXoaId);
};

// Kiểm tra trùng khung giờ trong cùng ngày
const doiGioSangPhut = (hhmm: string): number => {
  const [h, m] = (hhmm || '00:00').split(':').map((x) => parseInt(x, 10) || 0);
  return h * 60 + m;
};

export interface KetQuaTrungLich {
  trungCaNhan: LichGapKH[];
  trungChiNhanh: LichGapKH[];
}

export const kiemTraTrungLich = (
  danhSachLich: LichGapKH[],
  ngay: string,
  gioBatDau: string,
  gioKetThuc: string,
  nguoiPhuTrachId?: string | null,
  chiNhanhId?: string | null,
  boQuaId?: string | null
): KetQuaTrungLich => {
  const batDau = doiGioSangPhut(gioBatDau);
  const ketThuc = Math.max(batDau + 30, doiGioSangPhut(gioKetThuc));

  const lichCungNgay = danhSachLich.filter(
    (x) =>
      !x.da_xoa &&
      x.trang_thai !== 'huy' &&
      x.ngay === ngay &&
      (!boQuaId || x.id !== boQuaId)
  );

  const trungCaNhan: LichGapKH[] = [];
  const trungChiNhanh: LichGapKH[] = [];

  for (const lich of lichCungNgay) {
    const lBatDau = doiGioSangPhut(lich.gio_bat_dau);
    const lKetThuc = Math.max(lBatDau + 30, doiGioSangPhut(lich.gio_ket_thuc));

    const coGiaoNhau = batDau < lKetThuc && ketThuc > lBatDau;
    if (!coGiaoNhau) continue;

    if (
      nguoiPhuTrachId &&
      (lich.nguoi_phu_trach_id === nguoiPhuTrachId ||
        (lich.nguoi_tham_gia_ids && lich.nguoi_tham_gia_ids.includes(nguoiPhuTrachId)))
    ) {
      trungCaNhan.push(lich);
    } else if (!chiNhanhId || !lich.chi_nhanh_id || lich.chi_nhanh_id === chiNhanhId) {
      trungChiNhanh.push(lich);
    }
  }

  return { trungCaNhan, trungChiNhanh };
};


export const taoNhanhViecVanPhong = async (params: {
  tieu_de: string;
  ngay: string;
  gio_bat_dau?: string;
  khach_hang_id?: string | null;
  ten_khach_hang?: string;
  du_an_id?: string | null;
  loai_viec_vp?: import('../../thu_vien/types/lich_gap_kh').LoaiViecVanPhong;
  la_tiep_can_moi?: boolean;
  nguoi_phu_trach_id: string;
  nguoi_tao_id: string;
  chi_nhanh_id?: string | null;
}): Promise<LichGapKH> => {
  const gioBD = params.gio_bat_dau || '08:30';
  const dto: TaoMoiLichGapDTO = {
    tieu_de: params.tieu_de.trim(),
    ten_khach_hang: params.ten_khach_hang?.trim() || 'Làm việc tại văn phòng',
    khach_hang_id: params.khach_hang_id || null,
    du_an_id: params.du_an_id || null,
    ngay: params.ngay,
    gio_bat_dau: gioBD,
    gio_ket_thuc: '09:30',
    dia_diem: 'Tại văn phòng',
    noi_dung: params.tieu_de.trim(),
    ket_qua: null,
    trang_thai: 'da_duyet', // Việc tại văn phòng tự động duyệt không cần xin duyệt
    la_phat_sinh: false,
    la_tiep_can_moi: Boolean(params.la_tiep_can_moi),
    loai_lich: 'van_phong',
    loai_viec_vp: params.loai_viec_vp || 'khac',
    nguoi_phu_trach_id: params.nguoi_phu_trach_id,
    nguoi_tao_id: params.nguoi_tao_id,
    chi_nhanh_id: params.chi_nhanh_id || null,
    nguoi_tham_gia_ids: []
  };
  return await taoLichGapKHMoi(dto);
};

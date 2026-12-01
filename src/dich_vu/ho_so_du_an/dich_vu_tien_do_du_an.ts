'use client';

import {
  addDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  type QueryConstraint,
  type DocumentData,
  onSnapshot
} from 'firebase/firestore';
import type { TienDoDuAn } from '../../thu_vien/types/du_an';
export type { TienDoDuAn };
import type { LichGapKH } from '../../thu_vien/types/lich_gap_kh';
import { formatNgay } from '../../thu_vien/utils/format_ngay';
import {
  thamChieuCollection,
  thamChieuBanGhi,
  ghiNhatKyHoatDong
} from '../../thu_vien/firebase/client_firebase';

const TEN_COLLECTION = 'tien_do_du_an' as const;
const GIOI_HAN_MAC_DINH = 100;

export interface DieuKienLocTienDoDuAn {
  du_an_id?: string | null;
  trang_thai_hanh_dong?: 'tat_ca' | TienDoDuAn['trang_thai_hanh_dong'] | null;
  trang_thai_du_lieu?: 'tat_ca' | 'hoat_dong' | 'da_xoa' | null;
  deadline_tu_ngay?: string | null;
  deadline_den_ngay?: string | null;
}

export interface TaoMoiTienDoDuAnDTO {
  du_an_id: string;
  tinh_hinh_hien_tai: string;
  hanh_dong_tiep_theo?: string | null;
  deadline_hanh_dong?: string | null;
  link_tai_lieu?: string | null;
  ten_tai_lieu?: string | null;
  trang_thai_hanh_dong?: TienDoDuAn['trang_thai_hanh_dong'];
  nguoi_tao_id?: string | null;
  loai_nhat_ky?: 'khach_hang' | 'noi_bo' | null;
}

export interface CapNhatTienDoDuAnDTO {
  tinh_hinh_hien_tai?: string;
  hanh_dong_tiep_theo?: string | null;
  deadline_hanh_dong?: string | null;
  link_tai_lieu?: string | null;
  ten_tai_lieu?: string | null;
  ket_qua_thuc_hien?: string | null;
  trang_thai_hanh_dong?: TienDoDuAn['trang_thai_hanh_dong'];
  nguoi_hoan_thanh_id?: string | null;
  ngay_hoan_thanh?: string | null;
  trang_thai_du_lieu?: 'hoat_dong' | 'da_xoa';
  y_kien_chi_dao?: string | null;
  nguoi_chi_dao_id?: string | null;
  ten_nguoi_chi_dao?: string | null;
  chuc_vu_nguoi_chi_dao?: string | null;
  ngay_chi_dao?: string | null;
  ngay_chinh_sua_gan_nhat?: string | null;
  loai_nhat_ky?: 'khach_hang' | 'noi_bo' | null;
}

type RawBanGhiTDDA = Omit<TienDoDuAn, 'id'>;

const chuyenDoiDocThanhDoiTuong = (
  id: string,
  raw: DocumentData | RawBanGhiTDDA | undefined | null
): TienDoDuAn => {
  const r = (raw ?? {}) as Partial<RawBanGhiTDDA>;
  const today = new Date().toISOString();
  return {
    id,
    du_an_id: (r.du_an_id as string) ?? '',
    tinh_hinh_hien_tai: (r.tinh_hinh_hien_tai as string) ?? '',
    hanh_dong_tiep_theo: (r.hanh_dong_tiep_theo as string | null) ?? null,
    deadline_hanh_dong: (r.deadline_hanh_dong as string | null) ?? null,
    link_tai_lieu: (r.link_tai_lieu as string | null) ?? null,
    ten_tai_lieu: (r.ten_tai_lieu as string | null) ?? null,
    ket_qua_thuc_hien: (r.ket_qua_thuc_hien as string | null) ?? null,
    trang_thai_hanh_dong:
      (r.trang_thai_hanh_dong as TienDoDuAn['trang_thai_hanh_dong']) ?? 'dang_cho',
    nguoi_tao_id: (r.nguoi_tao_id as string | null) ?? null,
    nguoi_hoan_thanh_id: (r.nguoi_hoan_thanh_id as string | null) ?? null,
    ngay_tao: (r.ngay_tao as string) ?? today,
    ngay_cap_nhat: (r.ngay_cap_nhat as string) ?? today,
    ngay_hoan_thanh: (r.ngay_hoan_thanh as string | null) ?? null,
    trang_thai_du_lieu: (r.trang_thai_du_lieu as TienDoDuAn['trang_thai_du_lieu']) ?? 'hoat_dong',
    y_kien_chi_dao: (r.y_kien_chi_dao as string | null) ?? null,
    nguoi_chi_dao_id: (r.nguoi_chi_dao_id as string | null) ?? null,
    ten_nguoi_chi_dao: (r.ten_nguoi_chi_dao as string | null) ?? null,
    chuc_vu_nguoi_chi_dao: (r.chuc_vu_nguoi_chi_dao as string | null) ?? null,
    ngay_chi_dao: (r.ngay_chi_dao as string | null) ?? null,
    ngay_chinh_sua_gan_nhat: (r.ngay_chinh_sua_gan_nhat as string | null) ?? null,
    lich_gap_kh_id: ((r as any).lich_gap_kh_id as string | null) ?? null,
    loai_nhat_ky: ((r as any).loai_nhat_ky as 'khach_hang' | 'noi_bo' | null) ?? null
  };
};

const sapXepVaLocThem = (mang: TienDoDuAn[], loc?: DieuKienLocTienDoDuAn): TienDoDuAn[] => {
  return mang.filter((td) => {
    if (loc?.deadline_tu_ngay) {
      if (!td.deadline_hanh_dong) return false;
      if (td.deadline_hanh_dong < loc.deadline_tu_ngay) return false;
    }
    if (loc?.deadline_den_ngay) {
      if (!td.deadline_hanh_dong) return false;
      if (td.deadline_hanh_dong > loc.deadline_den_ngay + 'T23:59:59.999Z') return false;
    }
    return true;
  });
};

export const danhSachTienDoDuAn = async (
  loc?: DieuKienLocTienDoDuAn
): Promise<{ mang: TienDoDuAn[]; tong_so?: number }> => {
  const mangRangBuoc: QueryConstraint[] = [limit(GIOI_HAN_MAC_DINH)];
  if (loc?.du_an_id) {
    mangRangBuoc.unshift(where('du_an_id', '==', loc.du_an_id));
  }
  if (loc?.trang_thai_hanh_dong && loc.trang_thai_hanh_dong !== 'tat_ca') {
    mangRangBuoc.unshift(where('trang_thai_hanh_dong', '==', loc.trang_thai_hanh_dong));
  }
  const ttDuLieu =
    loc?.trang_thai_du_lieu && loc.trang_thai_du_lieu !== 'tat_ca'
      ? loc.trang_thai_du_lieu
      : 'hoat_dong';
  mangRangBuoc.unshift(where('trang_thai_du_lieu', '==', ttDuLieu));

  try {
    const q = query(thamChieuCollection(TEN_COLLECTION), ...mangRangBuoc);
    const snapshot = await getDocs(q);
    const resultsRaw: TienDoDuAn[] = [];
    for (const d of snapshot.docs) {
      resultsRaw.push(chuyenDoiDocThanhDoiTuong(d.id, d.data()));
    }
    resultsRaw.sort((a, b) => b.ngay_tao.localeCompare(a.ngay_tao));
    return { mang: sapXepVaLocThem(resultsRaw, loc), tong_so: snapshot.size };
  } catch (err) {
    console.warn('[dich_vu_tien_do_du_an] danhSachTienDoDuAn catch:', err);
    return { mang: [], tong_so: 0 };
  }
};

export const layChiTietTienDoDuAn = async (id: string): Promise<TienDoDuAn | null> => {
  const snap = await getDoc(thamChieuBanGhi(TEN_COLLECTION, id));
  if (!snap.exists()) return null;
  return chuyenDoiDocThanhDoiTuong(snap.id, snap.data());
};

export const taoTienDoDuAnMoi = async (
  dto: TaoMoiTienDoDuAnDTO,
  tenDuAn?: string | null
): Promise<TienDoDuAn | null> => {
  const today = new Date().toISOString();
  const linkGoc = (dto.link_tai_lieu ?? '').trim();
  const duLieu: RawBanGhiTDDA = {
    du_an_id: dto.du_an_id,
    tinh_hinh_hien_tai: dto.tinh_hinh_hien_tai.trim(),
    hanh_dong_tiep_theo: dto.hanh_dong_tiep_theo ? dto.hanh_dong_tiep_theo.trim() : null,
    deadline_hanh_dong: dto.deadline_hanh_dong ?? null,
    link_tai_lieu: linkGoc || null,
    ten_tai_lieu: dto.ten_tai_lieu ? dto.ten_tai_lieu.trim() : null,
    ket_qua_thuc_hien: null,
    trang_thai_hanh_dong: dto.trang_thai_hanh_dong ?? 'dang_thuc_hien',
    nguoi_tao_id: dto.nguoi_tao_id ?? null,
    nguoi_hoan_thanh_id: null,
    ngay_tao: today,
    ngay_cap_nhat: today,
    ngay_hoan_thanh: null,
    trang_thai_du_lieu: 'hoat_dong',
    y_kien_chi_dao: null,
    nguoi_chi_dao_id: null,
    ten_nguoi_chi_dao: null,
    chuc_vu_nguoi_chi_dao: null,
    ngay_chi_dao: null,
    ngay_chinh_sua_gan_nhat: null,
    loai_nhat_ky: dto.loai_nhat_ky ?? 'khach_hang'
  };
  const snap = await addDoc(thamChieuCollection(TEN_COLLECTION), duLieu as any);
  const ketQua = chuyenDoiDocThanhDoiTuong(snap.id, duLieu);
  try {
    const noiDungNK = [
      `[Tiến độ dự án] ${tenDuAn ? `Dự án "${tenDuAn}"` : 'Dự án'}`,
      `• Tình hình HT: ${duLieu.tinh_hinh_hien_tai.slice(0, 120)}`,
      duLieu.hanh_dong_tiep_theo ? `• Hành động TT: ${duLieu.hanh_dong_tiep_theo.slice(0, 120)}` : '',
      duLieu.deadline_hanh_dong ? `• Deadline: ${duLieu.deadline_hanh_dong}` : '',
      duLieu.link_tai_lieu ? `• Link tài liệu: ${duLieu.link_tai_lieu.slice(0, 120)}` : ''
    ]
      .filter(Boolean)
      .join('\n');
    await ghiNhatKyHoatDong(
      dto.nguoi_tao_id,
      'ho_so_du_an',
      'tao',
      dto.du_an_id,
      noiDungNK
    );
  } catch {}
  return ketQua;
};

export const capNhatTienDoDuAn = async (
  id: string,
  dto: CapNhatTienDoDuAnDTO,
  meta?: { nguoi_thuc_hien_id?: string | null; du_an_id?: string | null; ten_du_an?: string | null }
): Promise<TienDoDuAn | null> => {
  const hienTai = await layChiTietTienDoDuAn(id);
  if (!hienTai) return null;
  const today = new Date().toISOString();
  const duLieuCapNhat: Partial<RawBanGhiTDDA> = {
    ngay_cap_nhat: today
  };
  if (typeof dto.tinh_hinh_hien_tai === 'string')
    duLieuCapNhat.tinh_hinh_hien_tai = dto.tinh_hinh_hien_tai.trim();
  if (typeof dto.hanh_dong_tiep_theo === 'string')
    duLieuCapNhat.hanh_dong_tiep_theo = dto.hanh_dong_tiep_theo.trim();
  if (dto.hanh_dong_tiep_theo === null) duLieuCapNhat.hanh_dong_tiep_theo = null;
  if (dto.deadline_hanh_dong !== undefined)
    duLieuCapNhat.deadline_hanh_dong = dto.deadline_hanh_dong;
  if (typeof dto.link_tai_lieu === 'string') {
    duLieuCapNhat.link_tai_lieu = dto.link_tai_lieu.trim() || null;
  }
  if (dto.link_tai_lieu === null) duLieuCapNhat.link_tai_lieu = null;
  if (dto.ten_tai_lieu !== undefined) duLieuCapNhat.ten_tai_lieu = dto.ten_tai_lieu;
  if (dto.ket_qua_thuc_hien !== undefined) duLieuCapNhat.ket_qua_thuc_hien = dto.ket_qua_thuc_hien;
  if (dto.trang_thai_hanh_dong) duLieuCapNhat.trang_thai_hanh_dong = dto.trang_thai_hanh_dong;
  if (dto.nguoi_hoan_thanh_id !== undefined)
    duLieuCapNhat.nguoi_hoan_thanh_id = dto.nguoi_hoan_thanh_id;
  if (dto.ngay_hoan_thanh !== undefined) duLieuCapNhat.ngay_hoan_thanh = dto.ngay_hoan_thanh;
  if (dto.trang_thai_du_lieu) duLieuCapNhat.trang_thai_du_lieu = dto.trang_thai_du_lieu;
  if (dto.y_kien_chi_dao !== undefined) duLieuCapNhat.y_kien_chi_dao = dto.y_kien_chi_dao;
  if (dto.nguoi_chi_dao_id !== undefined) duLieuCapNhat.nguoi_chi_dao_id = dto.nguoi_chi_dao_id;
  if (dto.ten_nguoi_chi_dao !== undefined) duLieuCapNhat.ten_nguoi_chi_dao = dto.ten_nguoi_chi_dao;
  if (dto.chuc_vu_nguoi_chi_dao !== undefined) duLieuCapNhat.chuc_vu_nguoi_chi_dao = dto.chuc_vu_nguoi_chi_dao;
  if (dto.ngay_chi_dao !== undefined) duLieuCapNhat.ngay_chi_dao = dto.ngay_chi_dao;
  if (dto.ngay_chinh_sua_gan_nhat !== undefined) duLieuCapNhat.ngay_chinh_sua_gan_nhat = dto.ngay_chinh_sua_gan_nhat;

  await setDoc(thamChieuBanGhi(TEN_COLLECTION, id), duLieuCapNhat as any, { merge: true });
  const ketQua = await layChiTietTienDoDuAn(id);
  try {
    const laHoanThanh =
      dto.trang_thai_hanh_dong === 'da_hoan_thanh' &&
      hienTai.trang_thai_hanh_dong !== 'da_hoan_thanh';
    const nkdId = meta?.nguoi_thuc_hien_id ?? hienTai.nguoi_tao_id ?? null;
    const banGhiId = meta?.du_an_id ?? hienTai.du_an_id ?? null;
    if (laHoanThanh) {
      const noiDungNK = [
        `[Hoàn thành hành động] ${meta?.ten_du_an ? `Dự án "${meta.ten_du_an}"` : 'Dự án'}`,
        hienTai.hanh_dong_tiep_theo ? `• Hành động: ${hienTai.hanh_dong_tiep_theo.slice(0, 120)}` : '',
        dto.ket_qua_thuc_hien ? `• Kết quả: ${dto.ket_qua_thuc_hien.slice(0, 160)}` : ''
      ]
        .filter(Boolean)
        .join('\n');
      await ghiNhatKyHoatDong(nkdId, 'ho_so_du_an', 'sua', banGhiId, noiDungNK);
    } else if (dto.trang_thai_du_lieu !== 'da_xoa') {
      const noiDungNK = [
        `[Cập nhật tiến độ] ${meta?.ten_du_an ? `Dự án "${meta.ten_du_an}"` : 'Dự án'}`
      ]
        .filter(Boolean)
        .join('\n');
      await ghiNhatKyHoatDong(nkdId, 'ho_so_du_an', 'sua', banGhiId, noiDungNK);
    } else if (dto.trang_thai_du_lieu === 'da_xoa') {
      await ghiNhatKyHoatDong(
        nkdId,
        'ho_so_du_an',
        'xoa',
        banGhiId,
        `Xóa tiến độ dự án: ${(hienTai.hanh_dong_tiep_theo ?? hienTai.tinh_hinh_hien_tai).slice(0, 100)}`
      );
    }
  } catch {}
  return ketQua;
};

export const xoaMemTienDoDuAn = async (
  id: string,
  meta?: { nguoi_thuc_hien_id?: string | null; du_an_id?: string | null; ten_du_an?: string | null }
): Promise<boolean> => {
  const kq = await capNhatTienDoDuAn(id, { trang_thai_du_lieu: 'da_xoa' }, meta);
  return !!kq;
};

export const langNgheDSTienDoDuAn = (
  onData: (mang: TienDoDuAn[]) => void,
  loc?: DieuKienLocTienDoDuAn
) => {
  const mangRangBuoc: QueryConstraint[] = [limit(GIOI_HAN_MAC_DINH)];
  if (loc?.du_an_id) mangRangBuoc.unshift(where('du_an_id', '==', loc.du_an_id));
  const ttDuLieu =
    loc?.trang_thai_du_lieu && loc.trang_thai_du_lieu !== 'tat_ca'
      ? loc.trang_thai_du_lieu
      : 'hoat_dong';
  mangRangBuoc.unshift(where('trang_thai_du_lieu', '==', ttDuLieu));
  const q = query(thamChieuCollection(TEN_COLLECTION), ...mangRangBuoc);
  const huyLangNghe = onSnapshot(q, (snap) => {
    const mang: TienDoDuAn[] = [];
    for (const d of snap.docs) mang.push(chuyenDoiDocThanhDoiTuong(d.id, d.data()));
    mang.sort((a, b) => b.ngay_tao.localeCompare(a.ngay_tao));
    onData(sapXepVaLocThem(mang, loc));
  });
  return huyLangNghe;
};

/**
 * Đồng bộ kết quả Lịch làm việc (công tác hoặc văn phòng) sang Tiến độ / Nhật ký làm việc với KH trong Hồ sơ Dự án
 * Bản ghi Tiến độ được định danh duy nhất theo mã: `td_lich_${lich.id}` (Idempotent / Upsert)
 */
export const dongBoLichSangTienDoDuAn = async (params: {
  lich: LichGapKH;
  nguoiThucHienId?: string | null;
}): Promise<TienDoDuAn | null> => {
  const { lich, nguoiThucHienId } = params;
  if (!lich || !lich.id) return null;

  const docId = `td_lich_${lich.id}`;
  const now = new Date().toISOString();

  const coKetQua = Boolean(lich.ket_qua && lich.ket_qua.trim());
  const daXong = lich.trang_thai === 'da_hoan_thanh';
  const biHuyHoacXoa = Boolean(lich.da_xoa || lich.trang_thai === 'huy');

  // Nếu không gắn dự án, hoặc bị xóa/hủy, hoặc không có kết quả và chưa hoàn thành:
  // Thu hồi / ẩn bản ghi tiến độ tương ứng
  if (!lich.du_an_id || biHuyHoacXoa || (!coKetQua && !daXong)) {
    try {
      const snap = await getDoc(thamChieuBanGhi(TEN_COLLECTION, docId));
      if (snap.exists() && snap.data()?.trang_thai_du_lieu !== 'da_xoa') {
        await setDoc(
          thamChieuBanGhi(TEN_COLLECTION, docId),
          {
            trang_thai_du_lieu: 'da_xoa',
            ngay_cap_nhat: now
          },
          { merge: true }
        );
      }
    } catch (e) {
      console.warn('[dongBoLichSangTienDoDuAn] Lỗi gỡ tiến độ cũ:', e);
    }
    return null;
  }

  // Chuẩn hóa định dạng hiển thị
  const ngayFmt = formatNgay(lich.ngay) || lich.ngay || '';
  const nhanLoai = lich.loai_lich === 'van_phong' ? 'Tác nghiệp VP' : 'Lịch công tác';
  const tieuDe = (lich.tieu_de || lich.ten_khach_hang || '').trim();
  const kqText = (lich.ket_qua || '').trim();

  let noiDung = `[${nhanLoai} - ${ngayFmt}]: ${tieuDe}`;
  if (kqText) {
    noiDung += ` — Kết quả: ${kqText}`;
  }

  const userId =
    lich.nguoi_phu_trach_id ||
    lich.nguoi_tao_id ||
    nguoiThucHienId ||
    null;

  let ngayTao = now;
  try {
    const snap = await getDoc(thamChieuBanGhi(TEN_COLLECTION, docId));
    if (snap.exists()) {
      const cu = snap.data();
      if (cu.ngay_tao) ngayTao = cu.ngay_tao;
    }
  } catch {}

  const duLieu: RawBanGhiTDDA & { lich_gap_kh_id: string } = {
    du_an_id: lich.du_an_id,
    tinh_hinh_hien_tai: noiDung,
    hanh_dong_tiep_theo: null,
    deadline_hanh_dong: null,
    link_tai_lieu: null,
    ten_tai_lieu: null,
    ket_qua_thuc_hien: kqText || null,
    trang_thai_hanh_dong: 'da_hoan_thanh',
    nguoi_tao_id: userId,
    nguoi_hoan_thanh_id: userId,
    ngay_tao: ngayTao,
    ngay_cap_nhat: now,
    ngay_hoan_thanh: lich.ngay ? `${lich.ngay}T18:00:00.000Z` : now,
    trang_thai_du_lieu: 'hoat_dong',
    y_kien_chi_dao: null,
    nguoi_chi_dao_id: null,
    ten_nguoi_chi_dao: null,
    chuc_vu_nguoi_chi_dao: null,
    ngay_chi_dao: null,
    ngay_chinh_sua_gan_nhat: null,
    lich_gap_kh_id: lich.id,
    loai_nhat_ky: lich.loai_viec_vp === 'hop_noi_bo' ? 'noi_bo' : 'khach_hang'
  };

  try {
    await setDoc(thamChieuBanGhi(TEN_COLLECTION, docId), duLieu, { merge: true });
    return chuyenDoiDocThanhDoiTuong(docId, duLieu);
  } catch (err) {
    console.error('[dongBoLichSangTienDoDuAn] Lỗi lưu tiến độ:', err);
    return null;
  }
};

export const xoaDongBoLichSangTienDoDuAn = async (
  lichId: string,
  nguoiXoaId?: string | null
): Promise<void> => {
  if (!lichId) return;
  const docId = `td_lich_${lichId}`;
  try {
    const snap = await getDoc(thamChieuBanGhi(TEN_COLLECTION, docId));
    if (snap.exists()) {
      await setDoc(
        thamChieuBanGhi(TEN_COLLECTION, docId),
        {
          trang_thai_du_lieu: 'da_xoa',
          ngay_cap_nhat: new Date().toISOString()
        },
        { merge: true }
      );
    }
  } catch (err) {
    console.warn('[xoaDongBoLichSangTienDoDuAn] Lỗi xóa tiến độ liên kết:', err);
  }
};


/**
 * Lấy toàn bộ lịch sử tiến độ của danh sách dự án (chia batch 30 ID để không bị giới hạn limit toàn cục).
 */
export const danhSachTienDoTheoDanhSachDuAn = async (
  duAnIds: string[]
): Promise<TienDoDuAn[]> => {
  const ids = Array.from(new Set(duAnIds.filter(Boolean)));
  if (ids.length === 0) return [];

  const ketQua: TienDoDuAn[] = [];
  const BATCH_SIZE = 30;
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunk = ids.slice(i, i + BATCH_SIZE);
    try {
      const q = query(
        thamChieuCollection(TEN_COLLECTION),
        where('du_an_id', 'in', chunk)
      );
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        const td = chuyenDoiDocThanhDoiTuong(d.id, d.data());
        if (td.trang_thai_du_lieu !== 'da_xoa') {
          ketQua.push(td);
        }
      }
    } catch (err) {
      console.warn('[danhSachTienDoTheoDanhSachDuAn] Lỗi batch:', err);
    }
  }
  return ketQua;
};

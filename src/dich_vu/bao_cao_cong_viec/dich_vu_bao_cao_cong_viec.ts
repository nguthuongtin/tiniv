'use client';

import {
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  orderBy,
  limit,
  type QueryConstraint,
  type DocumentData,
  onSnapshot
} from 'firebase/firestore';
import type { BaoCaoCongViec, ChiTietBaoCaoCongViec } from '../../thu_vien/types/bao_cao_cong_viec';
import type { NhanSu } from '../../thu_vien/types/nhan_su';
import {
  thamChieuCollection,
  thamChieuBanGhi,
  ghiNhatKyHoatDong,
  firebaseAuth
} from '../../thu_vien/firebase/client_firebase';

const TEN_COLLECTION = 'bao_cao_cong_viec' as const;
const GIOI_HAN_MAC_DINH = 2000;

export interface DieuKienLocBaoCaoCongViec {
  tuKhoa?: string | null;
  nhan_vien_id?: string | null;
  du_an_id?: string | null;
  chi_nhanh_id?: string | null;
  phong_ban_id?: string | null;
  trang_thai_du_lieu?: 'tat_ca' | 'hoat_dong' | 'da_xoa' | null;
  ngay_bao_cao_tu_ngay?: string | null;
  ngay_bao_cao_den_ngay?: string | null;
  ngay_tao_tu_ngay?: string | null;
  ngay_tao_den_ngay?: string | null;
}

export interface TaoMoiBaoCaoCongViecDTO {
  ngay_bao_cao: string;
  nhan_vien_id?: string | null;
  chi_nhanh_id?: string | null;
  phong_ban_id?: string | null;
  danh_sach_chi_tiet: ChiTietBaoCaoCongViec[];
  kho_khan?: string | null;
  trang_thai?: 'tam_luu' | 'da_gui';
  trang_thai_du_lieu?: 'hoat_dong' | 'da_xoa';
}

export interface CapNhatBaoCaoCongViecDTO {
  ngay_bao_cao?: string;
  chi_nhanh_id?: string | null;
  phong_ban_id?: string | null;
  danh_sach_chi_tiet?: ChiTietBaoCaoCongViec[];
  kho_khan?: string | null;
  trang_thai?: 'tam_luu' | 'da_gui';
  trang_thai_du_lieu?: 'hoat_dong' | 'da_xoa';
}

type RawBanGhiBCCV = Omit<BaoCaoCongViec, 'id'>;

const hopNhatVaChuanHoaChiTiet = (
  danh_sach_chi_tiet: ChiTietBaoCaoCongViec[] | null | undefined,
  du_an_id_legacy: string | null | undefined,
  noi_dung_thuc_hien_legacy: string | null | undefined
): ChiTietBaoCaoCongViec[] => {
  if (danh_sach_chi_tiet && Array.isArray(danh_sach_chi_tiet) && danh_sach_chi_tiet.length > 0) {
    return danh_sach_chi_tiet.filter((ct) => ct && typeof ct.noi_dung === 'string' && ct.noi_dung.trim().length > 0);
  }
  if (noi_dung_thuc_hien_legacy && String(noi_dung_thuc_hien_legacy).trim().length > 0) {
    return [
      {
        du_an_id: (du_an_id_legacy as any) ?? null,
        noi_dung: String(noi_dung_thuc_hien_legacy)
      }
    ];
  }
  return [];
};

const chuyenDoiDocThanhDoiTuong = (
  id: string,
  raw: DocumentData | RawBanGhiBCCV | undefined | null
): BaoCaoCongViec => {
  const r = (raw ?? {}) as Partial<RawBanGhiBCCV>;
  const today = new Date().toISOString();
  const homNay = today.split('T')[0];

  const danhSachChiTietHopNhat = hopNhatVaChuanHoaChiTiet(
    r.danh_sach_chi_tiet,
    r.du_an_id,
    r.noi_dung_thuc_hien
  );

  return {
    id,
    ngay_bao_cao: (r.ngay_bao_cao as string) ?? homNay,
    nhan_vien_id: (r.nhan_vien_id as string) ?? '',
    chi_nhanh_id: (r.chi_nhanh_id as string | null) ?? null,
    phong_ban_id: (r.phong_ban_id as string | null) ?? null,

    danh_sach_chi_tiet: danhSachChiTietHopNhat,

    du_an_id: (r.du_an_id as string | null) ?? null,
    cong_viec_id: (r.cong_viec_id as string | null) ?? null,
    noi_dung_thuc_hien: (r.noi_dung_thuc_hien as string | null) ?? null,
    ke_hoach_ngay_mai: (r.ke_hoach_ngay_mai as string | null) ?? null,

    kho_khan: (r.kho_khan as string | null) ?? null,
    trang_thai: (r.trang_thai as BaoCaoCongViec['trang_thai']) ?? 'da_gui',
    nguoi_tao_id: (r.nguoi_tao_id as string | null) ?? null,
    ngay_tao: (r.ngay_tao as string) ?? today,
    ngay_cap_nhat: (r.ngay_cap_nhat as string) ?? today,
    trang_thai_du_lieu: (r.trang_thai_du_lieu as BaoCaoCongViec['trang_thai_du_lieu']) ?? 'hoat_dong'
  };
};

const kiemTraBaoCaoCoChuaDuAnId = (bccv: BaoCaoCongViec, duAnId: string): boolean => {
  if (bccv.du_an_id === duAnId) return true;
  if (bccv.danh_sach_chi_tiet && Array.isArray(bccv.danh_sach_chi_tiet)) {
    return bccv.danh_sach_chi_tiet.some((ct) => ct.du_an_id === duAnId);
  }
  return false;
};

const timKiemTrongNoiDungBaoCao = (bccv: BaoCaoCongViec, tuKhoaLower: string): boolean => {
  if ((bccv.noi_dung_thuc_hien ?? '').toLowerCase().includes(tuKhoaLower)) return true;
  if ((bccv.kho_khan ?? '').toLowerCase().includes(tuKhoaLower)) return true;
  if (bccv.danh_sach_chi_tiet && Array.isArray(bccv.danh_sach_chi_tiet)) {
    for (const ct of bccv.danh_sach_chi_tiet) {
      if ((ct.noi_dung ?? '').toLowerCase().includes(tuKhoaLower)) return true;
    }
  }
  return false;
};

const sapXepVaLocThem = (mang: BaoCaoCongViec[], loc?: DieuKienLocBaoCaoCongViec): BaoCaoCongViec[] => {
  const tuKhoaLower = loc?.tuKhoa?.trim().toLowerCase() ?? '';
  const ttDuLieu = loc?.trang_thai_du_lieu;
  return mang.filter((bccv) => {
    if (ttDuLieu && ttDuLieu !== 'tat_ca' && bccv.trang_thai_du_lieu !== ttDuLieu) {
      return false;
    }
    if (tuKhoaLower) {
      const khop = timKiemTrongNoiDungBaoCao(bccv, tuKhoaLower);
      if (!khop) return false;
    }
    if (loc?.nhan_vien_id && bccv.nhan_vien_id !== loc.nhan_vien_id) return false;
    if (loc?.du_an_id && !kiemTraBaoCaoCoChuaDuAnId(bccv, loc.du_an_id)) {
      return false;
    }
    if (loc?.chi_nhanh_id && bccv.chi_nhanh_id !== loc.chi_nhanh_id) return false;
    if (loc?.phong_ban_id && bccv.phong_ban_id !== loc.phong_ban_id) return false;
    if (loc?.ngay_bao_cao_tu_ngay && bccv.ngay_bao_cao < loc.ngay_bao_cao_tu_ngay) return false;
    if (loc?.ngay_bao_cao_den_ngay && bccv.ngay_bao_cao > loc.ngay_bao_cao_den_ngay) return false;
    if (loc?.ngay_tao_tu_ngay && bccv.ngay_tao < loc.ngay_tao_tu_ngay) return false;
    if (loc?.ngay_tao_den_ngay && bccv.ngay_tao > loc.ngay_tao_den_ngay + 'T23:59:59.999Z') return false;
    return true;
  });
};

const chuanHoaChiTietTruocKhiLuu = (
  ds: ChiTietBaoCaoCongViec[] | undefined | null
): ChiTietBaoCaoCongViec[] => {
  if (!ds || !Array.isArray(ds)) return [];
  return ds
    .map((ct) => ({
      du_an_id: ct?.du_an_id ?? null,
      noi_dung: String(ct?.noi_dung ?? '').trim()
    }))
    .filter((ct) => ct.noi_dung.length > 0);
};

const layDuAnIdDauTien = (ds: ChiTietBaoCaoCongViec[] | null | undefined): string | null => {
  if (!ds || !Array.isArray(ds) || ds.length === 0) return null;
  const dauTienCoDuAn = ds.find((ct) => ct.du_an_id);
  return dauTienCoDuAn?.du_an_id ?? null;
};

const layNoiDungDauTien = (ds: ChiTietBaoCaoCongViec[] | null | undefined): string | null => {
  if (!ds || !Array.isArray(ds) || ds.length === 0) return null;
  return ds[0]?.noi_dung ?? null;
};

const taoRangBuocTruyVan = (loc?: DieuKienLocBaoCaoCongViec, coOrderBy = true): QueryConstraint[] => {
  const ttDuLieu = loc?.trang_thai_du_lieu && loc.trang_thai_du_lieu !== 'tat_ca'
    ? loc.trang_thai_du_lieu
    : 'hoat_dong';

  if (!coOrderBy) {
    const rb: QueryConstraint[] = [where('trang_thai_du_lieu', '==', ttDuLieu)];
    if (loc?.nhan_vien_id) rb.push(where('nhan_vien_id', '==', loc.nhan_vien_id));
    if (loc?.chi_nhanh_id) rb.push(where('chi_nhanh_id', '==', loc.chi_nhanh_id));
    if (loc?.phong_ban_id) rb.push(where('phong_ban_id', '==', loc.phong_ban_id));
    rb.push(limit(GIOI_HAN_MAC_DINH));
    return rb;
  }

  // Dùng đúng composite index đã khai báo trong firestore.indexes.json để luôn lấy bản ghi mới nhất
  if (loc?.nhan_vien_id && !loc?.chi_nhanh_id && !loc?.phong_ban_id) {
    return [
      where('nhan_vien_id', '==', loc.nhan_vien_id),
      orderBy('ngay_bao_cao', 'desc'),
      limit(GIOI_HAN_MAC_DINH)
    ];
  }

  if (!loc?.nhan_vien_id && !loc?.chi_nhanh_id && !loc?.phong_ban_id) {
    return [
      where('trang_thai_du_lieu', '==', ttDuLieu),
      orderBy('ngay_bao_cao', 'desc'),
      orderBy('ngay_cap_nhat', 'desc'),
      limit(GIOI_HAN_MAC_DINH)
    ];
  }

  // Trường hợp có chi_nhanh_id hoặc phong_ban_id: chỉ lọc trang_thai_du_lieu + orderBy trên server, lọc phần còn lại ở client
  return [
    where('trang_thai_du_lieu', '==', ttDuLieu),
    orderBy('ngay_bao_cao', 'desc'),
    orderBy('ngay_cap_nhat', 'desc'),
    limit(GIOI_HAN_MAC_DINH)
  ];
};

export const danhSachBaoCaoCongViec = async (
  loc?: DieuKienLocBaoCaoCongViec
): Promise<{ mang: BaoCaoCongViec[]; tong_so?: number }> => {
  try {
    let snap;
    try {
      snap = await getDocs(query(thamChieuCollection(TEN_COLLECTION), ...taoRangBuocTruyVan(loc, true)));
    } catch (indexErr) {
      console.warn('[dich_vu_bao_cao_cong_viec] Fallback truy vấn không orderBy:', indexErr);
      snap = await getDocs(query(thamChieuCollection(TEN_COLLECTION), ...taoRangBuocTruyVan(loc, false)));
    }

    const locChuan: DieuKienLocBaoCaoCongViec = {
      ...loc,
      trang_thai_du_lieu: loc?.trang_thai_du_lieu ?? 'hoat_dong'
    };
    const mangDaLoc = sapXepVaLocThem(
      snap.docs.map((d) => chuyenDoiDocThanhDoiTuong(d.id, d.data())),
      locChuan
    );
    mangDaLoc.sort((a, b) => {
      const cmpNgayBaoCao = (b.ngay_bao_cao ?? '').localeCompare(a.ngay_bao_cao ?? '');
      if (cmpNgayBaoCao !== 0) return cmpNgayBaoCao;
      return (b.ngay_cap_nhat ?? '').localeCompare(a.ngay_cap_nhat ?? '');
    });
    return { mang: mangDaLoc, tong_so: mangDaLoc.length };
  } catch (err) {
    console.warn('[dich_vu_bao_cao_cong_viec] danhSachBaoCaoCongViec catch:', err);
    return { mang: [], tong_so: 0 };
  }
};

export const layChiTietBaoCaoCongViec = async (id: string): Promise<BaoCaoCongViec | null> => {
  const snap = await getDoc(thamChieuBanGhi(TEN_COLLECTION, id));
  if (!snap.exists()) return null;
  return chuyenDoiDocThanhDoiTuong(snap.id, snap.data());
};

const timBaoCaoHoatDongTheoNgay = async (
  ngayBaoCao: string,
  nhanVienId: string,
  loaiTruId?: string
): Promise<string | null> => {
  try {
    // Dùng index (nhan_vien_id ASC, ngay_bao_cao DESC) để luôn kiểm tra các báo cáo gần nhất trước
    let snap;
    try {
      snap = await getDocs(query(
        thamChieuCollection(TEN_COLLECTION),
        where('nhan_vien_id', '==', nhanVienId),
        orderBy('ngay_bao_cao', 'desc'),
        limit(200)
      ));
    } catch {
      snap = await getDocs(query(
        thamChieuCollection(TEN_COLLECTION),
        where('nhan_vien_id', '==', nhanVienId),
        limit(200)
      ));
    }
    for (const d of snap.docs) {
      if (loaiTruId && d.id === loaiTruId) continue;
      const data = d.data();
      if (
        data?.ngay_bao_cao === ngayBaoCao &&
        (!data?.trang_thai_du_lieu || data.trang_thai_du_lieu === 'hoat_dong')
      ) {
        return d.id;
      }
    }
    return null;
  } catch (err) {
    console.warn('[timBaoCaoHoatDongTheoNgay] Lỗi kiểm tra trùng lặp:', err);
    return null;
  }
};

export const kiemTraTrungLapBaoCao = async (
  ngayBaoCao: string,
  nhanVienId: string,
  loaiTruId?: string
): Promise<boolean> => {
  const idTonTai = await timBaoCaoHoatDongTheoNgay(ngayBaoCao, nhanVienId, loaiTruId);
  return Boolean(idTonTai);
};

export const taoBaoCaoCongViecMoi = async (
  dto: TaoMoiBaoCaoCongViecDTO,
  nguoiThucHien: Pick<NhanSu, 'id'> | null | undefined
): Promise<BaoCaoCongViec> => {
  const dsChuanHoa = chuanHoaChiTietTruocKhiLuu(dto.danh_sach_chi_tiet);
  if (dsChuanHoa.length === 0) {
    throw new Error('Vui lòng nhập ít nhất một dòng công việc.');
  }
  if (!dto.ngay_bao_cao) {
    throw new Error('Ngày báo cáo không được để trống.');
  }
  const idNguoiThucHien = nguoiThucHien?.id ?? firebaseAuth.currentUser?.uid ?? null;
  const idNhanVien = dto.nhan_vien_id ?? idNguoiThucHien ?? firebaseAuth.currentUser?.uid;
  if (!idNhanVien) {
    throw new Error('Chưa xác định nhân viên báo cáo.');
  }
  const idTonTai = await timBaoCaoHoatDongTheoNgay(dto.ngay_bao_cao, idNhanVien);
  if (idTonTai) {
    return await capNhatBaoCaoCongViec(
      idTonTai,
      {
        ngay_bao_cao: dto.ngay_bao_cao,
        danh_sach_chi_tiet: dsChuanHoa,
        kho_khan: dto.kho_khan ?? null,
        trang_thai: dto.trang_thai ?? 'da_gui'
      },
      nguoiThucHien
    );
  }
  const now = new Date().toISOString();

  const duLieuRaw: RawBanGhiBCCV = {
    ngay_bao_cao: dto.ngay_bao_cao,
    nhan_vien_id: idNhanVien,
    chi_nhanh_id: dto.chi_nhanh_id ?? null,
    phong_ban_id: dto.phong_ban_id ?? null,

    danh_sach_chi_tiet: dsChuanHoa,

    du_an_id: layDuAnIdDauTien(dsChuanHoa),
    cong_viec_id: null,
    noi_dung_thuc_hien: layNoiDungDauTien(dsChuanHoa),
    ke_hoach_ngay_mai: null,

    kho_khan: dto.kho_khan?.trim() || null,
    trang_thai: dto.trang_thai ?? 'da_gui',
    nguoi_tao_id: idNguoiThucHien,
    ngay_tao: now,
    ngay_cap_nhat: now,
    trang_thai_du_lieu: dto.trang_thai_du_lieu ?? 'hoat_dong'
  };

  let moi: BaoCaoCongViec;
  try {
    const token = await firebaseAuth.currentUser?.getIdToken().catch(() => null);
    const res = await fetch('/api/bao-cao-cong-viec', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(duLieuRaw)
    });
    const kq = await res.json().catch(() => null);
    if (!res.ok || !kq?.ok || !kq?.item) {
      throw new Error(kq?.error || 'API tạo báo cáo thất bại');
    }
    moi = chuyenDoiDocThanhDoiTuong(kq.item.id, kq.item);
  } catch (apiErr) {
    console.warn('[taoBaoCaoCongViecMoi] Fallback client Firestore:', apiErr);
    const thamChieu = await addDoc(thamChieuCollection(TEN_COLLECTION), duLieuRaw as any);
    moi = chuyenDoiDocThanhDoiTuong(thamChieu.id, duLieuRaw);
  }

  await ghiNhatKyHoatDong(
    idNguoiThucHien,
    'bao_cao_cong_viec',
    'tao_moi',
    moi.id,
    `${dto.trang_thai === 'tam_luu' ? 'Tạm lưu' : 'Gửi'} báo cáo công việc ngày ${moi.ngay_bao_cao} (${dsChuanHoa.length} dòng)`
  );
  return moi;
};

export const capNhatBaoCaoCongViec = async (
  id: string,
  dto: CapNhatBaoCaoCongViecDTO,
  nguoiThucHien: Pick<NhanSu, 'id'> | null | undefined
): Promise<BaoCaoCongViec> => {
  const idNguoiThucHien = nguoiThucHien?.id ?? null;
  const hienTai = await layChiTietBaoCaoCongViec(id);
  if (!hienTai) {
    throw new Error('Không tìm thấy báo cáo công việc để cập nhật.');
  }

  if (dto.danh_sach_chi_tiet !== undefined) {
    const dsChuanHoa = chuanHoaChiTietTruocKhiLuu(dto.danh_sach_chi_tiet);
    if (dsChuanHoa.length === 0) {
      throw new Error('Vui lòng nhập ít nhất một dòng công việc.');
    }
  }

  const ngayBCMoi = dto.ngay_bao_cao ?? hienTai.ngay_bao_cao;
  if (ngayBCMoi !== hienTai.ngay_bao_cao) {
    const biTrungLap = await kiemTraTrungLapBaoCao(ngayBCMoi, hienTai.nhan_vien_id, id);
    if (biTrungLap) {
      throw new Error('Đã tồn tại báo cáo công việc cho ngày và nhân viên này.');
    }
  }
  const now = new Date().toISOString();

  const dsMoiChuanHoa = dto.danh_sach_chi_tiet !== undefined
    ? chuanHoaChiTietTruocKhiLuu(dto.danh_sach_chi_tiet)
    : (hienTai.danh_sach_chi_tiet ?? []);

  const duLieuMoi: RawBanGhiBCCV = {
    ...hienTai,
    ngay_bao_cao: ngayBCMoi,
    chi_nhanh_id: dto.chi_nhanh_id !== undefined ? dto.chi_nhanh_id : hienTai.chi_nhanh_id,
    phong_ban_id: dto.phong_ban_id !== undefined ? dto.phong_ban_id : hienTai.phong_ban_id,

    danh_sach_chi_tiet: dsMoiChuanHoa,
    du_an_id: dto.danh_sach_chi_tiet !== undefined ? layDuAnIdDauTien(dsMoiChuanHoa) : hienTai.du_an_id,
    noi_dung_thuc_hien: dto.danh_sach_chi_tiet !== undefined ? layNoiDungDauTien(dsMoiChuanHoa) : hienTai.noi_dung_thuc_hien,
    cong_viec_id: null,
    ke_hoach_ngay_mai: null,

    kho_khan: dto.kho_khan !== undefined
      ? (dto.kho_khan?.trim() || null)
      : hienTai.kho_khan,
    trang_thai: dto.trang_thai !== undefined ? dto.trang_thai : (hienTai.trang_thai ?? 'da_gui'),
    ngay_cap_nhat: now,
    trang_thai_du_lieu: dto.trang_thai_du_lieu ?? hienTai.trang_thai_du_lieu
  };
  let capNhatXong: BaoCaoCongViec;
  try {
    const token = await firebaseAuth.currentUser?.getIdToken().catch(() => null);
    const res = await fetch('/api/bao-cao-cong-viec', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({ id, ...duLieuMoi })
    });
    const kq = await res.json().catch(() => null);
    if (!res.ok || !kq?.ok || !kq?.item) {
      throw new Error(kq?.error || 'API cập nhật báo cáo thất bại');
    }
    capNhatXong = chuyenDoiDocThanhDoiTuong(kq.item.id, kq.item);
  } catch (apiErr) {
    console.warn('[capNhatBaoCaoCongViec] Fallback client Firestore:', apiErr);
    await setDoc(thamChieuBanGhi(TEN_COLLECTION, id), duLieuMoi as any, { merge: true });
    capNhatXong = chuyenDoiDocThanhDoiTuong(id, duLieuMoi);
  }

  await ghiNhatKyHoatDong(
    idNguoiThucHien,
    'bao_cao_cong_viec',
    'cap_nhat',
    id,
    `Cập nhật báo cáo công việc ngày ${duLieuMoi.ngay_bao_cao} (${dsMoiChuanHoa.length} dòng)`
  );
  return capNhatXong;
};

export const xoaMemBaoCaoCongViec = async (
  id: string,
  nguoiThucHien: Pick<NhanSu, 'id'> | null | undefined
): Promise<void> => {
  await capNhatBaoCaoCongViec(
    id,
    { trang_thai_du_lieu: 'da_xoa' },
    nguoiThucHien
  );
  await ghiNhatKyHoatDong(
    nguoiThucHien?.id,
    'bao_cao_cong_viec',
    'xoa_mem',
    id,
    'Xóa mềm báo cáo công việc'
  );
};

export const langNgheThayDoiDanhSachBaoCaoCongViec = (
  callback: (mang: BaoCaoCongViec[]) => void,
  loc?: DieuKienLocBaoCaoCongViec
): (() => void) => {
  const locChuan: DieuKienLocBaoCaoCongViec = {
    ...loc,
    trang_thai_du_lieu: loc?.trang_thai_du_lieu ?? 'hoat_dong'
  };
  const unsub = onSnapshot(
    query(thamChieuCollection(TEN_COLLECTION), ...taoRangBuocTruyVan(loc, true)),
    (snap) => {
      const mang = snap.docs.map((d) => chuyenDoiDocThanhDoiTuong(d.id, d.data()));
      mang.sort((a, b) => {
        const c1 = b.ngay_bao_cao.localeCompare(a.ngay_bao_cao);
        if (c1 !== 0) return c1;
        return b.ngay_cap_nhat.localeCompare(a.ngay_cap_nhat);
      });
      callback(sapXepVaLocThem(mang, locChuan));
    }
  );
  return unsub;
};

'use client';

import { getDoc, setDoc, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { thamChieuBanGhi, firebaseAuth } from '../../thu_vien/firebase/client_firebase';

const TEN_COLLECTION = 'cau_hinh_he_thong' as const;
const ID_DOC_DONG_BO_BAO_CAO = 'dong_bo_bao_cao_ngay';

export interface CauHinhDongBoBaoCaoNgay {
  /** Mặc định bật/tắt tự động lấy kết quả lịch -> báo cáo ngày */
  mac_dinh_bat: boolean;
  /** Trạng thái bật/tắt tự động lấy lịch theo từng nhân sự: { [nhan_vien_id]: boolean } */
  theo_nhan_su: Record<string, boolean>;
  /** Mặc định bật/tắt yêu cầu báo cáo ngày cho nhân sự */
  mac_dinh_can_bao_cao: boolean;
  /** Trạng thái có cần báo cáo ngày hay không theo từng nhân sự: { [nhan_vien_id]: boolean } */
  can_bao_cao_theo_nhan_su: Record<string, boolean>;
  ngay_cap_nhat?: string;
}

const CAU_HINH_MAC_DINH: CauHinhDongBoBaoCaoNgay = {
  mac_dinh_bat: true,
  theo_nhan_su: {},
  mac_dinh_can_bao_cao: true,
  can_bao_cao_theo_nhan_su: {}
};

let cacheTamCauHinh: CauHinhDongBoBaoCaoNgay | null = null;

function locMapBoolean(raw: unknown): Record<string, boolean> {
  const kq: Record<string, boolean> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === 'boolean') {
        kq[k] = v;
      }
    }
  }
  return kq;
}

function chuanHoaCauHinh(data: Record<string, any> | undefined | null): CauHinhDongBoBaoCaoNgay {
  if (!data) {
    return {
      ...CAU_HINH_MAC_DINH,
      theo_nhan_su: {},
      can_bao_cao_theo_nhan_su: {}
    };
  }
  return {
    mac_dinh_bat: typeof data.mac_dinh_bat === 'boolean' ? data.mac_dinh_bat : true,
    theo_nhan_su: locMapBoolean(data.theo_nhan_su),
    mac_dinh_can_bao_cao: typeof data.mac_dinh_can_bao_cao === 'boolean' ? data.mac_dinh_can_bao_cao : true,
    can_bao_cao_theo_nhan_su: locMapBoolean(data.can_bao_cao_theo_nhan_su),
    ngay_cap_nhat: typeof data.ngay_cap_nhat === 'string' ? data.ngay_cap_nhat : undefined
  };
}

export const layCauHinhDongBoBaoCaoNgay = async (
  boQuaCache = false
): Promise<CauHinhDongBoBaoCaoNgay> => {
  if (cacheTamCauHinh && !boQuaCache) return cacheTamCauHinh;
  if (boQuaCache && typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/quan-tri/dong-bo-bao-cao', { cache: 'no-store' });
      const kq = await res.json().catch(() => null);
      if (res.ok && kq?.ok && kq?.cau_hinh) {
        cacheTamCauHinh = chuanHoaCauHinh(kq.cau_hinh);
        return cacheTamCauHinh;
      }
    } catch {
      // Fallback sang client Firestore bên dưới
    }
  }
  try {
    const ref = thamChieuBanGhi(TEN_COLLECTION, ID_DOC_DONG_BO_BAO_CAO);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      cacheTamCauHinh = chuanHoaCauHinh(null);
      return cacheTamCauHinh;
    }
    cacheTamCauHinh = chuanHoaCauHinh(snap.data());
    return cacheTamCauHinh;
  } catch (err) {
    console.warn('[layCauHinhDongBoBaoCaoNgay] Lỗi đọc cấu hình:', err);
    return chuanHoaCauHinh(null);
  }
};

export const capNhatCauHinhDongBoBaoCaoNgay = async (
  duLieu: Partial<CauHinhDongBoBaoCaoNgay>
): Promise<CauHinhDongBoBaoCaoNgay> => {
  const hienTai = await layCauHinhDongBoBaoCaoNgay(true);
  const moi: CauHinhDongBoBaoCaoNgay = {
    mac_dinh_bat:
      typeof duLieu.mac_dinh_bat === 'boolean' ? duLieu.mac_dinh_bat : hienTai.mac_dinh_bat,
    theo_nhan_su:
      duLieu.theo_nhan_su !== undefined ? { ...duLieu.theo_nhan_su } : { ...hienTai.theo_nhan_su },
    mac_dinh_can_bao_cao:
      typeof duLieu.mac_dinh_can_bao_cao === 'boolean'
        ? duLieu.mac_dinh_can_bao_cao
        : hienTai.mac_dinh_can_bao_cao,
    can_bao_cao_theo_nhan_su:
      duLieu.can_bao_cao_theo_nhan_su !== undefined
        ? { ...duLieu.can_bao_cao_theo_nhan_su }
        : { ...hienTai.can_bao_cao_theo_nhan_su },
    ngay_cap_nhat: new Date().toISOString()
  };

  const token = await firebaseAuth.currentUser?.getIdToken().catch(() => null);
  const res = await fetch('/api/quan-tri/dong-bo-bao-cao', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(moi)
  }).catch(() => null);

  if (res) {
    const kq = await res.json().catch(() => null);
    if (!res.ok || !kq?.ok || !kq?.cau_hinh) {
      throw new Error(kq?.error || `Lưu cấu hình thất bại (HTTP ${res.status})`);
    }
    const ch = chuanHoaCauHinh(kq.cau_hinh);
    cacheTamCauHinh = ch;
    return ch;
  }

  // Chỉ fallback client Firestore khi mất kết nối tới API route
  const ref = thamChieuBanGhi(TEN_COLLECTION, ID_DOC_DONG_BO_BAO_CAO);
  await setDoc(ref, moi, { merge: true });
  cacheTamCauHinh = moi;
  return moi;
};

export const kiemTraNhanSuCanBaoCao = (
  nhanVienId: string | null | undefined,
  cauHinh: CauHinhDongBoBaoCaoNgay
): boolean => {
  if (!nhanVienId) return true;
  if (Object.prototype.hasOwnProperty.call(cauHinh.can_bao_cao_theo_nhan_su, nhanVienId)) {
    return cauHinh.can_bao_cao_theo_nhan_su[nhanVienId];
  }
  return cauHinh.mac_dinh_can_bao_cao;
};

export const kiemTraNhanSuBatTuDongLayLichBaoCao = async (
  nhanVienId?: string | null
): Promise<boolean> => {
  if (!nhanVienId) return true;
  const ch = await layCauHinhDongBoBaoCaoNgay(true);
  if (Object.prototype.hasOwnProperty.call(ch.theo_nhan_su, nhanVienId)) {
    return ch.theo_nhan_su[nhanVienId];
  }
  return ch.mac_dinh_bat;
};

export const langNgheCauHinhDongBoBaoCaoNgay = (
  callback: (cauHinh: CauHinhDongBoBaoCaoNgay) => void
): Unsubscribe => {
  const ref = thamChieuBanGhi(TEN_COLLECTION, ID_DOC_DONG_BO_BAO_CAO);
  return onSnapshot(
    ref,
    (snap) => {
      const ch = snap.exists() ? chuanHoaCauHinh(snap.data()) : chuanHoaCauHinh(null);
      cacheTamCauHinh = ch;
      callback(ch);
    },
    () => {
      callback(chuanHoaCauHinh(null));
    }
  );
};

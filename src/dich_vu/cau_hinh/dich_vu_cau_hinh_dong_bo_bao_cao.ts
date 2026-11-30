'use client';

import { getDoc, setDoc, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { thamChieuBanGhi } from '../../thu_vien/firebase/client_firebase';

const TEN_COLLECTION = 'cau_hinh_he_thong' as const;
const ID_DOC_DONG_BO_BAO_CAO = 'dong_bo_bao_cao_ngay';

export interface CauHinhDongBoBaoCaoNgay {
  /** Mặc định bật/tắt cho nhân sự chưa cấu hình riêng */
  mac_dinh_bat: boolean;
  /** Trạng thái bật/tắt theo từng nhân sự: { [nhan_vien_id]: boolean } */
  theo_nhan_su: Record<string, boolean>;
  ngay_cap_nhat?: string;
}

const CAU_HINH_MAC_DINH: CauHinhDongBoBaoCaoNgay = {
  mac_dinh_bat: true,
  theo_nhan_su: {}
};

let cacheTamCauHinh: CauHinhDongBoBaoCaoNgay | null = null;

function chuanHoaCauHinh(data: Record<string, any> | undefined | null): CauHinhDongBoBaoCaoNgay {
  if (!data) return { ...CAU_HINH_MAC_DINH, theo_nhan_su: {} };
  const theoNhanSu: Record<string, boolean> = {};
  if (data.theo_nhan_su && typeof data.theo_nhan_su === 'object') {
    for (const [k, v] of Object.entries(data.theo_nhan_su)) {
      if (typeof v === 'boolean') {
        theoNhanSu[k] = v;
      }
    }
  }
  return {
    mac_dinh_bat: typeof data.mac_dinh_bat === 'boolean' ? data.mac_dinh_bat : true,
    theo_nhan_su: theoNhanSu,
    ngay_cap_nhat: typeof data.ngay_cap_nhat === 'string' ? data.ngay_cap_nhat : undefined
  };
}

export const layCauHinhDongBoBaoCaoNgay = async (
  boQuaCache = false
): Promise<CauHinhDongBoBaoCaoNgay> => {
  if (cacheTamCauHinh && !boQuaCache) return cacheTamCauHinh;
  try {
    const ref = thamChieuBanGhi(TEN_COLLECTION, ID_DOC_DONG_BO_BAO_CAO);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      cacheTamCauHinh = { ...CAU_HINH_MAC_DINH, theo_nhan_su: {} };
      return cacheTamCauHinh;
    }
    cacheTamCauHinh = chuanHoaCauHinh(snap.data());
    return cacheTamCauHinh;
  } catch (err) {
    console.warn('[layCauHinhDongBoBaoCaoNgay] Lỗi đọc cấu hình:', err);
    return { ...CAU_HINH_MAC_DINH, theo_nhan_su: {} };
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
    ngay_cap_nhat: new Date().toISOString()
  };
  const ref = thamChieuBanGhi(TEN_COLLECTION, ID_DOC_DONG_BO_BAO_CAO);
  await setDoc(ref, moi, { merge: true });
  cacheTamCauHinh = moi;
  return moi;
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
      const ch = snap.exists() ? chuanHoaCauHinh(snap.data()) : { ...CAU_HINH_MAC_DINH, theo_nhan_su: {} };
      cacheTamCauHinh = ch;
      callback(ch);
    },
    () => {
      callback({ ...CAU_HINH_MAC_DINH, theo_nhan_su: {} });
    }
  );
};

'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  AlertCircle,
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Phone,
  UserRound,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Sparkles,
  Users,
  Building2,
  Loader2,
  RotateCcw,
  LayoutGrid,
  Columns3,
  ListFilter,
  ListTodo,
  BarChart3,
  CalendarCheck,
  Briefcase,
  Check,
  Trash2,
  Pencil,
  Car,
  X,
  SlidersHorizontal
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import HopYeuCauPhoiHop from '../ke_hoach/hop_yeu_cau_phoi_hop';
import ModalTaoYeuCauPhoiHop from '../ke_hoach/modal_tao_yeu_cau_phoi_hop';
import {
  danhSachYeuCauPhoiHop,
  langNgheYeuCauPhoiHop,
  xoaYeuCauPhoiHop,
  layDanhSachYCDaXoa,
  type YeuCauPhoiHop
} from '../../dich_vu/yeu_cau_phoi_hop/dich_vu_yeu_cau_phoi_hop';
import { danhSachHoSoDuAn } from '../../dich_vu/ho_so_du_an/dich_vu_ho_so_du_an';
import type { HoSoDuAn } from '../../thu_vien/types/du_an';

import { cn } from '../../thu_vien/utils/cn';
import { formatNgay } from '../../thu_vien/utils/format_ngay';
import { rutGonTenNhanVienQuyChuan } from '../../thu_vien/utils/format_ten';
import { useStoreXacThuc } from '../../thu_vien/zustand/store_xac_thuc';
import type {
  LichGapKH,
  TrangThaiLichGap,
  LoaiLichLamViec,
  LoaiViecVanPhong
} from '../../thu_vien/types/lich_gap_kh';
import {
  NHAN_LOAI_VIEC_VAN_PHONG,
  DANH_SACH_TRANG_THAI_LICH_GAP,
  kiemTraLichChuaBaoCao
} from '../../thu_vien/types/lich_gap_kh';
import type { KhachHang, NguoiLienHe } from '../../thu_vien/types/khach_hang';
import type { NhanSu, ChiNhanh } from '../../thu_vien/types/nhan_su';
import {
  danhSachLichGapKH,
  langNgheLichGapKH,
  taoLichGapKHMoi,
  capNhatLichGapKH,
  xoaLichGapKH,
  taoNhanhViecVanPhong,
  type TaoMoiLichGapDTO,
  type CapNhatLichGapDTO
} from '../../dich_vu/lich_gap_kh/dich_vu_lich_gap_kh';
import { danhSachKhachHang } from '../../dich_vu/khach_hang/dich_vu_khach_hang';
import { danhSachNguoiLienHe } from '../../dich_vu/nguoi_lien_he/dich_vu_nguoi_lien_he';
import { danhSachNhanSu } from '../../dich_vu/nhan_su/dich_vu_nhan_su';
import { danhSachChiNhanh } from '../../dich_vu/co_cau_to_chuc/dich_vu_chi_nhanh';
import { duocXemHoSoDuAn, duocXemKhachHang, laQuanLyCapCaoHoacTruongPhong, duocXoaLichCongTac } from '../../thu_vien/phan_quyen/kiem_tra_quyen';
import FormLichGapModal, {
  type GiaTriMacDinhLichGap
} from './form_lich_gap_modal';
import {
  dongBoLichGapSangKeHoachTuanVaBaoCaoNgay,
  dongBoXoaLichGapSangKeHoachTuan,
  dongBoXoaLichGapSangBaoCaoNgay
} from '../../dich_vu/ke_hoach/dich_vu_dong_bo_tac_nghiep';
import {
  dongBoLichSangTienDoDuAn,
  xoaDongBoLichSangTienDoDuAn
} from '../../dich_vu/ho_so_du_an/dich_vu_tien_do_du_an';
import { Bo_Cuc_Trang, Nut, DaiDien, ThanhSoLieu, Ban_Ve, ThanhTabTruot, NutFAB } from '../ui';

type CheDoXem = 'tuan' | 'thang' | 'danh_sach';

export const taoTieuDeLichHienThi = (lich: LichGapKH): {
  tieuDeChinh: string;
  chiTietThem?: string;
  icon: string;
  nhanLoai: string;
} => {
  const laVP = lich.loai_lich === 'van_phong';
  const tenDoiTuong = (lich.ten_khach_hang || '').trim();
  const nd = (lich.noi_dung || lich.tieu_de || '').trim();
  const nlh = (lich.ten_nguoi_lien_he || '').trim();

  if (!laVP) {
    const tenKH = tenDoiTuong && tenDoiTuong !== 'Làm việc tại văn phòng' ? tenDoiTuong : '';
    let tieuDeChinh = 'Công tác di chuyển';
    if (tenKH) {
      tieuDeChinh = `Công tác gặp ${tenKH}`;
    } else if (nd) {
      tieuDeChinh = `Công tác: ${nd}`;
    }
    const chiTietThem =
      tenKH && nd && !nd.toLowerCase().includes(tenKH.toLowerCase())
        ? nd
        : (lich.dia_diem ? `Địa điểm: ${lich.dia_diem}` : undefined);
    return {
      tieuDeChinh,
      chiTietThem: chiTietThem || undefined,
      icon: '🚗',
      nhanLoai: 'Công tác ngoài'
    };
  }

  const loaiVP = lich.loai_viec_vp || 'khac';
  let tienTo = 'Việc VP';
  let icon = '🏢';

  if (loaiVP === 'goi_dien') {
    tienTo = 'Gọi điện';
    icon = '📞';
  } else if (loaiVP === 'gui_bao_gia') {
    tienTo = 'Gửi báo giá';
    icon = '📄';
  } else if (loaiVP === 'soan_hop_dong') {
    tienTo = 'Soạn hợp đồng';
    icon = '📝';
  } else if (loaiVP === 'cham_soc') {
    tienTo = 'Chăm sóc KH';
    icon = '🤝';
  } else if (loaiVP === 'hop_noi_bo') {
    tienTo = 'Họp nội bộ';
    icon = '👥';
  }

  const target = nlh || (tenDoiTuong && tenDoiTuong !== 'Làm việc tại văn phòng' ? tenDoiTuong : '');
  let tieuDeChinh = '';
  if (loaiVP === 'hop_noi_bo') {
    tieuDeChinh = nd ? `Họp nội bộ: ${nd}` : 'Họp nội bộ văn phòng';
  } else if (target) {
    tieuDeChinh = `${tienTo} ${target}`;
  } else if (nd) {
    tieuDeChinh = `${tienTo}: ${nd}`;
  } else {
    tieuDeChinh = tienTo;
  }

  const chiTietThem =
    target && nd && !nd.toLowerCase().includes(target.toLowerCase())
      ? nd
      : undefined;

  return {
    tieuDeChinh,
    chiTietThem,
    icon,
    nhanLoai: NHAN_LOAI_VIEC_VAN_PHONG[loaiVP] || 'Văn phòng'
  };
};


// Bảng màu phân biệt theo nhân viên trên Google Calendar
const BANG_MAU_NHAN_VIEN = [
  {
    bg: 'bg-blue-50/90 hover:bg-blue-100/90',
    border: 'border-blue-200 border-l-4 border-l-blue-600',
    text: 'text-blue-900',
    sub: 'text-blue-700',
    dot: 'bg-blue-600'
  },
  {
    bg: 'bg-emerald-50/90 hover:bg-emerald-100/90',
    border: 'border-emerald-200 border-l-4 border-l-emerald-600',
    text: 'text-emerald-900',
    sub: 'text-emerald-700',
    dot: 'bg-emerald-600'
  },
  {
    bg: 'bg-purple-50/90 hover:bg-purple-100/90',
    border: 'border-purple-200 border-l-4 border-l-purple-600',
    text: 'text-purple-900',
    sub: 'text-purple-700',
    dot: 'bg-purple-600'
  },
  {
    bg: 'bg-amber-50/90 hover:bg-amber-100/90',
    border: 'border-amber-200 border-l-4 border-l-amber-500',
    text: 'text-amber-900',
    sub: 'text-amber-700',
    dot: 'bg-amber-500'
  },
  {
    bg: 'bg-rose-50/90 hover:bg-rose-100/90',
    border: 'border-rose-200 border-l-4 border-l-rose-500',
    text: 'text-rose-900',
    sub: 'text-rose-700',
    dot: 'bg-rose-500'
  },
  {
    bg: 'bg-cyan-50/90 hover:bg-cyan-100/90',
    border: 'border-cyan-200 border-l-4 border-l-cyan-600',
    text: 'text-cyan-900',
    sub: 'text-cyan-700',
    dot: 'bg-cyan-600'
  },
  {
    bg: 'bg-indigo-50/90 hover:bg-indigo-100/90',
    border: 'border-indigo-200 border-l-4 border-l-indigo-600',
    text: 'text-indigo-900',
    sub: 'text-indigo-700',
    dot: 'bg-indigo-600'
  }
];

const layMauTheoNhanVien = (nhanVienId: string) => {
  if (!nhanVienId) return BANG_MAU_NHAN_VIEN[0];
  let hash = 0;
  for (let i = 0; i < nhanVienId.length; i++) {
    hash = nhanVienId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return BANG_MAU_NHAN_VIEN[Math.abs(hash) % BANG_MAU_NHAN_VIEN.length];
};

const chuyenDateSangISO = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const layDanhSach7NgayTrongTuan = (ngayGocISO: string): { iso: string; thu: string; ngayThang: string; laHomNay: boolean }[] => {
  const homNayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const [y, m, d] = ngayGocISO.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const dayOfWeek = date.getDay(); // 0 (CN) -> 6 (T7)
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(y, m - 1, d + diffToMonday);

  // Bỏ ngày Chủ Nhật cho lưới lịch rộng rãi, chỉ làm việc Thứ 2 -> Thứ 7
  const TEN_THU = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return Array.from({ length: 6 }, (_, idx) => {
    const cur = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    const iso = chuyenDateSangISO(cur);
    return {
      iso,
      thu: TEN_THU[idx],
      ngayThang: `${String(cur.getDate()).padStart(2, '0')}/${String(cur.getMonth() + 1).padStart(2, '0')}`,
      laHomNay: iso === homNayISO
    };
  });
};

const layLuoiNgayTrongThang = (ngayGocISO: string): { iso: string; ngaySo: number; trongThang: boolean; laHomNay: boolean }[] => {
  const homNayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const [y, m] = ngayGocISO.split('-').map(Number);
  const dauThang = new Date(y, m - 1, 1);
  const cuoiThang = new Date(y, m, 0);

  const thuDauThang = dauThang.getDay(); // 0..6
  const soNgayTruoc = thuDauThang === 0 ? 6 : thuDauThang - 1;

  const batDau = new Date(y, m - 1, 1 - soNgayTruoc);
  const tongO = soNgayTruoc + cuoiThang.getDate() > 35 ? 42 : 35;

  return Array.from({ length: tongO }, (_, idx) => {
    const cur = new Date(batDau.getFullYear(), batDau.getMonth(), batDau.getDate() + idx);
    const iso = chuyenDateSangISO(cur);
    return {
      iso,
      ngaySo: cur.getDate(),
      trongThang: cur.getMonth() === m - 1,
      laHomNay: iso === homNayISO
    };
  });
};

const CHIEU_CAO_GIO = 72;

const chuyenGioSangPhut = (gio?: string): number => {
  const [h, m] = (gio || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const layPhutHienTai = (): number => {
  const chuoi = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).format(new Date());
  return chuyenGioSangPhut(chuoi);
};

export interface PropsTrangLichCongTac {
  cheDoXemMacDinh?: CheDoXem;
  anThanh3Tab?: boolean;
  tabKhoiTao?: 'lich_lam_viec' | 'yeu_cau_ho_tro';
}

// Helper xác định thông tin hỗ trợ của lịch công tác / làm việc
export const layThongTinHoTroLich = (
  lich: LichGapKH,
  nhanSuDangLoc: string,
  nguoiDungId?: string
) => {
  const chuTriId = lich.nguoi_phu_trach_id;
  const dsThamGia = Array.isArray(lich.nguoi_tham_gia_ids) ? lich.nguoi_tham_gia_ids : [];
  const dsHoTroIds = dsThamGia.filter((id) => id && id !== chuTriId);
  const coNguoiHoTro = dsHoTroIds.length > 0;

  // Đối tượng đang được xét xem lịch
  const doiTuongId = nhanSuDangLoc !== 'tat_ca' ? nhanSuDangLoc : nguoiDungId;

  // Là lịch đi hỗ trợ khi: đối tượng đang xét nằm trong danh sách hỗ trợ và KHÔNG phải người chủ trì
  const laLichDiHoTro = Boolean(
    doiTuongId &&
    doiTuongId !== chuTriId &&
    dsHoTroIds.includes(doiTuongId)
  );

  return {
    chuTriId,
    dsHoTroIds,
    coNguoiHoTro,
    laLichDiHoTro
  };
};

export function NoiDungLichCongTac({
  cheDoXemMacDinh,
  anThanh3Tab = true
}: PropsTrangLichCongTac = {}) {
  const { nguoiDungHienTai } = useStoreXacThuc();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tabChinh, setTabChinh] = useState<'lich_lam_viec' | 'yeu_cau_ho_tro'>('lich_lam_viec');
  const [danhSachYeuCau, setDanhSachYeuCau] = useState<YeuCauPhoiHop[]>([]);
  const [dsHoSoDuAn, setDsHoSoDuAn] = useState<HoSoDuAn[]>([]);
  const [moModalTaoYeuCau, setMoModalTaoYeuCau] = useState(false);
  const [duAnChoYeuCau, setDuAnChoYeuCau] = useState<HoSoDuAn | null>(null);

  useEffect(() => {
    const tabParam = searchParams?.get('tab');
    if (tabParam === 'yeu_cau_ho_tro') {
      setTabChinh('yeu_cau_ho_tro');
    }
    const viewParam = searchParams?.get('view') as CheDoXem | null;
    if (viewParam && ['tuan', 'thang', 'danh_sach'].includes(viewParam)) {
      setCheDoXem(viewParam);
    }
  }, [searchParams]);

  const homNayISO = useMemo(
    () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()),
    []
  );

  // Dữ liệu
  const [dsLich, setDsLich] = useState<LichGapKH[]>([]);
  const [dsKhachHang, setDsKhachHang] = useState<KhachHang[]>([]);
  const [dsNguoiLienHe, setDsNguoiLienHe] = useState<NguoiLienHe[]>([]);
  const [dsNhanSu, setDsNhanSu] = useState<NhanSu[]>([]);
  const [dsChiNhanh, setDsChiNhanh] = useState<ChiNhanh[]>([]);
  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);

  const laQuanLy = useMemo(() => {
    return laQuanLyCapCaoHoacTruongPhong(nguoiDungHienTai);
  }, [nguoiDungHienTai]);

  const soYeuCauCanXuLy = useMemo(() => {
    const ds = laQuanLy
      ? danhSachYeuCau
      : danhSachYeuCau.filter(
          (yc) =>
            yc.nguoi_tao_id === nguoiDungHienTai?.id ||
            yc.nguoi_nhan_id === nguoiDungHienTai?.id ||
            (yc.ten_nguoi_tao &&
              nguoiDungHienTai?.ho_va_ten &&
              yc.ten_nguoi_tao.trim().toLowerCase() === nguoiDungHienTai.ho_va_ten.trim().toLowerCase())
        );
    return ds.filter((yc) => yc.trang_thai !== 'da_hoan_thanh').length;
  }, [danhSachYeuCau, laQuanLy, nguoiDungHienTai]);

  // Modal tạo/sửa lịch
  const [moModal, setMoModal] = useState(false);
  const [lichDangSua, setLichDangSua] = useState<LichGapKH | null>(null);
  const [giaTriMacDinhModal, setGiaTriMacDinhModal] = useState<GiaTriMacDinhLichGap | null>(null);

  // Phân quyền dữ liệu Dự án: Sale nào thì sale đó thấy dự án của mình
  const dsDuAnHieuLuc = useMemo(() => {
    if (!nguoiDungHienTai) return [];
    if (laQuanLy) return dsHoSoDuAn;
    return dsHoSoDuAn.filter((da) => duocXemHoSoDuAn(nguoiDungHienTai, da));
  }, [dsHoSoDuAn, laQuanLy, nguoiDungHienTai]);

  // Phân quyền dữ liệu Khách hàng: Sale nào thì sale đó thấy KH của mình
  const dsKhachHangHieuLuc = useMemo(() => {
    if (!nguoiDungHienTai) return [];
    if (laQuanLy) return dsKhachHang;
    const dsDuAnIdsCuaUser = new Set(
      dsDuAnHieuLuc.map((da) => da.khach_hang_id).filter(Boolean) as string[]
    );
    return dsKhachHang.filter((kh) => {
      if (lichDangSua?.khach_hang_id === kh.id) return true;
      return duocXemKhachHang(nguoiDungHienTai, kh, undefined, dsDuAnIdsCuaUser);
    });
  }, [dsKhachHang, dsDuAnHieuLuc, laQuanLy, lichDangSua, nguoiDungHienTai]);

  // Điều khiển Calendar & Bộ lọc
  const [cheDoXem, setCheDoXem] = useState<CheDoXem>(() => cheDoXemMacDinh || 'tuan');
  const [moBoLocMobile, setMoBoLocMobile] = useState(false);
  const [ngayDangXem, setNgayDangXem] = useState<string>(homNayISO);
  const [ngayChonTrongThang, setNgayChonTrongThang] = useState<string>(homNayISO);
  const [ngayChonTuan, setNgayChonTuan] = useState<string>(homNayISO);
  const [phutHienTai, setPhutHienTai] = useState<number>(() => layPhutHienTai());

  useEffect(() => {
    const timer = setInterval(() => setPhutHienTai(layPhutHienTai()), 60000);
    return () => clearInterval(timer);
  }, []);
  const [chiNhanhLoc, setChiNhanhLoc] = useState<string>('tat_ca');
  const [nhanSuLoc, setNhanSuLoc] = useState<string>('tat_ca');
  const [locVaiTroLich, setLocVaiTroLich] = useState<'tat_ca' | 'chu_tri' | 'ho_tro'>('tat_ca');
  const [locTrangThaiNhanh, setLocTrangThaiNhanh] = useState<'tat_ca' | 'chua_bao_cao' | 'da_hoan_thanh' | null>(null);
  const [tenViecVPNhanh, setTenViecVPNhanh] = useState('');
  const [loaiViecVPNhanh, setLoaiViecVPNhanh] = useState<LoaiViecVanPhong>('goi_dien');
  const [dangThemNhanhVP, setDangThemNhanhVP] = useState(false);

  useEffect(() => {
    setNgayChonTrongThang(ngayDangXem);
  }, [ngayDangXem]);




  const taiDanhMuc = useCallback(async () => {
    try {
      const [khs, nlhs, nss, cns, das, ycs] = await Promise.all([
        danhSachKhachHang(),
        danhSachNguoiLienHe(),
        danhSachNhanSu(),
        danhSachChiNhanh(),
        danhSachHoSoDuAn(),
        danhSachYeuCauPhoiHop()
      ]);
      setDsHoSoDuAn(Array.isArray(das) ? das : (das as any)?.mang || []);
      setDanhSachYeuCau(Array.isArray(ycs) ? ycs : []);
      setDsKhachHang(Array.isArray(khs) ? khs : (khs as any)?.mang || []);
      setDsNguoiLienHe(Array.isArray(nlhs) ? nlhs : (nlhs as any)?.mang || []);
      const mangNS = Array.isArray(nss) ? nss : (nss as any)?.mang || [];
      setDsNhanSu(mangNS.filter((ns: NhanSu) => ns.trang_thai_du_lieu !== 'da_xoa' && ns.trang_thai !== false));
      setDsChiNhanh(Array.isArray(cns) ? cns : (cns as any)?.mang || []);
    } catch (e) {
      console.error('Lỗi tải danh mục:', e);
    }
  }, []);

  const taiDanhSachLich = useCallback(async () => {
    const data = await danhSachLichGapKH();
    setDsLich(data);
    setDangTai(false);
  }, []);

  useEffect(() => {
    if (!nguoiDungHienTai?.id) return;
    void taiDanhMuc();
    const unsub = langNgheLichGapKH((data) => {
      setDsLich(data);
      setDangTai(false);
    });
    const unsubYC = langNgheYeuCauPhoiHop((data) => {
      setDanhSachYeuCau(data);
    });
    return () => {
      unsub();
      unsubYC();
    };
  }, [taiDanhMuc, nguoiDungHienTai?.id]);

  // Danh sách nhân sự SALE đã lọc sạch, loại trừ trùng lặp và loại bỏ các vị trí không thuộc kinh doanh
  const dsNhanSuSale = useMemo(() => {
    const seenIds = new Set<string>();
    const seenNames = new Set<string>();
    const list: NhanSu[] = [];
    const cvLoaiTru = ['kế toán', 'ke toan', 'hành chính', 'hanh chinh', 'it', 'kỹ thuật', 'ky thuat', 'tạp vụ', 'bảo vệ'];

    for (const ns of dsNhanSu) {
      if (!ns || !ns.id || ns.trang_thai_du_lieu === 'da_xoa' || ns.trang_thai === false) continue;
      const tenChuan = (ns.ho_va_ten || '').trim().toLowerCase();
      if (!tenChuan) continue;

      // Chống trùng lặp theo ID và theo họ tên
      if (seenIds.has(ns.id) || seenNames.has(tenChuan)) continue;

      const vt = (ns.vai_tro || '').toLowerCase();
      const cv = (ns.chuc_vu || '').toLowerCase();
      const pb = (ns.phong_ban_id || '').toLowerCase();

      const biLoaiTru = cvLoaiTru.some((k) => cv.includes(k));
      if (biLoaiTru) continue;

      const laSale =
        vt === 'nhan_vien_kinh_doanh' ||
        vt === 'truong_phong_kd' ||
        cv.includes('kinh doanh') ||
        cv.includes('sale') ||
        pb.includes('kd') ||
        pb.includes('kinh_doanh');

      if (laSale) {
        seenIds.add(ns.id);
        seenNames.add(tenChuan);
        list.push(ns);
      }
    }

    return list.sort((a, b) => (a.ho_va_ten || '').localeCompare(b.ho_va_ten || '', 'vi'));
  }, [dsNhanSu]);

  const mapNhanSu = useMemo(() => {
    const m = new Map<string, NhanSu>();
    dsNhanSu.forEach((ns) => m.set(ns.id, ns));
    return m;
  }, [dsNhanSu]);

  const mapChiNhanh = useMemo(() => {
    const m = new Map<string, ChiNhanh>();
    dsChiNhanh.forEach((cn) => m.set(cn.id, cn));
    return m;
  }, [dsChiNhanh]);

  // Lịch làm việc chỉ tập trung vào bộ phận kinh doanh, loại bỏ hoàn toàn các yêu cầu phối hợp cũ (lich_yc_)
  const dsLichTongHop = useMemo(() => {
    return dsLich.filter((l) => l && !l.id.startsWith('lich_yc_'));
  }, [dsLich]);

  // Lọc danh sách lịch theo Chi nhánh & Nhân viên & Loại lịch
  const dsLichLoc = useMemo(() => {
    return dsLichTongHop.filter((l) => {
      // 1. Phân quyền: Lịch của sale nào thì sale đó thấy, chỉ có quản lý mới thấy hết
      if (!laQuanLy && nguoiDungHienTai?.id) {
        const laChuTri = l.nguoi_phu_trach_id === nguoiDungHienTai.id;
        const laNguoiTao = l.nguoi_tao_id === nguoiDungHienTai.id;
        const laThamGia = Array.isArray(l.nguoi_tham_gia_ids) && l.nguoi_tham_gia_ids.includes(nguoiDungHienTai.id);
        if (!laChuTri && !laNguoiTao && !laThamGia) return false;
      }

      if (chiNhanhLoc !== 'tat_ca' && l.chi_nhanh_id !== chiNhanhLoc) {
        const ns = mapNhanSu.get(l.nguoi_phu_trach_id);
        if (ns?.chi_nhanh_id !== chiNhanhLoc) return false;
      }
      if (nhanSuLoc !== 'tat_ca') {
        const laChuTri = l.nguoi_phu_trach_id === nhanSuLoc;
        const laThamGia = l.nguoi_tham_gia_ids?.includes(nhanSuLoc);
        if (!laChuTri && !laThamGia) return false;
      }
      if (locVaiTroLich === 'ho_tro') {
        const { coNguoiHoTro, laLichDiHoTro } = layThongTinHoTroLich(l, nhanSuLoc, nguoiDungHienTai?.id);
        if (nhanSuLoc !== 'tat_ca') {
          if (!laLichDiHoTro) return false;
        } else {
          if (laQuanLy) {
            if (!coNguoiHoTro) return false;
          } else {
            if (!laLichDiHoTro) return false;
          }
        }
      } else if (locVaiTroLich === 'chu_tri') {
        const { laLichDiHoTro } = layThongTinHoTroLich(l, nhanSuLoc, nguoiDungHienTai?.id);
        if (nhanSuLoc !== 'tat_ca') {
          if (l.nguoi_phu_trach_id !== nhanSuLoc) return false;
        } else {
          if (!laQuanLy) {
            if (l.nguoi_phu_trach_id !== nguoiDungHienTai?.id) return false;
          } else {
            if (laLichDiHoTro) return false;
          }
        }
      }
      if (locTrangThaiNhanh === 'chua_bao_cao') {
        const laChuaBC = kiemTraLichChuaBaoCao(l, { homNayISO, phutHienTai });
        if (!laChuaBC) return false;
      } else if (locTrangThaiNhanh === 'da_hoan_thanh') {
        if (l.trang_thai !== 'da_hoan_thanh') return false;
      }
      return true;
    });
  }, [dsLichTongHop, laQuanLy, nguoiDungHienTai?.id, chiNhanhLoc, nhanSuLoc, locVaiTroLich, locTrangThaiNhanh, homNayISO, phutHienTai, mapNhanSu]);

  // 7 ngày của tuần đang xem
  const ds7NgayTuan = useMemo(() => layDanhSach7NgayTrongTuan(ngayDangXem), [ngayDangXem]);
  const luoiNgayThang = useMemo(() => layLuoiNgayTrongThang(ngayDangXem), [ngayDangXem]);

  // Lịch tuần mobile: ngày đang chọn, khung giờ & bố trí thẻ theo giờ
  const ngayTuanHienThi =
    ds7NgayTuan.find((d) => d.iso === ngayChonTuan) ??
    ds7NgayTuan.find((d) => d.laHomNay) ??
    ds7NgayTuan[0];

  const lichNgayChon = useMemo(
    () =>
      dsLichLoc
        .filter((l) => l.ngay === ngayTuanHienThi.iso)
        .sort((a, b) => a.gio_bat_dau.localeCompare(b.gio_bat_dau)),
    [dsLichLoc, ngayTuanHienThi.iso]
  );

  const khungGio = useMemo(() => {
    let dau = 8;
    let cuoi = 18;
    dsLichLoc
      .filter((l) => l.ngay === ngayTuanHienThi.iso)
      .forEach((l) => {
        dau = Math.min(dau, Math.floor(chuyenGioSangPhut(l.gio_bat_dau) / 60));
        cuoi = Math.max(cuoi, Math.ceil(chuyenGioSangPhut(l.gio_ket_thuc) / 60));
      });
    return { dau, cuoi: Math.min(24, Math.max(cuoi, dau + 1)) };
  }, [dsLichLoc, ngayTuanHienThi.iso]);

  const lichBoTri = useMemo(() => {
    const muc = dsLichLoc
      .filter((l) => l.ngay === ngayTuanHienThi.iso)
      .map((lich) => {
        const batDau = chuyenGioSangPhut(lich.gio_bat_dau);
        const ketThuc = Math.max(chuyenGioSangPhut(lich.gio_ket_thuc), batDau + 30);
        return { lich, batDau, ketThuc, lane: 0, tongLane: 1 };
      })
      .sort((a, b) => a.batDau - b.batDau || a.ketThuc - b.ketThuc);

    let nhom: typeof muc = [];
    let lanes: number[] = [];
    let ketThucNhom = -1;
    const chotNhom = () => {
      nhom.forEach((m) => {
        m.tongLane = lanes.length || 1;
      });
      nhom = [];
      lanes = [];
    };
    muc.forEach((m) => {
      if (nhom.length > 0 && m.batDau >= ketThucNhom) chotNhom();
      let idx = lanes.findIndex((ketThuc) => ketThuc <= m.batDau);
      if (idx === -1) {
        idx = lanes.length;
        lanes.push(m.ketThuc);
      } else {
        lanes[idx] = m.ketThuc;
      }
      m.lane = idx;
      ketThucNhom = nhom.length === 0 ? m.ketThuc : Math.max(ketThucNhom, m.ketThuc);
      nhom.push(m);
    });
    chotNhom();
    return muc;
  }, [dsLichLoc, ngayTuanHienThi.iso]);

  const viTriDuongHienTai =
    ngayTuanHienThi.iso === homNayISO &&
    phutHienTai >= khungGio.dau * 60 &&
    phutHienTai <= khungGio.cuoi * 60
      ? ((phutHienTai - khungGio.dau * 60) / 60) * CHIEU_CAO_GIO
      : null;

  const chuyenTuanMobile = (huong: -1 | 1) => {
    const [y, m, d] = ngayTuanHienThi.iso.split('-').map(Number);
    const moi = chuyenDateSangISO(new Date(y, m - 1, d + huong * 7));
    setNgayChonTuan(moi);
    setNgayDangXem(moi);
  };

  // Thống kê tổng quan
  const thongKe = useMemo(() => {
    const dauTuan = ds7NgayTuan[0]?.iso || homNayISO;
    const cuoiTuan = ds7NgayTuan[ds7NgayTuan.length - 1]?.iso || homNayISO;
    const thangHienTai = ngayDangXem.slice(0, 7);

    const lichHomNay = dsLichLoc.filter((l) => l.ngay === homNayISO && l.trang_thai !== 'huy').length;
    const lichTuanNay = dsLichLoc.filter(
      (l) => l.ngay >= dauTuan && l.ngay <= cuoiTuan && l.trang_thai !== 'huy'
    ).length;
    const lichThangNay = dsLichLoc.filter(
      (l) => l.ngay.startsWith(thangHienTai) && l.trang_thai !== 'huy'
    ).length;
    const daHoanThanh = dsLichLoc.filter(
      (l) => l.ngay.startsWith(thangHienTai) && l.trang_thai === 'da_hoan_thanh'
    ).length;
    const chuaBaoCao = dsLichTongHop.filter((l) => {
      if (!laQuanLy && nguoiDungHienTai?.id) {
        const laChuTri = l.nguoi_phu_trach_id === nguoiDungHienTai.id;
        const laNguoiTao = l.nguoi_tao_id === nguoiDungHienTai.id;
        const laThamGia = Array.isArray(l.nguoi_tham_gia_ids) && l.nguoi_tham_gia_ids.includes(nguoiDungHienTai.id);
        if (!laChuTri && !laNguoiTao && !laThamGia) return false;
      }
      return kiemTraLichChuaBaoCao(l, { homNayISO, phutHienTai });
    }).length;

    return { lichHomNay, lichTuanNay, lichThangNay, daHoanThanh, chuaBaoCao };
  }, [dsLichLoc, dsLichTongHop, ds7NgayTuan, homNayISO, phutHienTai, ngayDangXem, laQuanLy, nguoiDungHienTai?.id]);

  // Chuyển tuần / tháng trước - sau
  const diChuyenThoiGian = (huong: -1 | 1) => {
    const [y, m, d] = ngayDangXem.split('-').map(Number);
    if (cheDoXem === 'thang') {
      const next = new Date(y, m - 1 + huong, 1);
      setNgayDangXem(chuyenDateSangISO(next));
    } else {
      const next = new Date(y, m - 1, d + huong * 7);
      setNgayDangXem(chuyenDateSangISO(next));
    }
  };

  const tieuDeThoiGian = useMemo(() => {
    const [y, m] = ngayDangXem.split('-').map(Number);
    if (cheDoXem === 'thang') {
      return `Tháng ${m}, ${y}`;
    }
    const d1 = ds7NgayTuan[0];
    const dCuoi = ds7NgayTuan[ds7NgayTuan.length - 1];
    return `${d1?.ngayThang || ''} – ${dCuoi?.ngayThang || ''}/${y}`;
  }, [ngayDangXem, cheDoXem, ds7NgayTuan]);

  // Mở modal thêm nhanh vào ngày + giờ cụ thể
  const handleMoThemNhanh = (ngayChon?: string, gioChon?: string) => {
    setLichDangSua(null);
    setGiaTriMacDinhModal({
      ngay: ngayChon || homNayISO,
      gio_bat_dau: gioChon || '09:00',
      nguoi_phu_trach_id: laQuanLy && nhanSuLoc !== 'tat_ca' ? nhanSuLoc : nguoiDungHienTai?.id,
      chi_nhanh_id: chiNhanhLoc !== 'tat_ca' ? chiNhanhLoc : nguoiDungHienTai?.chi_nhanh_id
    });
    setMoModal(true);
  };

  const handleLuuLich = async (dto: TaoMoiLichGapDTO | CapNhatLichGapDTO) => {
    setDangLuu(true);
    try {
      let lichDaLuu: LichGapKH | null = null;
      if (lichDangSua) {
        await capNhatLichGapKH(lichDangSua.id, dto, nguoiDungHienTai?.id);
        lichDaLuu = { ...lichDangSua, ...dto } as LichGapKH;
      } else {
        lichDaLuu = await taoLichGapKHMoi(dto as TaoMoiLichGapDTO);
      }
      if (lichDaLuu) {
        setDsLich((prev) => {
          const tonTai = prev.some((x) => x.id === lichDaLuu!.id);
          return tonTai
            ? prev.map((x) => (x.id === lichDaLuu!.id ? lichDaLuu! : x))
            : [lichDaLuu!, ...prev];
        });
        void dongBoLichGapSangKeHoachTuanVaBaoCaoNgay({
          lich: lichDaLuu,
          nguoiThucHien: nguoiDungHienTai
        });
        void dongBoLichSangTienDoDuAn({
          lich: lichDaLuu,
          nguoiThucHienId: nguoiDungHienTai?.id
        });
      }
      setMoModal(false);
      setLichDangSua(null);
    } catch {
      alert('Không thể lưu lịch gặp. Vui lòng thử lại!');
    } finally {
      setDangLuu(false);
    }
  };

  const handleThemNhanhViecVP = async () => {
    if (!tenViecVPNhanh.trim()) return;
    setDangThemNhanhVP(true);
    try {
      const lichMoi = await taoNhanhViecVanPhong({
        tieu_de: tenViecVPNhanh.trim(),
        ngay: ngayChonTuan || homNayISO,
        gio_bat_dau: '08:30',
        loai_viec_vp: loaiViecVPNhanh,
        nguoi_phu_trach_id: nguoiDungHienTai?.id || '',
        nguoi_tao_id: nguoiDungHienTai?.id || '',
        chi_nhanh_id: nguoiDungHienTai?.chi_nhanh_id || null
      });
      setTenViecVPNhanh('');
      setDsLich((prev) => [lichMoi, ...prev]);
      void dongBoLichGapSangKeHoachTuanVaBaoCaoNgay({
        lich: lichMoi,
        nguoiThucHien: nguoiDungHienTai
      });
    } catch (err) {
      console.error('Lỗi thêm nhanh việc VP:', err);
      alert('Không thể thêm việc văn phòng. Vui lòng thử lại!');
    } finally {
      setDangThemNhanhVP(false);
    }
  };

  // Modal nhập kết quả khi bấm "Hoàn thành"
  const [modalKetQua, setModalKetQua] = useState<{
    mo: boolean;
    lich: LichGapKH | null;
  }>({ mo: false, lich: null });
  const [noiDungKetQuaNhap, setNoiDungKetQuaNhap] = useState('');
  const [dangLuuKetQua, setDangLuuKetQua] = useState(false);

  const moFormNhapKetQua = (lich: LichGapKH, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setModalKetQua({ mo: true, lich });
    setNoiDungKetQuaNhap(lich.ket_qua || '');
  };

  const handleLuuKetQuaHoanThanh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalKetQua.lich) return;
    const lich = modalKetQua.lich;
    const ketQuaText = noiDungKetQuaNhap.trim();

    if (!ketQuaText) {
      alert('Vui lòng nhập nội dung kết quả công việc để ghi nhận hoàn thành.');
      return;
    }

    setDangLuuKetQua(true);
    try {
      await capNhatLichGapKH(
        lich.id,
        {
          trang_thai: 'da_hoan_thanh',
          ket_qua: ketQuaText
        },
        nguoiDungHienTai?.id
      );

      const lichMoi: LichGapKH = {
        ...lich,
        trang_thai: 'da_hoan_thanh',
        ket_qua: ketQuaText
      };

      setDsLich((prev) => prev.map((x) => (x.id === lich.id ? lichMoi : x)));

      void dongBoLichGapSangKeHoachTuanVaBaoCaoNgay({
        lich: lichMoi,
        nguoiThucHien: nguoiDungHienTai
      });

      void dongBoLichSangTienDoDuAn({
        lich: lichMoi,
        nguoiThucHienId: nguoiDungHienTai?.id
      });

      setModalKetQua({ mo: false, lich: null });
    } catch (err) {
      console.error('Lỗi lưu kết quả hoàn thành:', err);
      alert('Không thể lưu kết quả. Vui lòng thử lại!');
    } finally {
      setDangLuuKetQua(false);
    }
  };

  const handleHuyHoanThanh = async () => {
    if (!modalKetQua.lich) return;
    const lich = modalKetQua.lich;
    setDangLuuKetQua(true);
    try {
      const trangThaiMoi = 'da_duyet';
      await capNhatLichGapKH(
        lich.id,
        {
          trang_thai: trangThaiMoi
        },
        nguoiDungHienTai?.id
      );

      const lichMoi: LichGapKH = {
        ...lich,
        trang_thai: trangThaiMoi
      };

      setDsLich((prev) => prev.map((x) => (x.id === lich.id ? lichMoi : x)));

      void dongBoLichGapSangKeHoachTuanVaBaoCaoNgay({
        lich: lichMoi,
        nguoiThucHien: nguoiDungHienTai
      });

      void dongBoLichSangTienDoDuAn({
        lich: lichMoi,
        nguoiThucHienId: nguoiDungHienTai?.id
      });

      setModalKetQua({ mo: false, lich: null });
    } catch (err) {
      console.error('Lỗi hủy hoàn thành:', err);
      alert('Không thể cập nhật trạng thái. Vui lòng thử lại!');
    } finally {
      setDangLuuKetQua(false);
    }
  };

  const handleToggleXong = (lich: LichGapKH, e: React.MouseEvent) => {
    e.stopPropagation();
    moFormNhapKetQua(lich, e);
  };

    const handleXoaLich = async (id: string, tenKH: string) => {
    // Tìm thông tin lịch cần xóa từ dsLichTongHop (chứa cả lich_gap_kh và yeu_cau_phoi_hop)
    const lichCanXoa = dsLichTongHop.find((l) => l.id === id) || dsLich.find((l) => l.id === id);

    // Kiểm tra quyền: Người tạo/phụ trách được xóa nếu chưa phê duyệt; đã duyệt thì chỉ Ban Giám đốc hoặc Trưởng phòng
    const coQuyenXoa = duocXoaLichCongTac(nguoiDungHienTai, lichCanXoa, mapNhanSu);
    if (!coQuyenXoa) {
      alert('Lịch đã được phê duyệt hoặc thuộc nhân sự khác. Chỉ Ban Giám đốc hoặc Trưởng phòng phụ trách mới có quyền xóa.');
      return;
    }
    if (!confirm(`Bạn có chắc muốn xóa lịch gặp "${tenKH}"?`)) return;
    try {
      setDangLuu(true);
      const isYeuCau = id.startsWith('lich_yc_');
      const ycId = isYeuCau ? id.replace('lich_yc_', '') : null;

      // 1. Cập nhật ngay UI để người dùng thấy mất lịch tức thì 0ms
      setDsLich((prev) => prev.filter((l) => l.id !== id && (!ycId || l.id !== ycId)));
      if (ycId) {
        setDanhSachYeuCau((prev) => prev.filter((y) => y.id !== ycId));
      }
      setMoModal(false);
      setLichDangSua(null);

      // 2. Nếu là lịch sinh ra từ yêu cầu phối hợp: xóa cả bản ghi yêu cầu phối hợp gốc
      if (ycId) {
        await xoaYeuCauPhoiHop(ycId, nguoiDungHienTai);
      }

      // 3. Xóa trên Cloud Firestore (cả 2 collection lich_gap_kh & cong_viec) và LocalStorage
      await xoaLichGapKH(id, nguoiDungHienTai?.id);
      if (ycId) {
        await xoaLichGapKH(ycId, nguoiDungHienTai?.id);
      }

      // 4. Đồng bộ xóa mục tiêu tương ứng trong Kế hoạch Tuần & Báo cáo Tuần
      await dongBoXoaLichGapSangKeHoachTuan({
        lichId: id,
        nhanVienId: lichCanXoa?.nguoi_phu_trach_id,
        ngayISO: lichCanXoa?.ngay,
        tenKhachHang: lichCanXoa?.ten_khach_hang || tenKH,
        duAnId: lichCanXoa?.du_an_id,
        khachHangId: lichCanXoa?.khach_hang_id,
        nguoiThucHien: nguoiDungHienTai
      });

      // 5. Đồng bộ xóa dòng tương ứng trong Báo cáo công việc ngày
      const targetUserId = lichCanXoa?.nguoi_phu_trach_id || lichCanXoa?.nguoi_tao_id || nguoiDungHienTai?.id;
      if (targetUserId && (lichCanXoa?.ngay || homNayISO)) {
        await dongBoXoaLichGapSangBaoCaoNgay({
          nhanVienId: targetUserId,
          ngayISO: lichCanXoa?.ngay || homNayISO,
          tieuDeLich: lichCanXoa?.tieu_de || tenKH,
          tenKhachHang: lichCanXoa?.ten_khach_hang || tenKH,
          duAnId: lichCanXoa?.du_an_id,
          nguoiThucHien: nguoiDungHienTai
        });
      }
      if (Array.isArray(lichCanXoa?.nguoi_tham_gia_ids)) {
        for (const tgId of lichCanXoa.nguoi_tham_gia_ids) {
          if (tgId && tgId !== targetUserId && (lichCanXoa?.ngay || homNayISO)) {
            await dongBoXoaLichGapSangBaoCaoNgay({
              nhanVienId: tgId,
              ngayISO: lichCanXoa?.ngay || homNayISO,
              tieuDeLich: lichCanXoa?.tieu_de || tenKH,
              tenKhachHang: lichCanXoa?.ten_khach_hang || tenKH,
              duAnId: lichCanXoa?.du_an_id,
              nguoiThucHien: nguoiDungHienTai
            });
          }
        }
      }
      if (lichCanXoa?.nguoi_tao_id && lichCanXoa.nguoi_tao_id !== targetUserId && lichCanXoa.ngay) {
        await dongBoXoaLichGapSangBaoCaoNgay({
          nhanVienId: lichCanXoa.nguoi_tao_id,
          ngayISO: lichCanXoa.ngay,
          tieuDeLich: lichCanXoa.tieu_de || tenKH,
          tenKhachHang: lichCanXoa.ten_khach_hang || tenKH,
          duAnId: lichCanXoa.du_an_id,
          nguoiThucHien: nguoiDungHienTai
        });
      }

      await taiDanhSachLich();
    } catch (err) {
      console.error('Lỗi khi xóa lịch:', err);
      alert('Không thể xóa lịch gặp.');
    } finally {
      setDangLuu(false);
    }
  };

  // Tìm lịch gần nhất với hôm nay để gợi ý chuyển kỳ khi tuần/tháng đang xem trống
  const lichGanNhat = useMemo(() => {
    if (dsLichLoc.length === 0) return null;
    const sorted = [...dsLichLoc].sort(
      (a, b) =>
        Math.abs(new Date(a.ngay).getTime() - new Date(homNayISO).getTime()) -
        Math.abs(new Date(b.ngay).getTime() - new Date(homNayISO).getTime())
    );
    return sorted[0] || null;
  }, [dsLichLoc, homNayISO]);

  const coLichNgoaiKyHienTai = useMemo(() => {
    if (dsLichLoc.length === 0) return false;
    if (cheDoXem === 'tuan') return thongKe.lichTuanNay === 0;
    if (cheDoXem === 'thang') return thongKe.lichThangNay === 0;
    return false;
  }, [dsLichLoc.length, cheDoXem, thongKe.lichTuanNay, thongKe.lichThangNay]);

  // Nhóm lịch theo ngày cho chế độ Danh sách (Agenda)
  const nhomLichTheoNgay = useMemo(() => {
    const dsTrongKy =
      cheDoXem === 'danh_sach'
        ? dsLichLoc
        : dsLichLoc.filter((l) => {
            const dauTuan = ds7NgayTuan[0]?.iso || homNayISO;
            const cuoiTuan = ds7NgayTuan[ds7NgayTuan.length - 1]?.iso || homNayISO;
            const thangHienTai = ngayDangXem.slice(0, 7);
            if (cheDoXem === 'thang') return l.ngay.startsWith(thangHienTai);
            return l.ngay >= dauTuan && l.ngay <= cuoiTuan;
          });

    const map = new Map<string, LichGapKH[]>();
    dsTrongKy.forEach((l) => {
      const arr = map.get(l.ngay) || [];
      arr.push(l);
      map.set(l.ngay, arr);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [dsLichLoc, ds7NgayTuan, homNayISO, ngayDangXem, cheDoXem]);

  const soBoLocMobileDangBat =
    (chiNhanhLoc !== 'tat_ca' ? 1 : 0) + (nhanSuLoc !== 'tat_ca' ? 1 : 0);

  const renderTheLichMobile = (lich: LichGapKH) => {
    const { chuTriId, dsHoTroIds, laLichDiHoTro } = layThongTinHoTroLich(
      lich,
      nhanSuLoc,
      nguoiDungHienTai?.id
    );
    const chuTriNS = mapNhanSu.get(chuTriId);
    const tenChuTriRutGon = rutGonTenNhanVienQuyChuan(chuTriNS?.ho_va_ten);
    const tenCacBanHoTro = dsHoTroIds
      .map((id) => rutGonTenNhanVienQuyChuan(mapNhanSu.get(id)?.ho_va_ten))
      .filter(Boolean)
      .join(' & ');
    const infoH = taoTieuDeLichHienThi(lich);
    const daXong = lich.trang_thai === 'da_hoan_thanh';
    const daHuy = lich.trang_thai === 'huy';
    const laDoiLich = lich.trang_thai === 'doi_lich';
    const laQuaHanChuaBaoCao = kiemTraLichChuaBaoCao(lich, { homNayISO, phutHienTai });

    const badgeTrangThai = daHuy
      ? { nhan: 'Đã hủy', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
      : laDoiLich
      ? { nhan: 'Dời lịch', cls: 'bg-purple-50 text-purple-800 border-purple-200' }
      : daXong
      ? { nhan: 'Đã xong', cls: 'bg-emerald-50 text-[#107555] border-emerald-200' }
      : laQuaHanChuaBaoCao
      ? { nhan: 'Chưa báo cáo', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
      : laLichDiHoTro
      ? { nhan: 'Đi hỗ trợ', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
      : { nhan: 'Đang chạy', cls: 'bg-slate-100 text-slate-700 border-slate-200' };

    return (
      <div
        key={lich.id}
        onClick={() => {
          setLichDangSua(lich);
          setMoModal(true);
        }}
        className={cn(
          'bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5 active:scale-[0.99] transition cursor-pointer',
          daHuy && 'opacity-65'
        )}
      >
        {/* Dòng 1: Tiêu đề + 1 Badge trạng thái */}
        <div className="flex items-start justify-between gap-2">
          <h4
            className={cn(
              'text-[15px] font-bold leading-snug line-clamp-2 flex-1 min-w-0',
              daXong ? 'text-slate-500 line-through font-medium' : 'text-slate-900'
            )}
          >
            {infoH.tieuDeChinh}
          </h4>
          <span
            className={cn(
              'px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0',
              badgeTrangThai.cls
            )}
          >
            {badgeTrangThai.nhan}
          </span>
        </div>

        {/* Dòng 2: Ngữ cảnh 1 dòng */}
        <div className="text-[13px] text-slate-600 truncate">
          {tenChuTriRutGon || 'Chưa gán'}
          {tenCacBanHoTro ? ` + ${tenCacBanHoTro}` : ''}
          {lich.dia_diem ? ` · ${lich.dia_diem}` : ''}
        </div>

        {/* Dòng 3: Chi tiết + Ghi nhận kết quả nhanh */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <span className="text-[13px] font-semibold text-[#107555]">
            Chi tiết →
          </span>
          {!daHuy && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                moFormNhapKetQua(lich, e);
              }}
              className={cn(
                'h-10 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer active:scale-95 transition',
                daXong
                  ? 'bg-emerald-50 border-emerald-200 text-[#107555]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              )}
            >
              <Check className="size-3.5" />
              <span>{daXong ? 'Sửa KQ' : 'Ghi KQ'}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <Bo_Cuc_Trang khoang_cach_trong="space-y-3.5 sm:space-y-4 pb-20 sm:pb-0">

{/* Banner nhắc thông minh khi kỳ đang xem chưa có lịch nhưng có lịch ở kỳ khác */}
      {coLichNgoaiKyHienTai && lichGanNhat && (
        <div className="p-3 sm:p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-amber-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-slate-600 shrink-0" />
            <span>
              Kỳ đang xem (<strong>{tieuDeThoiGian}</strong>) chưa có lịch hẹn. Bạn đang có{' '}
              <strong className="text-amber-800">{dsLichLoc.length}</strong> lịch công tác ở các kỳ khác.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setNgayDangXem(lichGanNhat.ngay);
              setNgayChonTuan(lichGanNhat.ngay);
              setNgayChonTrongThang(lichGanNhat.ngay);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 shadow-2xs"
          >
            <CalendarIcon className="size-3.5" />
            <span>Chuyển đến kỳ có lịch ({formatNgay(lichGanNhat.ngay)})</span>
          </button>
        </div>
      )}

      {/* MOBILE: 0. Slide thẻ lọc nhân viên (avatar to trên, tên dưới) -> 1. Thanh Tab trượt -> 2. Hàng điều hướng & Lọc */}
      <div className="sm:hidden space-y-2.5">
        {laQuanLy && dsNhanSuSale.length > 0 && (
          <div className="flex gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-0.5 select-none">
            <button
              type="button"
              onClick={() => setNhanSuLoc('tat_ca')}
              className={cn(
                'w-[74px] shrink-0 snap-start rounded-2xl border p-2 flex flex-col items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer',
                nhanSuLoc === 'tat_ca'
                  ? 'bg-emerald-50/90 border-[#107555] ring-1 ring-[#107555]/25'
                  : 'bg-white border-slate-200/80'
              )}
            >
              <div
                className={cn(
                  'size-11 rounded-full flex items-center justify-center shrink-0 transition',
                  nhanSuLoc === 'tat_ca'
                    ? 'bg-[#107555] text-white'
                    : 'bg-slate-100 text-slate-600'
                )}
              >
                <Users className="size-5" />
              </div>
              <span
                className={cn(
                  'text-xs truncate w-full text-center leading-tight',
                  nhanSuLoc === 'tat_ca' ? 'font-bold text-[#107555]' : 'font-semibold text-slate-700'
                )}
              >
                Tất cả
              </span>
            </button>

            {dsNhanSuSale.map((ns) => {
              const dangChon = nhanSuLoc === ns.id;
              const tenRutGon = rutGonTenNhanVienQuyChuan(ns.ho_va_ten);

              return (
                <button
                  key={ns.id}
                  type="button"
                  onClick={() => setNhanSuLoc(dangChon ? 'tat_ca' : ns.id)}
                  title={ns.ho_va_ten}
                  className={cn(
                    'w-[74px] shrink-0 snap-start rounded-2xl border p-2 flex flex-col items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer',
                    dangChon
                      ? 'bg-emerald-50/90 border-[#107555] ring-1 ring-[#107555]/25'
                      : 'bg-white border-slate-200/80'
                  )}
                >
                  <DaiDien
                    ten={ns.ho_va_ten}
                    anh={ns.url_anh_dai_dien}
                    kich_thuoc="md"
                    className={cn(
                      'size-11 text-sm shrink-0',
                      dangChon ? 'ring-2 ring-[#107555] ring-offset-1' : 'ring-0'
                    )}
                  />
                  <span
                    className={cn(
                      'text-xs truncate w-full text-center leading-tight',
                      dangChon ? 'font-bold text-[#107555]' : 'font-semibold text-slate-700'
                    )}
                  >
                    {tenRutGon}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <ThanhTabTruot
          kieu="underline"
          gia_tri={cheDoXem}
          khi_doi={setCheDoXem}
          muc={[
            { khoa: 'tuan', nhan: 'Tuần' },
            { khoa: 'thang', nhan: 'Tháng' },
            { khoa: 'danh_sach', nhan: 'Danh sách' }
          ]}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => diChuyenThoiGian(-1)}
              aria-label="Kỳ trước"
              className="size-10 rounded-xl border border-slate-200 bg-white text-slate-700 inline-flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setNgayDangXem(homNayISO);
                setNgayChonTrongThang(homNayISO);
                setNgayChonTuan(homNayISO);
              }}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-[13px] font-bold text-slate-900 truncate cursor-pointer active:scale-95 transition"
            >
              {tieuDeThoiGian}
            </button>
            <button
              type="button"
              onClick={() => diChuyenThoiGian(1)}
              aria-label="Kỳ sau"
              className="size-10 rounded-xl border border-slate-200 bg-white text-slate-700 inline-flex items-center justify-center active:scale-95 transition cursor-pointer shrink-0"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {laQuanLy && (
            <button
              type="button"
              onClick={() => setMoBoLocMobile(true)}
              aria-label="Lọc chi nhánh và nhân sự"
              className={cn(
                'relative size-11 rounded-xl border flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0',
                soBoLocMobileDangBat > 0
                  ? 'bg-emerald-50 border-emerald-300 text-[#107555]'
                  : 'bg-white border-slate-200/90 text-slate-700'
              )}
            >
              <SlidersHorizontal className="size-4.5" />
              {soBoLocMobileDangBat > 0 && (
                <span className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-[#107555] text-white text-xs font-bold flex items-center justify-center">
                  {soBoLocMobileDangBat}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* 3. THANH ĐIỀU HƯỚNG GOOGLE CALENDAR & BỘ LỌC (DESKTOP GIỮ NGUYÊN) */}
      <div className="hidden sm:flex bg-white p-4 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Cụm nút điều hướng ngày/tuần/tháng */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setNgayDangXem(homNayISO);
                setNgayChonTrongThang(homNayISO);
                setNgayChonTuan(homNayISO);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Hôm nay
            </button>
            <button
              type="button"
              onClick={() => diChuyenThoiGian(-1)}
              className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              title="Kỳ trước"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => diChuyenThoiGian(1)}
              className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              title="Kỳ sau"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <h2 className="text-base font-extrabold text-slate-900 ml-1 tabular-nums">
            {tieuDeThoiGian}
          </h2>
        </div>

        {/* Cụm lọc Chi nhánh, Nhân viên (Chỉ Quản lý mới thấy) & Chuyển chế độ xem Desktop */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
          {laQuanLy ? (
            <div className="flex items-center gap-2">
              <select
                value={chiNhanhLoc}
                onChange={(e) => setChiNhanhLoc(e.target.value)}
                className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:outline-hidden focus:bg-white min-w-0 truncate"
              >
                <option value="tat_ca">Tất cả chi nhánh</option>
                {dsChiNhanh.map((cn) => (
                  <option key={cn.id} value={cn.id}>
                    {cn.ten_chi_nhanh}
                  </option>
                ))}
              </select>

              <select
                value={nhanSuLoc}
                onChange={(e) => setNhanSuLoc(e.target.value)}
                className="text-xs font-semibold px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:outline-hidden focus:bg-white min-w-0 truncate max-w-[170px]"
              >
                <option value="tat_ca">Tất cả nhân viên Sale</option>
                {dsNhanSuSale.map((ns) => (
                  <option key={ns.id} value={ns.id}>
                    {ns.ho_va_ten}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
              <UserRound className="size-3.5 text-primary" />
              <span>Lịch của bạn ({nguoiDungHienTai?.ho_va_ten || 'Cá nhân'})</span>
            </div>
          )}

          {/* Segmented View Switcher Desktop */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/60">
            <button
              type="button"
              onClick={() => setCheDoXem('tuan')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1',
                cheDoXem === 'tuan'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              <Columns3 className="size-3.5" />
              <span>Tuần</span>
            </button>
            <button
              type="button"
              onClick={() => setCheDoXem('thang')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1',
                cheDoXem === 'thang'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              <LayoutGrid className="size-3.5" />
              <span>Tháng</span>
            </button>
            <button
              type="button"
              onClick={() => setCheDoXem('danh_sach')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1',
                cheDoXem === 'danh_sach'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              <ListFilter className="size-3.5" />
              <span>Danh sách</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setGiaTriMacDinhModal({
                  ngay: homNayISO,
                  gio_bat_dau: '08:30'
                });
                setLichDangSua(null);
                setMoModal(true);
              }}
              className="h-8.5 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            >
              <Plus className="size-4" />
              <span>+ Lên lịch làm việc</span>
            </button>
          </div>
        </div>
      </div>

      {/* BỘ LỌC ICON NHÂN VIÊN SALE (DESKTOP) */}
      <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full no-scrollbar select-none">
        <button
          type="button"
          onClick={() => setNhanSuLoc('tat_ca')}
          className={cn(
            'h-9 px-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs',
            nhanSuLoc === 'tat_ca'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          )}
        >
          <Users className="size-3.5" />
          <span>Tất cả Sale</span>
        </button>

        {dsNhanSuSale.map((ns) => {
          const dangChon = nhanSuLoc === ns.id;
          const tenRutGon = rutGonTenNhanVienQuyChuan(ns.ho_va_ten);

          return (
            <button
              key={ns.id}
              type="button"
              onClick={() => setNhanSuLoc(dangChon ? 'tat_ca' : ns.id)}
              className={cn(
                'h-9 pl-1.5 pr-3 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-2xs',
                dangChon
                  ? 'bg-emerald-700 text-white shadow-xs ring-2 ring-emerald-500/20'
                  : 'bg-white border border-slate-200/90 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              )}
              title={ns.ho_va_ten}
            >
              <DaiDien
                ten={ns.ho_va_ten}
                anh={ns.url_anh_dai_dien}
                kich_thuoc="xs"
                className={cn(
                  'size-6 text-[10px] ring-0 shrink-0',
                  dangChon ? 'text-emerald-900 bg-white font-black' : ''
                )}
              />
              <span className="truncate max-w-[120px]">{tenRutGon}</span>
            </button>
          );
        })}
      </div>

      {/* 4. NỘI DUNG LỊCH */}
      {dangTai ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-20 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
        </div>
      ) : (
        <>
          {/* CHẾ ĐỘ 1: LỊCH TUẦN (Desktop: 7 cột | Mobile: Thanh 7 ngày + Danh sách lịch dọc trực quan) */}
          {(cheDoXem === 'tuan' || cheDoXem === 'danh_sach') && (
            <>
              {/* DESKTOP: GOOGLE CALENDAR 7 CỘT (Khi chọn 'tuan') */}
              {cheDoXem === 'tuan' && (
                <div className="hidden sm:block bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <div className="min-w-[840px] grid grid-cols-6 divide-x divide-slate-200/80">
                      {ds7NgayTuan.map((cotNgay) => {
                        const lichTrongNgay = dsLichLoc.filter((l) => l.ngay === cotNgay.iso);

                        return (
                          <div
                            key={cotNgay.iso}
                            className="flex flex-col min-h-[480px] bg-white"
                          >
                            {/* Header Thứ & Ngày */}
                            <div className="p-3 border-b border-slate-200/80 flex items-center justify-between bg-slate-50/70">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={cn(
                                      'text-[11px] font-bold uppercase tracking-wider',
                                      cotNgay.laHomNay ? 'text-blue-700' : 'text-slate-500'
                                    )}
                                  >
                                    {cotNgay.thu}
                                  </span>
                                  {cotNgay.laHomNay && (
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide bg-blue-600 text-white shadow-xs">
                                      Hôm nay
                                    </span>
                                  )}
                                </div>
                                <div
                                  className={cn(
                                    'text-base font-black mt-0.5 tabular-nums',
                                    cotNgay.laHomNay ? 'text-blue-700' : 'text-slate-800'
                                  )}
                                >
                                  {cotNgay.ngayThang}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setGiaTriMacDinhModal({
                                    ngay: cotNgay.iso,
                                    gio_bat_dau: '09:00',
                                    loai_lich: 'cong_tac_di_chuyen'
                                  });
                                  setLichDangSua(null);
                                  setMoModal(true);
                                }}
                                className="size-7 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-emerald-700 hover:border-emerald-300 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer shadow-2xs"
                                title="Thêm lịch làm việc"
                              >
                                <Plus className="size-4 stroke-[2.5]" />
                              </button>
                            </div>

                            {/* Danh sách thẻ sự kiện trong ngày (Desktop: Tinh gọn như Mobile) */}
                            <div className="p-2 space-y-2 flex-1">
                              {lichTrongNgay.map((lich) => {
                                const { chuTriId, dsHoTroIds, coNguoiHoTro, laLichDiHoTro } = layThongTinHoTroLich(
                                  lich,
                                  nhanSuLoc,
                                  nguoiDungHienTai?.id
                                );
                                const chuTriNS = mapNhanSu.get(chuTriId);
                                const tenChuTriRutGon = rutGonTenNhanVienQuyChuan(chuTriNS?.ho_va_ten);
                                const tenCacBanHoTro = dsHoTroIds
                                  .map((id) => rutGonTenNhanVienQuyChuan(mapNhanSu.get(id)?.ho_va_ten))
                                  .filter(Boolean)
                                  .join(' & ');
                                const daHoanThanh = lich.trang_thai === 'da_hoan_thanh';
                                const daHuy = lich.trang_thai === 'huy';
                                const laDoiLich = lich.trang_thai === 'doi_lich';
                                const laQuaHanChuaBaoCao = kiemTraLichChuaBaoCao(lich, { homNayISO, phutHienTai });
                                const infoHienThi = taoTieuDeLichHienThi(lich);

                                return (
                                  <div
                                    key={lich.id}
                                    onClick={() => {
                                      setLichDangSua(lich);
                                      setMoModal(true);
                                    }}
                                    className={cn(
                                      'p-2.5 rounded-xl border transition cursor-pointer shadow-2xs group space-y-1.5 active:scale-[0.99] select-none',
                                      daHuy
                                        ? 'bg-slate-100/80 border-slate-200 opacity-60'
                                        : laDoiLich
                                        ? 'bg-purple-50/50 border-purple-200/80'
                                        : daHoanThanh
                                        ? 'bg-emerald-50/40 border-emerald-200/90'
                                        : laQuaHanChuaBaoCao
                                        ? 'bg-amber-50/60 border-amber-300 ring-1 ring-amber-300/40 shadow-xs'
                                        : laLichDiHoTro
                                        ? 'bg-indigo-50/50 border-indigo-200/90 border-l-4 border-l-indigo-600 shadow-xs'
                                        : 'bg-white border-slate-200/90 hover:border-slate-300 hover:shadow-xs'
                                    )}
                                  >
                                    {/* Dòng 1: Trạng thái lịch (thay thế vị trí thời gian) & Nút hoàn thành */}
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                        {daHuy ? (
                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200 shrink-0">
                                            Đã hủy
                                          </span>
                                        ) : laDoiLich ? (
                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200 shrink-0">
                                            Dời lịch
                                          </span>
                                        ) : daHoanThanh ? (
                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shrink-0">
                                            Đã có kết quả
                                          </span>
                                        ) : laQuaHanChuaBaoCao ? (
                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300 animate-pulse shrink-0">
                                            Chưa báo cáo
                                          </span>
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/80 shrink-0">
                                            Đang thực hiện
                                          </span>
                                        )}

                                        {laLichDiHoTro && (
                                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide bg-indigo-600 text-white shadow-2xs shrink-0">
                                            <Users className="size-2.5 stroke-[2.5]" />
                                            <span>Đi hỗ trợ</span>
                                          </span>
                                        )}
                                      </div>

                                      {/* Dấu check đưa lên góc trên phải */}
                                      {!daHuy && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            moFormNhapKetQua(lich, e);
                                          }}
                                          className={cn(
                                            'size-5 rounded-md border flex items-center justify-center transition cursor-pointer shrink-0 active:scale-95 shadow-2xs',
                                            daHoanThanh
                                              ? 'bg-emerald-600 border-emerald-600 text-white'
                                              : laQuaHanChuaBaoCao
                                              ? 'bg-amber-100 border-amber-300 text-amber-700 hover:bg-amber-200 ring-1 ring-amber-300/60'
                                              : laDoiLich
                                              ? 'bg-purple-50 border-purple-200 text-purple-600'
                                              : 'bg-white border-slate-300 text-slate-300 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50/50'
                                          )}
                                          title={
                                            daHoanThanh
                                              ? 'Đã xong (Bấm xem/sửa kết quả)'
                                              : laQuaHanChuaBaoCao
                                              ? 'Quá hạn chưa báo cáo kết quả - Bấm để ghi KQ ngay!'
                                              : laDoiLich
                                              ? 'Đã dời lịch hẹn'
                                              : 'Bấm để ghi kết quả / hoàn thành'
                                          }
                                        >
                                          {laQuaHanChuaBaoCao ? (
                                            <AlertCircle className="size-3 stroke-[2.5]" />
                                          ) : (
                                            <Check className="size-3 stroke-[3]" />
                                          )}
                                        </button>
                                      )}
                                    </div>

                                    {/* Dòng 2: Tiêu đề công việc */}
                                    <h4
                                      className={cn(
                                        'text-[12px] font-bold leading-snug line-clamp-2',
                                        daHuy
                                          ? 'line-through text-slate-400 font-normal'
                                          : daHoanThanh
                                          ? 'text-slate-700 font-semibold'
                                          : 'text-slate-900'
                                      )}
                                      title={infoHienThi.tieuDeChinh}
                                    >
                                      {infoHienThi.tieuDeChinh}
                                    </h4>

                                    {/* Dòng 3: Avatar Chủ trì & Tên chủ trì (in đậm) + Tên các bạn hỗ trợ */}
                                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 text-[11px] leading-tight">
                                      {chuTriNS && (
                                        <DaiDien
                                          ten={chuTriNS.ho_va_ten}
                                          anh={chuTriNS.url_anh_dai_dien}
                                          kich_thuoc="xs"
                                          className="size-5 text-[9px] shrink-0"
                                        />
                                      )}
                                      <div
                                        className="min-w-0 truncate"
                                        title={`Chủ trì: ${chuTriNS?.ho_va_ten || ''}${coNguoiHoTro ? ` | Hỗ trợ: ${tenCacBanHoTro}` : ''}`}
                                      >
                                        <span className="font-black text-slate-900">
                                          {tenChuTriRutGon}
                                        </span>
                                        {coNguoiHoTro && (
                                          <span className="text-slate-600 font-medium">
                                            {' '}+ {tenCacBanHoTro}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* MOBILE: LỊCH TUẦN DẠNG AGENDA TƯƠNG TÁC (Tuần strip + Danh sách thẻ ngày) */}
              {/* GIAO DIỆN MOBILE (< 640px): Dải 7 ngày sạch sẽ + Danh sách thẻ phẳng */}
              <div className="sm:hidden space-y-3">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-2.5">
                  <div className={cn('grid gap-1', ds7NgayTuan.length === 6 ? 'grid-cols-6' : 'grid-cols-7')}>
                    {ds7NgayTuan.map((ngay, idx) => {
                      const dangChon = ngay.iso === ngayTuanHienThi.iso;
                      const coLich = dsLichLoc.some((l) => l.ngay === ngay.iso);
                      return (
                        <button
                          key={ngay.iso}
                          type="button"
                          onClick={() => setNgayChonTuan(ngay.iso)}
                          className={cn(
                            'min-h-13 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 transition',
                            dangChon
                              ? 'bg-[#107555] text-white'
                              : ngay.laHomNay
                              ? 'bg-emerald-50 text-[#107555] border border-emerald-200'
                              : 'text-slate-700 hover:bg-slate-50'
                          )}
                        >
                          <span className={cn('text-xs font-semibold', dangChon ? 'text-white/90' : 'text-slate-500')}>
                            {idx === 6 ? 'CN' : `T${idx + 2}`}
                          </span>
                          <span className="text-sm font-bold tabular-nums leading-none mt-0.5">
                            {ngay.ngayThang.slice(0, 2)}
                          </span>
                          <span
                            className={cn(
                              'size-1.5 rounded-full mt-0.5',
                              coLich ? (dangChon ? 'bg-white' : 'bg-[#107555]') : 'bg-transparent'
                            )}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Ngữ cảnh ngày đang chọn */}
                <div className="flex items-center justify-between text-[13px] font-semibold text-slate-600 px-0.5">
                  <span>
                    {ngayTuanHienThi.thu}, {ngayTuanHienThi.ngayThang}
                    {ngayTuanHienThi.laHomNay ? ' · Hôm nay' : ''}
                  </span>
                  <span className="tabular-nums">{lichNgayChon.length} việc</span>
                </div>

                {/* Danh sách thẻ phẳng */}
                {lichNgayChon.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-600">
                    Chưa có lịch làm việc cho ngày này.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {lichNgayChon.map((lich) => renderTheLichMobile(lich))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* CHẾ ĐỘ 2: GOOGLE CALENDAR THEO THÁNG (Desktop: Lưới chi tiết | Mobile: Lưới chấm Google Calendar + Bấm vào xem chi tiết ngày bên dưới) */}
          {cheDoXem === 'thang' && (
            <>
              {/* DESKTOP: LƯỚI THÁNG ĐẦY ĐỦ */}
              <div className="hidden sm:block bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <div className="min-w-[840px]">
                    {/* Header Thứ */}
                    <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200/80 text-center py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <div>Thứ 2</div>
                      <div>Thứ 3</div>
                      <div>Thứ 4</div>
                      <div>Thứ 5</div>
                      <div>Thứ 6</div>
                      <div>Thứ 7</div>
                      <div>Chủ Nhật</div>
                    </div>

                    {/* Lưới ngày */}
                    <div className="grid grid-cols-7 divide-x divide-y divide-slate-200/70">
                      {luoiNgayThang.map((oNgay) => {
                        const lichNgay = dsLichLoc.filter((l) => l.ngay === oNgay.iso);

                        return (
                          <div
                            key={oNgay.iso}
                            className={cn(
                              'min-h-[120px] p-2 flex flex-col gap-1 transition group',
                              !oNgay.trongThang && 'bg-slate-50/50 text-slate-400',
                              oNgay.laHomNay && 'bg-emerald-50/30'
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={cn(
                                  'text-xs font-bold size-6 rounded-full flex items-center justify-center tabular-nums',
                                  oNgay.laHomNay
                                    ? 'bg-emerald-600 text-white'
                                    : oNgay.trongThang
                                    ? 'text-slate-800'
                                    : 'text-slate-400'
                                )}
                              >
                                {oNgay.ngaySo}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleMoThemNhanh(oNgay.iso, '09:00')}
                                className="opacity-0 group-hover:opacity-100 size-5 rounded bg-slate-100 hover:bg-emerald-100 text-slate-600 hover:text-emerald-700 flex items-center justify-center transition cursor-pointer"
                              >
                                <Plus className="size-3" />
                              </button>
                            </div>

                            <div className="space-y-1 mt-0.5">
                              {lichNgay.slice(0, 3).map((lich) => {
                                const { chuTriId, dsHoTroIds, coNguoiHoTro, laLichDiHoTro } = layThongTinHoTroLich(
                                  lich,
                                  nhanSuLoc,
                                  nguoiDungHienTai?.id
                                );
                                const chuTriNS = mapNhanSu.get(chuTriId);
                                const tenChuTriRutGon = rutGonTenNhanVienQuyChuan(chuTriNS?.ho_va_ten);
                                const infoH = taoTieuDeLichHienThi(lich);
                                const daXong = lich.trang_thai === 'da_hoan_thanh';
                                const daHuy = lich.trang_thai === 'huy';
                                const laDoiLich = lich.trang_thai === 'doi_lich';
                                const laQuaHanChuaBaoCao = kiemTraLichChuaBaoCao(lich, { homNayISO, phutHienTai });
                                const ns = chuTriNS;
                                const tenNVRutGon = tenChuTriRutGon;

                                return (
                                  <div
                                    key={lich.id}
                                    onClick={() => {
                                      setLichDangSua(lich);
                                      setMoModal(true);
                                    }}
                                    className={cn(
                                      'px-1.5 py-1 rounded text-[11px] font-semibold truncate cursor-pointer border flex items-center justify-between gap-1',
                                      daHuy
                                        ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                                        : daXong
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                        : laQuaHanChuaBaoCao
                                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                                        : laDoiLich
                                        ? 'bg-purple-50 border-purple-200 text-purple-800'
                                        : laLichDiHoTro
                                        ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-bold border-l-2 border-l-indigo-600'
                                        : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                                    )}
                                    title={infoH.tieuDeChinh}
                                  >
                                    <div className="flex items-center gap-1 truncate min-w-0">
                                      {laLichDiHoTro && (
                                        <span className="px-1 py-0.2 rounded text-[9.5px] font-black bg-indigo-600 text-white shrink-0">
                                          H.TRỢ
                                        </span>
                                      )}
                                      <span className="font-extrabold text-[10px] tabular-nums shrink-0">{lich.gio_bat_dau}</span>
                                      <span className="truncate">{infoH.tieuDeChinh}</span>
                                    </div>
                                    {ns && (
                                      <div className="inline-flex items-center gap-1 bg-white/90 pl-0.5 pr-1 py-0.2 rounded-full shrink-0" title={ns.ho_va_ten}>
                                        <DaiDien
                                          ten={ns.ho_va_ten}
                                          anh={ns.url_anh_dai_dien}
                                          kich_thuoc="xs"
                                          className="size-3.5 text-[7px] shrink-0"
                                        />
                                        <span className="text-[9px] font-bold text-slate-700">
                                          {tenNVRutGon}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                              {lichNgay.length > 3 && (
                                <div className="text-[10px] font-bold text-slate-500 pl-1">
                                  +{lichNgay.length - 3} lịch khác
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* MOBILE: LỊCH THÁNG KIỂU GOOGLE CALENDAR (Đánh dấu chấm trên ngày có lịch, bấm vào hiện chi tiết bên dưới) */}
              {/* GIAO DIỆN MOBILE (< 640px): Lưới lịch tháng sạch + Danh sách phẳng bên dưới */}
              <div className="sm:hidden space-y-3">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3">
                  {/* Header Thứ */}
                  <div className="grid grid-cols-7 text-center pb-2 mb-1 border-b border-slate-100 text-xs font-bold text-slate-500">
                    <div>T2</div>
                    <div>T3</div>
                    <div>T4</div>
                    <div>T5</div>
                    <div>T6</div>
                    <div>T7</div>
                    <div className="text-rose-500">CN</div>
                  </div>

                  {/* Lưới 7 cột */}
                  <div className="grid grid-cols-7 gap-y-1">
                    {luoiNgayThang.map((oNgay) => {
                      const lichNgay = dsLichLoc.filter((l) => l.ngay === oNgay.iso);
                      const dangChon = ngayChonTrongThang === oNgay.iso;
                      const coLich = lichNgay.length > 0;

                      return (
                        <button
                          key={oNgay.iso}
                          type="button"
                          onClick={() => setNgayChonTrongThang(oNgay.iso)}
                          className={cn(
                            'h-12 rounded-xl flex flex-col items-center justify-center relative transition cursor-pointer',
                            !oNgay.trongThang && 'opacity-30',
                            dangChon
                              ? 'bg-[#107555] text-white'
                              : oNgay.laHomNay
                              ? 'bg-emerald-50 text-[#107555] border border-emerald-200'
                              : coLich
                              ? 'bg-emerald-50/40 text-slate-900'
                              : 'text-slate-700 hover:bg-slate-50'
                          )}
                        >
                          <span className="text-[13px] font-bold tabular-nums leading-none">
                            {oNgay.ngaySo}
                          </span>
                          <div className="h-2 flex items-center justify-center gap-0.5 mt-1">
                            {coLich && (
                              <span
                                className={cn(
                                  'size-1.5 rounded-full',
                                  dangChon ? 'bg-white' : 'bg-[#107555]'
                                )}
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Danh sách lịch hẹn của ngày đang chọn (thẻ phẳng trực tiếp, không lồng khung) */}
                {(() => {
                  const lichNgayChon = dsLichLoc.filter((l) => l.ngay === ngayChonTrongThang);
                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[13px] font-semibold text-slate-600 px-0.5">
                        <span>Ngày {formatNgay(ngayChonTrongThang)}</span>
                        <span className="tabular-nums">{lichNgayChon.length} việc</span>
                      </div>

                      {lichNgayChon.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-600">
                          Chưa có lịch làm việc cho ngày này.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {lichNgayChon.map((lich) => renderTheLichMobile(lich))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </>
          )}

          {/* CHẾ ĐỘ 3: DANH SÁCH CHI TIẾT THEO NGÀY */}
          {cheDoXem === 'danh_sach' && (
            <>
              {/* Mobile (< 640px): Agenda phẳng */}
              <div className="sm:hidden space-y-4">
                {nhomLichTheoNgay.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-600">
                    Chưa có lịch làm việc nào.
                  </div>
                ) : (
                  nhomLichTheoNgay.map(([ngayISO, danhSachTrongNgay]) => (
                    <div key={ngayISO} className="space-y-2.5">
                      <div className="flex items-center justify-between text-[13px] font-semibold text-slate-600 px-0.5">
                        <span>
                          {formatNgay(ngayISO)}
                          {ngayISO === homNayISO ? ' · Hôm nay' : ''}
                        </span>
                        <span className="tabular-nums">{danhSachTrongNgay.length} việc</span>
                      </div>
                      <div className="space-y-3">
                        {danhSachTrongNgay.map((lich) => renderTheLichMobile(lich))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop */}
              <div className="hidden sm:block space-y-3">
              {nhomLichTheoNgay.length === 0 ? (
                <div className="py-16 bg-white rounded-2xl border border-dashed border-slate-200 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-500">
                    Chưa có lịch gặp khách hàng trong khoảng thời gian này
                  </p>
                  <button
                    type="button"
                    onClick={() => handleMoThemNhanh(homNayISO, '09:00')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    <Plus className="size-3.5" /> Đăng ký lịch gặp ngay
                  </button>
                </div>
              ) : (
                nhomLichTheoNgay.map(([ngayISO, danhSachTrongNgay]) => {
                  const laHomNay = ngayISO === homNayISO;
                  return (
                    <div
                      key={ngayISO}
                      className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden"
                    >
                      <div
                        className={cn(
                          'px-4 py-2.5 border-b border-slate-100 flex items-center justify-between',
                          laHomNay ? 'bg-emerald-50/70' : 'bg-slate-50/70'
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <CalendarIcon
                            className={cn('size-4', laHomNay ? 'text-emerald-700' : 'text-slate-500')}
                          />
                          <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                            {formatNgay(ngayISO)}
                          </span>
                          {laHomNay && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                              Hôm nay
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold text-slate-500">
                          {danhSachTrongNgay.length} cuộc hẹn
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {danhSachTrongNgay.map((lich) => {
                          const infoH = taoTieuDeLichHienThi(lich);
                          const { chuTriId, dsHoTroIds, coNguoiHoTro, laLichDiHoTro } = layThongTinHoTroLich(
                            lich,
                            nhanSuLoc,
                            nguoiDungHienTai?.id
                          );
                          const chuTriNS = mapNhanSu.get(chuTriId);
                          const tenChuTriRutGon = rutGonTenNhanVienQuyChuan(chuTriNS?.ho_va_ten);
                          const ns = chuTriNS;
                          const tenNVRutGon = tenChuTriRutGon;
                          const tenCacBanHoTro = dsHoTroIds
                            .map((id) => rutGonTenNhanVienQuyChuan(mapNhanSu.get(id)?.ho_va_ten))
                            .filter(Boolean)
                            .join(', ');
                          const daXong = lich.trang_thai === 'da_hoan_thanh';
                          const daHuy = lich.trang_thai === 'huy';
                          const laDoiLich = lich.trang_thai === 'doi_lich';
                          const laQuaHanChuaBaoCao = kiemTraLichChuaBaoCao(lich, { homNayISO, phutHienTai });

                          return (
                            <div
                              key={lich.id}
                              onClick={() => {
                                setLichDangSua(lich);
                                setMoModal(true);
                              }}
                              className={cn(
                                'p-3.5 hover:bg-slate-50/80 transition flex items-center justify-between gap-3 cursor-pointer group active:scale-[0.99] select-none',
                                daHuy
                                  ? 'bg-slate-50/60 opacity-60'
                                  : laDoiLich
                                  ? 'bg-purple-50/40 text-purple-950'
                                  : daXong
                                  ? 'bg-emerald-50/40'
                                  : laQuaHanChuaBaoCao
                                  ? 'bg-amber-50/60 border-l-4 border-l-amber-500'
                                  : laLichDiHoTro
                                  ? 'bg-indigo-50/40 border-l-4 border-l-indigo-600 border-indigo-200'
                                  : 'bg-white hover:bg-slate-50/80'
                              )}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {/* Dấu hiệu Icon: Hỗ trợ rõ ràng thay vì icon VP/Công tác */}
                                <div
                                  className={cn(
                                    'size-8 rounded-xl flex items-center justify-center shrink-0 border shadow-2xs',
                                    laLichDiHoTro
                                      ? 'bg-indigo-600 border-indigo-600 text-white'
                                      : 'bg-slate-100 border-slate-200 text-slate-600'
                                  )}
                                  title={laLichDiHoTro ? `Lịch đi hỗ trợ cùng ${chuTriNS?.ho_va_ten || 'chủ trì'}` : 'Lịch làm việc'}
                                >
                                  {laLichDiHoTro ? (
                                    <Users className="size-4 stroke-[2.5]" />
                                  ) : (
                                    <Clock className="size-4" />
                                  )}
                                </div>

                                {/* Thông tin chính: Giờ + Avatar + Tên NV quy chuẩn + Badge Hỗ trợ + Trạng thái KQ + Tiêu đề */}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {laLichDiHoTro && (
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-black uppercase tracking-wide bg-indigo-600 text-white shadow-xs">
                                        <Users className="size-3.5 stroke-[2.5]" />
                                        <span>ĐI HỖ TRỢ</span>
                                      </span>
                                    )}
                                    <span className={cn('text-xs font-bold tabular-nums text-slate-500', daHuy && 'line-through')}>
                                      {lich.gio_bat_dau} - {lich.gio_ket_thuc}
                                    </span>
                                    {chuTriNS && (
                                      <div className="inline-flex items-center gap-1.5 bg-slate-100 pl-0.5 pr-2 py-0.5 rounded-full" title={chuTriNS.ho_va_ten}>
                                        <DaiDien
                                          ten={chuTriNS.ho_va_ten}
                                          anh={chuTriNS.url_anh_dai_dien}
                                          kich_thuoc="xs"
                                          className="size-4.5 text-[8.5px] shrink-0"
                                        />
                                        <span className="text-[11px] font-black text-slate-900">
                                          {tenChuTriRutGon}
                                        </span>
                                        {dsHoTroIds.length > 0 && tenCacBanHoTro && (
                                          <span className="text-[10.5px] text-slate-600 font-semibold">
                                            +{tenCacBanHoTro}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                    {lich.ket_qua && (
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-100/90 text-emerald-800 border border-emerald-200">
                                        Đã ghi KQ
                                      </span>
                                    )}
                                    {daHuy && (
                                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700">
                                        Đã hủy
                                      </span>
                                    )}
                                  </div>

                                  <h4
                                    className={cn(
                                      'text-sm font-bold leading-snug mt-0.5 truncate',
                                      daHuy
                                        ? 'line-through text-slate-400 font-normal'
                                        : daXong
                                        ? 'text-slate-700 font-semibold'
                                        : 'text-slate-900'
                                    )}
                                  >
                                    {infoH.tieuDeChinh}
                                  </h4>
                                </div>
                              </div>

                              {/* Cột thao tác bên phải: Dấu check hoàn thành (mở modal KQ) + Nút Xóa */}
                              <div className="flex items-center gap-2 shrink-0">
                                {!daHuy && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      moFormNhapKetQua(lich, e);
                                    }}
                                    className={cn(
                                      'size-8 rounded-lg border flex items-center justify-center transition cursor-pointer active:scale-95 shadow-2xs',
                                      daXong
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : laQuaHanChuaBaoCao
                                        ? 'bg-amber-100 border-amber-300 text-amber-700 hover:bg-amber-200 ring-1 ring-amber-300/60'
                                        : laDoiLich
                                        ? 'bg-purple-50 border-purple-200 text-purple-600'
                                        : 'bg-white border-slate-300 text-slate-300 hover:border-emerald-500 hover:text-emerald-600 hover:bg-emerald-50/50'
                                    )}
                                    title={
                                      daXong
                                        ? 'Đã xong (Bấm xem/sửa kết quả)'
                                        : laQuaHanChuaBaoCao
                                        ? 'Quá hạn chưa báo cáo kết quả - Bấm để ghi KQ ngay!'
                                        : laDoiLich
                                        ? 'Đã dời lịch hẹn'
                                        : 'Bấm để ghi kết quả / hoàn thành'
                                    }
                                  >
                                    {laQuaHanChuaBaoCao ? (
                                      <AlertCircle className="size-4.5 stroke-[2.5]" />
                                    ) : (
                                      <Check className="size-4.5 stroke-[3]" />
                                    )}
                                  </button>
                                )}

                                
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            </>
          )}
        </>
      )}


      {/* Modal Đăng ký / Chỉnh sửa lịch */}
      <FormLichGapModal
        mo={moModal}
        khi_dong={() => {
          setMoModal(false);
          setLichDangSua(null);
        }}
        dang_sua={lichDangSua}
        gia_tri_mac_dinh={giaTriMacDinhModal}
        dsLichHienCo={dsLich}
        dsKhachHang={dsKhachHangHieuLuc}
        dsNguoiLienHe={dsNguoiLienHe}
        dsNhanSu={dsNhanSu}
        dsDuAn={dsDuAnHieuLuc}
        nguoiDungId={nguoiDungHienTai?.id}
        chiNhanhMacDinhId={nguoiDungHienTai?.chi_nhanh_id}
        khi_luu={handleLuuLich}
        khi_xoa={handleXoaLich}
        dang_xu_ly={dangLuu}
      />
      {/* Modal Tạo Yêu Cầu Hỗ Trợ */}
      <ModalTaoYeuCauPhoiHop
        mo={moModalTaoYeuCau}
        onDong={() => setMoModalTaoYeuCau(false)}
        duAnMacDinh={duAnChoYeuCau}
        danhSachDuAn={dsDuAnHieuLuc}
        nguoiDungHienTai={nguoiDungHienTai}
        onTaoThanhCong={(ycMoi) => {
          setDanhSachYeuCau((prev) => [ycMoi, ...prev.filter((x) => x.id !== ycMoi.id)]);
        }}
      />


      {/* MODAL NHẬP KẾT QUẢ CÔNG VIỆC KHI BẤM HOÀN THÀNH */}
      {modalKetQua.mo && modalKetQua.lich && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => !dangLuuKetQua && setModalKetQua({ mo: false, lich: null })}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header modal */}
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                  <CheckCircle2 className="size-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Ghi nhận kết quả công việc
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {modalKetQua.lich.gio_bat_dau} - {modalKetQua.lich.gio_ket_thuc} • Ngày {formatNgay(modalKetQua.lich.ngay)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalKetQua({ mo: false, lich: null })}
                disabled={dangLuuKetQua}
                className="size-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center transition cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Form nội dung */}
            <form onSubmit={handleLuuKetQuaHoanThanh} className="p-4 space-y-3.5">
              {/* Tên việc */}
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                  Nội dung công tác / việc VP
                </span>
                <span className="font-bold text-slate-800 leading-snug block">
                  {taoTieuDeLichHienThi(modalKetQua.lich).tieuDeChinh}
                </span>
                {modalKetQua.lich.ten_khach_hang && (
                  <span className="text-[11.5px] text-slate-500 font-medium block mt-0.5">
                    Khách hàng: {modalKetQua.lich.ten_khach_hang}
                  </span>
                )}
              </div>

              {/* Ô nhập kết quả */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  Kết quả đạt được <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={noiDungKetQuaNhap}
                  onChange={(e) => setNoiDungKetQuaNhap(e.target.value)}
                  placeholder="Ghi nhận tóm tắt kết quả: Đã gặp ai, nội dung trao đổi, tiến độ hoặc bước tiếp theo..."
                  rows={4}
                  autoFocus
                  required
                  className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
                />
              </div>

              {/* Gợi ý mẫu kết quả nhanh */}
              <div className="space-y-1">
                <span className="text-[10.5px] text-slate-400 font-semibold block">Gợi ý nhanh:</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    'Đã gặp trao đổi, khách đồng ý phương án',
                    'Đã gửi báo giá, hẹn phản hồi tuần sau',
                    'Khách bận, hẹn dời lịch sang ngày khác',
                    'Đã hoàn thành công việc theo kế hoạch'
                  ].map((goiY) => (
                    <button
                      key={goiY}
                      type="button"
                      onClick={() => setNoiDungKetQuaNhap(goiY)}
                      className="text-[10.5px] px-2 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-600 transition border border-slate-200/60 cursor-pointer"
                    >
                      {goiY}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nút hành động */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                {modalKetQua.lich.trang_thai === 'da_hoan_thanh' ? (
                  <button
                    type="button"
                    onClick={handleHuyHoanThanh}
                    disabled={dangLuuKetQua}
                    className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Bỏ hoàn thành
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalKetQua({ mo: false, lich: null })}
                    disabled={dangLuuKetQua}
                    className="h-8.5 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={dangLuuKetQua || !noiDungKetQuaNhap.trim()}
                    className="h-8.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer"
                  >
                    {dangLuuKetQua ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        <span>Đang lưu...</span>
                      </>
                    ) : (
                      <>
                        <Check className="size-3.5" />
                        <span>Lưu kết quả &amp; Hoàn thành</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Sheet Bộ lọc Mobile */}
      {laQuanLy && (
        <Ban_Ve
          mo={moBoLocMobile}
          onDong={() => setMoBoLocMobile(false)}
          tieu_de="Bộ lọc lịch làm việc"
          kich_thuoc="sm"
          cuoi={
            <>
              <button
                type="button"
                onClick={() => {
                  setChiNhanhLoc('tat_ca');
                  setNhanSuLoc('tat_ca');
                  setMoBoLocMobile(false);
                }}
                className="h-11 px-4 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Đặt lại
              </button>
              <button
                type="button"
                onClick={() => setMoBoLocMobile(false)}
                className="h-11 px-5 rounded-xl bg-[#107555] text-white text-sm font-bold cursor-pointer"
              >
                Áp dụng
              </button>
            </>
          }
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Chi nhánh</label>
              <select
                value={chiNhanhLoc}
                onChange={(e) => setChiNhanhLoc(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="tat_ca">Tất cả chi nhánh</option>
                {dsChiNhanh.map((cn) => (
                  <option key={cn.id} value={cn.id}>
                    {cn.ten_chi_nhanh}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nhân viên</label>
              <select
                value={nhanSuLoc}
                onChange={(e) => setNhanSuLoc(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="tat_ca">Tất cả nhân viên Sale</option>
                {dsNhanSuSale.map((ns) => (
                  <option key={ns.id} value={ns.id}>
                    {ns.ho_va_ten}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Ban_Ve>
      )}

      {/* FAB Lên lịch làm việc Mobile */}
      <NutFAB
        onClick={() => {
          const ngayMacDinh =
            cheDoXem === 'tuan'
              ? ngayTuanHienThi.iso
              : cheDoXem === 'thang'
              ? ngayChonTrongThang
              : homNayISO;
          setGiaTriMacDinhModal({
            ngay: ngayMacDinh,
            gio_bat_dau: '08:30'
          });
          setLichDangSua(null);
          setMoModal(true);
        }}
        nhan="Lên lịch làm việc"
      />

    </Bo_Cuc_Trang>
  );
}

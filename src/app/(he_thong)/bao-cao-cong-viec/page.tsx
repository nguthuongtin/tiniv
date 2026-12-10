'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  FileText,
  CalendarDays,
  Trash2,
  Pencil,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  FolderKanban,
  Check,
  Briefcase,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  UserX,
  Users,
  LayoutGrid,
  List,
  Calendar as CalendarIcon,
  Building2,
  Eye,
  Clock,
  Copy,
  X,
  SlidersHorizontal
} from 'lucide-react';
import { cn } from '../../../thu_vien/utils/cn';
import { formatNgay } from '../../../thu_vien/utils/format_ngay';
import useStoreXacThuc from '../../../thu_vien/zustand/store_xac_thuc';
import type { BaoCaoCongViec, ChiTietBaoCaoCongViec } from '../../../thu_vien/types/bao_cao_cong_viec';
import type { NhanSu, PhongBan, VaiTro } from '../../../thu_vien/types/nhan_su';
import type {
  CapNhatBaoCaoCongViecDTO,
  DieuKienLocBaoCaoCongViec,
  TaoMoiBaoCaoCongViecDTO
} from '../../../dich_vu/bao_cao_cong_viec/dich_vu_bao_cao_cong_viec';
import {
  danhSachBaoCaoCongViec,
  taoBaoCaoCongViecMoi,
  capNhatBaoCaoCongViec,
  xoaMemBaoCaoCongViec
} from '../../../dich_vu/bao_cao_cong_viec/dich_vu_bao_cao_cong_viec';
import { danhSachPhongBan } from '../../../dich_vu/co_cau_to_chuc/dich_vu_phong_ban';
import { danhSachVaiTro } from '../../../dich_vu/nhan_su/dich_vu_vai_tro';
import {
  coQuyen,
  layPhamViPhongBan,
  duocXemBaoCaoCuaNhanVien,
  duocXemHoSoDuAn
} from '../../../thu_vien/phan_quyen/kiem_tra_quyen';
import type { HoSoDuAn } from '../../../thu_vien/types/du_an';
import { dongBoBaoCaoNgaySangKeHoachTuan } from '../../../dich_vu/ke_hoach/dich_vu_dong_bo_tac_nghiep';
import FormBaoCaoCongViecDrawer from '../../../thanh_phan/bao_cao_cong_viec/form_bao_cao_cong_viec_drawer';
import {
  layCauHinhDongBoBaoCaoNgay,
  kiemTraNhanSuCanBaoCao,
  type CauHinhDongBoBaoCaoNgay
} from '../../../dich_vu/cau_hinh/dich_vu_cau_hinh_dong_bo_bao_cao';
import { DinhDangNoiDungCongViec, phanTichNoiDungBaoCao } from '../../../thu_vien/utils/dinh_dang_bao_cao';
import { Nut, Rong, Bo_Cuc_Trang, ToLichNgay, ThanhSoLieu, Ban_Ve, ThanhTabTruot, NutFAB } from '../../../thanh_phan/ui';

interface ThongBaoToast {
  id: number;
  dang: 'thanh_cong' | 'loi';
  noi_dung: string;
}

const formatYYYYMMDD = (d: Date): string => {
  const nam = d.getFullYear();
  const thang = String(d.getMonth() + 1).padStart(2, '0');
  const ngay = String(d.getDate()).padStart(2, '0');
  return `${nam}-${thang}-${ngay}`;
};

const NGAY_HOM_NAY = formatYYYYMMDD(new Date());

const layBatDauTuan = (ngayChon: Date = new Date()): Date => {
  const d = new Date(ngayChon);
  const thu = d.getDay();
  const delta = d.getDate() - thu + (thu === 0 ? -6 : 1);
  return new Date(d.setDate(delta));
};

const layDanhSachChiTiet = (bccv: BaoCaoCongViec): ChiTietBaoCaoCongViec[] => {
  if (bccv.danh_sach_chi_tiet && Array.isArray(bccv.danh_sach_chi_tiet) && bccv.danh_sach_chi_tiet.length > 0) {
    return bccv.danh_sach_chi_tiet.filter((ct) => ct && ct.noi_dung && ct.noi_dung.trim().length > 0);
  }
  if (bccv.noi_dung_thuc_hien && bccv.noi_dung_thuc_hien.trim().length > 0) {
    return [{ du_an_id: bccv.du_an_id ?? null, noi_dung: bccv.noi_dung_thuc_hien }];
  }
  return [];
};

const layDanhSachDuAnTrongBaoCao = (bccv: BaoCaoCongViec): string[] => {
  const setIds = new Set<string>();
  const ds = layDanhSachChiTiet(bccv);
  for (const ct of ds) {
    if (ct.du_an_id) setIds.add(ct.du_an_id);
  }
  return Array.from(setIds);
};

export default function TrangBaoCaoCongViec() {
  const { nguoiDungHienTai } = useStoreXacThuc();

  const [dangTai, setDangTai] = useState<boolean>(true);
  const [danhSach, setDanhSach] = useState<BaoCaoCongViec[]>([]);
  const [dsDuAn, setDsDuAn] = useState<HoSoDuAn[]>([]);
  const [dsNhanSu, setDsNhanSu] = useState<NhanSu[]>([]);
  const [dsPhongBan, setDsPhongBan] = useState<PhongBan[]>([]);
  const [dsVaiTro, setDsVaiTro] = useState<VaiTro[]>([]);
  const [cauHinhBaoCao, setCauHinhBaoCao] = useState<CauHinhDongBoBaoCaoNgay>({
    mac_dinh_bat: true,
    theo_nhan_su: {},
    mac_dinh_can_bao_cao: true,
    can_bao_cao_theo_nhan_su: {}
  });

  // Quyền hạn & Chế độ xem
  const [cheDoXem, setCheDoXem] = useState<'bang_tong_hop' | 'lich' | 'danh_sach' | 'ma_tran_tuan'>('bang_tong_hop');
  const [ngayDangXemLich, setNgayDangXemLich] = useState<Date>(new Date());
  const [ngayDangChonLichMobile, setNgayDangChonLichMobile] = useState<string>(NGAY_HOM_NAY);
  const [kieuLich, setKieuLich] = useState<'tuan' | 'thang'>('tuan');
  const [ngayChonTongHop, setNgayChonTongHop] = useState<string>(NGAY_HOM_NAY);
  const [phongBanFilter, setPhongBanFilter] = useState<string>('tat_ca');
  const [nhanVienFilter, setNhanVienFilter] = useState<string>('tat_ca');
  const [tuKhoa, setTuKhoa] = useState<string>('');
  const [tabTongHopMobile, setTabTongHopMobile] = useState<'da_nop' | 'chua_nop'>('da_nop');
  const [kpiDrilldown, setKpiDrilldown] = useState<null | 'tong_nhan_su' | 'da_gui' | 'tam_luu' | 'chua_nop'>(null);
  const [moBoLocMobile, setMoBoLocMobile] = useState(false);

  const [moDrawer, setMoDrawer] = useState(false);
  const [dangSua, setDangSua] = useState<BaoCaoCongViec | null>(null);
  const [ngayTaoMacDinh, setNgayTaoMacDinh] = useState<string | null>(null);
  const [dangXuLyForm, setDangXuLyForm] = useState(false);
  const [loiForm, setLoiForm] = useState<string | null>(null);

  const [dsToast, setDsToast] = useState<ThongBaoToast[]>([]);
  const [dangXuLyKhac, setDangXuLyKhac] = useState<Record<string, boolean>>({});
  const [dangXuatDoc, setDangXuatDoc] = useState<boolean>(false);

  // 1. Đánh giá quyền hạn người dùng hiện tại
  const phamVi = useMemo(() => layPhamViPhongBan(nguoiDungHienTai, dsVaiTro), [nguoiDungHienTai, dsVaiTro]);
  const coQuyenXemPhongBan = useMemo(() => coQuyen(nguoiDungHienTai, 'bao_cao.xem_phong_ban', dsVaiTro), [nguoiDungHienTai, dsVaiTro]);
  const coQuyenXemToanCongTy = useMemo(() => phamVi.toanCongTy || coQuyen(nguoiDungHienTai, 'bao_cao.xem_toan_cong_ty', dsVaiTro), [nguoiDungHienTai, dsVaiTro, phamVi]);
  const laQuanLy = useMemo(() => coQuyenXemToanCongTy || coQuyenXemPhongBan, [coQuyenXemToanCongTy, coQuyenXemPhongBan]);
  const coQuyenXuatFile = useMemo(() => coQuyen(nguoiDungHienTai, 'bao_cao.xuat_file', dsVaiTro) || laQuanLy, [nguoiDungHienTai, dsVaiTro, laQuanLy]);

  // Thiết lập chế độ mặc định theo vai trò khi tải trang lần đầu
  useEffect(() => {
    if (nguoiDungHienTai) {
      if (laQuanLy) {
        setCheDoXem('bang_tong_hop');
      } else {
        setCheDoXem('lich');
      }
    }
  }, [laQuanLy, nguoiDungHienTai]);

  const themToast = useCallback((dang: ThongBaoToast['dang'], noi_dung: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setDsToast((trc) => [...trc, { id, dang, noi_dung }]);
    setTimeout(() => {
      setDsToast((trc) => trc.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const taiLai = useCallback(async () => {
    setDangTai(true);
    try {
      const [kqBccv, kqDa, kqNs, kqPb, kqVt, chBaoCao] = await Promise.all([
        danhSachBaoCaoCongViec({ trang_thai_du_lieu: 'hoat_dong' }),
        import('../../../dich_vu/ho_so_du_an/dich_vu_ho_so_du_an').then((m) => m.danhSachHoSoDuAn({ trang_thai: 'hoat_dong' })),
        import('../../../dich_vu/nhan_su/dich_vu_nhan_su').then((m) => m.danhSachNhanSu({ trang_thai_du_lieu: 'hoat_dong' })),
        danhSachPhongBan(),
        danhSachVaiTro(),
        layCauHinhDongBoBaoCaoNgay(true)
      ]);
      setDanhSach(kqBccv.mang);
      setDsDuAn(kqDa.mang);
      setDsNhanSu(kqNs.mang);
      setDsPhongBan(kqPb.mang);
      setDsVaiTro(kqVt.mang);
      setCauHinhBaoCao(chBaoCao);
    } catch (e) {
      themToast('loi', 'Tải danh sách báo cáo công việc thất bại: ' + (e as Error).message);
    } finally {
      setDangTai(false);
    }
  }, [themToast]);

  useEffect(() => {
    void taiLai();
  }, [taiLai]);

  // Lắng nghe sự kiện tạo mới từ topbar hoặc phím tắt
  useEffect(() => {
    const xuLySuKienThemMoi = () => {
      setDangSua(null);
      setNgayTaoMacDinh(null);
      setLoiForm(null);
      setMoDrawer(true);
    };
    window.addEventListener('ebms:bao_cao_cong_viec:them_moi', xuLySuKienThemMoi);
    return () => window.removeEventListener('ebms:bao_cao_cong_viec:them_moi', xuLySuKienThemMoi);
  }, []);

  // Danh sách phòng ban mà người dùng có quyền quản lý
  const dsPhongBanDuocXem = useMemo(() => {
    if (coQuyenXemToanCongTy) return dsPhongBan;
    return dsPhongBan.filter((pb) => phamVi.danhSachPhongBanIds.includes(pb.id));
  }, [coQuyenXemToanCongTy, dsPhongBan, phamVi]);

  // Danh sách nhân sự thuộc phạm vi quản lý
  const dsNhanSuDuocXem = useMemo(() => {
    if (!nguoiDungHienTai) return [];
    if (coQuyenXemToanCongTy) return dsNhanSu;
    if (coQuyenXemPhongBan) {
      return dsNhanSu.filter((ns) =>
        ns.id === nguoiDungHienTai.id || (ns.phong_ban_id && phamVi.danhSachPhongBanIds.includes(ns.phong_ban_id))
      );
    }
    return dsNhanSu.filter((ns) => ns.id === nguoiDungHienTai.id);
  }, [coQuyenXemToanCongTy, coQuyenXemPhongBan, dsNhanSu, nguoiDungHienTai, phamVi]);

  // Lọc danh sách báo cáo theo phân quyền và bộ lọc
  // Danh sách dự án nhân viên được phép chọn khi lập báo cáo công việc
  const dsDuAnHieuLuc = useMemo(() => {
    if (!nguoiDungHienTai) return [];
    if (coQuyenXemToanCongTy) return dsDuAn;
    const cacIdDangCo = new Set<string>();
    if (dangSua?.du_an_id) cacIdDangCo.add(dangSua.du_an_id);
    dangSua?.danh_sach_chi_tiet?.forEach((ct) => {
      if (ct.du_an_id) cacIdDangCo.add(ct.du_an_id);
    });
    return dsDuAn.filter((da) => cacIdDangCo.has(da.id) || duocXemHoSoDuAn(nguoiDungHienTai, da));
  }, [coQuyenXemToanCongTy, dangSua, dsDuAn, nguoiDungHienTai]);

  const dsBaoCaoHopLe = useMemo(() => {
    return danhSach.filter((b) => {
      // Bản nháp tạm lưu chỉ hiển thị cho chính người tạo; chỉ báo cáo đã gửi mới hiển thị chung
      if (b.trang_thai === 'tam_luu' && b.nhan_vien_id !== nguoiDungHienTai?.id) {
        return false;
      }
      const ns = dsNhanSu.find((x) => x.id === b.nhan_vien_id);
      // Kiểm tra quyền xem
      if (!duocXemBaoCaoCuaNhanVien(nguoiDungHienTai, ns ? { id: ns.id, phong_ban_id: ns.phong_ban_id } : { id: b.nhan_vien_id }, dsVaiTro)) {
        return false;
      }
      // Lọc phòng ban
      if (phongBanFilter !== 'tat_ca') {
        if (!ns || ns.phong_ban_id !== phongBanFilter) return false;
      }
      // Lọc nhân viên
      if (nhanVienFilter !== 'tat_ca') {
        if (b.nhan_vien_id !== nhanVienFilter) return false;
      }
      // Lọc từ khóa
      if (tuKhoa.trim()) {
        const q = tuKhoa.toLowerCase();
        const tenNs = (ns?.ho_va_ten || '').toLowerCase();
        const maNs = (ns?.ma_nhan_vien || '').toLowerCase();
        const ct = layDanhSachChiTiet(b).map((x) => x.noi_dung.toLowerCase()).join(' ');
        if (!tenNs.includes(q) && !maNs.includes(q) && !ct.includes(q)) return false;
      }
      return true;
    });
  }, [danhSach, dsNhanSu, nguoiDungHienTai, dsVaiTro, phongBanFilter, nhanVienFilter, tuKhoa]);

  // Báo cáo cá nhân của tôi
  const dsBaoCaoCuaToi = useMemo(() => {
    if (!nguoiDungHienTai) return [];
    return danhSach.filter((b) => b.nhan_vien_id === nguoiDungHienTai.id);
  }, [danhSach, nguoiDungHienTai]);

  // Handlers
  const moTaoMoi = (ngay?: string) => {
    const ngayChon = ngay || NGAY_HOM_NAY;
    const banGhiCu = dsBaoCaoCuaToi.find((b) => b.ngay_bao_cao === ngayChon);
    if (banGhiCu) {
      setDangSua(banGhiCu);
      setNgayTaoMacDinh(null);
    } else {
      setDangSua(null);
      setNgayTaoMacDinh(ngayChon);
    }
    setLoiForm(null);
    setMoDrawer(true);
  };

  const moChinhSua = (bccv: BaoCaoCongViec) => {
    setDangSua(bccv);
    setNgayTaoMacDinh(null);
    setLoiForm(null);
    setMoDrawer(true);
  };

  const xuLyLuuForm = async (
    data: TaoMoiBaoCaoCongViecDTO | CapNhatBaoCaoCongViecDTO,
    banGhi?: BaoCaoCongViec
  ) => {
    setDangXuLyForm(true);
    setLoiForm(null);
    try {
      const banGhiHienCo = banGhi || (data.ngay_bao_cao ? dsBaoCaoCuaToi.find((b) => b.ngay_bao_cao === data.ngay_bao_cao) : null);
      let bccvDaLuu: BaoCaoCongViec | null = null;
      if (banGhiHienCo) {
        bccvDaLuu = await capNhatBaoCaoCongViec(banGhiHienCo.id, data, nguoiDungHienTai);
        themToast('thanh_cong', data.trang_thai === 'tam_luu' ? 'Đã tạm lưu báo cáo công việc.' : 'Đã cập nhật báo cáo công việc.');
      } else {
        const dtoTaoMoi: TaoMoiBaoCaoCongViecDTO = {
          ...(data as TaoMoiBaoCaoCongViecDTO),
          nhan_vien_id: (data as TaoMoiBaoCaoCongViecDTO).nhan_vien_id ?? nguoiDungHienTai?.id ?? null,
          chi_nhanh_id: (data as TaoMoiBaoCaoCongViecDTO).chi_nhanh_id ?? nguoiDungHienTai?.chi_nhanh_id ?? null,
          phong_ban_id: (data as TaoMoiBaoCaoCongViecDTO).phong_ban_id ?? nguoiDungHienTai?.phong_ban_id ?? null
        };
        bccvDaLuu = await taoBaoCaoCongViecMoi(dtoTaoMoi, nguoiDungHienTai);
        themToast('thanh_cong', data.trang_thai === 'tam_luu' ? 'Đã tạm lưu báo cáo công việc.' : 'Đã nộp báo cáo công việc thành công.');
      }
      if (bccvDaLuu) {
        const banGhiMoi = bccvDaLuu;
        setDanhSach((prev) => {
          const daCo = prev.some((x) => x.id === banGhiMoi.id);
          if (daCo) return prev.map((x) => (x.id === banGhiMoi.id ? banGhiMoi : x));
          return [banGhiMoi, ...prev];
        });
        void dongBoBaoCaoNgaySangKeHoachTuan({
          nhanVienId: bccvDaLuu.nhan_vien_id,
          ngayBaoCao: bccvDaLuu.ngay_bao_cao,
          danhSachChiTiet: bccvDaLuu.danh_sach_chi_tiet ?? [],
          nguoiThucHien: nguoiDungHienTai
        });
      }
      setMoDrawer(false);
      setDangSua(null);
      await taiLai();
    } catch (e) {
      const msg = (e as Error).message;
      setLoiForm(msg);
      themToast('loi', msg);
    } finally {
      setDangXuLyForm(false);
    }
  };

  const xuLyXoa = async (bccv: BaoCaoCongViec) => {
    if (!confirm(`Bạn chắc muốn xóa báo cáo công việc ngày ${bccv.ngay_bao_cao}?`)) return;
    setDangXuLyKhac((t) => ({ ...t, [bccv.id]: true }));
    try {
      await xoaMemBaoCaoCongViec(bccv.id, nguoiDungHienTai);
      themToast('thanh_cong', 'Đã xóa báo cáo công việc.');
      await taiLai();
    } catch (e) {
      themToast('loi', 'Xóa thất bại: ' + (e as Error).message);
    } finally {
      setDangXuLyKhac((t) => {
        const m = { ...t };
        delete m[bccv.id];
        return m;
      });
    }
  };

  // Xuất file CSV
  const xuLyXuatCSV = () => {
    const dsDaGui = dsBaoCaoHopLe.filter((b) => b.trang_thai !== 'tam_luu');
    if (dsDaGui.length === 0) {
      themToast('loi', 'Không có dữ liệu báo cáo đã gửi nào để xuất!');
      return;
    }
    try {
      const header = ['STT', 'HỌ VÀ TÊN & NỘI DUNG CÔNG VIỆC'].join(',');
      const rows: string[] = [];
      let stt = 1;

      for (const bccv of dsDaGui) {
        const ns = dsNhanSu.find((x) => x.id === bccv.nhan_vien_id);
        const dsChiTiet = layDanhSachChiTiet(bccv);
        
        const ten = (ns?.ho_va_ten || 'Nhân viên').toUpperCase();
        let noiDungGop = `${ten}:\n`;
        noiDungGop += dsChiTiet.map((ct) => {
          const info = phanTichNoiDungBaoCao(ct.noi_dung);
          return info.isChuaXong ? `- [CHƯA HOÀN THÀNH] ${info.noiDungSach}` : `- ${info.noiDungSach}`;
        }).join('\n');
        
        const cleanNoiDung = `"${noiDungGop.replace(/"/g, '""')}"`;
        rows.push([stt++, cleanNoiDung].join(','));
      }

      const csvContent = '\uFEFF' + [header, ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `tong_hop_bao_cao_${ngayChonTongHop || NGAY_HOM_NAY}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      themToast('thanh_cong', 'Đã xuất file báo cáo tổng hợp thành công!');
    } catch (err: any) {
      themToast('loi', 'Xuất file thất bại: ' + (err?.message || 'Lỗi'));
    }
  };

  // Sao chép nhanh văn bản tổng hợp báo cáo ngày để gửi Zalo / Telegram / Email
  const saoChepTongHopNgay = () => {
    if (thongKeNgayTongHop.daNop.length === 0) {
      themToast('loi', 'Chưa có báo cáo nào trong ngày để sao chép!');
      return;
    }

    let text = `TỔNG HỢP BÁO CÁO CÔNG VIỆC NGÀY ${formatNgay(ngayChonTongHop)}\n`;
    text += `(Đã nộp: ${thongKeNgayTongHop.daNop.length}/${thongKeNgayTongHop.tong} nhân sự)\n\n`;

    thongKeNgayTongHop.daNop.forEach((ns, index) => {
      const bccv = thongKeNgayTongHop.dsBaoCao.find((b) => b.nhan_vien_id === ns.id);
      if (!bccv) return;
      const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || '';
      const dsChiTiet = layDanhSachChiTiet(bccv);

      text += `${index + 1}. ${ns.ho_va_ten} ${pb ? `(${pb})` : ''}:\n`;
      dsChiTiet.forEach((ct, i) => {
        const info = phanTichNoiDungBaoCao(ct.noi_dung);
        const dongText = info.isChuaXong ? `[CHƯA HOÀN THÀNH] ${info.noiDungSach}` : info.noiDungSach;
        text += `   - ${dongText}\n`;
      });
      text += `\n`;
    });

    if (thongKeNgayTongHop.chuaNop.length > 0) {
      text += `Chưa nộp (${thongKeNgayTongHop.chuaNop.length}): ${thongKeNgayTongHop.chuaNop.map((x) => x.ho_va_ten).join(', ')}\n`;
    }

    navigator.clipboard.writeText(text).then(
      () => themToast('thanh_cong', 'Đã sao chép tổng hợp báo cáo ngày vào clipboard!'),
      () => themToast('loi', 'Không thể sao chép vào bộ nhớ tạm')
    );
  };

  // Sao chép báo cáo của 1 nhân viên cụ thể
  const saoChepBaoCaoNhanVien = (ns: NhanSu, bccv: BaoCaoCongViec) => {
    const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || '';
    const dsChiTiet = layDanhSachChiTiet(bccv);

    let text = `${ns.ho_va_ten} ${pb ? `(${pb})` : ''} - Báo cáo ngày ${formatNgay(bccv.ngay_bao_cao)}:\n`;
    dsChiTiet.forEach((ct, i) => {
      const info = phanTichNoiDungBaoCao(ct.noi_dung);
      const dongText = info.isChuaXong ? `[CHƯA HOÀN THÀNH] ${info.noiDungSach}` : info.noiDungSach;
      text += `${i + 1}. ${dongText}\n`;
    });

    navigator.clipboard.writeText(text).then(
      () => themToast('thanh_cong', `Đã sao chép báo cáo của ${ns.ho_va_ten}!`),
      () => themToast('loi', 'Không thể sao chép vào bộ nhớ tạm')
    );
  };

  // Tính toán tuần & tháng cho Chế độ xem Lịch Cá Nhân
  const ngayTrongTuan = useMemo(() => {
    const dauTuan = layBatDauTuan(ngayDangXemLich);
    const arr: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(dauTuan);
      d.setDate(dauTuan.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, [ngayDangXemLich]);

  const ngayTrongThang = useMemo(() => {
    const y = ngayDangXemLich.getFullYear();
    const m = ngayDangXemLich.getMonth();
    const dauThang = new Date(y, m, 1);
    const cuoiThang = new Date(y, m + 1, 0);

    // Padding ngày đầu tháng
    const dayOfWeek = dauThang.getDay();
    const padTruoc = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

    const arr: { date: Date; trongThang: boolean }[] = [];
    for (let i = padTruoc; i > 0; i--) {
      const d = new Date(y, m, 1 - i);
      arr.push({ date: d, trongThang: false });
    }
    for (let i = 1; i <= cuoiThang.getDate(); i++) {
      arr.push({ date: new Date(y, m, i), trongThang: true });
    }
    // Padding ngày cuối tháng
    const tongSo = arr.length;
    const padSau = (7 - (tongSo % 7)) % 7;
    for (let i = 1; i <= padSau; i++) {
      arr.push({ date: new Date(y, m + 1, i), trongThang: false });
    }
    return arr;
  }, [ngayDangXemLich]);

  // Thống kê tổng hợp ngày (cho cấp quản lý)
  const thongKeNgayTongHop = useMemo(() => {
    const dsBaoCaoTrongNgay = dsBaoCaoHopLe.filter((b) => b.ngay_bao_cao === ngayChonTongHop);
    const mapBaoCao = new Map(dsBaoCaoTrongNgay.map((b) => [b.nhan_vien_id, b]));

    const nhanSuTrongPhamVi = dsNhanSuDuocXem.filter((ns) => {
      if (phongBanFilter !== 'tat_ca' && ns.phong_ban_id !== phongBanFilter) return false;
      return kiemTraNhanSuCanBaoCao(ns.id, cauHinhBaoCao);
    });

    const daGui: NhanSu[] = [];
    const tamLuu: NhanSu[] = [];
    const chuaNop: NhanSu[] = [];

    for (const ns of nhanSuTrongPhamVi) {
      const bc = mapBaoCao.get(ns.id);
      if (!bc) {
        chuaNop.push(ns);
      } else if (bc.trang_thai === 'tam_luu') {
        tamLuu.push(ns);
        chuaNop.push(ns);
      } else {
        daGui.push(ns);
      }
    }

    return {
      tong: nhanSuTrongPhamVi.length,
      daGui,
      tamLuu,
      daNop: daGui,
      chuaNop,
      dsBaoCao: dsBaoCaoTrongNgay
    };
  }, [dsBaoCaoHopLe, ngayChonTongHop, dsNhanSuDuocXem, phongBanFilter, cauHinhBaoCao]);

  const chonTenDuAn = (id: string | null | undefined): string => {
    if (!id) return '';
    return dsDuAn.find((x) => x.id === id)?.ten_du_an ?? `DA#${id.slice(0, 6)}`;
  };

  // Xuất file Word (.doc) tổng hợp báo cáo ngày của tất cả mọi người trong ngày
  const xuatWordTongHopNgay = async () => {
    if (thongKeNgayTongHop.tong === 0) {
      themToast('loi', 'Không có dữ liệu nhân sự trong phạm vi để xuất báo cáo!');
      return;
    }

    try {
      setDangXuatDoc(true);
      await new Promise((r) => setTimeout(r, 40));

      const ngayStr = formatNgay(ngayChonTongHop);
      const ngayTaoStr = formatNgay(NGAY_HOM_NAY);

      // Bảng nhân sự đã nộp báo cáo
      let rowsDaNop = '';
      if (thongKeNgayTongHop.daNop.length === 0) {
        rowsDaNop = '<tr><td colspan="4" style="text-align: center; padding: 14px; font-style: italic; color: #6b7280;">Chưa có nhân sự nào nộp báo cáo trong ngày này.</td></tr>';
      } else {
        thongKeNgayTongHop.daNop.forEach((ns, idx) => {
          const bccv = thongKeNgayTongHop.dsBaoCao.find((b) => b.nhan_vien_id === ns.id);
          if (!bccv) return;
          const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || '-';
          const chucVu = ns.chuc_vu ? ` - ${ns.chuc_vu}` : '';
          const dsChiTiet = layDanhSachChiTiet(bccv);

          // Danh sách công việc
          let viecHtml = '';
          if (dsChiTiet.length === 0) {
            viecHtml = 'Chưa nhập nội dung chi tiết';
          } else {
            viecHtml = dsChiTiet.map((ct, i) => {
              const daTen = ct.du_an_id ? chonTenDuAn(ct.du_an_id) : '';
              const info = phanTichNoiDungBaoCao(ct.noi_dung);
              const prefixRed = info.isChuaXong ? '<b style="color: #dc2626;">[CHƯA HOÀN THÀNH] </b>' : '';
              return `<div style="margin-bottom: 4px;"><b>${i + 1}.</b> ${prefixRed}${info.noiDungSach}${daTen ? ` <i>[Dự án: ${daTen}]</i>` : ''}</div>`;
            }).join('');
          }

          rowsDaNop += `
            <tr>
              <td style="text-align: center; vertical-align: top; padding: 6px;">${idx + 1}</td>
              <td style="vertical-align: top; padding: 6px;">
                <b>${ns.ho_va_ten}</b>
              </td>
              <td style="vertical-align: top; padding: 6px;">
                ${pb}${chucVu}
              </td>
              <td style="vertical-align: top; padding: 6px; line-height: 1.4;">
                ${viecHtml}
              </td>
            </tr>
          `;
        });
      }

      const docHtml = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <meta charset="utf-8">
          <title>Báo cáo tổng hợp công việc ngày ${ngayStr}</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            @page Section1 {
              size: 841.9pt 595.3pt; /* A4 Landscape */
              mso-page-orientation: landscape;
              margin: 1.5cm 1.5cm 1.5cm 1.5cm;
            }
            div.Section1 {
              page: Section1;
            }
            body {
              font-family: Arial, Helvetica, sans-serif;
              font-size: 10.5pt;
              color: #111827;
              line-height: 1.4;
            }
            table {
              font-family: Arial, Helvetica, sans-serif;
            }
            .header-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
            }
            .header-table td {
              border: none;
              padding: 2px 0;
              vertical-align: top;
            }
            .doc-title {
              text-align: center;
              font-size: 15pt;
              font-weight: bold;
              text-transform: uppercase;
              margin-top: 10px;
              margin-bottom: 16px;
              color: #0f2744;
            }
            .data-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 8px;
            }
            .data-table th {
              background-color: #1f4788;
              color: #ffffff;
              font-weight: bold;
              font-size: 9.5pt;
              padding: 7px 6px;
              border: 1px solid #1f4788;
              text-align: left;
            }
            .data-table th.center {
              text-align: center;
            }
            .data-table td {
              border: 1px solid #d1d5db;
              padding: 6px 6px;
              font-size: 9.5pt;
              vertical-align: top;
            }
          </style>
        </head>
        <body>
          <div class="Section1">
            <table class="header-table">
              <tr>
                <td style="width: 50%; text-align: left;">
                  <div style="font-weight: bold; font-size: 11.5pt; color: #0f2744; text-transform: uppercase;">VDCD AN GIANG</div>
                </td>
                <td style="width: 50%; text-align: right;">
                  <div style="font-size: 9pt; color: #6b7280;">Ngày xuất: ${ngayTaoStr}</div>
                </td>
              </tr>
            </table>

            <div class="doc-title">BÁO CÁO TỔNG HỢP CÔNG VIỆC NGÀY ${ngayStr}</div>

            <table class="data-table">
              <thead>
                <tr>
                  <th class="center" style="width: 40px;">STT</th>
                  <th style="width: 180px;">Họ và tên</th>
                  <th style="width: 170px;">Phòng ban / Chức vụ</th>
                  <th>Nội dung công việc</th>
                </tr>
              </thead>
              <tbody>
                ${rowsDaNop}
              </tbody>
            </table>
          </div>
        </body>
        </html>
      `;

      const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Tong_hop_bao_cao_ngay_${ngayChonTongHop || NGAY_HOM_NAY}.doc`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      themToast('thanh_cong', 'Đã xuất file Word (.doc) thành công!');
    } catch (err: any) {
      themToast('loi', 'Xuất file Word thất bại: ' + (err?.message || 'Lỗi'));
    } finally {
      setDangXuatDoc(false);
    }
  };

  const soBoLocMobileDangBat =
    (ngayChonTongHop !== NGAY_HOM_NAY ? 1 : 0) +
    (phongBanFilter !== 'tat_ca' ? 1 : 0) +
    (tuKhoa.trim() ? 1 : 0);

  return (
    <Bo_Cuc_Trang khoang_cach_trong="space-y-3.5 sm:space-y-5 pb-20 sm:pb-0">
      {/* MOBILE: 1. Thanh Tab trượt trên cùng -> 2. Hàng ngữ cảnh & Lọc/Tạo */}
      <div className="sm:hidden space-y-3">
        <ThanhTabTruot
          kieu="underline"
          gia_tri={cheDoXem}
          khi_doi={setCheDoXem}
          muc={[
            ...(laQuanLy
              ? [{ khoa: 'bang_tong_hop' as const, nhan: 'Tổng hợp' }]
              : []),
            { khoa: 'lich' as const, nhan: 'Lịch tôi' },
            ...(laQuanLy
              ? [{ khoa: 'ma_tran_tuan' as const, nhan: 'Theo tuần' }]
              : []),
            { khoa: 'danh_sach' as const, nhan: 'Tất cả' }
          ]}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="text-[13px] font-semibold text-slate-600 truncate">
            {cheDoXem === 'bang_tong_hop' && (
              <span>
                {ngayChonTongHop === NGAY_HOM_NAY ? 'Hôm nay' : formatNgay(ngayChonTongHop)}
                {phongBanFilter !== 'tat_ca' &&
                  ` · ${dsPhongBanDuocXem.find((p) => p.id === phongBanFilter)?.ten_phong_ban ?? ''}`}
              </span>
            )}
            {cheDoXem === 'lich' && (
              <span>
                {kieuLich === 'tuan'
                  ? `${formatNgay(formatYYYYMMDD(ngayTrongTuan[0])).slice(0, 5)} – ${formatNgay(formatYYYYMMDD(ngayTrongTuan[6])).slice(0, 5)}`
                  : `Tháng ${ngayDangXemLich.getMonth() + 1}/${ngayDangXemLich.getFullYear()}`}
              </span>
            )}
            {cheDoXem === 'ma_tran_tuan' && (
              <span>
                Tuần {formatNgay(formatYYYYMMDD(ngayTrongTuan[0])).slice(0, 5)} – {formatNgay(formatYYYYMMDD(ngayTrongTuan[6])).slice(0, 5)}
              </span>
            )}
            {cheDoXem === 'danh_sach' && (
              <span className="tabular-nums">{dsBaoCaoHopLe.length} báo cáo</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMoBoLocMobile(true)}
            aria-label="Mở bộ lọc"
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
        </div>
      </div>

      {/* KPI DESKTOP */}
      <div className="hidden sm:block">
        <ThanhSoLieu
          items={[
            {
              id: 'tong_nhan_su',
              nhan: 'Nhân sự trong phạm vi',
              nhan_ngan: 'Nhân sự',
              so_lieu: thongKeNgayTongHop.tong,
              icon: Users,
              mau_so: 'trang',
              khi_bam: () => setKpiDrilldown('tong_nhan_su'),
            },
            {
              id: 'da_gui',
              nhan: 'Đã gửi báo cáo',
              nhan_ngan: 'Đã gửi',
              so_lieu: `${thongKeNgayTongHop.daGui.length}/${thongKeNgayTongHop.tong}`,
              icon: UserCheck,
              mau_so: 'xanh_la',
              khi_bam: () => setKpiDrilldown('da_gui'),
            },
            {
              id: 'tam_luu',
              nhan: 'Đang tạm lưu',
              nhan_ngan: 'Tạm lưu',
              so_lieu: thongKeNgayTongHop.tamLuu.length,
              icon: Pencil,
              mau_so: 'vang',
              khi_bam: () => setKpiDrilldown('tam_luu'),
            },
            {
              id: 'chua_nop',
              nhan: 'Chưa có báo cáo',
              nhan_ngan: 'Chưa nộp',
              so_lieu: thongKeNgayTongHop.chuaNop.length,
              icon: UserX,
              mau_so: 'do',
              khi_bam: () => setKpiDrilldown('chua_nop'),
            },
          ]}
        />
      </div>

      {/* DESKTOP: Chế độ xem Tabs Bar */}
      <div className="hidden sm:flex items-center justify-between gap-3 bg-muted/40 p-1.5 rounded-2xl border border-slate-200/80">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0">
          {laQuanLy && (
            <button
              type="button"
              onClick={() => setCheDoXem('bang_tong_hop')}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap',
                cheDoXem === 'bang_tong_hop'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <LayoutGrid className="size-4 text-[#107555] shrink-0" />
              <span>Bảng Tổng Hợp Ngày</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCheDoXem('lich')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap',
              cheDoXem === 'lich'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <CalendarIcon className="size-4 text-purple-600 shrink-0" />
            <span>{laQuanLy ? 'Lịch Cá Nhân Của Tôi' : 'Lịch Báo Cáo Của Tôi'}</span>
          </button>

          {laQuanLy && (
            <button
              type="button"
              onClick={() => setCheDoXem('ma_tran_tuan')}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap',
                cheDoXem === 'ma_tran_tuan'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <Users className="size-4 text-emerald-600 shrink-0" />
              <span>Ma Trận Tuần Đội Ngũ</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCheDoXem('danh_sach')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap',
              cheDoXem === 'danh_sach'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <List className="size-4 text-amber-600 shrink-0" />
            <span>Danh Sách Tất Cả</span>
          </button>
        </div>

        {/* Bộ lọc phạm vi phòng ban & các nút hành động Desktop */}
        <div className="flex items-center justify-end gap-2">
          {laQuanLy && cheDoXem !== 'lich' && (
            <select
              value={phongBanFilter}
              onChange={(e) => setPhongBanFilter(e.target.value)}
              className="h-9 px-3.5 text-xs rounded-xl bg-background border border-slate-200/90 text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 font-semibold min-w-0"
            >
              <option value="tat_ca">Tất cả phòng ban</option>
              {dsPhongBanDuocXem.map((pb) => (
                <option key={pb.id} value={pb.id}>
                  {pb.ten_phong_ban}
                </option>
              ))}
            </select>
          )}
          {coQuyenXuatFile && (
            <div className="flex items-center gap-1.5">
              <Nut
                kieu="outline"
                kich_thuoc="sm"
                disabled={dangXuatDoc}
                onClick={xuatWordTongHopNgay}
              >
                <span>{dangXuatDoc ? 'Đang xuất...' : 'Xuất Word'}</span>
              </Nut>
              <Nut kieu="outline" kich_thuoc="sm" onClick={xuLyXuatCSV}>
                <span>Xuất Excel</span>
              </Nut>
            </div>
          )}
          <button
            type="button"
            onClick={() => moTaoMoi()}
            className="h-9 px-4 rounded-xl bg-[#107555] hover:bg-[#0d6146] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 active:scale-[0.98] transition cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Tạo báo cáo</span>
          </button>
        </div>
      </div>

      {/* Loading state: Skeleton */}
      {dangTai ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-16 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
          <div className="h-28 rounded-2xl bg-white border border-slate-200/80" />
        </div>
      ) : (
        <>
          {/* ========================================================================= */}
          {/* 1. CHẾ ĐỘ XEM: BẢNG TỔNG HỢP THEO NGÀY (DÀNH CHO QUẢN LÝ) */}
          {/* ========================================================================= */}
          {cheDoXem === 'bang_tong_hop' && (
            <div className="space-y-3.5 sm:space-y-4">
              {/* Desktop: Thanh chọn ngày xem */}
              <div className="hidden sm:flex p-3.5 rounded-2xl border border-slate-200/80 bg-white items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ToLichNgay ngayStr={ngayChonTongHop} kichThuoc="sm" noiBat />
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-slate-900 truncate">
                      Ngày {formatNgay(ngayChonTongHop)}
                    </div>
                    <div className="text-[13px] text-slate-600">
                      {thongKeNgayTongHop.daNop.length}/{thongKeNgayTongHop.tong} nhân sự đã báo cáo
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={ngayChonTongHop}
                    onChange={(e) => setNgayChonTongHop(e.target.value)}
                    className="h-9 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setNgayChonTongHop(NGAY_HOM_NAY)}
                    className="h-9 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 shrink-0 cursor-pointer"
                  >
                    Hôm nay
                  </button>
                </div>
              </div>

              {/* Mobile: Sliding Pill chuyển Đã báo cáo / Chưa nộp + Danh sách thẻ phẳng */}
              <div className="sm:hidden space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <ThanhTabTruot
                    kieu="pill"
                    gia_tri={tabTongHopMobile}
                    khi_doi={setTabTongHopMobile}
                    className="flex-1"
                    muc={[
                      { khoa: 'da_nop', nhan: 'Đã báo cáo', so_luong: thongKeNgayTongHop.daNop.length },
                      { khoa: 'chua_nop', nhan: 'Chưa nộp', so_luong: thongKeNgayTongHop.chuaNop.length },
                    ]}
                  />

                  {tabTongHopMobile === 'da_nop' && thongKeNgayTongHop.daNop.length > 0 && (
                    <button
                      type="button"
                      onClick={saoChepTongHopNgay}
                      className="size-11 rounded-xl border border-emerald-200 bg-emerald-50 text-[#107555] inline-flex items-center justify-center shrink-0 active:scale-95 transition cursor-pointer"
                      aria-label="Sao chép tổng hợp ngày"
                    >
                      <Copy className="size-4.5" />
                    </button>
                  )}
                </div>

                {tabTongHopMobile === 'da_nop' ? (
                  thongKeNgayTongHop.daNop.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm text-slate-600">
                      Chưa có báo cáo nào trong ngày này.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {thongKeNgayTongHop.daNop.map((ns) => {
                        const bccv = thongKeNgayTongHop.dsBaoCao.find((b) => b.nhan_vien_id === ns.id);
                        if (!bccv) return null;
                        const laTamLuu = bccv.trang_thai === 'tam_luu';
                        const dsChiTiet = layDanhSachChiTiet(bccv);
                        const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || 'Phòng ban';

                        return (
                          <div
                            key={ns.id}
                            onClick={() => moChinhSua(bccv)}
                            className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5 active:scale-[0.99] transition cursor-pointer"
                          >
                            {/* Hàng 1: Tên + Badge chỉ hiện khi là Tạm lưu (tránh trùng lặp với tên tab) */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="text-[15px] font-bold text-slate-900 truncate">
                                  {ns.ho_va_ten}
                                </div>
                                <div className="text-[13px] text-slate-600 truncate mt-0.5">
                                  {pb} · {bccv.ngay_cap_nhat?.slice(11, 16) || 'Trong ngày'} · {dsChiTiet.length} việc
                                </div>
                              </div>
                              {laTamLuu && (
                                <span className="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 bg-amber-50 text-amber-800 border border-amber-200">
                                  Tạm lưu
                                </span>
                              )}
                            </div>

                            {/* Hàng 2: Danh sách đầu việc ngắn gọn */}
                            <div className="space-y-1.5 pt-0.5 text-sm text-slate-800 leading-relaxed">
                              {dsChiTiet.slice(0, 3).map((ct, idx) => (
                                <div key={idx} className="line-clamp-2">
                                  • <DinhDangNoiDungCongViec noiDung={ct.noi_dung} />
                                </div>
                              ))}
                              {dsChiTiet.length > 3 && (
                                <div className="text-[13px] font-medium text-slate-500">
                                  + {dsChiTiet.length - 3} đầu việc khác
                                </div>
                              )}
                            </div>

                            {/* Hàng 3: Thao tác */}
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                              <span className="text-[13px] font-semibold text-[#107555]">
                                Xem chi tiết →
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  saoChepBaoCaoNhanVien(ns, bccv);
                                }}
                                className="h-10 px-3 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Copy className="size-4" />
                                <span>Sao chép</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : thongKeNgayTongHop.chuaNop.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center text-sm font-semibold text-[#107555]">
                    Tất cả nhân sự đã nộp báo cáo.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {thongKeNgayTongHop.chuaNop.map((ns) => {
                      const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || 'Chưa phân phòng';
                      const dangTamLuu = thongKeNgayTongHop.tamLuu.some((x) => x.id === ns.id);
                      return (
                        <div
                          key={ns.id}
                          className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-[15px] font-bold text-slate-900 truncate">{ns.ho_va_ten}</div>
                            <div className="text-[13px] text-slate-600 truncate mt-0.5">{pb}</div>
                          </div>
                          {dangTamLuu && (
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 bg-amber-50 text-amber-800 border-amber-200">
                              Tạm lưu
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Desktop: giữ nguyên 2 cột */}
              <div className="hidden sm:block space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Ngày {formatNgay(ngayChonTongHop)} ({thongKeNgayTongHop.tong} nhân sự)
                  </h3>
                  <div className="flex items-center gap-2 flex-wrap">
                    {coQuyenXuatFile && (
                      <button
                        type="button"
                        disabled={dangXuatDoc}
                        onClick={xuatWordTongHopNgay}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-emerald-600/30 bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/20 transition cursor-pointer disabled:opacity-50"
                        title="Xuất báo cáo tổng hợp ngày của tất cả mọi người ra file Word (.doc)"
                      >
                        {dangXuatDoc && <Loader2 className="size-3.5 animate-spin" />}
                        <span>Xuất Word (.doc)</span>
                      </button>
                    )}
                    {thongKeNgayTongHop.daNop.length > 0 && (
                      <button
                        type="button"
                        onClick={saoChepTongHopNgay}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 transition cursor-pointer"
                        title="Sao chép toàn bộ danh sách công việc đã làm của đội ngũ hôm nay"
                      >
                        <Copy className="size-3.5" />
                        <span>Sao chép</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
                  {/* Cột 1: Danh sách ĐÃ BÁO CÁO */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-nhe overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 text-xs font-extrabold text-emerald-800 bg-white">
                      <span>ĐÃ BÁO CÁO ({thongKeNgayTongHop.daNop.length})</span>
                    </div>
                    {thongKeNgayTongHop.daNop.length === 0 ? (
                      <div className="p-8 text-center text-xs text-muted-foreground">
                        Chưa có nhân viên nào nộp hoặc lưu báo cáo trong ngày này.
                      </div>
                    ) : (
                      <div className="p-3 bg-slate-50/70 space-y-2.5">
                        {thongKeNgayTongHop.daNop.map((ns, indexNs) => {
                          const bccv = thongKeNgayTongHop.dsBaoCao.find((b) => b.nhan_vien_id === ns.id);
                          if (!bccv) return null;
                          const laTamLuu = bccv.trang_thai === 'tam_luu';
                          const dsChiTiet = layDanhSachChiTiet(bccv);
                          const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || 'Phòng ban';

                          return (
                            <div
                              key={ns.id}
                              className="p-3.5 rounded-2xl border border-slate-200/80 bg-white shadow-2xs space-y-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0 flex-1">
                                  <span className="text-slate-400 text-xs font-extrabold tabular-nums mt-0.5 shrink-0">
                                    {indexNs + 1}.
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-sm leading-snug">
                                      <span className="font-bold text-slate-900">{ns.ho_va_ten}</span>
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200/70 ml-1.5 align-middle whitespace-nowrap">
                                        {laTamLuu ? `Tạm lưu • ${dsChiTiet.length} việc` : `Đã gửi • ${dsChiTiet.length} việc`}
                                      </span>
                                    </div>
                                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                                      {pb} {ns.chuc_vu ? `• ${ns.chuc_vu}` : ''}
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => saoChepBaoCaoNhanVien(ns, bccv)}
                                  className="size-8 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center transition cursor-pointer shrink-0"
                                  title="Sao chép nội dung báo cáo này"
                                >
                                  <Copy className="size-3.5" />
                                </button>
                              </div>

                              <div className="space-y-1.5 text-xs text-slate-700 bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                                {dsChiTiet.map((ct, idx) => (
                                  <div key={idx} className="flex items-start gap-2">
                                    <span className="text-slate-400 font-bold text-xs tabular-nums shrink-0">
                                      {idx + 1}.
                                    </span>
                                    <span className="leading-relaxed font-medium flex-1"><DinhDangNoiDungCongViec noiDung={ct.noi_dung} /></span>
                                  </div>
                                ))}
                              </div>

                              <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                                <span className="flex items-center gap-1">
                                  <Clock className="size-3.5" /> {bccv.ngay_cap_nhat?.slice(11, 16) || 'Trong ngày'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => moChinhSua(bccv)}
                                  className="font-bold text-[#107555] hover:underline cursor-pointer"
                                >
                                  Chi tiết
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Cột 2: Danh sách CHƯA NỘP */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-nhe overflow-hidden h-fit">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 text-xs font-extrabold text-rose-700 bg-white">
                      <span>CHƯA BÁO CÁO ({thongKeNgayTongHop.chuaNop.length})</span>
                    </div>
                    {thongKeNgayTongHop.chuaNop.length === 0 ? (
                      <div className="p-8 text-center text-xs text-emerald-600 font-medium">
                        100% nhân viên trong phạm vi đã nộp báo cáo.
                      </div>
                    ) : (
                      <div className="p-3 bg-slate-50/70 space-y-2">
                        {thongKeNgayTongHop.chuaNop.map((ns, idxNs) => {
                          const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || 'Chưa phân phòng';
                          const dangTamLuu = thongKeNgayTongHop.tamLuu.some((x) => x.id === ns.id);
                          return (
                            <div
                              key={ns.id}
                              className="p-3 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-slate-400 text-xs font-extrabold tabular-nums shrink-0">
                                  {idxNs + 1}.
                                </span>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 truncate">{ns.ho_va_ten}</div>
                                  <div className="text-xs text-slate-500 truncate">
                                    {pb} {ns.chuc_vu && `• ${ns.chuc_vu}`}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={cn(
                                  'px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0',
                                  dangTamLuu
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200/70'
                                )}
                              >
                                {dangTamLuu ? 'Tạm lưu' : 'Chưa nộp'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 2. CHẾ ĐỘ XEM: LỊCH CÁ NHÂN (TUẦN / THÁNG) */}
          {/* ========================================================================= */}
          {cheDoXem === 'lich' && (
            <div className="space-y-4 sm:space-y-6">
              {/* Điều hướng lịch */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 bg-white">
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(ngayDangXemLich);
                        if (kieuLich === 'tuan') {
                          d.setDate(d.getDate() - 7);
                        } else {
                          d.setMonth(d.getMonth() - 1);
                        }
                        setNgayDangXemLich(d);
                      }}
                      className="size-11 sm:size-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-800 transition cursor-pointer"
                      aria-label="Kỳ trước"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNgayDangXemLich(new Date());
                        setNgayDangChonLichMobile(NGAY_HOM_NAY);
                      }}
                      className="h-11 sm:h-9 px-3.5 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition cursor-pointer"
                    >
                      Hôm nay
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const d = new Date(ngayDangXemLich);
                        if (kieuLich === 'tuan') {
                          d.setDate(d.getDate() + 7);
                        } else {
                          d.setMonth(d.getMonth() + 1);
                        }
                        setNgayDangXemLich(d);
                      }}
                      className="size-11 sm:size-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-800 transition cursor-pointer"
                      aria-label="Kỳ sau"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>

                  <div className="font-bold text-sm sm:text-base text-slate-900 tracking-tight">
                    {kieuLich === 'tuan'
                      ? `${formatNgay(formatYYYYMMDD(ngayTrongTuan[0])).slice(0, 5)} – ${formatNgay(formatYYYYMMDD(ngayTrongTuan[6])).slice(0, 5)}`
                      : `Tháng ${ngayDangXemLich.getMonth() + 1}/${ngayDangXemLich.getFullYear()}`}
                  </div>
                </div>

                <ThanhTabTruot
                  kieu="pill"
                  gia_tri={kieuLich}
                  khi_doi={setKieuLich}
                  muc={[
                    { khoa: 'tuan', nhan: 'Tuần' },
                    { khoa: 'thang', nhan: 'Tháng' }
                  ]}
                />
              </div>

              {/* GIAO DIỆN MOBILE (< 768px): Dạng lịch trực quan */}
              <div className="block md:hidden space-y-3.5">
                {kieuLich === 'tuan' ? (
                  <div className="p-2.5 rounded-2xl border border-slate-200/80 bg-white">
                    <div className="grid grid-cols-7 gap-1">
                      {ngayTrongTuan.map((dateObj, idx) => {
                        const dateStr = formatYYYYMMDD(dateObj);
                        const laHomNay = dateStr === NGAY_HOM_NAY;
                        const laDangChon = dateStr === ngayDangChonLichMobile;
                        const bccv = dsBaoCaoCuaToi.find((b) => b.ngay_bao_cao === dateStr);
                        const laTamLuu = bccv?.trang_thai === 'tam_luu';
                        const thuVietTat = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][idx];

                        return (
                          <button
                            key={dateStr}
                            type="button"
                            onClick={() => setNgayDangChonLichMobile(dateStr)}
                            className={cn(
                              'min-h-13 flex flex-col items-center justify-center py-2 px-1 rounded-xl transition cursor-pointer text-center select-none',
                              laDangChon
                                ? 'bg-[#107555] text-white font-bold shadow-xs'
                                : laHomNay
                                ? 'bg-emerald-50 text-[#107555] border border-emerald-200 font-bold'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-800 font-medium'
                            )}
                          >
                            <span className={cn('text-xs font-semibold', laDangChon ? 'text-white/90' : 'text-slate-500')}>
                              {thuVietTat}
                            </span>
                            <span className="text-sm font-bold mt-0.5 tabular-nums">
                              {dateObj.getDate()}
                            </span>
                            <div className="mt-1 h-1.5 flex items-center justify-center">
                              {bccv ? (
                                <span
                                  className={cn(
                                    'size-1.5 rounded-full',
                                    laDangChon
                                      ? 'bg-white'
                                      : laTamLuu
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                                  )}
                                />
                              ) : null}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden p-2.5">
                    <div className="grid grid-cols-7 text-center pb-1.5 text-xs font-bold text-slate-500">
                      <div>T2</div>
                      <div>T3</div>
                      <div>T4</div>
                      <div>T5</div>
                      <div>T6</div>
                      <div>T7</div>
                      <div>CN</div>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {ngayTrongThang.map(({ date, trongThang }, idx) => {
                        const dateStr = formatYYYYMMDD(date);
                        const laHomNay = dateStr === NGAY_HOM_NAY;
                        const laDangChon = dateStr === ngayDangChonLichMobile;
                        const bccv = dsBaoCaoCuaToi.find((b) => b.ngay_bao_cao === dateStr);
                        const laTamLuu = bccv?.trang_thai === 'tam_luu';

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setNgayDangChonLichMobile(dateStr)}
                            className={cn(
                              'min-h-11 py-1.5 px-0.5 rounded-xl flex flex-col items-center justify-center transition cursor-pointer text-center select-none',
                              !trongThang && 'opacity-25 pointer-events-none',
                              laDangChon
                                ? 'bg-[#107555] text-white font-bold'
                                : laHomNay
                                ? 'bg-emerald-50 text-[#107555] font-bold border border-emerald-200'
                                : 'hover:bg-slate-100 text-slate-800'
                            )}
                          >
                            <span className="text-[13px] font-semibold tabular-nums">{date.getDate()}</span>
                            <div className="h-1.5 flex items-center justify-center mt-0.5">
                              {bccv && (
                                <span
                                  className={cn(
                                    'size-1.5 rounded-full',
                                    laDangChon ? 'bg-white' : laTamLuu ? 'bg-amber-500' : 'bg-emerald-500'
                                  )}
                                />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Chi tiết báo cáo ngày đang chọn trên Mobile */}
                {(() => {
                  const bccvChon = dsBaoCaoCuaToi.find((b) => b.ngay_bao_cao === ngayDangChonLichMobile);
                  const laTamLuu = bccvChon?.trang_thai === 'tam_luu';
                  const dsChiTiet = bccvChon ? layDanhSachChiTiet(bccvChon) : [];
                  const laHomNay = ngayDangChonLichMobile === NGAY_HOM_NAY;
                  const dateObjChon = new Date(ngayDangChonLichMobile + 'T00:00:00');
                  const dayOfWeekIdx = dateObjChon.getDay();
                  const thuChon = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'][dayOfWeekIdx];

                  return (
                    <div className="p-4 rounded-2xl border border-slate-200/80 bg-white space-y-3.5">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div>
                          <div className="text-[13px] font-medium text-slate-600">
                            {thuChon}{laHomNay ? ' · Hôm nay' : ''}
                          </div>
                          <div className="text-base font-bold text-slate-900 mt-0.5">
                            {formatNgay(ngayDangChonLichMobile)}
                          </div>
                        </div>

                        {bccvChon ? (
                          <span
                            className={cn(
                              'text-xs font-semibold px-2.5 py-1 rounded-full border shrink-0',
                              laTamLuu
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-emerald-50 text-[#107555] border-emerald-200'
                            )}
                          >
                            {laTamLuu ? `Tạm lưu · ${dsChiTiet.length} việc` : `Đã nộp · ${dsChiTiet.length} việc`}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 shrink-0">
                            Chưa nộp
                          </span>
                        )}
                      </div>

                      {bccvChon ? (
                        <div className="space-y-3.5">
                          <div className="space-y-2 text-sm text-slate-800 leading-relaxed">
                            {dsChiTiet.map((ct, idx) => (
                              <div key={idx} className="flex items-start gap-2">
                                <span className="text-slate-400 font-semibold text-xs tabular-nums mt-1 shrink-0">
                                  {idx + 1}.
                                </span>
                                <span className="flex-1"><DinhDangNoiDungCongViec noiDung={ct.noi_dung} /></span>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => moChinhSua(bccvChon)}
                            className={cn(
                              'w-full h-11 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]',
                              laTamLuu
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                            )}
                          >
                            <Pencil className="size-4" />
                            <span>{laTamLuu ? 'Bổ sung & Gửi báo cáo' : 'Xem / Chỉnh sửa'}</span>
                          </button>
                        </div>
                      ) : (
                        <div className="py-4 text-center space-y-3">
                          <p className="text-sm text-slate-600">
                            {ngayDangChonLichMobile <= NGAY_HOM_NAY
                              ? 'Chưa có báo cáo cho ngày này.'
                              : 'Chưa tới ngày báo cáo.'}
                          </p>
                          {ngayDangChonLichMobile <= NGAY_HOM_NAY && (
                            <button
                              type="button"
                              onClick={() => moTaoMoi(ngayDangChonLichMobile)}
                              className="w-full h-11 rounded-xl bg-[#107555] hover:bg-[#0d6146] text-white text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                            >
                              <Plus className="size-4" />
                              <span>Tạo báo cáo ngày này</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* GIAO DIỆN DESKTOP (>= 768px): Giữ nguyên chuẩn 7 cột */}
              <div className="hidden md:block">
                {kieuLich === 'tuan' ? (
                  <div className="grid grid-cols-7 gap-3">
                    {ngayTrongTuan.map((dateObj, idx) => {
                      const dateStr = formatYYYYMMDD(dateObj);
                      const laHomNay = dateStr === NGAY_HOM_NAY;
                      const bccv = dsBaoCaoCuaToi.find((b) => b.ngay_bao_cao === dateStr);
                      const laTamLuu = bccv?.trang_thai === 'tam_luu';
                      const dsChiTiet = bccv ? layDanhSachChiTiet(bccv) : [];
                      const thuTen = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'][idx];

                      return (
                        <div
                          key={dateStr}
                          className={cn(
                            'rounded-2xl border p-3.5 flex flex-col justify-between min-h-[220px] transition-all bg-card',
                            laHomNay ? 'border-primary ring-2 ring-primary/20' : 'border-border',
                            laTamLuu ? 'border-amber-300 bg-amber-50/10' : '',
                            bccv ? 'hover:border-primary/50' : 'hover:border-border'
                          )}
                        >
                          <div>
                            <div className="flex items-center justify-between pb-2 border-b border-border/50">
                              <div>
                                <div className="text-xs font-bold text-muted-foreground">{thuTen}</div>
                                <div className="text-sm font-black text-foreground">{dateObj.getDate()}</div>
                              </div>
                              {laHomNay && (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-primary text-primary-foreground">
                                  Hôm nay
                                </span>
                              )}
                            </div>

                            <div className="pt-3">
                              {bccv ? (
                                <div className="space-y-2">
                                  {laTamLuu ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                                      <Pencil className="size-3" /> Tạm lưu ({dsChiTiet.length} việc)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                                      <Check className="size-3" /> Đã nộp ({dsChiTiet.length} việc)
                                    </span>
                                  )}
                                  <div className="space-y-1 text-xs text-foreground/80 max-h-[90px] overflow-hidden">
                                    {dsChiTiet.slice(0, 2).map((ct, i) => (
                                      <div key={i} className="line-clamp-1 leading-snug">
                                        • <DinhDangNoiDungCongViec noiDung={ct.noi_dung} />
                                      </div>
                                    ))}
                                    {dsChiTiet.length > 2 && (
                                      <div className="text-[10px] text-muted-foreground italic">
                                        + {dsChiTiet.length - 2} việc khác...
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-xs text-muted-foreground py-4 text-center">
                                  {dateStr <= NGAY_HOM_NAY ? (
                                    <span className="text-amber-600 font-medium">Chưa nộp báo cáo</span>
                                  ) : (
                                    <span>Chưa tới ngày</span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="pt-3 border-t border-border/40">
                            {bccv ? (
                              <button
                                type="button"
                                onClick={() => moChinhSua(bccv)}
                                className={cn(
                                  'w-full py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1',
                                  laTamLuu
                                    ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold'
                                    : 'border border-border text-foreground hover:bg-muted'
                                )}
                              >
                                <Pencil className="size-3" /> {laTamLuu ? 'Bổ sung việc / Gửi' : 'Xem / Sửa'}
                              </button>
                            ) : dateStr <= NGAY_HOM_NAY ? (
                              <button
                                type="button"
                                onClick={() => moTaoMoi(dateStr)}
                                className="w-full py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1"
                              >
                                <Plus className="size-3" /> Nộp báo cáo
                              </button>
                            ) : (
                              <div className="h-7" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Lưới Lịch Tháng Desktop */
                  <div className="rounded-2xl border border-border bg-card overflow-hidden">
                    <div className="grid grid-cols-7 border-b border-border bg-muted/40 text-center py-2 text-xs font-bold text-muted-foreground uppercase">
                      <div>Thứ 2</div>
                      <div>Thứ 3</div>
                      <div>Thứ 4</div>
                      <div>Thứ 5</div>
                      <div>Thứ 6</div>
                      <div>Thứ 7</div>
                      <div>CN</div>
                    </div>
                    <div className="grid grid-cols-7 divide-x divide-y divide-border">
                      {ngayTrongThang.map(({ date, trongThang }, idx) => {
                        const dateStr = formatYYYYMMDD(date);
                        const laHomNay = dateStr === NGAY_HOM_NAY;
                        const bccv = dsBaoCaoCuaToi.find((b) => b.ngay_bao_cao === dateStr);
                        const laTamLuu = bccv?.trang_thai === 'tam_luu';

                        return (
                          <div
                            key={idx}
                            className={cn(
                              'p-2.5 min-h-[95px] flex flex-col justify-between transition',
                              !trongThang && 'bg-muted/20 text-muted-foreground/40',
                              laHomNay && 'bg-primary/5'
                            )}
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className={cn('font-bold', laHomNay && 'text-primary')}>{date.getDate()}</span>
                              {bccv && (
                                <span
                                  className={cn('size-2 rounded-full', laTamLuu ? 'bg-amber-500' : 'bg-emerald-500')}
                                  title={laTamLuu ? 'Tạm lưu (nháp)' : 'Đã nộp báo cáo'}
                                />
                              )}
                            </div>

                            <div className="mt-1">
                              {bccv ? (
                                <button
                                  type="button"
                                  onClick={() => moChinhSua(bccv)}
                                  className={cn(
                                    'w-full text-left p-1 rounded text-[11px] font-semibold line-clamp-1 transition cursor-pointer',
                                    laTamLuu
                                      ? 'bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100'
                                      : 'bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                  )}
                                >
                                  {laTamLuu ? '📝 ' : ''}{layDanhSachChiTiet(bccv).length} việc
                                </button>
                              ) : trongThang && dateStr <= NGAY_HOM_NAY ? (
                                <button
                                  type="button"
                                  onClick={() => moTaoMoi(dateStr)}
                                  className="w-full py-0.5 text-[10px] text-primary hover:underline font-semibold text-center cursor-pointer"
                                >
                                  + Nộp
                                </button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 3. CHẾ ĐỘ XEM: MA TRẬN TUẦN ĐỘI NGŨ (CHO CẤP QUẢN LÝ) */}
          {/* ========================================================================= */}
          {cheDoXem === 'ma_tran_tuan' && (
            <div className="space-y-3.5">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="text-sm font-bold text-slate-900">
                  Tuần {formatNgay(formatYYYYMMDD(ngayTrongTuan[0])).slice(0, 5)} – {formatNgay(formatYYYYMMDD(ngayTrongTuan[6]))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(ngayDangXemLich);
                      d.setDate(d.getDate() - 7);
                      setNgayDangXemLich(d);
                    }}
                    className="size-11 sm:size-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                    aria-label="Tuần trước"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setNgayDangXemLich(new Date())}
                    className="h-11 sm:h-9 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer flex-1 sm:flex-none"
                  >
                    Tuần này
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(ngayDangXemLich);
                      d.setDate(d.getDate() + 7);
                      setNgayDangXemLich(d);
                    }}
                    className="size-11 sm:size-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                    aria-label="Tuần sau"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>

              {/* Mobile (< 768px): Thẻ tuần theo nhân sự (không dùng table) */}
              <div className="md:hidden space-y-2.5">
                {dsNhanSuDuocXem
                  .filter(
                    (ns) =>
                      (phongBanFilter === 'tat_ca' || ns.phong_ban_id === phongBanFilter) &&
                      kiemTraNhanSuCanBaoCao(ns.id, cauHinhBaoCao)
                  )
                  .map((ns) => {
                    const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || 'Chưa phân phòng';
                    let soNgayDaNop = 0;
                    ngayTrongTuan.forEach((d) => {
                      const bccv = dsBaoCaoHopLe.find(
                        (b) => b.nhan_vien_id === ns.id && b.ngay_bao_cao === formatYYYYMMDD(d)
                      );
                      if (bccv && bccv.trang_thai !== 'tam_luu') soNgayDaNop++;
                    });

                    return (
                      <div
                        key={ns.id}
                        className="bg-white rounded-2xl border border-slate-200/80 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[15px] font-bold text-slate-900 truncate">{ns.ho_va_ten}</div>
                            <div className="text-[13px] text-slate-600 truncate">{pb}</div>
                          </div>
                          <span
                            className={cn(
                              'px-2.5 py-1 rounded-full text-xs font-bold tabular-nums shrink-0',
                              soNgayDaNop >= 5
                                ? 'bg-emerald-50 text-[#107555] border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            )}
                          >
                            {soNgayDaNop}/7 ngày
                          </span>
                        </div>

                        <div className="grid grid-cols-7 gap-1.5">
                          {ngayTrongTuan.map((d, i) => {
                            const dateStr = formatYYYYMMDD(d);
                            const bccv = dsBaoCaoHopLe.find(
                              (b) => b.nhan_vien_id === ns.id && b.ngay_bao_cao === dateStr
                            );
                            const thuLabel = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i];

                            return (
                              <button
                                key={i}
                                type="button"
                                disabled={!bccv}
                                onClick={() => bccv && moChinhSua(bccv)}
                                className={cn(
                                  'min-h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-semibold transition',
                                  bccv
                                    ? bccv.trang_thai === 'tam_luu'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200 cursor-pointer active:scale-95'
                                      : 'bg-emerald-50 text-[#107555] border border-emerald-200 cursor-pointer active:scale-95'
                                    : dateStr <= NGAY_HOM_NAY
                                    ? 'bg-rose-50/70 text-rose-500 border border-rose-100'
                                    : 'bg-slate-50 text-slate-400 border border-slate-100'
                                )}
                              >
                                <span className="text-xs font-bold">{thuLabel}</span>
                                <span className="text-xs leading-none">
                                  {bccv ? (bccv.trang_thai === 'tam_luu' ? 'Nháp' : '✓') : dateStr <= NGAY_HOM_NAY ? '•' : '–'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {/* Desktop (>= 768px): Giữ nguyên bảng ma trận */}
              <div className="hidden md:block rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
                <table className="w-full text-xs">
                  <thead className="bg-muted/60 border-b border-border text-muted-foreground uppercase font-semibold">
                    <tr>
                      <th className="p-3.5 text-left w-52">Nhân viên</th>
                      <th className="p-3.5 text-left w-36">Phòng ban</th>
                      {ngayTrongTuan.map((d, i) => (
                        <th key={i} className="p-3.5 text-center">
                          <div>{['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i]}</div>
                          <div className="text-xs font-normal">{d.getDate()}</div>
                        </th>
                      ))}
                      <th className="p-3.5 text-center w-24">Tỷ lệ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {dsNhanSuDuocXem
                      .filter(
                        (ns) =>
                          (phongBanFilter === 'tat_ca' || ns.phong_ban_id === phongBanFilter) &&
                          kiemTraNhanSuCanBaoCao(ns.id, cauHinhBaoCao)
                      )
                      .map((ns) => {
                        const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || 'Chưa phân';
                        let soNgayDaNop = 0;

                        return (
                          <tr key={ns.id} className="hover:bg-muted/20 transition">
                            <td className="p-3.5 font-bold text-foreground">
                              <div>{ns.ho_va_ten}</div>
                              <div className="text-xs text-muted-foreground font-normal">{ns.ma_nhan_vien}</div>
                            </td>
                            <td className="p-3.5 text-muted-foreground">{pb}</td>
                            {ngayTrongTuan.map((d, i) => {
                              const dateStr = formatYYYYMMDD(d);
                              const bccv = dsBaoCaoHopLe.find((b) => b.nhan_vien_id === ns.id && b.ngay_bao_cao === dateStr);
                              if (bccv && bccv.trang_thai !== 'tam_luu') soNgayDaNop++;

                              return (
                                <td key={i} className="p-3 text-center">
                                  {bccv ? (
                                    <button
                                      type="button"
                                      onClick={() => moChinhSua(bccv)}
                                      className={cn(
                                        'size-7 rounded-lg font-bold inline-flex items-center justify-center hover:scale-110 transition cursor-pointer',
                                        bccv.trang_thai === 'tam_luu'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-emerald-100 text-emerald-800'
                                      )}
                                      title={bccv.trang_thai === 'tam_luu' ? `Tạm lưu: ${layDanhSachChiTiet(bccv).length} việc` : `Đã nộp: ${layDanhSachChiTiet(bccv).length} việc`}
                                    >
                                      {bccv.trang_thai === 'tam_luu' ? '📝' : '✓'}
                                    </button>
                                  ) : dateStr <= NGAY_HOM_NAY ? (
                                    <span className="size-2 rounded-full bg-rose-300 inline-block" title="Chưa nộp" />
                                  ) : (
                                    <span className="text-slate-300">-</span>
                                  )}
                                </td>
                              );
                            })}
                            <td className="p-3.5 text-center font-bold">
                              <span className={cn(soNgayDaNop >= 5 ? 'text-emerald-600' : 'text-amber-600')}>
                                {soNgayDaNop}/7
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* 4. CHẾ ĐỘ XEM: DANH SÁCH TẤT CẢ (CARDS PHẲNG CÓ TỜ LỊCH NỔI BẬT) */}
          {/* ========================================================================= */}
          {cheDoXem === 'danh_sach' && (
            <div className="space-y-3.5">
              {/* Desktop search bar (Mobile tìm kiếm qua nút icon Lọc) */}
              <div className="hidden sm:flex items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <input
                    type="text"
                    value={tuKhoa}
                    onChange={(e) => setTuKhoa(e.target.value)}
                    placeholder="Tìm tên nhân viên, nội dung..."
                    className="w-full h-10 pl-3.5 pr-10 text-xs rounded-xl bg-white border border-slate-200/90 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {tuKhoa && (
                    <button
                      type="button"
                      onClick={() => setTuKhoa('')}
                      aria-label="Xóa từ khóa"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 size-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </div>
                <span className="text-[13px] font-semibold text-slate-600 shrink-0 tabular-nums">
                  {dsBaoCaoHopLe.length} báo cáo
                </span>
              </div>

              {dsBaoCaoHopLe.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 py-12 px-4 text-center text-sm text-slate-600">
                  Không có báo cáo phù hợp.
                </div>
              ) : (
                <>
                  {/* Mobile (< 640px): Thẻ 3 dòng phẳng, tối giản */}
                  <div className="sm:hidden space-y-3">
                    {dsBaoCaoHopLe.map((bccv) => {
                      const ns = dsNhanSu.find((x) => x.id === bccv.nhan_vien_id);
                      const tenNs = ns?.ho_va_ten || 'Nhân viên';
                      const laTamLuu = bccv.trang_thai === 'tam_luu';
                      const dsChiTiet = layDanhSachChiTiet(bccv);
                      const dsIdDuAn = layDanhSachDuAnTrongBaoCao(bccv);
                      const duAnDau = dsIdDuAn.length > 0 ? chonTenDuAn(dsIdDuAn[0]) : null;
                      const coQuyenXoa = bccv.nhan_vien_id === nguoiDungHienTai?.id || coQuyenXemToanCongTy;

                      return (
                        <div
                          key={bccv.id}
                          onClick={() => moChinhSua(bccv)}
                          className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-2.5 active:scale-[0.99] transition cursor-pointer"
                        >
                          {/* Hàng 1: Tên + Badge trạng thái */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-[15px] font-bold text-slate-900 truncate">{tenNs}</div>
                              <div className="text-[13px] text-slate-600 truncate mt-0.5">
                                {formatNgay(bccv.ngay_bao_cao)} · {dsChiTiet.length} việc
                                {duAnDau ? ` · ${duAnDau}` : ''}
                              </div>
                            </div>
                            <span
                              className={cn(
                                'px-2.5 py-1 rounded-full text-xs font-semibold shrink-0',
                                laTamLuu
                                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                  : 'bg-emerald-50 text-[#107555] border border-emerald-200'
                              )}
                            >
                              {laTamLuu ? 'Tạm lưu' : 'Đã gửi'}
                            </span>
                          </div>

                          {/* Hàng 2: Tóm tắt nội dung đầu tiên */}
                          {dsChiTiet.length > 0 && (
                            <div className="text-sm text-slate-800 line-clamp-2 leading-relaxed">
                              <DinhDangNoiDungCongViec noiDung={dsChiTiet[0].noi_dung} />
                            </div>
                          )}

                          {/* Hàng 3: Hành động */}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                            <span className="text-[13px] font-semibold text-[#107555]">
                              {laTamLuu ? 'Nhập tiếp →' : 'Xem chi tiết →'}
                            </span>
                            {coQuyenXoa && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void xuLyXoa(bccv);
                                }}
                                aria-label="Xóa báo cáo"
                                className="size-10 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 flex items-center justify-center active:scale-95 transition cursor-pointer"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop (>= 640px) */}
                  <div className="hidden sm:grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {dsBaoCaoHopLe.map((bccv) => {
                      const ns = dsNhanSu.find((x) => x.id === bccv.nhan_vien_id);
                      const tenNs = ns?.ho_va_ten || 'Nhân viên';
                      const laTamLuu = bccv.trang_thai === 'tam_luu';
                      const dsChiTiet = layDanhSachChiTiet(bccv);
                      const dsIdDuAn = layDanhSachDuAnTrongBaoCao(bccv);

                      return (
                        <div
                          key={bccv.id}
                          className={cn(
                            'rounded-2xl border bg-card p-5 flex flex-col justify-between hover:shadow-md transition',
                            laTamLuu ? 'border-amber-300 hover:border-amber-400' : 'border-border hover:border-primary/40'
                          )}
                        >
                          <div>
                            <div className="flex items-start gap-3">
                              <ToLichNgay
                                ngayStr={bccv.ngay_bao_cao}
                                kichThuoc="md"
                                trangThai={bccv.trang_thai}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="font-bold text-sm text-foreground truncate">{tenNs}</div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {ns?.ma_nhan_vien} {ns?.chuc_vu && `• ${ns.chuc_vu}`}
                                </div>
                                <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                                  {laTamLuu ? (
                                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                      Tạm lưu
                                    </span>
                                  ) : (
                                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                                      Đã gửi
                                    </span>
                                  )}
                                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-muted text-foreground">
                                    {dsChiTiet.length} việc
                                  </span>
                                </div>
                              </div>
                            </div>

                            {dsIdDuAn.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-3">
                                {dsIdDuAn.map((daId) => (
                                  <span
                                    key={daId}
                                    className="text-xs font-medium px-2 py-0.5 rounded bg-muted text-muted-foreground"
                                  >
                                    {chonTenDuAn(daId)}
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="space-y-1.5 mt-3 text-xs text-foreground/85">
                              {dsChiTiet.slice(0, 3).map((ct, i) => (
                                <div key={i} className="line-clamp-2 leading-relaxed">
                                  • <DinhDangNoiDungCongViec noiDung={ct.noi_dung} />
                                </div>
                              ))}
                              {dsChiTiet.length > 3 && (
                                <div className="text-xs text-muted-foreground italic">
                                  + {dsChiTiet.length - 3} đầu việc khác...
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="pt-3 mt-4 border-t border-border flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => moChinhSua(bccv)}
                              className="h-8 px-3 rounded-lg border border-border text-xs font-semibold hover:bg-muted text-foreground transition cursor-pointer"
                            >
                              {laTamLuu ? 'Xem / Nhập tiếp' : 'Chi tiết'}
                            </button>
                            {(bccv.nhan_vien_id === nguoiDungHienTai?.id || coQuyenXemToanCongTy) && (
                              <button
                                type="button"
                                onClick={() => void xuLyXoa(bccv)}
                                className="size-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-100 transition cursor-pointer"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {/* Bottom Sheet Bộ lọc tinh gọn Mobile */}
      <Ban_Ve
        mo={moBoLocMobile}
        onDong={() => setMoBoLocMobile(false)}
        tieu_de="Bộ lọc báo cáo"
        kich_thuoc="sm"
        cuoi={
          <>
            <button
              type="button"
              onClick={() => {
                setTuKhoa('');
                setPhongBanFilter('tat_ca');
                setNgayChonTongHop(NGAY_HOM_NAY);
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
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tìm kiếm</label>
            <input
              type="text"
              value={tuKhoa}
              onChange={(e) => setTuKhoa(e.target.value)}
              placeholder="Tên nhân viên, nội dung..."
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ngày báo cáo</label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={ngayChonTongHop}
                onChange={(e) => setNgayChonTongHop(e.target.value)}
                className="flex-1 h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setNgayChonTongHop(NGAY_HOM_NAY)}
                className="h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 shrink-0 cursor-pointer"
              >
                Hôm nay
              </button>
            </div>
          </div>

          {laQuanLy && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phòng ban</label>
              <select
                value={phongBanFilter}
                onChange={(e) => setPhongBanFilter(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="tat_ca">Tất cả phòng ban</option>
                {dsPhongBanDuocXem.map((pb) => (
                  <option key={pb.id} value={pb.id}>
                    {pb.ten_phong_ban}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </Ban_Ve>

      {/* Drill-down KPI Bottom Sheet */}
      <Ban_Ve
        mo={kpiDrilldown !== null}
        onDong={() => setKpiDrilldown(null)}
        tieu_de={
          kpiDrilldown === 'tong_nhan_su'
            ? `Nhân sự (${thongKeNgayTongHop.tong})`
            : kpiDrilldown === 'da_gui'
            ? `Đã gửi báo cáo (${thongKeNgayTongHop.daGui.length})`
            : kpiDrilldown === 'tam_luu'
            ? `Đang tạm lưu (${thongKeNgayTongHop.tamLuu.length})`
            : `Chưa nộp báo cáo (${thongKeNgayTongHop.chuaNop.length})`
        }
        kich_thuoc="md"
      >
        {(() => {
          const dsNhanSuMuc =
            kpiDrilldown === 'tong_nhan_su'
              ? [...thongKeNgayTongHop.daNop, ...thongKeNgayTongHop.chuaNop]
              : kpiDrilldown === 'da_gui'
              ? thongKeNgayTongHop.daGui
              : kpiDrilldown === 'tam_luu'
              ? thongKeNgayTongHop.tamLuu
              : thongKeNgayTongHop.chuaNop;

          if (dsNhanSuMuc.length === 0) {
            return (
              <div className="py-10 text-center text-sm text-slate-600">
                Không có nhân sự nào trong nhóm này.
              </div>
            );
          }

          return (
            <div className="divide-y divide-slate-100">
              {dsNhanSuMuc.map((ns) => {
                const pb = dsPhongBan.find((x) => x.id === ns.phong_ban_id)?.ten_phong_ban || 'Chưa phân phòng';
                const bccv = thongKeNgayTongHop.dsBaoCao.find((b) => b.nhan_vien_id === ns.id);
                return (
                  <div
                    key={ns.id}
                    onClick={() => {
                      if (bccv) {
                        setKpiDrilldown(null);
                        moChinhSua(bccv);
                      }
                    }}
                    className={cn(
                      'py-3.5 flex items-center justify-between gap-3',
                      bccv && 'cursor-pointer active:bg-slate-50 rounded-xl px-2 -mx-2'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-slate-900 truncate">{ns.ho_va_ten}</div>
                      <div className="text-[13px] text-slate-600 truncate">{pb}</div>
                    </div>
                    {bccv ? (
                      <span
                        className={cn(
                          'px-2.5 py-1 rounded-full text-xs font-semibold shrink-0',
                          bccv.trang_thai === 'tam_luu'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-[#107555] border border-emerald-200'
                        )}
                      >
                        {bccv.trang_thai === 'tam_luu' ? 'Tạm lưu' : 'Xem'}
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 shrink-0">
                        Chưa nộp
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}
      </Ban_Ve>

      {/* FAB Tạo báo cáo mới góc dưới phải Mobile */}
      <NutFAB onClick={() => moTaoMoi()} nhan="Tạo báo cáo mới" />

      {/* Drawer tạo/sửa báo cáo */}
      <FormBaoCaoCongViecDrawer
        mo={moDrawer}
        onDong={() => {
          setMoDrawer(false);
          setDangSua(null);
          setNgayTaoMacDinh(null);
          setLoiForm(null);
        }}
        dangSua={dangSua}
        ngayMacDinh={ngayTaoMacDinh || undefined}
        danhSachDuAn={dsDuAnHieuLuc.map((x) => ({ id: x.id, ten_du_an: x.ten_du_an }))}
        onLuu={xuLyLuuForm}
        dangXuLy={dangXuLyForm}
        loi={loiForm}
      />

      {/* Toast notifications */}
      <div className="fixed top-4 inset-x-4 sm:inset-x-auto sm:right-5 z-[90] space-y-2 sm:max-w-[360px] pointer-events-none">
        {dsToast.map((t) => (
          <div
            key={t.id}
            className={cn(
              'pointer-events-auto rounded-2xl p-3.5 flex items-start gap-3 text-sm font-semibold border shadow-lg',
              t.dang === 'thanh_cong'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            )}
          >
            {t.dang === 'thanh_cong' ? (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600 mt-0.5" />
            ) : (
              <AlertTriangle className="size-4 shrink-0 text-rose-600 mt-0.5" />
            )}
            <div className="flex-1">{t.noi_dung}</div>
          </div>
        ))}
      </div>
    </Bo_Cuc_Trang>
  );
}

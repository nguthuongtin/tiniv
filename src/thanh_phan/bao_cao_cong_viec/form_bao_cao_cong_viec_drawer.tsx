'use client';

import { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Plus,
  Trash2,
  AlertCircle,
  CalendarDays,
  Save,
  Send
} from 'lucide-react';
import type { BaoCaoCongViec, ChiTietBaoCaoCongViec } from '../../thu_vien/types/bao_cao_cong_viec';
import type {
  CapNhatBaoCaoCongViecDTO,
  TaoMoiBaoCaoCongViecDTO
} from '../../dich_vu/bao_cao_cong_viec/dich_vu_bao_cao_cong_viec';
import useStoreXacThuc from '../../thu_vien/zustand/store_xac_thuc';
import { danhSachLichGapKH } from '../../dich_vu/lich_gap_kh/dich_vu_lich_gap_kh';
import { phanTichNoiDungBaoCao, layTieuDeCotLoi, khongLapTenKhachHangTrongTieuDe } from '../../thu_vien/utils/dinh_dang_bao_cao';
import { Ban_Ve } from '../ui';

const homNay = () => {
  const d = new Date();
  const nam = d.getFullYear();
  const thang = String(d.getMonth() + 1).padStart(2, '0');
  const ngay = String(d.getDate()).padStart(2, '0');
  return `${nam}-${thang}-${ngay}`;
};

interface FormBaoCaoCongViecDrawerProps {
  mo: boolean;
  onDong: () => void;
  dangSua: BaoCaoCongViec | null;
  ngayMacDinh?: string;
  danhSachDuAn?: { id: string; ten_du_an: string }[];
  onLuu: (
    data: TaoMoiBaoCaoCongViecDTO | CapNhatBaoCaoCongViecDTO,
    banGhi?: BaoCaoCongViec
  ) => Promise<void>;
  dangXuLy: boolean;
  loi?: string | null;
}

const taoDongMoi = (): ChiTietBaoCaoCongViec => ({
  du_an_id: null,
  noi_dung: ''
});

export default function FormBaoCaoCongViecDrawer(props: FormBaoCaoCongViecDrawerProps) {
  const {
    mo,
    onDong,
    dangSua,
    ngayMacDinh,
    onLuu,
    dangXuLy,
    loi
  } = props;

  const { nguoiDungHienTai } = useStoreXacThuc();
  const [ngayBaoCao, setNgayBaoCao] = useState<string>(homNay());
  const [danhSachDong, setDanhSachDong] = useState<ChiTietBaoCaoCongViec[]>([taoDongMoi()]);
  const [loiCucBo, setLoiCucBo] = useState<string | null>(null);
  const [dangLayLich, setDangLayLich] = useState(false);
  const [thongBaoLich, setThongBaoLich] = useState<string | null>(null);

  const dongCanFocusRef = useRef<number | null>(null);

  // Tự động lấy việc từ Lịch làm việc theo quy chuẩn:
  // - Nếu đã bấm hoàn thành và có kết quả: chỉ lấy nội dung (không có chữ HOÀN THÀNH)
  // - Nếu chưa hoàn thành: gắn tiền tố [CHƯA HOÀN THÀNH]
  const layDuLieuTuLichLamViec = async () => {
    if (!ngayBaoCao) return;
    setDangLayLich(true);
    setThongBaoLich(null);
    try {
      const userId = dangSua?.nhan_vien_id || nguoiDungHienTai?.id;
      const dsLich = await danhSachLichGapKH({
        tu_ngay: ngayBaoCao,
        den_ngay: ngayBaoCao,
        nguoi_phu_trach_id: userId
      });

      const lichHomNay = dsLich.filter(
        (l) =>
          l.ngay === ngayBaoCao &&
          (!userId || l.nguoi_phu_trach_id === userId || l.nguoi_tao_id === userId)
      );

      if (lichHomNay.length === 0) {
        setThongBaoLich('Không có lịch làm việc trong ngày ' + ngayBaoCao);
        setTimeout(() => setThongBaoLich(null), 3000);
        return;
      }

      const dsDongLich: ChiTietBaoCaoCongViec[] = lichHomNay.map((lich) => {
        const tieuDe = khongLapTenKhachHangTrongTieuDe(lich.tieu_de || '', lich.ten_khach_hang);
        const daXong = lich.trang_thai === 'da_hoan_thanh';
        const ketQua = (lich.ket_qua || '').trim();
        let noiDung = '';
        if (daXong) {
          if (ketQua && ketQua.toLowerCase() !== tieuDe.toLowerCase()) {
            noiDung = `${tieuDe}: ${ketQua}`;
          } else {
            noiDung = tieuDe;
          }
        } else {
          noiDung = `[CHƯA HOÀN THÀNH] ${tieuDe}`;
        }
        return {
          du_an_id: lich.du_an_id || null,
          noi_dung: noiDung
        };
      });

      setDanhSachDong((prev) => {
        const copy = [...prev].filter((d) => d.noi_dung.trim().length > 0);
        for (const dMoi of dsDongLich) {
          const coreMoi = layTieuDeCotLoi(dMoi.noi_dung);
          const prefixMoi = coreMoi.split(':')[0].trim();
          const idxDaCo = copy.findIndex((d) => {
            const coreCu = layTieuDeCotLoi(d.noi_dung);
            const prefixCu = coreCu.split(':')[0].trim();
            return (
              coreCu === coreMoi ||
              coreCu.includes(coreMoi) ||
              coreMoi.includes(coreCu) ||
              (prefixMoi.length > 0 && prefixCu === prefixMoi)
            );
          });
          if (idxDaCo >= 0) {
            copy[idxDaCo] = dMoi;
          } else {
            copy.push(dMoi);
          }
        }
        return copy.length > 0 ? copy : [taoDongMoi()];
      });

      setThongBaoLich(`Đã đồng bộ ${lichHomNay.length} việc từ lịch làm việc!`);
      setTimeout(() => setThongBaoLich(null), 3000);
    } catch (err) {
      console.error('Lỗi lấy lịch làm việc:', err);
      setThongBaoLich('Lỗi kết nối khi lấy lịch làm việc');
      setTimeout(() => setThongBaoLich(null), 3000);
    } finally {
      setDangLayLich(false);
    }
  };

  const toggleTrangThaiHoanThanhDong = (index: number) => {
    setDanhSachDong((prev) => {
      const copy = [...prev];
      const dong = copy[index];
      if (!dong) return prev;
      const info = phanTichNoiDungBaoCao(dong.noi_dung);
      if (info.isChuaXong) {
        copy[index] = { ...dong, noi_dung: info.noiDungSach };
      } else {
        copy[index] = { ...dong, noi_dung: `[CHƯA HOÀN THÀNH] ${info.noiDungSach}` };
      }
      return copy;
    });
  };

  // Focus vào dòng mới khi thêm dòng
  useEffect(() => {
    if (dongCanFocusRef.current !== null) {
      const idx = dongCanFocusRef.current;
      const el = document.getElementById(`f-bccv-nd-${idx}`);
      if (el) {
        el.focus();
      }
      dongCanFocusRef.current = null;
    }
  }, [danhSachDong.length]);

  // Khởi tạo dữ liệu form khi mở Drawer
  useEffect(() => {
    if (!mo) return;
    setLoiCucBo(null);
    if (dangSua) {
      const dsChiTiet: ChiTietBaoCaoCongViec[] =
        dangSua.danh_sach_chi_tiet && Array.isArray(dangSua.danh_sach_chi_tiet) && dangSua.danh_sach_chi_tiet.length > 0
          ? dangSua.danh_sach_chi_tiet.map((ct) => ({
              du_an_id: ct.du_an_id ?? null,
              noi_dung: ct.noi_dung || ''
            }))
          : dangSua.noi_dung_thuc_hien
            ? [
                {
                  du_an_id: dangSua.du_an_id ?? null,
                  noi_dung: dangSua.noi_dung_thuc_hien
                }
              ]
            : [taoDongMoi()];

      setNgayBaoCao(dangSua.ngay_bao_cao || homNay());
      setDanhSachDong(dsChiTiet.length > 0 ? dsChiTiet : [taoDongMoi()]);
    } else {
      setNgayBaoCao(ngayMacDinh || homNay());
      setDanhSachDong([taoDongMoi()]);
    }
  }, [mo, dangSua, ngayMacDinh]);

  const capNhatNoiDungDong = (index: number, noiDungMoi: string) => {
    setDanhSachDong((prev) => {
      const copy = [...prev];
      if (copy[index]) {
        copy[index] = { ...copy[index], noi_dung: noiDungMoi };
      }
      return copy;
    });
  };

  const themDong = () => {
    dongCanFocusRef.current = danhSachDong.length;
    setDanhSachDong((prev) => [...prev, taoDongMoi()]);
  };

  const xoaDong = (index: number) => {
    setDanhSachDong((prev) => {
      if (prev.length <= 1) {
        return [{ du_an_id: null, noi_dung: '' }];
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  // Xử lý phím Enter để tạo dòng mới ngay lập tức
  const xuLyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (index === danhSachDong.length - 1) {
        themDong();
      } else {
        const nextEl = document.getElementById(`f-bccv-nd-${index + 1}`);
        if (nextEl) nextEl.focus();
      }
    }
  };

  // Xử lý dán nhiều dòng: nếu dán nhiều dòng, tự tách thành các dòng việc
  const xuLyPaste = (e: React.ClipboardEvent<HTMLInputElement>, index: number) => {
    const text = e.clipboardData.getData('text');
    if (!text || !text.includes('\n')) return;

    const lines = text
      .split('\n')
      .map((l) => l.trim().replace(/^[-*•\d.]+\s*/, ''))
      .filter((l) => l.length > 0);

    if (lines.length > 1) {
      e.preventDefault();
      setDanhSachDong((prev) => {
        const trc = prev.slice(0, index);
        const sau = prev.slice(index + 1);
        const chen = lines.map((l) => ({ du_an_id: null, noi_dung: l }));
        return [...trc, ...chen, ...sau];
      });
    }
  };

  const thucHienLuu = async (trangThai: 'tam_luu' | 'da_gui') => {
    // 1. Force blur active element trên mobile
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    setLoiCucBo(null);

    // 2. Thu thập danh sách chi tiết hợp lệ
    const danhSachChuanHoa = danhSachDong
      .map((ct) => ({
        du_an_id: ct.du_an_id ?? null,
        noi_dung: (ct.noi_dung || '').trim()
      }))
      .filter((ct) => ct.noi_dung.length > 0);

    if (danhSachChuanHoa.length === 0) {
      setLoiCucBo('Vui lòng nhập ít nhất một nội dung công việc.');
      return;
    }

    if (!ngayBaoCao) {
      setLoiCucBo('Ngày báo cáo không được để trống.');
      return;
    }

    if (dangSua) {
      const dto: CapNhatBaoCaoCongViecDTO = {
        ngay_bao_cao: ngayBaoCao,
        danh_sach_chi_tiet: danhSachChuanHoa,
        kho_khan: null,
        trang_thai: trangThai
      };
      await onLuu(dto, dangSua);
    } else {
      const dto: TaoMoiBaoCaoCongViecDTO = {
        ngay_bao_cao: ngayBaoCao,
        danh_sach_chi_tiet: danhSachChuanHoa,
        kho_khan: null,
        trang_thai: trangThai
      };
      await onLuu(dto);
    }
  };

  const laBanNhap = dangSua?.trang_thai === 'tam_luu';

  return (
    <Ban_Ve
      mo={mo}
      onDong={onDong}
      chieu_cao="cao"
      tieu_de={
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-xl bg-emerald-50 text-[#107555] flex items-center justify-center shrink-0">
            <FileText className="size-4" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-bold text-slate-900 text-base sm:text-lg truncate">
              {dangSua ? 'Cập nhật báo cáo' : 'Báo cáo ngày'}
            </span>
            {laBanNhap && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                Tạm lưu
              </span>
            )}
          </div>
        </div>
      }
      cuoi={
        <div className="flex items-center justify-between gap-2.5 w-full">
          <button
            type="button"
            onClick={onDong}
            disabled={dangXuLy}
            className="hidden sm:inline-flex h-10 px-4 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Đóng
          </button>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => void thucHienLuu('tam_luu')}
              disabled={dangXuLy}
              className="flex-1 sm:flex-none h-11 sm:h-10 px-4 rounded-xl border border-amber-300 bg-amber-50/70 text-amber-800 hover:bg-amber-100 text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition active:scale-[0.98]"
            >
              <Save className="size-4 shrink-0" />
              <span>{dangXuLy ? 'Đang lưu...' : 'Lưu nháp'}</span>
            </button>
            <button
              type="button"
              onClick={() => void thucHienLuu('da_gui')}
              disabled={dangXuLy}
              className="flex-[1.3] sm:flex-none h-11 sm:h-10 px-5 rounded-xl font-bold text-sm text-white bg-[#107555] hover:bg-[#0d6146] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 transition active:scale-[0.98]"
            >
              <Send className="size-4 shrink-0" />
              <span>{dangXuLy ? 'Đang gửi...' : laBanNhap ? 'Gửi báo cáo' : dangSua ? 'Lưu & Gửi' : 'Gửi báo cáo'}</span>
            </button>
          </div>
        </div>
      }
    >
      <form
        id="form-bao-cao-cong-viec"
        onSubmit={(e) => {
          e.preventDefault();
          void thucHienLuu('da_gui');
        }}
        className="space-y-4"
      >
        {(loi || loiCucBo) && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700 font-medium flex items-center gap-2.5">
            <AlertCircle className="size-4 shrink-0" />
            <span>{loi || loiCucBo}</span>
          </div>
        )}

        {/* Ngày báo cáo */}
        <div>
          <label htmlFor="f-bccv-ngay" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Ngày báo cáo
          </label>
          <input
            id="f-bccv-ngay"
            type="date"
            disabled={dangXuLy}
            value={ngayBaoCao}
            onChange={(e) => setNgayBaoCao(e.target.value)}
            className="w-full h-11 sm:h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 focus:outline-none focus:border-[#107555] focus:ring-2 focus:ring-emerald-500/15 transition disabled:opacity-50 font-semibold"
          />
        </div>

        {/* Danh sách công việc */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Công việc ({danhSachDong.length})
            </span>
            <button
              type="button"
              onClick={layDuLieuTuLichLamViec}
              disabled={dangLayLich || dangXuLy}
              className="h-9 px-3 text-xs font-bold text-[#107555] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-[0.98]"
            >
              <CalendarDays className="size-3.5" />
              <span>{dangLayLich ? 'Đang lấy...' : 'Lấy từ lịch'}</span>
            </button>
          </div>

          {thongBaoLich && (
            <div className="text-xs font-semibold text-[#107555] bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
              {thongBaoLich}
            </div>
          )}

          <div className="space-y-2.5">
            {danhSachDong.map((dong, index) => {
              const info = phanTichNoiDungBaoCao(dong.noi_dung);
              return (
                <div key={index} className="space-y-1.5">
                  {info.isChuaXong && (
                    <button
                      type="button"
                      onClick={() => toggleTrangThaiHoanThanhDong(index)}
                      className="ml-9 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <span className="size-1.5 rounded-full bg-rose-600" />
                      <span>Chưa hoàn thành · Chạm để đánh dấu xong</span>
                    </button>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="size-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                      {index + 1}
                    </span>

                    <input
                      id={`f-bccv-nd-${index}`}
                      type="text"
                      autoComplete="off"
                      disabled={dangXuLy}
                      value={info.isChuaXong ? info.noiDungSach : dong.noi_dung}
                      onChange={(e) => {
                        const val = e.target.value;
                        const noiDungLuu = info.isChuaXong ? `[CHƯA HOÀN THÀNH] ${val}` : val;
                        capNhatNoiDungDong(index, noiDungLuu);
                      }}
                      onKeyDown={(e) => xuLyKeyDown(e, index)}
                      onPaste={(e) => xuLyPaste(e, index)}
                      placeholder={`Nội dung công việc ${index + 1}...`}
                      className="flex-1 min-w-0 h-11 sm:h-10 px-3.5 bg-white border border-slate-200 rounded-xl text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#107555] focus:ring-2 focus:ring-emerald-500/15 transition disabled:opacity-50"
                    />

                    <button
                      type="button"
                      onClick={() => xoaDong(index)}
                      disabled={dangXuLy}
                      aria-label="Xóa dòng"
                      className="size-11 sm:size-9 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center transition disabled:opacity-50 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={themDong}
            disabled={dangXuLy}
            className="w-full h-11 sm:h-10 px-3 text-sm sm:text-xs font-bold border border-dashed border-emerald-300 bg-emerald-50/40 text-[#107555] hover:bg-emerald-50 rounded-xl transition inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-[0.99]"
          >
            <Plus className="size-4" />
            <span>Thêm công việc</span>
          </button>
        </div>
      </form>
    </Ban_Ve>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, Loader2, Search, Check, X } from 'lucide-react';
import type { NhanSu, PhongBan } from '../../thu_vien/types/nhan_su';
import {
  layCauHinhDongBoBaoCaoNgay,
  capNhatCauHinhDongBoBaoCaoNgay,
  type CauHinhDongBoBaoCaoNgay
} from '../../dich_vu/cau_hinh/dich_vu_cau_hinh_dong_bo_bao_cao';
import { cn } from '../../thu_vien/utils/cn';

interface BangCauHinhDongBoBaoCaoProps {
  dsNhanSu: NhanSu[];
  dsPhongBan: PhongBan[];
  onThongBao: (dang: 'thanh_cong' | 'loi', noiDung: string) => void;
}

export default function BangCauHinhDongBoBaoCao({
  dsNhanSu,
  dsPhongBan,
  onThongBao
}: BangCauHinhDongBoBaoCaoProps) {
  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState<string | null>(null);
  const [cauHinh, setCauHinh] = useState<CauHinhDongBoBaoCaoNgay>({
    mac_dinh_bat: true,
    theo_nhan_su: {},
    mac_dinh_can_bao_cao: true,
    can_bao_cao_theo_nhan_su: {}
  });
  const [tuKhoa, setTuKhoa] = useState('');
  const [phongBanId, setPhongBanId] = useState('tat_ca');

  useEffect(() => {
    let huy = false;
    (async () => {
      setDangTai(true);
      const data = await layCauHinhDongBoBaoCaoNgay(true);
      if (!huy) {
        setCauHinh(data);
        setDangTai(false);
      }
    })();
    return () => {
      huy = true;
    };
  }, []);

  const mapPhongBan = useMemo(
    () => new Map(dsPhongBan.map((pb) => [pb.id, pb.ten_phong_ban])),
    [dsPhongBan]
  );

  const dsNhanSuHoatDong = useMemo(() => {
    return dsNhanSu
      .filter((ns) => ns.trang_thai === true || (ns as any).trang_thai_du_lieu === 'hoat_dong')
      .sort((a, b) => (a.ho_va_ten || '').localeCompare(b.ho_va_ten || '', 'vi'));
  }, [dsNhanSu]);

  const dsLoc = useMemo(() => {
    const q = tuKhoa.trim().toLowerCase();
    return dsNhanSuHoatDong.filter((ns) => {
      if (phongBanId !== 'tat_ca' && ns.phong_ban_id !== phongBanId) return false;
      if (q) {
        const ten = (ns.ho_va_ten || '').toLowerCase();
        const email = (ns.email || '').toLowerCase();
        const ma = (ns.ma_nhan_vien || '').toLowerCase();
        if (!ten.includes(q) && !email.includes(q) && !ma.includes(q)) return false;
      }
      return true;
    });
  }, [dsNhanSuHoatDong, phongBanId, tuKhoa]);

  const layTrangThaiNhanSu = (id: string): boolean => {
    if (Object.prototype.hasOwnProperty.call(cauHinh.theo_nhan_su, id)) {
      return cauHinh.theo_nhan_su[id];
    }
    return cauHinh.mac_dinh_bat;
  };

  const layTrangThaiCanBaoCao = (id: string): boolean => {
    if (Object.prototype.hasOwnProperty.call(cauHinh.can_bao_cao_theo_nhan_su, id)) {
      return cauHinh.can_bao_cao_theo_nhan_su[id];
    }
    return cauHinh.mac_dinh_can_bao_cao;
  };

  const soNhanSuDangBat = useMemo(
    () => dsNhanSuHoatDong.filter((ns) => layTrangThaiNhanSu(ns.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dsNhanSuHoatDong, cauHinh]
  );

  const soNhanSuCanBaoCao = useMemo(
    () => dsNhanSuHoatDong.filter((ns) => layTrangThaiCanBaoCao(ns.id)).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dsNhanSuHoatDong, cauHinh]
  );

  const doiMacDinh = async (bat: boolean) => {
    setDangLuu('mac_dinh');
    try {
      const moi = await capNhatCauHinhDongBoBaoCaoNgay({ mac_dinh_bat: bat });
      setCauHinh(moi);
      onThongBao('thanh_cong', `Đã ${bat ? 'bật' : 'tắt'} mặc định cho nhân sự chưa cấu hình riêng.`);
    } catch (e) {
      onThongBao('loi', 'Không thể lưu cấu hình: ' + (e as Error).message);
    } finally {
      setDangLuu(null);
    }
  };

  const doiTrangThaiNhanSu = async (ns: NhanSu, bat: boolean) => {
    setDangLuu(ns.id);
    try {
      const moi = await capNhatCauHinhDongBoBaoCaoNgay({
        theo_nhan_su: {
          ...cauHinh.theo_nhan_su,
          [ns.id]: bat
        }
      });
      setCauHinh(moi);
      onThongBao('thanh_cong', `Đã ${bat ? 'bật' : 'tắt'} tự động lấy lịch vào báo cáo ngày cho ${ns.ho_va_ten}.`);
    } catch (e) {
      onThongBao('loi', 'Cập nhật thất bại: ' + (e as Error).message);
    } finally {
      setDangLuu(null);
    }
  };

  const doiTrangThaiCanBaoCao = async (ns: NhanSu, bat: boolean) => {
    setDangLuu(`bc_${ns.id}`);
    try {
      const moi = await capNhatCauHinhDongBoBaoCaoNgay({
        can_bao_cao_theo_nhan_su: {
          ...cauHinh.can_bao_cao_theo_nhan_su,
          [ns.id]: bat
        }
      });
      setCauHinh(moi);
      onThongBao('thanh_cong', `Đã ${bat ? 'bật' : 'tắt'} yêu cầu báo cáo ngày cho ${ns.ho_va_ten}.`);
    } catch (e) {
      onThongBao('loi', 'Cập nhật thất bại: ' + (e as Error).message);
    } finally {
      setDangLuu(null);
    }
  };

  const capNhatHangLoat = async (bat: boolean) => {
    if (dsLoc.length === 0) return;
    setDangLuu('hang_loat');
    try {
      const banDoMoi = { ...cauHinh.theo_nhan_su };
      for (const ns of dsLoc) {
        banDoMoi[ns.id] = bat;
      }
      const moi = await capNhatCauHinhDongBoBaoCaoNgay({ theo_nhan_su: banDoMoi });
      setCauHinh(moi);
      onThongBao('thanh_cong', `Đã ${bat ? 'bật' : 'tắt'} cho ${dsLoc.length} nhân sự đang hiển thị.`);
    } catch (e) {
      onThongBao('loi', 'Cập nhật hàng loạt thất bại: ' + (e as Error).message);
    } finally {
      setDangLuu(null);
    }
  };

  if (dangTai) {
    return (
      <div className="flex items-center justify-center py-16 text-slate-500 gap-2 text-sm">
        <Loader2 className="size-4 animate-spin" />
        <span>Đang tải cấu hình...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
            <CalendarCheck2 className="size-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Cấu hình báo cáo ngày &amp; đồng bộ lịch làm việc
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Cần báo cáo: {soNhanSuCanBaoCao}/{dsNhanSuHoatDong.length} • Tự động lấy lịch: {soNhanSuDangBat}/{dsNhanSuHoatDong.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
          <span className="text-xs font-semibold text-slate-700">Mặc định hệ thống</span>
          <button
            type="button"
            disabled={dangLuu !== null}
            onClick={() => void doiMacDinh(!cauHinh.mac_dinh_bat)}
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50',
              cauHinh.mac_dinh_bat ? 'bg-emerald-600' : 'bg-slate-300'
            )}
            aria-label="Bật/tắt mặc định hệ thống"
          >
            <span
              className={cn(
                'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow transition',
                cauHinh.mac_dinh_bat ? 'translate-x-5' : 'translate-x-0'
              )}
            />
          </button>
        </div>
      </div>

      {/* Bộ lọc & Thao tác nhanh */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={tuKhoa}
              onChange={(e) => setTuKhoa(e.target.value)}
              placeholder="Tìm nhân sự..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600"
            />
          </div>
          <select
            value={phongBanId}
            onChange={(e) => setPhongBanId(e.target.value)}
            className="h-9 px-3 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-600 font-medium text-slate-700"
          >
            <option value="tat_ca">Tất cả phòng ban</option>
            {dsPhongBan.map((pb) => (
              <option key={pb.id} value={pb.id}>
                {pb.ten_phong_ban}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={dangLuu !== null || dsLoc.length === 0}
            onClick={() => void capNhatHangLoat(true)}
            className="h-9 px-3 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="size-3.5" />
            Bật tất cả
          </button>
          <button
            type="button"
            disabled={dangLuu !== null || dsLoc.length === 0}
            onClick={() => void capNhatHangLoat(false)}
            className="h-9 px-3 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <X className="size-3.5" />
            Tắt tất cả
          </button>
        </div>
      </div>

      {/* Bảng Desktop */}
      <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl bg-white">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4 w-12 text-center">STT</th>
              <th className="py-3 px-4">Nhân sự</th>
              <th className="py-3 px-4">Phòng ban</th>
              <th className="py-3 px-4">Chức vụ</th>
              <th className="py-3 px-4 text-center w-36">Cần báo cáo</th>
              <th className="py-3 px-4 text-right w-40">Tự động lấy lịch</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {dsLoc.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  Không có nhân sự phù hợp.
                </td>
              </tr>
            ) : (
              dsLoc.map((ns, idx) => {
                const dangBat = layTrangThaiNhanSu(ns.id);
                const canBaoCao = layTrangThaiCanBaoCao(ns.id);
                const dangXuLy = dangLuu === ns.id || dangLuu === `bc_${ns.id}` || dangLuu === 'hang_loat';
                return (
                  <tr key={ns.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3 px-4 text-center text-slate-400 font-medium">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{ns.ho_va_ten}</div>
                      {ns.email && <div className="text-[11px] text-slate-400">{ns.email}</div>}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {ns.phong_ban_id ? mapPhongBan.get(ns.phong_ban_id) || '—' : '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{ns.chuc_vu || '—'}</td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={dangXuLy}
                          onClick={() => void doiTrangThaiCanBaoCao(ns, !canBaoCao)}
                          className={cn(
                            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50',
                            canBaoCao ? 'bg-emerald-600' : 'bg-slate-300'
                          )}
                          aria-label={`Bật/tắt cần báo cáo cho ${ns.ho_va_ten}`}
                        >
                          <span
                            className={cn(
                              'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow transition',
                              canBaoCao ? 'translate-x-5' : 'translate-x-0'
                            )}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2.5">
                        <span
                          className={cn(
                            'text-[11px] font-semibold',
                            dangBat ? 'text-emerald-700' : 'text-slate-400'
                          )}
                        >
                          {dangBat ? 'Bật' : 'Tắt'}
                        </span>
                        <button
                          type="button"
                          disabled={dangXuLy}
                          onClick={() => void doiTrangThaiNhanSu(ns, !dangBat)}
                          className={cn(
                            'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50',
                            dangBat ? 'bg-emerald-600' : 'bg-slate-300'
                          )}
                          aria-label={`Bật/tắt tự động đồng bộ cho ${ns.ho_va_ten}`}
                        >
                          <span
                            className={cn(
                              'pointer-events-none inline-block size-5 transform rounded-full bg-white shadow transition',
                              dangBat ? 'translate-x-5' : 'translate-x-0'
                            )}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Thẻ Mobile */}
      <div className="md:hidden space-y-2.5">
        {dsLoc.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 border border-slate-200 rounded-xl">
            Không có nhân sự phù hợp.
          </div>
        ) : (
          dsLoc.map((ns) => {
            const dangBat = layTrangThaiNhanSu(ns.id);
            const canBaoCao = layTrangThaiCanBaoCao(ns.id);
            const dangXuLy = dangLuu === ns.id || dangLuu === `bc_${ns.id}` || dangLuu === 'hang_loat';
            return (
              <div
                key={ns.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2.5"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-xs text-slate-900 truncate">{ns.ho_va_ten}</div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {ns.phong_ban_id ? mapPhongBan.get(ns.phong_ban_id) || '—' : '—'}
                    {ns.chuc_vu ? ` • ${ns.chuc_vu}` : ''}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 font-medium">Cần báo cáo</span>
                    <button
                      type="button"
                      disabled={dangXuLy}
                      onClick={() => void doiTrangThaiCanBaoCao(ns, !canBaoCao)}
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50',
                        canBaoCao ? 'bg-emerald-600' : 'bg-slate-300'
                      )}
                      aria-label={`Bật/tắt cần báo cáo cho ${ns.ho_va_ten}`}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow transition',
                          canBaoCao ? 'translate-x-4' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600 font-medium">Tự động lấy lịch</span>
                    <button
                      type="button"
                      disabled={dangXuLy}
                      onClick={() => void doiTrangThaiNhanSu(ns, !dangBat)}
                      className={cn(
                        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors disabled:opacity-50',
                        dangBat ? 'bg-emerald-600' : 'bg-slate-300'
                      )}
                      aria-label={`Bật/tắt tự động đồng bộ cho ${ns.ho_va_ten}`}
                    >
                      <span
                        className={cn(
                          'pointer-events-none inline-block size-4 transform rounded-full bg-white shadow transition',
                          dangBat ? 'translate-x-4' : 'translate-x-0'
                        )}
                      />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

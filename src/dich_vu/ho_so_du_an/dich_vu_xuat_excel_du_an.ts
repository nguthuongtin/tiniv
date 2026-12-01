import type ExcelJS from 'exceljs';
import type { HoSoDuAn, TienDoDuAn } from '../../thu_vien/types/du_an';
import type { KhachHang } from '../../thu_vien/types/khach_hang';
import type { NhanSu, ChiNhanh } from '../../thu_vien/types/nhan_su';
import { danhSachChiNhanh } from '../co_cau_to_chuc/dich_vu_chi_nhanh';

const formatNgayVN = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

const formatThangNam = (dateStr?: string | null): string => {
  if (!dateStr) return '';
  const clean = dateStr.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length >= 2) {
    return `${parts[1]}/${parts[0]}`;
  }
  return '';
};

const formatNgayLocal = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const taiBlob = (buffer: ExcelJS.Buffer, filename: string): void => {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
};

const laNhatKyTuongTacKhachHang = (td: TienDoDuAn): boolean => {
  if (td.loai_nhat_ky === 'noi_bo') return false;

  const raw = (td.tinh_hinh_hien_tai || '').trim();
  const rawLower = raw.toLowerCase();
  const kqLower = (td.ket_qua_thuc_hien || '').trim().toLowerCase();

  // Loại bỏ các nhật ký nội bộ / điều phối / phê duyệt báo giá & tài liệu nội bộ
  if (
    rawLower.startsWith('đính kèm tài liệu:') ||
    rawLower.startsWith('gửi yêu cầu phối hợp') ||
    rawLower.includes('[yêu cầu phối hợp]') ||
    rawLower.includes('[khth nộp kết quả]') ||
    rawLower.includes('[đã duyệt kết quả phối hợp]') ||
    rawLower.includes('[yêu cầu hỗ trợ]') ||
    rawLower.includes('[hoàn tất hỗ trợ]') ||
    rawLower.includes('[hoàn thành hỗ trợ]') ||
    rawLower.includes('[xử lý hỗ trợ]') ||
    rawLower.includes('[yêu cầu chỉnh sửa') ||
    rawLower.includes('[yêu cầu làm lại') ||
    rawLower.includes('[phối hợp') ||
    rawLower.includes('[tpkh') ||
    rawLower.includes('[tpkd') ||
    rawLower.includes('[giám đốc') ||
    rawLower.includes('[gđ') ||
    rawLower.includes('họp nội bộ') ||
    kqLower.includes('tpkh đã kiểm tra') ||
    kqLower.includes('tpkd đã duyệt') ||
    kqLower.includes('sale đã nghiệm thu') ||
    kqLower.includes('giám đốc đã') ||
    kqLower.includes('chuyển tpkd phê duyệt') ||
    kqLower.includes('chuyển sale nghiệm thu') ||
    kqLower.includes('hoàn tất quy trình')
  ) {
    return false;
  }

  return true;
};

const layKetQuaDatDuocTuTienDo = (td: TienDoDuAn): string => {
  if (!laNhatKyTuongTacKhachHang(td)) return '';

  const kqTrucTiep = (td.ket_qua_thuc_hien || '').trim();
  if (kqTrucTiep) return kqTrucTiep;

  let raw = (td.tinh_hinh_hien_tai || '').trim();
  if (!raw) return '';

  // Nếu là bản ghi đồng bộ từ lịch công tác / tác nghiệp VP: chỉ lấy phần sau "Kết quả:"
  const matchKqLich = raw.match(/(?:—|-|\n)\s*Kết quả(?:\s*đạt\s*được)?\s*:\s*([\s\S]+)$/i);
  if (matchKqLich && matchKqLich[1]) {
    return matchKqLich[1].trim();
  }

  // Nếu là lịch công tác / tác nghiệp VP chưa có kết quả -> bỏ qua
  if (/^\[(?:Lịch công tác|Tác nghiệp VP)\b/i.test(raw)) {
    return '';
  }

  // Làm sạch tiền tố trạng thái nếu là nhật ký tương tác KH nhập trực tiếp
  raw = raw
    .replace(/^✅\s*\[Hoàn thành\]\s*/iu, '')
    .replace(/^\[(?:CHƯA HOÀN THÀNH|Chưa hoàn thành|Tiến độ)\]\s*:?\s*/iu, '')
    .replace(/^[🚗🏢⚡]\s*\[[^\]]+\]\s*(?:\[\d{2}:\d{2}\s*-\s*\d{2}:\d{2}\]\s*)?/iu, '')
    .trim();

  return raw;
};

// Tính chiều cao dòng động để không bị cắt chữ trong Excel
const tinhChieuCaoDong = (values: (string | number | null | undefined)[], widths: number[]): number => {
  let maxLines = 1;
  values.forEach((v, i) => {
    if (v === null || v === undefined) return;
    const str = String(v);
    if (!str) return;
    const lines = str.split('\n');
    let totalLinesInCell = 0;
    const w = widths[i] || 25;
    for (const line of lines) {
      if (!line) {
        totalLinesInCell += 1;
      } else {
        const wrapped = Math.ceil(line.length / Math.max(1, w - 3));
        totalLinesInCell += Math.max(1, wrapped);
      }
    }
    if (totalLinesInCell > maxLines) {
      maxLines = totalLinesInCell;
    }
  });
  return Math.max(26, Math.min(maxLines * 16 + 10, 240));
};

export interface TuyChonXuatExcelDuAn {
  danhSachDuAn: HoSoDuAn[];
  dsKhachHang: KhachHang[];
  dsNhanSu: NhanSu[];
  dsTienDo: TienDoDuAn[];
  dsChiNhanh?: ChiNhanh[];
  tenGiaiDoan?: Record<string, { nhan: string }>;
  tenTep?: string;
}

const MAP_TINH_TRANG_CHUAN: Record<string, string> = {
  moi_tao: 'Tiếp cận',
  tiep_can: 'Tiếp cận',
  khao_sat: 'Tiếp cận',
  len_giai_phap: 'Tiếp cận',
  bao_gia: 'Báo giá',
  co_chu_truong: 'Có chủ trương',
  dam_phan: 'Có chủ trương',
  ky_hop_dong: 'Ký HĐ',
  tt_dot_1: 'TT đợt 1',
  tam_ung: 'TT đợt 1',
  trien_khai: 'Triển khai',
  nghiem_thu: 'Hoàn thành & TT đợt 2',
  hoan_thanh: 'Hoàn thành & TT đợt 2',
  hoan_thanh_tt_dot_2: 'Hoàn thành & TT đợt 2',
  tam_dung: 'Tạm dừng/Hủy',
  huy: 'Tạm dừng/Hủy',
  tam_dung_huy: 'Tạm dừng/Hủy'
};

export const xuatExcelBaoCaoDuAn = async ({
  danhSachDuAn,
  dsKhachHang,
  dsNhanSu,
  dsTienDo,
  dsChiNhanh,
  tenGiaiDoan = {},
  tenTep
}: TuyChonXuatExcelDuAn): Promise<void> => {
  let chiNhanhList = dsChiNhanh;
  if (!chiNhanhList || chiNhanhList.length === 0) {
    try {
      const res = await danhSachChiNhanh();
      chiNhanhList = res.mang;
    } catch {
      chiNhanhList = [];
    }
  }

  const mapKH = new Map(dsKhachHang.map((k) => [k.id, k]));
  const mapNS = new Map(dsNhanSu.map((n) => [n.id, n]));
  const mapCN = new Map((chiNhanhList || []).map((c) => [c.id, c.ten_chi_nhanh]));

  // Nhóm tiến độ theo dự án, sắp xếp tăng dần theo thời gian (Lần 1 -> Lần N)
  const mapTienDo = new Map<string, TienDoDuAn[]>();
  const mapKetQuaTuongTac = new Map<string, string[]>();
  for (const td of dsTienDo) {
    if (td.trang_thai_du_lieu === 'da_xoa') continue;
    const arr = mapTienDo.get(td.du_an_id) ?? [];
    arr.push(td);
    mapTienDo.set(td.du_an_id, arr);
  }

  let maxSoLanTuongTac = 0;
  for (const hda of danhSachDuAn) {
    const arr = [...(mapTienDo.get(hda.id) ?? [])].sort((a, b) =>
      (a.ngay_tao || '').localeCompare(b.ngay_tao || '')
    );
    const ketQuas = arr
      .map((td) => layKetQuaDatDuocTuTienDo(td))
      .filter((kq) => kq.length > 0);
    mapKetQuaTuongTac.set(hda.id, ketQuas);
    if (ketQuas.length > maxSoLanTuongTac) {
      maxSoLanTuongTac = ketQuas.length;
    }
  }

  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('HỒ SƠ DỰ ÁN', {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1 }
  });

  // Cố định 3 dòng đầu (Row 1 tiêu đề lớn, Row 2 thông tin xuất, Row 3 header cột)
  sheet.views = [
    {
      state: 'frozen',
      xSplit: 0,
      ySplit: 3,
      topLeftCell: 'A4',
      activeCell: 'A4'
    }
  ];

  // Độ rộng các cột chuẩn + cột tương tác KH (mỗi lần cập nhật = 1 cột)
  const colWidths = [
    6,     // 1. STT
    18,    // 2. Đơn vị
    34,    // 3. Tên dự án
    28,    // 4. Khách hàng
    14,    // 5. Loại dự án
    16,    // 6. Kênh bán hàng
    22,    // 7. Sản phẩm
    20,    // 8. Sales phụ trách
    18,    // 9. Giai đoạn
    14,    // 10. Ngày bắt đầu
    12,    // 11. Tháng/Năm
    20,    // 12. Doanh thu dự tính (VNĐ)
    20,    // 13. Doanh thu thực tế (VNĐ)
    18,    // 14. Tiền về thực tế (VNĐ)
    26,    // 15. Ghi chú
    ...Array.from({ length: maxSoLanTuongTac }, () => 38)
  ];
  const tongSoCot = colWidths.length;

  colWidths.forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });

  const borderThin: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
  };

  const borderHeader: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FF0F2744' } },
    bottom: { style: 'medium', color: { argb: 'FF0F2744' } },
    left: { style: 'thin', color: { argb: 'FF334155' } },
    right: { style: 'thin', color: { argb: 'FF334155' } }
  };

  const todayStr = formatNgayLocal(new Date());

  // ==========================================
  // DÒNG 1: Tiêu đề báo cáo (Navy #0F2744)
  // ==========================================
  sheet.mergeCells(1, 1, 1, tongSoCot);
  const rowTitle = sheet.getRow(1);
  rowTitle.height = 34;
  const titleCell = rowTitle.getCell(1);
  titleCell.value = 'BÁO CÁO TỔNG HỢP HỒ SƠ DỰ ÁN & LỊCH SỬ TƯƠNG TÁC KHÁCH HÀNG';
  titleCell.font = { name: 'Arial', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F2744' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  // ==========================================
  // DÒNG 2: Phụ đề ngày xuất & quy mô
  // ==========================================
  sheet.mergeCells(2, 1, 2, tongSoCot);
  const rowSub = sheet.getRow(2);
  rowSub.height = 22;
  const subCell = rowSub.getCell(1);
  subCell.value = `Ngày xuất: ${formatNgayVN(todayStr)}   •   Tổng số dự án: ${danhSachDuAn.length}${maxSoLanTuongTac > 0 ? `   •   Tối đa ${maxSoLanTuongTac} lần tương tác KH` : ''}`;
  subCell.font = { name: 'Arial', size: 9.5, italic: true, color: { argb: 'FF475569' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  // ==========================================
  // DÒNG 3: Header các cột
  // ==========================================
  const headerTexts = [
    'STT',
    'Đơn vị',
    'Tên dự án',
    'Khách hàng',
    'Loại dự án',
    'Kênh bán hàng',
    'Sản phẩm',
    'Sales phụ trách',
    'Giai đoạn',
    'Ngày bắt đầu',
    'Tháng/Năm',
    'Doanh thu dự tính (VNĐ)',
    'Doanh thu thực tế (VNĐ)',
    'Tiền về thực tế (VNĐ)',
    'Ghi chú',
    ...Array.from({ length: maxSoLanTuongTac }, (_, i) => `Tương tác KH ${i + 1}`)
  ];

  const rowHeader = sheet.getRow(3);
  rowHeader.height = 30;
  headerTexts.forEach((text, i) => {
    const colIdx = i + 1;
    const cell = rowHeader.getCell(colIdx);
    cell.value = text;
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: colIdx > 15 ? 'FF0F766E' : 'FF1E3A5F' }
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = borderHeader;
  });

  // Tính tổng Doanh thu dự tính, Doanh thu thực tế, Tiền về thực tế
  const tongDtDuTinh = danhSachDuAn.reduce(
    (sum, d) => sum + (Number(d.gia_tri_du_kien || d.gia_tri_hop_dong) || 0),
    0
  );
  const tongDtThucTe = danhSachDuAn.reduce(
    (sum, d) => sum + (Number(d.gia_tri_hop_dong) || 0),
    0
  );
  const tongTienVe = danhSachDuAn.reduce(
    (sum, d) => sum + (Number(d.tien_ve_thuc_te) || 0),
    0
  );

  // ==========================================
  // DÒNG 4: Dòng Tổng cộng (Amber nhạt #FEF3C7)
  // ==========================================
  const rowSummary = sheet.getRow(4);
  rowSummary.height = 26;
  for (let c = 1; c <= tongSoCot; c++) {
    const cell = rowSummary.getCell(c);
    cell.border = borderThin;
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFFEF3C7' }
    };
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF92400E' } };
  }

  rowSummary.getCell(3).value = 'TỔNG CỘNG';
  rowSummary.getCell(3).alignment = { vertical: 'middle', horizontal: 'left' };

  const startRow = 5;
  const endRow = danhSachDuAn.length > 0 ? startRow + danhSachDuAn.length - 1 : startRow;

  if (danhSachDuAn.length > 0) {
    rowSummary.getCell(12).value = { formula: `SUM(L${startRow}:L${endRow})`, result: tongDtDuTinh };
    rowSummary.getCell(13).value = { formula: `SUM(M${startRow}:M${endRow})`, result: tongDtThucTe };
    rowSummary.getCell(14).value = { formula: `SUM(N${startRow}:N${endRow})`, result: tongTienVe };
  } else {
    rowSummary.getCell(12).value = 0;
    rowSummary.getCell(13).value = 0;
    rowSummary.getCell(14).value = 0;
  }
  rowSummary.getCell(12).numFmt = '#,##0';
  rowSummary.getCell(13).numFmt = '#,##0';
  rowSummary.getCell(14).numFmt = '#,##0';
  rowSummary.getCell(12).alignment = { vertical: 'middle', horizontal: 'right' };
  rowSummary.getCell(13).alignment = { vertical: 'middle', horizontal: 'right' };
  rowSummary.getCell(14).alignment = { vertical: 'middle', horizontal: 'right' };

  // ==========================================
  // DÒNG 5 TRỞ ĐI: Đổ dữ liệu từng dự án
  // ==========================================
  danhSachDuAn.forEach((hda, idx) => {
    const kh = hda.khach_hang_id ? mapKH.get(hda.khach_hang_id) : null;
    const qlda = hda.nguoi_quan_ly_id ? mapNS.get(hda.nguoi_quan_ly_id) : null;
    const theoDoi = hda.nguoi_phu_trach_id ? mapNS.get(hda.nguoi_phu_trach_id) : null;

    let donViText = '';
    if (hda.chi_nhanh_id && mapCN.has(hda.chi_nhanh_id)) {
      donViText = mapCN.get(hda.chi_nhanh_id) || '';
    } else if (theoDoi?.chi_nhanh_id && mapCN.has(theoDoi.chi_nhanh_id)) {
      donViText = mapCN.get(theoDoi.chi_nhanh_id) || '';
    } else if (qlda?.chi_nhanh_id && mapCN.has(qlda.chi_nhanh_id)) {
      donViText = mapCN.get(qlda.chi_nhanh_id) || '';
    }

    let loaiDuAnText = 'Doanh nghiệp';
    const rawLoaiKH = kh?.loai_khach_hang?.toLowerCase() || '';
    if (rawLoaiKH === 'to_chuc' || rawLoaiKH.includes('nhà nước') || rawLoaiKH.includes('nha nuoc')) {
      loaiDuAnText = 'Nhà nước';
    } else if (rawLoaiKH === 'ca_nhan' || rawLoaiKH.includes('tư nhân') || rawLoaiKH.includes('tu nhan') || rawLoaiKH.includes('cá nhân')) {
      loaiDuAnText = 'Tư nhân';
    } else if (rawLoaiKH === 'doanh_nghiep' || rawLoaiKH.includes('doanh nghiệp')) {
      loaiDuAnText = 'Doanh nghiệp';
    } else if (kh?.loai_khach_hang) {
      loaiDuAnText = kh.loai_khach_hang;
    }

    const kenhBanHangText = hda.kenh_ban_hang || 'Tự khai thác';
    const sanPhamText = hda.san_pham_khac_mo_ta || hda.mo_ta || '';
    const salesText = theoDoi?.ho_va_ten || qlda?.ho_va_ten || '';

    let tinhTrangText = 'Tiếp cận';
    if (hda.giai_doan) {
      if (MAP_TINH_TRANG_CHUAN[hda.giai_doan]) {
        tinhTrangText = MAP_TINH_TRANG_CHUAN[hda.giai_doan];
      } else if (tenGiaiDoan[hda.giai_doan]?.nhan) {
        tinhTrangText = tenGiaiDoan[hda.giai_doan].nhan;
      } else {
        tinhTrangText = String(hda.giai_doan);
      }
    }

    const ngayTiepCan = hda.ngay_tao_ho_so?.slice(0, 10) || hda.ngay_tao?.slice(0, 10) || '';
    const ngayBatDauStr = formatNgayVN(ngayTiepCan);
    const thangNamStr = formatThangNam(ngayTiepCan);

    const dtDuTinhVal = Number(hda.gia_tri_du_kien || hda.gia_tri_hop_dong || 0);
    const dtThucTeVal = Number(hda.gia_tri_hop_dong || 0);
    const tienVeThucTeVal = Number(hda.tien_ve_thuc_te || 0);

    const ghiChuText = (hda.ghi_chu || '').trim();
    const dsKetQuaTuongTac = mapKetQuaTuongTac.get(hda.id) ?? [];
    const cacCotTuongTac = Array.from({ length: maxSoLanTuongTac }, (_, i) => dsKetQuaTuongTac[i] || '');

    const rowData = [
      idx + 1,
      donViText,
      hda.ten_du_an,
      kh?.ten_khach_hang || '',
      loaiDuAnText,
      kenhBanHangText,
      sanPhamText,
      salesText,
      tinhTrangText,
      ngayBatDauStr,
      thangNamStr,
      dtDuTinhVal,
      dtThucTeVal,
      tienVeThucTeVal,
      ghiChuText,
      ...cacCotTuongTac
    ];

    const row = sheet.addRow(rowData);
    row.height = tinhChieuCaoDong(rowData, colWidths);
    const isEven = idx % 2 === 1;

    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Arial', size: 9.5, color: { argb: 'FF0F172A' } };
      cell.border = borderThin;
      if (isEven) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
      }

      if ([1, 2, 5, 6, 8, 9, 10, 11].includes(colNumber)) {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      } else if ([12, 13, 14].includes(colNumber)) {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '#,##0';
      } else {
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
      }

      if (colNumber === 3 || colNumber === 4) {
        cell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
      }
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  taiBlob(buffer, tenTep || `Bao_Cao_Ho_So_Du_An_${todayStr}.xlsx`);
};

export const xuatExcelTienDoDuAn = xuatExcelBaoCaoDuAn;
export type TuyChonXuatExcelTienDo = TuyChonXuatExcelDuAn;

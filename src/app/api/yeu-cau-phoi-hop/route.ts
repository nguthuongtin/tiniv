import { NextRequest, NextResponse } from 'next/server';
import { adminFirestore } from '@/thu_vien/firebase/admin_firebase';
import { guiThongBaoTelegram } from '@/dich_vu/thong_bao/dich_vu_telegram';
import { guiWebPushChoNhanSu } from '@/dich_vu/thong_bao/dich_vu_web_push_server';
import {
  LOAI_YEU_CAU_MAC_DINH,
  chuanHoaDanhSachLink,
  layNhanTrangThaiDichDanh,
  xacDinhTrangThaiBanDauYeuCau
} from '@/thu_vien/types/yeu_cau_phoi_hop';

const TEN_COLLECTION = 'yeu_cau_phoi_hop';

function taoCauHanhDongTuNhien(noiDung: string): string {
  const clean = noiDung.trim();
  const lower = clean.toLowerCase();

  if (
    lower.startsWith('gửi') ||
    lower.startsWith('lập') ||
    lower.startsWith('xin') ||
    lower.startsWith('yêu cầu') ||
    lower.startsWith('khảo sát') ||
    lower.startsWith('chuẩn bị') ||
    lower.startsWith('liên hệ')
  ) {
    return clean;
  }

  if (lower.startsWith('báo giá')) {
    return `Gửi yêu cầu ${clean.charAt(0).toLowerCase() + clean.slice(1)}`;
  }

  return `Gửi yêu cầu phối hợp: ${clean}`;
}

// GET: Lấy danh sách yêu cầu phối hợp
export async function GET(req: NextRequest) {
  try {
    const db = adminFirestore();
    const duAnId = req.nextUrl.searchParams.get('du_an_id');
    const nguoiTaoId = req.nextUrl.searchParams.get('nguoi_tao_id');

    let colRef: FirebaseFirestore.Query = db
      .collection(TEN_COLLECTION)
      .where('trang_thai_du_lieu', '==', 'hoat_dong');

    if (duAnId) {
      colRef = colRef.where('du_an_id', '==', duAnId);
    }
    if (nguoiTaoId) {
      colRef = colRef.where('nguoi_tao_id', '==', nguoiTaoId);
    }

    const snap = await colRef.limit(300).get();
    const danhSach = snap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    return NextResponse.json({
      thanh_cong: true,
      mang: danhSach
    });
  } catch (error: any) {
    console.error('[API yeu-cau-phoi-hop GET] Lỗi:', error);
    return NextResponse.json(
      { thanh_cong: false, thong_diep: error?.message || 'Lỗi server' },
      { status: 500 }
    );
  }
}

// POST: Tạo mới yêu cầu phối hợp
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body || !body.du_an_id || !body.noi_dung_yeu_cau) {
      return NextResponse.json(
        { thanh_cong: false, thong_diep: 'Thiếu thông tin dự án hoặc nội dung' },
        { status: 400 }
      );
    }

    const db = adminFirestore();
    const id = body.id || `yc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowISO = new Date().toISOString();

    const dsLinksDauVao = chuanHoaDanhSachLink(body.danh_sach_link_dau_vao, body.link_drive_dau_vao);
    const linkDauVaoChinh = dsLinksDauVao[0] || null;
    const nhatKyKhoiTao = {
      id: `log_${Date.now()}`,
      thoi_gian: nowISO,
      nguoi_thuc_hien_id: body.nguoi_tao_id || 'thanh_vien',
      ten_nguoi_thuc_hien: body.ten_nguoi_tao || 'Thành viên',
      chuc_vu: body.chuc_vu || null,
      vai_tro: body.vai_tro || null,
      hanh_dong: 'Tạo yêu cầu phối hợp',
      ghi_chu: body.noi_dung_yeu_cau,
      link_drive: linkDauVaoChinh,
      danh_sach_link: dsLinksDauVao.length > 0 ? dsLinksDauVao : null
    };

    const trangThaiBanDau = xacDinhTrangThaiBanDauYeuCau({
      trang_thai_ban_dau: body.trang_thai_ban_dau || body.trang_thai,
      vai_tro_nguoi_nhan: body.vai_tro_nguoi_nhan,
      chuc_vu_nguoi_nhan: body.chuc_vu_nguoi_nhan
    });
    const laGiaoThangCV = trangThaiBanDau === 'cho_cv_khth_thuc_hien';

    const yeuCauMoi = {
      ...body,
      id,
      loai_yeu_cau: (body.loai_yeu_cau || '').trim() || LOAI_YEU_CAU_MAC_DINH,
      link_drive_dau_vao: linkDauVaoChinh,
      danh_sach_link_dau_vao: dsLinksDauVao.length > 0 ? dsLinksDauVao : null,
      danh_sach_nhan_su_thuc_hien_ids:
        laGiaoThangCV && body.nguoi_nhan_id
          ? [body.nguoi_nhan_id]
          : Array.isArray(body.danh_sach_nhan_su_thuc_hien_ids) && laGiaoThangCV
          ? body.danh_sach_nhan_su_thuc_hien_ids
          : [],
      danh_sach_ten_nhan_su_thuc_hien:
        laGiaoThangCV && body.ten_nguoi_nhan
          ? [body.ten_nguoi_nhan]
          : Array.isArray(body.danh_sach_ten_nhan_su_thuc_hien) && laGiaoThangCV
          ? body.danh_sach_ten_nhan_su_thuc_hien
          : [],
      trang_thai: trangThaiBanDau,
      lich_su_xu_ly: Array.isArray(body.lich_su_xu_ly) && body.lich_su_xu_ly.length > 0 ? body.lich_su_xu_ly : [nhatKyKhoiTao],
      ngay_tao: body.ngay_tao || nowISO,
      ngay_cap_nhat: nowISO,
      trang_thai_du_lieu: 'hoat_dong'
    };

    await db.collection(TEN_COLLECTION).doc(id).set(yeuCauMoi);

    // Gửi thông báo Telegram nếu có cấu hình
    guiThongBaoTelegram(
      '🔔 YÊU CẦU PHỐI HỢP MỚI',
      `• Dự án: ${body.ten_du_an || body.du_an_id}\n• Người tạo: ${body.ten_nguoi_tao || 'Kinh doanh'}\n• Nội dung: ${body.noi_dung_yeu_cau}`
    ).catch(() => {});

    // Câu hành động tự nhiên, không máy móc (VD: "Gửi yêu cầu báo giá...", "Gửi yêu cầu phối hợp...")
    const cauHanhDong = taoCauHanhDongTuNhien(body.noi_dung_yeu_cau);

    // 1. Đồng thời ghi 1 dòng tiến độ vào hồ sơ dự án
    try {
      await db.collection('tien_do_du_an').add({
        du_an_id: body.du_an_id,
        tinh_hinh_hien_tai: cauHanhDong,
        la_noi_bo: true,
        loai_tien_do: 'noi_bo',
        hanh_dong_tiep_theo: 'Bộ phận chuyên môn tiếp nhận và xử lý kết quả',
        deadline_hanh_dong: body.han_hoan_thanh || null,
        link_tai_lieu: linkDauVaoChinh,
        ten_tai_lieu: linkDauVaoChinh ? 'Tài liệu đầu vào (Google Drive)' : null,
        ket_qua_thuc_hien: null,
        trang_thai_hanh_dong: 'dang_thuc_hien',
        nguoi_tao_id: body.nguoi_tao_id || null,
        nguoi_hoan_thanh_id: null,
        ngay_tao: body.ngay_tao || nowISO,
        ngay_cap_nhat: nowISO,
        ngay_hoan_thanh: null,
        trang_thai_du_lieu: 'hoat_dong'
      });
    } catch (eTD) {
      console.warn('[API yeu-cau-phoi-hop] Không thể thêm dòng tiến độ dự án:', eTD);
    }

    // 2. Tự động đưa hành động vào Báo cáo công việc trong ngày của nhân viên
    if (body.nguoi_tao_id) {
      try {
        const homNay = nowISO.split('T')[0];
        const bcSnap = await db
          .collection('bao_cao_cong_viec')
          .where('nhan_vien_id', '==', body.nguoi_tao_id)
          .where('ngay_bao_cao', '==', homNay)
          .where('trang_thai_du_lieu', '==', 'hoat_dong')
          .limit(1)
          .get();

        const chiTietMoi = {
          du_an_id: body.du_an_id,
          noi_dung: cauHanhDong
        };

        if (!bcSnap.empty) {
          const docBC = bcSnap.docs[0];
          const dataBC = docBC.data() || {};
          const dsChiTietCu = Array.isArray(dataBC.danh_sach_chi_tiet) ? dataBC.danh_sach_chi_tiet : [];

          await docBC.ref.update({
            danh_sach_chi_tiet: [...dsChiTietCu, chiTietMoi],
            ngay_cap_nhat: nowISO
          });
        } else {
          await db.collection('bao_cao_cong_viec').add({
            ngay_bao_cao: homNay,
            nhan_vien_id: body.nguoi_tao_id,
            chi_nhanh_id: body.chi_nhanh_id || null,
            phong_ban_id: body.phong_ban_id || null,
            danh_sach_chi_tiet: [chiTietMoi],
            kho_khan: null,
            trang_thai: 'tam_luu',
            nguoi_tao_id: body.nguoi_tao_id,
            ngay_tao: body.ngay_tao || nowISO,
            ngay_cap_nhat: nowISO,
            trang_thai_du_lieu: 'hoat_dong'
          });
        }
      } catch (eBC) {
        console.warn('[API yeu-cau-phoi-hop] Không thể tự động thêm vào báo cáo công việc:', eBC);
      }
    }

    // 3. Gửi Web Push trực tiếp tới toàn bộ nhân sự phòng KHTH (và lãnh đạo) khi có yêu cầu mới
    try {
      let tpKhthId: string | null = null;
      try {
        const cfgDoc = await db.collection('cau_hinh_he_thong').doc('quy_trinh_phoi_hop').get();
        if (cfgDoc.exists) {
          tpKhthId = cfgDoc.data()?.tp_khth_id || null;
        }
      } catch {}

      const snapNS = await db
        .collection('nguoi_dung')
        .where('trang_thai_du_lieu', '==', 'hoat_dong')
        .get();

      const dsNhanIds: string[] = [];
      snapNS.docs.forEach((d) => {
        const u = d.data() || {};
        const vaiTro = (u.vai_tro || '').toLowerCase();
        const chucVu = (u.chuc_vu || '').toLowerCase();
        const phongBan = (u.phong_ban || u.phong_ban_ten || u.phong_ban_id || '').toLowerCase();

        const laKHTH =
          d.id === tpKhthId ||
          vaiTro.includes('khth') ||
          vaiTro.includes('ke_hoach') ||
          chucVu.includes('khth') ||
          chucVu.includes('kế hoạch') ||
          phongBan.includes('khth') ||
          phongBan.includes('kế hoạch') ||
          vaiTro === 'giam_doc' ||
          vaiTro === 'quan_tri_he_thong';

        if (laKHTH && d.id !== body.nguoi_tao_id) {
          dsNhanIds.push(d.id);
        }
      });

      if (dsNhanIds.length > 0) {
        guiWebPushChoNhanSu(
          Array.from(new Set(dsNhanIds)),
          '🔔 Yêu cầu phối hợp mới',
          `${body.ten_du_an || 'Dự án'}: ${body.noi_dung_yeu_cau}`,
          '/yeu-cau-ho-tro'
        ).catch(() => {});
      }
    } catch (eWP) {
      console.warn('[WebPush POST] Không thể gửi push:', eWP);
    }

    return NextResponse.json({
      thanh_cong: true,
      du_lieu: yeuCauMoi
    });
  } catch (error: any) {
    console.error('[API yeu-cau-phoi-hop POST] Lỗi:', error);
    return NextResponse.json(
      { thanh_cong: false, thong_diep: error?.message || 'Lỗi server' },
      { status: 500 }
    );
  }
}

// PUT: Cập nhật / Chuyển bước yêu cầu phối hợp
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body || !body.id) {
      return NextResponse.json(
        { thanh_cong: false, thong_diep: 'Thiếu ID yêu cầu' },
        { status: 400 }
      );
    }

    const db = adminFirestore();
    const docRef = db.collection(TEN_COLLECTION).doc(body.id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return NextResponse.json(
        { thanh_cong: false, thong_diep: 'Không tìm thấy yêu cầu' },
        { status: 404 }
      );
    }

    const hienTai = docSnap.data() || {};
    const nowISO = new Date().toISOString();
    const patch: Record<string, any> = {
      ngay_cap_nhat: nowISO
    };

    if (body.trang_thai) {
      patch.trang_thai = body.trang_thai;
      if (body.trang_thai === 'da_hoan_thanh') {
        patch.ngay_hoan_thanh = body.ngay_hoan_thanh || nowISO;
      } else if (
        body.trang_thai === 'cho_tpkd_duyet' ||
        body.trang_thai === 'cho_tpkh_tiep_nhan' ||
        body.trang_thai === 'cho_cv_khth_thuc_hien' ||
        body.trang_thai === 'cho_khth_thuc_hien' ||
        body.trang_thai === 'yeu_cau_chinh_sua'
      ) {
        patch.ngay_hoan_thanh = null;
      }
    }
    if (body.ngay_hoan_thanh !== undefined && !body.trang_thai) patch.ngay_hoan_thanh = body.ngay_hoan_thanh;
    if (body.loai_yeu_cau !== undefined) patch.loai_yeu_cau = (body.loai_yeu_cau || '').trim() || LOAI_YEU_CAU_MAC_DINH;
    if (body.nguoi_nhan_id !== undefined) patch.nguoi_nhan_id = body.nguoi_nhan_id;
    if (body.ten_nguoi_nhan !== undefined) patch.ten_nguoi_nhan = body.ten_nguoi_nhan;
    if (body.chuc_vu_nguoi_nhan !== undefined) patch.chuc_vu_nguoi_nhan = body.chuc_vu_nguoi_nhan;
    if (body.noi_dung_yeu_cau !== undefined) patch.noi_dung_yeu_cau = body.noi_dung_yeu_cau;
    if (body.danh_sach_link_dau_vao !== undefined || body.link_drive_dau_vao !== undefined) {
      const dsLinksDauVao = chuanHoaDanhSachLink(body.danh_sach_link_dau_vao, body.link_drive_dau_vao);
      patch.danh_sach_link_dau_vao = dsLinksDauVao.length > 0 ? dsLinksDauVao : null;
      patch.link_drive_dau_vao = dsLinksDauVao[0] || null;
    }
    if (body.danh_sach_link_ket_qua !== undefined || body.link_drive_ket_qua !== undefined) {
      const dsLinksKetQua = chuanHoaDanhSachLink(body.danh_sach_link_ket_qua, body.link_drive_ket_qua);
      patch.danh_sach_link_ket_qua = dsLinksKetQua.length > 0 ? dsLinksKetQua : null;
      patch.link_drive_ket_qua = dsLinksKetQua[0] || null;
    }
    if (body.han_hoan_thanh !== undefined) patch.han_hoan_thanh = body.han_hoan_thanh;
    if (body.ghi_chu_phan_hoi !== undefined) patch.ghi_chu_phan_hoi = body.ghi_chu_phan_hoi;
    if (body.danh_sach_nhan_su_thuc_hien_ids !== undefined) patch.danh_sach_nhan_su_thuc_hien_ids = body.danh_sach_nhan_su_thuc_hien_ids;
    if (body.danh_sach_ten_nhan_su_thuc_hien !== undefined) patch.danh_sach_ten_nhan_su_thuc_hien = body.danh_sach_ten_nhan_su_thuc_hien;

    // Thêm bản ghi lịch sử nếu có
    if (body.nguoi_thuc_hien_id !== undefined) patch.nguoi_thuc_hien_id = body.nguoi_thuc_hien_id;
    if (body.ten_nguoi_thuc_hien !== undefined) patch.ten_nguoi_thuc_hien = body.ten_nguoi_thuc_hien;
    if (body.nhan_su_thuc_hien_id !== undefined) patch.nhan_su_thuc_hien_id = body.nhan_su_thuc_hien_id;
    if (body.nhat_ky_moi) {
      const lichSuCu = Array.isArray(hienTai.lich_su_xu_ly) ? hienTai.lich_su_xu_ly : [];
      patch.lich_su_xu_ly = [...lichSuCu, body.nhat_ky_moi];
    }

    await docRef.update(patch);

    // Gửi thông báo Telegram cập nhật trạng thái
    if (body.trang_thai && body.trang_thai !== hienTai.trang_thai) {
      const lichSuCapNhat = Array.isArray(patch.lich_su_xu_ly) ? patch.lich_su_xu_ly : hienTai.lich_su_xu_ly;
      const ttMoi = layNhanTrangThaiDichDanh({
        ...hienTai,
        ...patch,
        lich_su_xu_ly: lichSuCapNhat
      });
      guiThongBaoTelegram(
        `🔄 CẬP NHẬT YÊU CẦU PHỐI HỢP`,
        `• Dự án: ${hienTai.ten_du_an || hienTai.du_an_id}\n• Trạng thái mới: ${ttMoi}${body.ghi_chu_phan_hoi ? `\n• Ghi chú: ${body.ghi_chu_phan_hoi}` : ''}`
      ).catch(() => {});

      // Gửi Web Push trực tiếp tới các bên liên quan theo từng bước quy trình
      const tenDuAn = hienTai.ten_du_an || 'Dự án';
      const noiDung = body.ghi_chu_phan_hoi || hienTai.noi_dung_yeu_cau || '';

      // Đọc cấu hình người phê duyệt từ Firestore
      let cfgData: any = null;
      try {
        const cfgDoc = await db.collection('cau_hinh_he_thong').doc('quy_trinh_phoi_hop').get();
        if (cfgDoc.exists) cfgData = cfgDoc.data();
      } catch {}

      if (body.trang_thai === 'cho_khth_thuc_hien' || body.trang_thai === 'cho_cv_khth_thuc_hien') {
        // KHTH đã nhận việc
        const dsNS = body.danh_sach_nhan_su_thuc_hien_ids || hienTai.danh_sach_nhan_su_thuc_hien_ids || [];
        const dsNhan = [...(Array.isArray(dsNS) ? dsNS : [])];
        if (hienTai.nguoi_tao_id) dsNhan.push(hienTai.nguoi_tao_id);

        if (dsNhan.length > 0) {
          guiWebPushChoNhanSu(
            Array.from(new Set(dsNhan)),
            '📋 KHTH đã tiếp nhận yêu cầu',
            `${tenDuAn}: Đang triển khai thực hiện`,
            '/yeu-cau-ho-tro'
          ).catch(() => {});
        }
      } else if (body.trang_thai === 'cho_tpkh_duyet_ket_qua') {
        // Bước 1: Nộp kết quả cho TP KHTH duyệt L1
        const snapTPKH = await db
          .collection('nguoi_dung')
          .where('trang_thai_du_lieu', '==', 'hoat_dong')
          .get();
        const tpkhIds: string[] = [];
        if (cfgData?.tp_khth_id) tpkhIds.push(cfgData.tp_khth_id);
        snapTPKH.docs.forEach((d) => {
          const u = d.data() || {};
          const vt = (u.vai_tro || '').toLowerCase();
          const cv = (u.chuc_vu || '').toLowerCase();
          if (vt === 'truong_phong_khth' || cv.includes('tp khth') || (cv.includes('trưởng phòng') && cv.includes('kế hoạch'))) {
            tpkhIds.push(d.id);
          }
        });
        if (tpkhIds.length > 0) {
          guiWebPushChoNhanSu(
            Array.from(new Set(tpkhIds)),
            '📝 Chờ TP KHTH duyệt (L1)',
            `${tenDuAn}: Nhân viên KHTH đã nộp kết quả`,
            '/yeu-cau-ho-tro'
          ).catch(() => {});
        }
      } else if (body.trang_thai === 'cho_tpkd_duyet_ket_qua') {
        // Bước 2: TP KHTH duyệt xong -> Chờ TPKD duyệt L2
        const snapTPKD = await db
          .collection('nguoi_dung')
          .where('trang_thai_du_lieu', '==', 'hoat_dong')
          .get();
        const tpkdIds: string[] = [];
        if (cfgData?.tp_kd_id) tpkdIds.push(cfgData.tp_kd_id);
        snapTPKD.docs.forEach((d) => {
          const u = d.data() || {};
          const vt = (u.vai_tro || '').toLowerCase();
          const cv = (u.chuc_vu || '').toLowerCase();
          if (vt === 'truong_phong_kd' || cv.includes('tp kd') || (cv.includes('trưởng phòng') && cv.includes('kinh doanh'))) {
            tpkdIds.push(d.id);
          }
        });
        if (tpkdIds.length > 0) {
          guiWebPushChoNhanSu(
            Array.from(new Set(tpkdIds)),
            '📝 Chờ TPKD duyệt (L2)',
            `${tenDuAn}: TP KHTH đã duyệt kết quả`,
            '/yeu-cau-ho-tro'
          ).catch(() => {});
        }
      } else if (body.trang_thai === 'cho_giam_doc_duyet' || body.trang_thai === 'cho_lanh_dao_duyet') {
        // Bước 3: TPKD duyệt xong -> Chờ Giám Đốc phê duyệt cuối cùng
        const snapGD = await db
          .collection('nguoi_dung')
          .where('trang_thai_du_lieu', '==', 'hoat_dong')
          .get();
        const gdIds: string[] = [];
        if (cfgData?.giam_doc_id) gdIds.push(cfgData.giam_doc_id);
        snapGD.docs.forEach((d) => {
          const u = d.data() || {};
          const vt = (u.vai_tro || '').toLowerCase();
          if (vt === 'giam_doc') {
            gdIds.push(d.id);
          }
        });
        if (gdIds.length > 0) {
          guiWebPushChoNhanSu(
            Array.from(new Set(gdIds)),
            '⭐ Chờ Giám Đốc phê duyệt cuối',
            `${tenDuAn}: TPKD đã duyệt, chờ GĐ phê duyệt`,
            '/yeu-cau-ho-tro'
          ).catch(() => {});
        }
      } else if (body.trang_thai === 'da_hoan_thanh' || body.trang_thai === 'da_phe_duyet') {
        // Bước 4: Giám Đốc duyệt xong -> Kết quả về thẳng người tạo + nhân sự thực hiện
        const dsNhanHoanThanh: string[] = [];
        if (hienTai.nguoi_tao_id) dsNhanHoanThanh.push(hienTai.nguoi_tao_id);
        const dsNS = body.danh_sach_nhan_su_thuc_hien_ids || hienTai.danh_sach_nhan_su_thuc_hien_ids || [];
        if (Array.isArray(dsNS)) dsNhanHoanThanh.push(...dsNS);

        if (dsNhanHoanThanh.length > 0) {
          guiWebPushChoNhanSu(
            Array.from(new Set(dsNhanHoanThanh)),
            '✅ Kết quả đã được Giám Đốc phê duyệt',
            `${tenDuAn}: Yêu cầu phối hợp đã hoàn tất`,
            '/yeu-cau-ho-tro'
          ).catch(() => {});
        }
      } else if (body.trang_thai === 'yeu_cau_chinh_sua') {
        // Bị yêu cầu chỉnh sửa ở bất kỳ vị trí nào -> Báo cho nhân sự thực hiện + người tạo
        const dsLienQuan: string[] = [];
        const dsNS = body.danh_sach_nhan_su_thuc_hien_ids || hienTai.danh_sach_nhan_su_thuc_hien_ids || [];
        if (Array.isArray(dsNS)) dsLienQuan.push(...dsNS);
        if (hienTai.nguoi_tao_id) dsLienQuan.push(hienTai.nguoi_tao_id);

        if (dsLienQuan.length > 0) {
          guiWebPushChoNhanSu(
            Array.from(new Set(dsLienQuan)),
            '⚠️ Yêu cầu phối hợp cần chỉnh sửa',
            `${tenDuAn}: ${noiDung || 'Vui lòng kiểm tra và hiệu chỉnh lại kết quả'}`,
            '/yeu-cau-ho-tro'
          ).catch(() => {});
        }
      }
    }

    const duLieuCapNhat = {
      ...hienTai,
      ...patch
    };

    return NextResponse.json({
      thanh_cong: true,
      du_lieu: duLieuCapNhat
    });
  } catch (error: any) {
    console.error('[API yeu-cau-phoi-hop PUT] Lỗi:', error);
    return NextResponse.json(
      { thanh_cong: false, thong_diep: error?.message || 'Lỗi server' },
      { status: 500 }
    );
  }
}

// DELETE: Xóa mềm yêu cầu (Chỉ người tạo mới được quyền xóa)
export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get('id');
    const nguoiXoaId = req.nextUrl.searchParams.get('nguoi_xoa_id');
    if (!id) {
      return NextResponse.json(
        { thanh_cong: false, thong_diep: 'Thiếu ID yêu cầu' },
        { status: 400 }
      );
    }

    const db = adminFirestore();
    const docRef = db.collection(TEN_COLLECTION).doc(id);
    const docSnap = await docRef.get();

    if (!docSnap.exists) {
      return NextResponse.json(
        { thanh_cong: false, thong_diep: 'Không tìm thấy yêu cầu' },
        { status: 404 }
      );
    }

    const dataYC = docSnap.data() || {};

    // KIỂM TRA QUYỀN: Người tạo HOẶC Quản trị hệ thống / Ban Giám đốc đều có quyền xóa bất kỳ yêu cầu nào
    let duocPhepXoa = false;
    if (!nguoiXoaId || nguoiXoaId === dataYC.nguoi_tao_id) {
      duocPhepXoa = true;
    } else {
      const userDoc = await db.collection('nguoi_dung').doc(nguoiXoaId).get();
      if (userDoc.exists) {
        const uData = userDoc.data() || {};
        const vaiTro = (uData.vai_tro || '').toLowerCase();
        const chucVu = (uData.chuc_vu || '').toLowerCase();
        if (
          vaiTro === 'quan_tri_he_thong' ||
          vaiTro === 'giam_doc' ||
          vaiTro.includes('admin') ||
          chucVu.includes('giám đốc') ||
          chucVu.includes('quản trị')
        ) {
          duocPhepXoa = true;
        }
      }
    }

    if (!duocPhepXoa) {
      return NextResponse.json(
        { thanh_cong: false, thong_diep: 'Bạn không có quyền xóa yêu cầu này. Chỉ người tạo hoặc Admin/Giám đốc mới có quyền.' },
        { status: 403 }
      );
    }

    const nowISO = new Date().toISOString();
    await docRef.update({
      trang_thai_du_lieu: 'da_xoa',
      ngay_cap_nhat: nowISO
    });

    // Dọn dẹp dòng tiến độ tương ứng trong hồ sơ dự án
    if (dataYC.du_an_id) {
      try {
        const snapTD = await db
          .collection('tien_do_du_an')
          .where('du_an_id', '==', dataYC.du_an_id)
          .where('trang_thai_du_lieu', '==', 'hoat_dong')
          .get();

        for (const d of snapTD.docs) {
          const val = d.data();
          if (
            val.tinh_hinh_hien_tai &&
            (val.tinh_hinh_hien_tai.includes(dataYC.noi_dung_yeu_cau) ||
              val.tinh_hinh_hien_tai.includes('yêu cầu'))
          ) {
            await d.ref.update({
              trang_thai_du_lieu: 'da_xoa',
              ngay_cap_nhat: nowISO
            });
          }
        }
      } catch (eTD) {
        console.warn('[DELETE yeu-cau-phoi-hop] Không thể dọn tiến độ:', eTD);
      }
    }

    // Dọn dẹp dòng chi tiết trong báo cáo công việc của người tạo
    if (dataYC.nguoi_tao_id) {
      try {
        const snapBC = await db
          .collection('bao_cao_cong_viec')
          .where('nhan_vien_id', '==', dataYC.nguoi_tao_id)
          .where('trang_thai_du_lieu', '==', 'hoat_dong')
          .get();

        for (const d of snapBC.docs) {
          const dataBC = d.data();
          if (Array.isArray(dataBC.danh_sach_chi_tiet)) {
            const dsConLai = dataBC.danh_sach_chi_tiet.filter(
              (ct: any) =>
                !(
                  ct.du_an_id === dataYC.du_an_id &&
                  typeof ct.noi_dung === 'string' &&
                  (ct.noi_dung.includes(dataYC.noi_dung_yeu_cau) || ct.noi_dung.includes('yêu cầu'))
                )
            );
            if (dsConLai.length !== dataBC.danh_sach_chi_tiet.length) {
              await d.ref.update({
                danh_sach_chi_tiet: dsConLai,
                ngay_cap_nhat: nowISO
              });
            }
          }
        }
      } catch (eBC) {
        console.warn('[DELETE yeu-cau-phoi-hop] Không thể dọn báo cáo:', eBC);
      }
    }

    return NextResponse.json({
      thanh_cong: true
    });
  } catch (error: any) {
    console.error('[API yeu-cau-phoi-hop DELETE] Lỗi:', error);
    return NextResponse.json(
      { thanh_cong: false, thong_diep: error?.message || 'Lỗi server' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminFirestore } from '@/thu_vien/firebase/admin_firebase';

const TEN_COLLECTION = 'bao_cao_cong_viec';

async function xacThucUid(req: NextRequest): Promise<string | null> {
  const authHeader = req.headers.get('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  try {
    const decoded = await adminAuth().verifyIdToken(match[1]);
    return decoded.uid;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const uid = await xacThucUid(req);
    const body = await req.json();

    const ngayBaoCao = String(body?.ngay_bao_cao || '').trim();
    const nhanVienId = String(body?.nhan_vien_id || uid || '').trim();
    const dsChiTiet = Array.isArray(body?.danh_sach_chi_tiet) ? body.danh_sach_chi_tiet : [];

    if (!ngayBaoCao) {
      return NextResponse.json({ ok: false, error: 'Ngày báo cáo không được để trống.' }, { status: 400 });
    }
    if (!nhanVienId) {
      return NextResponse.json({ ok: false, error: 'Chưa xác định nhân viên báo cáo.' }, { status: 400 });
    }
    if (dsChiTiet.length === 0) {
      return NextResponse.json({ ok: false, error: 'Vui lòng nhập ít nhất một dòng công việc.' }, { status: 400 });
    }

    const db = adminFirestore();
    const now = new Date().toISOString();

    // Dùng index (nhan_vien_id ASC, ngay_bao_cao DESC) để luôn kiểm tra các báo cáo gần nhất trước
    let snap;
    try {
      snap = await db
        .collection(TEN_COLLECTION)
        .where('nhan_vien_id', '==', nhanVienId)
        .orderBy('ngay_bao_cao', 'desc')
        .limit(200)
        .get();
    } catch {
      snap = await db
        .collection(TEN_COLLECTION)
        .where('nhan_vien_id', '==', nhanVienId)
        .limit(200)
        .get();
    }

    const docTonTai = snap.docs.find((d) => {
      const data = d.data();
      return (
        data?.ngay_bao_cao === ngayBaoCao &&
        (!data?.trang_thai_du_lieu || data.trang_thai_du_lieu === 'hoat_dong')
      );
    });

    if (docTonTai) {
      const cu = docTonTai.data();
      const duLieuCapNhat = {
        ...cu,
        ngay_bao_cao: ngayBaoCao,
        chi_nhanh_id: body?.chi_nhanh_id !== undefined ? body.chi_nhanh_id : (cu?.chi_nhanh_id ?? null),
        phong_ban_id: body?.phong_ban_id !== undefined ? body.phong_ban_id : (cu?.phong_ban_id ?? null),
        danh_sach_chi_tiet: dsChiTiet,
        du_an_id: body?.du_an_id ?? null,
        noi_dung_thuc_hien: body?.noi_dung_thuc_hien ?? null,
        cong_viec_id: null,
        ke_hoach_ngay_mai: null,
        kho_khan: body?.kho_khan ?? null,
        trang_thai: body?.trang_thai ?? 'da_gui',
        ngay_cap_nhat: now,
        trang_thai_du_lieu: 'hoat_dong'
      };
      await db.collection(TEN_COLLECTION).doc(docTonTai.id).set(duLieuCapNhat, { merge: true });
      return NextResponse.json({ ok: true, item: { id: docTonTai.id, ...duLieuCapNhat } });
    }

    const duLieuMoi = {
      ngay_bao_cao: ngayBaoCao,
      nhan_vien_id: nhanVienId,
      chi_nhanh_id: body?.chi_nhanh_id ?? null,
      phong_ban_id: body?.phong_ban_id ?? null,
      danh_sach_chi_tiet: dsChiTiet,
      du_an_id: body?.du_an_id ?? null,
      cong_viec_id: null,
      noi_dung_thuc_hien: body?.noi_dung_thuc_hien ?? null,
      ke_hoach_ngay_mai: null,
      kho_khan: body?.kho_khan ?? null,
      trang_thai: body?.trang_thai ?? 'da_gui',
      nguoi_tao_id: body?.nguoi_tao_id ?? uid ?? nhanVienId,
      ngay_tao: now,
      ngay_cap_nhat: now,
      trang_thai_du_lieu: body?.trang_thai_du_lieu ?? 'hoat_dong'
    };

    const ref = await db.collection(TEN_COLLECTION).add(duLieuMoi);
    return NextResponse.json({ ok: true, item: { id: ref.id, ...duLieuMoi } });
  } catch (err: any) {
    console.error('[bao-cao-cong-viec POST]:', err?.message || err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Không thể gửi báo cáo công việc.' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    await xacThucUid(req);
    const body = await req.json();
    const id = String(body?.id || '').trim();
    if (!id) {
      return NextResponse.json({ ok: false, error: 'Thiếu ID báo cáo cần cập nhật.' }, { status: 400 });
    }

    const db = adminFirestore();
    const docRef = db.collection(TEN_COLLECTION).doc(id);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ ok: false, error: 'Không tìm thấy báo cáo công việc để cập nhật.' }, { status: 404 });
    }

    const hienTai = snap.data() || {};
    const now = new Date().toISOString();
    const duLieuMoi = {
      ...hienTai,
      ...body,
      id,
      ngay_cap_nhat: now
    };

    await docRef.set(duLieuMoi, { merge: true });
    return NextResponse.json({ ok: true, item: duLieuMoi });
  } catch (err: any) {
    console.error('[bao-cao-cong-viec PUT]:', err?.message || err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Không thể cập nhật báo cáo công việc.' },
      { status: 500 }
    );
  }
}

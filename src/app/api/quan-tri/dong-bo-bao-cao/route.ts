import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminFirestore } from '@/thu_vien/firebase/admin_firebase';

const TEN_COLLECTION = 'cau_hinh_he_thong';
const ID_DOC = 'dong_bo_bao_cao_ngay';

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

function chuanHoa(data: Record<string, any> | undefined | null) {
  return {
    mac_dinh_bat: typeof data?.mac_dinh_bat === 'boolean' ? data.mac_dinh_bat : true,
    theo_nhan_su: locMapBoolean(data?.theo_nhan_su),
    mac_dinh_can_bao_cao:
      typeof data?.mac_dinh_can_bao_cao === 'boolean' ? data.mac_dinh_can_bao_cao : true,
    can_bao_cao_theo_nhan_su: locMapBoolean(data?.can_bao_cao_theo_nhan_su),
    ngay_cap_nhat: typeof data?.ngay_cap_nhat === 'string' ? data.ngay_cap_nhat : undefined
  };
}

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

export async function GET() {
  try {
    const db = adminFirestore();
    const snap = await db.collection(TEN_COLLECTION).doc(ID_DOC).get();
    const cauHinh = chuanHoa(snap.exists ? snap.data() : null);
    return NextResponse.json({ ok: true, cau_hinh: cauHinh });
  } catch (err: any) {
    console.error('[API dong-bo-bao-cao GET]:', err?.message || err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Không thể tải cấu hình.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const uid = await xacThucUid(req);
    if (!uid) {
      return NextResponse.json(
        { ok: false, error: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.' },
        { status: 401 }
      );
    }

    const db = adminFirestore();
    const nsSnap = await db.collection('nhan_su').doc(uid).get();
    if (!nsSnap.exists) {
      return NextResponse.json(
        { ok: false, error: 'Không tìm thấy hồ sơ nhân sự.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const docRef = db.collection(TEN_COLLECTION).doc(ID_DOC);
    const snap = await docRef.get();
    const hienTai = chuanHoa(snap.exists ? snap.data() : null);

    const moi = {
      mac_dinh_bat:
        typeof body?.mac_dinh_bat === 'boolean' ? body.mac_dinh_bat : hienTai.mac_dinh_bat,
      theo_nhan_su:
        body?.theo_nhan_su !== undefined ? locMapBoolean(body.theo_nhan_su) : hienTai.theo_nhan_su,
      mac_dinh_can_bao_cao:
        typeof body?.mac_dinh_can_bao_cao === 'boolean'
          ? body.mac_dinh_can_bao_cao
          : hienTai.mac_dinh_can_bao_cao,
      can_bao_cao_theo_nhan_su:
        body?.can_bao_cao_theo_nhan_su !== undefined
          ? locMapBoolean(body.can_bao_cao_theo_nhan_su)
          : hienTai.can_bao_cao_theo_nhan_su,
      ngay_cap_nhat: new Date().toISOString()
    };

    await docRef.set(moi, { merge: true });
    return NextResponse.json({ ok: true, cau_hinh: moi });
  } catch (err: any) {
    console.error('[API dong-bo-bao-cao POST]:', err?.message || err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Không thể lưu cấu hình.' },
      { status: 500 }
    );
  }
}

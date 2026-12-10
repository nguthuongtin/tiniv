# QUY CHUẨN THIẾT KẾ GIAO DIỆN MOBILE CHUNG (TiniPMS)

> **Mục tiêu:** Thiết lập bộ quy chuẩn duy nhất, hiện đại, tối giản và chuyên nghiệp cho toàn bộ giao diện Mobile (`< 768px`) của hệ thống TiniPMS — từ khung điều hướng (Shell) đến **toàn bộ phần Nội dung chính (Main Content)**. Đây là tài liệu chuẩn mực bắt buộc để nâng cấp đồng bộ từng trang và từng chức năng.

---

## 1. CHẨN ĐOÁN CÁC VẤN ĐỀ HIỆN TẠI

Qua rà soát thực tế mã nguồn hiện tại (`globals.css`, `layout_topbar.tsx`, `layout_bottom_navigation.tsx`, `bo_cuc_trang.tsx`, `khung_danh_sach.tsx`, `page.tsx`, `khach-hang/page.tsx`, `bao-cao-cong-viec/page.tsx`...), giao diện mobile đang tồn tại 6 lỗi nghiêm trọng:

1. **Main Content bị "chồng tầng" tiêu đề & khoảng trống bất hợp lý:**
   - Topbar đã có tên trang, nhưng vào trong `Bo_Cuc_Trang` lại có thêm `h1` + `phu_de` dài + `space-y-12` (`48px` khoảng trống!), rồi xuống `KhungDanhSach` lại thêm một `h2` tiêu đề nữa. Màn hình 375px mất nửa trên chỉ cho tiêu đề và khoảng trắng thừa.
2. **Lỗi "Card lồng trong Card" (Double-Card Nesting):**
   - `KhungDanhSach` tạo một hộp trắng bo `24px` (`rounded-card`), bên trong lại đặt nền xám `bg-slate-100/70 p-2.5`, rồi bên trong nữa mới là từng `TheMobile` bo `24px` (`p-3.5`). Lồng 2–3 lớp khung vừa tốn diện tích chiều ngang, vừa tạo cảm giác chật chội, thiếu chuyên nghiệp.
3. **Quá nhiều chi tiết, chữ nhỏ & chú thích rườm rà:**
   - Thẻ dữ liệu nhồi nhét nhiều thông tin, nhiều badge đủ màu cạnh nhau; nhiều đoạn giải thích (`phu_de`, `mo_ta`, helper text) không cần thiết.
   - Nhiều chữ dùng `text-[8px]`–`text-[11px]` và `text-[10px]` ở Bottom Nav, chữ viết tắt thô (`Lịch lv`, `YC hỗ trợ`, `KH`).
4. **Thiếu phân cấp thị giác (Visual Hierarchy) & Thiếu quy chuẩn theo loại trang:**
   - Trang Tổng quan, Danh sách, Chi tiết, Lịch và Quản trị chưa có khuôn mẫu (layout template) cố định cho phần Main Content, dẫn đến mỗi trang tự trình bày một kiểu.
5. **Menu & Nút hành động thiếu đồng bộ:**
   - Nút `+ Thêm mới` trên Topbar bị `hidden sm:inline-flex` (ẩn trên mobile), trong khi các trang tự đặt nút `+` ở chỗ khác nhau. Sidebar Drawer trượt kiểu desktop chưa tinh tế bằng App Launcher trên mobile.
6. **Vùng chạm (Touch Target) chưa chuẩn:** Nhiều nút icon, chip, link hành động nhỏ hơn `44×44px`, dễ bấm nhầm.

---

## 2. NGUYÊN TẮC CỐT LÕI (CORE PRINCIPLES)

1. **Mobile-First thực thụ:** Thiết kế cho màn hình `360px–430px` trước, tối ưu cho thao tác một tay (vùng ngón tay cái ở nửa dưới màn hình), tuyệt đối không "co nhỏ giao diện Desktop".
2. **Tối giản tuyệt đối & Kỷ luật thông tin (Zero-Clutter & Progressive Disclosure):**
   - **Quy tắc 3 giây:** Mở trang lên phải hiểu ngay trang đang hiển thị gì và thao tác chính ở đâu trong 3 giây.
   - **Ẩn độ phức tạp:** Màn hình danh sách chỉ hiện thông tin cốt lõi để nhận diện & ra quyết định; toàn bộ chi tiết sâu đẩy vào **Trang chi tiết** hoặc **Bottom Sheet**.
   - **Không chú thích thừa:** Bỏ toàn bộ câu mô tả chức năng trang, câu hướng dẫn hiển thị thường trực, chú thích dưới ô nhập liệu khi không bắt buộc.
3. **Cấu trúc phẳng, sạch (Flat & Crisp Surfaces):**
   - Loại bỏ hoàn toàn kiểu **Card lồng trong Card**.
   - Dữ liệu nằm trực tiếp trên nền tổng thể `#F8FAFC` (dạng thẻ rời `rounded-2xl`) hoặc gom trong 1 khối trắng duy nhất phân cách bằng đường kẻ mảnh `1px` (kiểu Grouped List).
4. **Tương tác Drill-down nhất quán:** Mọi số liệu tổng hợp (KPI, đếm số) khi chạm vào đều phải mở ra danh sách dữ liệu chi tiết tương ứng.
5. **Ngôn từ tích cực & 100% tiếng Việt có dấu:**
   - Không viết tắt khó hiểu ở nhãn/menu.
   - Tuyệt đối **không dùng từ "giám sát"**; dùng ngôn từ tích cực, đồng hành: *"Tổng quan", "Điều hành", "Theo dõi tiến độ", "Đồng hành & Hỗ trợ"*.

---

## 3. HỆ THỐNG DESIGN TOKENS CHUẨN MOBILE

### 3.1. Bảng màu & Bề mặt (Colors & Surfaces)
| Vai trò | Giá trị / Token | Quy ước sử dụng trên Mobile |
| :--- | :--- | :--- |
| **Primary (Chủ đạo)** | `#107555` (`--mau-chu-dao`) | Nút hành động chính, tab đang chọn, trạng thái active, điểm nhấn thương hiệu. |
| **Nền ứng dụng** | `#F8FAFC` (`bg-slate-50`) | Nền tổng thể của `<main>`, giúp Card trắng nổi bật tự nhiên. |
| **Bề mặt Card / Sheet** | `#FFFFFF` (`bg-white`) | Thẻ dữ liệu, KPI card, Bottom Sheet. Viền mảnh `1px solid #E2E8F0` (`border-slate-200/80`). |
| **Chữ chính** | `#0F172A` (`text-slate-900`) | Tiêu đề trang, tiêu đề card, giá trị chính. |
| **Chữ phụ (Metadata)** | `#475569` (`text-slate-600`) | Thông tin phụ trong card (ngày, người phụ trách, khách hàng). |
| **Chữ mờ / Placeholder** | `#64748B` (`text-slate-500`) | Nhãn phụ, placeholder. **Cấm dùng `text-slate-400` cho thông tin cần đọc.** |
| **Semantic (Trạng thái)** | `#10B981` / `#F59E0B` / `#EF4444` | Chỉ dùng cho badge trạng thái, cảnh báo hạn, nút xóa/hủy. |

- **Shadow & Hiệu ứng:** Chỉ dùng shadow nhẹ 1 lớp (`0 1px 2px rgba(15,23,42,0.04)`). **Hạn chế lạm dụng glassmorphism nhiều lớp** hoặc gradient tối nặng nề trong phần nội dung danh sách.

### 3.2. Hệ thống Typography Mobile (Type Scale)
**Quy tắc sắt:** **CẤM dùng cỡ chữ `< 12px`** cho bất kỳ văn bản nào trên Mobile (xóa bỏ `8px`, `9px`, `10px`, `11px` trong các trang và thành phần).

| Cấp độ | Cỡ chữ (`< 768px`) | Trọng lượng & Line-height | Ứng dụng |
| :--- | :--- | :--- | :--- |
| **KPI / Số liệu lớn** | `24px–28px` | `font-extrabold leading-none tabular-nums` | Số tổng trên thẻ KPI Dashboard |
| **Page Title (H1)** | `20px` (`text-xl`) | `font-bold leading-tight tracking-tight` | Tiêu đề trang (chỉ dùng khi Topbar không lặp lại) |
| **Section / Sheet Title** | `16px` (`text-base`) | `font-bold leading-snug` | Tiêu đề nhóm nội dung, tiêu đề Bottom Sheet |
| **Card Title / Body** | `15px` (`text-[15px]`) | `font-semibold leading-snug` | Tên dự án, tên khách hàng, tiêu đề mục chính |
| **Nội dung văn bản** | `14px` (`text-sm`) | `font-normal leading-relaxed` | Nội dung báo cáo, mô tả công việc |
| **Metadata / Secondary** | `13px` (`text-[13px]`) | `font-normal leading-normal text-slate-600` | Ngày tháng, tên nhân sự, thông tin phụ 1 dòng |
| **Badge / Nav / Label** | `12px` (`text-xs`) | `font-semibold leading-tight` | Badge trạng thái, nhãn Bottom Nav, label form |
| **Input / Select / Textarea** | **`16px` (`text-base`)** | `font-medium` | **Bắt buộc `>= 16px` trên mobile** để iOS Safari không tự zoom khi nhập. |

### 3.3. Khoảng cách, Bo góc & Vùng chạm (Spacing, Radius & Touch)
- **Lề ngang `<main>`:** `16px` (`px-4`). Không thụt lề thêm bằng wrapper thừa.
- **Khoảng cách giữa các khối lớn trong Main Content:** `16px` (`space-y-4`) hoặc tối đa `20px` (`space-y-5`).
- **Khoảng cách giữa các Card trong danh sách:** `10px–12px` (`gap-2.5` hoặc `gap-3`).
- **Padding bên trong Card:** `14px–16px` (`p-3.5` hoặc `p-4`).
- **Bo góc chuẩn (không lạm dụng `24px` cho mọi thứ):**
  - Nút, Input, Chip: `12px` (`rounded-xl`) hoặc `rounded-full` cho chip/search.
  - Card dữ liệu & KPI: `16px` (`rounded-2xl`).
  - Bottom Sheet / Modal: `24px` góc trên (`rounded-t-3xl`).
- **Vùng chạm tối thiểu:** **`44×44px`** (`min-h-11 min-w-11`), khoảng cách giữa 2 nút cạnh nhau `>= 8px` (`gap-2`).

---

## 4. KIẾN TRÚC ĐIỀU HƯỚNG & MENU (APP SHELL)

1. **Top App Bar (`56px` / `h-14`):**
   - Sticky trên cùng (`bg-white/95 backdrop-blur-md border-b border-slate-200/70`), **1 hàng duy nhất**.
   - **Trái:** Nút Quay lại (`44×44px` ở trang con) hoặc Avatar/Logo + **Tên trang ngắn 1 dòng** (`17px font-bold`). **Không hiển thị dòng mô tả `mo_ta`**.
   - **Phải:** Tối đa 2 nút (`44×44px`): Chuông thông báo + Nút `+` hành động chính của trang (nếu trang có tạo mới).
2. **Bottom Navigation Bar (`64px + env(safe-area-inset-bottom)`):**
   - Cố định sát đáy (`fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 backdrop-blur-xl`).
   - Đúng **5 mục** (`grid-cols-5`), chữ **`12px`** tiếng Việt có dấu rõ ràng, **không viết tắt**:
     `Tổng quan` · `Lịch việc` · `Báo cáo` · `Dự án` · `Menu`.
3. **Menu Mở rộng dạng App Launcher (Bottom Sheet):**
   - Thay thế Sidebar Drawer trượt ngang kiểu desktop.
   - Bấm `Menu` mở Bottom Sheet gồm: Thẻ tài khoản (trên cùng) → Lưới **3 cột** (`grid-cols-3 gap-3`) các module còn lại (*Khách hàng, Yêu cầu hỗ trợ, Báo cáo tuần, Bản đồ, Kho tài liệu, Nhân sự, Quản trị*) → Nút `Đăng xuất` (`48px`) ở dưới cùng.

---

## 5. QUY CHUẨN GIAO DIỆN PHẦN MAIN CONTENT TRÊN MOBILE

Đây là phần cốt lõi quyết định sự chuyên nghiệp và trực quan của từng trang. Mọi trang trong hệ thống **bắt buộc** tuân theo một trong **5 Khuôn mẫu Main Content (Page Archetypes)** dưới đây.

### 5.1. Quy tắc Bố cục Dọc Chung của Main Content
- **Tách biệt Module độc lập:** Mỗi trang giữ đúng nhiệm vụ của mình. **Không** gắn thanh chuyển chéo sang module khác ở đầu trang (VD: *Báo cáo ngày* và *Báo cáo tuần* tách riêng hoàn toàn).
- **Không lặp lại tiêu đề & Không trùng lặp thông tin (Zero Redundancy):**
  - Nếu Topbar đã hiển thị tên trang, trong Main Content **KHÔNG** render lại `h1` + `phu_de`.
  - Thông tin đã thể hiện ở KPI hoặc tên Tab đang chọn thì **không lặp lại** ở thanh phụ hay trên từng thẻ (VD: đã nằm trong tab *Đã báo cáo* thì không gắn badge *Đã gửi* lên mọi thẻ, chỉ gắn badge cho ngoại lệ như *Tạm lưu*).
- **Thứ tự phân cấp dọc chuẩn của Main Content (từ trên xuống dưới):**
  1. **Thanh Tab chuyển chế độ (`ThanhTabTruot` `kieu="underline"`):** Luôn đặt **trên cùng** của Main Content (nếu trang có nhiều chế độ xem) để người dùng chọn ngữ cảnh trước.
  2. **Hàng Ngữ cảnh & Lọc (1 dòng):** Bên trái là ngữ cảnh ngắn (ngày/tuần/số lượng), bên phải là **Nút Icon Lọc (`44×44px`)** mở Bottom Sheet.
  3. **Khối Thẻ Sum / KPI (Chỉ giữ thẻ thật sự cần thiết, không trùng lặp):**
     - Chỉ hiển thị những thẻ sum mang thông tin cốt lõi, **không cố nhồi cho đủ 2 hoặc 4 thẻ** và **bỏ luôn thẻ sum** nếu thanh tab/pill bên dưới đã hiển thị đủ số lượng (VD: `Đã báo cáo (8) | Chưa nộp (4)`).
     - Nếu có từ 2–4 thẻ cần thiết, xếp lưới `grid-cols-2 gap-2.5` hiển thị đủ cùng lúc, chạm vào để Drill-down.
  4. **Nội dung chi tiết của Tab:** Thanh trượt phân nhóm con (`ThanhTabTruot` `kieu="pill"`) + Danh sách Card phẳng.
- **Nút Hành động Nổi — FAB (`NutFAB`):**
  - Với mọi trang danh sách/nghiệp vụ có 1 hành động tạo mới chính trên mobile, đặt **1 nút FAB (`52×52px`, `rounded-2xl`, `#107555`, icon `+`)** ở góc dưới phải (`bottom-[calc(84px+safe-area)] right-4`).
  - **Không** đặt lặp lại nút `+ Tạo` ở hàng trên cùng hoặc Topbar. Nội dung trang thêm `pb-20 sm:pb-0` để thẻ cuối cuộn lên không bị FAB che.
- **Thanh trượt & Tab trượt hiện đại (`ThanhTabTruot`):**
  - Toàn bộ thanh chuyển tab trên mobile dùng component chuẩn `ThanhTabTruot` (`kieu="underline"` có thanh gạch chân trượt mượt theo tab, hoặc `kieu="pill"` có viên thuốc trượt mượt) — **cấm** dùng kiểu hộp vuông xám lồng nhau lạc hậu.
- **Tinh gọn Bộ lọc vào 1 Nút Icon Lọc (`SlidersHorizontal`):**
  - Trên mobile, **không bày la liệt** ô tìm kiếm, dropdown phòng ban, ô chọn ngày ra màn hình chính làm chật nội dung.
  - Gom toàn bộ điều kiện lọc/tìm kiếm vào **1 nút icon Lọc (`44×44px`, hiện số lượng điều kiện đang bật)**, bấm vào mở **Bottom Sheet Bộ lọc**. Màn hình chính tập trung tối đa vào nội dung dữ liệu.
- **Khoảng đệm đáy an toàn:** Main Content luôn chừa khoảng trống đáy `pb-[calc(88px+env(safe-area-inset-bottom,0px))]` để nội dung cuối cùng không bị Bottom Bar che khuất.
- **Không đặt Card lồng trong Card:** Danh sách Card hiển thị trực tiếp trên nền `bg-slate-50`.

---

### 5.2. Khuôn mẫu 1: Trang Tổng quan / Điều hành (`/` và `/tong-quan-lanh-dao`)
Cấu trúc từ trên xuống dưới chỉ gồm **tối đa 3–4 khối rõ ràng**, không nhồi nhét bảng biểu desktop:

1. **Khối 1 — Thẻ Chào & Trạng thái nhanh (Compact Status Strip, 1 hàng):**
   - Chiều cao gọn (`48px–56px`), hiển thị trạng thái quan trọng nhất trong ngày (VD: *Báo cáo hôm nay: Chưa nộp* → chạm vào chuyển thẳng đến tạo báo cáo). Không hiện lời chào dài dòng hay ngày tháng rườm rà.
2. **Khối 2 — Lưới KPI 2×2 (KPI Bento Grid):**
   - Bắt buộc chia **`grid-cols-2 gap-3`**, tối đa **4 thẻ** (nếu có nhiều hơn thì cho vuốt ngang hoặc gom nhóm).
   - Mỗi thẻ KPI (`p-3.5 rounded-2xl bg-white border border-slate-200/80`) chỉ chứa đúng **3 yếu tố**:
     - Trên: Nhãn ngắn 2–3 từ (`13px font-medium text-slate-600`) + Icon (`18px`).
     - Dưới: Con số lớn (`24px font-extrabold tabular-nums text-slate-900`).
     - *(Tùy chọn)* 1 nhãn xu hướng/cảnh báo ngắn (`12px`, VD: `2 cần xử lý`).
   - **Bắt buộc Drill-down:** Chạm vào bất kỳ thẻ KPI nào đều mở Bottom Sheet danh sách chi tiết tương ứng.
3. **Khối 3 — Segmented Control chuyển chế độ xem (1 thanh tab gọn `h-10`):**
   - Chia tối đa **2–3 tab** (VD: `Cần xử lý` | `Tiến độ mới` | `Dự án`). Không dùng 4–5 tab chật chội.
4. **Khối 4 — Danh sách Thẻ tối giản (Feed / Action List):**
   - Tối đa 5–8 mục nổi bật nhất, dùng đúng chuẩn thẻ 3 dòng (mục 5.3), cuối danh sách có 1 nút link nhẹ `Xem tất cả →`.

---

### 5.3. Khuôn mẫu 2: Trang Danh sách Nghiệp vụ (`/ho-so-du-an`, `/khach-hang`, `/yeu-cau-ho-tro`, `/nhan-su`, `/kho-tai-lieu`)
Cấu trúc chuẩn **4 tầng dọc** sạch sẽ, không lồng khung:

1. **Tầng 1 — Thanh Tab trượt (`ThanhTabTruot`) & Hàng Tác vụ tinh gọn:**
   - Nếu danh sách có phân nhóm trạng thái, đặt **`ThanhTabTruot` (`kieu="underline"`)** trên cùng (kèm số lượng nếu cần).
   - Bên dưới là 1 hàng gọn: bên trái là số lượng / ngữ cảnh ngắn (`45 khách hàng` hoặc `Đang lọc: 2`), bên phải là **1 Nút Icon Lọc (`SlidersHorizontal`, `44×44px`, có badge số điều kiện)** mở **Bottom Sheet Bộ lọc** (chứa ô tìm kiếm `16px`, sắp xếp, các bộ lọc chi tiết, nút `Đặt lại` & `Áp dụng`).
2. **Tầng 2 — Danh sách Card Phẳng (Direct Card Stack, `space-y-3`):**
   - **CẤM dùng `<table>` trên Mobile.**
   - Mỗi thẻ (`bg-white rounded-2xl border border-slate-200/80 p-4`) tuân thủ nghiêm ngặt **Khuôn mẫu Thẻ 3 Dòng (3-Row Rule)**:
     - **Dòng 1 (Định danh & Trạng thái):** Tiêu đề chính (`15px font-semibold text-slate-900`, tối đa 2 dòng `line-clamp-2`) bên trái + **ĐÚNG 1 Badge trạng thái** (`12px font-semibold px-2.5 py-0.5 rounded-full`) bên phải *(bỏ badge nếu đang ở đúng tab trạng thái đó để tránh trùng lặp)*.
     - **Dòng 2 (Thông tin ngữ cảnh):** Tối đa **1 dòng** (hoặc 2 đoạn ngắn) cỡ `13px text-slate-600`, phân tách tối đa 2–3 thông tin bằng dấu `·` (VD: `Cty ABC · 25/12/2026`). **Không nhét 5–6 trường dữ liệu vào dòng này.**
     - **Dòng 3 (Chủ thể & Thao tác):** Bên trái là Avatar nhỏ (`24px`) + Tên ngắn (hoặc giá trị tiền `tabular-nums`); bên phải là **tối đa 1 nút hành động nhanh** (VD: `Gọi`, `Duyệt`) hoặc nút `•••` (`44×44px`) để mở Action Sheet (Sửa / Khóa / Xóa).
   - **Chạm toàn bộ thẻ** để mở trang/sheet **Xem chi tiết**.
3. **Tầng 3 — Tải thêm / Phân trang gọn:**
   - Ưu tiên nút `Xem thêm (còn X mục)` (`h-11 w-full rounded-xl bg-white border`) hoặc thanh phân trang gọn `< Trang 1 / 5 >` với nút `44×44px`.
4. **Tầng 4 — Nút Tạo mới nổi (`NutFAB`):**
   - Đặt `NutFAB` (`52×52px` góc dưới phải) nếu trang có chức năng tạo mới; **không** đặt lặp nút `+ Tạo` ở trên.

---

### 5.4. Khuôn mẫu 3: Trang Chi tiết (`/ho-so-du-an/[id]`, `/khach-hang/[id]`)
Tránh dồn toàn bộ hàng chục trường thông tin thành một trang cuộn dài vô tận:

1. **Khối Tóm tắt Đầu trang (Hero Summary Card):**
   - Tên đối tượng (`18px font-bold`) + 1 Badge trạng thái + 2–3 chỉ số cốt lõi (dạng `grid-cols-2` gọn) + thanh tiến độ (nếu là dự án).
2. **Segmented Tabs (Chuyển mục nội dung):**
   - Thanh tab dính dưới Topbar hoặc ngay dưới Hero Card (`Thông tin` | `Tiến độ` | `Tài liệu` | `Nhật ký`), chỉ hiển thị nội dung của tab đang chọn.
3. **Khối Thông tin Chi tiết (Key-Value Grouped List):**
   - Nhóm các trường liên quan vào 1 Card trắng, mỗi dòng là **1 cặp Nhãn (`13px text-slate-500`) — Giá trị (`14px font-medium text-slate-900`)** xếp ngang hoặc dọc thoáng, phân cách bằng `divide-y divide-slate-100`.
4. **Thanh Hành động Đáy (Sticky Action Bar - tùy ngữ cảnh):**
   - Nếu đối tượng cần thao tác thường xuyên (VD: *Cập nhật tiến độ*, *Chỉnh sửa*, *Gọi khách hàng*), đặt 1 thanh gọn phía trên Bottom Nav hoặc dùng nút ở Topbar.

---

### 5.5. Khuôn mẫu 4: Trang Lịch & Báo cáo theo Ngày (`/lich-cong-tac`, `/bao-cao-cong-viec`, `/bao-cao-tuan`, `/ban-lam-viec`)
> **Mẫu tham chiếu nền tảng:** `src/app/(he_thong)/bao-cao-cong-viec/page.tsx` (đã chuẩn hóa hoàn chỉnh cho Mobile).

- **Không dùng lưới lịch 7 cột đầy đủ kiểu Desktop hoặc bảng ma trận nhiều cột (`<table>`)** trên màn hình `< 768px`.
- **Chuẩn hiển thị Mobile (đã chuẩn hóa từ trang Báo cáo công việc):**
  1. **Thứ tự từ trên xuống:** Thanh Tab trượt `Tổng hợp | Lịch tôi | Theo tuần | Tất cả` (trên cùng) → Hàng ngữ cảnh + Nút Icon Lọc → Sliding Pill (`Đã báo cáo (X)` / `Chưa nộp (Y)`) → Danh sách Card phẳng → **FAB (`NutFAB`) dấu `+`** ở góc dưới phải. (Không lặp thẻ sum thừa vì Pill đã có đủ số liệu).
  2. **Tab trượt hiện đại (`ThanhTabTruot`) + Nút Icon Lọc tinh gọn:** Dùng tab gạch chân trượt (`kieu="underline"`) cho chế độ xem chính và viên thuốc trượt (`kieu="pill"`) cho chuyển nhóm con (`Đã báo cáo` / `Chưa nộp`, `Tuần` / `Tháng`). Toàn bộ tìm kiếm, chọn ngày, chọn phòng ban gom gọn vào **1 nút icon Lọc (`44×44px`)** mở Bottom Sheet.
  3. **Chế độ Tổng hợp ngày — Zero Redundancy:** Hiển thị Card phẳng trực tiếp trên nền `bg-slate-50`, không lặp lại badge *Đã gửi* / *Chưa nộp* trên từng thẻ khi đã nằm trong tab tương ứng (chỉ hiện badge *Tạm lưu* khi là bản nháp).
  4. **Dải chọn 7 ngày / Lịch cá nhân:** Nhãn thứ (`T2..CN`) cỡ **`12px` (`text-xs`)**, ô ngày chiều cao **`>= 44px–52px`**, thẻ chi tiết ngày chọn hiển thị danh sách đầu việc trực tiếp trên nền trắng (không lồng hộp xám bên trong) + nút hành động chính full-width `h-11`.
  5. **Ma trận Tuần Đội ngũ:** Thay bảng 10 cột bằng **Thẻ Tuần theo Nhân sự (`md:hidden`)**: Hàng 1 là Tên + Phòng ban + Badge tỷ lệ (`X/7 ngày`); Hàng 2 là dải `grid-cols-7` 7 nút ngày (`min-h-12`) chạm được trực tiếp để mở báo cáo ngày đó.
  6. **Báo cáo tuần:** Chuyển thành **Danh sách nhóm theo Nhân sự hoặc theo Ngày** (Accordion đóng/mở gọn), không hiển thị bảng ma trận nhiều cột cuộn ngang rối mắt.

---

### 5.6. Khuôn mẫu 5: Trang Quản trị, Tài khoản & Bản đồ (`/quan-tri`, `/tai-khoan`, `/ban-do-3d`)
- **Trang Quản trị (`/quan-tri`):**
  - Không hiển thị hàng loạt tab ngang dài chữ nhỏ + bảng nhiều cột.
  - Trang chính `/quan-tri` trên mobile hiển thị dạng **Danh sách nhóm cài đặt (Grouped Menu List)** kiểu iOS Settings: mỗi danh mục (Chi nhánh, Phòng ban, Vai trò, Giai đoạn Pipeline, Cấu hình AI...) là 1 dòng cao `52px` (`icon + tên + số lượng + mũi tên >`), chạm vào mở màn hình/sheet quản lý danh mục đó dạng Card List.
- **Trang Tài khoản (`/tai-khoan`):**
  - Avatar + Tên + Vai trò căn giữa ở trên; bên dưới là các khối Grouped Card (`Thông tin cá nhân`, `Đổi mật khẩu`, `Cài đặt thông báo`).
- **Trang Bản đồ (`/ban-do-3d`):**
  - Bản đồ chiếm `100%` chiều rộng và `~60dvh–70dvh`, thanh tìm kiếm nổi gọn ở trên, thông tin chi tiết xã/phường được chọn mở dạng **Bottom Sheet kéo lên** từ dưới.

---

### 5.7. Biểu mẫu, Bottom Sheet & Trạng thái Hệ thống
- **Form & Chiều cao Bottom Sheet (`Ban_Ve`):**
  - Phân tách 2 mức chiều cao rõ ràng qua prop `chieu_cao`:
    - `chieu_cao="tu_dong"` (mặc định): Dùng cho sheet tác vụ ngắn (Bộ lọc, Menu chọn nhanh, Drill-down).
    - `chieu_cao="cao"` (`min-h-[78dvh]` trên mobile, `md:min-h-[460px]` trên desktop) hoặc `chieu_cao="day"` (`h-[92dvh]`): **Bắt buộc** dùng cho Form nhập liệu chính (Báo cáo ngày, Dự án, Khách hàng, Lịch làm việc) để không bị co lùn và đủ thoáng khi bật bàn phím ảo.
  - Form luôn **1 cột** (`grid-cols-1 gap-4`). Label ngắn 2–5 từ (`13px font-semibold text-slate-700`), Input cao `44px–48px` (`text-base`). Nút hành động cố định ở đáy có `safe-area-inset-bottom`.
- **Loading State:** Bắt buộc dùng **Skeleton** đúng hình dáng Card/KPI (nhấp nháy nhẹ), tránh màn hình trắng hoặc spinner chữ nhỏ.
- **Empty State:** 1 Icon (`40px` màu nhạt) + 1 tiêu đề ngắn 3–6 từ (`15px font-semibold`) + tối đa 1 nút hành động chính. Không viết đoạn văn giải thích dài.
- **Toast thông báo:** Gọn gàng, tối đa 2 dòng, tự đóng sau 3 giây, không che mất Bottom Bar.

---

## 6. LỘ TRÌNH ÁP DỤNG TỪNG BƯỚC (ROLLOUT ROADMAP)

### Giai đoạn 1: Chuẩn hóa Khung Shell & Component Dùng Chung
1. `src/app/globals.css`: Xóa bỏ quy tắc ép chữ `8px–11px`, thiết lập sàn chữ tối thiểu `12px` và các token khoảng cách/bề mặt chuẩn.
2. `src/thanh_phan/ui/bo_cuc_trang.tsx`: Đổi `khoang_cach_trong` mặc định thành `space-y-4 md:space-y-8`, không lặp lại `h1`/`phu_de` thừa trên mobile.
3. `src/thanh_phan/layout_topbar.tsx`: Chuẩn hóa `h-14`, bỏ `mo_ta`, bật nút `+` hành động chính đồng bộ trên mobile.
4. `src/thanh_phan/layout_bottom_navigation.tsx` & `src/thanh_phan/layout_sidebar.tsx`: Nâng cấp Bottom Bar 5 mục (`12px`, không viết tắt) + App Launcher Sheet thay cho Sidebar Drawer.
5. `src/thanh_phan/ui/khung_danh_sach.tsx`, `bo_loc_mobile.tsx`, `ban_ve.tsx`: **Xóa bỏ cấu trúc Card lồng trong Card** ở `KhungDanhSach` / `DanhSachTheMobile`, chuẩn hóa `TheDuLieuMobile` 3 hàng, vùng chạm `>= 44px`, font input `16px`.

### Giai đoạn 2: Trang Tổng quan & Điều hành
- `/` (Trang chủ) & `/tong-quan-lanh-dao`: Áp dụng Khuôn mẫu 1 (Status Strip + KPI 2×2 có Drill-down + Segmented Tab + Feed tối giản).

### Giai đoạn 3: Các trang Nghiệp vụ Cốt lõi
- `/ho-so-du-an` & `/ho-so-du-an/[id]` (Khuôn mẫu 2 & 3)
- `/khach-hang` & `/khach-hang/[id]` (Khuôn mẫu 2 & 3)
- `/yeu-cau-ho-tro` (Khuôn mẫu 2)
- `/lich-cong-tac`, `/ban-lam-viec`, `/bao-cao-cong-viec`, `/bao-cao-tuan` (Khuôn mẫu 4)

### Giai đoạn 4: Các trang Mở rộng & Quản trị
- `/kho-tai-lieu`, `/nhan-su` (Khuôn mẫu 2)
- `/quan-tri`, `/tai-khoan`, `/ban-do-3d`, `/dang-nhap` (Khuôn mẫu 5)

---

## 7. CHECKLIST NGHIỆM THU CHO TỪNG TRANG (DEFINITION OF DONE)

Mỗi trang sau khi chỉnh sửa phải kiểm tra đạt **10/10 tiêu chí** ở khung hình **`375×812px`** và **`390×844px`**:

- [ ] **Không tràn ngang:** `scrollWidth <= innerWidth`, không có bảng hay chữ bị cắt.
- [ ] **Không lặp tiêu đề / không text thừa:** Không lặp tiêu đề trang giữa Topbar và Main Content; đã xóa các đoạn mô tả, chú thích dài dòng.
- [ ] **Không Card lồng Card:** Thẻ danh sách nằm phẳng trên nền xám nhạt `bg-slate-50`, chỉ 1 lớp viền/nền.
- [ ] **Thẻ tối đa 3 dòng & 1–2 badge:** Đúng chuẩn 3 tầng thông tin, không nhồi nhét chi tiết.
- [ ] **Cỡ chữ chuẩn:** Không có chữ `< 12px`; mọi `input`, `select`, `textarea` có cỡ chữ `>= 16px`.
- [ ] **Vùng chạm chuẩn:** Mọi nút, tab, chip có kích thước `>= 44×44px`, khoảng cách `>= 8px`.
- [ ] **Đúng Khuôn mẫu trang:** Tuân thủ đúng 1 trong 5 Khuôn mẫu Main Content ở Mục 5.
- [ ] **Safe Area & Cuộn đáy:** Phần tử cuối cùng không bị Bottom Bar che khuất; footer của Sheet tôn trọng `safe-area-inset-bottom`.
- [ ] **Drill-down & Phản hồi:** Chạm vào KPI mở được danh sách chi tiết; Loading dùng Skeleton; Empty State gọn sạch.
- [ ] **Ngôn từ chuẩn:** 100% tiếng Việt có dấu, không viết tắt thô, không dùng từ "giám sát".

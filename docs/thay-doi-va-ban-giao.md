# Tổng hợp thay đổi và bàn giao

Tài liệu này ghi lại những gì đã làm trên nhánh `feat/ui-refresh`, cách cấu hình để chạy được các thay đổi đó, và những việc còn lại để người tiếp theo làm.

Các tài liệu liên quan:
- [huong-dan.md](huong-dan.md): cài Supabase và Google OAuth từng bước.
- [huong-dan-hoc-sinh.md](huong-dan-hoc-sinh.md): hướng dẫn cho học sinh.
- [kien-truc-fe-be.md](kien-truc-fe-be.md): đề xuất tách Frontend / Backend và hợp đồng API.

---

## 0. Lịch sử commit (từ `main` đến `feature/update`)

| Commit | Nội dung |
|---|---|
| `b9d4399` | Thêm test chấm điểm, sửa lỗi khớp từ đệm và cụm từ |
| `cb154c0` | Đăng nhập Google, lịch sử riêng từng người |
| `6cc2b54` | Sửa Lịch sử luôn hiện "Unit 1" |
| `1659159` | Thêm hướng dẫn cài đặt và hướng dẫn học sinh |
| `23c9469` | Nâng cấp Next.js 16 và React 19, bỏ code giao diện không dùng |
| `ca56182` | Làm mới giao diện: token màu, font, bố cục bớt khuôn mẫu |
| `35eb1b5` | Trang chào mừng cho khách, bắt buộc đăng nhập để dùng Practice và History |
| `3b357f3` | Giao diện hai ngôn ngữ Anh / Việt |
| `ef45b95` | Trang Cách chấm công khai và tài liệu bàn giao này |

Chưa có commit nào được push lên GitHub trước khi tạo nhánh này.

---

## 1. Đã làm

### Nền tảng
| Việc | Chi tiết |
|---|---|
| Test cho bộ chấm điểm | `lib/scoring.test.ts` và các file test khác, hiện 57 test chạy bằng `npm test` |
| Sửa 2 lỗi chấm điểm | Cụm từ gợi ý khớp theo nguyên từ (`containsPhrase`); mẫu từ đệm không còn bắt nhầm chữ "like" bình thường |
| Sửa `followUpFor` | Dùng cùng `containsPhrase`, không còn nhận nhầm cụm từ nằm trong từ khác |
| Sửa nhãn chủ đề ở Lịch sử | Trước đây mọi buổi đều hiện "Unit 1". `lib/topics.ts` có `topicLabel` và `findTopicByLabel` |
| Nâng cấp Next.js 16, React 19 | Thêm ESLint 9 (`npm run lint`), Node >= 20.9, Netlify dùng Node 22 |

### Đăng nhập và riêng tư
- **Đăng nhập Google** qua Supabase Auth (PKCE). File chính: `components/auth-provider.tsx`, `components/account-menu.tsx`, `lib/supabase.ts`.
- **Lịch sử riêng từng người:** migration `20261202090000_isolate_sessions_by_user.sql` thêm cột `user_id`, bật RLS, chặn truy cập ẩn danh.
- **Phải đăng nhập mới dùng tính năng:** `components/require-auth.tsx` bọc trang Practice và History. Khách chỉ thấy trang chủ, Cách chấm và Cài đặt.
- Nếu **chưa cấu hình Supabase** (chạy máy cá nhân không có `.env.local`), app mở hết như trước để dễ phát triển.

### Giao diện
- Hệ thống thiết kế mới: font Be Vietnam Pro, một màu nhấn cam san hô (trước đó là teal), token màu sáng/tối trong `app/globals.css`, nút dạng viên thuốc, không gradient.
- **Trang chủ tách đôi:** khách thấy trang chào mừng (`components/home/welcome.tsx`), người đã đăng nhập thấy bảng 10 Unit (`components/home/dashboard.tsx`).
- Làm lại Practice, History, Settings, sân khấu 2D.
- **Logo mới:** chữ "g" màu cam san hô (`#EE5B3E`) vẽ lại bằng SVG từ ảnh được cung cấp. Component `components/logo.tsx` dùng ở header, `app/icon.svg` là favicon. Muốn đổi logo thì sửa đúng hai file này.
- **Màu chủ đạo đổi từ teal sang cam** (`app/globals.css`, cả chế độ sáng và tối). Nút và chữ dùng cam đậm hơn logo (`hsl(15 82% 40%)`) để chữ trắng trên nút đạt tương phản 5,3:1; logo giữ cam gốc `#EE5B3E` vì chỉ là hình. Màu đỏ báo lỗi được đẩy sang hồng đỏ (`348°`) để không lẫn với cam.
- Đã kiểm tra độ tương phản màu: mọi cặp chữ/nền chính đạt WCAG AA ở cả chế độ sáng và tối.

### Hai ngôn ngữ Anh / Việt
- Nút **EN / VI** ở header và mục Ngôn ngữ trong Cài đặt. Lưu trong `localStorage`, mặc định theo ngôn ngữ trình duyệt.
- Toàn bộ chữ giao diện nằm trong **`lib/i18n.ts`**. Thêm chữ mới thì thêm vào cả hai bản `en` và `vi`, TypeScript sẽ báo nếu thiếu.
- Giữ tiếng Anh có chủ đích: câu hỏi luyện tập, cụm từ gợi ý, nhận xét chấm điểm, câu nhân vật nói.

### Trang "Cách chấm" (`/criteria`) — mới
- Công khai **đúng các trọng số và ngưỡng đang dùng** trong `lib/scoring.ts`: 3 tiêu chí của chế độ hội thoại (40/30/30) và 4 tiêu chí của Speaking Part 2 (30/20/35/15), cộng các giới hạn và điểm trừ.
- Dữ liệu nằm ở `lib/criteria.ts`. Có test kiểm tra trọng số mỗi chế độ cộng đúng 100.
- Gắn link ở menu, trang chào mừng và dưới kết quả mỗi lượt luyện.
- **Lưu ý khi sửa bộ chấm:** `lib/criteria.ts` không tự cập nhật theo `lib/scoring.ts`. Đổi công thức ở đâu thì sửa cả hai nơi.

---

## 2. Hướng dẫn cấu hình cho các thay đổi trên

Làm theo thứ tự. Chi tiết từng bước nằm ở [huong-dan.md](huong-dan.md).

1. **Tạo project Supabase** và lấy 2 giá trị: Project URL và anon key.
2. **Tạo file `.env.local`** ở thư mục gốc (file này đã bị `.gitignore` chặn, không bị commit):
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   ```
3. **Chạy 3 migration** trong `supabase/migrations/` theo thứ tự tên file (SQL Editor hoặc Supabase CLI). Migration cuối là bản tách lịch sử theo người dùng. Dòng cũ không có `user_id` sẽ không ai xem được; xem mục "Dữ liệu cũ" trong huong-dan.md.
4. **Tạo Google OAuth Client** trên Google Cloud và điền Client ID, Client secret vào Supabase (Authentication → Providers → Google). **Client secret chỉ nhập ở Supabase, không đưa vào code hay `.env.local`.**
5. **Khai báo URL trong Supabase** (Authentication → URL Configuration): Site URL là địa chỉ web thật, và thêm vào Redirect URLs cả `http://localhost:3000/**` lẫn địa chỉ Netlify.
6. **Netlify:** thêm 2 biến môi trường ở trên trong Site settings → Environment variables, rồi deploy lại. `netlify.toml` đã đặt Node 22.
7. **Chạy thử:**
   ```bash
   npm install
   npm run dev
   ```
   Mở `http://localhost:3000`, bấm đăng nhập Google, luyện một câu và kiểm tra dòng "Saved to your history".

Kiểm tra trước khi đẩy code:
```bash
npm test && npx tsc --noEmit && npm run lint && npm run build
```
(Lint hiện có 7 cảnh báo của luật React Compiler, 0 lỗi.)

**Chưa kiểm tra được trên máy này** vì chưa có Supabase thật: đăng nhập Google thật, trang Lịch sử với dữ liệu thật, ghi âm bằng micro thật.

---

## 3. Việc còn lại (bàn giao)

Phân tích đầy đủ nằm trong yêu cầu gốc; đây là bản rút gọn kèm trạng thái.

| # | Việc | Trạng thái | Ghi chú |
|---|---|---|---|
| 1 | **Lớp server giữ khóa API** | Đã có hợp đồng API và đề xuất kiến trúc ([kien-truc-fe-be.md](kien-truc-fe-be.md), `lib/api-contract.ts`); **chưa có code backend** | Cần cho mọi tính năng AI và phát âm. Dùng route API của Next.js trên Netlify hoặc Supabase Edge Function. Khóa không được để trong trình duyệt |
| 2 | **Chấm điểm bằng AI** | Chưa làm | Chia 2 phần: phần đo được giữ bằng code (độ dài, tốc độ, từ đệm), phần ngữ pháp/dùng từ/mạch lạc giao cho AI, trả JSON gồm điểm từng tiêu chí, câu trích làm bằng chứng, gợi ý sửa. **Giữ bộ chấm luật hiện tại làm phương án dự phòng.** Khi có AI thì cập nhật `lib/criteria.ts` và trang `/criteria` |
| 3 | **Chế độ luyện phát âm từ vựng** | Chưa làm | Dùng Azure Speech Pronunciation Assessment (chấm từng từ, từng âm). Web Speech API hiện tại **không** chấm được phát âm. Audio trong sách giáo khoa có bản quyền, nên dùng giọng TTS chuẩn thay vì đưa file sách lên web |
| 4 | **Đổi 3 chế độ luyện** | Chưa làm | Bỏ "Phát từng câu"; (1) phát âm từ, (2) hội thoại hỏi nối tiếp do AI sinh câu hỏi theo câu trả lời, (3) Speaking Part 2. Chờ tiêu chí cho "lỗi kiểu (2): dùng từ có chủ đích nhưng sai cách dùng" |
| 5 | **Chủ đề lớp 10 và 12** | Chưa làm | Nhập dữ liệu vào `lib/topics.ts`. **Phải thêm cột `grade` vào database trước**, vì nhãn "Unit 1" sẽ trùng giữa các lớp |
| 6 | **Nâng cấp nhân vật** | Chưa làm | Khuyến nghị giữ 2D và dùng Rive thay vì 3D (mỗi lỗi cần một cảnh diễn riêng, 3D nhân công việc lên nhiều lần và nặng máy trường). Cảnh hiện tại ở `components/stick-figure-scene.tsx` |
| 7 | Khôi phục Unit khi quay lại từ đăng nhập | Chưa làm | Mở `/practice?topic=...` khi chưa đăng nhập, đăng nhập xong sẽ mất Unit đã chọn |
| 8 | Báo lỗi hydration ở `npm run dev` | Chưa làm | Chỉ hiện ở bản dev khi đã chọn tiếng Việt, trang vẫn đúng. Bản production không bị |
| 9 | Chữ đổi từ Anh sang Việt khi vừa tải trang | Chưa làm | Trang được dựng sẵn bằng tiếng Anh. Muốn bỏ hẳn thì đưa ngôn ngữ vào URL (`/vi/...`) |

**Cần trả lời trước khi làm mục 2 đến 4:** tiêu chí cho lỗi kiểu (2); giọng chuẩn Anh-Mỹ hay Anh-Anh; ai trả chi phí API; nhà trường đồng ý gửi bài nói của học sinh cho bên thứ ba chưa (các em là trẻ vị thành niên); cấu hình máy ở trường.

---

## 4. Bản đồ code nhanh

| Cần sửa | File |
|---|---|
| Chữ giao diện (Anh/Việt) | `lib/i18n.ts` |
| Công thức chấm điểm | `lib/scoring.ts` (và `lib/criteria.ts` cho trang công khai) |
| Câu hỏi và cụm từ của từng Unit | `lib/topics.ts` |
| Chế độ luyện và câu hỏi nối tiếp | `lib/conversation.ts` |
| Màu, bo góc, font | `app/globals.css`, `tailwind.config.ts`, `app/layout.tsx` |
| Cảnh nhân vật 2D | `components/stick-figure-scene.tsx` |
| Đăng nhập và chặn trang | `components/auth-provider.tsx`, `components/require-auth.tsx` |
| Lưu và đọc lịch sử | `lib/supabase.ts`, `app/history/page.tsx` |

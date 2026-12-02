# Cài đặt Supabase và đăng nhập Google

Tài liệu này hướng dẫn: tạo Supabase, chạy migration, tạo Google OAuth Client, bật đăng nhập Google trong Supabase và chạy thử.

Cần chuẩn bị:
- Tài khoản [Supabase](https://supabase.com) (gói Free là đủ)
- Tài khoản Google để vào [Google Cloud Console](https://console.cloud.google.com) (miễn phí, không cần thẻ)
- Node.js 18 trở lên

Trong tài liệu, các giá trị trong `<…>` là của bạn:
- `<project-ref>`: mã project Supabase, ví dụ `abcdxyz123` (nằm trong URL `https://<project-ref>.supabase.co`)
- `<site>`: domain web đã deploy, ví dụ `2dinteract.netlify.app`

---

## 1. Tạo project Supabase

1. Vào [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
2. Đặt tên, đặt mật khẩu database (lưu lại), chọn Region gần nhất (ví dụ *Southeast Asia (Singapore)*).
3. Chờ project khởi tạo xong (1–2 phút).
4. Vào **Project Settings → API** (hoặc **Data API / API Keys**), lấy 2 giá trị:
   - **Project URL**: `https://<project-ref>.supabase.co`
   - **anon / public key**

### Khai báo biến môi trường

**Chạy trên máy:** tạo file `.env.local` ở thư mục gốc repo. File này đã có trong `.gitignore` nên sẽ không bị commit.

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

**Trên Netlify:** vào **Site configuration → Environment variables**, thêm 2 biến như trên, rồi **Deploy** lại site.

> Chỉ dùng **anon key**. Không đưa **service_role key** vào frontend hay file `.env.local` của app.

---

## 2. Chạy migration (tạo bảng và phân quyền)

Repo có 3 file migration trong `supabase/migrations/`, **phải chạy đúng thứ tự**:

| Thứ tự | File | Tác dụng |
|---|---|---|
| 1 | `20261129083312_create_practice_sessions.sql` | Tạo bảng `practice_sessions` |
| 2 | `20261130140000_add_conversation_mode.sql` | Thêm cột `conversation_mode` |
| 3 | `20261202090000_isolate_sessions_by_user.sql` | Thêm `user_id`, khoá quyền `anon`, RLS theo từng người dùng |

Chọn **một** trong hai cách.

### Cách A: SQL Editor (đơn giản nhất)

1. Supabase Dashboard → **SQL Editor** → **New query**.
2. Mở file 1, copy toàn bộ nội dung, dán vào rồi bấm **Run**.
3. Làm tương tự với file 2, rồi file 3.

### Cách B: Supabase CLI

```bash
npx supabase login
```

Nếu repo chưa có `supabase/config.toml`, chạy lệnh dưới. Lệnh này không ghi đè thư mục migrations; khi được hỏi về cài đặt VS Code/Deno thì chọn `N`.

```bash
npx supabase init
```

```bash
npx supabase link --project-ref <project-ref>
```

```bash
npx supabase db push
```

`db push` chỉ chạy những migration chưa được áp dụng, nên chạy lại nhiều lần cũng an toàn.

### Kiểm tra

Vào **Table Editor → practice_sessions**:
- Có cột `user_id`.
- Biểu tượng khiên ghi **RLS enabled**.

Ở tab **Authentication → Policies**, bảng có 3 policy `sessions_select`, `sessions_insert`, `sessions_delete`, tất cả áp dụng cho role `authenticated`.

### Dữ liệu cũ (nếu có)

Các dòng lưu trước migration 3 có `user_id = NULL` và sẽ **không ai nhìn thấy**. Chạy trong SQL Editor một trong hai lệnh:

```sql
-- Gán toàn bộ dữ liệu cũ cho một tài khoản (lấy UUID ở Authentication → Users)
UPDATE practice_sessions SET user_id = '<user-uuid>' WHERE user_id IS NULL;

-- Hoặc xoá hẳn dữ liệu cũ
DELETE FROM practice_sessions WHERE user_id IS NULL;
```

---

## 3. Tạo Google OAuth Client

### 3.1. Tạo project trên Google Cloud

1. Vào [console.cloud.google.com](https://console.cloud.google.com).
2. Ở thanh trên cùng, bấm chọn project → **New Project** → đặt tên (ví dụ `2Dinteract`) → **Create**.
3. Đảm bảo project vừa tạo đang được chọn.

### 3.2. Cấu hình màn hình xin quyền (OAuth consent screen)

Vào **APIs & Services → OAuth consent screen**. Giao diện mới có thể gọi mục này là **Google Auth Platform**, gồm các tab Branding / Audience / Clients.

1. Bấm **Get started** (hoặc **Configure consent screen**).
2. **App information:** tên app `2Dinteract`, chọn email hỗ trợ.
3. **Audience:** chọn **External**, để mọi tài khoản Gmail đều dùng được.
4. **Contact information:** nhập email của bạn → đồng ý điều khoản → **Create**.
5. **Data Access / Scopes:** không cần thêm gì. Supabase chỉ xin `openid`, `email`, `profile`; đây là quyền cơ bản, không phải qua xét duyệt.
6. **Audience → Publishing status:**
   - **Testing**: chỉ các email bạn thêm vào **Test users** mới đăng nhập được (tối đa 100). Nên dùng khi đang thử nghiệm.
   - **Publish app** (**In production**): mọi tài khoản Google đều đăng nhập được. Chuyển sang trạng thái này trước khi phát cho học sinh.

### 3.3. Tạo OAuth Client ID

1. **APIs & Services → Credentials** (hoặc tab **Clients**) → **Create credentials → OAuth client ID**.
2. **Application type:** `Web application`. **Name:** `2Dinteract Web`.
3. **Authorized JavaScript origins**, thêm:
   ```
   http://localhost:3000
   https://<site>
   ```
4. **Authorized redirect URIs**, thêm **đúng một dòng** là URL callback của Supabase (không phải URL của web):
   ```
   https://<project-ref>.supabase.co/auth/v1/callback
   ```
   URL chính xác có sẵn ở bước 4.2, mục **Callback URL (for OAuth)**.
5. Bấm **Create** rồi copy **Client ID** và **Client secret**.

> Client secret chỉ dán vào Supabase. Không commit vào repo, không đưa vào `.env.local`.

---

## 4. Bật đăng nhập Google trong Supabase

### 4.1. Cấu hình URL

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL:** `https://<site>`
- **Redirect URLs**, bấm **Add URL** và thêm từng dòng:
  ```
  http://localhost:3000/**
  https://<site>/**
  ```
  Nếu dùng Deploy Preview của Netlify, thêm cả `https://*--<site>/**`.

> App quay về đúng trang đang mở sau khi đăng nhập (ví dụ `/history`). Vì vậy phải có `/**`; nếu thiếu, Supabase sẽ chuyển về Site URL.

### 4.2. Bật provider Google

1. **Authentication → Sign In / Providers** (hoặc **Providers**) → **Google**.
2. Bật **Enable Sign in with Google**.
3. Dán **Client ID** và **Client Secret** từ bước 3.3.
4. Copy **Callback URL** hiển thị ở đây, và kiểm tra nó trùng với redirect URI đã nhập ở Google (bước 3.3.4).
5. **Save**.

---

## 5. Chạy thử

```bash
npm install
```

```bash
npm run dev
```

Mở `http://localhost:3000` và kiểm tra:

1. Bấm **Sign in** → chọn tài khoản Google → được đưa về lại trang, góc phải hiện avatar.
2. Vào **Practice**, nói một câu → dòng trạng thái báo **Saved to your history**.
3. Vào **History** → thấy buổi luyện vừa rồi.
4. **Kiểm tra cô lập:** đăng xuất, đăng nhập bằng tài khoản Google khác → History phải **trống**.
5. Kiểm tra trong Supabase **Authentication → Users** có 2 user; **Table Editor → practice_sessions** có dòng mới với `user_id` đúng.

Sau đó deploy lên Netlify và lặp lại các bước trên với `https://<site>`.

---

## 6. Lỗi thường gặp

| Lỗi | Nguyên nhân và cách sửa |
|---|---|
| `Error 400: redirect_uri_mismatch` | Redirect URI ở Google không khớp. Phải đúng `https://<project-ref>.supabase.co/auth/v1/callback`, không thừa dấu `/` cuối. |
| `Error 403: access_denied` / "app chưa hoàn tất xác minh" | App đang ở **Testing** và email chưa có trong **Test users**. Thêm email đó, hoặc **Publish app**. |
| Đăng nhập xong bị đưa về trang chủ thay vì trang đang dùng | Thiếu URL trong **Redirect URLs** (bước 4.1). Thêm `https://<site>/**`. |
| `Unsupported provider: provider is not enabled` | Chưa bật Google ở bước 4.2, hoặc chưa bấm Save. |
| Nút **Sign in** không hiện | Thiếu biến `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Trên Netlify phải **deploy lại** sau khi thêm biến. |
| "Not saved — check your connection" dù đã đăng nhập | Chưa chạy migration 3 (thiếu cột `user_id`), hoặc lỗi RLS. Xem lại bước 2. |
| History trống dù đã lưu | Đang đăng nhập tài khoản khác, hoặc dữ liệu cũ có `user_id = NULL` (xem mục *Dữ liệu cũ*). |

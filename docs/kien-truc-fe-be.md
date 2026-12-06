# Đề xuất tách Frontend và Backend

## 1. Hiện trạng

Toàn bộ app là một dự án Next.js chạy ở trình duyệt:
- Chấm điểm (`lib/scoring.ts`), chọn câu hỏi nối tiếp (`lib/conversation.ts`) và dữ liệu chủ đề (`lib/topics.ts`) đều chạy **ngay trên máy học sinh**.
- Thứ duy nhất giống "backend" là **Supabase** (đăng nhập + bảng `practice_sessions`).
- Không có chỗ nào an toàn để giữ khóa API. Mà các tính năng sắp tới (chấm bằng AI, chấm phát âm) đều cần khóa API.

Hệ quả: **chỉ cần có backend khi thêm tính năng AI/phát âm.** Trước đó, việc tách chưa mang lại lợi ích.

## 2. Đề xuất: một repo, hai thư mục (monorepo)

Không nên tách thành hai repo riêng, vì:
- Hai người cùng làm, hai nửa dùng chung kiểu dữ liệu (`ScoreResult`, mô tả tiêu chí). Hai repo thì phải đồng bộ tay, dễ lệch.
- Một PR có thể sửa cả API lẫn giao diện gọi nó.
- Netlify và GitHub chỉ cần một dự án.

```
2Dinteract/
├── frontend/          Next.js hiện tại (app, components, public, ...)
├── backend/           API: chấm điểm, câu hỏi nối tiếp, phát âm
├── shared/            Kiểu dữ liệu dùng chung (từ lib/api-contract.ts)
├── supabase/          Migration (giữ nguyên chỗ)
└── docs/
```

### Backend nên chạy ở đâu?

| Lựa chọn | Ưu | Nhược | Khuyến nghị |
|---|---|---|---|
| **Netlify Functions** (thư mục `netlify/functions`) | Cùng nơi deploy với web, không thêm máy chủ, miễn phí gói nhỏ | Giới hạn thời gian chạy mỗi lần gọi (cần để ý khi gọi AI/âm thanh dài) | **Chọn cái này để bắt đầu** |
| Supabase Edge Functions | Gần database, có sẵn xác thực | Dùng Deno, khác hệ sinh thái với phần còn lại | Phương án thay thế |
| Máy chủ Node riêng (Hono/Express) trên Render, Fly... | Tự do nhất, không giới hạn thời gian | Thêm một chỗ phải deploy, theo dõi và trả tiền | Chỉ khi hai cách trên không đủ |

## 3. Hợp đồng API (đã viết)

[lib/api-contract.ts](../lib/api-contract.ts) định nghĩa 4 endpoint để hai người làm song song mà không chờ nhau:

| Endpoint | Việc | Chế độ luyện |
|---|---|---|
| `POST /api/score` | Chấm một câu trả lời, trả điểm từng tiêu chí kèm **câu trích làm bằng chứng**, gợi ý sửa, và loại lỗi để chọn animation | 2 và 3 |
| `POST /api/follow-up` | AI sinh câu hỏi nối tiếp cùng chủ đề dựa trên lịch sử hỏi đáp | 2 |
| `POST /api/pronunciation` | Nhận file ghi âm, trả điểm từng từ, từng âm (Azure Speech) | 1 |
| `GET /api/topics?grade=` | Chủ đề theo lớp 10/11/12 | tất cả |

Quy ước chung:
- Mọi endpoint yêu cầu header `Authorization: Bearer <access_token của Supabase>`. Backend **phải xác minh token trước tiên**, nếu không ai cũng gọi được và tốn tiền API.
- Lỗi luôn trả cùng một dạng (`ApiError`).
- `ScoreResponse.source` cho biết điểm do AI hay do bộ luật dự phòng tính. Khi AI lỗi, backend tự rơi về `lib/scoring.ts` (giữ file này).
- `CriterionResult.criterionId` phải khớp `id` trong `lib/criteria.ts`, để trang Cách chấm công khai luôn đúng với thực tế.

## 4. Việc cần làm để tách

1. **Chốt hợp đồng** (đã có bản nháp, cần hai người đọc và chỉnh).
2. **Làm backend ở chế độ không đổi giao diện:** viết `/api/score` bọc lại `computeScore` hiện tại + kiểm tra token. Giao diện đổi sang gọi API, kết quả y hệt hiện nay. Nhờ vậy kiểm chứng được đường đi trước khi gắn AI.
3. **Gắn AI vào `/api/score`** và thêm `/api/follow-up`.
4. **Thêm `/api/pronunciation`.**
5. **Chuyển cấu trúc thư mục** sang `frontend/` và `backend/` (xem mục 5).

### Lưu ý bảo mật
- Khóa API (AI, Azure) chỉ để trong biến môi trường của backend trên Netlify, **không** dùng tiền tố `NEXT_PUBLIC_`.
- Giới hạn số lần gọi mỗi người dùng mỗi phút, để một học sinh không đốt hết ngân sách.
- Bài nói của học sinh được gửi cho bên thứ ba: cần thông báo và có sự đồng ý của nhà trường.

## 5. Vì sao chưa di chuyển file

Tôi **chưa chuyển** code sang `frontend/` vì:
- Việc chuyển đổi đường dẫn của hàng chục file, `netlify.toml`, `tsconfig`, ESLint và mọi tài liệu. Nếu người còn lại đang sửa các file này trên một nhánh khác, hai bên sẽ xung đột rất nặng.
- Chưa có backend nào để tách ra, nên chuyển ngay chưa có lợi ích.

Thời điểm hợp lý: **sau khi nhánh `feature/update` được gộp vào `main`** và người kia đã kéo về, làm bước 5 trong một PR riêng chỉ chứa việc di chuyển (dùng `git mv` để giữ lịch sử). Khi đó cần đổi:
- `netlify.toml`: thêm `base = "frontend"`.
- Đường dẫn trong `docs/` và `package.json` scripts.
- (Tùy chọn) dùng npm workspaces để `frontend` và `backend` cùng import `shared/`.

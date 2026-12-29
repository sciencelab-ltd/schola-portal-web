# Kiến trúc frontend

Dành cho người viết code trong repo này. Đọc xong, bạn biết sửa màu ở đâu, một request đi tới container nào, và dữ liệu nào nằm lại trên máy học sinh.

Khung của ba phần, hai image và lint token đã có code và test. Chỗ ghi "Dự kiến" trong hình chưa có code. Tunnel và Access thuộc repo infra.

| Ký hiệu | Ý nghĩa |
| --- | --- |
| Thẻ vạch xanh dương | Code hoặc container của dự án |
| Thẻ vạch xanh ngọc | Nơi lưu dữ liệu |
| Thẻ vạch xám | Kết quả build ở trang 1, hạ tầng ở trang 2; viền đứt là dịch vụ bên ngoài |
| Khung viền đậm | Máy chủ của dự án |
| Mũi tên liền | Trang 1: được đưa vào. Trang 2 và 3: gọi trực tiếp |
| Mũi tên đứt | Chạy nền, người dùng không phải chờ |

Mũi tên xuất phát từ viền khung áp dụng cho mọi thứ trong khung.

## 1. Từ mã nguồn tới image

![Token đi qua UnoCSS và lint, dùng chung cho cms, app, admin; cms thành một image Node, app và admin gộp vào một image Nginx](previews/frontend-architecture-build.drawio.png)

*Trang "1. Từ mã nguồn tới image".*

**Màu chỉ có một nơi để sửa.** `shared/tokens.ts` giữ giá trị, `uno.config.ts` đổi chúng thành class như `bg-primary`. Lint đọc cùng danh sách đó, nên class gõ sai hay màu viết tay đều làm CI đỏ.

**React chỉ có trong `cms`,** vì trang soạn bài của EmDash cần. `app` và `admin` không cài React nên không thể lỡ import.

**`app` và `admin` build một lần rồi thành file tĩnh.** Hai phần nằm chung một image. Sửa giao diện không phải deploy lại `api` hay `cms`.

## 2. Đường đi của một request

![www tới cms; app và admin lấy file tĩnh từ web và gọi /api tới api; trang soạn bài và admin qua Cloudflare Access trước; api dự kiến gọi cms để tìm đề thi công khai](previews/frontend-architecture-request.drawio.png)

*Trang "2. Đường đi của một request".*

**`cloudflared` chia đường, không phải Nginx.** Host `app` và `admin` có hai đích: `/api/*` tới `api`, còn lại tới `web`. Request `/api` nào lọt vào Nginx là cấu hình sai, và nhận 404 dạng `application/problem+json`.

**Ảnh trong bài đi qua `cms`.** Trình duyệt không tới được cổng S3, nên cả tải lên lẫn xem ảnh đều qua `cms`. Khách cũng cần xem ảnh, vì vậy Access phải bỏ qua đường dẫn `/_emdash/api/media/file/*`.

**`cms` không đọc dữ liệu của `api`.** CMS có lỗi thì cũng không có đường vào lịch hay sổ điểm. Chiều ngược lại là dự kiến: `api` hỏi `cms` qua mạng Docker để tìm đề thi công khai, `cms` tìm không dấu và chỉ trả bài đã đăng. `api` không đọc thẳng database `schola_cms`.

## 3. Bên trong trình duyệt

![Trang app gồm HTML tĩnh, island Svelte, Nano Stores và hàm gọi API; máy học sinh giữ cache giao diện và lịch; sổ điểm chỉ gửi bản mã](previews/frontend-architecture-browser.drawio.png)

*Trang "3. Bên trong trình duyệt".*

**Hai kho trên máy có hai việc khác nhau.** Service worker chỉ giữ giao diện để `app` mở được khi mất mạng. Lịch là dữ liệu của một tài khoản, nên sẽ nằm trong IndexedDB, kèm giờ cập nhật (R6), và bị xóa khi đổi tài khoản (T06).

**Service worker không đụng vào `/api`.** Nếu nó cache lời gọi API, học sinh có thể thấy lịch cũ mà tưởng là mới, hoặc thấy dữ liệu của người dùng trước.

**Khóa sổ điểm không được ghi xuống máy.** Khóa chỉ nằm trong bộ nhớ và mất khi đóng trang. Server chỉ nhận bản mã. Phần mã hóa được vẽ kỹ hơn trong sơ đồ của repo api.

**Nano Stores chưa được cài.** Nó vào repo khi có trạng thái đầu tiên mà hai island cùng cần.

## Nguồn

- Bản chỉnh sửa được: [frontend-architecture.drawio](frontend-architecture.drawio)
- Lý do của từng quyết định, và mỗi thư mục chứa gì: [Architecture](../../architecture.md)
- Code của trang 1: [tokens.ts](../../../shared/tokens.ts), [uno.config.ts](../../../uno.config.ts), [lint/design-tokens.ts](../../../lint/design-tokens.ts), [Dockerfile](../../../Dockerfile)
- Code của trang 2: [nginx/default.conf](../../../nginx/default.conf), [adapter S3](../../../cms/src/adapters/s3.ts)
- Code của trang 3: [astro.config.ts của app](../../../app/astro.config.ts), [client.ts](../../../shared/api/client.ts)
- Mã R, T lấy từ đặc tả thí điểm OpenSchola tại LVC, phiên bản 2.0
- Icon: Fluent UI System Icons của Microsoft, giấy phép MIT, xem [fluent.LICENSE.txt](fluent.LICENSE.txt)

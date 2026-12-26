# Web tạo video AI Agnes

Web tĩnh, người dùng tự nhập key Agnes AI (lưu trong trình duyệt của họ), tạo video bằng
agnes-video-2.5-flash (miễn phí giới hạn thời gian), agnes-video-2.5 và agnes-video-3.0-preview (trả phí).

## Đẩy lên GitHub Pages
1. Tạo repo mới trên GitHub, đẩy toàn bộ thư mục này lên nhánh main.
2. Vào repo > Settings > Pages > Source: Deploy from a branch > Branch: main / (root) > Save.
3. Chờ 1-2 phút, web chạy tại https://<username>.github.io/<ten-repo>/
Lưu ý: muốn gắn quảng cáo nghiêm túc nên mua domain riêng trỏ về GitHub Pages để file ads.txt nằm ở gốc domain.

## Chạy local
- Windows: bấm đúp run_local.bat rồi mở http://localhost:8000
- Mac/Linux: chạy ./run_local.sh
Đừng mở trực tiếp file index.html bằng file:// vì trình duyệt sẽ chặn đọc thư mục prompts/.

## Gắn quảng cáo
1. Đăng ký AdSense (hoặc mạng khác), thêm trang web của bạn và chờ duyệt.
2. Điền adsenseClient và mã slot 3 vị trí (top/middle/bottom) trong assets/js/config.js.
3. Thay nội dung ads.txt bằng dòng mà mạng quảng cáo cấp.
Chưa điền thì web hiện ô trống "Vị trí quảng cáo".

## Thêm prompt mẫu
Thêm mục vào file trong prompts/ (dong-vat.json, phong-canh.json, truyen.json, san-pham.json),
mỗi mục gồm title, prompt, seconds, aspect_ratio, video (link mp4 mẫu).
Thêm file prompt mới thì khai báo thêm trong prompts/index.json.

## Cấu trúc
- index.html: trang chính
- assets/css/style.css, assets/js/app.js: giao diện và logic gọi API Agnes
- assets/js/config.js: cấu hình quảng cáo
- prompts/: thư viện prompt mẫu
- pages/: hướng dẫn lấy key, chính sách bảo mật
- ads.txt: xác thực quảng cáo

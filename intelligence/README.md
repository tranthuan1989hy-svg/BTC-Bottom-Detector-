# AI Intelligence Hub

Ứng dụng PWA đa lĩnh vực trong thư mục `/intelligence`. BTC Bottom Detector ở thư mục gốc được giữ nguyên.

## Tính năng
- Tra cứu tự do và phân loại chủ đề cơ bản.
- Tin tức từ GDELT DOC API, giới hạn truy vấn 7 ngày.
- Thông tin nền từ Wikipedia API.
- Ticker crypto công khai từ OKX với một số mã phổ biến.
- Lịch sử và danh sách theo dõi lưu trên trình duyệt.
- Đọc tóm tắt, tiêu đề tin và thông tin thị trường bằng Text-to-Speech tiếng Việt của thiết bị.
- Lệnh thoại tiếng Việt khi người dùng chủ động bật micro: đọc tin, tạm dừng, tiếp tục, dừng, tra cứu, đọc nhanh/chậm.
- Service worker cache phần vỏ ứng dụng để mở giao diện khi mất mạng; dữ liệu mới vẫn cần mạng.

## Cài trên Android
Mở trang qua HTTPS bằng Chrome, chọn menu ⋮ > Thêm vào màn hình chính / Cài đặt ứng dụng. Cần cấp quyền micro khi dùng lệnh thoại và chọn giọng Tiếng Việt trong cài đặt chuyển văn bản thành giọng nói của Android nếu chưa có.

## Giới hạn và an toàn
- Nhận dạng giọng nói tùy trình duyệt/thiết bị; không có từ đánh thức nền và không đảm bảo chạy khi màn hình khóa.
- Dùng micro cần người dùng chủ động bật. Khi đang đọc, hãy tắt nghe lệnh để tránh nhận nhầm tiếng phát ra từ loa.
- Không thao tác màn hình khi đang lái xe; thiết lập và bắt đầu phát trước khi khởi hành.
- Không có push notification khi ứng dụng đóng.
- Chưa tích hợp mô hình AI/LLM backend, dữ liệu giá cổ phiếu Việt Nam/quốc tế, on-chain trả phí, ETF flows, dữ liệu mạng xã hội riêng hay nguồn cần đăng nhập.
- Không đặt API key bí mật trong mã frontend. Kết quả tìm kiếm tự động cần được kiểm chứng từ nguồn gốc.

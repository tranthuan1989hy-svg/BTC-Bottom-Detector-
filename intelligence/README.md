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


## BTC Whale Radar (bản đầu)
- Mục BTC WHALE RADAR phát hiện giao dịch BTC lớn trong danh sách giao dịch mempool gần nhất của mempool.space (mặc định ngưỡng 100 BTC).
- Kiểm tra mỗi 60 giây khi người dùng bật radar và trang đang mở; có thể xin quyền thông báo trình duyệt.
- Hiển thị TXID, BTC và giá trị USD ước tính, thời điểm phát hiện, trạng thái chưa xác nhận và liên kết trình khám phá giao dịch.
- Đây chỉ là luồng mempool công khai, không phải toàn bộ giao dịch on-chain; giao dịch đã xác nhận và các giao dịch không nằm trong danh sách gần nhất có thể bị bỏ sót.
- Không nhận diện chủ ví, tuổi ví, ví ngủ đông, ví sàn hay ý định mua/bán. Không được suy diễn giao dịch lớn là cá voi bán hoặc tích lũy.
- Muốn có cảnh báo đáng tin cậy về ví lâu năm/cá voi đã gắn nhãn và dòng tiền sàn cần tích hợp nhà cung cấp on-chain có entity labels/API qua backend an toàn. Không nhúng API key bí mật vào frontend.
- Thông báo web chỉ hoạt động khi trình duyệt/ứng dụng còn được phép chạy; không bảo đảm cảnh báo khi PWA đóng, Android ngủ nền hoặc thiết bị tắt mạng.


## BTC Press Intelligence (bản đầu)
- Khi phân tích BTC, ứng dụng truy vấn GDELT trong cửa sổ 7 ngày với các nhóm chủ đề: ETF/dòng vốn, quy định/chính sách, an ninh/sự cố và kinh tế vĩ mô.
- Khử trùng lặp cơ bản theo tiêu đề, đếm số bài, số domain, nhóm tiêu đề theo từ khóa tích cực/tiêu cực/hỗn hợp/trung tính và hiển thị liên kết bài gốc.
- Ghép phần đọc báo chí cạnh tín hiệu nến OKX trên 5m, 15m, 1H, 4H, 1D và 1W và nhật ký kiểm chứng. Nhận định tổng hợp giải thích các trường hợp tin và giá đồng thuận hoặc trái chiều.
- Phân loại hiện tại chỉ dựa trên tiêu đề và từ khóa; chưa đọc toàn văn, chưa xác minh độc lập, có thể bỏ sót hoặc phân loại sai. Không biến số lượng tin thành xác suất tăng/giảm.
- GDELT là nguồn tổng hợp tin, không thay thế báo chí gốc. Người dùng cần mở bài gốc, kiểm tra ngày đăng, tác giả và đối chiếu nhiều nguồn.
- Bản này chưa phải mô hình AI/LLM và chưa có backtest định lượng cho điểm tin tức. Muốn nâng lên cần backend có mô hình phân loại tiếng Việt/Anh, lưu lịch sử tin + giá tại thời điểm xuất bản, đo phản ứng 1h/4h/24h và kiểm định ngoài mẫu.


## Bộ khung thời gian BTC (6 khung)
- 5m/15m: quan sát phản ứng giá và điểm vào ngắn hạn.
- 1H/4H: xác nhận nhịp đảo chiều ngắn và trung hạn.
- 1D/1W: bộ lọc xu hướng chính.
- Engine chỉ xác nhận đảo chiều khi 1H và 4H cùng có breakout có volume, đồng thời 1D/1W không phủ định. Điểm 0–100 là điểm quy tắc, không phải xác suất dự báo.
- Tất cả khung chỉ dùng nến đã đóng; dữ liệu thiếu không được thay bằng giá trị giả.

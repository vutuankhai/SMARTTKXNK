# SMARTXNK – HƯỚNG DẪN HOÀN THIỆN AUTH & PHÂN QUYỀN

## Những thay đổi trong gói này
- Đăng ký/đăng nhập Supabase Auth, bắt buộc xác minh email (theo cấu hình project).
- Tài khoản mới mặc định `user`; email `vutuankhai05@gmail.com` được gán `admin` bởi trigger database.
- User chỉ xem/sửa/xóa shipment có `owner_id` của mình.
- Admin xem và quản lý tất cả shipment, bao gồm shipment cũ `owner_id IS NULL`.
- `hs_policies` đọc công khai; chỉ Admin được ghi/xóa.
- Backend xác minh access token với Supabase Auth trước mọi thao tác shipment, AI và Admin.
- Admin có màn hình danh sách tài khoản và đổi role.

## A. Trước khi triển khai
1. Gói Free không có scheduled project backups. Bạn đã xuất `shipments` ra CSV; giữ file này an toàn. `hs_policies` hiện 0 dòng theo kiểm tra trước đó. Nên xuất thêm schema và tải bản backup code/GitHub hiện tại.
2. Không xóa dữ liệu `shipments`. Migration giữ các dòng hiện tại và để `owner_id = NULL`.
3. Đảm bảo project đã bật Email provider và Confirm email; Site URL/Redirect URL dùng `https://smarttkxnk.vercel.app`.

## B. Biến môi trường Vercel
Trong Project Settings > Environment Variables, cần có:
- `SUPABASE_URL` (đã có)
- `SUPABASE_SERVICE_ROLE_KEY` (đã có; chỉ server-side, tuyệt đối không đưa vào frontend)
- `SUPABASE_ANON_KEY` (lấy tại Supabase Project Settings > API Keys, publishable/anon key)
- `GEMINI_API_KEY` (đã có)

Sau khi thêm `SUPABASE_ANON_KEY`, redeploy preview trước. Không đặt service role key trong biến `NEXT_PUBLIC_` hoặc frontend.

## C. Migration database
1. Đầu tiên chạy `supabase_preflight_readonly.sql` (chỉ SELECT) và lưu kết quả.
2. Chỉ chạy `supabase_auth_migration.sql` khi đã có bản sao CSV và xác nhận đang ở đúng project `smartxnk-db`.
3. Migration là thay đổi Production: nó bỏ policy đọc công khai shipments. Chỉ thực hiện khi backend/frontend mới đã sẵn sàng deploy ngay sau đó, để tránh gián đoạn.
4. Migration không xóa shipment. Nó bỏ policy `Public read shipments`, thêm `owner_id`, bảng `user_roles`, trigger role và policy riêng tư.
5. Tài khoản email `vutuankhai05@gmail.com` nếu đã tồn tại sẽ được gán admin. Nếu chưa tồn tại, trigger sẽ gán admin khi tài khoản đó đăng ký.

## D. Deploy ứng dụng
1. Đưa toàn bộ nội dung gói này lên một branch riêng, ví dụ `feature/auth-private-shipments`.
2. Chờ Vercel Preview build thành công.
3. Test signup bằng email phụ: nhận email xác minh, xác minh, đăng nhập, tạo shipment.
4. Đăng nhập email Admin `vutuankhai05@gmail.com`, xác minh email, kiểm tra nhãn ADMIN và màn hình quản lý tài khoản.
5. Test bằng hai user A/B: A không được thấy/sửa/xóa shipment của B.
6. Test Admin xem được cả hai và shipment cũ.
7. Chỉ merge vào `main`/Production sau khi toàn bộ test đạt.

## E. Lưu ý dữ liệu cũ
Các shipment cũ có `owner_id = NULL`. Chúng chỉ xuất hiện với Admin; không tự gán cho user nào. Admin cần quyết định tiếp nhận/gán từng shipment cũ sau khi đăng nhập.

## Giới hạn cần biết
- Rate limit Gemini trong API hiện là bộ đếm trong bộ nhớ instance Vercel; đây là lớp giảm lạm dụng cơ bản, không thay thế rate limit dùng Redis/DB ở quy mô lớn.
- Tính năng xóa/vô hiệu hóa user Auth chưa được thêm; màn hình Admin hiện liệt kê tài khoản và đổi role.


## F. Lưu ý triển khai khẩn cấp
- Không chạy migration trước khi Vercel Preview đã build và có thể deploy ngay.
- Thứ tự khuyến nghị: tạo branch GitHub -> deploy Preview -> kiểm thử build -> chạy migration trong cửa sổ triển khai -> promote Preview/merge Production ngay.
- Nếu cần khôi phục tạm quyền đọc công khai shipments, `EMERGENCY_ROLLBACK_PUBLIC_READ.sql` có sẵn. Lệnh rollback này cố ý mở lại dữ liệu shipments công khai; chỉ dùng khẩn cấp và phải lập kế hoạch sửa lại.
- Sau migration, các shipment cũ có `owner_id IS NULL` chỉ Admin xem được. Không tự gán cho User.
- `hs_policies` đang trống theo kết quả SELECT của bạn; giao diện có thể hiển thị dữ liệu mẫu mặc định, không đồng nghĩa dữ liệu đó đã được lưu trên database.

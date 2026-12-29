---
name: manual-sang-testbed
description: Chuyển file Excel test case manual của QC thành file Excel testbed để AI agent chạy được bằng Playwright MCP. Dùng khi người dùng muốn chuyển, đổi hoặc tạo testbed từ test case manual.
---

# Chuyển Excel manual sang testbed

## Các bước

1. Đọc file manual: `node cong-cu/excel.mjs doc <file manual>`
2. Tách mỗi bước manual thành các hành động nhỏ. Mỗi dòng chỉ làm một việc.
3. Dùng Playwright MCP mở trang web để lấy đúng tên nút và tên ô nhập.
4. Gom dữ liệu test vào sheet DuLieu, trong bước chỉ ghi `{{ten_du_lieu}}`.
5. Ghi ra `testbed/testbed.json`, rồi chạy:
   `node cong-cu/excel.mjs tao testbed/testbed.json testbed/<ten>_Testbed.xlsx`
6. Nếu lệnh báo lỗi thì sửa JSON và chạy lại.

## Cấu trúc testbed

- **CauHinh**: Khoa, Gia_tri. Bắt buộc có `base_url`.
- **DuLieu**: Ten, Gia_tri.
- **CacBuoc**: TC_ID, Buoc, Hanh_dong, Doi_tuong, Du_lieu, Mong_doi.

Chỉ dùng các hành động: `mo_trang`, `nhap`, `bam`,
`kiem_tra_thay`, `kiem_tra_khong_thay`, `kiem_tra_gia_tri`.

## Quy tắc

- Giữ nguyên TC_ID. Không bỏ sót test case nào.
- Mỗi test case phải tự chạy được từ đầu và có ít nhất một bước kiểm tra.
- Kết quả mong đợi lấy từ file manual, KHÔNG lấy từ trang web.
- Chỗ nào manual ghi không rõ thì HỎI người dùng, không tự đoán.
- Xong thì liệt kê những chỗ QC cần xem lại.

---
name: chay-testbed
description: Chạy file Excel testbed trên trình duyệt bằng Playwright MCP rồi ghi báo cáo PASS, FAIL ra Excel. Dùng khi người dùng muốn chạy testbed hoặc chạy test tự động từ file testbed.
---

# Chạy testbed bằng Playwright MCP

## Các bước

1. Đọc testbed: `node cong-cu/excel.mjs doc <file testbed>`
2. Thay mỗi `{{ten}}` bằng giá trị trong sheet DuLieu hoặc CauHinh.
3. Với từng TC_ID, mở lại trang từ đầu rồi làm lần lượt từng dòng
   bằng công cụ của Playwright MCP. Không tự viết script để chạy thay.
4. Tới bước `kiem_tra_...` thì so sánh trang thật với cột Mong_doi.
5. Sai thì chụp màn hình vào `testbed/<TC_ID>.png`, đánh FAIL và chuyển sang test case tiếp theo.
6. Ghi kết quả ra `testbed/ketqua.json` là một mảng, mỗi test case một dòng:
   `{"TC_ID","Ket_qua","Buoc_loi","Mong_doi","Thuc_te","Anh"}`
7. Tạo báo cáo:
   `node cong-cu/excel.mjs ketqua <file testbed> testbed/ketqua.json testbed/BaoCao.xlsx`

## Quy tắc

- Ket_qua chỉ có: `PASS`, `FAIL`, `BLOCKED` (không chạy tới được bước kiểm tra).
- KHÔNG sửa Mong_doi cho khớp với trang web để được PASS.
- Chỉ mở địa chỉ `base_url` trong testbed.
- Cuối cùng tóm tắt số PASS, FAIL và lý do từng FAIL.

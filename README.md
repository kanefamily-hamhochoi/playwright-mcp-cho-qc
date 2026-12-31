# Từ Excel manual đến test tự động với GitHub Copilot và Playwright MCP

Dành cho QC manual chưa biết gì về AI. Trang web và dữ liệu đều là giả.

**Tải về:** bấm [playwright-mcp-cho-qc.zip](https://github.com/kanefamily-hamhochoi/playwright-mcp-cho-qc/releases/latest/download/playwright-mcp-cho-qc.zip), không cần đăng nhập.

**Mọi lệnh và nội dung cần dán đều có sẵn trong file này**, bạn không cần mở file nào khác để chép.

- Chép phần nằm **trong khung**, không chép chữ bên ngoài.
- Phím tắt ghi theo máy Mac. Máy Windows thì thay `Cmd` bằng `Ctrl`.
- Làm lần lượt. Mỗi bước có dòng **Đúng khi**: thấy đúng như vậy mới sang bước sau.

## Mới nhận bộ này? Chọn một trong hai cách

**Cách A: chạy thử ngay, không cần Copilot.** Máy cần có Node.js 20.11 trở lên (xem bước 1) và Google Chrome.

1. Giải nén file zip, rồi mở thư mục `bo-thuc-hanh` bằng VS Code.
2. Bấm **Terminal > New Terminal**, chạy lần lượt:

````bash
npm ci
````

````bash
npx playwright test
````

**Đúng khi:** thấy `4 PASS, 1 FAIL`. TC05 FAIL là lỗi cố ý của bài tập. Xem tiếp bước 9 và 10.

**Cách B: thực hành từng bước với Copilot.** Làm từ bước 1. Bộ này đã có sẵn kết quả của bước 4, 6 và 7. Muốn tự làm lại từ đầu thì xóa trong `bo-thuc-hanh`:

- file `.mcp.json`
- thư mục `.github`
- hai file `testbed/testbed.json` và `testbed/ShopVui_Testbed.xlsx`

Không xóa các file khác.

## Các bước

| Bước | Việc cần làm |
| --- | --- |
| 1 | Cài Node.js và VS Code |
| 2 | Đăng nhập GitHub Copilot |
| 3 | Mở bộ thực hành, bật trang web giả |
| 4 | Gắn Playwright MCP |
| 5 | Xem file Excel manual |
| 6 | Tạo 2 skill |
| 7 | Chuyển Excel manual sang testbed |
| 8 | Cho Copilot chạy test |
| 9 | Đọc báo cáo |
| 10 | Chạy lại không tốn credit Copilot |
| 11 | Tự chạy mỗi ngày trên Azure DevOps |
| 12 | Tự chạy mỗi ngày trên Jenkins (kể cả Jenkins trên AWS EC2) |
| 13 | Tự chạy mỗi ngày trên AWS CodeBuild |

Bước 11, 12 và 13 là ba lựa chọn, chỉ cần làm **một**. Chưa có Jenkins mà dùng AWS thì chọn bước 13, vì không phải quản lý máy chủ.

---

## Bước 1: Cài Node.js và VS Code

1. Vào https://nodejs.org, tải bản **LTS**, mở file vừa tải và cài đặt.
2. Vào https://code.visualstudio.com, tải và cài VS Code.
3. Mở VS Code, bấm menu **Terminal > New Terminal**.
4. Dán lệnh này rồi nhấn Enter:

````bash
node -v
````

**Đúng khi:** hiện số phiên bản từ 20 trở lên, ví dụ `v24.1.0`.

---

## Bước 2: Đăng nhập GitHub Copilot

1. Chưa có tài khoản GitHub thì vào https://github.com, bấm **Sign up** và làm theo hướng dẫn.
2. Trong VS Code, bấm **Sign In** ở góc trên bên phải, chọn **Continue with GitHub**.
3. Trình duyệt mở ra, bấm **Authorize**, rồi quay lại VS Code.
4. Nếu vừa đăng ký Copilot lần đầu: tắt hẳn VS Code bằng `Cmd + Q` rồi mở lại.

**Đúng khi:** bấm biểu tượng Copilot ở thanh dưới cùng thì thấy tên gói, ví dụ **Copilot Free**.

> Dùng máy công ty thì hỏi quản lý xem có được dùng Copilot không.

---

## Bước 3: Mở bộ thực hành, bật trang web giả

1. Trong VS Code, bấm **File > Open Folder**, chọn đúng thư mục `bo-thuc-hanh` (không chọn thư mục cha).
2. Nếu được hỏi, bấm **Yes, I trust the authors**.
3. Bấm **Terminal > New Terminal**, dán lệnh này rồi nhấn Enter:

````bash
node web-demo/server.mjs
````

4. **Cứ để cửa sổ Terminal đó mở** trong suốt buổi thực hành.
5. Mở trình duyệt, vào địa chỉ:

````
http://localhost:3000
````

**Đúng khi:** thấy trang ShopVui.

| Thông báo | Cách xử lý |
| --- | --- |
| `Cannot find module ... server.mjs` | Terminal đứng sai thư mục. Bấm chuột phải vào thư mục `web-demo`, chọn **Open in Integrated Terminal**, rồi chạy `node server.mjs` |
| `Cổng 3000 đang được dùng` | Thường là trang web đã chạy sẵn. Mở http://localhost:3000 xem thử, thấy ShopVui thì làm tiếp |

---

## Bước 4: Gắn Playwright MCP

Playwright MCP là "đôi tay" để Copilot tự mở và bấm trình duyệt.

### 4A. Tạo file cấu hình

1. Bấm vào **khoảng trống bên dưới danh sách file** ở cột trái, để file mới không rơi vào thư mục con.
2. Bấm biểu tượng **New File** ở đầu danh sách, dán tên này rồi nhấn Enter:

````
.mcp.json
````

3. Dán nội dung này vào file vừa mở:

````json
{
  "mcpServers": {
    "playwright": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"],
      "tools": ["*"]
    }
  }
}
````

4. Nhấn `Cmd + S` để lưu.

**Đúng khi:** `.mcp.json` nằm ngang hàng với `testcases` và `web-demo`.

### 4B. Thử xem đã chạy chưa

1. Mở khung **Chat** của Copilot, bấm **+** để mở chat mới.
2. Dán câu này rồi gửi:

````
Dùng Playwright MCP mở http://localhost:3000 và cho tôi biết trang có những nút nào.
````

3. Copilot xin phép dùng công cụ: đọc qua, đúng thì bấm **Allow**.

**Đúng khi:** một trình duyệt tự mở trang ShopVui và Copilot kể tên các nút.

---

## Bước 5: Xem file Excel manual

Mở `testcases/ShopVui_Manual.xlsx` bằng Excel. File có 5 test case, và có ba chỗ máy khó hiểu:

- Một ô chứa nhiều bước.
- Dữ liệu test nằm chung một ô.
- Câu "đã đăng nhập" không nói rõ phải làm gì.

**Testbed** là file Excel viết lại cho máy: mỗi dòng một hành động, dữ liệu để ở sheet riêng. Bạn không phải tự viết, Copilot sẽ làm ở bước 7.

---

## Bước 6: Tạo 2 skill

Skill là "tờ hướng dẫn công việc" cho Copilot. Mỗi skill là một file tên `SKILL.md`.

### 6A. Skill thứ nhất: chuyển Excel sang testbed

1. Bấm vào **khoảng trống bên dưới danh sách file**, bấm **New File**.
2. Dán nguyên dòng này làm tên file rồi nhấn Enter. VS Code tự tạo các thư mục:

````
.github/skills/manual-sang-testbed/SKILL.md
````

3. Dán toàn bộ nội dung này vào file, rồi nhấn `Cmd + S`:

````markdown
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
````

### 6B. Skill thứ hai: chạy testbed

1. Lại bấm vào khoảng trống bên dưới danh sách file, bấm **New File**.
2. Dán tên file rồi nhấn Enter:

````
.github/skills/chay-testbed/SKILL.md
````

3. Dán toàn bộ nội dung này vào file, rồi nhấn `Cmd + S`:

````markdown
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
````

**Đúng khi:** mở chat mới, gõ `/` thì thấy `manual-sang-testbed` và `chay-testbed`.

> Trong video, skill được tạo bằng menu **Chat: Open Customizations > Skills**. Hai cách cho ra cùng một file, cách ở đây ít bước hơn.

---

## Bước 7: Chuyển Excel manual sang testbed

1. Bấm **+** ở khung Chat để mở chat mới.
2. Dán câu này rồi gửi:

````
/manual-sang-testbed Chuyển file testcases/ShopVui_Manual.xlsx sang testbed. Chỗ nào chưa rõ thì hỏi tôi.
````

3. Copilot xin phép chạy lệnh: đọc qua, đúng thì bấm **Allow**.
4. Copilot có thể hỏi TC05 dùng tài khoản nào. Trả lời:

````
Có, TC05 dùng tài khoản của TC01.
````

5. Mở `testbed/ShopVui_Testbed.xlsx` bằng Excel và soát bốn thứ:
   - Đủ 5 mã test case, từ TC01 đến TC05.
   - Dữ liệu test đúng với file manual.
   - Cột **Mong_doi** khớp với file manual.
   - Cột **Doi_tuong** ở bước `nhap` và `bam` ghi đúng chữ hiện trên trang lúc đó. Ví dụ sau khi thêm Balo thì nút tên là `Giỏ hàng (1)`, không phải `Giỏ hàng`. Bước 10 cần điều này.

**Đúng khi:** có file `testbed/ShopVui_Testbed.xlsx` và bốn thứ trên đều đúng. Nếu Copilot đặt tên file khác, hãy sửa tên trong câu lệnh ở bước 8 cho khớp.

---

## Bước 8: Cho Copilot chạy test

1. Kiểm tra trang http://localhost:3000 vẫn mở được.
2. Bấm **+** ở khung Chat để mở chat mới.
3. Dán câu này rồi gửi:

````
/chay-testbed Chạy file testbed/ShopVui_Testbed.xlsx và ghi báo cáo ra testbed/BaoCao.xlsx
````

4. Copilot sẽ xin phép nhiều lần. Để khỏi bấm mãi, bấm mũi tên cạnh nút **Allow**, chọn **Allow in this Session**. Chỉ làm vậy với trang web thử nghiệm.
5. Bỏ tay khỏi chuột và chờ Copilot chạy hết 5 test case.

**Đúng khi:** có file `testbed/BaoCao.xlsx`.

---

## Bước 9: Đọc báo cáo

Mở `testbed/BaoCao.xlsx` bằng Excel. Kết quả đúng là **4 PASS, 1 FAIL**:

| Test case | Kết quả |
| --- | --- |
| TC01 đến TC04 | PASS |
| TC05 | FAIL: mong đợi 450.000 đ, thực tế 490.000 đ |

TC05 FAIL là đúng ý đồ: trang web giả được cài lỗi sẵn, mã giảm 10% nhưng chỉ trừ 10.000 đ.

FAIL có thể do web sai, cũng có thể do testbed viết sai. Hãy thử lại bằng tay một lần trước khi báo lỗi.

---

## Bước 10: Chạy lại không tốn credit Copilot

Bước 8 dùng Copilot nên mỗi lần chạy đều tốn credit. Khi testbed đã đúng, hãy chạy bằng Playwright Test. Nó đọc thẳng file Excel và không dùng AI.

1. Mở Terminal trong thư mục `bo-thuc-hanh`. Dòng nhắc phải có chữ `bo-thuc-hanh`; không có thì bấm **File > Open Folder** và chọn lại thư mục. Lần đầu tiên, chạy lệnh cài đặt (máy cần có Google Chrome):

````bash
npm ci
````

2. Đóng `testbed/BaoCao.xlsx` nếu đang mở, rồi chạy:

````bash
npx playwright test
````

**Đúng khi:** thấy `4 PASS, 1 FAIL`, và `testbed/BaoCao.xlsx` được ghi lại. Ảnh lúc lỗi là `testbed/TC05.png`. Web demo tự bật nếu chưa chạy.

| Việc | Lệnh |
| --- | --- |
| Chỉ chạy một test case (không ghi đè báo cáo Excel) | `npx playwright test -g TC05` |
| Xem trình duyệt chạy | `npx playwright test --headed` |
| Mở báo cáo HTML | `npx playwright show-report` |
| Chạy file testbed khác (Windows PowerShell) | `$env:TESTBED="testbed/TEN_FILE_Testbed.xlsx"; npx playwright test` |
| Chạy file testbed khác (Mac) | `TESTBED="testbed/TEN_FILE_Testbed.xlsx" npx playwright test` |

Xem báo cáo HTML xong thì nhấn `Ctrl + C` trong Terminal để tắt (máy Mac cũng là `Ctrl + C`).

Trên Windows, PowerShell nhớ tên file này cho đến khi bạn đóng Terminal. Muốn chạy lại file cũ thì mở Terminal mới.

### Sửa testbed

Đổi dữ liệu, đổi bước hoặc thêm test case thì chỉ cần sửa file Excel testbed, lưu lại rồi chạy.

- **Doi_tuong** phải ghi đúng chữ hiện trên trang, ví dụ `Đăng nhập`. Có thể thêm `ô`, `nút`, `tiêu đề` ở đầu.
- **Mong_doi** ở bước `kiem_tra_thay` phải ghi đủ nguyên câu hiện trên trang.
- `kiem_tra_khong_thay` nên đặt sau một bước `kiem_tra_thay`, để chắc trang đã cập nhật.
- Hai nút trùng tên thì máy không tự chọn, test case đó thành BLOCKED.

**FAIL** là trang khác với mong đợi. **BLOCKED** là máy chưa kiểm tra được, thường do testbed ghi sai chữ.

### Mật khẩu của dự án thật

Không ghi mật khẩu vào Excel. Trong sheet DuLieu, ghi `env:QC_MAT_KHAU` ở cột Gia_tri, rồi đặt biến trước khi chạy. Thay `mat-khau-test` bằng mật khẩu test và giữ nguyên dấu nháy đơn.

Windows PowerShell:

````powershell
$env:QC_MAT_KHAU='mat-khau-test'; npx playwright test
````

Mac:

````bash
QC_MAT_KHAU='mat-khau-test' npx playwright test
````

Dữ liệu `env:` chỉ dùng được ở bước `nhap`, và không bị ghi vào báo cáo.

Muốn thử với ShopVui thì dùng mật khẩu giả `Demo@123`; kết quả vẫn là `4 PASS, 1 FAIL`. Thử xong, đổi ô Gia_tri về lại `Demo@123` trước khi sang bước 11, vì Azure chưa có mật khẩu đó.

---

## Bước 11: Tự chạy mỗi ngày trên Azure DevOps

File `azure-pipelines.yml` đã đặt lịch 7:00 sáng giờ Việt Nam, trên nhánh `main`. Hãy làm bước 10 trước, chạy được trên máy mình rồi mới làm bước này.

- **Repo** là tủ hồ sơ trên mạng, nơi cất bộ testbed.
- **Pipeline** là danh sách việc máy phải làm: cài đặt, chạy test, cất báo cáo. Danh sách này có sẵn trong `azure-pipelines.yml`.

### 11A. Tạo repo trống

Bạn cần một project Azure DevOps của công ty. Chưa có thì nhờ quản lý cấp quyền.

1. Mở https://dev.azure.com, đăng nhập tài khoản công ty rồi bấm vào project của bạn.
2. Bấm **Repos** ở cột bên trái.
3. Bấm tên repo ở phía trên trang, chọn **New repository**.
4. Ở ô tên, dán:

````
shopvui-testbed
````

5. **Bỏ dấu chọn README.** Repo phải trống thì bước sau mới đưa file lên được.
6. Bấm **Create**, rồi chép địa chỉ `https://...` hiện trên trang.

**Đúng khi:** trang báo repo đang trống và có địa chỉ để chép.

### 11B. Đưa bộ testbed lên repo

Các lệnh `git` dưới đây giống nhau trên Mac và Windows. Dán từng lệnh một.

1. Trong VS Code, mở đúng thư mục `bo-thuc-hanh`, bấm **Terminal > New Terminal**, rồi xem máy đã có Git chưa:

````bash
git --version
````

Chưa hiện số phiên bản thì cài Git, sau đó tắt hẳn VS Code rồi mở lại:

| Máy | Cách cài |
| --- | --- |
| Windows | Tải ở https://git-scm.com/downloads, mở file vừa tải và cài với các lựa chọn có sẵn |
| Mac | Chạy lệnh `xcode-select --install`, bấm **Install** ở cửa sổ hiện ra và đợi cài xong |

Riêng máy Mac, cài thêm [Git Credential Manager](https://github.com/git-ecosystem/git-credential-manager/releases/latest) (chọn file đuôi `.pkg`) để đăng nhập Azure DevOps bằng trình duyệt. Bản Git cho Windows đã có sẵn phần này.

2. Lần đầu dùng Git trên máy này thì khai báo tên và email. Thay phần viết HOA:

````bash
git config --global user.name "TEN CUA BAN"
````

````bash
git config --global user.email "EMAIL_CONG_TY"
````

3. Gom toàn bộ file thành một gói:

````bash
git init -b main
````

````bash
git add .
````

````bash
git commit -m "Bo testbed ShopVui"
````

Windows có thể hiện cảnh báo `LF will be replaced by CRLF`. Bỏ qua được, đây không phải lỗi.

4. Nối tới repo. Thay `DIA_CHI_REPO` bằng địa chỉ đã chép ở bước 11A:

````bash
git remote add origin DIA_CHI_REPO
````

5. Đưa lên nhánh `main`. Nếu trình duyệt mở ra hỏi, hãy đăng nhập tài khoản công ty:

````bash
git push -u origin main
````

6. Mở lại trang **Repos** trên Azure DevOps và tải lại trang.

**Đúng khi:** thấy các file trên trang, và `azure-pipelines.yml` nằm **ngay ngoài cùng**, không nằm trong thư mục con `bo-thuc-hanh`.

### 11C. Tạo pipeline và chạy thử

1. Bấm **Pipelines** ở cột bên trái, rồi bấm **New pipeline**. Project chưa có pipeline nào thì nút có thể tên là **Create Pipeline**.
2. Chọn **Azure Repos Git**, rồi chọn repo `shopvui-testbed`.
3. Chọn **Existing Azure Pipelines YAML file**.
4. Ở ô **Path**, chọn `/azure-pipelines.yml`, rồi bấm **Continue**.
5. Bấm **Run** để chạy thử và đợi vài phút.
6. Xem kết quả ở tab **Tests**. Danh sách có thể chỉ hiện test case lỗi; muốn thấy đủ thì bỏ bộ lọc.
7. Ở tab **Summary**, bấm vào mục artifact (chữ `published`) để tải `bao-cao-excel` (có `BaoCao.xlsx` và ảnh lỗi) và `bao-cao-html`.

**Đúng khi:** tab **Tests** ghi tổng cộng 5 test case, 4 đạt, 1 lỗi. Pipeline demo **báo đỏ** vì TC05 là lỗi cố ý.

Muốn chắc là lịch đã nhận: mở pipeline, bấm dấu ba chấm ở góc trên bên phải, chọn **Scheduled runs** để xem các lần chạy sắp tới.

### 11D. Đưa bản mới lên sau khi sửa

Azure chạy bản trên repo, **không phải bản trên máy bạn**. Mỗi lần sửa testbed hoặc đổi giờ chạy, hãy lưu file, chạy thử trên máy như bước 10, rồi dán lần lượt ba lệnh này trong thư mục `bo-thuc-hanh`:

````bash
git add .
````

````bash
git commit -m "Cap nhat testbed"
````

````bash
git push
````

**Đúng khi:** mở file vừa sửa trên trang **Repos** thì thấy ngày giờ cập nhật mới. Lần chạy sau sẽ dùng bản này; muốn chạy ngay thì mở pipeline và bấm **Run pipeline**.

> Lệnh `git commit` báo `nothing to commit` nghĩa là chưa có gì thay đổi. Hãy xem đã lưu file trong Excel hoặc VS Code chưa.

### 11E. Đổi giờ chạy

1. Mở `azure-pipelines.yml`, tìm dòng này:

````yaml
  - cron: '0 0 * * *' # giờ UTC, tức 7:00 sáng giờ Việt Nam
````

2. Số thứ nhất là phút, số thứ hai là giờ. Giờ cần ghi là giờ Việt Nam trừ 7; ra số âm thì cộng thêm 24.

| Muốn chạy lúc (giờ Việt Nam) | Ghi |
| --- | --- |
| 7:00 | `'0 0 * * *'` |
| 9:00 | `'0 2 * * *'` |
| 6:00 | `'0 23 * * *'` |

3. Lưu file, rồi đưa bản mới lên bằng ba lệnh ở bước 11D.

**Đúng khi:** mục **Scheduled runs** hiện giờ mới.

### 11F. Cất mật khẩu trong Azure

Chỉ cần khi testbed dùng `env:QC_MAT_KHAU` như ở bước 10.

1. Mở pipeline, bấm **Edit**, rồi bấm **Variables > New variable**.
2. Ô **Name** ghi `QC_MAT_KHAU`, ô **Value** nhập mật khẩu test.
3. Đánh dấu **Keep this value secret**, bấm **OK**, rồi bấm **Save**.
4. Trong `azure-pipelines.yml`, ở việc `Chạy testbed`, sửa phần `env:` thành đúng như sau. Xóa cả dấu `#` và một khoảng trắng ngay sau nó, để `env:` thẳng cột với `displayName`:

````yaml
    env:
      QC_MAT_KHAU: $(QC_MAT_KHAU)
````

5. Đưa bản mới lên bằng ba lệnh ở bước 11D, rồi bấm **Run pipeline**.

**Đúng khi:** lần chạy không báo `chưa đặt biến môi trường QC_MAT_KHAU`.

### Lỗi hay gặp ở bước 11

| Hiện tượng | Cách xử lý |
| --- | --- |
| `Author identity unknown` | Làm mục 2 của bước 11B, rồi chạy lại lệnh `git commit` |
| `remote origin already exists` | Chạy `git remote set-url origin DIA_CHI_REPO` với địa chỉ đúng |
| `git push` bị `rejected` ở lần đầu | Repo chưa trống, thường do còn README. Tạo repo mới và bỏ dấu chọn README |
| `git push` hỏi mật khẩu trong Terminal, hoặc báo `Authentication failed` | Mật khẩu công ty không dùng được ở đây. Cài Git Credential Manager như mục 1 của bước 11B, mở Terminal mới rồi chạy lại |
| `No hosted parallelism` | Tổ chức chưa được cấp máy chạy, hãy nhờ quản trị viên Azure DevOps |
| Không mở được web nội bộ | Máy của Microsoft không vào được mạng công ty. Hãy nhờ quản trị viên cấp self-hosted agent rồi sửa phần `pool` |
| Đến giờ mà không chạy | Xem **Scheduled runs**. Nếu trống, kiểm tra `azure-pipelines.yml` đã có trên nhánh `main` chưa |

---

## Bước 12: Tự chạy mỗi ngày trên Jenkins

File `Jenkinsfile` đã đặt lịch 7:00 sáng giờ Việt Nam. Cách làm giống nhau dù Jenkins nằm ở công ty hay trên AWS EC2.

### 12A. Chuẩn bị máy chạy

Phần này nên nhờ người quản trị Jenkins. Máy chạy (agent) cần có Git, Node.js 20.11 trở lên và Google Chrome. Với Ubuntu x86, ví dụ trên EC2:

````bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y git nodejs
wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt-get install -y ./google-chrome-stable_current_amd64.deb
````

Máy Windows thì cài Chrome cho **mọi người dùng**, không cài riêng cho một tài khoản, để Jenkins tìm thấy.

Jenkins cần có các plugin **Pipeline**, **Git** và **JUnit**.

### 12B. Tạo job

1. Đưa **nội dung bên trong** `bo-thuc-hanh` lên một repo Git, nhánh `main`. `Jenkinsfile` phải nằm ngay ngoài cùng.
2. Trong Jenkins, bấm **New Item**, đặt tên, chọn **Pipeline**, bấm **OK**.
3. Ở phần **Pipeline**, chọn **Pipeline script from SCM**, rồi chọn **Git**.
4. Điền địa chỉ repo, chọn credential nếu repo riêng tư, và sửa **Branch Specifier** thành `*/main`.
5. **Script Path** để là `Jenkinsfile`, rồi bấm **Save**.
6. Bấm **Build Now**. Phải chạy tay lần đầu thì Jenkins mới đọc được lịch trong file.

**Đúng khi:** lần chạy có mục **Test Result** với 5 test case, và tải được `BaoCao.xlsx` ở **Build Artifacts**. Job demo **báo đỏ** vì TC05 là lỗi cố ý.

- **Đổi giờ chạy:** sửa dòng `0 7 * * *` trong `Jenkinsfile`, tức phút 0, giờ 7. Đưa lên repo rồi bấm **Build Now** một lần.
- **Mật khẩu:** vào **Manage Jenkins > Credentials**, thêm loại **Secret text** với ID `qc-mat-khau`. Sau đó bỏ dấu `//` ở phần `environment` trong `Jenkinsfile`.
- **Báo cáo HTML:** tải cả thư mục `playwright-report` về máy rồi mở `index.html`. Mở thẳng trong Jenkins có thể ra trang trắng vì Jenkins chặn script.
- **EC2 bị tắt ban đêm:** Jenkins không chạy được lịch khi máy đang tắt. Máy phải bật trước 7:00.

---

## Bước 13: Tự chạy mỗi ngày trên AWS CodeBuild

CodeBuild tự tạo máy khi chạy và xóa khi xong. AWS tính phí theo phút chạy, không liên quan đến credit Copilot. Bạn cần tài khoản AWS có quyền tạo CodeBuild project, IAM role và S3 bucket.

### 13A. Tạo project

1. Đưa **nội dung bên trong** `bo-thuc-hanh` lên một repo Git mà CodeBuild kết nối được, ví dụ GitHub, nhánh `main`. `buildspec.yml` phải nằm ngay ngoài cùng.
2. Tạo một S3 bucket **không công khai** để chứa báo cáo.
3. Mở **CodeBuild > Build projects > Create project** và điền:

| Mục | Chọn |
| --- | --- |
| Source | Repo của bạn, nhánh `main` |
| Environment image | Managed image, compute **EC2** (không chọn Lambda) |
| Operating system, Image | Ubuntu, `aws/codebuild/standard:7.0` |
| Service role | New service role |
| Buildspec | Use a buildspec file |
| Artifacts | Amazon S3, bucket vừa tạo |
| Namespace type | **Build ID**, để báo cáo hôm sau không ghi đè hôm trước |
| Artifacts packaging | Zip |

4. Bấm **Create build project**, rồi **Start build** để chạy thử.

**Đúng khi:** tab **Reports** có 5 test case, và S3 có file zip chứa `BaoCao.xlsx`, ảnh lỗi, báo cáo HTML. Lần chạy demo hiện **Failed** vì TC05 là lỗi cố ý.

### 13B. Đặt lịch

1. Mở project, chọn tab **Build triggers**, bấm **Create trigger**.
2. Đặt tên, chọn **Frequency** là **Daily**, **Start hour** là `0`, **Start minute** là `0`.
3. Bấm lưu trigger.

Giờ này tính theo UTC, nên `0` giờ là 7:00 sáng giờ Việt Nam. Muốn giờ khác thì lấy giờ Việt Nam trừ 7.

- **Mật khẩu:** vào **Systems Manager > Parameter Store**, tạo tham số `/testbed/qc-mat-khau` loại **SecureString**. Cấp cho service role của project quyền `ssm:GetParameters` với tham số đó, rồi bỏ dấu `#` ở phần `env:` trong `buildspec.yml`.
- **Web nội bộ:** nhờ quản trị viên AWS gắn project vào VPC có đường tới web đó. VPC cũng cần ra được internet để `npm ci` tải thư viện.
- **Muốn nhận email khi có lỗi:** trong project, tạo **Notification rule** cho sự kiện build **Failed**.

---

## Khi gặp trục trặc

| Hiện tượng | Cách xử lý |
| --- | --- |
| `npm.ps1 cannot be loaded because running scripts is disabled` | Windows đang chặn script PowerShell. Dùng `npm.cmd ci` và `npx.cmd playwright test` thay cho `npm ci` và `npx playwright test` |
| `npm ci` hoặc `npx` báo không tìm thấy `package.json` | Terminal đang đứng sai thư mục. Bấm **File > Open Folder**, chọn `bo-thuc-hanh`, rồi mở Terminal mới |
| `Chromium distribution 'chrome' is not found` | Máy chưa có Google Chrome. Cài từ https://www.google.com/chrome rồi chạy lại |
| `KHÔNG GHI ĐƯỢC testbed/BaoCao.xlsx` | Đóng file này trong Excel rồi chạy lại |
| `Không tìm thấy "..." trên trang` | Sửa cột Doi_tuong trong testbed cho đúng chữ hiện trên trang |
| `The selected model is not available in this session` | Nhấn `Cmd + Q` tắt hẳn VS Code, mở lại, đợi khoảng 30 giây rồi mở chat mới. Vẫn lỗi thì vào https://github.com/settings/copilot xem gói Copilot đã kích hoạt chưa |
| Copilot nói không có Playwright | Xem `.mcp.json` có đúng tên và nằm ngay trong `bo-thuc-hanh` không, rồi mở lại VS Code |
| `.mcp.json file must contain a valid JSON object` | File trống hoặc dán thiếu. Xóa hết nội dung, dán lại ở bước 4A và lưu |
| Gõ `/` không thấy skill | Tên thư mục và dòng `name:` trong `SKILL.md` phải giống hệt nhau |
| Copilot không mở được trang web | Terminal chạy web demo đã bị tắt. Làm lại bước 3 |

Bị kẹt thì so với thư mục `bo-hoan-chinh/`, trong đó là kết quả đã làm xong.

---

## Dùng cho dự án của bạn

1. Chép file Excel manual của bạn vào thư mục `testcases/`. File phải là `.xlsx`; file `.xls` cũ thì mở bằng Excel rồi lưu lại dạng `.xlsx`.
2. Mở chat mới, dán câu này, thay **TEN_FILE** và địa chỉ web rồi gửi:

````
/manual-sang-testbed Chuyển file testcases/TEN_FILE.xlsx sang testbed. Trang web cần test là https://dia-chi-web-test. Chỗ nào chưa rõ thì hỏi tôi.
````

3. Soát testbed, rồi mở chat mới và gửi:

````
/chay-testbed Chạy file testbed/TEN_FILE_Testbed.xlsx và ghi báo cáo ra testbed/BaoCao.xlsx
````

**Đừng đưa cho AI:** mật khẩu thật, dữ liệu khách hàng, và trang web đang có người dùng thật.

---

## Ghi chú

- Nhiều video cũ dạy tạo `.vscode/mcp.json`. Theo tài liệu VS Code, cách đó thuộc chế độ Local, sẽ bị gỡ vào tháng 2/2027. Bộ này dùng `.mcp.json` theo cách mới.
- AI có thể trả lời hơi khác mỗi lần, nên luôn soát testbed trước khi chạy.
- Tài liệu này đi kèm video trên kênh YouTube [Kỹ Sư Cầu Nối Nhật Việt](https://www.youtube.com/@kysucaunoinhatviet).

// Đạt khi testbed/BaoCao.xlsx có đúng các test case được liệt kê, tất cả PASS, riêng TC05 FAIL đúng lỗi cố ý.
// Chạy trong bo-thuc-hanh: node ../.github/kiem-tra/kiem-ket-qua.mjs <success|failure> <TC_ID>...
// Tham số đầu là kết quả của lệnh "npx playwright test" ngay trước đó.
import { deepStrictEqual } from 'node:assert';
import { rmSync } from 'node:fs';
import { docXlsx } from '../../bo-thuc-hanh/cong-cu/excel.mjs';

const [lenh, ...ids] = process.argv.slice(2);
const BAO_CAO = 'testbed/BaoCao.xlsx';
const LOI_CO_Y = { Ket_qua: 'FAIL', Buoc_loi: '9', Mong_doi: '450.000 đ', Thuc_te: '490.000 đ', Anh: 'testbed/TC05.png' };
const DAT = { Ket_qua: 'PASS', Buoc_loi: '', Mong_doi: '', Thuc_te: '', Anh: '' };

try {
  const thucTe = docXlsx(BAO_CAO).KetQua;
  console.table(thucTe);
  deepStrictEqual(thucTe, ids.map(id => ({ TC_ID: id, ...(id === 'TC05' ? LOI_CO_Y : DAT) })));
  // TC05 FAIL thì lệnh phải báo lỗi, nếu không thì Azure DevOps, Jenkins và CodeBuild sẽ báo xanh nhầm.
  deepStrictEqual(lenh, 'failure', `Lệnh "npx playwright test" phải báo lỗi vì TC05 FAIL, nhưng lại là "${lenh}"`);
} catch (e) {
  console.error(`KHÔNG ĐẠT. ${e.message}`);
  process.exit(1);
}
rmSync(BAO_CAO); // để lần kiểm sau không đọc nhầm báo cáo cũ
console.log(`ĐẠT: ${ids.length - 1} PASS, chỉ TC05 FAIL đúng lỗi cố ý.`);

// Tạo một test cho mỗi TC_ID trong testbed Excel. Muốn đổi test case thì sửa Excel, không sửa file này.
import { test } from '@playwright/test';
import { docTestbed, fileTestbed, chayBuoc, choCanChe } from '../cong-cu/bo-chay.mjs';

for (const { id, buoc } of docTestbed(fileTestbed()).testCases) {
  test(id, async ({ page }, testInfo) => {
    test.setTimeout(30_000 * (buoc.length + 1));
    const biMat = buoc.filter(b => b.biMat).map(b => b.duLieu);
    const che = s => biMat.reduce((kq, x) => kq.replaceAll(x, '***'), s);
    for (const b of buoc) {
      try {
        await test.step(`Bước ${b.so}: ${b.hanhDong} ${b.doiTuong}`, () => chayBuoc(page, b));
      } catch (e) {
        const kq = { Ket_qua: e.ketQua, Buoc_loi: String(b.so), Mong_doi: b.mongDoi, Thuc_te: che(e.thucTe) };
        await testInfo.attach('ket-qua', { body: JSON.stringify(kq), contentType: 'application/json' });
        const anh = await page.screenshot({ mask: choCanChe(page, buoc) }).catch(() => null);
        if (anh) await testInfo.attach('anh-loi', { body: anh, contentType: 'image/png' });
        // Đóng trang để Playwright không lưu nội dung trang, gồm cả mật khẩu trong ô nhập, vào báo cáo.
        await page.close();
        const loi = Error(`${id} ${kq.Ket_qua}. ${che(e.message)}${b.mongDoi ? `. Mong đợi: ${b.mongDoi}` : ''}`);
        loi.stack = `Error: ${loi.message}`;
        throw loi;
      }
    }
  });
}
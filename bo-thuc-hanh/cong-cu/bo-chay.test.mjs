// Kiểm tra bộ chạy testbed: npm run test:bo-chay
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { ghiXlsx } from './excel.mjs';
import { docTestbed, chayBuoc } from './bo-chay.mjs';

let thuMuc, trinhDuyet, page;
before(async () => {
  thuMuc = mkdtempSync(join(tmpdir(), 'bo-chay-'));
  trinhDuyet = await chromium.launch({ channel: 'chrome' });
});
after(async () => {
  await trinhDuyet?.close();
  rmSync(thuMuc, { recursive: true, force: true });
});
beforeEach(async () => {
  await page?.close();
  page = await trinhDuyet.newPage();
});

const dong = (Hanh_dong, Doi_tuong = '', Du_lieu = '', Mong_doi = '') => ({ TC_ID: 'TC01', Buoc: 1, Hanh_dong, Doi_tuong, Du_lieu, Mong_doi });
function taoTestbed(cacBuoc, duLieu = [{ Ten: 'email', Gia_tri: 'a@b.test' }]) {
  const file = join(thuMuc, 'testbed.xlsx');
  ghiXlsx(file, {
    CauHinh: [{ Khoa: 'base_url', Gia_tri: 'http://localhost:3000' }],
    DuLieu: duLieu,
    CacBuoc: cacBuoc.map((b, i) => ({ ...b, Buoc: i + 1 })),
  });
  return file;
}
const chay = (hanhDong, doiTuong, them = {}) =>
  chayBuoc(page, { so: 1, hanhDong, doiTuong, duLieu: '', mongDoi: '', biMat: false, ...them }, { hanCho: 400 });

test('thay biến và gom các bước theo TC_ID', () => {
  const file = taoTestbed([dong('mo_trang', '{{base_url}}'), dong('nhap', 'ô Email', '{{email}}'), dong('kiem_tra_thay', 'Chào')]);
  const { baseUrl, testCases } = docTestbed(file, {});
  assert.equal(baseUrl, 'http://localhost:3000');
  assert.equal(testCases.length, 1);
  assert.equal(testCases[0].buoc[0].duLieu, 'http://localhost:3000');
  assert.equal(testCases[0].buoc[1].duLieu, 'a@b.test');
});

test('BASE_URL thay địa chỉ trong Excel', () => {
  const file = taoTestbed([dong('mo_trang', '', '{{base_url}}'), dong('kiem_tra_thay', 'Chào')]);
  const { baseUrl, testCases } = docTestbed(file, { BASE_URL: 'https://uat.test' });
  assert.equal(baseUrl, 'https://uat.test');
  assert.equal(testCases[0].buoc[0].duLieu, 'https://uat.test');
});

test('từ chối địa chỉ khác base_url', () => {
  const file = taoTestbed([dong('mo_trang', '', 'https://noi-khac.test'), dong('kiem_tra_thay', 'Chào')]);
  assert.throws(() => docTestbed(file, {}), /TC01 bước 1.*noi-khac\.test/s);
});

test('env: lấy giá trị từ biến môi trường, thiếu thì nêu tên biến', () => {
  const file = taoTestbed([dong('nhap', 'Mật khẩu', '{{mk}}'), dong('kiem_tra_thay', 'Chào')], [{ Ten: 'mk', Gia_tri: 'env:QC_MK' }]);
  assert.throws(() => docTestbed(file, {}), /QC_MK/);
  const buoc = docTestbed(file, { QC_MK: 'bi-mat' }).testCases[0].buoc[0];
  assert.deepEqual([buoc.duLieu, buoc.biMat], ['bi-mat', true]);
});

test('không cho dùng env: ngoài bước nhap', () => {
  const file = taoTestbed([dong('kiem_tra_thay', 'Chào', '', '{{mk}}')], [{ Ten: 'mk', Gia_tri: 'env:QC_MK' }]);
  assert.throws(() => docTestbed(file, { QC_MK: 'bi-mat' }), e => /TC01 bước 1/.test(e.message) && !e.message.includes('bi-mat'));
});

test('nhap tìm ô theo nhãn hoặc placeholder, kể cả giá trị bí mật', async () => {
  await page.setContent('<label for=a>Email</label><input id=a><input id=b placeholder="Mã giảm giá"><p id=ra></p><script>b.oninput=()=>ra.textContent=b.value</script>');
  await chay('nhap', 'ô Email', { duLieu: 'x' });
  await chay('nhap', 'Mã giảm giá', { duLieu: 'GIAM10', biMat: true });
  assert.equal(await page.locator('#a').inputValue(), 'x');
  assert.equal(await page.locator('#ra').textContent(), 'GIAM10');
});

test('bam không thấy nút hoặc thấy nhiều nút thì BLOCKED', async () => {
  await page.setContent('<button>Xóa</button><button>Xóa</button><button hidden>Lưu</button>');
  await assert.rejects(chay('bam', 'nút Lưu'), { ketQua: 'BLOCKED', thucTe: /Không tìm thấy.*Lưu/ });
  await assert.rejects(chay('bam', 'Xóa'), { ketQua: 'BLOCKED', thucTe: /2 .*Xóa/ });
});

test('bỏ tiền tố viết hoa, nhưng giữ tên thật bắt đầu bằng chữ đó', async () => {
  await page.setContent('<button onclick="ra.textContent+=1">Lưu</button><button onclick="ra.textContent+=2">Ô tô</button><button>tô</button><p id=ra></p>');
  await chay('bam', 'Nút Lưu');
  await chay('bam', 'Ô tô');
  assert.equal(await page.locator('#ra').textContent(), '12');
});

test('kiem_tra_thay chỉ tính chữ đang hiện', async () => {
  await page.setContent('<h1>Sản phẩm</h1><p hidden>Lỗi</p>');
  await chay('kiem_tra_thay', 'tiêu đề Sản phẩm');
  await assert.rejects(chay('kiem_tra_thay', 'thông báo', { mongDoi: 'Lỗi' }), { ketQua: 'FAIL' });
});

test('kiem_tra_khong_thay FAIL khi chữ đang hiện', async () => {
  await page.setContent('<p>Lỗi</p><p hidden>Ẩn</p>');
  await chay('kiem_tra_khong_thay', 'Ẩn');
  await assert.rejects(chay('kiem_tra_khong_thay', 'Lỗi'), { ketQua: 'FAIL' });
});

test('kiem_tra_gia_tri so đúng giá trị và ghi lại giá trị thật', async () => {
  await page.setContent('<div><span>Tổng tiền</span><span>490.000&nbsp;đ</span></div><label for=s>Số lượng</label><input id=s value=2>');
  await chay('kiem_tra_gia_tri', 'Tổng tiền', { mongDoi: '490.000 đ' });
  await chay('kiem_tra_gia_tri', 'Số lượng', { mongDoi: '2' });
  await assert.rejects(chay('kiem_tra_gia_tri', 'Tổng tiền', { mongDoi: '450.000 đ' }), { ketQua: 'FAIL', thucTe: '490.000 đ' });
});

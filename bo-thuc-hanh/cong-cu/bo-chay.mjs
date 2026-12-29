// Đọc testbed Excel và thực hiện từng bước bằng Playwright.
import { resolve } from 'node:path';
import { docXlsx, kiemTestbed } from './excel.mjs';

export const fileTestbed = () => resolve(import.meta.dirname, '..', process.env.TESTBED || 'testbed/ShopVui_Testbed.xlsx');

export class LoiBuoc extends Error {
  constructor(buoc, ketQua, thucTe) {
    super(`Bước ${buoc.so} (${buoc.hanhDong} "${buoc.doiTuong}"). Thực tế: ${thucTe}`);
    this.ketQua = ketQua;
    this.thucTe = thucTe;
  }
}

const gon = s => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
// Ưu tiên tên đầy đủ, sau đó mới thử bỏ tiền tố, để nút tên "Ô tô" không bị hiểu thành "tô".
const cacTen = s => [...new Set([s, s.replace(/^(ô|nút|tiêu đề)\s+/iu, '')])];

export function docTestbed(file, env = process.env) {
  const bang = docXlsx(file);
  const loi = kiemTestbed(bang);
  const dung = () => {
    const e = Error(`Testbed ${file} cần sửa:\n- ${loi.join('\n- ')}`);
    e.stack = e.message;
    throw e;
  };
  if (loi.length) dung();

  const bien = new Map(), biMat = new Set();
  for (const { Ten, Gia_tri } of bang.DuLieu) {
    const tenEnv = /^env:(\w+)$/.exec(Gia_tri)?.[1];
    if (tenEnv) {
      biMat.add(Ten);
      if (!env[tenEnv]) loi.push(`DuLieu ${Ten}: chưa đặt biến môi trường ${tenEnv}`);
    }
    bien.set(Ten, tenEnv ? env[tenEnv] : Gia_tri);
  }
  for (const { Khoa, Gia_tri } of bang.CauHinh) bien.set(Khoa, Gia_tri);
  if (env.BASE_URL) bien.set('base_url', env.BASE_URL);
  const baseUrl = bien.get('base_url');
  if (!URL.canParse(baseUrl)) loi.push(`base_url không hợp lệ: ${baseUrl}`);
  if (loi.length) dung();

  const thay = s => s.replace(/\{\{(.+?)\}\}/g, (_, ten) => bien.get(ten));
  const coBiMat = s => [...s.matchAll(/\{\{(.+?)\}\}/g)].some(([, ten]) => biMat.has(ten));
  const nhom = new Map();
  for (const b of bang.CacBuoc) {
    const o = `${b.TC_ID} bước ${b.Buoc}`;
    if (coBiMat(b.Doi_tuong + b.Mong_doi) || (b.Hanh_dong !== 'nhap' && coBiMat(b.Du_lieu))) {
      loi.push(`${o}: dữ liệu env: chỉ được dùng ở cột Du_lieu của bước nhap`);
      continue;
    }
    const buoc = {
      so: b.Buoc,
      hanhDong: b.Hanh_dong,
      doiTuong: gon(thay(b.Doi_tuong)),
      duLieu: thay(b.Du_lieu),
      mongDoi: gon(thay(b.Mong_doi)),
      biMat: coBiMat(b.Du_lieu),
    };
    if (buoc.hanhDong === 'mo_trang') {
      buoc.duLieu ||= buoc.doiTuong;
      if (!URL.canParse(buoc.duLieu) || new URL(buoc.duLieu).origin !== new URL(baseUrl).origin)
        loi.push(`${o}: chỉ được mở địa chỉ thuộc ${baseUrl}, không phải "${buoc.duLieu}"`);
    }
    if (!nhom.has(b.TC_ID)) nhom.set(b.TC_ID, []);
    nhom.get(b.TC_ID).push(buoc);
  }
  if (loi.length) dung();
  return { baseUrl, testCases: [...nhom].map(([id, buoc]) => ({ id, buoc })) };
}

async function choDen(hanCho, thu) {
  const han = Date.now() + hanCho;
  for (;;) {
    // Trang đang chuyển hướng có thể làm một lần thử bị lỗi, nên thử lại tới hết hạn.
    const kq = await thu().catch(e => ({ thucTe: e.message.split('\n')[0] }));
    if (kq.xong || Date.now() >= han) return kq;
    await new Promise(r => setTimeout(r, 100));
  }
}

// Dùng cách tìm đầu tiên có kết quả, và phải ra đúng một đối tượng.
async function timMot(cachTim, ten) {
  for (const loc of cachTim) {
    const n = await loc.count();
    if (n === 1) return { loc, xong: true };
    if (n > 1) return { thucTe: `Tìm thấy ${n} đối tượng tên "${ten}", cần đúng một` };
  }
  return { thucTe: `Không tìm thấy "${ten}" trên trang` };
}

const O_NHAP = 'input, textarea, [contenteditable="true"]';
const hien = loc => loc.filter({ visible: true });
const oNhap = (page, doiTuong) => cacTen(doiTuong)
  .flatMap(ten => [page.getByLabel(ten, { exact: true }), page.getByPlaceholder(ten, { exact: true })])
  .map(l => hien(l.and(page.locator(O_NHAP))));

// Các chỗ cần che trên ảnh chụp: ô đã nhập giá trị bí mật và chữ trùng với giá trị đó.
export const choCanChe = (page, buoc) => buoc.filter(b => b.biMat)
  .flatMap(b => [...oNhap(page, b.doiTuong), page.getByText(b.duLieu)]);

// Playwright ghi giá trị của fill() vào báo cáo, nên giá trị bí mật được nhập bằng evaluate().
async function nhapBiMat(loc, giaTri, hanCho) {
  await loc.click({ timeout: hanCho });
  const ok = await loc.evaluate((el, v) => {
    el.focus();
    el.select?.();
    document.execCommand('insertText', false, v);
    return (el.value ?? el.textContent) === v;
  }, giaTri);
  if (!ok) throw Error('ô không nhận đúng giá trị đã nhập');
}

export async function chayBuoc(page, buoc, { hanCho = 10_000 } = {}) {
  const laKiemTra = buoc.hanhDong.startsWith('kiem_tra');
  const loi = thucTe => new LoiBuoc(buoc, laKiemTra ? 'FAIL' : 'BLOCKED', thucTe);
  const ten = buoc.doiTuong;
  const canMot = async cachTim => {
    const kq = await choDen(hanCho, () => timMot(cachTim, ten));
    if (!kq.xong) throw loi(kq.thucTe);
    return kq.loc;
  };
  try {
    switch (buoc.hanhDong) {
      case 'mo_trang': {
        const r = await page.goto(buoc.duLieu, { timeout: hanCho * 3 });
        if (r && r.status() >= 400) throw loi(`Trang trả về mã lỗi ${r.status()}`);
        return;
      }
      case 'nhap': {
        const loc = await canMot(oNhap(page, ten));
        if (buoc.biMat) await nhapBiMat(loc, buoc.duLieu, hanCho);
        else await loc.fill(buoc.duLieu, { timeout: hanCho });
        return;
      }
      case 'bam': {
        const nut = cacTen(ten).map(name => hien(page.getByRole('button', { name, exact: true }).or(page.getByRole('link', { name, exact: true }))));
        await (await canMot(nut)).click({ timeout: hanCho });
        return;
      }
      case 'kiem_tra_thay':
      case 'kiem_tra_khong_thay': {
        const chu = buoc.mongDoi || ten, canThay = buoc.hanhDong === 'kiem_tra_thay';
        const loc = hien((buoc.mongDoi ? [chu] : cacTen(chu)).map(c => page.getByText(c, { exact: true })).reduce((a, b) => a.or(b)));
        const kq = await choDen(hanCho, async () => ({ xong: (await loc.count() > 0) === canThay }));
        if (!kq.xong) throw loi(canThay ? `Không thấy chữ "${chu}" trên trang` : `Trang vẫn hiện chữ "${chu}"`);
        return;
      }
      case 'kiem_tra_gia_tri': {
        const nhan = cacTen(ten).map(c => hien(page.getByText(c, { exact: true })));
        const kq = await choDen(hanCho, async () => {
          const o = await timMot([...oNhap(page, ten), ...nhan], ten);
          if (!o.xong) return o;
          const thucTe = gon(await o.loc.evaluate((el, O_NHAP) =>
            el.matches(O_NHAP) ? el.value ?? el.textContent : el.nextElementSibling?.textContent, O_NHAP));
          return { xong: thucTe === buoc.mongDoi, thucTe: thucTe || '(trống)' };
        });
        if (!kq.xong) throw loi(kq.thucTe);
      }
    }
  } catch (e) {
    throw e instanceof LoiBuoc ? e : loi(e.message.split('\n')[0]);
  }
}

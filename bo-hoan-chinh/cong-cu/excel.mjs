#!/usr/bin/env node
/* Đọc và ghi file Excel (.xlsx) mà không cần cài thêm thư viện. Cần Node.js 20 trở lên.
   node cong-cu/excel.mjs doc    <file.xlsx>                      in nội dung ra dạng JSON
   node cong-cu/excel.mjs tao    <testbed.json> <testbed.xlsx>    kiểm tra rồi tạo file testbed
   node cong-cu/excel.mjs ketqua <testbed.xlsx> <kq.json> <bao-cao.xlsx>   ghi báo cáo kết quả */
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync, deflateRawSync } from 'node:zlib';

// ---------- đọc ----------
const goEsc = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
function giaiNen(buf) {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw Error('File này không phải .xlsx. Hãy mở bằng Excel và lưu lại dạng .xlsx.');
  const ra = {}; let p = buf.readUInt32LE(e + 16);
  for (let i = buf.readUInt16LE(e + 10); i > 0; i--) {
    const kieu = buf.readUInt16LE(p + 10), dai = buf.readUInt32LE(p + 20), nT = buf.readUInt16LE(p + 28), o = buf.readUInt32LE(p + 42);
    const ten = buf.toString('utf8', p + 46, p + 46 + nT), d = o + 30 + buf.readUInt16LE(o + 26) + buf.readUInt16LE(o + 28), x = buf.subarray(d, d + dai);
    ra[ten] = kieu ? () => inflateRawSync(x).toString('utf8') : () => x.toString('utf8');
    p += 46 + nT + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return ra;
}
const chu = x => [...x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => goEsc(m[1])).join('');
const soCot = r => [...r].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
export function docXlsx(file) {
  const z = giaiNen(readFileSync(file)), S = z['xl/sharedStrings.xml'] ? [...z['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => chu(m[1])) : [];
  const rel = {}; for (const [t] of z['xl/_rels/workbook.xml.rels']().matchAll(/<Relationship\s[^>]*>/g)) rel[/\bId="([^"]+)"/.exec(t)[1]] = /\bTarget="([^"]+)"/.exec(t)[1];
  const ra = {};
  for (const [t] of z['xl/workbook.xml']().matchAll(/<sheet\s[^>]*>/g)) {
    const dich = rel[/\br:id="([^"]+)"/.exec(t)[1]], xml = z[dich.startsWith('/') ? dich.slice(1) : 'xl/' + dich](), dong = [];
    for (const [, r] of xml.matchAll(/<row[\s>]([\s\S]*?)<\/row>/g)) {
      const o = [];
      for (const [, a, n = ''] of r.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const k = /\bt="(\w+)"/.exec(a)?.[1], v = /<v[^>]*>([\s\S]*?)<\/v>/.exec(n)?.[1];
        o[soCot(/\br="([A-Z]+)/.exec(a)[1])] = k === 'inlineStr' ? chu(n) : v == null ? '' : k === 's' ? S[+v] : goEsc(v);
      }
      if (o.some(c => c !== '' && c != null)) dong.push(Array.from(o, c => c ?? ''));
    }
    const [dau = [], ...con] = dong;
    ra[goEsc(/\bname="([^"]+)"/.exec(t)[1])] = con.map(d => Object.fromEntries(dau.map((h, i) => [h, d[i] ?? ''])));
  }
  return ra;
}

// ---------- ghi ----------
const esc = s => String(s ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
function nen(files) {
  const A = [], B = []; let o = 0;
  for (const [ten, nd] of files) {
    const t = Buffer.from(ten), d = Buffer.from(nd), z = deflateRawSync(d), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(33, 12); h.writeUInt32LE(crc(d), 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(t.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(o, 42);
    A.push(h, t, z); B.push(c, t); o += 30 + t.length + z.length;
  }
  const n = B.reduce((a, b) => a + b.length, 0), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(n, 12); e.writeUInt32LE(o, 16);
  return Buffer.concat([...A, ...B, e]);
}
const cot = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
export function ghiXlsx(file, sheets) {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', ten = Object.keys(sheets);
  const xf = (f, b) => `<xf numFmtId="0" fontId="${f}" fillId="${b}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>`;
  const mau = c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/></patternFill></fill>`, vien = ['left', 'right', 'top', 'bottom'].map(v => `<${v} style="thin"><color rgb="FFBFCAC5"/></${v}>`).join('');
  const styles = `${X}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${mau('1F6F54')}${mau('D5F0DF')}${mau('FAD4D0')}</fills><borders count="2"><border/><border>${vien}</border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf xfId="0"/>${xf(0, 0)}${xf(1, 2)}${xf(0, 3)}${xf(0, 4)}</cellXfs></styleSheet>`;
  const sheet = ds => {
    const dau = Object.keys(ds[0] ?? { 'Trống': '' }), D = [dau, ...ds.map(d => dau.map(h => d[h]))];
    const rong = dau.map((_, i) => Math.min(48, Math.max(10, ...D.flatMap(d => String(d[i] ?? '').split('\n').map(x => x.length + 3)))));
    return `${X}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${rong.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${D.map((d, r) => `<row r="${r + 1}">${d.map((v, i) => `<c r="${cot(i)}${r + 1}" s="${!r ? 2 : v === 'PASS' ? 3 : v === 'FAIL' ? 4 : 1}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  };
  writeFileSync(file, nen([
    ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ten.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${ten.map((t, i) => `<sheet name="${esc(t)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ten.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${ten.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', styles], ...ten.map((t, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(sheets[t])])]));
}

// ---------- kiểm tra testbed ----------
export const HANH_DONG = ['mo_trang', 'nhap', 'bam', 'kiem_tra_thay', 'kiem_tra_khong_thay', 'kiem_tra_gia_tri'];
const COT = { CauHinh: ['Khoa', 'Gia_tri'], DuLieu: ['Ten', 'Gia_tri'], CacBuoc: ['TC_ID', 'Buoc', 'Hanh_dong', 'Doi_tuong', 'Du_lieu', 'Mong_doi'] };
export function kiemTestbed(t) {
  const loi = [];
  for (const [s, cs] of Object.entries(COT)) {
    if (!Array.isArray(t[s]) || !t[s].length) { loi.push(`Thiếu sheet ${s}`); continue; }
    t[s] = t[s].map((d, i) => { for (const c of cs) if (!(c in d)) loi.push(`${s} dòng ${i + 2}: thiếu cột ${c}`); return Object.fromEntries(cs.map(c => [c, d[c] ?? ''])); });
  }
  if (loi.length) return loi;
  if (!t.CauHinh.some(d => d.Khoa === 'base_url' && d.Gia_tri)) loi.push('CauHinh: thiếu base_url');
  const co = new Set([...t.DuLieu.map(d => d.Ten), ...t.CauHinh.map(d => d.Khoa)]), kiem = {};
  t.CacBuoc.forEach((b, i) => {
    const o = `CacBuoc dòng ${i + 2} (${b.TC_ID} bước ${b.Buoc})`; kiem[b.TC_ID] ??= false;
    if (!HANH_DONG.includes(b.Hanh_dong)) loi.push(`${o}: hành động "${b.Hanh_dong}" không có trong danh sách ${HANH_DONG.join(', ')}`);
    if (b.Hanh_dong !== 'mo_trang' && !b.Doi_tuong) loi.push(`${o}: chưa ghi Doi_tuong`);
    if (b.Hanh_dong === 'kiem_tra_gia_tri' && b.Mong_doi === '') loi.push(`${o}: chưa ghi Mong_doi`);
    if (b.Hanh_dong.startsWith('kiem_tra')) kiem[b.TC_ID] = true;
    for (const [, k] of `${b.Doi_tuong} ${b.Du_lieu} ${b.Mong_doi}`.matchAll(/\{\{(.+?)\}\}/g)) if (!co.has(k)) loi.push(`${o}: không tìm thấy dữ liệu {{${k}}} trong sheet DuLieu`);
  });
  for (const [id, ok] of Object.entries(kiem)) if (!ok) loi.push(`${id}: chưa có bước kiểm tra nào`);
  return loi;
}

// ---------- lệnh ----------
if (process.argv[1]?.endsWith('excel.mjs')) try {
  const [lenh, a, b, c] = process.argv.slice(2), J = f => JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  const dung = l => { console.error('CHƯA TẠO FILE. Cần sửa:\n- ' + l.join('\n- ')); process.exit(1); };
  if (lenh === 'doc' && a) console.log(JSON.stringify(docXlsx(a), null, 2));
  else if (lenh === 'tao' && b) { const t = J(a), l = kiemTestbed(t); if (l.length) dung(l); ghiXlsx(b, { CauHinh: t.CauHinh, DuLieu: t.DuLieu, CacBuoc: t.CacBuoc }); console.log(`Đã tạo ${b}: ${new Set(t.CacBuoc.map(x => x.TC_ID)).size} test case, ${t.CacBuoc.length} bước.`); }
  else if (lenh === 'ketqua' && c) {
    const ids = [...new Set(docXlsx(a).CacBuoc.map(x => x.TC_ID))], k = J(b), l = [];
    for (const id of ids) if (k.filter(x => x.TC_ID === id).length !== 1) l.push(`${id}: cần đúng một dòng kết quả`);
    for (const x of k) { if (!ids.includes(x.TC_ID)) l.push(`${x.TC_ID}: không có trong testbed`); if (!['PASS', 'FAIL', 'BLOCKED'].includes(x.Ket_qua)) l.push(`${x.TC_ID}: Ket_qua phải là PASS, FAIL hoặc BLOCKED`); if (x.Ket_qua !== 'PASS' && !x.Thuc_te) l.push(`${x.TC_ID}: không PASS thì phải ghi Thuc_te`); }
    if (l.length) dung(l);
    ghiXlsx(c, { KetQua: k.map(x => ({ TC_ID: x.TC_ID, Ket_qua: x.Ket_qua, Buoc_loi: x.Buoc_loi ?? '', Mong_doi: x.Mong_doi ?? '', Thuc_te: x.Thuc_te ?? '', Anh: x.Anh ?? '' })) });
    const n = s => k.filter(x => x.Ket_qua === s).length; console.log(`Đã ghi ${c}: ${n('PASS')} PASS, ${n('FAIL')} FAIL, ${n('BLOCKED')} BLOCKED.`);
  } else { console.log('Cách dùng: xem phần đầu file cong-cu/excel.mjs'); process.exit(1); }
} catch (e) { console.error('LỖI: ' + (e.code === 'ENOENT' ? 'không tìm thấy file ' + e.path : e.message)); process.exit(1); }

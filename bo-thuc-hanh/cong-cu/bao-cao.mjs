// Reporter của Playwright: chạy đủ mọi test case thì ghi ketqua.json, ảnh lỗi và BaoCao.xlsx.
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { docTestbed, fileTestbed } from './bo-chay.mjs';

const goc = resolve(import.meta.dirname, '..');
const tenAnh = id => `testbed/${id.replace(/[^\p{L}\p{N}._-]/gu, '_')}.png`;

export default class BaoCao {
  ketQua = new Map();

  onTestEnd(test, result) {
    const dinhKem = ten => result.attachments.find(a => a.name === ten)?.body;
    const kq = dinhKem('ket-qua');
    this.ketQua.set(test.title, {
      anh: dinhKem('anh-loi'),
      dong: {
        TC_ID: test.title,
        ...(result.status === 'passed'
          ? { Ket_qua: 'PASS', Buoc_loi: '', Mong_doi: '', Thuc_te: '' }
          : kq ? JSON.parse(kq) : { Ket_qua: 'BLOCKED', Buoc_loi: '', Mong_doi: '', Thuc_te: result.error?.message || 'Test bị dừng giữa chừng' }),
      },
    });
  }

  onEnd(result) {
    if (!this.ketQua.size) return;
    const ids = docTestbed(fileTestbed()).testCases.map(t => t.id);
    if (result.status === 'interrupted' || !ids.every(id => this.ketQua.has(id))) {
      console.log(`\nMới chạy ${this.ketQua.size}/${ids.length} test case nên không ghi đè testbed/BaoCao.xlsx.`);
      return;
    }
    const dong = ids.map(id => {
      const { anh, dong } = this.ketQua.get(id), file = tenAnh(id);
      rmSync(join(goc, file), { force: true });
      if (anh) writeFileSync(join(goc, file), anh);
      return { ...dong, Anh: anh ? file : '' };
    });
    const json = join(goc, 'testbed/ketqua.json');
    writeFileSync(json, JSON.stringify(dong, null, 2) + '\n');
    const r = spawnSync(process.execPath, [join(goc, 'cong-cu/excel.mjs'), 'ketqua', fileTestbed(), json, join(goc, 'testbed/BaoCao.xlsx')], { encoding: 'utf8' });
    if (r.status === 0) {
      console.log(`\n${r.stdout.trim()}`);
      return;
    }
    console.error(`\nKHÔNG GHI ĐƯỢC testbed/BaoCao.xlsx. ${/EBUSY|EPERM|EACCES/.test(r.stderr) ? 'Hãy đóng file này trong Excel rồi chạy lại.' : r.stderr.trim()}`);
    return { status: 'failed' };
  }
}
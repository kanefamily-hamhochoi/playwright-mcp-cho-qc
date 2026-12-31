// Tạo file testbed chỉ gồm vài test case của ShopVui_Testbed.xlsx.
// Chạy trong bo-thuc-hanh: node ../.github/kiem-tra/tao-testbed-khac.mjs <file.xlsx> <TC_ID>...
import { docXlsx, ghiXlsx } from '../../bo-thuc-hanh/cong-cu/excel.mjs';

const [file, ...ids] = process.argv.slice(2);
const t = docXlsx('testbed/ShopVui_Testbed.xlsx');
ghiXlsx(file, { ...t, CacBuoc: t.CacBuoc.filter(b => ids.includes(b.TC_ID)) });
console.log(`Đã tạo ${file}: ${ids.join(', ')}.`);

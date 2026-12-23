// "Needs checking": the real sets raise only the fill-in reminders; a broken set raises the right warnings.
// Also: amendment field changes (44C, 31D, 48, 32B/34B, changed wording) reach the credit itself.
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { exportDataFromPreShipment, generateFinalDocumentSet, applyAmendments } from '../src/lib/documentGenerators';
import { reviewFinalDocuments, ReviewItem } from '../src/lib/reviewChecks';

let passed = 0;
const failures: string[] = [];
function ok(label: string, cond: boolean, info = '') {
  if (cond) passed++;
  else failures.push(`${label}${info ? `\n    ${info}` : ''}`);
}
const load = (inv: string) => {
  const dir = fileURLToPath(new URL(`./fixtures/sets/${inv}`, import.meta.url));
  const j = (n: string) => (existsSync(`${dir}/${n}.json`) ? JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')) : null);
  const amds: any[] = [];
  for (let i = 1; j(`amd${i}`); i++) amds.push(j(`amd${i}`));
  const lc = j('lc'), ship = j('ship');
  const draft = exportDataFromPreShipment(j('pre'), lc, j('contract'));
  return { lc, amds, ship, draft, docs: generateFinalDocumentSet(draft, lc, amds, undefined, ship) };
};
const show = (items: ReviewItem[]) => items.map(i => `${i.level} ${i.title}`).join(' | ');

// ---- the seven real sets: nothing to check but the packing reminders
for (const k of ['0440', '0481', '0204', '0457', '0454', '0321', '0361']) {
  const s = load(k);
  const items = reviewFinalDocuments(s.docs, s.lc, s.amds, s.draft, s.ship);
  ok(`${k} raises no error or check`, !items.some(i => i.level !== 'info'), show(items));
}

// ---- amendments reach the credit
{
  const s = load('0361');
  const a = applyAmendments(s.lc, s.amds);
  ok('0361 44C extended by the 2nd amendment', a.latestShipmentDate === '261230', a.latestShipmentDate);
  ok('0361 31D extended by the 2nd amendment', a.expiryDate === '270120', a.expiryDate);
  const t = load('0321');
  const b = applyAmendments(t.lc, t.amds);
  ok('0321 latest shipment 261110 (5th amendment)', b.latestShipmentDate === '261110', b.latestShipmentDate);
  ok('0321 presentation days 17', b.presentationPeriodDays === 17, String(b.presentationPeriodDays));
  const u = load('0457');
  const c = applyAmendments(u.lc, u.amds);
  const clause = [...(c.field47AClauses || [])].map(x => x.verbatimText).join(' ');
  ok('0457 changed BIN replaced inside 47A', /000901658-0310/.test(clause) && !/000901658-0306/.test(clause), clause.slice(0, 200));
}

// ---- a broken set: each problem is reported
{
  const s = load('0361');
  const docs = structuredClone(s.docs);
  docs.billOfLading.notifyParty2 = 'US GIVING FULL NAME AND ADDRESS.';
  docs.commercialInvoice.lineItems[0].description += '\nQUANTITY 213192.00 KG UNIT PRICE 2.90 AMNT USD618256.80';
  docs.commercialInvoice.lineItems[0].description = docs.commercialInvoice.lineItems[0].description.replace(/APGIC\/HO\/MC-2177\/06\/2026/g, '');
  docs.commercialInvoice.consignee = 'TO THE ORDER OF\nJAMUNA BANK PLC, MARKING FREIGHT PREPAID';
  docs.commercialInvoice.totalAmount = 9_999_999;
  docs.billOfExchange.drawee = '';
  const lateShip = { ...s.ship, transportDocDate: '15/02/2027', transportDocNo: '' };
  const items = reviewFinalDocuments(docs, s.lc, s.amds, s.draft, lateShip);
  const has = (re: RegExp, level?: string) => items.some(i => re.test(i.title) && (!level || i.level === level));
  ok('notify role text reported', has(/Notify 2 could not be resolved/, 'check'), show(items));
  ok('LC table words in the description reported', has(/LC instruction text/, 'check'), show(items));
  ok('missing cover note number reported', items.some(i => /not on the invoice/.test(i.title) && /APGIC/.test(i.detail || '')), show(items));
  ok('consignee with instruction words reported', has(/Consignee carries/, 'check'), show(items));
  ok('amount above the LC reported', has(/above the LC amount/, 'error'), show(items));
  ok('missing drawee reported', has(/no drawee/, 'error'), show(items));
  ok('shipped after latest date reported', has(/after the latest shipment date/, 'error'), show(items));
  ok('shipped after expiry reported', has(/after the LC expiry/, 'error'), show(items));
  ok('missing B/L number reported', has(/No B\/L number/, 'error'), show(items));
  ok('errors listed first', items[0]?.level === 'error', show(items));
}

console.log(`Needs checking: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log('\n' + failures.join('\n\n'));
  process.exit(1);
}

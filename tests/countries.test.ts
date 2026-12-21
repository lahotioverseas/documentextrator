// Whole shipments from three countries, built from what the extractors read out of the real uploads
// (sale contract, LC, amendments, pre-shipment invoice: tests/fixtures/sets/<inv>/), checked against the
// clerk's final documents. Vietnam (LOL/0440), Germany (LOL/0481), Bangladesh with 5 amendments (LOL/0321).
// Re-extract a set: npx tsx --conditions=react-server tests/extract-set.check.mts <dir> contract=.. lc=.. pre=..
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { exportDataFromPreShipment, generateFinalDocumentSet, blExtraLines } from '../src/lib/documentGenerators';

let passed = 0;
const failures: string[] = [];
const norm = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim().toUpperCase();
function has(label: string, text: unknown, expected: string) {
  if (norm(text).includes(norm(expected))) passed++;
  else failures.push(`${label}\n    expected to contain: ${expected}\n    got: ${String(text ?? '').slice(0, 600)}`);
}
function lacks(label: string, text: unknown, unexpected: string) {
  if (!norm(text).includes(norm(unexpected))) passed++;
  else failures.push(`${label}\n    should not contain: ${unexpected}\n    got: ${String(text ?? '').slice(0, 600)}`);
}
function eq(label: string, got: unknown, expected: unknown) {
  if (JSON.stringify(got) === JSON.stringify(expected)) passed++;
  else failures.push(`${label}\n    expected: ${JSON.stringify(expected)}\n    got:      ${JSON.stringify(got)}`);
}

function build(inv: string) {
  const dir = fileURLToPath(new URL(`./fixtures/sets/${inv}`, import.meta.url));
  const j = (n: string) => existsSync(`${dir}/${n}.json`) ? JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')) : null;
  const amds: any[] = [];
  for (let i = 1; j(`amd${i}`); i++) amds.push(j(`amd${i}`));
  const lc = j('lc');
  return generateFinalDocumentSet(exportDataFromPreShipment(j('pre'), lc, j('contract')), lc, amds, undefined, j('ship'));
}

// ---------------- LOL/0440 Vietnam: field 59 has only the town; address from 47A; LC gives no H.S. code
{
  const d = build('0440');
  const inv = d.commercialInvoice, bl = d.billOfLading;
  const desc = inv.lineItems.map(l => l.description).join('\n');
  has('0440 exporter full address (47A READ BENEFICIARY AS)', inv.exporter.address, '307, ARUN CHAMBERS, TARDEO ROAD, MUMBAI CENTRAL, MUMBAI');
  has('0440 exporter address has the PIN', inv.exporter.address, '400034');
  has('0440 consignee bank with branch', inv.consignee, 'TO THE ORDER OF HOCHIMINH CITY DEVELOPMENT JOINT STOCK COMMERCIAL BANK-TAY NINH BRANCH');
  has('0440 buyer address', inv.buyerIfOtherThanConsignee, 'THANH THANH CONG INDUSTRIAL ZONE');
  has('0440 contract line carries the LC date', desc, '2/SALE CONTRACT NO. S/0167/26-27 DATED 09 SEPTEMBER 2026');
  has('0440 H.S. code of importer and exporter (Vietnam style)', desc, 'H.S. CODE: 52051300(IMPORTER), H.S.CODE:52051310(EXPORTER)');
  has('0440 trade term names the port, not ANY PORT IN', desc, 'TRADE TERM: CIF HO CHI MINH CITY, VIETNAM');
  lacks('0440 no ANY PORT IN in the goods', desc, 'ANY PORT IN');
  has('0440 terms box as the clerk writes it', inv.termsOfDelivery, 'CIF HO CHI MINH CITY, VIETNAM (INCOTERMS 2020)');
  lacks('0440 marks carry no origin line (LC does not ask)', inv.lineItems[0].marksAndNos, 'COUNTRY OF ORIGIN');
  has('0440 incoterm line', desc, 'AS PER INCOTERMS 2020');
  has('0440 port of discharge with country', inv.portOfDischarge, 'HOCHIMINH CITY, VIETNAM');
  has('0440 notify 1 = applicant with address', bl.notifyParty1, 'NEW STYLE VIETNAM TEXTILE LIMITED');
  has('0440 notify 1 address', bl.notifyParty1, 'TAY NINH PROVINCE, VIETNAM');
  has('0440 B/L consignee', bl.consignee, 'HOCHIMINH CITY DEVELOPMENT JOINT STOCK COMMERCIAL BANK-TAY NINH BRANCH');
  has('0440 B/L shows the H.S. code', bl.goodsDescription + blExtraLines(bl).join(' '), '52051310(EXPORTER)');
  has('0440 COO goods H.S. code', d.certificateOfOrigin.goodsDescription, '52051310(EXPORTER)');
  has('0440 drawee bank', d.billOfExchange.drawee, 'HOCHIMINH CITY DEVELOPMENT JOINT STOCK');
}

// ---------------- LOL/0481 Germany: mixed-case LC, two products from two contracts, B/L "TO ORDER"
{
  const d = build('0481');
  const inv = d.commercialInvoice, bl = d.billOfLading, pl = d.packingList;
  const desc = inv.lineItems.map(l => l.description).join('\n');
  has('0481 exporter full address', inv.exporter.address, '307, ARUN CHAMBERS, TARDEO ROAD');
  has('0481 exporter address has the PIN', inv.exporter.address, '400034');
  eq('0481 consignee TO ORDER (B/L issued to order)', inv.consignee, 'TO ORDER');
  eq('0481 B/L consignee TO ORDER', bl.consignee, 'TO ORDER');
  has('0481 buyer', inv.buyerIfOtherThanConsignee, 'FILO-TEX GARNVERTRIEB GMBH');
  has('0481 product 1', desc, 'NE 30/1 COMBED, RING SPUN, 100% COTTON COMBED RAW WAXED KNITTING');
  has('0481 product 1 H.S. code (exporter only, Germany style)', desc, 'HS CODE: 52052310');
  has('0481 product 2 H.S. code (from the count)', desc, 'HS CODE: 52052410');
  lacks('0481 no importer code', desc, 'IMPORTER');
  lacks('0481 marks carry no origin line', inv.lineItems[0].marksAndNos, 'COUNTRY OF ORIGIN');
  has('0481 product 1 keeps its contract line', desc, 'AS PER SALES CONTRACT S/0245/26-27 DT. 22.10.2026');
  lacks('0481 no unit price line leaks into the goods', desc, 'UNIT PRICE');
  eq('0481 LC printed in capitals', desc === desc.toUpperCase(), true);
  has('0481 notify 1 buyer', bl.notifyParty1, 'FILO-TEX GARNVERTRIEB GMBH');
  has('0481 notify 2 forwarder', bl.notifyParty2, 'GEODIS FF GERMANY GMBH');
  has('0481 notify 2 address', bl.notifyParty2, 'HAMMERBROOKSTRASSE 89, 20097 HAMBURG');
  has('0481 drawee is the LC bank, not "TO"', d.billOfExchange.drawee, 'LANDESBANK BADEN-WUERTTEMBERG');
  eq('0481 packing list heading', pl.docHeading, 'DETAILED PACKING LIST');
  eq('0481 one packing row per count', pl.packingRows.map(r => r.count), ['NE 30/1 CH-CMPT', 'NE 36/1 CH-CMPT']);
  has('0481 packing evidence as a sentence', pl.goodsDescriptionVerbatim, 'WE HEREBY CERTIFY THAT THE GOODS HAVE BEEN PACKED IN');
}

// ---------------- LOL/0321 Bangladesh: 5 amendments, one replacing 46A with /REPALL/ in the narrative
{
  const d = build('0321');
  const inv = d.commercialInvoice, bl = d.billOfLading;
  const desc = inv.lineItems.map(l => l.description).join('\n');
  has('0321 exporter full address', inv.exporter.address, 'TARDEO ROAD, MUMBAI CENTRAL');
  has('0321 consignee bank + BIN', inv.consignee, 'AL-ARAFAH ISLAMI BANK PLC');
  has('0321 buyer BIN', inv.buyerIfOtherThanConsignee, 'BIN NO. 000470303-0305');
  has('0321 IRC no. on the invoice', desc, 'IRC NO. 260326120187820');
  has('0321 both H.S. codes', desc, 'INDIA H.S.CODE:5205.23.10 AND BANGLADESH H.S.CODE: 5205.23.00');
  has('0321 FOB / freight split', desc, 'FREIGHT CHARGE: USD 1020.00');
  has('0321 port with country', inv.portOfDischarge, 'CHATTOGRAM SEA PORT, BANGLADESH');
  const certs = d.beneficiaryCertificates;
  const advice = certs.find(c => /SHIPMENT ADVICE/.test(c.docTitle) && c.recipients?.some(r => /INSURANCE/.test(r.address)));
  const insurer = advice?.recipients?.find(r => /INSURANCE/.test(r.address))?.address || '';
  has('0321 insurer address stays in order', insurer, 'CENTRAL INSURANCE PLC, HEAD OFFICE: CENTRAL INSURANCE BHABAN');
  lacks('0321 insurer address has no role words', insurer, 'APPLICANT AND');
  has('0321 shipment advice also to the applicant', advice?.recipients?.map(r => r.address).join(' | '), 'WEST KNIT WEAR LIMITED');
  const nonNeg = certs.find(c => /NON-NEGOTIABLE/.test(c.text));
  has('0321 non-negotiable certificate verb', nonNeg?.text, 'WE HEREBY CONFIRMING THAT ONE SET OF NON-NEGOTIABLE DOCUMENTS HAS BEEN DISPATCHED');
  has('0321 notify 1', bl.notifyParty1, 'WEST KNIT WEAR LIMITED');
}

// ---------------- Bills of exchange outside Bangladesh: the draft line alone (Vietnam names the issuing bank)
{
  has('0440 B/E header names the bank', build('0440').billOfExchange.headerText, 'DRAWN UNDER DOCUMENTARY CREDIT NO : 2600111200217 DATE 261002 OF HOCHIMINH CITY DEVELOPMENT JOINT STOCK COMMERCIAL BANK');
  eq('0481 B/E header is the draft line alone', build('0481').billOfExchange.headerText, 'DRAWN UNDER DOCUMENTARY CREDIT NO : LBW26IA100611 DATE 261118');
  has('0440 B/L LC line names the bank', build('0440').billOfLading.goodsDescription, 'LETTER OF CREDIT NUMBER 2600111200217 DATE 261002 OF HOCHIMINH CITY DEVELOPMENT JOINT STOCK COMMERCIAL BANK');
  has('0481 COO certifies as the clerk does', build('0481').certificateOfOrigin.goodsDescription, 'WE HEREBY CERTIFYING THAT GOODS ARE OF INDIAN ORIGIN.');
}

// ---------------- LOL/0204 Bangladesh: 45A names no product; 47A packing to be certified on invoice + packing list
{
  const d = build('0204');
  const inv = d.commercialInvoice;
  const desc = inv.lineItems.map(l => l.description).join('\n');
  has('0204 yarn line from the sale contract, above QUANTITY', desc, 'OF THE BENEFICIARY. NE 28/1 100% BCI COTTON COMBED COMPACT GREY YARN ON CONE FOR KNITTING. QUANTITY: 22,560.00 KGS');
  has('0204 bonded licence statement printed', desc, 'IMPORT UNDER BONDED WARE HOUSE LICENCE SYSTEM.');
  has('0204 amended H.S. codes', desc, 'BANGLADESH HS CODE:5205.23.00 AND INDIA HS CODE: 5205.23.10');
  has('0204 packing certified on the invoice', desc, 'WE HEREBY CERTIFYING THAT PACKING: GOODS MUST BE PACKED IN EXPORT STANDARD SEA WORTHY PACKING TO AVOID DAMAGE/PILFERAGE DURING THE TRANSIT.');
  has('0204 packing certified on the packing list', d.packingList.goodsDescriptionVerbatim, 'WE HEREBY CERTIFYING THAT PACKING: GOODS MUST BE PACKED');
  lacks('0204 packing list drops the order wording', d.packingList.goodsDescriptionVerbatim, 'WHICH MUST BE CERTIFIED');
  has('0204 buyer box keeps the BIN', inv.buyerIfOtherThanConsignee, 'BIN/VAT REG.NO. 000478608-0112');
  has('0204 notify 1 keeps the BIN', d.billOfLading.notifyParty1, 'BIN/VAT REG.NO. 000478608-0112');
  has('0204 notify 2 bank', d.billOfLading.notifyParty2, 'AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH');
  has('0204 exporter address as LC field 59', inv.exporter.address, 'MUMBAI CENTRAL MUMBAI, MAHARASHTRA-400034');
  has('0204 marks carry the origin (Bangladesh)', inv.lineItems[0].marksAndNos, 'COUNTRY OF ORIGIN: INDIA');
  eq('0204 no certificate page for the bonded statement', d.beneficiaryCertificates.some(c => c.clauseRef === '47A.9'), false);
}

// ---------------- LOL/0457 Bangladesh: APPLICANT'S FULL NAME mandate; LC field 59 misspelt
{
  const d = build('0457');
  const inv = d.commercialInvoice;
  const desc = inv.lineItems.map(l => l.description).join('\n');
  has('0457 misspelt state put right', inv.exporter.address, 'MAHARASHTRA 400034');
  has('0457 applicant full name & address in the goods', desc, 'APPLICANT FULL NAME & ADDRESS: SAM REE DYEING (BD) LTD');
  lacks('0457 buyer box without BIN (FULL NAME mandate prints it)', inv.buyerIfOtherThanConsignee, 'BIN');
  has('0457 bonded statement', desc, 'THESE GOODS IMPORTED UNDER BONDED WAREHOUSE FACILITY.');
  has('0457 FOB / freight / CFR', desc, 'TOTAL CFR VALUE: USD 59725.51');
  has('0457 H.S. codes from 45A', desc, 'H.S. CODE: 5205.34.00(IMPORTER), 5205.34.10(EXPORTER)');
}

// ---------------- LOL/0454 Bangladesh: package count misread on the invoice box; lettered A)..H) list
{
  const d = build('0454');
  const inv = d.commercialInvoice;
  const desc = inv.lineItems.map(l => l.description).join('\n');
  eq('0454 480 cartons, as the marks range says', inv.lineItems[0].noAndKindOfPkg, '480 CARTONS');
  has('0454 lettered points', desc, 'E) IMPORTERS IRC NUMBER: 260326120201220');
  has('0454 H.S. code point', desc, '5205.24.00(IMPORTER)');
  has('0454 consignee BIN', inv.consignee, '000002689-0002');
  has('0454 buyer BIN', inv.buyerIfOtherThanConsignee, 'BIN NO. 000368453-0103');
  has('0454 port of loading line', desc, 'PORT OF LOADING: MUNDRA, INDIA');
}

console.log(`countries: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log('\n' + failures.join('\n\n'));
  process.exit(1);
}

// Whole shipments from three countries, built from what the extractors read out of the real uploads
// (sale contract, LC, amendments, pre-shipment invoice: tests/fixtures/sets/<inv>/), checked against the
// clerk's final documents. Vietnam (LOL/0440), Germany (LOL/0481), Bangladesh with 5 amendments (LOL/0321).
// Re-extract a set: npx tsx --conditions=react-server tests/extract-set.check.mts <dir> contract=.. lc=.. pre=..
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { exportDataFromPreShipment, generateFinalDocumentSet, blExtraLines } from '../src/lib/documentGenerators';
import { mergeSaleContracts } from '../src/lib/contracts';
import { syncDocumentField, syncInvoiceLineItem } from '../src/lib/documentSync';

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

function build(inv: string, patchContract?: (c: any) => any, patchLC?: (lc: any) => any) {
  const dir = fileURLToPath(new URL(`./fixtures/sets/${inv}`, import.meta.url));
  const j = (n: string) => existsSync(`${dir}/${n}.json`) ? JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')) : null;
  const amds: any[] = [];
  for (let i = 1; j(`amd${i}`); i++) amds.push(j(`amd${i}`));
  const lc = patchLC ? patchLC(j('lc')) : j('lc');
  // contract2.json, contract3.json ...: more sale contracts shipped under the same LC (LOL/0481)
  const contracts = [j('contract')];
  for (let i = 2; j(`contract${i}`); i++) contracts.push(j(`contract${i}`));
  let contract = mergeSaleContracts(contracts);
  if (patchContract) contract = patchContract(contract);
  return generateFinalDocumentSet(exportDataFromPreShipment(j('pre'), lc, contract), lc, amds, undefined, j('ship'));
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
  // LC 44F "HAMBURG PORT IN GERMANY": invoice / packing list / COO print the pre-shipment port, the B/L keeps the LC's words
  eq('0481 invoice port of discharge', inv.portOfDischarge, 'HAMBURG, GERMANY');
  eq('0481 invoice final destination', inv.finalDestination, 'HAMBURG, GERMANY');
  eq('0481 packing list port of discharge', pl.portOfDischarge, 'HAMBURG, GERMANY');
  eq('0481 COO port of discharge', d.certificateOfOrigin.portOfDischarge, 'HAMBURG, GERMANY');
  eq('0481 B/L port of discharge as the LC words it', bl.portOfDischarge, 'HAMBURG PORT IN GERMANY');
  // Pre-shipment invoice box "100 CRTNS+PLTS": the clerk prints 100 PACKAGES on every document
  eq('0481 invoice packages', inv.lineItems[0].noAndKindOfPkg, '100 PACKAGES');
  has('0481 packing list packages', JSON.stringify(pl), '100 PACKAGES');
  has('0481 B/E packages', JSON.stringify(d.billOfExchange), '100 PACKAGES');
  eq('0481 B/L packages', bl.packagesCountAndKind, '100 PACKAGES');
  eq('0481 COO packages', d.certificateOfOrigin.cartonCountOrPackages, '100 PACKAGES');
}

// ---------------- Two sale contracts in one shipment: S/0245/26-27 (NE 30/1) + S/0245A/26-27 (NE 36/1), LOL/0481
{
  const dir = fileURLToPath(new URL('./fixtures/sets/0481', import.meta.url));
  const c1 = JSON.parse(readFileSync(`${dir}/contract.json`, 'utf8'));
  const c2 = JSON.parse(readFileSync(`${dir}/contract2.json`, 'utf8'));
  const m = mergeSaleContracts([c1, c2])!;
  eq('merged: both products', m.items.map(i => i.description.split('\n')[0]), ['NE 30/1 COMBED', 'NE 36/1 COMBED']);
  eq('merged: items renumbered', m.items.map(i => i.itemNo), [1, 2]);
  eq('merged: values added', m.totalValue, 71932);
  has('merged: value in words', m.totalValueWords, 'SEVENTY ONE THOUSAND NINE HUNDRED THIRTY TWO');
  eq('merged: every contract no.', m.contractNos, ['S/0245/26-27', 'S/0245A/26-27']);
  eq('merged: main contract no. kept', m.contractNo, 'S/0245/26-27');
  eq('merged: one contract stays as it is', mergeSaleContracts([c1]), c1);
  const d = build('0481');
  const desc = d.commercialInvoice.lineItems.map(l => l.description).join('\n');
  has('0481 two contracts: product 1 on invoice', desc, 'NE 30/1 COMBED');
  has('0481 two contracts: product 2 on invoice', desc, 'NE 36/1 COMBED');
  has('0481 two contracts: product 2 on B/L', d.billOfLading.goodsDescription, 'NE 36/1');
  has('0481 two contracts: product 2 on COO', d.certificateOfOrigin.goodsDescription, 'NE 36/1');
  // LC 45A naming two proformas: with both contracts in the shipment, both stay (one contract keeps only its own)
  const both = build('0204', c => ({ ...c, contractNos: ['S/0078/26-27', 'S/0079/26-27'] }));
  const both45A = both.commercialInvoice.lineItems.map(l => l.description).join('\n');
  has('0204 both contracts: S/0078 kept', both45A, 'S/0078/26-27');
  has('0204 both contracts: S/0079 kept', both45A, 'S/0079/26-27');
}

// ---------------- B/L date typed without separators ("02122026") prints as 02/12/2026 everywhere
{
  const d = build('0481');
  const dir = fileURLToPath(new URL('./fixtures/sets/0481', import.meta.url));
  const j = (n: string) => JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8'));
  const typed = generateFinalDocumentSet(exportDataFromPreShipment(j('pre'), j('lc'), j('contract')), j('lc'), [], undefined, { ...j('ship'), transportDocDate: '02122026' });
  eq('B/L date 02122026: invoice date', typed.commercialInvoice.invoiceDate, '02/12/2026');
  has('B/L date 02122026: other reference', typed.commercialInvoice.otherReference, 'DT. 02/12/2026');
  eq('B/L date 02122026: packing list date', typed.packingList.invoiceDate, d.packingList.invoiceDate);
  eq('B/L date 02122026: B/E date', typed.billOfExchange.date, d.billOfExchange.date);
}

// ---------------- B/E header: the LC number once ("DRAWN UNDER DOCUMENTARY CREDIT NO : ... DATE ..." then the mandated text)
for (const [set, no] of [['0457', '141626230085'], ['0454', '411012739444-L'], ['0204', '106626060234'], ['0321', '108026060038']]) {
  const h = build(set).billOfExchange.headerText;
  eq(`${set} B/E names the LC number once`, h.split(no).length - 1, 1);
}
// 0361 names it again inside the mandated sentence ("... AND BACK TO BACK LC NO. 304326060103 ..."), which stays
lacks('0361 B/E: no repeated LC number opening', build('0361').billOfExchange.headerText, 'LETTER OF CREDIT NUMBER 304326060103');
has('0457 B/E header as the clerk types it', build('0457').billOfExchange.headerText, 'DRAWN UNDER DOCUMENTARY CREDIT NO : 141626230085 DATE 261025\nIRC NO. BA-0168972');

// ---------------- An amendment read badly by the AI (LOL/0204, Dec 2026): the clause came back with an invented run-on;
// the amendment's own "INSERT THE WORDS AS: ''...'' WITH THE EXISTING" decides what is added
{
  const dir = fileURLToPath(new URL('./fixtures/sets/0204', import.meta.url));
  const j = (n: string) => JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8'));
  const amd = j('amd1');
  const RUN_ON = 'MANUALLY SIGNED INVOICES IN 6(SIX) FOLDS MENTIONING IRC NO. BA-216085 AND H.S.CODE NO. BANGLADESH HS CODE:5205.23.00 AND INDIA HS CODE: 5205.23.10 FORMERLY (BANGLADESH) 5205.24.00, (INDIA) 5205.24.10 FORMALLY SET FORTH IN THIS DOCUMENTATION CLAUSE NO 02 AND INCORPORATING THESE UPDATED CLASSIFICATIONS AS MANIFESTED HEREIN PER INSTRUCTION AMENDMENT DATE 2026-07-02 WITH ALL EXISTING MANDATED ITEMS REMAINING PRESERVED AND IN FORCE UNALTERED EXCEPT FOR REVISED HS CODES SPECIFIED IN MODIFICATION DETAILS RECORDED IN OFFICIAL MT799 COMMONS COMMUNICATION DATED JULY 02 2026 ARCHIVE REGISTER ENTRY STATUS CODES ASSIGNED IN TRANSIT PIPELINE MANAGEMENT PROCESS CONTEXT REVISED FORM FOR THIS CLAUSE READS MANUALLY SIGNED INVOICES';
  const bad = { ...amd, patchedClauses: amd.patchedClauses.map((c: any) => ({ ...c, verbatimText: RUN_ON })) };
  const good = build('0204');
  const lc = j('lc');
  const d = generateFinalDocumentSet(exportDataFromPreShipment(j('pre'), lc, j('contract')), lc, [bad], undefined, j('ship'));
  const desc = d.commercialInvoice.lineItems.map(l => l.description).join('\n');
  lacks('0204 bad amendment: no invented run-on', desc, 'TRANSIT PIPELINE');
  lacks('0204 bad amendment: no FORMERLY codes', desc, 'FORMERLY');
  has('0204 bad amendment: inserted H.S. codes kept', desc, 'BANGLADESH HS CODE:5205.23.00 AND INDIA HS CODE: 5205.23.10');
  eq('0204 bad amendment: same description as a good reading', desc, good.commercialInvoice.lineItems.map(l => l.description).join('\n'));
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
  eq('0454 buyer order = 46A proforma', inv.buyersOrderNo, 'S/0186/26-27');
}
// LOL/0545 (same LC): the LC reader put the applicant's EXPORT CONTRACT NO. in contractReference -> the buyer's order
// is still the proforma named in 46A point 1, also with no order no. on the pre-shipment invoice
{
  const d = build('0454', undefined, lc => ({ ...lc, contractReference: 'ETL/ITX-SC/2026/001' }));
  const d2 = build('0454', c => ({ ...c, contractNo: '' }), lc => ({ ...lc, contractReference: 'ETL/ITX-SC/2026/001', goodsDescriptionVerbatim: lc.goodsDescriptionVerbatim }));
  eq('0545 order from 46A clause', d2.commercialInvoice.buyersOrderNo, 'S/0186/26-27');
  eq('0545 buyer order not the applicant contract', d.commercialInvoice.buyersOrderNo, 'S/0186/26-27');
  eq('0545 COO contract ref', d.certificateOfOrigin.contractReference, 'S/0186/26-27');
}
// B/E: the LC number once, however the LC reader wrote the number or the mandate's label
{
  const once = (t: string) => (t.replace(/[^A-Z0-9]/gi, '').match(/411012739444L/gi) || []).length;
  const with47A7 = (text: string) => (lc: any) => ({ ...lc, field47AClauses: lc.field47AClauses.map((c: any) => (/411012739444/.test(c.verbatimText) ? { ...c, verbatimText: text } : c)) });
  const variants: [string, (lc: any) => any][] = [
    ['as read', lc => lc],
    ['number without dash', lc => ({ ...lc, lcNumber: '411012739444L' })],
    ['NUMBER AND DATE label', with47A7('ALL SHIPPING DOCUMENTS MUST MENTION DOCUMENTARY CREDIT NUMBER AND DATE: 411012739444-L DATE 26.10.2026, BANGLADESH BANK DC REFERENCE NUMBER: 249026062415 AND LC ISSUING BANK NAME AND BIN.')],
    ['L/C NO. with space in number', with47A7('ALL SHIPPING DOCUMENTS MUST MENTION THE L/C NO. 411012739444 L AND BANGLADESH BANK DC REFERENCE NUMBER: 249026062415.')]
  ];
  for (const [name, patch] of variants) {
    const h = build('0454', undefined, patch).billOfExchange.headerText || '';
    eq(`0545 B/E LC number once (${name})`, once(h), 1);
    has(`0545 B/E keeps DC reference (${name})`, h, 'BANGLADESH BANK DC REFERENCE NUMBER: 249026062415');
  }
}

// B/E "packages shipped by" (Lahoti rule 2026-12-23): sea -> the vessel / voyage, land -> BY ROAD; a package-count edit
// does not reach it, a vessel edit does (sea only)
{
  const d = build('0454');
  eq('B/E shipped by: sea vessel', d.billOfExchange.packagesShippedBy, 'OOCL WASHINGTON VOY.NO.099 E');
  const dir = fileURLToPath(new URL('./fixtures/sets/0454', import.meta.url));
  const j = (n: string) => JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8'));
  const noVessel = generateFinalDocumentSet(exportDataFromPreShipment({ ...j('pre'), vesselFlightNo: '' }, j('lc'), j('contract')), j('lc'), [], undefined, { ...j('ship'), vehicleOrVessel: '' });
  eq('B/E shipped by: sea, vessel not known yet -> blank (not BY SEA)', noVessel.billOfExchange.packagesShippedBy, '');
  const pkgEdit = syncInvoiceLineItem(d, 0, 'noAndKindOfPkg', '481 CARTONS');
  eq('B/E shipped by: package edit leaves it', pkgEdit.billOfExchange.packagesShippedBy, 'OOCL WASHINGTON VOY.NO.099 E');
  const pkgEdit2 = syncDocumentField(d, 'packing', 'noAndKindOfPkg', '481 CARTONS');
  eq('B/E shipped by: packing count edit leaves it', pkgEdit2.billOfExchange.packagesShippedBy, 'OOCL WASHINGTON VOY.NO.099 E');
  const beEdit = syncDocumentField(d, 'boe', 'packagesShippedBy', 'OOCL WASHINGTON V.099E');
  eq('B/E shipped by: own edit stays on the B/E', beEdit.billOfExchange.packagesShippedBy, 'OOCL WASHINGTON V.099E');
  eq('B/E shipped by: own edit does not change packing count', beEdit.packingList.noAndKindOfPkg, d.packingList.noAndKindOfPkg);
  eq('B/E shipped by: vessel edit (sea) follows', syncDocumentField(d, 'invoice', 'vesselFlightNo', 'MSC ANNA VOY 12E').billOfExchange.packagesShippedBy, 'MSC ANNA VOY 12E');
  const road = { ...d, billOfExchange: { ...d.billOfExchange, packagesShippedBy: 'BY ROAD' } };
  eq('B/E shipped by: vessel/truck edit (road) stays BY ROAD', syncDocumentField(road, 'invoice', 'vesselFlightNo', 'WB 23 A 1234').billOfExchange.packagesShippedBy, 'BY ROAD');
}

// ---------------- LOL/0361 Bangladesh (Jamuna Bank, 2 amendments): five products in a QUANTITY / UNIT PRICE / AMNT
// layout, one shipped; old and new BINs quoted together; draft marked "DRAWN UNDER ..."
{
  const d = build('0361');
  const inv = d.commercialInvoice, bl = d.billOfLading;
  const desc = inv.lineItems.map(l => l.description).join('\n');
  has('0361 end-use line kept above the product', desc, 'YARN FOR EXPORT ORIENTED READY MADE GARMENTS INDUSTRY.\nNE 30/1 KH-100 PCT COTTON CARDED YARN FOR KNITTING.\nQUANTITY: 20,865.60 KGS');
  lacks('0361 no amounts of the LC products', desc, 'AMNT');
  lacks('0361 no other product', desc, 'NE 26/1');
  has('0361 own proforma only', desc, 'NO.: S/0089/26-27 DT. 19.06.2026');
  lacks('0361 no other proforma', desc, 'S/0085/26-27');
  has('0361 mandate without the invoice words', desc, 'IMPORT AGAINST THE EXPORT LC NO: LKWL/LPP/001/2026');
  lacks('0361 invoice clause words left out', desc, 'SIGNED COMMERCIAL INVOICE IN 06');
  has('0361 shipped H.S. codes keep (IMPORTER)', desc.replace(/\s+/g, ' '), '5205.13.00(IMPORTER),5205.13.10(EXPORTER)');
  has('0361 cover note number filled in', desc.replace(/\s+/g, ' '), 'INSURANCE COVER NOTE NUMBER APGIC/HO/MC-2177/06/2026 DT.29.06.2026');
  lacks('0361 not the whole insurance clause', desc, 'MUST BE ADVISED');
  has('0361 export LC filled in', desc.replace(/\s+/g, ' '), 'EXPORT LC/CONTRACT NO. LKWL/LPP/001/2026 DT: 30.04.2026 AND BACK TO BACK LC NO.');
  has('0361 FOB label as the LC words it', desc, 'FOB VALUE (GOODS VALUE): USD 59350.24\nFREIGHT CHARGE: USD 1160.00');
  has('0361 certify on the invoices', desc.replace(/\s+/g, ' '), 'WE HEREBY CERTIFYING THAT THE QUALITY, QUANTITY, OTHER PARTICULARS AND UNIT PRICE OF THE MERCHANDISE SUPPLIED ARE STRICTLY IN CONFORMITY WITH THE ABOVE PROFORMA INVOICE.');
  lacks('0361 no certificate made of the mandate', desc, 'CERTIFYING THAT IMPORT AGAINST');
  has('0361 packing standard without the marks order', desc, 'PACKING SHOULD BE EXPORT STANDARD.');
  has('0361 consignee', inv.consignee, 'TO THE ORDER OF\nJAMUNA BANK PLC');
  lacks('0361 consignee stops before MARKING', inv.consignee, 'FREIGHT PREPAID');
  has('0361 bank BIN new and old', inv.consignee, 'BIN NO. 001901948-0109(NEW)/ 001901948-0101(OLD)');
  has('0361 applicant BIN old and new', inv.buyerIfOtherThanConsignee, 'BIN NO. 000862637-0204(OLD)/ 000862637-1406(NEW)');
  has('0361 notify 2 = issuing bank ("AND US GIVING FULL NAME AND ADDRESS")', bl.notifyParty2, 'JAMUNA BANK PLC');
  lacks('0361 notify 2 is no role text', bl.notifyParty2, 'GIVING');
  eq('0361 B/E marked as the LC dictates', d.billOfExchange.headerText.split('\n')[0],
    'DRAWN UNDER JAMUNA BANK PLC. "GULSHAN BRANCH, 116 GULSHAN AVENUE, GULSHAN-2, DHAKA-1212, BANGLADESH" OUR L/C NO. 304326060103 DT: 05.07.2026');
  const certs = d.beneficiaryCertificates;
  const insurer = certs.flatMap(c => c.recipients || []).find(r => /INSURANCE/.test(r.address))?.address || '';
  lacks('0361 insurer address ends before REFERRING', insurer, 'REFERRING');
  has('0361 non-negotiable certificate', certs.find(c => /NON-NEGOTIABLE/.test(c.text))?.text,
    'WE HEREBY CONFIRMING THAT ONE SET OF NON-NEGOTIABLE DOCUMENTS HAS BEEN SENT DIRECTLY TO THE APPLICANT WITHIN 5 (FIVE) WORKING DAYS AFTER SHIPMENT THROUGH E-MAIL:ZAHIR@MFGBD.NET.');
}

console.log(`countries: ${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.log('\n' + failures.join('\n\n'));
  process.exit(1);
}

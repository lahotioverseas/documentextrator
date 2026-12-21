// The three shipments the client compared in Dec 2026 (LOL/0307, LOL/0454, LOL/0394). Each check is
// a point the client raised against the actual documents; the value must come from that shipment's LC,
// amendment, pre-shipment invoice or B/L, never from another shipment or a default.
import { lc as lc0307 } from './fixtures/lc0307';
import { lc as lc0454 } from './fixtures/lc0454';
import { lc as lc0394 } from './fixtures/lc0394';
import { lc as lc0204 } from './fixtures/lc0204';
import { lc as lc0457 } from './fixtures/lc0457';
import * as f from './fixtures/dec2026';
import { exportDataFromPreShipment, generateFinalDocumentSet } from '../src/lib/documentGenerators';
import { sampleBankProfiles } from '../src/data/samplePresets';
import { shipmentFromTransportDoc, checkTransportDocAgainstInvoice, toDDMMYYYY } from '../src/lib/transportDoc';

let passed = 0;
const failures: string[] = [];
const norm = (v: unknown) => String(v ?? '').toUpperCase().replace(/[\s"']+/g, '');
function eq(label: string, actual: unknown, expected: unknown) {
  if (norm(actual) === norm(expected)) passed++;
  else failures.push(`${label}\n    expected: ${JSON.stringify(expected)}\n    actual:   ${JSON.stringify(actual)}`);
}
function has(label: string, actual: unknown, ...parts: string[]) {
  const missing = parts.filter(p => !norm(actual).includes(norm(p)));
  if (!missing.length) passed++;
  else failures.push(`${label}\n    missing: ${JSON.stringify(missing)}\n    in:      ${JSON.stringify(actual)}`);
}
function truthy(label: string, cond: boolean) { if (cond) passed++; else failures.push(label); }
function lacks(label: string, actual: unknown, ...parts: string[]) {
  const found = parts.filter(p => norm(actual).includes(norm(p)));
  if (!found.length) passed++;
  else failures.push(`${label}\n    must not contain: ${JSON.stringify(found)}`);
}

const d0307 = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0307, lc0307, f.contract0307), lc0307, [], undefined, f.ship0307);
const d0454 = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0454, lc0454, f.contract0454), lc0454, [], undefined, f.ship0454);
const d0394 = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0394, lc0394, f.contract0394), lc0394, [f.amendment0394],
  sampleBankProfiles.find(b => b.id === 'yes-in'), f.ship0394);
const desc = (d: typeof d0307) => d.commercialInvoice.lineItems.map(l => l.description).join('\n');
const cert = (d: typeof d0307, ref: string, title: string) => d.beneficiaryCertificates.find(c => c.clauseRef === ref && c.docTitle === title);

// ---------------- LOL/0307 (Shahjalal Islami Bank, Liberty Knitwear)
eq('0307 exporter address      <- LC 59', d0307.commercialInvoice.exporter.address, '307, ARUN CHAMBERS, TARDEO ROAD,\nMUMBAI CENTRAL, MUMBAI,\nMAHARASHTRA, 400034, INDIA.');
eq('0307 consignee             <- LC 46A B/L clause, with BIN', d0307.commercialInvoice.consignee, 'TO THE ORDER OF\nSHAHJALAL ISLAMI BANK PLC,\nCTSD - GULSHAN HUB,\nDHAKA-1212, BANGLADESH.\nBIN NO. 000443918-0101');
eq('0307 tenor                 <- LC 42C', d0307.commercialInvoice.tenor, 'AT 150 DAYS FROM THE DATE OF BL');
has('0307 goods                <- LC 45A, proforma no. + date', desc(d0307), 'NE 26/1 CCH- 100% BCI COTTON COMBED COMPACT YARN FOR KNITTING', 'S/0140/26-27 DATE 17.08.2026', 'QUANTITY: 22,560.00 KGS');
has('0307 mandated 47A text    <- on invoice', desc(d0307), 'SALES CONTRACT: LKL/ALDI/002/2026', 'H.S CODE 5205.23.10(INDIA),5205.23.00(BANGLADESH)', 'MARINE COVER NOTE NO. RIPLC/MKB/MC-0552/09/2026');
has('0307 mandated 47A text    <- on B/L', d0307.billOfLading.goodsDescription, 'SALES CONTRACT: LKL/ALDI/002/2026', 'BBL/C NO. 296526060679');
has('0307 mandated 47A text    <- on COO', d0307.certificateOfOrigin.goodsDescription, 'SALES CONTRACT: LKL/ALDI/002/2026');
has('0307 mandated 47A text    <- on BOE', d0307.billOfExchange.headerText, 'SALES CONTRACT: LKL/ALDI/002/2026');
has('0307 notify 1             <- applicant', d0307.billOfLading.notifyParty1, 'LIBERTY KNITWEAR LTD.');
has('0307 notify 2             <- issuing bank, field 78 address', d0307.billOfLading.notifyParty2, 'SHAHJALAL ISLAMI BANK PLC', 'HOUSE NO. 11, ROAD NO. 113/A');
eq('0307 packing heading       <- LC asks for a DETAILED packing list', d0307.packingList.docHeading, 'DETAILED PACKING LIST');
eq('0307 BOE date              <- B/L date', d0307.billOfExchange.date, '25-09-2026');
eq('0307 BOE tenor             <- LC 42C', d0307.billOfExchange.tenor, 'AT 150 DAYS FROM THE DATE OF BL');
has('0307 BOE drawee           <- LC 42A', d0307.billOfExchange.drawee, 'SJBLBDDHCPC', 'SHAHJALAL ISLAMI BANK PLC.');
has('0307 BOE header           <- drawn under the bank the drafts are drawn on', d0307.billOfExchange.headerText, 'DRAWN UNDER SHAHJALAL ISLAMI BANK PLC');
const adv0307 = cert(d0307, '46A.6', 'SHIPMENT ADVICE');
eq('0307 shipment advice to    <- insurer, applicant, issuing bank', adv0307?.recipients?.map(r => r.email).join(' | '), 'info@riplcbd.com | zahir@mfgbd.net; zakir@mfgbd.net | gulshan@sjblbd.com');
const mail0307 = cert(d0307, '46A.6', 'EMAIL COPY');
eq('0307 e-mail sent           <- B/L date + time typed in Stage 4', mail0307?.emailDetails?.sent, '25.09.2026 16.20 PM');
eq('0307 e-mail closing        <- sender typed in Stage 4', mail0307?.closingNote, 'Regards,\nKEDAR HARASKAR\nLAHOTI OVERSEAS LIMITED');
has('0307 courier certificate  <- LC 46A.8', cert(d0307, '46A.8', 'BENEFICIARY CERTIFICATE')?.text, 'NON-NEGOTIABLE DOCUMENTS HAS BEEN SENT TO APPLICANT BY AN FASTEST COURIER');

// LOL/0307 actual set (C:\Users\admin\Downloads\Zipped PDF Files, page 1 of each "ACTUAL AND AI" scan)
eq('0307 invoice date          <- B/L date on a sea shipment (pre-shipment 21/09)', d0307.commercialInvoice.invoiceDate, '25/09/2026');
eq('0307 packing list date     <- B/L date, dashes', d0307.packingList.invoiceDate, '25-09-2026');
eq('0307 BOE invoice date      <- B/L date', d0307.billOfExchange.invoiceDate, '25-09-2026');
eq('0307 COO invoice date      <- B/L date', d0307.certificateOfOrigin.invoiceDate, '25-09-2026');
eq('0307 marks                 <- count, origin, cartons, weights, container / seal on own lines', d0307.commercialInvoice.lineItems[0].marksAndNos,
  'NE 26/1 CH-CMPT\nBCI COTTON\nCOUNTRY OF ORIGIN: INDIA\nCARTON NOS :\n1 - 470\nTOTAL GROSS WT :\n23,876.000 KGS\nTOTAL NET WT :\n22560.000 KGS\nCONTAINER NO/SEAL NO :\nESGU1685765\nEMCFLL2765');
has('0307 invoice values       <- certificate first, then FOB / freight / CFR total in the docs team words', desc(d0307),
  'WE CERTIFY THAT THE MERCHANDISE SUPPLIED ARE\nSTRICTLY IN ACCORDANCE WITH ABOVE STATED PROFORMA\nINVOICE NO. S/0140/26-27 AND MENTIONING FULL ADDRESS OF\nAPPLICANT AND BENEFICIARY.\n\n' +
  "PRICE OF THE GOODS 'VALUE' (FOB VALUE): USD 69592.80\nFREIGHT CHARGE: USD 1020.00\nTOTAL CFR VALUE OF THE GOODS 'VALUE': USD 70612.80");
has('0307 packing list         <- 46A.3 gross and net weight of each carton', d0307.packingList.goodsDescriptionVerbatim,
  'GROSS WEIGHT OF THE MERCHANDISE OF EACH CARTON: 50.80 KGS', 'NET WEIGHT OF THE MERCHANDISE OF EACH CARTON: 48.00 KGS');
eq('0307 packing list label    <- none on the actual', d0307.packingList.copyLabel, '');
{
  // Before the B/L: the instruction has no vessel or container; once the B/L is in (typed / uploaded) it shows them
  const before = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0307, lc0307, f.contract0307), lc0307, [], undefined, { transportDocNo: '', transportDocDate: '' });
  eq('0307 B/L instruction vessel <- blank before the B/L', before.billOfLading.vesselFlightNo, '');
  lacks('0307 B/L instruction marks <- no container / seal before the B/L', before.billOfLading.marksAndNos, 'ESGU1685765');
  eq('0307 B/L instruction vessel <- from the B/L once it is in', d0307.billOfLading.vesselFlightNo, 'EVER ETHIC VOY NO: 185E');
  has('0307 B/L instruction marks <- container / seal once the B/L is in', [d0307.billOfLading.marksAndNos, d0307.billOfLading.containerSealNos].join(' '), 'ESGU1685765', 'EMCFLL2765');
}
lacks('0307 B/L description      <- no per-carton weights', d0307.billOfLading.goodsDescription, 'EACH CARTON');
lacks('0307 notify 2             <- "ISSUING BANK WITH ADDRESS": address only, no BIN', d0307.billOfLading.notifyParty2, 'BIN');
has('0307 BOE header           <- 46A.1 "MENTIONING L/C NUMBER AND L/C ISSUE DATE"', d0307.billOfExchange.headerText, 'L/C NUMBER : 296526060679 L/C ISSUE DATE : 260907');
has('0307 COO                  <- 46A.5 "THIS LC NO. AND DATE STATING THAT ..."', d0307.certificateOfOrigin.goodsDescription, 'LC NO.296526060679 DATE 260907\nWE CONFIRM THAT MERCHANDISES ARE OF INDIA ORIGIN.');
eq('0307 advice heading        <- 46A.6 cover note in the LC words + L/C no.', adv0307?.adviceHeading?.join('\n'), 'MARINE COVER NOTE NO.: RIPLC/MKB/MC-0552/09/2026 DT: 01.09.2026. L/C NO. 296526060679 DATE 260907');
eq('0307 advice intro          <- sea shipment', adv0307?.text, 'WE HAVE SHIPPED:');
eq('0307 advice particulars    <- sea layout', adv0307?.particulars?.map(p => p.label).join(' | '), 'NAME OF VESSEL NO. | DATE OF SHIPMENT | INVOICE AMOUNT | QUANTITY | PORT OF LOADING | PORT OF DISCHARGE | B/L NO. | CONTAINER NO.');
has('0307 reference block      <- the LC calls it "L/C NUMBER"', adv0307?.footnoteDetails, 'INVOICE NO. LOL/0307/26-27\nL/C NO. 296526060679 DATE 260907');
eq('0307 e-mail from / subject <- DOCS1, sea subject', `${mail0307?.emailDetails?.from} | ${mail0307?.emailDetails?.subject}`, 'DOCS1 [docs1@lahotioverseas.com] | SHIPMENT ADVICE FOR OUR INV. NO. LOL/0307/26-27');
has('0307 courier certificate  <- "COURIER COPY ENCLOSED"', cert(d0307, '46A.8', 'BENEFICIARY CERTIFICATE')?.postTextInstruction, 'COURIER COPY ENCLOSED');

// ---------------- LOL/0454 (Standard Chartered Dhaka, Echotex): no 42C / 42A in the LC
eq('0454 invoice date          <- B/L date (pre-shipment 16/11)', d0454.commercialInvoice.invoiceDate, '19/11/2026');
has('0454 advice heading       <- "INSURANCE COVER NOTE NUMBER ... DOCUMENTARY CREDIT NUMBER"', cert(d0454, '46A.6', 'SHIPMENT ADVICE')?.adviceHeading?.join(' '), 'INSURANCE COVER NOTE NUMBER: UIC/DZO/MC-0516/10/2026 DATE: 19.10.2026. DOCUMENTARY CREDIT NUMBER 411012739444-L DATE 261026');
eq('0454 tenor                 <- field 78 (no 42C)', d0454.commercialInvoice.tenor, 'AT 120 DAYS FROM THE DATE OF BILL OF LADING');
eq('0454 BOE tenor             <- field 78, never AT SIGHT', d0454.billOfExchange.tenor, 'AT 120 DAYS FROM THE DATE OF BILL OF LADING');
eq('0454 BOE drawee            <- field 78 documents addressee (no 42A)', d0454.billOfExchange.drawee, 'STANDARD CHARTERED BANK, 67 GULSHAN AVENUE, DHAKA 1212, BANGLADESH');
has('0454 47A A)-H) list       <- each item on its own line', desc(d0454), '\nA) PROFORMA INVOICE NUMBER AND DATE: S/0186/26-27', '\nH) EXPORT CONTRACT NO. ETL/ITX-SC/2026/001');
has('0454 H.S. code            <- LC (importer + exporter)', desc(d0454), '5205.24.00(IMPORTER),5205.24.10(EXPORTER)');
has('0454 value lines          <- LC asks for FOB, freight and CFR value', desc(d0454), 'FOB VALUE: USD 70860.24', 'FREIGHT CHARGE: USD 990.00', 'TOTAL CFR VALUE OF THE GOODS: USD 71850.24', 'PORT OF LOADING: MUNDRA, INDIA');
has('0454 packing statement    <- LC packing clause', d0454.packingList.goodsDescriptionVerbatim, 'WE HEREBY EVIDENCING THAT SHIPMENT HAS BEEN EFFECTED IN EXPORT STANDARD SEAWORTHY PACKING');
eq('0454 BOE date              <- B/L date', d0454.billOfExchange.date, '19-11-2026');
eq('0454 shipment advice to    <- "APPLICANT AND INSURANCE COMPANY": applicant first, as on the actual', cert(d0454, '46A.6', 'SHIPMENT ADVICE')?.recipients?.map(r => r.email).join(' | '), 'toufiq@echosourcing.com | gulshan@pioneerinsurance.com.bd; piclglb@gmail.com');
eq('0454 non-negotiable cert   <- LC 46A.7 wording', cert(d0454, '46A.7', 'BENEFICIARY CERTIFICATE')?.text,
  "WE HEREBY CERTIFY THAT ONE SET OF NON-NEGOTIABLE SHIPPING DOCUMENTS HAS BEEN SENT DIRECTLY TO APPLICANT WITHIN 7(SEVEN) DAYS AFTER SHIPMENT BY APPLICANT'S EMAIL ID: toufiq@echosourcing.com");
lacks('0454 nothing from 0307/0394', JSON.stringify(d0454), 'SHAHJALAL', 'AL-ARAFAH', 'LIBERTY', 'YES BANK', 'KEDAR');

// ---------------- LOL/0394 (Al-Arafah Islami Bank, M S Dyeing) with MT707 /REPALL/ amendment, negotiated by YES BANK
eq('0394 tenor                 <- LC 42C', d0394.billOfExchange.tenor, 'AT SIGHT');
has('0394 amended H.S. codes   <- amendment 46A/47A /REPALL/', desc(d0394), 'EXPORTER H.S. CODE: 52052310', 'IMPORTER H.S. CODE: 52052300');
has('0394 placeholders filled  <- issuing bank + applicant from LC', desc(d0394), 'L/C ISSUING BANK: AL-ARAFAH ISLAMI BANK PLC., HEAD OFFICE CORPORATE BRANCH', 'LC APPLICANT: M S DYEING PRINTING AND FINISHING LTD.');
has('0394 EDF line             <- "THIS LC IS OPENED UNDER ..."', desc(d0394), 'THIS LC IS OPENED UNDER EDF FACILITY.');
has('0394 value lines          <- LC asks for CFR value and freight', desc(d0394), 'CFR VALUE: USD 67680.00', 'FREIGHT CHARGE: USD 1020.00');
has('0394 notify 2             <- issuing bank', d0394.billOfLading.notifyParty2, 'AL-ARAFAH ISLAMI BANK PLC.', 'HEAD OFFICE CORPORATE BRANCH');
eq('0394 BOE pay to            <- negotiating bank chosen in Stage 4, with account', d0394.billOfExchange.payToOrderOf,
  'YES BANK LIMITED., GROUND FLOOR, MALABAR VIEW, NEAR CAFE COFFEE DAY, MARINE DRIVE, MUMBAI-400007. INDIA ACCOUNT NO. 018986700000705');
has('0394 BOE drawee           <- LC 42A', d0394.billOfExchange.drawee, 'ALARBDDHA091', 'AL-ARAFAH ISLAMI BANK PLC.');
eq('0394 packing heading       <- LC asks for a DETAILED packing list', d0394.packingList.docHeading, 'DETAILED PACKING LIST');
eq('0394 shipment advice to    <- insurer + applicant', cert(d0394, '46A.4', 'SHIPMENT ADVICE')?.recipients?.map(r => r.email).join(' | '), 'headoffice@federalinsubd.com | msdyeing@gmail.com');
lacks('0394 nothing from 0307/0454', JSON.stringify(d0394), 'SHAHJALAL', 'ECHOTEX', 'LIBERTY', 'STANDARD CHARTERED', 'KEDAR');

// HS codes: only the shipped heading's exporter + importer pair, even when the LC text splits a code
// across its 65-character lines ("5205.2 4.00")
{
  const split = JSON.parse(JSON.stringify(lc0307).replace('5205.24.10(INDIA),5205.24.00', '5205.2 4.10(INDIA),5205.2 4.00')) as typeof lc0307;
  const ds = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0307, split, f.contract0307), split, [], undefined, f.ship0307);
  for (const [k, d] of [['as extracted', d0307], ['split code', ds]] as const) {
    has(`0307 HS codes (${k})      <- heading 5205.23 only`, desc(d), '5205.23.10(INDIA),5205.23.00(BANGLADESH) PORT OF DISCHARGE');
    lacks(`0307 HS codes (${k})      <- no 5205.24 codes printed`, JSON.stringify(d, (key, v) => key === 'appliedClauseTraces' ? undefined : v), '5205.24', '5205.2 4');
  }
  truthy('0307 generator version stamped on the set', !!d0307.generatorVersion);
}

// Marks typo on the 0454 pre-shipment invoice ("BCI COTTYON") corrected against its goods description
has('0454 marks spelling       <- COTTYON corrected to COTTON (goods description word)', d0454.packingList.marksAndNos, 'NE 34/1 CH\nBCI COTTON\n');
lacks('0454 marks spelling       <- no COTTYON on any document', JSON.stringify(d0454), 'COTTYON');

// COO footer is the destination country only (rendered from portOfDischarge's last part)
for (const [k, d] of [['0307', d0307], ['0454', d0454], ['0394', d0394]] as const) {
  has(`${k} COO port of discharge  <- ends in the destination country`, d.certificateOfOrigin.portOfDischarge, 'BANGLADESH');
}

// E-mail copies always carry a sent time: the typed one, else a fixed afternoon time from the invoice no.
{
  const noTime = { ...f.ship0454, emailSentTime: '' };
  const a = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0454, lc0454, f.contract0454), lc0454, [], undefined, noTime);
  const b = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0454, lc0454, f.contract0454), lc0454, [], undefined, noTime);
  const sents = a.beneficiaryCertificates.filter(c => c.emailDetails).map(c => c.emailDetails!.sent || '');
  truthy('0454 mail time default    <- every e-mail copy has a PM time', sents.length > 0 && sents.every(s => /\b0[2-5]\.[0-5]\d PM$/.test(s)));
  truthy('0454 mail time default    <- same time on every rebuild', JSON.stringify(sents) === JSON.stringify(b.beneficiaryCertificates.filter(c => c.emailDetails).map(c => c.emailDetails!.sent || '')));
  truthy('0307 mail time typed      <- typed time kept', d0307.beneficiaryCertificates.filter(c => c.emailDetails).length > 0 && d0307.beneficiaryCertificates.filter(c => c.emailDetails).every(c => /16\.20 PM$/.test(c.emailDetails!.sent || '')));
}

// LOL/0454 corrections of 09.12.2026: certificates and e-mail copies carry the full "all documents" text, one
// lettered point per line, without repeating the L/C line; the COO states the origin "as mentioned in" the proforma
{
  const fn = cert(d0454, '46A.6', 'SHIPMENT ADVICE')?.footnoteDetails || '';
  eq('0454 cert reference block  <- L/C line not repeated, BB ref line, A)-H) one per line', fn.split('\n').slice(0, 5).join('\n'),
    'INVOICE NO. LOL/0454/26-27\nDOCUMENTARY CREDIT NUMBER 411012739444-L DATE 261026\nBANGLADESH BANK DC REFERENCE NUMBER: 249026062415 AND LC ISSUING BANK NAME: STANDARD CHARTERED BANK, DHAKA, BANGLADESH AND BUSINESS IDENTIFICATION NO. (BIN): 000002689-0002.\nA) PROFORMA INVOICE NUMBER AND DATE: S/0186/26-27 DATE: 16.09.2026\nB) APPLICANTS BIN (BUSINESS IDENTIFICATION NUMBER): 000368453-0103');
  truthy('0454 cert reference block  <- ends with H) export contract', /\nH\) EXPORT CONTRACT NO\. ETL\/ITX-SC\/2026\/001 DATE: 15\.06\.2026$/.test(fn));
  truthy('0454 every cert/e-mail has the block', d0454.beneficiaryCertificates.every(c => c.footnoteDetails === fn));
  has('0454 COO origin statement  <- "as mentioned in point no.1 of field 46A" resolved to the proforma', d0454.certificateOfOrigin.goodsDescription,
    'WE HEREBY CERTIFYING THAT THE COUNTRY OF ORIGIN OF THE GOODS AS MENTIONED IN PROFORMA INVOICE NUMBER S/0186/26-27 DATE: 16.09.2026');
  eq('0454 packing lot no.       <- left for the clerk', d0454.packingList.packingRows[0].lotNo, '');
}

// Optional B/L / LR upload in stage 4: what the carrier's document fills, and what it flags against the invoice
{
  const same = (label: string, actual: unknown, expected: unknown) => {
    if (JSON.stringify(actual) === JSON.stringify(expected)) passed++;
    else failures.push(`${label}\n    expected: ${JSON.stringify(expected)}\n    actual:   ${JSON.stringify(actual)}`);
  };
  const data0454 = exportDataFromPreShipment(f.pre0454, lc0454, f.contract0454);
  const bl = {
    docType: 'BL', docNo: 'oolu4055377469', issueDate: '20 NOV 2026', onBoardDate: '19 NOV 2026',
    vesselName: 'OOCL WASHINGTON', voyageNo: '099E', containers: [{ containerNo: 'OOLU 9593080', sealNo: 'IND0105670' }],
    portOfLoading: 'MUNDRA, INDIA', portOfDischarge: 'CHATTOGRAM, BANGLADESH', packageCount: 480, packageKind: 'CARTONS', grossWeightKg: 23136
  };
  same('B/L upload fills          <- no., on-board date, vessel + voyage, container/seal', shipmentFromTransportDoc(bl), {
    transportDocNo: 'OOLU4055377469', transportDocDate: '19/11/2026',
    vehicleOrVessel: 'OOCL WASHINGTON VOY NO: 099E', containerSealNo: 'OOLU9593080/IND0105670'
  });
  same('B/L upload matches 0454   <- no differences flagged', checkTransportDocAgainstInvoice(bl, data0454), []);
  const off = checkTransportDocAgainstInvoice({ ...bl, packageCount: 470, grossWeightKg: 23000, portOfDischarge: 'MONGLA' }, data0454);
  same('B/L upload differences    <- packages, gross wt, port flagged', off.map(n => n.split(':')[0]), ['Packages', 'Gross weight', 'Port of discharge']);
  same('LR upload                 <- LR no., date, truck no.',
    shipmentFromTransportDoc({ docType: 'LR', docNo: '26554', issueDate: '20.06.2026', vehicleNo: 'wb23d1234', vesselName: null }),
    { transportDocNo: '26554', transportDocDate: '20/06/2026', vehicleOrVessel: 'WB23D1234' });
  same('B/L upload blank fields   <- nothing overwritten', shipmentFromTransportDoc({ docType: 'BL', docNo: null }), {});
  same('date normalising', [toDDMMYYYY('1-2-2026'), toDDMMYYYY('03 Sept 2026')], ['01/02/2026', '03/09/2026']);
}

// ---------------- LOL/0394: certificates the actual set has (B.CERT-KD.docx)
has('0394 non-nego e-mail copy  <- "BY EMAIL." + applicant e-mail from 46A.4', cert(d0394, '46A.7', 'EMAIL COPY')?.emailDetails?.to, 'msdyeing@gmail.com');
eq('0394 origin certificate    <- 46A.8 in the clause words', cert(d0394, '46A.8', 'BENEFICIARY CERTIFICATE')?.text,
  'WE HEREBY CERTIFY THAT COUNTRY OF ORIGIN HAS BEEN MENTIONED CLEARLY ON THE FACE OF GOODS/PACKAGES OF GOODS/POTS/BOX/CONTAINER ETC.');
eq('0394 packing certificate   <- "PACKING: MUST BE EXPORT STANDARD SEA WORTHY."', d0394.beneficiaryCertificates.find(c => /PACKING/.test(c.title))?.text,
  'WE HEREBY CERTIFYING THAT IN THIS SHIPMENT PACKING: HAS BEEN EXPORT STANDARD SEA WORTHY.');

// ---------------- LOL/0204 (Al-Arafah Islami Bank, Rizvi Fashions; MT799 amendment inserting H.S. codes)
{
  const d = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0204, lc0204, f.contract0204), lc0204, [f.amendment0204], undefined, f.ship0204);
  const titles = d.beneficiaryCertificates.map(c => `${c.clauseRef} ${c.docTitle}`);
  eq('0204 certificates          <- 8 pages, as the actual set', titles.join(' | '), [
    '46A.4 SHIPMENT ADVICE', '46A.4 EMAIL COPY', '46A.7 BENEFICIARY CERTIFICATE', '46A.7 EMAIL COPY',
    '46A.8 BENEFICIARY CERTIFICATE', '46A.10 SHIPMENT ADVICE', '46A.10 EMAIL COPY', '47A.5 BENEFICIARY CERTIFICATE'
  ].join(' | '));
  eq('0204 notify 1              <- LC 50 in full + "BIN/VAT REG.NO." as 47A words it', d.billOfLading.notifyParty1,
    'RIZVI FASHIONS LTD.\nANWAR JANG ROAD 1 NO KALMA BAZAR, SAVAR,\nDHAKA- 1341 BANGLADESH.\nBIN/VAT REG.NO. 000478608-0112');
  eq('0204 notify 2             <- "NOTIFYING APPLICANT AND AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH ..."', d.billOfLading.notifyParty2,
    'AL-ARAFAH ISLAMI BANK PLC.,\nMOTIJHEEL BRANCH, 161,\nRAHMAN MANSION MOTIJHEEL C/A DHAKA-1000, BANGLADESH.');
  const adv = cert(d, '46A.4', 'SHIPMENT ADVICE');
  has('0204 advice to insurer     <- "BY MAIL-APGIC AT BDCOM.COM, APGICLHO.UW AT GMAIL.COM"', adv?.recipients?.map(r => `${r.address} ${(r as any).email}`).join(' || '),
    'ASIA PACIFIC GENERAL INSURANCE COMPANY LTD.', 'apgic@bdcom.com; apgiclho.uw@gmail.com', 'RIZVI FASHIONS LTD.', 'runa@rizvifashions.com');
  has('0204 advice heading        <- "COVER NOTE NO." + "L/C NO." as the LC words them', adv?.adviceHeading?.join(' '), 'COVER NOTE NO.: APGIC/MB/MC/0466/06/2026', 'L/C NO. 106626060234 DATE 260629');
  has('0204 non-nego certificate  <- 46A.7', cert(d, '46A.7', 'BENEFICIARY CERTIFICATE')?.text, 'DISPATCHED TO APPLICANT WITHIN 07(SEVEN) WORKING DAYS AFTER SHIPMENT BY EMAIL-RUNARIZVIFASHIONS.COM');
  eq('0204 non-nego e-mail to    <- applicant e-mail from 46A.4', cert(d, '46A.7', 'EMAIL COPY')?.emailDetails?.to, 'runa@rizvifashions.com');
  const bank = cert(d, '46A.10', 'SHIPMENT ADVICE');
  has('0204 advice to issuing bank <- 46A.10 e-mail "(AT)" + the particulars it lists', [bank?.recipients?.[0]?.address, (bank?.recipients?.[0] as any)?.email, ...(bank?.particulars || []).map(p => `${p.label}: ${p.value}`)].join('\n'),
    'MOTIJHEEL BRANCH', 'opmgr.motijheel@al-arafahbank.com', 'L/C NUMBER: 106626060234 DATE 260629', 'QUANTITY OF SHIPMENT: 22,560.00 KGS',
    'AMOUNT: USD 68808.00', 'SHIPMENT DATE: 08.08.2026', 'PORT OF LOADING: MUNDRA, INDIA', 'PORT OF DISCHARGE BANGLADESH: CHATTOGRAM PORT, BANGLADESH');
  eq('0204 packing certificate   <- 47A.5', cert(d, '47A.5', 'BENEFICIARY CERTIFICATE')?.text,
    'WE HEREBY CERTIFYING THAT IN THIS SHIPMENT PACKING: GOODS HAVE BEEN PACKED IN EXPORT STANDARD SEA WORTHY PACKING TO AVOID DAMAGE/PILFERAGE DURING THE TRANSIT.');
  eq('0204 order no.             <- the proforma this shipment ships under (S/0078), not the first in 45A', d.commercialInvoice.buyersOrderNo, 'S/0078/26-27');
  const inv = desc(d);
  has('0204 description          <- only S/0078 named; quantity before "THE QUANTITY, QUALITY"', inv,
    'AS PER PROFORMA INVOICE\nNO. S/0078/26-27 DTD.16.06.2026 OF THE BENEFICIARY.\nQUANTITY: 22,560.00 KGS\nTHE QUANTITY, QUALITY');
  lacks('0204 description          <- no S/0079, no "KGS.S"', inv, 'S/0079', 'KGS.S');
  has('0204 amendment            <- clause (02) keeps IRC no. with the new H.S. codes', inv, 'IRC NO. BA-216085 AND BANGLADESH HS CODE:5205.23.00 AND', 'INDIA HS CODE: 5205.23.10');
  lacks('0204 amendment            <- old H.S. codes gone', inv, '5205.24');
}
{
  // An amendment that came back with only the inserted words adds them to the clause instead of replacing it
  const fragment = { ...f.amendment0204, patchedClauses: [{ ...f.amendment0204.patchedClauses![0], verbatimText: 'BANGLADESH HS CODE:5205.23.00 AND INDIA HS CODE: 5205.23.10' }] };
  const d = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0204, lc0204, f.contract0204), lc0204, [fragment], undefined, f.ship0204);
  has('amendment insert fallback <- "INSERT THE WORDS ... WITH THE EXISTING"', d.commercialInvoice.lineItems[0].description, 'IRC NO. BA-216085', 'BANGLADESH HS CODE:5205.23.00');
}

{
  // LOL/0457 Sam Ree Dyeing, Dhaka Bank LC 141626230085 + 1st amendment: the client's full set "LOL-0457 FULL SET FOR AI PREPRATION"
  const d = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0457, lc0457, f.contract0457), lc0457, [f.amendment0457], sampleBankProfiles.find(b => b.id === 'yes-in'), f.ship0457);
  const bl = d.billOfLading;
  eq('0457 notify 1              <- LC 50 + "CONTINUATION OF F50: FACTORY ..." from 47A, BIN in the description instead', bl.notifyParty1,
    'SAM REE DYEING (BD) LTD\n68/1, GULSHAN AVENUE, GULSHAN-1\nDHAKA-1212, BANGLADESH\nFACTORY: MOUZA-1248-268, PLOT-395-393, GHORASHAL,\nDIST.NORSHINGDI, BANGLADESH.');
  eq('0457 notify 2              <- "AND LC ISSUING BANK: DHAKA BANK PLC., ... PLOT NO.7 SE(D) ..." without the label, address whole', bl.notifyParty2,
    'DHAKA BANK PLC.,\nGULSHAN BRANCH, PLOT NO.7 SE(D), HOLDING NO.24, GULSHAN AVENUE, GULSHAN-1,\nDHAKA-1212, BANGLADESH.');
  eq('0457 buyer                 <- same as notify 1', d.commercialInvoice.buyerIfOtherThanConsignee, bl.notifyParty1);
  eq('0457 port of loading       <- terminal "GTI" on the pre-shipment invoice', d.commercialInvoice.portOfLoading, 'NHAVA SHEVA, INDIA');
  const inv = desc(d);
  has('0457 description          <- every 47A / 46A "MUST APPEAR" text, in LC order', inv,
    'PROFORMA INVOICE NO. S/0228/26-27 DATED 30.09.2026\nLETTER OF CREDIT NUMBER 141626230085 DATE 261025\nIRC NO. BA-0168972, ISSUING BANK BIN NO. 000000521-0002\nAND IMPORT UNDER BONDED WAREHOUSE SYSTEM\nAPPLICANT FULL NAME & ADDRESS: SAM REE DYEING (BD) LTD',
    'FACTORY: MOUZA-1248-268', 'TIN NO. 296931280595\nBIN/VAT REG NO. 000901658-0310\nTHESE GOODS IMPORTED UNDER BONDED WAREHOUSE FACILITY.\nCOUNTRY OF ORIGIN: INDIA');
  has('0457 invoice values       <- "PRICE OF THE GOODS AND FREIGHT CHARGES SEPARATELY"', inv,
    'PRICE OF THE GOODS (FOB VALUE): USD 58575.51\nFREIGHT CHARGES: USD 1150.00\nTOTAL CFR VALUE: USD 59725.51');
  has('0457 invoice certification <- 46A.10 below the values, proforma named; packing last', inv,
    'TOTAL CFR VALUE: USD 59725.51\n\nWE HEREBY CERTIFY THAT THE QUANTITY', 'ABOVE\nPROFORMA INVOICE NO. S/0228/26-27 DATED 30.09.2026.\n\nPACKING MUST BE EXPORT STANDARD.');
  lacks('0457 description          <- H.S. code once, no "CONTINUATION IN FIELD 47A", amended BIN only', inv, 'H.S. CODE NO.', 'CONTINUATION', '000901658-0306');
  has('0457 packing list         <- packing requirement', d.packingList.goodsDescriptionVerbatim, 'COUNTRY OF ORIGIN: INDIA', 'PACKING MUST BE EXPORT STANDARD.');
  has('0457 B/E header           <- H.S. codes written in where the goods are not shown', d.billOfExchange.headerText,
    'IRC NO. BA-0168972, H.S. CODE: 5205.34.00(IMPORTER), 5205.34.10(EXPORTER), ISSUING BANK BIN NO. 000000521-0002', 'COUNTRY OF ORIGIN: INDIA');
  const titles = d.beneficiaryCertificates.map(c => `${c.clauseRef} ${c.docTitle}`);
  eq('0457 certificates          <- the actual set\'s pages', titles.join(' | '), [
    '46A.5 BENEFICIARY CERTIFICATE', '46A.7 BENEFICIARY CERTIFICATE', '46A.8 BENEFICIARY CERTIFICATE', '46A.8 EMAIL COPY',
    '46A.9 SHIPMENT ADVICE', '46A.9 EMAIL COPY', '46A.10 BENEFICIARY CERTIFICATE', '47A.4 BENEFICIARY CERTIFICATE', '47A.7 BENEFICIARY CERTIFICATE'
  ].join(' | '));
  eq('0457 46A.7 certificate     <- "A CERTIFICATE IN THIS EFFECT"', cert(d, '46A.7', 'BENEFICIARY CERTIFICATE')?.text,
    'WE HEREBY CERTIFY THAT COUNTRY OF ORIGIN HAS BEEN MENTIONED/PRINTED ON THE CONTAINER/PACKAGES OF GOODS.');
  eq('0457 non-nego certificate  <- "MUST SEND ... BY COURIER OR E-MAIL (x) WITHIN 07 (SEVEN) DAYS"', cert(d, '46A.8', 'BENEFICIARY CERTIFICATE')?.text,
    "WE HEREBY CONFIRMING THAT ONE COMPLETE SET OF NON-NEGOTIABLE DOCUMENTS TO APPLICANT'S HEAD OFFICE: 68/1, GULSHAN AVENUE, GULSHAN-1, DHAKA, BANGLADESH BY E-MAIL (SUPPLYCHAIN@UNIONGROUP.COM) HAS BEEN SENT WITHIN 07 (SEVEN) DAYS FROM THE DATE OF SHIPMENT.");
  eq('0457 non-nego e-mail to    <- address in brackets', cert(d, '46A.8', 'EMAIL COPY')?.emailDetails?.to, 'supplychain@uniongroup.com');
  const adv = cert(d, '46A.9', 'SHIPMENT ADVICE');
  eq('0457 advice recipients     <- applicant first, then the insurer the clause names', adv?.recipients?.map(r => `${r.address.split('\n')[0]} <${(r as any).email}>`).join(' || '),
    'SAM REE DYEING (BD) LTD <supplychain@uniongroup.com> || PARAMOUNT INSURANCE COMPANY LIMITED, <picl@paramountgroupbd.com>');
  has('0457 advice particulars   <- FOB value, Nhava Sheva', adv?.particulars?.map(p => `${p.label}: ${p.value}`).join(' | '), 'INVOICE AMOUNT: USD 59725.51 ( FOB VALUE: USD 58575.51)', 'PORT OF LOADING: NHAVA SHEVA, INDIA');
  has('0457 advice heading       <- cover note + "L/C NO." from "OUR LC NO. AND DATE MUST APPEAR"', adv?.adviceHeading?.join(' '), 'PRM/PB/MC-96877/10/2026', 'L/C NO. 141626230085 DATE 261025');
  has('0457 46A.10 certificate   <- certify-on-invoice as a document of its own', cert(d, '46A.10', 'BENEFICIARY CERTIFICATE')?.text, 'WE HEREBY CONFIRM THAT THE QUANTITY, QUALITY, UNIT PRICES', 'PROFORMA INVOICE NO. S/0228/26-27 DATED 30.09.2026.');
  eq('0457 47A.4 certificate     <- goods statement', cert(d, '47A.4', 'BENEFICIARY CERTIFICATE')?.text, 'WE HEREBY CONFIRM THAT THESE GOODS IMPORTED UNDER BONDED WAREHOUSE FACILITY.');
  eq('0457 47A.7 certificate     <- "MUST BE EXPORT STANDARD" kept as worded', cert(d, '47A.7', 'BENEFICIARY CERTIFICATE')?.text, 'WE HEREBY CERTIFY THAT PACKING MUST BE EXPORT STANDARD.');
  has('0457 certificate footer   <- L/C NO. once, then the mandated texts', d.beneficiaryCertificates[0].footnoteDetails, 'INVOICE NO. LOL/0457/26-27\nL/C NO. 141626230085 DATE 261025\nIRC NO. BA-0168972');
  has('0457 COO                  <- origin certified, packing requirement', d.certificateOfOrigin.goodsDescription, 'PACKING MUST BE EXPORT STANDARD.', 'THE MERCHANDISE ARE OF INDIA ORIGIN.');
}

console.log(`\nDec 2026 sets (LOL/0307, 0454, 0394, 0204, 0457): ${passed} checks passed, ${failures.length} failed\n`);
failures.forEach(x => console.log(`FAIL ${x}\n`));
process.exit(failures.length ? 1 : 0);

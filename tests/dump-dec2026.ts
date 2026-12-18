// Prints the generated documents for the Dec 2026 comparison shipments. Run: npx tsx tests/dump-dec2026.ts [0307|0454|0394|0204|0457]
import { lc as lc0307 } from './fixtures/lc0307';
import { lc as lc0454 } from './fixtures/lc0454';
import { lc as lc0394 } from './fixtures/lc0394';
import { lc as lc0204 } from './fixtures/lc0204';
import { lc as lc0457 } from './fixtures/lc0457';
import * as f from './fixtures/dec2026';
import { exportDataFromPreShipment, generateFinalDocumentSet, blExtraLines } from '../src/lib/documentGenerators';
import { sampleBankProfiles } from '../src/data/samplePresets';

const sets = {
  '0307': () => generateFinalDocumentSet(exportDataFromPreShipment(f.pre0307, lc0307, f.contract0307), lc0307, [], undefined, f.ship0307),
  '0454': () => generateFinalDocumentSet(exportDataFromPreShipment(f.pre0454, lc0454, f.contract0454), lc0454, [], undefined, f.ship0454),
  '0394': () => generateFinalDocumentSet(exportDataFromPreShipment(f.pre0394, lc0394, f.contract0394), lc0394, [f.amendment0394], sampleBankProfiles.find(b => b.id === 'yes-in'), f.ship0394),
  '0204': () => generateFinalDocumentSet(exportDataFromPreShipment(f.pre0204, lc0204, f.contract0204), lc0204, [f.amendment0204], undefined, f.ship0204),
  '0457': () => generateFinalDocumentSet(exportDataFromPreShipment(f.pre0457, lc0457, f.contract0457), lc0457, [f.amendment0457], sampleBankProfiles.find(b => b.id === 'yes-in'), f.ship0457)
};
for (const [k, make] of Object.entries(sets)) {
  if (process.argv[2] && process.argv[2] !== k) continue;
  const d = make();
  const inv = d.commercialInvoice, pl = d.packingList, bl = d.billOfLading, boe = d.billOfExchange, coo = d.certificateOfOrigin;
  console.log(`\n==================== ${k}`);
  console.log('EXPORTER:\n' + inv.exporter.address);
  console.log('CONSIGNEE:\n' + inv.consignee);
  console.log('BUYER:\n' + inv.buyerIfOtherThanConsignee);
  console.log('ORDER:', inv.buyersOrderNo, '| OTHER REF:', inv.otherReference);
  console.log('TERMS:\n' + inv.termsOfDelivery + '\n' + inv.tenor);
  console.log('INVOICE DESC:\n' + inv.lineItems.map(l => l.description).join('\n---\n'));
  console.log('PL HEADING:', pl.docHeading, pl.copyLabel, pl.showPackingDetails, JSON.stringify(pl.packingRows));
  console.log('PL DESC TAIL:\n' + pl.goodsDescriptionVerbatim?.split('\n').slice(-4).join('\n'));
  console.log('BL NOTIFY1:\n' + bl.notifyParty1 + '\nBL NOTIFY2:\n' + bl.notifyParty2);
  console.log('BL DESC:\n' + bl.goodsDescription + '\nBL EXTRA: ' + JSON.stringify(blExtraLines(bl)) + '\nBL DETENTION: ' + bl.freeDetentionClause);
  console.log('COO GOODS:\n' + coo.goodsDescription);
  console.log('BOE:', boe.date, '|', boe.tenor, '| drawee:', JSON.stringify(boe.drawee), '| pay:', boe.payToOrderOf);
  console.log('BOE HEADER:\n' + boe.headerText);
  for (const c of d.beneficiaryCertificates) {
    console.log(`--- CERT ${c.clauseRef} ${c.docTitle}: ${c.text}${c.postTextInstruction ? ' [' + c.postTextInstruction + ']' : ''}`);
    if (c.recipients?.length) console.log('    TO: ' + c.recipients.map(r => `${r.address.replace(/\n/g, ' / ')} <${(r as any).email || ''}>`).join(' || '));
    if (c.particulars?.length) console.log('    ' + c.particulars.map(p => `${p.label}: ${p.value}`).join(' | '));
    if (c.emailDetails) console.log(`    EMAIL sent=${c.emailDetails.sent} to=${c.emailDetails.to} | close=${JSON.stringify(c.closingNote)}`);
  }
}

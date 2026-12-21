// Prints the final documents built from one shipment's extracted uploads (see extract-set.check.mts).
// Run: npx tsx tests/dump-set.ts <dir with contract/lc/amdN/pre .json> [ship.json] [bankId]
import { readFileSync, existsSync } from 'fs';
import { exportDataFromPreShipment, generateFinalDocumentSet, blExtraLines } from '../src/lib/documentGenerators';
import { sampleBankProfiles } from '../src/data/samplePresets';

const [dir, shipFile, bankId] = process.argv.slice(2);
const j = (n: string) => existsSync(`${dir}/${n}.json`) ? JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')) : null;
const lc = j('lc'), pre = j('pre'), contract = j('contract');
const amds: any[] = [];
for (let i = 1; j(`amd${i}`); i++) amds.push(j(`amd${i}`));
const ship = shipFile ? JSON.parse(readFileSync(shipFile, 'utf8')) : undefined;
const d = generateFinalDocumentSet(exportDataFromPreShipment(pre, lc, contract), lc, amds, bankId ? sampleBankProfiles.find(b => b.id === bankId) : undefined, ship);
const inv = d.commercialInvoice, pl = d.packingList, bl = d.billOfLading, boe = d.billOfExchange, coo = d.certificateOfOrigin;
const out = (k: string, v: any) => console.log(`\n## ${k}\n${typeof v === 'string' ? v : JSON.stringify(v, null, 1)}`);
out('EXPORTER', inv.exporter.name + '\n' + inv.exporter.address);
out('CONSIGNEE', inv.consignee);
out('BUYER', inv.buyerIfOtherThanConsignee);
out('ORDER / OTHER REF', `${inv.buyersOrderNo} | ${inv.otherReference}`);
out('PORTS', `${inv.portOfLoading} -> ${inv.portOfDischarge} / ${inv.finalDestination} | vessel ${inv.vesselFlightNo}`);
out('TERMS', inv.termsOfDelivery + '\n' + inv.tenor);
out('MARKS', inv.lineItems.map(l => l.marksAndNos + ' | ' + l.noAndKindOfPkg).join('\n---\n'));
out('INVOICE DESC', inv.lineItems.map(l => `${l.description}  [${l.quantity} @ ${l.rate} = ${l.amount}]`).join('\n---\n'));
out('INVOICE EXTRA', { decl: inv.additionalDeclarations, fob: inv.fobValue, freight: inv.freightAmount });
out('PL', pl.docHeading + ' ' + pl.copyLabel + ' rows=' + JSON.stringify(pl.packingRows));
out('PL DESC', pl.goodsDescriptionVerbatim);
out('BL NOTIFY1', bl.notifyParty1);
out('BL NOTIFY2', bl.notifyParty2);
out('BL CONSIGNEE', bl.consignee);
out('BL DESC', bl.goodsDescription + '\nEXTRA: ' + JSON.stringify(blExtraLines(bl)));
out('COO', `consignee: ${coo.consignee}\ngoods: ${coo.goodsDescription}`);
out('BOE', `${boe.date} | ${boe.tenor} | drawee ${JSON.stringify(boe.drawee)} | pay ${boe.payToOrderOf}\n${boe.headerText}`);
for (const c of d.beneficiaryCertificates) {
  out(`CERT ${c.clauseRef} ${c.docTitle}`, c.text + (c.postTextInstruction ? ' [' + c.postTextInstruction + ']' : ''));
  if (c.recipients?.length) console.log('  TO: ' + c.recipients.map(r => `${r.address.replace(/\n/g, ' / ')} <${(r as any).email || ''}>`).join(' || '));
  if (c.particulars?.length) console.log('  ' + c.particulars.map(p => `${p.label}: ${p.value}`).join(' | '));
  if (c.emailDetails) console.log(`  EMAIL to=${c.emailDetails.to}`);
}

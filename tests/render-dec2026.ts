// Renders the Dec 2026 comparison sets (LOL/0307, 0454, 0394, 0457) to PDF: npx tsx tests/render-dec2026.ts <outDir>
import fs from 'fs';
import path from 'path';
import { lc as lc0307 } from './fixtures/lc0307';
import { lc as lc0454 } from './fixtures/lc0454';
import { lc as lc0394 } from './fixtures/lc0394';
import { lc as lc0457 } from './fixtures/lc0457';
import * as f from './fixtures/dec2026';
import { exportDataFromPreShipment, generateFinalDocumentSet } from '../src/lib/documentGenerators';
import { sampleBankProfiles } from '../src/data/samplePresets';
import {
  generateCommercialInvoicePDF, generatePackingListPDF, generateBillOfLadingPDF,
  generateCertificateOfOriginPDF, generateBillOfExchangePDF, generateAllBeneficiaryCertificatesPDF
} from '../src/lib/exportGenerators';

const out = process.argv[2] || 'out';
const sets = {
  '0307': generateFinalDocumentSet(exportDataFromPreShipment(f.pre0307, lc0307, f.contract0307), lc0307, [], undefined, f.ship0307),
  '0454': generateFinalDocumentSet(exportDataFromPreShipment(f.pre0454, lc0454, f.contract0454), lc0454, [], undefined, f.ship0454),
  '0394': generateFinalDocumentSet(exportDataFromPreShipment(f.pre0394, lc0394, f.contract0394), lc0394, [f.amendment0394], sampleBankProfiles.find(b => b.id === 'yes-in'), f.ship0394),
  '0457': generateFinalDocumentSet(exportDataFromPreShipment(f.pre0457, lc0457, f.contract0457), lc0457, [f.amendment0457], sampleBankProfiles.find(b => b.id === 'yes-in'), f.ship0457)
};
for (const [k, docs] of Object.entries(sets)) {
  const dir = path.join(out, k);
  fs.mkdirSync(dir, { recursive: true });
  const save = (name: string, pdf: { output: (t: 'arraybuffer') => ArrayBuffer }) => fs.writeFileSync(path.join(dir, name), Buffer.from(pdf.output('arraybuffer')));
  save('invoice.pdf', generateCommercialInvoicePDF(docs.commercialInvoice));
  save('packing-list.pdf', generatePackingListPDF(docs.packingList));
  save('bl-instruction.pdf', generateBillOfLadingPDF(docs.billOfLading));
  save('coo.pdf', generateCertificateOfOriginPDF(docs.certificateOfOrigin));
  save('boe.pdf', generateBillOfExchangePDF(docs.billOfExchange));
  save('beneficiary-certs.pdf', generateAllBeneficiaryCertificatesPDF(docs.beneficiaryCertificates));
}
console.log('written to', out);

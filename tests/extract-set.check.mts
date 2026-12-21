// Runs the app's extractors on one real shipment's uploads (contract, LC, amendments, pre-shipment invoice), the way
// the browser does, and saves the results as JSON so a new country can be checked end to end.
// Run: npx tsx tests/extract-set.check.mts <outDir> contract=<pdf> lc=<pdf> [amd=<pdf> ...] pre=<pdf>
import { config } from 'dotenv';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
config();

const { extractLC } = await import('../src/server/extractors/lc.ts');
const { extractContract } = await import('../src/server/extractors/contract.ts');
const { extractPreShipment } = await import('../src/server/extractors/preShipment.ts');
const { extractAmendment } = await import('../src/server/extractors/amendment.ts');

const [outDir, ...args] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const pdf = (f: string) => ({ imageParts: [{ mimeType: 'application/pdf', data: readFileSync(f).toString('base64') }], textContent: '' });
const save = (name: string, v: any) => writeFileSync(`${outDir}/${name}.json`, JSON.stringify(v, null, 2));
const cached = (name: string) => existsSync(`${outDir}/${name}.json`) ? JSON.parse(readFileSync(`${outDir}/${name}.json`, 'utf8')) : null;

// Same clause mapping as Stage 3 (before the background classification arrives)
const toLC = (raw: any) => {
  const map = (list: any[] = [], field: string) => list.map((c: any, i: number) => {
    const n = c.clauseNumber || i + 1;
    return { id: `${field}.${n}`, field, clauseNumber: n, clauseMarker: c.clauseMarker || (field === '46A' ? `${n}.` : '+'), verbatimText: c.verbatimText,
      category: field === '46A' ? 'document_requirement' : 'banking_condition', type: field === '46A' ? 'bake_in_instruction' : 'compliance_rule',
      affectedDocuments: field === '46A' ? ['invoice', 'packing_list'] : ['all'], appliesToDocument: field === '46A' ? ['invoice', 'packing_list'] : ['all'],
      isAutoAppliable: field === '46A', instructionSummary: '', plainEnglishSummary: '' };
  });
  return { ...raw, field46AClauses: map(raw.raw46AClauses, '46A'), field47AClauses: map(raw.raw47AClauses, '47A') };
};

let lc: any = null;
let amdN = 0;
for (const a of args) {
  const [kind, file] = [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)];
  const t0 = Date.now();
  const name = kind === 'amd' ? `amd${++amdN}` : kind;
  let v = cached(name);
  if (!v) {
    try {
      if (kind === 'lc') v = toLC(await extractLC(pdf(file)));
      else if (kind === 'contract') v = await extractContract(pdf(file));
      else if (kind === 'pre') v = await extractPreShipment(pdf(file));
      else if (kind === 'amd') v = { ...(await extractAmendment({ ...pdf(file), currentLC: lc })), id: `AMD-${amdN}`, appliedAt: new Date().toISOString() };
      save(name, v);
    } catch (e: any) { console.log(`${name} FAILED: ${e.message}`); continue; }
  }
  if (kind === 'lc') lc = v;
  console.log(`${name} ok (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}

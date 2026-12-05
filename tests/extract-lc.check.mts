// Runs the app's LC extractor on real LC PDFs and saves the JSON next to this script.
import { config } from 'dotenv';
import { readFileSync, writeFileSync } from 'fs';
import { basename } from 'path';
config();

const { extractLC } = await import('../src/server/extractors/lc.ts');

for (const f of process.argv.slice(2)) {
  const data = readFileSync(f).toString('base64');
  const t0 = Date.now();
  try {
    const lc: any = await extractLC({ imageParts: [{ mimeType: 'application/pdf', data }], textContent: '' });
    const out = `C:/Users/admin/AppData/Local/Temp/claude/s/307282258093/scratchpad/lc-${basename(f).slice(0, 20).replace(/\W+/g, '_')}.json`;
    writeFileSync(out, JSON.stringify(lc, null, 2));
    console.log(`\n=== ${basename(f)} (${((Date.now() - t0) / 1000).toFixed(0)}s) -> ${out}`);
    console.log({ lcNumber: lc.lcNumber, issueDate: lc.issueDate, tenor: lc.tenor, drawee: lc.drawee, applicant: lc.applicant?.name, n46: lc.raw46AClauses?.length, n47: lc.raw47AClauses?.length, goods: (lc.goodsDescriptionVerbatim || '').slice(0, 80) });
  } catch (e: any) {
    console.log(`\n=== ${basename(f)} FAILED: ${e.message}`);
  }
}

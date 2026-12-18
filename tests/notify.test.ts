// Notify parties: however the LC words "NOTIFY ... AND ...", each party it names becomes Notify 1 / Notify 2.
// The first cases are the real LC wordings (LOL/0087, 0138, 0204, 0307, 0394, 0454); the rest are the other
// common ways Bangladesh LCs write the same thing.
import { findNotifyParts, generateFinalDocumentSet, exportDataFromPreShipment } from '../src/lib/documentGenerators';
import { lc as lc0204 } from './fixtures/lc0204';
import * as f from './fixtures/dec2026';
import { LCClause } from '../src/types';

let passed = 0;
const failures: string[] = [];
const clause = (verbatimText: string): LCClause => ({ id: '46A.3', field: '46A', clauseNumber: 3, verbatimText } as LCClause);
function check(label: string, text: string, expected: string[], extra: string[] = []) {
  const got = findNotifyParts([...extra.map((t, i) => ({ ...clause(t), id: `47A.${i + 1}`, field: '47A' } as LCClause)), clause(text)])
    .map(p => p.replace(/\s+/g, ' ').trim());
  const ok = got.length === expected.length && expected.every((e, i) => got[i].toUpperCase().startsWith(e.toUpperCase()));
  if (ok) passed++;
  else failures.push(`${label}\n    expected: ${JSON.stringify(expected)}\n    got:      ${JSON.stringify(got)}`);
}

// ---- real LCs
check('0204 role + bank written out', "FULL SET ORIGINAL CLEAN 'SHIPPED ON BOARD' BILL OF LADING PLUS 03 (THREE) NON NEGOTIABLE COPIES MARKED\"FREIGHT PREPAID\" DRAWN ON OR ENDORSED TO THE ORDER OF AL-ARAFAH ISLAMI BANK PLC., (BIN NO.000096915-0208) NOTIFYING APPLICANT AND AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH,161,RAHMAN MANSION MOTIJHEEL C/A DHAKA-1000,BANGLADESH.",
  ['APPLICANT', 'AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH']);
check('0394 two companies, AND inside the first name', "FULL SET CLEAN 'SHIPPED ON BOARD' BILL OF LADING ... TO THE ORDER OF AL-ARAFAH ISLAMI BANK PLC (BIN NO.000096915-0208) NOTIFYING M S DYEING PRINTING AND FINISHING\nLTD.\nPLOT NO. B-237-252,B-260-273 BSCIC INDUSTRIAL AREA,ENAYET NAGER\nFATULLAH,\nNARAYANGANJ-1420,BANGLADESH AND AL-ARAFAH ISLAMI BANK PLC.,HEAD\nOFFICE CORPORATE BRANCH, 63, PURANA PALTAN,DHAKA-1000, BANGLADESH",
  ['M S DYEING PRINTING AND FINISHING LTD.', 'AL-ARAFAH ISLAMI BANK PLC.,HEAD OFFICE']);
check('0138 numbered (i) (ii)', 'TRUCK RECEIPT ... NOTIFY:-(i) APPLICANT, (ii) SONALI BANK PLC. LOCAL OFFICE, 35-44, MOTIJHEEL C/A, DHAKA, BANGLADESH BIN-000000063-0002.',
  ['APPLICANT', 'SONALI BANK PLC. LOCAL OFFICE']);
check('roles both ways', 'BILL OF LADING ... NOTIFYING THE ISSUING BANK AND THE APPLICANT.', ['ISSUING BANK', 'APPLICANT']);
check('"AS NOTIFY PARTY" (0307 style)', 'BILL OF LADING ... MARKED APPLICANT AND ISSUING BANK WITH ADDRESS AS NOTIFY PARTY.', ['APPLICANT', 'ISSUING BANK']);
check('one party, clause goes on', 'BILL OF LADING ... NOTIFY PARTY L/C APPLICANT AND MUST MENTION APPLICANT BIN', ['APPLICANT']);

// ---- other wordings
check('bank first, then applicant role', 'BILL OF LADING ... NOTIFY SONALI BANK PLC., LOCAL OFFICE, DHAKA AND APPLICANT.', ['SONALI BANK PLC., LOCAL OFFICE, DHAKA', 'APPLICANT']);
check('"&" between roles', 'BILL OF LADING ... NOTIFY APPLICANT & L/C ISSUING BANK.', ['APPLICANT', 'ISSUING BANK']);
check('"US" = issuing bank', 'BILL OF LADING ... NOTIFY APPLICANT AND US.', ['APPLICANT', 'ISSUING BANK']);
check('"OPENING BANK"', 'BILL OF LADING ... NOTIFY APPLICANT AND L/C OPENING BANK', ['APPLICANT', 'ISSUING BANK']);
check('"AS WELL AS"', 'BILL OF LADING ... NOTIFY APPLICANT AS WELL AS ISSUING BANK WITH FULL ADDRESS.', ['APPLICANT', 'ISSUING BANK']);
check('"NOTIFY PARTY:" two companies without commas in names', 'BILL OF LADING ... NOTIFY PARTY: ABC KNIT LTD. DHAKA AND XYZ BANK LIMITED GULSHAN BRANCH DHAKA', ['ABC KNIT LTD. DHAKA', 'XYZ BANK LIMITED GULSHAN BRANCH DHAKA']);
check('address with AND stays whole', 'BILL OF LADING ... NOTIFYING ABC KNIT LTD., HOUSE 5 AND 6, ROAD 2, DHAKA', ['ABC KNIT LTD., HOUSE 5 AND 6, ROAD 2, DHAKA']);
check('two companies + then MARKED', 'BILL OF LADING ... NOTIFY ABC KNIT LTD., SAVAR AND DUTCH BANGLA BANK PLC., MOTIJHEEL, DHAKA MARKED FREIGHT PREPAID', ['ABC KNIT LTD., SAVAR', 'DUTCH BANGLA BANK PLC., MOTIJHEEL, DHAKA']);
check('numbered 1) 2)', 'AIRWAY BILL ... NOTIFY: 1) APPLICANT 2) ISSUING BANK', ['APPLICANT', 'ISSUING BANK']);
check('"(D)" inside an address is no list marker; "LC ISSUING BANK:" label dropped (LOL/0457)',
  'FULL SET OF BILL OF LADING MADE OUT TO THE ORDER OF DHAKA BANK PLC. SHOWING FREIGHT PREPAID AND ALSO NOTIFY LC APPLICANT AND LC ISSUING BANK: DHAKA BANK PLC., GULSHAN BRANCH, PLOT NO.7 SE(D), HOLDING NO.24, GULSHAN AVENUE, DHAKA-1212, BANGLADESH.',
  ['APPLICANT', 'DHAKA BANK PLC., GULSHAN BRANCH, PLOT NO.7 SE(D), HOLDING NO.24, GULSHAN AVENUE, DHAKA-1212, BANGLADESH']);
check('"APPLICANT: <name>" written out', 'BILL OF LADING ... NOTIFY APPLICANT: ABC KNIT LTD., SAVAR, DHAKA AND ISSUING BANK.', ['ABC KNIT LTD., SAVAR, DHAKA', 'ISSUING BANK']);
check('three parties', 'BILL OF LADING ... NOTIFYING APPLICANT, ISSUING BANK AND ABC CLEARING AGENT LTD., CHATTOGRAM', ['APPLICANT', 'ISSUING BANK', 'ABC CLEARING AGENT LTD., CHATTOGRAM']);
check('B/L clause chosen over another NOTIFY clause', 'FULL SET OF BILL OF LADING ... NOTIFY APPLICANT AND ISSUING BANK.', ['APPLICANT', 'ISSUING BANK'],
  ['BENEFICIARY MUST NOTIFY THE INSURANCE COMPANY BY EMAIL WITHIN 5 DAYS.']);

// ---- an LC wording the rules do not know: the LC reader's own list of notify parties is used
{
  const odd = 'BILL OF LADING ... NOTIFY PARTIES BEING APPLICANT TOGETHER WITH AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH, DHAKA-1000, BANGLADESH.';
  const lc = {
    ...lc0204,
    field46AClauses: lc0204.field46AClauses!.map(c => (c.id === '46A.3' ? { ...c, verbatimText: odd } : c)),
    notifyParties: ['APPLICANT', 'AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH, DHAKA-1000, BANGLADESH']
  };
  const bl = generateFinalDocumentSet(exportDataFromPreShipment(f.pre0204, lc, f.contract0204), lc, [], undefined, f.ship0204).billOfLading;
  if (/^RIZVI FASHIONS LTD\./.test(bl.notifyParty1) && /^AL-ARAFAH ISLAMI BANK PLC\.,\nMOTIJHEEL BRANCH/.test(bl.notifyParty2 || '')) passed++;
  else failures.push(`LC reader list used when the rules find fewer parties\n    got: ${JSON.stringify([bl.notifyParty1, bl.notifyParty2])}`);
}

console.log(`\nNotify parties: ${passed} checks passed, ${failures.length} failed\n`);
failures.forEach(x => console.log(`FAIL ${x}\n`));
process.exit(failures.length ? 1 : 0);

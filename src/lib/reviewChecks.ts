// "Needs checking": what the clerk should look at before the set goes to the bank. The generator fills every field
// from the LC and the uploads; these checks point at the places where it could not be sure — an LC instruction no rule
// understood, a blank left open, a party it could not split, or uploads that disagree with each other.
// Nothing here changes the documents.
import type { FinalDocumentSet, LCDetails, LCAmendment, ExportData, ShipmentTransportDetails, LCClause } from '../types';
import { applyAmendments, upperCaseLC, findNotifyParts, detectTransportMode } from './documentGenerators';

export type ReviewDoc = 'invoice' | 'packing' | 'bl' | 'coo' | 'boe' | 'bencert';
export interface ReviewItem {
  id: string;
  /** error: the bank will very likely reject it; check: please verify; info: to fill in before printing */
  level: 'error' | 'check' | 'info';
  doc: ReviewDoc;
  title: string;
  detail?: string;
  clauseRef?: string;
}

const norm = (s: unknown) => String(s ?? '').toUpperCase().replace(/\s+/g, ' ').trim();
const digits = (s: string) => s.replace(/\D/g, '');

/** "2026-11-10", "261110", "10/11/2026", "10.11.2026", "10-11-2026" -> Date (null when unreadable) */
export function readDate(s?: string | null): Date | null {
  const t = String(s || '').trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = t.match(/^(\d{2})(\d{2})(\d{2})(?:\D|$)/);
  if (m) return new Date(2000 + +m[1], +m[2] - 1, +m[3]);
  m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (m) return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
  return null;
}

// LC words that order something rather than describe the goods: when one of these is still in the description, the text
// of the instruction was copied instead of what it asks for
const INSTRUCTION_LEFTOVER = [
  /\bUNIT\s+PRICE\b/, /\bAMNT\b/, /\bAMOUNT\s*:?\s*USD\b/,
  /\b(?:MUST|SHOULD|SHALL)\s+(?:BE\s+)?(?:SEND|SENT|ADVISED|ACCOMPANY|PRESENTED|FORWARDED|DISPATCHED)\b/,
  /\bBENEFICIARY'?S?\s+(?:SIGNED|DRAFT|MANUALLY)\b/, /\bIN\s+\d+\s*\(\s*[A-Z]+\s*\)\s+(?:COPIES|FOLDS)\b/,
  /\bMUST\s+BE\s+(?:MENTIONED|SHOWN|INDICATED|STATED)\s+IN\b/, /\bA\s+SEPARATE\s+CERTIFICATE\b/
];

// An identifier an LC orders onto the documents: has a digit, 6+ characters ("BA-114628", "000862637-0204", "APGIC/HO/MC-2177/06/2026")
const ID_TOKEN = /\b(?=[A-Z0-9\/.\-]*\d)(?=[A-Z0-9\/.\-]*[A-Z\-\/])[A-Z0-9][A-Z0-9\/.\-]{5,}[A-Z0-9]\b|\b\d{9,}(?:-\d{2,})?\b/g;

function mandatesOnDocuments(text: string): boolean {
  return /\b(?:MUST|SHOULD|SHALL|TO)\s+(?:ALSO\s+)?(?:BE\s+(?:CLEARLY\s+)?(?:MENTIONED|APPEARED|APPEAR|SHOWN|INDICATED|QUOTED|STATED|PRINTED)|APPEAR|BEAR)\s+(?:IN|ON)\s+(?:ALL|EACH|EVERY|THE)\b/.test(text);
}

export function reviewFinalDocuments(
  docs: FinalDocumentSet,
  lcDetails: LCDetails,
  amendments: LCAmendment[] = [],
  draft?: ExportData | null,
  shipment?: ShipmentTransportDetails | null
): ReviewItem[] {
  const items: ReviewItem[] = [];
  const add = (item: Omit<ReviewItem, 'id'>) => items.push({ id: `${item.doc}-${items.length}`, ...item });
  const lc = upperCaseLC(applyAmendments(lcDetails, amendments));
  const clauses: LCClause[] = [...(lc.field46AClauses || []), ...(lc.field47AClauses || [])];
  const inv = docs.commercialInvoice, pl = docs.packingList, bl = docs.billOfLading, boe = docs.billOfExchange;
  const desc = inv.lineItems.map(l => l.description || '').join('\n');
  const isRoad = detectTransportMode(inv.portOfLoading || '', inv.portOfDischarge || '', shipment?.vehicleOrVessel || inv.vesselFlightNo || '', lc).isRoad;

  // ---------------- parties
  if (!/\d/.test(inv.exporter?.address || '')) {
    add({ level: 'error', doc: 'invoice', title: 'Exporter address is incomplete', detail: `"${(inv.exporter?.address || '').trim() || 'empty'}" has no street or PIN. The LC and pre-shipment invoice gave no full address.` });
  }
  if (!norm(inv.consignee)) add({ level: 'error', doc: 'invoice', title: 'Consignee is empty', detail: 'No "TO THE ORDER OF ..." party was found in the B/L clause of the LC.' });
  else if (/\b(?:MARK(?:ED|ING)|NOTIFY(?:ING)?|FREIGHT|SHOWING|BLANK\s+ENDORSED)\b/.test(norm(inv.consignee))) {
    add({ level: 'check', doc: 'invoice', title: 'Consignee carries LC instruction words', detail: norm(inv.consignee) });
  }
  const notifyNeeded = findNotifyParts(clauses).length;
  const partyWords = /\b(?:GIVING|WITH\s+FULL|NAME\s+AND\s+ADDRESS|MARKED|NOTIFY(?:ING)?|BLANK\s+ENDORSED|FREIGHT\s+PREPAID)\b|^(?:THE\s+)?(?:L\/?C\s+)?(?:APPLICANT|US|ISSUING\s+BANK|OPENING\s+BANK)\.?$/;
  ([['Notify 1', bl.notifyParty1], ['Notify 2', bl.notifyParty2]] as const).forEach(([label, party], i) => {
    const p = norm(party);
    if (!p && notifyNeeded > i && !isRoad) add({ level: 'error', doc: 'bl', title: `${label} is empty`, detail: `The LC names ${notifyNeeded} notify part${notifyNeeded > 1 ? 'ies' : 'y'}.` });
    else if (p && partyWords.test(p)) add({ level: 'check', doc: 'bl', title: `${label} could not be resolved to a name and address`, detail: p });
  });

  // ---------------- goods description
  // sentence by sentence: a certificate ("WE HEREBY CERTIFYING THAT ... UNIT PRICE ...") rightly repeats such words
  const leftovers = norm(desc).split(/(?<=\.)\s+(?=[A-Z(])/)
    .filter(l => !/^WE\s+(?:HEREBY\s+)?(?:CERTIF|CONFIRM|DECLAR|STAT)/.test(l) && !/^(?:PACKING|GOODS)\b/.test(l))
    .filter(l => INSTRUCTION_LEFTOVER.some(re => re.test(l)));
  if (leftovers.length) {
    add({ level: 'check', doc: 'invoice', title: 'Description may contain LC instruction text', detail: leftovers.slice(0, 3).map(l => l.trim().slice(0, 160)).join(' / ') });
  }
  if (!/\bH\.?\s*S\.?\s*CODE|\bHS\s*CODE|\bHSN\b/i.test(desc)) {
    add({ level: 'check', doc: 'invoice', title: 'No H.S. code in the description', detail: 'Neither the LC nor the pre-shipment invoice gave one.' });
  }
  const shipped = inv.lineItems.filter(l => Number(l.quantity) > 0);
  if (!shipped.length) add({ level: 'error', doc: 'invoice', title: 'No quantity on the invoice', detail: 'The pre-shipment invoice gave no shipped quantity.' });

  // Every identifier an LC clause orders onto all documents should be on the invoice
  const shippedHs = digits(String(draft?.lineItems?.[0]?.hsCode || '')).slice(0, 6);
  const invoiceText = norm([desc, inv.consignee, inv.buyerIfOtherThanConsignee, inv.termsOfDelivery, inv.lcReference, inv.otherReference,
    ...(inv.additionalDeclarations || []).map(a => a.text)].join(' '));
  const invoiceDigits = digits(invoiceText);
  for (const c of clauses) {
    const t = norm(c.verbatimText);
    if (!mandatesOnDocuments(t) || !/\b(?:ALL|EACH|EVERY)\b[^.]*\bDOCUMENTS?\b|\bINVOICES?\b/.test(t)) continue;
    const missing = Array.from(new Set(t.match(ID_TOKEN) || []))
      .filter(tok => !/@/.test(tok) && !/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(tok))
      // a listed H.S. code of another product is meant to be left out
      .filter(tok => !(/^\d{4}\.\d{2}/.test(tok) && shippedHs && !digits(tok).startsWith(shippedHs)))
      .filter(tok => {
        const d = digits(tok);
        return !invoiceText.includes(tok) && !(d.length >= 6 && invoiceDigits.includes(d));
      });
    if (missing.length) {
      add({ level: 'check', doc: 'invoice', clauseRef: c.id, title: `LC ${c.id} asks for details that are not on the invoice`, detail: `Not found: ${missing.slice(0, 5).join(', ')}` });
    }
  }

  // ---------------- blanks left open
  const blank = /_{3,}/;
  if (blank.test(desc)) add({ level: 'info', doc: 'invoice', title: 'A value in the description is left blank', detail: desc.split('\n').find(l => blank.test(l))?.trim() });
  docs.beneficiaryCertificates.forEach(c => {
    const text = [c.text, ...(c.shipmentParticulars ? Object.values(c.shipmentParticulars) : [])].join('\n');
    if (blank.test(text)) add({ level: 'info', doc: 'bencert', clauseRef: c.clauseRef, title: `${c.docTitle || c.title}: a value is left blank`, detail: text.split('\n').find(l => blank.test(l))?.trim() });
    if (c.emailDetails && !/@/.test(c.emailDetails.to || '')) add({ level: 'check', doc: 'bencert', clauseRef: c.clauseRef, title: `${c.docTitle || c.title}: no e-mail address for the recipient` });
    (c.recipients || []).forEach(r => {
      if (/\b(?:REFERRING|QUOTING|MENTIONING|MUST|SHALL|WITHIN)\b/.test(norm(r.address))) {
        add({ level: 'check', doc: 'bencert', clauseRef: c.clauseRef, title: 'A recipient address carries LC instruction words', detail: norm(r.address) });
      }
    });
  });
  if (!norm(boe.drawee)) add({ level: 'error', doc: 'boe', title: 'Bill of exchange has no drawee', detail: 'The LC gives no 42A drawee, no "DRAFT DRAWN ON" bank and no field 78 address.' });
  if (!norm(boe.payToOrderOf)) add({ level: 'error', doc: 'boe', title: 'Bill of exchange has no "pay to the order of" bank', detail: 'Choose the negotiating bank in stage 4.' });

  // ---------------- shipment details (stage 4)
  if (!shipment?.transportDocNo) add({ level: 'error', doc: 'bl', title: `No ${isRoad ? 'LR' : 'B/L'} number`, detail: 'Enter or upload it in stage 4: the invoice, B/E and certificates refer to it.' });
  if (!shipment?.transportDocDate) add({ level: 'error', doc: 'bl', title: `No ${isRoad ? 'LR' : 'B/L'} date`, detail: 'The documents are dated on it and the usance is counted from it.' });
  if (!isRoad && !norm(shipment?.vehicleOrVessel)) add({ level: 'check', doc: 'invoice', title: 'No vessel / voyage', detail: 'Enter it in stage 4. The bill of exchange "packages shipped by" line shows it.' });
  if (!isRoad && !norm(shipment?.containerSealNo)) add({ level: 'check', doc: 'packing', title: 'No container / seal number', detail: 'Enter it in stage 4.' });
  if (pl.showPackingDetails !== false && pl.packingRows?.length) {
    if (pl.packingRows.some(r => r.netWtKg == null || r.grossWtKg == null)) {
      add({ level: 'info', doc: 'packing', title: 'Weight per unit is open in the packing details', detail: 'The uploads give only total weights for this packing; fill in net / gross per unit (pallet / carton).' });
    }
    if (pl.packingRows.some(r => !norm(r.lotNo))) add({ level: 'info', doc: 'packing', title: 'Lot no. is empty in the packing details' });
  }

  // ---------------- uploads that disagree
  const tol = 1 + (Number(lc.tolerancePercentage?.positive) || 0) / 100;
  if (lc.amount && inv.totalAmount > lc.amount * tol + 0.005) {
    add({ level: 'error', doc: 'invoice', title: 'Invoice amount is above the LC amount', detail: `${inv.currency} ${inv.totalAmount.toFixed(2)} against LC ${lc.currency} ${Number(lc.amount).toFixed(2)} (+${lc.tolerancePercentage?.positive || 0}%).` });
  }
  if (lc.currency && inv.currency && norm(lc.currency) !== norm(inv.currency)) {
    add({ level: 'error', doc: 'invoice', title: 'Invoice currency differs from the LC', detail: `${inv.currency} vs LC ${lc.currency}` });
  }
  const shipDate = readDate(shipment?.transportDocDate);
  const latest = readDate(lc.latestShipmentDate);
  if (shipDate && latest && shipDate > latest) {
    add({ level: 'error', doc: 'bl', title: 'Shipped after the latest shipment date', detail: `${shipment?.transportDocDate} is after ${lc.latestShipmentDate}${amendments.length ? ' (with amendments)' : ''}.` });
  }
  const expiry = readDate(lc.expiryDate);
  if (shipDate && expiry && shipDate > expiry) {
    add({ level: 'error', doc: 'bl', title: 'Shipped after the LC expiry date', detail: `${shipment?.transportDocDate} is after ${lc.expiryDate}.` });
  } else if (shipDate && expiry && lc.presentationPeriodDays) {
    const lastDay = new Date(shipDate.getTime() + lc.presentationPeriodDays * 86400000);
    if (lastDay > expiry) {
      add({ level: 'info', doc: 'bl', title: 'Present before the LC expiry', detail: `The ${lc.presentationPeriodDays}-day presentation period runs past the expiry date ${lc.expiryDate}; documents must reach the bank by then.` });
    }
  }
  if (draft) {
    const draftAmount = Number(draft.totalAmount) || 0;
    if (draftAmount && Math.abs(draftAmount - inv.totalAmount) > 0.5) {
      add({ level: 'check', doc: 'invoice', title: 'Invoice total differs from the pre-shipment invoice', detail: `${inv.totalAmount.toFixed(2)} vs pre-shipment ${draftAmount.toFixed(2)}.` });
    }
  }

  const order = { error: 0, check: 1, info: 2 } as const;
  return items.sort((a, b) => order[a.level] - order[b.level]);
}

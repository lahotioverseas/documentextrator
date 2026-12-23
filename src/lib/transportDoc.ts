// Uploaded B/L / LR / AWB -> stage 4 shipment details, plus a check against the invoice being shipped
import { ExportData, ShipmentTransportDetails, TransportDocExtract } from '../types';

const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());

/** Normalise "19.11.2026", "19-11-2026" or "19 NOV 2026" to DD/MM/YYYY; anything else is kept as printed. */
export function toDDMMYYYY(raw: string): string {
  const s = clean(raw);
  let m = s.match(/^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})$/) || s.match(/^(\d{1,2})\s+(\d{1,2})\s+(\d{4})$/)
    // typed without separators: "02122026" / "021226" (day first, as Lahoti writes dates)
    || s.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3]}`;
  m = s.match(/^(\d{2})(\d{2})(\d{2})$/);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return `${m[1]}/${m[2]}/20${m[3]}`;
  m = s.match(/^(\d{1,2})[\s.-]*([A-Za-z]{3})[A-Za-z]*[\s.,-]*(\d{4})$/);
  if (m) {
    const mon = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].indexOf(m[2].toUpperCase());
    if (mon >= 0) return `${m[1].padStart(2, '0')}/${String(mon + 1).padStart(2, '0')}/${m[3]}`;
  }
  return s;
}

/**
 * The stage 4 fields a transport document fills. Only fields printed on it are returned, so an upload
 * never blanks what the clerk typed. The B/L date for the LC is the on-board date when the B/L has one.
 */
export function shipmentFromTransportDoc(doc: TransportDocExtract): Partial<ShipmentTransportDetails> {
  const out: Partial<ShipmentTransportDetails> = {};
  const no = clean(doc.docNo);
  if (no) out.transportDocNo = no.toUpperCase();
  const date = clean(doc.onBoardDate) || clean(doc.issueDate);
  if (date) out.transportDocDate = toDDMMYYYY(date);

  const vessel = clean(doc.vesselName).toUpperCase();
  const voyage = clean(doc.voyageNo).toUpperCase().replace(/^VOY(?:AGE)?\.?\s*(?:NO\.?|:)?\s*/, '');
  const carrierVehicle = vessel
    ? (voyage && !vessel.includes(voyage) ? `${vessel} VOY NO: ${voyage}` : vessel)
    : clean(doc.vehicleNo).toUpperCase() || clean(doc.flightNo).toUpperCase();
  if (carrierVehicle) out.vehicleOrVessel = carrierVehicle;

  const containers = (doc.containers || [])
    .map(c => [clean(c.containerNo).toUpperCase().replace(/\s+/g, ''), clean(c.sealNo).toUpperCase().replace(/\s+/g, '')].filter(Boolean).join('/'))
    .filter(Boolean);
  if (containers.length) out.containerSealNo = containers.join(', ');
  return out;
}

// Old and new names of the same port, so "CHITTAGONG" on one document matches "CHATTOGRAM" on the other
const PORT_ALIASES: Record<string, string> = {
  CHITTAGONG: 'CHATTOGRAM', CTG: 'CHATTOGRAM', BENAPOL: 'BENAPOLE', PETRAPOL: 'PETRAPOLE',
  NHAVA: 'JNPT', NHAVASHEVA: 'JNPT', BOMBAY: 'MUMBAI', CALCUTTA: 'KOLKATA', MADRAS: 'CHENNAI'
};
const words = (s: string) => clean(s).toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/)
  .filter(w => w.length > 2 && !['PORT', 'SEA', 'SEAPORT', 'THE', 'BANGLADESH', 'INDIA'].includes(w))
  .map(w => PORT_ALIASES[w] || w);
/** Same word, allowing one typo in words of 6+ letters ("BENAPOLE" / "BENAPOL"). */
const sameWord = (a: string, b: string) => {
  if (a === b) return true;
  if (a.length < 6 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};

/** Differences between the uploaded transport document and the invoice: shown to the clerk, never applied. */
export function checkTransportDocAgainstInvoice(doc: TransportDocExtract, data: ExportData | null | undefined): string[] {
  if (!data) return [];
  const notes: string[] = [];
  const pkgs = Number(data.totalCartons) ||
    (data.packingRows || []).reduce((n, r) => n + (parseInt(String(r.noOfUnits || '').replace(/,/g, ''), 10) || 0), 0);
  if (doc.packageCount && pkgs && doc.packageCount !== pkgs) {
    notes.push(`Packages: ${doc.packageCount} ${clean(doc.packageKind)} on the transport document, ${pkgs} on the invoice.`);
  }
  if (doc.grossWeightKg && data.totalGrossWtKg && Math.abs(doc.grossWeightKg - data.totalGrossWtKg) > 0.5) {
    notes.push(`Gross weight: ${doc.grossWeightKg} KGS on the transport document, ${data.totalGrossWtKg} KGS on the invoice.`);
  }
  if (doc.netWeightKg && data.totalNetWtKg && Math.abs(doc.netWeightKg - data.totalNetWtKg) > 0.5) {
    notes.push(`Net weight: ${doc.netWeightKg} KGS on the transport document, ${data.totalNetWtKg} KGS on the invoice.`);
  }
  for (const [label, theirs, ours] of [
    ['Port of loading', doc.portOfLoading, data.portOfLoading],
    ['Port of discharge', doc.portOfDischarge, data.portOfDischarge]
  ] as const) {
    const a = words(theirs || ''), b = words(ours || '');
    if (a.length && b.length && !a.some(w => b.some(v => sameWord(w, v)))) {
      notes.push(`${label}: "${clean(theirs)}" on the transport document, "${clean(ours)}" on the invoice.`);
    }
  }
  return notes;
}

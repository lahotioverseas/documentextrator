import {
  SaleContractData,
  ExportData,
  LCDetails,
  LCAmendment,
  FinalDocumentSet,
  ComplianceChecklist,
  BankProfile,
  LCClause,
  AppliedClauseTrace,
  BeneficiaryCertFinal,
  ExporterParty,
  ExportLineItem,
  PreShipmentInvoiceData,
  ShipmentTransportDetails,
  PreShipmentItem,
  BillOfLadingFinal,
  ContractLineItem
} from '../types';
import { sampleBankProfiles } from '../data/samplePresets';
import { inferPackageKind } from './packageConstants';
import { parseTradeDate, presentationDeadline } from './lcLedger';

export function cleanPackingText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\bIN\s+IN\b/gi, 'IN')
    .replace(/\bPACKING\s+IN\s+IN\b/gi, 'PACKING IN')
    .replace(/\bPACKING\s+PACKING\b/gi, 'PACKING')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips out OCR/SWIFT table column header artifacts and row number prefixes from Field 45A,
 * returning the clean, verbatim product description (e.g. fiber composition, yarn details, specifications, brand, trade terms).
 */
export function cleanGoodsDescriptionVerbatim(rawText: string): string {
  if (!rawText) return '';
  let cleaned = rawText.trim();

  // Strip table column header strings from OCR / SWIFT MT700 45A
  cleaned = cleaned.replace(/(?:Pos\.?\s*(?:No\.?)?|os\.?\s*)?Sales\s*contract\s*(?:No\.?)?\s*Specification\s*Quantity\s*(?:in\s*k[ge])?\s*Price\s*(?:\/\s*k[ge])?\s*(?:in\s*USD)?\s*total\s*Amount(?:\s*mount)?\s*(?:in\s*USDt?)?,?/gi, '');
  cleaned = cleaned.replace(/Pos\.\s*No\.?\s*Sales\s*Contract\s*No\.?\s*Description\s*of\s*Goods\s*Quantity\s*Rate\s*Amount/gi, '');
  cleaned = cleaned.replace(/Pos\.\s*\d+\s*Sales\s*contract\s*No\.?\s*[\w\/-]+\s*Specification\s*:\s*/gi, '');

  // Strip leading table row markers
  cleaned = cleaned.replace(/^\s*\d+\.\s+[A-Z0-9\/-]+\s+(?:(?:Ne|NE)\s+\d+(?:\/\d+)?\s+)?[\d.,]+\s+[\d.,]+\s+[\d.,]+\s+/gim, '');
  cleaned = cleaned.replace(/Quantity\s+in\s+kg\s*:\s*[\d.,]+\s+Price\/kg\s+in\s+USD\s*:\s*[\d.,]+\s+total\s+Amount\s+in\s+USD\s*:\s*[\d.,]+/gi, '');

  // Strip 46A / 47A document requirement blocks if they were concatenated onto Field 45A
  const docReqMatch = cleaned.match(/(?:\n|^)\s*(?:SIGNED\s+COMMERCIAL\s+INVOICE|FULL\s+SET\s+PLUS|TRUCK\s+RECEIPT|BENEFICIARY['’]?S?\s+CERTIFICATE|INSURANCE\s+AT\s+BUYER|ONE\s+COMPLETE\s+SET|OUR\s+L\/C\s+NUMBER|COUNTRY\s+OF\s+ORIGIN\s+TO\s+BE\s+MENTIONED|ALL\s+DOCUMENTS\s+TO\s+BE\s+PREPARED|BENEFICIARY\s+MUST\s+SEND|ALL\s+DOCUMENTS\s+SHOULD\s+BE\s+SIGNED|FOB\s+VALUE\s+AND\s+FREIGHT|THIS\s+L\/C\s+IS\s+OPENED\s+UNDER\s+BOND|DOCUMENTS\s+REQUIRED|ADDITIONAL\s+CONDITIONS)/i);
  if (docReqMatch && docReqMatch.index != null && docReqMatch.index > 15) {
    cleaned = cleaned.substring(0, docReqMatch.index).trim();
  }

  // SWIFT separates 45A paragraphs with a line holding only "." — not part of the goods description
  cleaned = cleaned.split('\n').filter(l => !/^[\s.,:;\-–—_*]+$/.test(l)).join('\n');

  // "+ NE 34/1 ..." bullets some banks put before each 45A paragraph; words SWIFT ran together
  cleaned = cleaned.replace(/^[ \t]*\+[ \t]*/gm, '').replace(/\bISSUEDBY\b/g, 'ISSUED BY').replace(/\bTHEPRICE\b/g, 'THE PRICE');

  // Clean any leading punctuation or orphan symbols left by header stripping
  cleaned = cleaned.replace(/^[,\s.:;\-–—]+/, '').replace(/\n{3,}/g, '\n\n').trim();

  return cleaned || rawText.trim();
}

/**
 * A contract item's description is printed on two (or more) lines, e.g.
 *   "NE 30/1 CARDED PHYSICAL BCI"  (the row with Qty / UOM / price)
 *   "100% PHYSICAL BCI COTTON CARDED GREY YARN ON CONE FOR KNITTING."  (the line under it)
 * The AI may return them in separate fields; keep every line, in order, in one description.
 */
export function mergeContractItemDescription<T extends ContractLineItem>(item: T): T {
  const lines: string[] = [];
  [item.description, item.specification, item.composition, item.yarnDetails]
    .flatMap(part => (part || '').split('\n'))
    .map(l => l.trim())
    .filter(Boolean)
    .forEach(l => {
      const norm = (s: string) => s.toUpperCase().replace(/\s+/g, ' ');
      const shown = lines.map(norm);
      // Skip a line already shown, or one only re-joining pieces of lines above ("<line 1>, SELVEDGE LENO: 24 M")
      const isShown = (part: string) => shown.some(x => x.includes(norm(part)));
      if (!isShown(l) && !(lines.length && l.split(/\s*,\s*/).filter(Boolean).every(isShown))) lines.push(l);
    });
  return { ...item, description: lines.join('\n'), specification: undefined, composition: undefined, yarnDetails: undefined };
}

export function cleanPort(port: string): string {
  if (!port) return '';
  return port.replace(/^(?:CPT|CFR|CIF|FOB|EXW|DAP|DPU|FCA|CIP)\s+/i, '').trim();
}

export function cleanMarksAndNos(text?: string): string {
  if (!text) return '';
  const lines = text.split('\n');
  const resultLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const u = line.toUpperCase();

    // Do NOT strip TOTAL GROSS WT or TOTAL NET WT if it contains text or weight
    // Only omit orphan header labels like "CONTAINER NO/SEAL NO :" at the end of string when empty
    if ((u === 'CONTAINER NO/SEAL NO :' || u === 'CONTAINER NO / SEAL NO :' || u === 'CONTAINER NO :') && i === lines.length - 1) {
      continue;
    }

    resultLines.push(line);
  }

  return resultLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}


export function formatAddressMultiline(addr?: string): string {
  if (!addr) return '';
  if (addr.includes('\n')) return addr;
  const parts = addr.split(',').map(s => s.trim()).filter(Boolean);
  if (parts.length <= 2) return addr;
  const lines = [];
  for (let i = 0; i < parts.length; i += 2) {
    const chunk = parts.slice(i, i + 2).join(', ');
    lines.push(chunk + (i + 2 < parts.length ? ',' : ''));
  }
  return lines.join('\n');
}


export function generateInvoiceNumber(contractNo?: string): string {
  let seq = '0403';
  if (contractNo) {
    // Extract 4 digit number from contract string like S/0403/25-26 -> '0403'
    const match = contractNo.match(/(?:\/|^[A-Za-z]?\/?)(\d{4})(?:\/|$)/) || contractNo.match(/\b(\d{4})\b/) || contractNo.match(/\d{4}/);
    if (match) {
      seq = match[1] || match[0];
    } else {
       const cleaned = contractNo.replace(/[^a-zA-Z0-9]/g, '');
       if (cleaned) {
          seq = cleaned.slice(-4).padStart(4, '0');
       }
    }
  }
  
  const d = new Date();
  const year = d.getFullYear();
  const month = d.getMonth();
  
  // Financial year in India runs April to March
  let startYear = year;
  if (month < 3) {
    startYear = year - 1;
  }
  
  const yy1 = startYear.toString().slice(-2);
  const yy2 = (startYear + 1).toString().slice(-2);
  
  return `LOL/${seq}/${yy1}-${yy2}`;
}

export function cleanConsignee(consignee: string): string {
  if (!consignee) return 'TO ORDER';
  const lines = consignee
    .split(/[\r\n]+/)
    .map(line => line
      .replace(/^consignee\s*:?\s*/i, '')
      .replace(/^consigned\s+to\s*:?\s*/i, '')
      .replace(/^made\s+out\s+to\s*:?\s*/i, '')
      .replace(/(?:[\s,.-]*)(?:INDIAN\s+ORIGIN|INDIA\s+ORIGIN|COUNTRY\s+OF\s+ORIGIN[:\s]+INDIA)/gi, '')
      .trim()
    )
    .filter(Boolean);

  if (lines.length === 0) return 'TO ORDER';

  if (/^to\s+(?:the\s+)?order\s+of\s*/i.test(lines[0])) {
    lines[0] = lines[0].replace(/^to\s+(the\s+)?order\s+of\s*/i, (_m: string, the?: string) => (the ? 'TO THE ORDER OF ' : 'TO ORDER OF ')).trim();
  } else if (/^to\s+(?:the\s+)?order$/i.test(lines[0])) {
    lines[0] = 'TO ORDER';
  }

  return lines.join('\n');
}

export function buildBankConsignee(
  issuingBank?: { name?: string; address?: string; city?: string; country?: string },
  consigneeClauseText?: string,
  draftConsignee?: string,
  applicant?: { name?: string; address?: string; country?: string; bin?: string }
): string {
  let bankName = issuingBank?.name || '';
  let bankAddr = issuingBank?.address || '';
  let bankCity = issuingBank?.city || '';
  let bankCountry = issuingBank?.country || '';

  if (consigneeClauseText) {
    const raw = consigneeClauseText;
    const bankMatch = raw.match(
      /(?:consigned\s+to\s*(?:the\s+order\s+of)?|made\s+out\s+to\s+(?:the\s+)?order\s+of|to\s+(?:the\s+)?order\s+of)\s+([^,;.]+?(?:bank|plc|ltd|limited|corporation|inc|n\.?a\.?|co\.)[^,;.]*)/i
    );
    if (bankMatch) {
      const party = bankMatch[1].trim();
      if (!/issuing\s+bank/i.test(party)) {
        bankName = party;
      }
    }
  }

  if (bankName) {
    const cleanBank = bankName.replace(/^to\s+order\s+of\s*/i, '').trim().toUpperCase();
    const lines = [`TO ORDER OF\n${cleanBank}`];

    const addrParts: string[] = [];
    if (bankAddr) {
      if (bankAddr.includes('\n')) {
        bankAddr.split(/[\n\r]+/).map(l => l.trim()).filter(Boolean).forEach(l => addrParts.push(l));
      } else if (bankAddr.includes(',')) {
        bankAddr.split(',').map(p => p.trim()).filter(Boolean).forEach(p => addrParts.push(p));
      } else {
        addrParts.push(bankAddr.trim());
      }
    }
    if (bankCity && !addrParts.some(p => p.toUpperCase().includes(bankCity.toUpperCase()))) {
      addrParts.push(bankCity.trim());
    }
    if (bankCountry && !addrParts.some(p => p.toUpperCase().includes(bankCountry.toUpperCase()))) {
      addrParts.push(bankCountry.trim());
    }
    if (addrParts.length > 0) {
      lines.push(addrParts.join('\n'));
    }
    return lines.join('\n');
  }

  if (draftConsignee && draftConsignee.trim() && draftConsignee.trim() !== 'TO ORDER') {
    return cleanConsignee(draftConsignee);
  }

  return 'TO ORDER';
}

/**
 * Main-carriage mode. The transport document the LC calls for in 46A decides it (truck receipt /
 * bill of lading / air waybill); otherwise the route. Pre-carriage is the inland leg to the port
 * (often "BY TRUCK" on sea shipments), so it is deliberately not considered.
 */
export function detectTransportMode(
  portOfLoading: string,
  portOfDischarge: string,
  vessel = '',
  lc?: Pick<LCDetails, 'field46AClauses'> | null
): { modeLabel: string; isRoad: boolean } {
  const transportDoc = (lc?.field46AClauses || []).map(c => c.verbatimText).join(' ').toUpperCase();
  if (/TRUCK\s+RECEIPT|LORRY\s+RECEIPT|ROAD\s+TRANSPORT\s+DOCUMENT|\bL\/R\b/.test(transportDoc)) {
    return { modeLabel: 'By Road/Truck', isRoad: true };
  }
  if (/AIR\s*WAY\s*BILL|AIRWAY\s*BILL|\bAWB\b/.test(transportDoc)) return { modeLabel: 'By Air', isRoad: false };
  if (/BILLS?\s+OF\s+LADING|\bB\/L\b/.test(transportDoc)) return { modeLabel: 'By Sea', isRoad: false };

  const combined = `${portOfLoading} ${portOfDischarge} ${vessel}`.toUpperCase();
  if (
    combined.includes('PETRAPOLE') ||
    combined.includes('BENAPOLE') ||
    combined.includes('LAND PORT') ||
    combined.includes('BY ROAD') ||
    combined.includes('TRUCK') ||
    combined.includes('BORDER')
  ) {
    return { modeLabel: 'By Road/Truck', isRoad: true };
  }
  if (combined.includes('AIR') || combined.includes('FLIGHT') || combined.includes('AIRPORT')) {
    return { modeLabel: 'By Air', isRoad: false };
  }
  return { modeLabel: 'By Sea', isRoad: false };
}

/**
 * Weights as on the pre-shipment invoice and every Lahoti document: "7,755.500 KGS".
 * Fixed en-US format so the browser's language never changes the separators.
 */
export function formatKgs(kg: number | string | null | undefined): string {
  const n = Number(kg);
  if (kg == null || kg === '' || !Number.isFinite(n)) return '';
  return `${n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} KGS`;
}

export function numberToWords(num: number, currency = 'USD'): string {
  if (num === undefined || num === null || isNaN(num)) return '';

  const ones = [
    '', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
    'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'
  ];
  const tens = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];

  const convertBelowThousand = (n: number): string => {
    let s = '';
    if (n >= 100) {
      s += ones[Math.floor(n / 100)] + ' HUNDRED ';
      n %= 100;
    }
    if (n > 0) {
      if (n < 20) {
        s += ones[n] + ' ';
      } else {
        s += tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] + ' ' : ' ');
      }
    }
    return s.trim();
  };

  const inWordsInternational = (n: number): string => {
    if (n === 0) return 'ZERO';
    let res = '';

    const billions = Math.floor(n / 1000000000);
    n %= 1000000000;
    const millions = Math.floor(n / 1000000);
    n %= 1000000;
    const thousands = Math.floor(n / 1000);
    n %= 1000;
    const remainder = n;

    if (billions > 0) {
      res += convertBelowThousand(billions) + ' BILLION ';
    }
    if (millions > 0) {
      res += convertBelowThousand(millions) + ' MILLION ';
    }
    if (thousands > 0) {
      res += convertBelowThousand(thousands) + ' THOUSAND ';
    }
    if (remainder > 0) {
      res += convertBelowThousand(remainder) + ' ';
    }
    return res.trim();
  };

  const inWordsIndian = (n: number): string => {
    if (n === 0) return 'ZERO';
    let res = '';
    if (n >= 10000000) {
      res += inWordsIndian(Math.floor(n / 10000000)) + ' CRORE ';
      n %= 10000000;
    }
    if (n >= 100000) {
      res += convertBelowThousand(Math.floor(n / 100000)) + ' LAKH ';
      n %= 100000;
    }
    if (n >= 1000) {
      res += convertBelowThousand(Math.floor(n / 1000)) + ' THOUSAND ';
      n %= 1000;
    }
    if (n >= 100) {
      res += ones[Math.floor(n / 100)] + ' HUNDRED ';
      n %= 100;
    }
    if (n > 0) {
      if (n < 20) {
        res += ones[n] + ' ';
      } else {
        res += tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] + ' ' : ' ');
      }
    }
    return res.trim();
  };

  const integerPart = Math.floor(num);
  const decimalPart = Math.round((num - integerPart) * 100);

  const currUpper = (currency || 'USD').toUpperCase();
  const isINR = currUpper === 'INR';

  // Lahoti format: "US DOLLAR TWENTY ONE THOUSAND ... AND SIXTY EIGHT CENTS ONLY"
  const prefix = currUpper === 'USD' ? 'US DOLLAR ' : currUpper === 'INR' ? 'INR ' : currUpper + ' ';
  const mainWords = isINR ? inWordsIndian(integerPart) : inWordsInternational(integerPart);

  let words = prefix + mainWords;
  if (decimalPart > 0) {
    const decWords = convertBelowThousand(decimalPart);
    if (currUpper === 'INR') {
      words += ' AND PAISE ' + decWords;
    } else if (currUpper === 'GBP') {
      words += ' AND ' + decWords + ' PENCE';
    } else {
      words += ' AND ' + decWords + ' CENTS';
    }
  }

  return words.trim() + ' ONLY';
}

/**
 * Lahoti's own fixed company particulars (printed on every document). Values read from an
 * uploaded document always win over these.
 */
export const LAHOTI_EXPORTER: ExporterParty = {
  name: 'LAHOTI OVERSEAS LIMITED',
  address: '307, ARUN CHAMBERS,\nTARDEO ROAD,\nMUMBAI-400034, INDIA.',
  tel: '91-22-40500100 TO 40500199',
  fax: '91-22-40500150',
  email: 'umesh@lahotioverseas.com',
  web: 'www.lahotioverseas.com',
  cin: 'L74999MH1995PLC087643',
  gstin: '27AAACL2578H1ZE',
  taxId: '27AAACL2578H1ZE',
  pan: 'AAACL2578H'
};

export const LAHOTI_DOCS_EMAIL = 'docs1@lahotioverseas.com';

const INVOICE_DECLARATION =
  'We declare that this invoice shows the actual price of the goods\ndescribed and that all particulars are true and correct';

/**
 * Fallback draft when only the sale contract is available. Shipment facts (packages, weights,
 * marks, freight) are NOT in a contract, so they are left empty for the pre-shipment invoice to fill.
 */
export function draftExportDocumentsFromContract(contract: SaleContractData): ExportData {
  const totalQty = contract.items.reduce((acc, it) => acc + (it.quantity || 0), 0);
  const totalAmount = contract.totalValue || contract.items.reduce((acc, it) => acc + (it.netValue || 0), 0);
  const currency = contract.orderCurrency || 'USD';
  const buyerNameAddr = [contract.buyer?.name, contract.buyer?.address].filter(Boolean).join('\n');

  return {
    exporter: mergeExporter(contract.exporter),
    invoiceNo: '',
    invoiceDate: '',
    exporterRef: '',
    irnno: '',
    buyersOrderNo: contract.contractNo || '',
    buyersOrderDate: contract.contractDate || '',
    otherReference: '',
    consignee: 'TO ORDER',
    buyerIfOtherThanConsignee: buyerNameAddr,
    countryOfOrigin: 'INDIAN ORIGIN',
    countryOfFinalDestination: contract.buyer?.country || '',
    termsOfDelivery: contract.deliveryTerms || '',
    preCarriageBy: '',
    placeOfReceiptByPreCarrier: '',
    vesselFlightNo: '',
    portOfLoading: cleanPort(contract.portOfLoading || ''),
    portOfDischarge: cleanPort(contract.portOfDelivery || ''),
    finalDestination: cleanPort(contract.portOfDelivery || ''),
    termsOfDeliveryAndPayment: [contract.deliveryTerms, contract.paymentTerms].filter(Boolean).join('\n'),
    lineItems: contract.items.map(item => ({
      marksAndNos: '',
      noAndKindOfPkg: '',
      description: [item.description, item.specification, item.composition, item.yarnDetails].filter(Boolean).join('\n'),
      quantity: item.quantity || 0,
      uom: item.uom || '',
      rate: item.unitPrice || 0,
      amount: item.netValue || Math.round((item.quantity || 0) * (item.unitPrice || 0) * 100) / 100,
      packageKind: inferPackageKind(contract.packingType || item.uom)
    })),
    packingRows: [],
    totalQuantity: totalQty,
    totalNetWtKg: null,
    totalGrossWtKg: null,
    totalAmount,
    currency,
    amountInWords: totalAmount ? numberToWords(totalAmount, currency) : '',
    declarationText: INVOICE_DECLARATION,
    rexNumber: contract.exporter?.rexNo || ''
  };
}

export const draftExportDataFromContract = draftExportDocumentsFromContract;

function mergeExporter(src?: Partial<ExporterParty> & { gstin?: string } | null): ExporterParty {
  const out: ExporterParty = { ...LAHOTI_EXPORTER };
  if (!src) return out;
  for (const [k, v] of Object.entries(src)) {
    if (typeof v === 'string' && v.trim()) (out as any)[k] = v.trim();
  }
  if (src.gstin && !src.taxId) out.taxId = src.gstin;
  return out;
}

function singularUom(uom: string): string {
  // "KGS." on the pre-shipment invoice (LOL/0204) is the same unit as "KGS"
  const u = (uom || '').trim().toUpperCase().replace(/\.+$/, '');
  if (/^YARDS?$|^YDS?$/.test(u)) return 'YARD';
  if (/^M(?:E)?T(?:E)?RS?$|^METERS?$/.test(u)) return 'MTR';
  if (/^KGS?$|^KILOGRAMS?$/.test(u)) return 'KG';
  if (/^PCS$|^PIECES?$/.test(u)) return 'PC';
  return u.replace(/S$/, '');
}

function pluralUom(uom: string): string {
  const s = singularUom(uom);
  if (s === 'YARD') return 'YARDS';
  if (s === 'MTR') return 'MTRS';
  if (s === 'KG') return 'KGS';
  if (s === 'PC') return 'PCS';
  return s ? `${s}S` : '';
}

/**
 * Maps the uploaded pre-shipment invoice (one shipment) into the editable export draft.
 * The LC supplies the commercial unit rate; the pre-shipment supplies everything physical.
 */
export function exportDataFromPreShipment(
  pre: PreShipmentInvoiceData,
  lc?: LCDetails | null,
  contract?: SaleContractData | null
): ExportData {
  lc = lc ? upperCaseLC(lc) : lc;
  const currency = pre.currency || lc?.currency || contract?.orderCurrency || 'USD';
  const qty = Number(pre.goodsQuantity) || 0;
  const amount = Number(pre.totalAmount) || 0;
  const uom = singularUom(pre.goodsQuantityUom || lc?.goodsQuantityUom || contract?.items?.[0]?.uom || '');
  const rate = Number(lc?.unitPrice) || Number(contract?.items?.[0]?.unitPrice) || (qty > 0 ? Math.round((amount / qty) * 10000) / 10000 : 0);
  // Several LC products: each line takes the price of the LC product it matches (yarn count / price / wording)
  const preItems = (pre.items || []).filter(it => Number(it.quantity) > 0 || it.description);
  const lcItems = lc ? lcGoodsItems(lc) : [];
  const matched = matchLcItems(lcItems, preItems.map((it, k) => ({ description: it.description, marks: it.marksAndNos || (k === 0 ? pre.marksAndNos : ''), rate: Number(it.rate) })));
  const itemRate = (it: PreShipmentItem, k: number) =>
    (matched[k] >= 0 && lcItems[matched[k]].unitPrice)
    || (lcItems.length > 1 ? Number(it.rate) : 0)
    || rate
    || Number(it.rate)
    || 0;
  const kind = (pre.packageKind || '').toUpperCase() || inferPackageKind(pre.marksAndNos);
  const marks = (pre.marksAndNos || '').trim();
  // The package range in the marks ("CARTON NOS : 1 - 480") is typed with the packing; a count read differently
  // off the invoice's package box (470 on LOL/0454) gives way to it.
  const marksRange = marks.match(/\bNOS?\.?\s*:?\s*\n?\s*1\s*(?:-|TO)\s*(\d+)\b/i);
  const count = (marksRange ? Number(marksRange[1]) : 0)
    || Number(pre.packageCount) || 0;
  const pkgText = count ? `${count} ${kind}` : kind;
  const firstMarkLine = marks.split('\n')[0]?.trim() || '';
  const buyerBlock = pre.buyer?.trim()
    || (lc?.applicant?.name
      ? [lc.applicant.name, applicantAddress(lc)].filter(Boolean).join('\n')
      : [contract?.buyer?.name, contract?.buyer?.address].filter(Boolean).join('\n'));
  const val = (v?: string | null) => (v || '').trim();
  const portOfLoading = val(pre.portOfLoading) || cleanPort(lc?.portOfLoading || contract?.portOfLoading || '');
  const portOfDischarge = val(pre.portOfDischarge) || cleanPort(lc?.portOfDischarge || contract?.portOfDelivery || '');
  // Land-port routes (Petrapole -> Benapole) move by truck, so a blank vessel box can still be filled
  const isRoad = detectTransportMode(portOfLoading, portOfDischarge, val(pre.vesselFlightNo), lc).isRoad;
  const terms = val(pre.termsOfDeliveryAndPayment)
    || (lc ? buildLcTerms(lc).block : [contract?.deliveryTerms, contract?.paymentTerms].filter(Boolean).join('\n'));

  return {
    exporter: mergeExporter(pre.exporter),
    invoiceNo: pre.invoiceNo || '',
    invoiceDate: pre.invoiceDate || '',
    exporterRef: '',
    irnno: val(pre.irnNo),
    buyersOrderNo: pre.buyersOrderNo || contract?.contractNo || '',
    contractNo: contract?.contractNo || '',
    ...(contract?.contractNos && contract.contractNos.length > 1 ? { contractNos: contract.contractNos } : {}),
    buyersOrderDate: val(pre.buyersOrderDate) || contract?.contractDate || '',
    otherReference: val(pre.otherReference),
    consignee: val(pre.consignee) || (lc ? buildLcConsignee(lc) : 'TO ORDER'),
    buyerIfOtherThanConsignee: buyerBlock,
    countryOfOrigin: val(pre.countryOfOrigin) || 'INDIAN ORIGIN',
    countryOfFinalDestination: val(pre.countryOfFinalDestination) || lc?.applicant?.country || contract?.buyer?.country || '',
    termsOfDelivery: terms,
    preCarriageBy: val(pre.preCarriageBy),
    placeOfReceiptByPreCarrier: val(pre.placeOfReceipt),
    vesselFlightNo: val(pre.vesselFlightNo) || (isRoad ? 'BY ROAD' : ''),
    portOfLoading,
    portOfDischarge,
    finalDestination: val(pre.finalDestination) || portOfDischarge,
    termsOfDeliveryAndPayment: terms,
    contractGoods: (contract?.items || []).map(it => it.description || '').filter(Boolean).join('\n'),
    lineItems: preItems.length > 1
      ? preItems.map((it, k) => ({
        marksAndNos: it.marksAndNos || (k === 0 ? marks : ''),
        noAndKindOfPkg: it.packageCount ? `${it.packageCount} ${(it.packageKind || kind).toUpperCase()}` : (k === 0 ? pkgText : ''),
        noOfCartons: it.packageCount || (k === 0 ? count : 0),
        packageKind: (it.packageKind || kind).toUpperCase(),
        cartonOption: (it.packageKind || kind).toUpperCase(),
        itemDescription1: (it.marksAndNos || '').split('\n')[0] || (k === 0 ? firstMarkLine : ''),
        description: it.description || '',
        quantity: Number(it.quantity) || 0,
        uom: singularUom(it.uom || uom),
        unitOfRate: singularUom(it.uom || uom),
        rate: itemRate(it, k),
        amount: Number(it.amount) || 0,
        hsCode: pre.hsnCode || '',
        grossWt: it.grossWeightKg ?? undefined,
        netWt: it.netWeightKg ?? undefined
      }))
      : [{
        marksAndNos: marks,
        noAndKindOfPkg: pkgText,
        noOfCartons: count,
        packageKind: kind,
        cartonOption: kind,
        itemDescription1: firstMarkLine,
        description: preItems[0]?.description || pre.customsDescription || '',
        quantity: qty,
        uom,
        unitOfRate: uom,
        rate: preItems[0] ? itemRate(preItems[0], 0) : rate,
        amount,
        hsCode: pre.hsnCode || '',
        grossWt: pre.grossWeightKg ?? undefined,
        netWt: pre.netWeightKg ?? undefined
      }],
    packingRows: [{
      lotNo: '01',
      count: '',
      noOfUnits: pkgText,
      containerSealNo: '',
      netWtKg: pre.netWeightKg ?? null,
      grossWtKg: pre.grossWeightKg ?? null
    }],
    totalQuantity: qty,
    totalNetWtKg: pre.netWeightKg ?? null,
    totalGrossWtKg: pre.grossWeightKg ?? null,
    totalCartons: count,
    totalAmount: amount,
    currency,
    amountInWords: amount ? numberToWords(amount, currency) : '',
    declarationText: INVOICE_DECLARATION,
    rexNumber: '',
    freightAmount: pre.freightAmount ?? undefined,
    insuranceAmount: pre.insuranceAmount ?? undefined,
    exchangeRate: pre.exchangeRate ?? undefined
  };
}

// ---------------------------------------------------------------------------
// LC text helpers
// ---------------------------------------------------------------------------

/**
 * The LC as amended. An MT707 "/REPALL/" in 45B / 46B / 47B replaces the whole field: the amendment then
 * carries the full new text (goodsDescriptionReplacement, replacesAll46A / replacesAll47A). Otherwise an
 * amended clause replaces the LC clause with the same id. 42C / 42A changes replace tenor / drawee.
 */
export function applyAmendments(lc: LCDetails, amendments: LCAmendment[] = []): LCDetails {
  let out: LCDetails = { ...lc };
  for (const raw of amendments) {
    const a = withRepallFromNarrative(raw, out);
    const patched = a.patchedClauses || [];
    const fieldOf = (c: LCClause) => ((c.field || c.id?.split('.')[0] || '').toUpperCase() === '46A' ? '46A' : '47A');
    const merge = (base: LCClause[], field: '46A' | '47A', replaceAll?: boolean): LCClause[] => {
      const p = patched.filter(c => fieldOf(c) === field);
      if (replaceAll && p.length) return p;
      const byId = new Map(base.map(c => [c.id, c]));
      p.forEach(c => {
        const old = byId.get(c.id);
        // "IN CLAUSE (02) PLEASE INSERT THE WORDS ... WITH THE EXISTING" (LOL/0204): when only the inserted
        // words came back, they are added to the clause instead of taking its place
        const oldText = (old?.verbatimText || '').replace(/\s+/g, ' ').trim();
        const newText = (c.verbatimText || '').replace(/\s+/g, ' ').trim();
        const fragment = oldText && newText && newText.length < oldText.length / 2
          && oldText.slice(0, 20).toUpperCase() !== newText.slice(0, 20).toUpperCase()
          && /\bINSERT|\bADD(?:ED)?\b.*\bWORDS?\b|\bWITH\s+THE\s+EXISTING\b/i.test(a.narrative || '');
        let verbatimText = fragment ? `${oldText.replace(/[.\s]+$/, '')} AND ${newText}` : c.verbatimText;
        // The amendment's own words decide: "IN CLAUSE (02) UNDER F46A ... INSERT THE WORDS AS: ''X'' WITH THE EXISTING"
        // adds exactly X; a reading that brings in words found in neither the LC nor the amendment (an AI run-on,
        // LOL/0204: "... FORMALLY SET FORTH IN THIS DOCUMENTATION CLAUSE NO 02 ... TRANSIT PIPELINE ...") is not used
        if (oldText && inventedWords(verbatimText, `${oldText} ${a.narrative || ''}`) > 4) {
          const insert = amendmentInsert(a.narrative || '', field, c.clauseNumber ?? Number(String(c.id || '').split('.')[1]));
          verbatimText = insert ? withInsertedWords(oldText, insert) : old!.verbatimText;
        }
        byId.set(c.id, { ...(old || {}), ...c, verbatimText } as LCClause);
      });
      return Array.from(byId.values());
    };
    out = {
      ...out,
      field46AClauses: merge(out.field46AClauses || [], '46A', a.replacesAll46A),
      field47AClauses: merge(out.field47AClauses || [], '47A', a.replacesAll47A),
      ...(a.goodsDescriptionReplacement?.trim() ? { goodsDescriptionVerbatim: a.goodsDescriptionReplacement.replace(/^\s*\/REPALL\/\s*/i, '').trim(), goodsItems: undefined } : {}),
      ...(a.tenor?.trim() ? { tenor: a.tenor.trim() } : {}),
      ...(a.drawee?.trim() ? { drawee: a.drawee.trim() } : {})
    };
    out = withAmendedFields(out, a.changes || []);
  }
  return withApplicantContinuation(out);
}

/** Words (4+ letters) of a patched clause that appear neither in the clause it replaces nor in the amendment. */
function inventedWords(text: string, source: string): number {
  const words = (s: string) => s.toUpperCase().match(/[A-Z]{4,}/g) || [];
  const known = new Set(words(source));
  return new Set(words(text).filter(w => !known.has(w))).size;
}

/**
 * The inserted words joined to the clause; new H.S. codes take the place of the clause's old ones, as the clerk
 * types it (LOL/0204: "(BANGLADESH) 5205.24.00, (INDIA) 5205.24.10" -> "BANGLADESH HS CODE:5205.23.00 AND INDIA ...")
 */
function withInsertedWords(oldText: string, insert: string): string {
  const oldCodes = /\bH\.?\s*S\.?\s*CODE\s*(?:NO\.?)?\s*[:\-]?\s*(?:\(?[A-Z]+\)?\s*:?\s*\d{4}(?:\.\d{2}){1,3}\s*,?\s*(?:AND\s+)?)+/i;
  if (/\d{4}\.\d{2}/.test(insert) && oldCodes.test(oldText)) {
    return oldText.replace(oldCodes, `${insert.replace(/[.\s]+$/, '')} `).replace(/\s+([.,])/g, '$1').replace(/\s+$/, '');
  }
  return `${oldText.replace(/[.\s]+$/, '')} AND ${insert}`;
}

/** "IN CLAUSE (02) UNDER F46A OF THE LC PLEASE INSERT/ADD THE WORDS AS: ''X'' WITH THE EXISTING" -> X for that clause. */
export function amendmentInsert(narrative: string, field: '46A' | '47A', clauseNo?: number): string {
  if (!clauseNo || !Number.isFinite(clauseNo)) return '';
  const text = narrative.replace(/\s+/g, ' ');
  const re = new RegExp(String.raw`CLAUSE\s*(?:NO\.?\s*)?\(?\s*0*${clauseNo}\s*\)?\s*(?:UNDER|OF|IN)\s+(?:FIELD\s+)?F?\s*${field}\b[^'"\u2018\u201C]{0,80}?\b(?:INSERT|ADD)\b[^'"\u2018\u201C]{0,40}?(?:''|"|\u2018|\u201C|')\s*([^'"\u2019\u201D]{3,400}?)\s*(?:''|"|\u2019|\u201D|')\s*(?:WITH|TO|IN|AFTER)?\s*(?:THE\s+)?(?:EXISTING|END)`, 'i');
  return (text.match(re)?.[1] || '').trim().replace(/[.\s]+$/, '') + (text.match(re) ? '.' : '');
}

/**
 * The amendment's field changes, applied to the credit: a new value replaces the old one wherever the LC uses it.
 * - 44C latest shipment, 31D expiry (+ place), 48 presentation days, 34B new amount / 32B increase / 33B decrease,
 *   44E / 44F ports (LOL/0321, 0361: shipment and expiry dates extended)
 * - a changed wording ("BIN/VAT REG NO.000901658-0306" -> "...-0310", LOL/0457) replaced inside the clause it is in
 */
function withAmendedFields(lc: LCDetails, changes: LCAmendment['changes']): LCDetails {
  const out: LCDetails = { ...lc };
  // keep the LC's own date style: "260930" stays YYMMDD, "2026-09-30" stays ISO
  const asLcDate = (v: string, like: string) => {
    const m = v.match(/(\d{2})(\d{2})(\d{2})/);
    if (!m) return v.trim();
    return /^\d{4}-/.test(like || '') ? `20${m[1]}-${m[2]}-${m[3]}` : `${m[1]}${m[2]}${m[3]}`;
  };
  const money = (v: string) => Number((v.match(/\d[\d,]*(?:\.\d+)?/)?.[0] || '').replace(/,/g, '')) || 0;
  for (const ch of changes) {
    const field = String(ch.field || '').toUpperCase();
    const value = String(ch.newValue || '').trim();
    if (!value) continue;
    const tag = field.match(/^\s*(\d{2}[A-Z]?)\b/)?.[1] || '';
    if (tag === '44C') out.latestShipmentDate = asLcDate(value, lc.latestShipmentDate);
    else if (tag === '31D') {
      out.expiryDate = asLcDate(value, lc.expiryDate);
      const place = value.replace(/^\s*\d{6}\s*/, '').trim();
      if (place) out.expiryPlace = place;
    } else if (tag === '48') {
      const days = Number(value.match(/\d+/)?.[0]);
      if (days) out.presentationPeriodDays = days;
    } else if (tag === '34B' && money(value)) out.amount = money(value);
    else if (tag === '32B' && money(value)) out.amount = (Number(out.amount) || 0) + money(value);
    else if (tag === '33B' && money(value)) out.amount = Math.max(0, (Number(out.amount) || 0) - money(value));
    else if (tag === '44E') out.portOfLoading = value;
    else if (tag === '44F') out.portOfDischarge = value;
    // a wording changed inside a clause or 45A: swap the old words for the new ones where they stand
    const oldWords = String(ch.oldValue || '').replace(/\s+/g, ' ').trim();
    if (oldWords.length >= 8 && !/^\d{6}\w*$/.test(oldWords)) {
      const re = new RegExp(oldWords.split(' ').map(w => w.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&')).join('\\s+'), 'i');
      const swap = (c: LCClause): LCClause => (re.test(c.verbatimText) ? { ...c, verbatimText: c.verbatimText.replace(re, value) } : c);
      out.field46AClauses = (out.field46AClauses || []).map(swap);
      out.field47AClauses = (out.field47AClauses || []).map(swap);
      if (re.test(out.goodsDescriptionVerbatim || '')) out.goodsDescriptionVerbatim = (out.goodsDescriptionVerbatim || '').replace(re, value);
    }
  }
  return out;
}

/**
 * An MT707 whose 45B / 46B / 47B carry "/REPALL/" replaces the whole field. When the amendment reader left that
 * text in the narrative only (LOL/0321 3rd amendment: new 46A with new H.S. codes, nothing in patchedClauses),
 * the sections are read here: the one listing documents (draft, invoice, B/L, packing list ...) is 46A, the one
 * with quantities and prices is 45A, any other numbered list is 47A.
 */
const AMEND_DOC_WORDS = [/\bDRAFTS?\b|BILLS?\s+OF\s+EXCHANGE/i, /\bINVOICES?\b(?<!PROFORMA\s+INVOICES?)/i, /BILLS?\s+OF\s+L[AO]{1,2}DING|AIR\s*WAY\s*BILL|LORRY\s+RECEIPT|TRUCK\s+RECEIPT/i, /PACKING\s+LIST/i, /CERTIFICATE\s+OF\s+ORIGIN/i];
const CLAUSE_MARK = /(?:^|\n)[ \t]*(\(\s*(\d{1,2})\s*\)|(\d{1,2})[.)](?!\d))[ \t]*/g;
export function splitNumberedClauses(text: string, field: '46A' | '47A'): LCClause[] {
  const marks = Array.from(text.matchAll(CLAUSE_MARK));
  return marks.map((m, k) => {
    const n = Number(m[2] || m[3]);
    const body = text.slice(m.index! + m[0].length, k + 1 < marks.length ? marks[k + 1].index : undefined);
    return { id: `${field}.${n}`, field, clauseNumber: n, clauseMarker: m[1].trim(), verbatimText: body.split('\n').map(l => l.trim()).filter(Boolean).join('\n') } as LCClause;
  }).filter(c => c.verbatimText);
}
function withRepallFromNarrative(a: LCAmendment, lc: LCDetails): LCAmendment {
  const text = String(a.narrative || '');
  if (!/\/REPALL\//i.test(text)) return a;
  const has46 = (a.patchedClauses || []).some(c => /^46A/i.test(String(c.field || c.id)));
  const has47 = (a.patchedClauses || []).some(c => /^47A/i.test(String(c.field || c.id)));
  const out: LCAmendment = { ...a, patchedClauses: [...(a.patchedClauses || [])] };
  const sections = text.split(/\/REPALL\/\s*/i).slice(1).map(s => s.replace(/\n\s*\d{2}[A-Z]?\s*:[^\n]*$/s, '').trim()).filter(Boolean);
  sections.forEach((s, k) => {
    const docScore = AMEND_DOC_WORDS.filter(re => re.test(s)).length;
    const keep = (field: '46A' | '47A') => {
      const old = new Map(((field === '46A' ? lc.field46AClauses : lc.field47AClauses) || []).map(c => [c.id, c]));
      return splitNumberedClauses(s, field).map(c => ({ ...(old.get(c.id) || {}), ...c }) as LCClause);
    };
    if (docScore >= 2) {
      if (!has46) { out.replacesAll46A = true; out.patchedClauses!.push(...keep('46A')); }
    } else if (k === 0 && /\bQUANTITY|\bQTY\b|UNIT\s+PRICE|\bKGS?\b/i.test(s)) {
      if (!a.goodsDescriptionReplacement?.trim()) out.goodsDescriptionReplacement = s;
    } else if (!has47 && splitNumberedClauses(s, '47A').length) {
      out.replacesAll47A = true; out.patchedClauses!.push(...keep('47A'));
    }
  });
  return out;
}

/**
 * "2/SALE CONTRACT NO. S/0167/26-27" in 45A, while 46A asks for "CONTRACT NO. S/0167/26-27 DATED 09 SEPTEMBER 2026"
 * (LOL/0440): the contract line carries the date the LC gives it.
 */
function withContractDates(goods: string, clauses: LCClause[]): string {
  const DATE = String.raw`(\d{1,2}(?:ST|ND|RD|TH)?\s+[A-Z]{3,9}\.?,?\s+\d{4}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|[A-Z]{3,9}\.?\s+\d{1,2},?\s+\d{4})`;
  const clauseText = clauses.map(c => c.verbatimText).join(' ').replace(/\s+/g, ' ');
  return goods.split('\n').map(line => {
    const m = line.match(/\bCONTRACT\s+(?:NO\.?|NUMBER)\s*[:\-]?\s*([A-Z]{1,4}\/\d{3,5}[A-Z]?\/\d{2}-\d{2})\s*\.?\s*$/i);
    if (!m) return line;
    const ref = m[1].replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
    const date = clauseText.match(new RegExp(String.raw`${ref}\s*,?\s*(?:DATED|DTD\.?|DATE[D:]?|DT\.?)\s*:?\s*${DATE}`, 'i'))?.[1];
    return date ? `${line.replace(/[.\s]+$/, '')} DATED ${date.toUpperCase()}` : line;
  }).join('\n');
}

/** Lahoti types every document in capitals; an LC written in mixed case (LOL/0481) is printed the same way. */
export function upperCaseLC<T>(value: T): T {
  if (typeof value === 'string') return value.toUpperCase() as unknown as T;
  if (Array.isArray(value)) return value.map(upperCaseLC) as unknown as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, /^(?:id|field)$/.test(k) ? v : upperCaseLC(v)])) as T;
  }
  return value;
}

/**
 * Field 50 that runs out of room ends "CONTINUATION IN FIELD 47A" and goes on in a 47A clause
 * "CONTINUATION OF F50: FACTORY: ..." (LOL/0457): that text takes the place of the pointer in the address.
 */
const F50_POINTER = /^\s*\(?\s*(?:SEE\s+|PLEASE\s+SEE\s+)?(?:CONTINU(?:ATION|ED)|CONTD\.?)\s+(?:IN|AT|UNDER)\s+(?:FIELD\s+)?(?:F\s*)?47A\b.*$/i;
const F50_CONTINUED = /^\s*\+?\s*(?:\(?\d{1,2}\)\s*)?(?:CONTINU(?:ATION|ED)|CONTD\.?)\s+(?:OF\s+)?(?:FIELD\s+)?(?:F\s*)?50\b\s*[:\-]?\s*/i;
export const isF50Continuation = (text: string) => F50_CONTINUED.test(text || '');
function withApplicantContinuation(lc: LCDetails): LCDetails {
  const address = lc.applicant?.address || '';
  const lines = address.split('\n');
  const at = lines.findIndex(l => F50_POINTER.test(l));
  if (at < 0) return lc;
  const cont = (lc.field47AClauses || []).find(c => isF50Continuation(c.verbatimText));
  const rest = cont ? cont.verbatimText.replace(F50_CONTINUED, '').split('\n').map(l => l.trim()).filter(Boolean) : [];
  lines.splice(at, 1, ...rest);
  return { ...lc, applicant: { ...lc.applicant, address: lines.filter(l => l.trim()).join('\n') } };
}

export function allLCClauses(lc: LCDetails, amendments: LCAmendment[] = []): LCClause[] {
  const a = amendments.length ? applyAmendments(lc, amendments) : lc;
  return [...(a.field46AClauses || []), ...(a.field47AClauses || [])];
}

/**
 * The exporter's address: field 59, unless 47A gives it again in full ("BENEFICIARY'S ADDRESS: 307, ARUN CHAMBERS, ...",
 * LOL/0440; "PLS READ BENEFICIARY AS FOLLOWS: ...", LOL/0481). When 59 names only the town ("MUMBAI, INDIA"), the
 * pre-shipment invoice's address is used: the documents always carry the full address.
 */
export function beneficiaryAddress(lc: LCDetails, clauses: LCClause[], name: string, draftAddress?: string): string {
  const key = (t: string) => t.toUpperCase().replace(/[^A-Z0-9]/g, '');
  for (const c of clauses) {
    const t = c.verbatimText.trim().replace(/^\+?\s*(?:\(?\d{1,2}[).]\s*)?/, '');
    const m = t.match(/^(?:PLS\.?\s+|PLEASE\s+)?(?:TO\s+)?READ\s+(?:THE\s+)?BENEFICIARY'?S?\s+(?:NAME\s+(?:AND|&)\s+)?(?:FULL\s+)?(?:ADDRESS\s+)?AS\s+(?:FOLLOWS|UNDER|BELOW)\s*[:\-]?\s*([\s\S]+)$/i)
      || t.match(/^(?:THE\s+)?BENEFICIARY'?S?\s+(?:FULL\s+|COMPLETE\s+)?ADDRESS\s*(?:IS|SHOULD\s+BE\s+READ\s+AS|TO\s+BE\s+READ\s+AS)?\s*[:\-]\s*([\s\S]+)$/i);
    if (!m) continue;
    const lines = m[1].split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length && name && key(lines[0]).startsWith(key(name))) lines[0] = lines[0].slice(lines[0].toUpperCase().indexOf(name.toUpperCase()) + name.length).replace(/^[\s,.]+/, '');
    const addr = lines.filter(Boolean).join('\n');
    if (/\d/.test(addr)) return addr;
  }
  const own = (lc.beneficiary?.address || '').trim();
  const bare = own && !/\d/.test(own) && own.split(/[,\n]/).filter(p => p.trim()).length <= 3;
  return completeExporterAddress((bare ? draftAddress : own) || draftAddress || own, bare || !own);
}

/** Lahoti's registered address in full, as the final sets print it when the LC gives no street address. */
export const LAHOTI_REGISTERED_ADDRESS = '307, ARUN CHAMBERS, TARDEO ROAD,\nMUMBAI CENTRAL, MUMBAI,\nMAHARASHTRA, 400034, INDIA';

/**
 * The exporter address as LC field 59 writes it, short form included ("... MUMBAI-400034, INDIA.", LOL/0138, 0454:
 * the docs team accepts it), with a misspelt word put right ("MAHARASHTHA", LOL/0457). When 59 names only the town
 * ("MUMBAI, INDIA", LOL/0440) the full registered address is printed, as on that set. Any other address is left alone.
 */
export function completeExporterAddress(address: string, expand = false): string {
  const words = (t: string) => (t.toUpperCase().replace(/(\d)\s+(\d)/g, '$1$2').match(/[A-Z0-9]+/g) || []);
  const full = words(LAHOTI_REGISTERED_ADDRESS);
  const own = words(address);
  if (!own.length) return address;
  const near = (a: string, b: string) => a === b || (a.length >= 6 && editDistance(a, b, 1) <= 1);
  if (!own.every(w => full.some(f => near(w, f)))) return address;
  if (!full.every(f => own.some(w => near(w, f)))) return expand ? LAHOTI_REGISTERED_ADDRESS : address.replace(/[A-Za-z]{6,}/g, w => full.find(f => near(w.toUpperCase(), f)) || w);
  return address.replace(/[A-Za-z]{6,}/g, w => full.find(f => near(w.toUpperCase(), f)) || w);
}

/** SWIFT style YYMMDD as printed on the LC ("260416"). */
export function toSwiftDate(raw?: string): string {
  if (!raw) return '';
  const s = raw.trim();
  if (/^\d{6}$/.test(s)) return s;
  const d = parseTradeDate(s);
  if (!d) return s;
  return `${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

/** dd{sep}mm{sep}yyyy (or yy). Returns the input unchanged when it cannot be parsed. */
export function formatTradeDate(raw: string | undefined, sep = '/', shortYear = false): string {
  if (!raw) return '';
  const d = parseTradeDate(raw);
  if (!d) return raw;
  const yyyy = String(d.getFullYear());
  return [String(d.getDate()).padStart(2, '0'), String(d.getMonth() + 1).padStart(2, '0'), shortYear ? yyyy.slice(-2) : yyyy].join(sep);
}

const fmtMoney = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export interface LCIdentifiers {
  hsCode: string;
  tin: string;
  irc: string;
  applicantBin: string;
  applicantBinLabel?: string;
  issuingBankBin: string;
}

/** Pulls H.S. code, TIN, IRC and the applicant / issuing-bank BIN numbers out of the LC text. */
export function extractLCIdentifiers(lc: LCDetails, clauses: LCClause[] = allLCClauses(lc)): LCIdentifiers {
  const text = [lc.goodsDescriptionVerbatim, ...clauses.map(c => c.verbatimText)].filter(Boolean).join('\n');
  const hs = text.match(/H\.?\s*S\.?\s*CODE\s*(?:NO\.?)?\s*[:\-]?\s*(\d{4}(?:\.\d{2}){1,3}|\d{6,10})/i);
  const tin = text.match(/\bTIN\s*(?:NO\.?)?\s*[:\-]?\s*(\d[\d\-]{5,}\d)/i);
  const irc = text.match(/\bIRC\s*(?:NO\.?)?\s*[:\-]?\s*((?:[A-Z]{1,4}-?)?\d{4,})/i);

  let applicantBin = '';
  let roleBankBin = '';
  const bins: string[] = [];
  // "BIN NO.000443918-0101", "BIN-000000063-0002", "(BIN): 000002689-0002", "BIN (BUSINESS IDENTIFICATION NUMBER): 000368453-0103"
  // also "BIN/VAT REG.NO.000478608-0112" (LOL/0204)
  // "BIN NO: 001901948-0109 (NEW) / 001901948-0101 (OLD)" (LOL/0361): a changed BIN is quoted with both numbers, as the docs do
  const binRe = /\bBIN\b\s*\)?\s*(?:\([^)]{0,60}\)\s*)?(?:\/\s*VAT\s*(?:REG(?:ISTRATION)?\.?\s*)?)?(?:NO\.?|NUMBER)?\s*[:\-.]?\s*(\d{6,}-\d{2,}(?:\s*\(\s*(?:OLD|NEW)\s*\)\s*\/\s*\d{6,}-\d{2,}\s*\(\s*(?:OLD|NEW)\s*\))?)/gi;
  const binPair = (b: string) => b.replace(/\s*\(\s*(OLD|NEW)\s*\)\s*/gi, '($1)').replace(/\)\s*\/\s*/, ')/ ').toUpperCase();
  let m: RegExpExecArray | null;
  while ((m = binRe.exec(text))) {
    m[1] = binPair(m[1]);
    if (!bins.includes(m[1])) bins.push(m[1]);
    // The party a BIN belongs to is the nearest "APPLICANT" / "BANK" written before it in the same sentence
    const before = (text.slice(Math.max(0, m.index - 140), m.index).split(/\(\s*i+\s*\)|;|\n\s*[A-Z]\)|\.\s+(?=[A-Z])/i).pop() || '').toUpperCase();
    const appAt = before.lastIndexOf('APPLICANT');
    const bankAt = before.lastIndexOf('BANK');
    // Sonali style "TIN NO. ..., IRC NO. ..., BIN NO. ..." quotes the applicant's numbers without naming it
    const applicantIds = appAt < 0 && bankAt < 0 && /\b(?:TIN|IRC)\b/.test(before);
    if ((appAt >= 0 && appAt > bankAt) || applicantIds) {
      if (!applicantBin) applicantBin = m[1];
    } else if (bankAt >= 0 && !roleBankBin) {
      roleBankBin = m[1];
    }
  }
  // "VAT REGISTRATION NO(BIN) OF L/C APPLICANT 000495263-0403 AND ... OF L/C ISSUING BANK 000000248-0002"
  const byRole = (role: string) => text.match(new RegExp(String.raw`\bBIN\s*\)?\s*(?:NO\.?)?\s*OF\s+(?:THE\s+)?(?:L\/C\s+)?${role}\s*[:\-]?\s*(\d{6,}-\d{2,})`, 'i'))?.[1] || '';
  const roleApplicant = byRole('APPLICANT');
  const roleBank = byRole('ISSUING\\s+BANK');
  applicantBin = roleApplicant || applicantBin || (lc.applicant?.bin || '').replace(/^BIN\s*(?:NO\.?)?\s*[:\-]?\s*/i, '') || '';
  const issuingBankBin = roleBank || roleBankBin || bins.find(b => b !== applicantBin) || '';

  // The applicant's BIN is labelled as the LC labels it ("BIN/VAT REG.NO." on LOL/0204), else "BIN NO."
  const applicantBinLabel = applicantBin && new RegExp(String.raw`\bBIN\s*\/\s*VAT\s*REG(?:ISTRATION)?\.?\s*NO\.?\s*[:\-.]?\s*${applicantBin.slice(0, applicantBin.search(/\(|$/))}`, 'i').test(text)
    ? 'BIN/VAT REG.NO.' : 'BIN NO.';
  return {
    hsCode: hs?.[1] || '',
    tin: tin?.[1] || lc.applicant?.tin || '',
    irc: irc?.[1] || '',
    applicantBin,
    applicantBinLabel,
    issuingBankBin
  };
}

/**
 * The LC reference block Sonali/Bangladesh LCs require "in all documents"
 * (L/C no. & date, H.S. code, TIN, IRC, BIN, "opened under bond").
 */
/** What the LC requires to be quoted on every document, field by field. */
export interface LcReferenceParts {
  lcLine: string; // "LETTER OF CREDIT NUMBER 033026020021 DATE 260416"
  hsCode: string;
  tin: string;
  irc: string;
  bin: string;
  underBond: boolean;
  openedUnder?: string; // "THIS LC IS OPENED UNDER EDF FACILITY." (any scheme other than bond)
  coverNote: string; // "UIC/MCK/MC-0109/03/2026 DATED 12.03.2026"
  exportLcSc: string; // "ATL/ALDI/26/006 DATED 25.02.2026, ..."
  vatApplicant: string;
  vatIssuingBank: string;
}

export function lcReferenceParts(lc: LCDetails, ids: LCIdentifiers, clauses: LCClause[]): LcReferenceParts {
  const allText = clauses.map(c => c.verbatimText).join(' ').replace(/\s+/g, ' ');
  const roleBins = /BIN\s*\)?\s*(?:NO\.?)?\s*OF\s+(?:THE\s+)?(?:L\/C\s+)?ISSUING\s+BANK/i.test(allText);
  // An H.S. code already written in 45A is not repeated in the reference block
  const hsIn45A = /H\.?\s*S\.?\s*CODE/i.test(lc.goodsDescriptionVerbatim || '');
  const exportLc = allText.match(/EXPORT\s+L\/?C\s*\/?\s*S\/?C\s*NO\.?\s*(.*?)\s*MUST\s+BE\s+MENTIONED/i);
  const coverClause = clauses.map(c => c.verbatimText.replace(/\s+/g, ' ')).find(t => /MENTIONED\s+IN\s+ALL\s+DOCUMENTS/i.test(t) && /COVER\s*NOTE/i.test(t)) || '';
  const cover = coverClause.match(/COVER\s*NOTE\s*(?:NO\.?)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\/\-]+)\s*,?\s*(?:DTD\.?|DATED)\s*(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})/i);
  return {
    lcLine: `LETTER OF CREDIT NUMBER ${lc.lcNumber} DATE ${toSwiftDate(lc.issueDate)}`,
    hsCode: hsIn45A ? '' : ids.hsCode,
    tin: ids.tin,
    irc: ids.irc,
    bin: roleBins ? '' : ids.applicantBin,
    underBond: clauses.some(c => /OPENED\s+UNDER\s+BOND/i.test(c.verbatimText)),
    openedUnder: clauses.map(c => c.verbatimText.replace(/\s+/g, ' ').trim().replace(/^\(?\d{1,2}\)\s*/, ''))
      .find(t => /^THIS\s+L\/?C\s+IS\s+(?:OPENED|ISSUED|ESTABLISHED)\s+UNDER\s+(?!BOND\b)/i.test(t))?.replace(/\.?$/, '.') || '',
    coverNote: cover ? `${cover[1]} DATED ${cover[2]}` : '',
    exportLcSc: exportLc ? exportLc[1].replace(/\s+(?=[A-Z]{2,}\/)/g, ', ').trim() : '',
    vatApplicant: roleBins ? ids.applicantBin : '',
    vatIssuingBank: roleBins ? ids.issuingBankBin : ''
  };
}

// ---------------------------------------------------------------------------
// H.S. codes: the LC's, for the shipped product only; or, when the LC gives none, the pre-shipment HSN
// ---------------------------------------------------------------------------

const HS_CODE = String.raw`\d{4}\s?\.?\s?\d{2}(?:\s?\.?\s?\d{2,4})?`;
const HS_QUALIFIER = /^(?:INDIA|INDIAN|EXPORTER'?S?|IMPORTER'?S?|EXPORTING|IMPORTING|BANGLADESH|VIETNAM|GERMANY|CHINA|NEPAL|EGYPT|TURKEY|[A-Z]+(?:LAND|STAN|IA))$/i;

/**
 * Every H.S. code the LC states, kept for the shipped heading (first 6 digits of the pre-shipment HSN), with the
 * labels the LC gives: "INDIA H.S.CODE:5205.13.10,5205.23.10 AND BANGLADESH H.S.CODE: 5205.13.00,5205.23.00"
 * (LOL/0321) gives "INDIA H.S. CODE: 5205.23.10, BANGLADESH H.S. CODE: 5205.23.00"; codes labelled one by one
 * ("5205.34.00(IMPORTER), 5205.34.10(EXPORTER)") keep their labels. Empty when the LC states none.
 */
export function lcHsCodeText(text: string, hsPrefix = ''): string {
  const t = (text || '').replace(/\s+/g, ' ');
  const one = String.raw`(?:${HS_CODE})(?:\s*\([A-Z ]+\))?`;
  const re = new RegExp(String.raw`(?:\b([A-Z]+)\s+)?H\.?\s*S\.?\s*CODES?\s*(?:NO\.?|NUMBER)?\s*[:\-.]?\s*(${one}(?:\s*[,\/]\s*${one})*)`, 'gi');
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const m of t.matchAll(re)) {
    const codes = m[2].split(/\s*[,\/]\s*/).map(c => c.trim().replace(/(?<=[\d.])\s+(?=[\d.])/g, '')).filter(Boolean);
    const keep = codes
      .filter(c => !hsPrefix || c.replace(/\D/g, '').startsWith(hsPrefix))
      .filter(c => !seen.has(c.replace(/\D/g, '')));
    keep.forEach(c => seen.add(c.replace(/\D/g, '')));
    if (!keep.length) continue;
    const qual = m[1] && HS_QUALIFIER.test(m[1]) ? `${m[1].toUpperCase()} ` : '';
    parts.push(`${qual}H.S. CODE: ${keep.join(', ')}`);
  }
  return parts.join(', ');
}

/**
 * Exporter HSN for a cotton yarn the pre-shipment invoice does not code itself (a second count in the same
 * shipment, LOL/0481: NE 36/1 next to NE 30/1 52052310): heading 5205 by combed / carded, single / multiple and
 * the count (metric number = 1.6934 x Ne), keeping the invoice HSN's national digits. '' for anything else.
 */
export function cottonYarnHsn(description: string, invoiceHsn: string): string {
  const base = (invoiceHsn || '').replace(/\D/g, '');
  const m = (description || '').match(/\bNE\s*(\d+)\s*\/\s*(\d+)/i);
  if (!m || !base.startsWith('5205') || base.length < 6) return '';
  const ne = Number(m[1]);
  const ply = Number(m[2]);
  const combed = /\bCOMBED\b/i.test(description) && !/\bCARDED\b/i.test(description);
  const nm = ne * 1.6934;
  const digit = nm <= 14 ? 1 : nm <= 43 ? 2 : nm <= 52 ? 3 : nm <= 80 ? 4 : 5;
  const group = (ply > 1 ? 3 : 1) + (combed ? 1 : 0);
  return `5205${group}${digit}${base.slice(6)}`;
}

/**
 * How each destination's clerk writes what the LC leaves open, as seen on the final sets:
 * - Vietnam (LOL/0440): H.S. code as the importer / exporter pair, "LETTER OF CREDIT NUMBER .. DATE .. OF <issuing bank>".
 * - Germany (LOL/0481) and other destinations: the exporter's code only, "HS CODE: 52052310".
 * Bangladesh LCs name their own codes and wording, which always win over this.
 */
export function destinationStyle(country: string): { hsPair: boolean; lcNumberWithBank: boolean } {
  const vietnam = /\bVIET\s*NAM\b/i.test(country || '');
  return { hsPair: vietnam, lcNumberWithBank: vietnam };
}

/** "H.S. CODE: 52051300(IMPORTER), H.S.CODE:52051310(EXPORTER)" (LOL/0440), or "HS CODE: 52052310" (LOL/0481): the HSN as Lahoti prints it when the LC names no code. */
export function hsnPairText(hsn: string, pair = true): string {
  const code = (hsn || '').replace(/\D/g, '');
  if (code.length < 6) return '';
  if (!pair) return `HS CODE: ${code}`;
  return code.length > 6
    ? `H.S. CODE: ${code.slice(0, 6)}${'0'.repeat(code.length - 6)}(IMPORTER), H.S.CODE:${code}(EXPORTER)`
    : `H.S. CODE: ${code}`;
}

/** "H.S.CODE NO. 5209.12.00, TIN NO. 714245426517," / "IRC NO. BA-0169290, BIN NO. 000358148-0303." */
export function formatIdLines(p: { hsCode?: string; tin?: string; irc?: string; bin?: string }): string[] {
  const parts = [
    p.hsCode && (/H\.?\s*S\.?\s*CODE/i.test(p.hsCode) ? p.hsCode : `H.S.CODE NO. ${p.hsCode}`),
    p.tin && `TIN NO. ${p.tin}`,
    p.irc && `IRC NO. ${p.irc}`,
    p.bin && `BIN NO. ${p.bin}`
  ].filter(Boolean) as string[];
  const lines: string[] = [];
  for (let i = 0; i < parts.length; i += 2) {
    lines.push(parts.slice(i, i + 2).join(', ') + (i + 2 >= parts.length ? '.' : ','));
  }
  return lines;
}

/** The lines after the LC number line, in the order Lahoti prints them. */
function referenceTailLines(p: Omit<LcReferenceParts, 'lcLine'>): string[] {
  return [
    ...formatIdLines(p),
    p.underBond ? 'THIS L/C IS OPENED UNDER BOND.' : (p.openedUnder || ''),
    p.coverNote ? `INSURANCE COVER NOTE NO. ${p.coverNote}` : '',
    p.exportLcSc ? `EXPORT LC/S/C NO. ${p.exportLcSc}` : '',
    p.vatApplicant ? `VAT REG. NO. (BIN) OF L/C APPLICANT: ${p.vatApplicant}` : '',
    p.vatIssuingBank ? `VAT REG. NO. (BIN) OF L/C ISSUING BANK: ${p.vatIssuingBank}` : ''
  ].filter(Boolean);
}

/**
 * The LC reference block the LC requires "in all documents"
 * (L/C no. & date, H.S. code, TIN, IRC, BIN, "opened under bond", cover note, export LC/SC, VAT BINs).
 */
export function buildLcReferenceLines(lc: LCDetails, ids: LCIdentifiers, clauses: LCClause[]): string[] {
  const p = lcReferenceParts(lc, ids, clauses);
  return [p.lcLine, ...referenceTailLines(p)];
}

const INCOTERM_RE = /\b(?:CPT|CFR|CIF|FOB|FCA|CIP|DAP|DPU|EXW|DDP)[,\s]+[^\n]*?\(\s*INCOTERMS?\s*:?\s*\d{4}\s*\)/i;

export function extractIncotermLine(lc: LCDetails): string {
  const src = lc.goodsDescriptionVerbatim || '';
  // "... VIETNAM AS PER\nINCOTERMS 2020" (LOL/0440): the Incoterms edition stays with the term
  const m = src.match(INCOTERM_RE) || src.replace(/\s+/g, ' ').match(/\b(?:CPT|CFR|CIF|FOB|FCA|CIP|DAP|DPU|EXW|DDP)\s+[A-Z][A-Z ,]+?(?:\s*(?:AS\s+PER\s+)?\(?INCOTERMS?\s*\d{4}\)?|(?=\s*[.\n]|$|\s+(?:PROFORMA|AS\s+PER|LETTER|L\/C)\b))/) || src.match(/\b(?:CPT|CFR|CIF|FOB|FCA|CIP|DAP|DPU|EXW|DDP)\s+[A-Z][A-Z ,]+/);
  if (!m) return '';
  return m[0]
    .replace(/^([A-Z]{3})\s*,\s*/, '$1 ')
    .replace(/'\s*\./g, '.')
    .replace(/\.\s*(?=\()/g, ' ')
    .replace(/\s*,\s*/g, ', ').replace(/\s*\(\s*/g, ' (').replace(/\s+/g, ' ').replace(/[.\s]+$/, '').trim();
}

/**
 * Turns the LC 45A text (written for the whole LC) into the description for ONE shipment:
 * the LC-level "QTY ... RATE ..." and "TOTAL ... USD ..." statements are replaced by the
 * quantity actually shipped. Everything else stays verbatim as the LC wrote it.
 */
// "QTY 173,000 YARDS RATE 1.0100/YARD." / "QUANTITY: 63,957.60 KG, UNIT PRICE: 2.700 PER KGS"
const LC_QTY_SRC = String.raw`\b(?:TOTAL\s+)?Q(?:UANTITY|TY|NTY)\b\.?\s*[:\-]?\s*([\d,]+(?:\.\d+)?)\s*(YARDS?|YDS?|KGS?|KILOGRAMS?|MTRS?|METERS?|METRES?|PCS|PIECES|LBS|SQ\.?\s*M(?:TR|ETERS?)?S?)\b\.?(?:\s*,?\s*(?:@|AT)?\s*(?:THE\s+)?(?:UNIT\s+)?(?:RATE|PRICE)\s*[:\-]?\s*(?:OF\s+)?(?:[A-Z]{3}\s*)?([\d.,]+)\s*(?:(?:\/|PER)\s*[A-Z]+)?\.?)?`;
const LC_TOTAL_RE = /\bTOTAL\b[^\n]*?\b(?:USD|EUR|GBP)\s*[\d,]+(?:\.\d+)?\s*(?:\(\s*INCLUDING[^)]*\))?\.?/i;
const num = (s?: string) => Number(String(s || '').replace(/,/g, '')) || 0;
const fmtQty = (q: number, uom: string) => `QUANTITY: ${q.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${pluralUom(uom)}`;

/** One product found in the 45A text: its own lines, plus the quantity/price the LC states for it. */
export interface LcGoodsBlock {
  description: string;
  quantity: number;
  uom: string;
  unitPrice: number;
  /** lines the LC writes for this product after its quantity / price ("AS PER SALES CONTRACT S/0245/26-27 DT. 22.10.2026", LOL/0481) */
  tail?: string;
}

// A line with nothing in it but punctuation: the "." / "," paragraph breaks of a SWIFT 45A
const isSeparatorLine = (l: string) => !l.trim() || /^[\s.,:;\-+]+$/.test(l);
// What the LC says about one product's quantity besides the quantity itself: tolerance, unit price, amount, latest
// shipment date ("(+/-5 PCT)", "UNIT PRICE: 3.07 USD/KG", "AMOUNT: USD 138,518.40", "LATEST FOR SHIPMENT: 31-OCT-2026", LOL/0440).
// The documents state the quantity shipped instead, so these lines go with the quantity.
const QTY_ATTRIBUTE_LINE = /^\s*[+\-]?\s*(?:\(?\s*\+\s*\/?\s*-\s*\d+(?:\.\d+)?\s*(?:PCT|%|PERCENT)\s*\)?|(?:UNIT\s+)?PRICE\b|(?:TOTAL\s+)?(?:AMOUNT|AMNT|AMT)\b|(?:TOTAL\s+)?VALUE\b|LATEST\s+(?:FOR\s+|DATE\s+(?:OF|FOR)\s+)?SHIPMENT\b|TOLERANCE\b|[A-Z]{3}\s*[\d,]+(?:\.\d+)?\s*(?:\/|PER)\s*[A-Z]+\b)/i;
// "01.NE 26/1 ...", "1/SALE CONTRACT ...", "2) ...": where a product of a numbered 45A list starts
const ITEM_START_LINE = /^\s*\(?0?\d{1,2}\s*(?:[.)\/]|\s*-)\s*\S/;
// "NE 26/1 CCH-100 PCT COTTON ...": a product of an unnumbered list starts with its yarn count (LOL/0361)
const COUNT_START_LINE = /^\s*(?:NE|NM)\s*\d+(?:\.\d+)?\s*\/\s*\d/i;

/**
 * Splits 45A into its products and the text shared by all of them (end-use statement, proforma
 * invoice numbers, H.S. code, terms of delivery). Each product ends with its own quantity line.
 * Returns null when 45A lists a single product.
 */
export function splitLcGoods(raw45A: string): { blocks: LcGoodsBlock[]; common: string; head?: string } | null {
  const table = splitTableGoods(raw45A);
  if (table && table.blocks.length > 1) return table;
  const text = cleanGoodsDescriptionVerbatim(raw45A || '').replace(/\r/g, '');
  const matches = Array.from(text.matchAll(new RegExp(LC_QTY_SRC, 'gi')));
  if (matches.length < 2) return null;
  const blocks: LcGoodsBlock[] = [];
  let prevEnd = 0;
  // Past the quantity: the rest of its line and the product's own tolerance / price / amount / shipment-date lines
  const skipAttributes = (from: number) => {
    let at = from;
    const lineEnd = text.indexOf('\n', at);
    const rest = text.slice(at, lineEnd < 0 ? undefined : lineEnd);
    if (isSeparatorLine(rest) || QTY_ATTRIBUTE_LINE.test(rest) || /^\s*[,;]/.test(rest)) at = lineEnd < 0 ? text.length : lineEnd + 1;
    else return at;
    while (at < text.length) {
      const end = text.indexOf('\n', at);
      const line = text.slice(at, end < 0 ? undefined : end);
      if (!QTY_ATTRIBUTE_LINE.test(line)) break;
      at = end < 0 ? text.length : end + 1;
    }
    return at;
  };
  let head = '';
  matches.forEach((m, k) => {
    let lines = text.slice(prevEnd, m.index).split('\n').map(l => l.trim()).filter(l => !isSeparatorLine(l));
    // lines above the first numbered product belong to all of them ("YARN FOR 100 PERCENT EXPORT ORIENTED ...", LOL/0321)
    const first = lines.findIndex(l => ITEM_START_LINE.test(l) || COUNT_START_LINE.test(l));
    if (k === 0 && first > 0) {
      head = lines.slice(0, first).join('\n');
      lines = lines.slice(first);
    }
    blocks.push({
      description: lines.join('\n'),
      quantity: num(m[1]),
      uom: singularUom(m[2]),
      unitPrice: num(m[3])
    });
    prevEnd = skipAttributes(m.index! + m[0].length);
  });
  const common = text.slice(prevEnd).replace(LC_TOTAL_RE, '\n').split('\n').filter(l => !isSeparatorLine(l)).join('\n');
  return { blocks, common, ...(head ? { head } : {}) };
}

/** "5.000,00" / "16.800,00" / "3,360" written the European way in a row that uses it (LOL/0481); else "1,234.50". */
function rowNumber(s: string, european: boolean): number {
  const t = String(s || '').trim();
  if (!european) return num(t);
  return Number(t.replace(/\./g, '').replace(',', '.')) || 0;
}

// "112800.00 KG @3.13 USD 353064.00" / "5.000,00 KG USD 3,360 / KG USD 16.800,00" — one row of a 45A laid out as
// QUANTITY / RATE / AMOUNT columns
const TABLE_ROW_RE = /^\s*([\d.,]+)\s*(YARDS?|YDS?|KGS?|KILOGRAMS?|MTRS?|METERS?|METRES?|PCS|PIECES|LBS)\.?\s*(?:@\s*(?:[A-Z]{3}\s*)?|[A-Z]{3}\s+)([\d.,]+)(?:\s*(?:\/|PER)\s*[A-Z]+)?\s*(?:[A-Z]{3}\s*)?[\d.,]+\s*$/i;
const EUROPEAN_ROW = /\d\.\d{3},\d|\b\d{1,3},\d{2}\b(?![\d.,])|\b\d{1,3},\d{3}\s*(?:\/|PER)\b/;
const TABLE_HEADER_RE = /^\s*(?:QUANTITY|QTY)\s+(?:RATE|PRICE|UNIT\s+PRICE)\b/i;
const TABLE_TOTAL_RE = /^\s*TOTAL\s+(?:QUANTITY|QTY|PRICE|AMOUNT|VALUE)\b/i;

/**
 * 45A written as a table: an end-use line, then per product its description, a "QUANTITY RATE AMOUNT"
 * header and one row, then totals and the lines shared by all products. Paragraphs are split by "." lines.
 */
export function splitTableGoods(raw45A: string): { head: string; blocks: LcGoodsBlock[]; common: string } | null {
  const lines = (raw45A || '').replace(/\r/g, '').split('\n');
  const rows = lines.map((l, i) => (TABLE_ROW_RE.test(l) ? i : -1)).filter(i => i >= 0);
  if (!rows.length) return null;
  const isSep = isSeparatorLine;
  const blocks: LcGoodsBlock[] = [];
  const starts: number[] = [];
  let prev = -1;
  let headEnd = -1;
  rows.forEach((r, k) => {
    let e = r - 1;
    while (e > prev && TABLE_HEADER_RE.test(lines[e])) e--;
    let s = e;
    // back to the paragraph break; lines right after the previous row ("AS PER SALES CONTRACT ...") are that row's
    while (s - 1 > prev && !isSep(lines[s - 1]) && !/\.\s*$/.test(lines[s - 1])) s--;
    if (k === 0) headEnd = s;
    starts.push(s);
    const m = TABLE_ROW_RE.exec(lines[r])!;
    const european = EUROPEAN_ROW.test(lines[r]);
    blocks.push({
      description: lines.slice(s, e + 1).map(l => l.trim()).filter(l => l && !isSep(l)).join('\n'),
      quantity: rowNumber(m[1], european),
      uom: singularUom(m[2]),
      unitPrice: rowNumber(m[3], european)
    });
    prev = r;
  });
  // A product's own lines after its row, up to the paragraph break before the next product (or the shared text)
  let commonFrom = prev + 1;
  blocks.forEach((b, k) => {
    const from = rows[k] + 1;
    let to = k + 1 < rows.length ? starts[k + 1] : lines.findIndex((l, i) => i >= from && isSep(l));
    if (to < 0) to = from;
    const own = lines.slice(from, to).map(l => l.trim());
    const tail = own.slice(0, own.findIndex(isSep) < 0 ? own.length : own.findIndex(isSep)).filter(l => !TABLE_TOTAL_RE.test(l));
    if (tail.length) b.tail = tail.join('\n');
    if (k === blocks.length - 1) commonFrom = from + tail.length;
  });
  const head = cleanGoodsDescriptionVerbatim(lines.slice(0, Math.max(headEnd, 0)).join('\n'));
  const common = cleanGoodsDescriptionVerbatim(lines.slice(commonFrom).filter(l => !TABLE_TOTAL_RE.test(l) && !isSep(l)).join('\n'));
  return { head, blocks, common };
}

/** The LC's products: AI-extracted goodsItems when it found several, else parsed from the 45A text. */
export function lcGoodsItems(lc: LCDetails): LcGoodsBlock[] {
  const parsed = splitLcGoods(lc.goodsDescriptionVerbatim || '');
  if (parsed) return parsed.blocks;
  if ((lc.goodsItems?.length || 0) > 1) {
    // One product under two proformas ("AS PER PROFORMA INVOICE NO.S/0079/26-27 ... AND S/0078/26-27", LOL/0204)
    // comes back as two identical items with no quantity or price of their own: that is not a multi-product LC
    const key = (g: any) => `${String(g.description || '').replace(/\s+/g, ' ').trim().toUpperCase()}|${Number(g.quantity) || 0}|${Number(g.unitPrice) || 0}`;
    if (new Set(lc.goodsItems!.map(key)).size === 1) return [];
    return lc.goodsItems!.map(g => ({ description: g.description, quantity: Number(g.quantity) || 0, uom: singularUom(g.uom), unitPrice: Number(g.unitPrice) || 0 }));
  }
  return [];
}

/**
 * How Lahoti types LC text onto its documents. The wording stays the LC's; only the typing changes:
 * '' -> ", BENEFICIARY'S -> BENEFICIARYS, a space after commas, before brackets and after "NO.",
 * and yarn counts spaced out ("20OE X 20KW+70D" -> "20 OE X 20 KW + 70D").
 */
export function typesetLcLine(line: string): string {
  return line
    .replace(/''/g, '"')
    .replace(/(\w)['’]S\b/gi, '$1S')
    .replace(/,(?=[A-Z])/gi, ', ')
    .replace(/([A-Z])\(/gi, '$1 (')
    .replace(/\bNO\.(?=[A-Z0-9])/g, 'NO. ')
    .replace(/(\d)(OE|KW|KH|CW|CH|CD|CM|CC)\b/g, '$1 $2')
    .replace(/([A-Z])\+(\d+D)\b/g, '$1 + $2')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/** Lahoti's description column holds about 55 characters; sentences are re-broken to that width. */
export const DESC_LINE_WIDTH = 55;
export function wrapLine(text: string, width = DESC_LINE_WIDTH): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(' ').filter(Boolean)) {
    if (cur && cur.length + 1 + word.length > width) {
      out.push(cur);
      cur = word;
    } else {
      cur = cur ? `${cur} ${word}` : word;
    }
  }
  if (cur) out.push(cur);
  return out;
}

// Helvetica advance widths (1/1000 em) for the characters used on the documents
const HELVETICA_WIDTHS: Record<string, number> = {
  ' ': 278, A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833,
  N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611,
  '.': 278, ',': 278, ':': 278, ';': 278, '/': 278, '-': 333, '(': 333, ')': 333, "'": 191, '"': 355, '%': 889, '+': 584, '&': 667
};
const textEm = (s: string) => [...s].reduce((t, ch) => t + (HELVETICA_WIDTHS[ch] ?? (/\d/.test(ch) ? 556 : 500)), 0) / 1000;
/** The invoice description column: 69 mm of 6.2 pt Helvetica. */
const INVOICE_DESC_EM = 69 / (6.2 * 0.35278);

/** Breaks a sentence where the invoice description column (69 mm) runs out, as the printed invoice does. */
export function wrapToInvoiceColumn(text: string): string[] {
  const out: string[] = [];
  let cur = '';
  for (const word of text.split(' ').filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (cur && textEm(next) > INVOICE_DESC_EM) {
      out.push(cur);
      cur = word;
    } else {
      cur = next;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** LC wraps sentences at its column width; rejoin a line onto the previous one when that was cut short. */
function rejoinWrapped(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.replace(/[ \t]+/g, ' ').replace(/^\.(?=\S)/, '').trim();
    if (!line || line === '.') continue;
    const prev = out[out.length - 1];
    // a SWIFT line is 65 characters: when the next word would still have fitted, the LC broke the line on purpose
    // ("PACKING IN 12 LAYERS PALLETS WITH CARTON BOXES ON TOP" / "1 FCL X 40 HQ FT CONTAINER", LOL/0481)
    const fitted = prev && prev.length + 1 + line.split(' ')[0].length <= 65;
    if (prev && prev.length >= 50 && !fitted && !/[.:;)]$/.test(prev) && !/^[A-Z][A-Z .\/&]{1,30}:/.test(line)) out[out.length - 1] = `${prev} ${line}`;
    else out.push(line);
  }
  return out;
}

const COUNT_RE = /\bNE\s*(\d+)\s*\/\s*(\d+)/i;
const words = (s: string) => new Set((s.toUpperCase().match(/[A-Z]{3,}/g) || []));

/**
 * Which LC product each shipped line is. Yarn count (NE 30/1), then price, then wording decide.
 * Returns the LC product index per shipped line (-1 when the LC lists one product or none fits).
 */
export function matchLcItems(lcItems: LcGoodsBlock[], shipped: Array<{ description?: string; marks?: string; rate?: number }>): number[] {
  if (lcItems.length < 2) return shipped.map(() => -1);
  return shipped.map(s => {
    const text = `${s.description || ''}\n${s.marks || ''}`;
    const count = text.match(COUNT_RE);
    const sw = words(text);
    let best = -1;
    let bestScore = -Infinity;
    lcItems.forEach((it, i) => {
      let score = 0;
      const ic = it.description.match(COUNT_RE);
      if (count && ic) score += count[1] === ic[1] && count[2] === ic[2] ? 10 : -10;
      if (s.rate && it.unitPrice && Math.abs(s.rate - it.unitPrice) < 0.0005) score += 5;
      const iw = words(it.description);
      score += (3 * [...iw].filter(w => sw.has(w)).length) / Math.max(iw.size, 1);
      if (score > bestScore) { bestScore = score; best = i; }
    });
    return best;
  });
}

export interface ShippedLcItem {
  lcIndex: number;
  quantity: number;
  amount: number;
  uom: string;
  unitPrice: number; // the LC's price for this product
}

/** For an LC with several 45A products: what this shipment ships of each (grouped by LC product). Empty otherwise. */
export function shippedLcItems(lc: LCDetails, draft: Pick<ExportData, 'lineItems'>): ShippedLcItem[] {
  const items = lcGoodsItems(lc);
  if (items.length < 2) return [];
  const lines = (draft.lineItems || []).filter(li => Number(li.quantity) > 0);
  const idx = matchLcItems(items, lines.map(li => ({ description: li.description, marks: li.marksAndNos, rate: Number(li.rate) })));
  if (!lines.length || idx.some(i => i < 0)) return [];
  const out: ShippedLcItem[] = [];
  lines.forEach((li, k) => {
    const existing = out.find(o => o.lcIndex === idx[k]);
    const quantity = Number(li.quantity) || 0;
    const amount = Number(li.amount) || 0;
    if (existing) {
      existing.quantity += quantity;
      existing.amount += amount;
    } else {
      out.push({ lcIndex: idx[k], quantity, amount, uom: singularUom(li.uom || items[idx[k]].uom), unitPrice: items[idx[k]].unitPrice || Number(li.rate) || 0 });
    }
  });
  return out.sort((a, b) => a.lcIndex - b.lcIndex);
}

/**
 * 45A for ONE shipment of a multi-product LC: only the products shipped (each with the quantity
 * shipped), followed by the lines 45A states for all products.
 */
export function buildMultiItemGoodsDescription(lc: LCDetails, shipped: Array<{ lcIndex: number; quantity: number; uom: string; hsLine?: string }>): { perItem: string[]; common: string[] } | null {
  const parsed = splitLcGoods(lc.goodsDescriptionVerbatim || '');
  let blocks: LcGoodsBlock[];
  let common: string;
  let head = '';
  if (parsed) {
    ({ blocks, common } = parsed);
    head = parsed.head || '';
  } else if ((lc.goodsItems?.length || 0) > 1) {
    // Table-style 45A ("1 S/0467/25-26 Ne 16/1 1.680,00 2,85 4.788,00"): products come from the
    // AI's goodsItems; shared lines are whatever is neither a product line nor a table row.
    blocks = lcGoodsItems(lc);
    const itemLines = new Set(blocks.flatMap(b => b.description.split('\n').map(l => l.trim().toUpperCase())));
    common = cleanGoodsDescriptionVerbatim(lc.goodsDescriptionVerbatim || '')
      .split('\n')
      .filter(l => l.trim() && !itemLines.has(l.trim().toUpperCase()) && (l.match(/\d[\d.,]*/g) || []).length < 3)
      .join('\n')
      .replace(LC_TOTAL_RE, '\n');
  } else {
    return null;
  }
  const headLines = head ? rejoinWrapped(head).flatMap(l => wrapLine(typesetLcLine(l))) : [];
  const perItem = shipped
    .filter(s => blocks[s.lcIndex])
    .map((s, k) => [
      ...(k === 0 ? headLines : []),
      ...blocks[s.lcIndex].description.split('\n').map(typesetLcLine).filter(Boolean),
      s.quantity > 0 ? fmtQty(s.quantity, s.uom || blocks[s.lcIndex].uom) : '',
      // each product's own H.S. code when the LC names none (LOL/0481), then its own lines from 45A
      s.hsLine || '',
      ...(blocks[s.lcIndex].tail || '').split('\n').map(l => typesetLcLine(l.trim())).filter(Boolean)
    ].filter(Boolean).join('\n'));
  return { perItem, common: rejoinWrapped(shipmentWording(common)).flatMap(l => wrapLine(typesetLcLine(l))) };
}

/**
 * 45A speaks of the whole credit ("MUST BE IN ACCORDANCE WITH ..."); the invoice states what was shipped.
 * A stray closing quote before a full stop ("BANGLADESH'.") is a SWIFT typing slip.
 */
function shipmentWording(text: string): string {
  return text
    .replace(/\b(?:MUST|SHOULD|SHALL)\s+BE\s+IN\s+ACCORDANCE\b/gi, 'ARE IN ACCORDANCE')
    .split('\n').map(l => ((l.match(/'/g) || []).length === 1 ? l.replace(/(\w)'(?=\.)/, '$1') : l)).join('\n');
}

/**
 * The product line Lahoti adds above QUANTITY when the LC's 45A names no product ("YARN FOR 100 PCT.EXPORT ORIENTED
 * READYMADE GARMENTS INDUSTRY ... AS PER PROFORMA INVOICE", LOL/0204): the sale contract's wording of the yarn,
 * led by its count: "NE 28/1 100% BCI COTTON COMBED COMPACT GREY YARN ON CONE FOR KNITTING." '' when the 45A
 * already names a count, or the contract has no yarn count.
 */
export function contractProductLine(goods45A: string, contractGoods: string, shippedText = ''): string {
  if (COUNT_RE.test(goods45A || '')) return '';
  const count = (contractGoods || '').match(COUNT_RE) || (shippedText || '').match(COUNT_RE);
  if (!count) return '';
  const lines = (contractGoods || '').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const wording = lines.filter(l => !COUNT_RE.test(l)).sort((a, b) => b.length - a.length)[0]
    || lines.find(l => COUNT_RE.test(l)) || '';
  if (!wording) return '';
  const ne = `NE ${count[1]}/${count[2]}`;
  const line = COUNT_RE.test(wording) ? wording : `${ne} ${wording}`;
  return line.toUpperCase().replace(/[.\s]*$/, '.');
}

export function buildShipmentGoodsDescription(raw45A: string, quantity: number, uom: string, productLine = ''): string {
  const table = splitTableGoods(raw45A);
  if (table && table.blocks.length === 1) {
    const product = table.blocks[0].description;
    raw45A = [table.head, product, `QUANTITY ${table.blocks[0].quantity} ${table.blocks[0].uom}`, table.blocks[0].tail, table.common].filter(Boolean).join('\n');
  }
  let text = shipmentWording(cleanGoodsDescriptionVerbatim(raw45A || '').replace(/\r/g, ''));
  const qtyLine = [productLine, quantity > 0 ? fmtQty(quantity, uom) : ''].filter(Boolean).join('\n');

  const qtyRe = new RegExp(LC_QTY_SRC, 'i');
  const totalRe = LC_TOTAL_RE;

  text = text.replace(totalRe, '\n');
  if (qtyRe.test(text)) {
    text = text.replace(qtyRe, qtyLine ? `\n${qtyLine}\n` : '\n');
  } else if (qtyLine) {
    // before "SPECIFICATION, QUALITY ..." or the "THE QUANTITY, QUALITY, ... AS PER PROFORMA" sentence (LOL/0204)
    let specIdx = text.search(/SPECIFICATION\s*,\s*QUALITY/i);
    if (specIdx <= 0) {
      const m = /(^|\n)[ \t]*THE\s*(?:QUANTITY|PRICE|QUALITY)\s*,/i.exec(text);
      specIdx = m ? m.index + m[1].length : -1;
    }
    text = specIdx > 0 ? `${text.slice(0, specIdx)}\n${qtyLine}\n${text.slice(specIdx)}` : `${text}\n${qtyLine}`;
  }
  text = text.replace(/\s*(SPECIFICATION\s*,\s*QUALITY)/i, '\n$1');

  // The product lines above QUANTITY are kept as the LC lays them out; below it the LC only
  // wraps sentences at its column width, so rejoin each sentence onto one line.
  const lines = text.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);
  const qtyIdx = lines.findIndex(l => l.startsWith('QUANTITY:'));
  const head = lines.slice(0, qtyIdx + 1).map(typesetLcLine);
  const tail: string[] = [];
  let sentence = '';
  for (const line of lines.slice(qtyIdx + 1)) {
    sentence = sentence ? `${sentence} ${line}` : line;
    if (/\.\s*$/.test(line)) {
      tail.push(sentence);
      sentence = '';
    }
  }
  if (sentence) tail.push(sentence);
  return [...head, ...tail.flatMap(t => wrapLine(typesetLcLine(t)))].join('\n');
}

/** "MAHANA, DUPTARA, RUPGONJ, NARAYANGONJ, BANGLADESH" -> ["MAHANA, DUPTARA, RUPGONJ,", "NARAYANGONJ, BANGLADESH."] */
export function formatAddressLines(address: string, country?: string): string[] {
  const raw = (address || '').trim();
  if (!raw) return [];
  let lines: string[];
  if (raw.includes('\n')) {
    lines = raw.split('\n').map(l => l.trim().replace(/\s*,\s*/g, ', ').replace(/,\s*$/, ',')).filter(Boolean);
    // a house no. on a line of its own ("307" / "ARUN CHAMBERS TARDEO ROAD," in LC 59, LOL/0457) joins the next line
    lines = lines.reduce<string[]>((acc, l, k) => {
      if (k > 0 && /^\d{1,5}[A-Z]?,?$/i.test(lines[k - 1])) acc[acc.length - 1] = `${lines[k - 1].replace(/,$/, '')}, ${l}`;
      else acc.push(l);
      return acc;
    }, []);
  } else {
    const parts = raw.replace(/[.\s]+$/, '').split(',').map(p => p.trim()).filter(Boolean);
    if (country && !parts.some(p => p.toUpperCase().includes(country.toUpperCase()))) parts.push(country.toUpperCase());
    if (parts.length <= 2) {
      lines = [parts.join(', ')];
    } else {
      lines = [parts.slice(0, -2).join(', ') + ',', parts.slice(-2).join(', ')];
    }
  }
  if (country && !lines.some(l => l.toUpperCase().includes(country.toUpperCase()))) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,\s]+$/, '') + `, ${country.toUpperCase()}`;
  }
  const last = lines.length - 1;
  if (!/[.,]$/.test(lines[last])) lines[last] += '.';
  return lines;
}

/** Splits "SONALI BANK PLC.,LOCAL OFFICE, MOTIJHEEL C/A,DHAKA" into name + address lines. */
function formatPartyBlock(party: string, country?: string): string[] {
  const text = party.replace(/\s+/g, ' ').trim().replace(/[.,;\s]+$/, '');
  const nameMatch = text.match(/^(.*?\b(?:PLC|LTD|LIMITED|N\.A)\b\.?)(\s*,)?\s*(.*)$/i) || text.match(/^(.*?\bBANK\b)(\s*,)?\s*(.*)$/i);
  if (!nameMatch) return formatAddressLines(text, country);
  let name = nameMatch[1].trim();
  let rest = nameMatch[3].trim();
  // "... COMMERCIAL BANK-TAY NINH BRANCH" (LOL/0440): the branch written onto the name stays with it
  if (!nameMatch[2] && /^-\s*\S/.test(rest)) {
    const cut = rest.search(/,/);
    name = `${name}${cut < 0 ? rest : rest.slice(0, cut)}`.trim();
    rest = cut < 0 ? '' : rest.slice(cut + 1).trim();
    if (!rest) return [name.replace(/[.,]?$/, '.')];
  }
  if (!rest) return [name];
  return [name + (nameMatch[2] ? ',' : ''), ...formatAddressLines(rest, country)];
}

/**
 * LC 50 address without the company name, which the extraction sometimes repeats as its first line,
 * and without VAT / BIN / TIN numbers it sometimes pulls in from 46A / 47A: the BIN is printed on
 * its own line from the LC clauses, so leaving it in the address prints it twice.
 */
function applicantAddress(lc: Pick<LCDetails, 'applicant'>): string {
  const key = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const name = key(lc.applicant?.name || '');
  const lines = (lc.applicant?.address || '').split('\n')
    .map(l => l.replace(/[,;\s]*(?:VAT\s*REG|\(?\s*BIN\b|\bTIN\b).*$/i, '').trim())
    .filter(Boolean);
  while (name && lines.length && key(lines[0]) === name) lines.shift();
  return lines.join('\n');
}

/**
 * SWIFT field 59 sometimes runs the name into the address ("LAHOTI OVERSEAS LIMITED307,"):
 * keep the name up to its company suffix.
 */
function beneficiaryNameOnly(raw: string): string {
  const name = raw.replace(/\.\s*$/, '').trim();
  const m = name.match(/^(.*?\b(?:LIMITED|LTD\.?|PVT\.?\s*LTD\.?|PRIVATE\s+LIMITED|LLP|INC\.?|CORPORATION|CORP\.?|COMPANY|CO\.))(?=\s*[\d,]|$)/i);
  return (m ? m[1] : name).replace(/\.\s*$/, '').trim();
}

function applicantBlockLines(lc: LCDetails, bin: string, country: string, binLabel = 'BIN NO.'): string[] {
  const lines = [lc.applicant?.name || '', ...formatAddressLines(applicantAddress(lc), country)].filter(Boolean);
  if (bin) lines.push(`${binLabel} ${bin}`);
  return lines;
}

function findConsigneeParty(clauses: LCClause[]): string {
  for (const c of clauses) {
    const m = c.verbatimText.match(/(?:CONSIGNEE\s*[:\-]?\s*|CONSIGNED\s+|MADE\s+OUT\s+|ENDORSED\s+|DRAWN\s+)TO\s+(?:THE\s+)?ORDER\s+OF\s+([\s\S]*?)(?=[\s,]*\bMARK(?:ED|ING)\b|\s*,?\s*(?:AND\s+)?NOTIFY|[\s,]*\bSHOWING\b|[\s,]*\bBLANK\s+ENDORSED|[\s,]*\bINDICATING\b|$)/i);
    // the bank's BIN is printed on its own line from the LC identifiers
    if (m) return m[1].replace(/[\s,]*\(\s*BIN\b[^)]*\)/i, '').replace(/[\s,]*\bBIN\b\s*(?:NO\.?)?\s*[:\-.]?\s*\d{6,}-\d{2,}/i, '').trim().replace(/[\s,]+(?:AND)?$/i, '');
  }
  return '';
}

const COMPANY_SUFFIX = /\b(?:PLC|LTD|LIMITED|BANK|N\.A|INC|LLC|GMBH|CO\.|COMPANY|CORPORATION|CORP|APPLICANT)\b/i;

// A notify party named by its role in the credit; "US" / "OPENING BANK" are the issuing bank
const ROLE = String.raw`(?:THE\s+)?(?:L\/?C\s+|CREDIT\s+)?(ISSUING\s+BANK|OPENING\s+BANK|APPLICANT|US)`;
const ROLE_ONLY = new RegExp(String.raw`^${ROLE}(?:\s*\(?\s*(?:WITH|GIVING)\s+(?:FULL\s+|THEIR\s+|ITS\s+)?(?:NAME\s+AND\s+)?ADDRESS(?:ES)?\s*\)?)?[\s.,;:]*$`, 'i');
const ROLE_START = new RegExp(String.raw`^${ROLE}(?=[\s.,;:()]|$)`, 'i');
const roleName = (r: string) => (/APPLICANT/i.test(r) ? 'APPLICANT' : 'ISSUING BANK');

/** Text that is a whole party: a role ("APPLICANT"), or a name carrying a company word (LTD, PLC, BANK ...). */
function isParty(text: string): boolean {
  const t = text.trim().replace(/^[\s,;:\-]+|[\s,;:]+$/g, '');
  return ROLE_ONLY.test(t) || (COMPANY_SUFFIX.test(t) && !/^\W*$/.test(t));
}
/** Text that starts a new party: a role, or a company name ending within its first eight words. */
function startsParty(text: string): boolean {
  const t = text.trim();
  if (ROLE_START.test(t)) return true;
  const name = t.split(/[,\n(]/)[0];
  return COMPANY_SUFFIX.test(name) && name.split(/\s+/).length <= 8 && !/^(?:\d|ROAD|STREET|HOUSE|PLOT|FLOOR|BLOCK|SECTOR)\b/i.test(name);
}

/**
 * The notify parties in one "NOTIFY ..." text, split at every AND / & / AS WELL AS / ALSO that stands between two
 * whole parties: "APPLICANT AND ISSUING BANK", "APPLICANT AND AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH ..."
 * (LOL/0204), "LIBERTY KNITWEAR LTD., G-88/1 ... AND SHAHJALAL ISLAMI BANK PLC, ..." (0307), while "M S DYEING
 * PRINTING AND FINISHING LTD." (0394) or an address "ROAD 1 AND 2" stays in one piece.
 */
function splitNotifyText(text: string): string[] {
  const re = /\s*(?:\bAND\b|&|\bAS\s+WELL\s+AS\b|\bALSO\b|,)\s*(?:TO\s+)?(?:THE\s+)?/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const left = text.slice(0, m.index);
    const right = text.slice(m.index + m[0].length);
    // a comma ends a party only after a role ("APPLICANT, ISSUING BANK AND ..."); after a name it opens the address
    const comma = m[0].trim().startsWith(',');
    if (left.trim() && right.trim() && (comma ? ROLE_ONLY.test(left.trim()) : isParty(left)) && startsParty(right)) {
      return [left, ...splitNotifyText(right)];
    }
  }
  return [text];
}

/** "LC ISSUING BANK: DHAKA BANK PLC., GULSHAN BRANCH ..." -> the bank as written after its role (LOL/0457). */
export function stripRoleLabel(text: string): string {
  const m = text.match(new RegExp(String.raw`^${ROLE}\s*[:\-]\s*(\S.*)$`, 'is'));
  return m && isParty(m[2]) ? m[2].trim() : text;
}

/** Kept for the notify / consignee texts that list parties without the word NOTIFY. */
function splitPartiesOnAnd(text: string): string[] {
  return splitNotifyText(text);
}

/** The clause that names the notify parties: the transport-document clause first, else any clause with NOTIFY. */
function notifyClause(clauses: LCClause[]): LCClause | undefined {
  const withNotify = clauses.filter(cl => /\bNOTIFY(?:ING)?\b/i.test(cl.verbatimText));
  return withNotify.find(cl => /BILL\s+OF\s+LADING|\bB\/L\b|AIR\s*WAY\s*BILL|\bAWB\b|TRUCK|LORRY|ROAD\s+(?:TRANSPORT|CONSIGNMENT)|TRANSPORT\s+DOCUMENT|RAILWAY\s+RECEIPT|CARGO\s+RECEIPT|CONSIGNMENT\s+NOTE/i.test(cl.verbatimText))
    || withNotify[0];
}

export function findNotifyParts(clauses: LCClause[]): string[] {
  const c = notifyClause(clauses);
  if (!c) return [];
  const flat = c.verbatimText.replace(/\s+/g, ' ');
  const tidy = (parts: string[]) => parts
    .map(p => stripRoleLabel(p.replace(/^[\s,;:\-]+|[\s,;]+$/g, '').replace(/^(?:AND|&)\s+/i, '').trim()))
    .filter(p => p.length > 1)
    .map(p => (ROLE_ONLY.test(p) ? roleName(p) : p));
  // "MARKED APPLICANT AND ISSUING BANK WITH ADDRESS AS NOTIFY PARTY"
  const asNotify = new RegExp(String.raw`\b${ROLE}(?:\s+(?:AND|&)\s+${ROLE})?(?:\s+WITH\s+(?:FULL\s+)?ADDRESS(?:ES)?)?\s+AS\s+NOTIFY`, 'i').exec(flat);
  if (asNotify) return [asNotify[1], asNotify[2]].filter(Boolean).map(roleName);
  const after = c.verbatimText.slice(c.verbatimText.search(/\bNOTIFY/i))
    .replace(/^NOTIFY(?:ING)?\s*(?:PART(?:Y|IES))?\s*(?:IS|ARE|AS|TO\s+BE)?\s*[:\-]*\s*/i, '')
    // the clause often goes on with other B/L requirements after the notify address
    .split(/[\s,.]+(?=(?:MARKED|SHOWING|INDICATING|BEARING|EVIDENCING|STATING)\b|AND\s+MUST\b|AND\s+(?:SHOULD|SHALL)\b)/i)[0]
    .replace(/[.\s]+$/, '');
  // "(i) APPLICANT, (ii) SONALI BANK PLC. ..." / "1) ... 2) ..." numbered parties, each then split on AND
  // a marker stands on its own: "PLOT NO.7 SE(D)" (LOL/0457) is part of an address
  const numbered = after.split(/(?:^|(?<=[\s,;:]))\(\s*(?:i{1,3}|iv|v|[a-d]|[1-4])\s*\)|(?:^|\s)(?:[1-4]|[A-D])\)\s+/i);
  return tidy(numbered.flatMap(p => splitNotifyText(p.replace(/^[\s,;:\-]+|[\s,;]+$/g, ''))));
}

function destinationCountry(lc: LCDetails): string {
  if (lc.applicant?.country && lc.applicant.country.length > 2) return lc.applicant.country.toUpperCase();
  const pod = (lc.portOfDischarge || '').replace(/[.\s]+$/, '').split(',').map(s => s.trim()).filter(Boolean);
  return pod.length > 1 ? pod[pod.length - 1].toUpperCase() : '';
}

function normalizePort(port: string): string {
  return cleanPort(port || '').replace(/\s*,\s*/g, ', ').replace(/[.\s]+$/, '').toUpperCase();
}

// Old and new names of the same place, so "CHITTAGONG" on the pre-shipment matches the LC's "CHATTOGRAM"
const PLACE_ALIASES: Record<string, string> = { CHITTAGONG: 'CHATTOGRAM', BOMBAY: 'MUMBAI', MADRAS: 'CHENNAI', CALCUTTA: 'KOLKATA', SAIGON: 'HO CHI MINH' };
function placeKey(place: string): string {
  let first = (place || '').toUpperCase().split(',')[0].replace(/\b(?:SEA\s*)?PORT\b|\bBY\s+(?:SEA|AIR|ROAD)\b|[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
  Object.entries(PLACE_ALIASES).forEach(([oldName, newName]) => { first = first.replace(oldName, newName); });
  return first;
}

// Container terminals the pre-shipment invoice sometimes names instead of the port
const PORT_TERMINALS: Record<string, string> = {
  GTI: 'NHAVA SHEVA', JNPT: 'NHAVA SHEVA', JNPA: 'NHAVA SHEVA', JNPCT: 'NHAVA SHEVA', NSICT: 'NHAVA SHEVA', NSIGT: 'NHAVA SHEVA',
  NSFT: 'NHAVA SHEVA', BMCT: 'NHAVA SHEVA', 'NHAVA SHEVA (JNPT)': 'NHAVA SHEVA', MICT: 'MUNDRA', AMCT: 'MUNDRA', CITPL: 'CHENNAI'
};
function portFromTerminal(port: string, country: string): string {
  const name = PORT_TERMINALS[port.replace(/[.,\s]+$/, '').replace(/\s*,\s*INDIA$/, '').trim()];
  return name ? (country ? `${name}, ${country}` : name) : port;
}

/** Port as it goes on the documents: the LC's port, unless the LC only says "any port", then the actual one. */
function docPort(lcPort: string | undefined, actualPort: string | undefined, country: string): string {
  const lcClean = normalizePort((lcPort || '').replace(/\s+BY\s+(?:SEA|AIR|ROAD)\b/i, ''));
  const generic = !lcClean || /\bANY\b/.test(lcClean);
  const port = generic ? portFromTerminal(normalizePort(actualPort || ''), country) || lcClean : lcClean;
  // the actual port where the LC says "ANY PORT IN ..." also carries its country ("HOCHIMINH CITY, VIETNAM", LOL/0440)
  if (port && country && !port.includes(country) && (!generic || port !== lcClean)) return `${port}, ${country}`;
  return port;
}

/**
 * Shipping marks as on Lahoti's final documents: "COUNTRY OF ORIGIN: <origin>" under the count, and the
 * container no. and seal no. each on their own line ("ESGU1685765" / "EMCFLL2765").
 */
/**
 * E-mail copies always carry a sent time. When the clerk has not typed one in stage 4, an afternoon time
 * (02.00 PM - 05.55 PM) is picked from the invoice number, so it stays the same every time the set is built.
 */
export function defaultMailTime(seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const minutes = h % (4 * 12); // 48 five-minute slots from 2 PM
  const hour = 2 + Math.floor(minutes / 12);
  const min = (minutes % 12) * 5;
  return `${String(hour).padStart(2, '0')}.${String(min).padStart(2, '0')} PM`;
}

/** Levenshtein distance, stopping early once it exceeds `max`. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    if (Math.min(...cur) > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Marks are typed by hand on the pre-shipment invoice and carry its typos ("BCI COTTYON" on LOL/0454, where
 * the goods description says COTTON). A marks word that the shipment's own goods description never uses,
 * but that is one letter away from exactly one word it does use (two letters for long words), is taken
 * to be that word. Short words, numbers and codes are left alone.
 */
export function correctMarksSpelling(marks: string, referenceText: string): string {
  const vocab = new Set((referenceText.toUpperCase().match(/[A-Z]{4,}/g) || []));
  if (!vocab.size) return marks;
  return marks.replace(/\b[A-Za-z]{5,}\b/g, word => {
    const w = word.toUpperCase();
    if (vocab.has(w)) return word;
    const max = w.length >= 8 ? 2 : 1;
    const hits = [...vocab].filter(v => v[0] === w[0] && editDistance(w, v, max) <= max);
    return hits.length === 1 ? hits[0] : word;
  });
}

function buildMarks(baseMarks: string, originCountry: string, containerSeal?: string): string {
  const lines = (baseMarks || '').split('\n').map(l => l.trim()).filter(Boolean);
  if (originCountry && !lines.some(l => /COUNTRY\s+OF\s*(?:ORIGIN)?/i.test(l))) {
    // after the count lines, right above the package numbers ("CARTON NOS :" / "ROLL NOS :" / "C/NO.")
    const pkgNosAt = lines.findIndex((l, k) => k > 0 && /^(?:[A-Z]+\s+NOS?\b|C\/\s*NOS?\b|TOTAL\b|CONTAINER\b)/i.test(l));
    lines.splice(pkgNosAt > 0 ? pkgNosAt : Math.min(1, lines.length), 0, `COUNTRY OF ORIGIN: ${originCountry}`);
  }
  if (containerSeal) {
    const parts = containerSeal.split(/\s*\/\s*/).filter(Boolean);
    const idx = lines.findIndex(l => /^CONTAINER\s*NO/i.test(l));
    if (idx === -1) lines.push('CONTAINER NO/SEAL NO :', ...parts);
    else if (!parts.every(p => lines.slice(idx).join(' ').includes(p))) lines.splice(idx + 1, 0, ...parts);
  }
  return lines.join('\n');
}

/** "INDIAN ORIGIN" -> "INDIA" */
function originCountryOf(countryOfOrigin: string | undefined): string {
  return (countryOfOrigin || '').toUpperCase().replace(/\bORIGIN\b/, '').replace(/\bINDIAN\b/, 'INDIA').replace(/\s+/g, ' ').trim();
}

/** The LC's own name for its number: "DOCUMENTARY CREDIT NUMBER" / "L/C NO." / "LETTER OF CREDIT NO." */
function lcNumberLabel(text: string): string {
  const hits = [
    { at: text.search(/\bDOCUMENTARY\s+CREDIT\s+(?:NUMBER|NO\b)/i), label: 'DOCUMENTARY CREDIT NUMBER' },
    { at: text.search(/\bL\/C\s+(?:NUMBER|NO\b)|\bLC\s+(?:NUMBER|NO\b)/i), label: 'L/C NO.' },
    { at: text.search(/\bLETTER\s+OF\s+CREDIT\s+(?:NUMBER|NO\b)/i), label: 'LETTER OF CREDIT NO.' }
  ].filter(h => h.at >= 0).sort((a, b) => a.at - b.at);
  return hits[0]?.label || 'LETTER OF CREDIT NO.';
}

/** "INFO(AT)UNIONINSURANCEBD.COM" / "rd(AT)weberheusser-yarns.com" -> real addresses. */
function deobfuscateEmails(text: string): string {
  return (text || '')
    .replace(/([A-Z0-9._%+-]+)\s*[(\[]\s*AT?\s*[)\]]\s*([A-Z0-9.-]+\.[A-Z]{2,})/gi, (_m, user: string, domain: string) => `${user}@${domain}`.toLowerCase())
    .replace(/\b([A-Z0-9._%+-]+)\s+AT\s+([A-Z0-9-]+\.(?:COM|NET|ORG|CO|BD|IN)(?:\.[A-Z]{2})?)\b/gi, (_m, user: string, domain: string) => `${user}@${domain}`.toLowerCase())
    .replace(/(@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*?\.(?:COM|NET|ORG)(?:\.[A-Z]{2})?)\.(?=[A-Z0-9._%+-]+@)/gi, '$1 ');
}

function findEmails(text: string): string[] {
  return (text.match(/[A-Z0-9_%+-][A-Z0-9._%+-]*@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).map(e => e.toLowerCase());
}

/** Splits a "...TO THE APPLICANT E-MAIL:x, BANK... E-MAIL:y AND TO INSURANCE COMPANY: ... E-MAIL:z" clause into addressees. */
// "...DIRECTLY TO REPUBLIC INSURANCE PLC,...,DHAKA-1000,EMAIL.info@x.com, APPLICANT (EMAIL:a@y.net,b@y.net) AND US (EMAIL:c@z.com)"
function parseEmailRecipients(clauseText: string): Array<{ party: string; email: string }> {
  const out: Array<{ party: string; email: string }> = [];
  const text = clauseText.replace(/\s+/g, ' ');
  const EM = String.raw`[A-Z0-9_%+-][A-Z0-9._%+-]*@[A-Z0-9.-]+\.[A-Z]{2,}`;
  // "BY EMAIL: x", "E-MAIL ID: x", also "BY MAIL-APGIC AT BDCOM.COM" (LOL/0204)
  // the address may stand in brackets: "BY COURIER OR E-MAIL (SUPPLYCHAIN(AT)UNIONGROUP.COM)" (LOL/0457)
  const re = new RegExp(String.raw`\b(?:E-?\s*)?MAIL(?:\s+ID)?\s*[:\-.]?\s*\(?\s*(${EM}(?:\s*[,;\/]?\s*${EM})*)`, 'gi');
  let prevEnd = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let party = text.slice(prevEnd, m.index);
    const toIdx = party.search(/\bTO\s*(?:THE\s+)?(?:APPLICANT|INSURANCE\s+COMPANY)\b|\bINSURANCE\s+COMPANY\s*:/i);
    if (toIdx >= 0) party = party.slice(toIdx);
    party = party
      .replace(/^.*\bDIRECT(?:LY)?\s+TO\s+/i, '')
      .replace(/^.*?\b(?:ADVISED|SENT)\s+BY\s+\w+\s+/i, '')
      .replace(/^(?:THE\s+)?BENEFICIARY\b.*?\bTO\s+(?=\S)/i, '')
      .replace(/^[\s,;:()]*(?:AND\s+)?(?:TO\s+)?(?:THE\s+)?/i, '')
      .replace(/^INSURANCE\s+COMPANY\s*:\s*/i, '')
      // "... DHAKA-1212, BANGLADESH REFERRING COVER NOTE NUMBER ... BY e-mail: x" (LOL/0361): the address ends at the reference
      .replace(/[\s,;]*\b(?:REFERRING|QUOTING)\b.*$/i, '')
      .replace(/[\s,;:(.]*\bBY\s*$/i, '')
      .replace(/^[\s,;:()]+|[\s,;:().]+$/g, '');
    out.push({ party, email: m[1].split(/\s*[,;\/]\s*|\s+/).filter(Boolean).join('; ').toLowerCase() });
    prevEnd = m.index + m[0].length;
  }
  return out;
}

/** "DECLARATION OF SHIPMENT TO BE MADE TO UNION INSURANCE CO. LTD, HEAD OFFICE: ... BANGLADESH.EMAIL- x@y QUOTING ..." */
function parseDeclarationRecipients(clauseText: string): Array<{ party: string; email: string }> {
  const m = clauseText.match(/DECLARATION\s+OF\s+SHIPMENT\s+TO\s+BE\s+MADE\s+TO\s+(.*?)\s*\.?\s*E-?\s*MAIL\s*[:\-]?\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i);
  return m ? [{ party: m[1].replace(/[.,\s]+$/, ''), email: m[2] }] : [];
}

/** Consignee block as LC 46A asks for it ("TO THE ORDER OF <bank>" + bank BIN). */
export function buildLcConsignee(lc: LCDetails, clauses: LCClause[] = allLCClauses(lc)): string {
  const country = destinationCountry(lc);
  // "BILLS OF LADING, ISSUED TO ORDER, BLANK ENDORSED" (LOL/0481): consigned to order, no bank named
  const toOrder = clauses.some(c => /BILLS?\s+OF\s+L[AO]{1,2}DING|WAYBILL|AIR\s*WAY\s*BILL|TRANSPORT\s+DOCUMENT/i.test(c.verbatimText)
    && /\b(?:ISSUED|MADE\s+OUT|CONSIGNED|DRAWN)\s+(?:TO\s+|TO\s+THE\s+)?ORDER\b(?!\s+OF\b)/i.test(c.verbatimText.replace(/\s+/g, ' ')));
  if (!findConsigneeParty(clauses) && toOrder) return 'TO ORDER';
  const party = findConsigneeParty(clauses)
    || [lc.issuingBank?.name, lc.issuingBank?.address, lc.issuingBank?.city].filter(Boolean).join(', ');
  const lines = ['TO THE ORDER OF', ...formatPartyBlock(party, country)];
  const ids = extractLCIdentifiers(lc, clauses);
  if (ids.issuingBankBin) lines.push(`BIN NO. ${ids.issuingBankBin}`);
  return lines.join('\n');
}

/** "CIF ANY PORT IN HO CHI MINH CITY": the shipped documents name the port itself (LOL/0440). */
export function withoutAnyPort(text: string): string {
  return (text || '').replace(/\b(CFR|CIF|CNF|C&F|CPT|CIP|FOB|DAP|DDP)\s+ANY\s+(?:SEA\s*)?PORTS?\s+(?:IN|OF|AT)\s+/gi, '$1 ');
}

/** Incoterm (45A), LC reference line and tenor (42C) for the "Terms of Delivery and Payment" box. */
export function buildLcTerms(lc: LCDetails): { incoterm: string; lcLine: string; tenor: string; block: string } {
  // "CIF ANY PORT IN HO CHI MINH CITY, VIETNAM AS PER INCOTERMS 2020" -> "CIF HO CHI MINH CITY, VIETNAM (INCOTERMS 2020)" (LOL/0440)
  const incoterm = withoutAnyPort(extractIncotermLine(lc)).replace(/\s+AS\s+PER\s+(INCOTERMS?\s*\d{4})\s*$/i, ' ($1)');
  // "... FROM THE DATE OF BILL OF LOADING FOR FULL INVOICE VALUE" (LOL/0321): the tenor only, and the transport
  // document by its name ("BILL OF LOADING" is a SWIFT typing slip the docs team always corrects)
  const tenorRaw = (lc.tenor || '').replace(/\s+/g, ' ')
    .replace(/[\s,]+FOR\s+(?:THE\s+)?(?:FULL\s+|100\s*(?:PCT|%|PERCENT)\s+(?:OF\s+)?(?:THE\s+)?)?INVOICE\s+VALUE\b.*$/i, '')
    .replace(/\bBILL\s+OF\s+LOADING\b/gi, 'BILL OF LADING')
    .replace(/[.\s]+$/, '').trim();
  const tenor = tenorRaw ? (/^AT\b/i.test(tenorRaw) ? tenorRaw.toUpperCase() : `AT ${tenorRaw.toUpperCase()}`) : '';
  const lcLine = lc.lcNumber ? `LC NO.${lc.lcNumber} DATE ${toSwiftDate(lc.issueDate)}` : '';
  const block = [[incoterm, lcLine].filter(Boolean).join('\n'), tenor].filter(Boolean).join('\n\n');
  return { incoterm, lcLine, tenor, block };
}

/**
 * B/L reference lines kept in their own fields (export LC/SC, LC no., cover note, BINs) that the
 * goods description does not already carry — so no renderer prints them twice.
 */
export function blExtraLines(bl: Pick<BillOfLadingFinal, 'goodsDescription' | 'exportLcSclNo' | 'lcNumber' | 'lcDate' | 'insuranceCoverNote' | 'vatApplicant' | 'vatIssuingBank' | 'hsCodeNo' | 'tinNo' | 'ircNo' | 'binNo' | 'underBond'> & { referencesInDescription?: boolean }): string[] {
  if (bl.referencesInDescription) return [];
  const desc = (bl.goodsDescription || '').toUpperCase().replace(/\s+/g, ' ');
  const lcLine = bl.lcNumber ? `LETTER OF CREDIT NUMBER ${bl.lcNumber} DATE ${bl.lcDate || ''}` : '';
  return [
    lcLine,
    ...referenceTailLines({
      hsCode: bl.hsCodeNo || '', tin: bl.tinNo || '', irc: bl.ircNo || '', bin: bl.binNo || '',
      underBond: !!bl.underBond,
      coverNote: bl.insuranceCoverNote || '', exportLcSc: bl.exportLcSclNo || '',
      vatApplicant: bl.vatApplicant || '', vatIssuingBank: bl.vatIssuingBank || ''
    })
  ].filter(l => l && !desc.includes(l.toUpperCase().replace(/\s+/g, ' ')));
}

/** "Pay to the order of" text on the bill of exchange for a negotiating bank. */
export function bankPayToText(bank: BankProfile): string {
  const text = [bank.bankName, bank.branch, bank.city].filter(Boolean).join(', ').replace(/,\s*BRANCH CODE/i, ' BRANCH CODE');
  return bank.printAccountOnBoe && bank.accountNo ? `${text} ACCOUNT NO. ${bank.accountNo}` : text;
}

// ---------------------------------------------------------------------------
// Tenor, drawee and the issuing bank's address when the LC has no 42C / 42A
// ---------------------------------------------------------------------------

const TENOR_DOC = String.raw`(?:BILL\s+OF\s+LADING|B\/L|BL|L\/R|LR|LORRY\s+RECEIPT|TRUCK\s+RECEIPT|RAILWAY\s+RECEIPT|AIR\s*WAY\s*BILL|AWB|ACCEPTANCE|NEGOTIATION|SIGHT)`;
const TENOR_RE = new RegExp(String.raw`\d{1,3}\s*(?:\(\s*[A-Z ]+\)\s*)?DAYS?\s+(?:FROM|AFTER)\s+(?:THE\s+)?(?:DATE\s+OF\s+(?:THE\s+)?)?${TENOR_DOC}(?:\s+DATE)?\b`, 'i');

/** Sentences of 46A / 47A and field 78 about the draft or when payment falls due; draft clauses first. */
function paymentSentences(lc: LCDetails, clauses: LCClause[]): string[] {
  const split = (t: string) => t.replace(/\s+/g, ' ').split(/(?:^|\s)\+\s|(?<=\.)\s+(?=[A-Z(])/);
  const all = [...clauses.map(c => c.verbatimText), lc.instructionsToBank || ''].flatMap(split).filter(Boolean);
  const drafts = all.filter(t => /\bDRAFTS?\b|BILLS?\s+OF\s+EXCHANGE/i.test(t));
  const payment = all.filter(t => !drafts.includes(t) && /\b(?:PAYMENT|MATURITY|USANCE|DUE\s+DATE|TENOR|REIMBURSE)/i.test(t));
  return [...drafts, ...payment];
}

/**
 * 42C, or — when the LC has no 42C — the usance the draft clause or field 78 states
 * ("PAYMENT ... ON DUE DATE (120 DAYS FROM THE DATE OF BILL OF LADING)"). Empty when the LC says nothing:
 * never assumed to be at sight.
 */
export function deriveTenor(lc: LCDetails, clauses: LCClause[] = allLCClauses(lc)): string {
  if ((lc.tenor || '').trim()) return lc.tenor.trim();
  for (const t of paymentSentences(lc, clauses)) {
    const m = TENOR_RE.exec(t);
    if (m && !/\bWITHIN\s*$/i.test(t.slice(0, m.index))) return m[0].toUpperCase().replace(/\s+/g, ' ');
    if (/\bDRAFTS?\b/i.test(t) && /\bAT\s+SIGHT\b/i.test(t)) return 'AT SIGHT';
  }
  return '';
}

/** Field 78: "DOCUMENTS TO BE DESPATCHED TO STANDARD CHARTERED BANK, 67 GULSHAN AVENUE, DHAKA 1212, BANGLADESH." */
export function documentsAddressee(lc: LCDetails): string {
  const t = (lc.instructionsToBank || '').replace(/\s+/g, ' ');
  const m = t.match(/\bDOC(?:UMENT)?S?\b[^.]*?\b(?:DESPATCHED|DISPATCHED|SENT|FORWARDED|MAILED|COURIERED|DELIVERED)\b.*?\bTO\s*:?\s*(?!US\b|THE\s+APPLICANT\b)(.*?BANK\b.*?)(?=\.\s+(?:IN\s+ONE|BY\b|ALL\b|THE\b|PLEASE|WE\b|DOC|THROUGH\b)|\s+THROUGH\s+(?:DHL|FEDEX|ANY|REGISTERED|SPEED|COURIER|INTERNATIONAL)\b|\.?\s*$|\s+IN\s+ONE\s+LOT|\s+BY\s+(?:ANY|REGISTERED|COURIER|SPEED|DHL|FEDEX)|\s\+\s|\s\(\d+\)|\s[A-Z]{1,2}\.\s*[A-Z]{3,})/i);
  return m ? m[1].replace(/[\s,.]+$/, '').trim() : '';
}

/** The bank the 46A draft clause names: "DRAFT IN DUPLICATE DRAWN ON SHAHJALAL ISLAMI BANK PLC,CTSD - GULSHAN HUB, DHAKA BANGLADESH MENTIONING ..." */
/** "DRAFT ... MENTIONING L/C NUMBER AND L/C ISSUE DATE" -> "L/C NUMBER : x L/C ISSUE DATE : y"; else "DOCUMENTARY CREDIT NO : x DATE y" */
/**
 * "DRAFT ... DRAWN ON US AND MARKED ''DRAWN UNDER JAMUNA BANK PLC.'GULSHAN BRANCH,116 GULSHAN AVENUE ...'' MENTIONING OUR
 * L/C.NO.304326060103 DT: 05.07.2026." (LOL/0361): the B/E carries the marking the LC dictates, with the L/C reference
 * -> 'DRAWN UNDER JAMUNA BANK PLC. "GULSHAN BRANCH, 116 GULSHAN AVENUE, ..." OUR L/C NO. 304326060103 DT: 05.07.2026'
 */
export function markedDrawnUnder(clauses: LCClause[]): string {
  const draft = clauses.map(c => c.verbatimText.replace(/\s+/g, ' ')).find(t => /\bDRAFTS?\b/i.test(t) && /\bMARKED\s*(?:''|"|\u201C)\s*DRAWN\s+UNDER\b/i.test(t)) || '';
  const m = draft.match(/\bMARKED\s*(?:''|"|\u201C)\s*(DRAWN\s+UNDER\s+.*?)\s*(?:''|"|\u201D)\s*(?:MENTIONING\s+(.*?))?\s*\.?\s*$/i);
  if (!m) return '';
  let marked = m[1].replace(/'/g, ' "').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim().toUpperCase();
  if ((marked.match(/"/g) || []).length % 2) marked += '"';
  const ref = (m[2] || '').replace(/\bL\/C\.?\s*NO\.?\s*/i, 'L/C NO. ').replace(/\s+/g, ' ').trim().toUpperCase();
  return [marked, ref].filter(Boolean).join(' ');
}

function draftLcRefText(clauses: LCClause[], lcNumber: string, lcDate: string): string {
  const draft = clauses.map(c => c.verbatimText.replace(/\s+/g, ' ')).find(t => /\bDRAFTS?\b/i.test(t) && /\bDRAWN\s+ON\b/i.test(t)) || '';
  const m = draft.match(/MENTIONING\s+((?:L\/?C|LC|CREDIT)\s+(?:NUMBER|NO\.?))\s+AND\s+((?:L\/?C\s+|LC\s+)?(?:ISSUE\s+)?DATE)/i);
  return m
    ? `${m[1].toUpperCase().replace(/\.$/, '')} : ${lcNumber} ${m[2].toUpperCase()} : ${lcDate}`
    : `DOCUMENTARY CREDIT NO : ${lcNumber} DATE ${lcDate}`;
}

function draftDrawnOn(clauses: LCClause[]): string {
  const draft = clauses.map(c => c.verbatimText.replace(/\s+/g, ' ')).find(t => /\bDRAFTS?\b/i.test(t) && /\bDRAWN\s+ON\b/i.test(t));
  const on = draft?.match(/\bDRAWN\s+ON\s+(.*?)(?=\s+(?:UNDER|FOR|AT|MENTIONING|SHOWING|BEARING|INDICATING|QUOTING)\b|\.\s|\.?$)/i)?.[1] || '';
  return on.replace(/\s+,/g, ',').replace(/[\s,.]+$/, '');
}

/**
 * 42A verbatim; without 42A the bank the draft is drawn on (46A), else the bank field 78 sends the documents to.
 * Empty when the LC names none — never a guess.
 */
export function deriveDrawee(lc: LCDetails, clauses: LCClause[] = allLCClauses(lc)): string {
  if ((lc.drawee || '').trim()) return lc.drawee!.trim();
  const on = draftDrawnOn(clauses);
  const self = /^(?:US|OURSELVES|YOURSELVES|(?:THE\s+)?(?:ISSUING|OPENING)\s+BANK)$/i.test(on);
  if (on && !self) return on;
  const addressee = documentsAddressee(lc);
  if (addressee) return addressee;
  if (on) return [lc.issuingBank?.swift, lc.issuingBank?.name, lc.issuingBank?.city].filter(Boolean).join('\n');
  return '';
}

const firstWord = (s: string) => (s || '').toUpperCase().match(/[A-Z]{3,}/)?.[0] || '';

/** The issuing bank with its fullest address the LC gives (field 78, consignee clause, 52A). */
function issuingBankFullAddress(lc: LCDetails, consigneeParty: string): string {
  const name = lc.issuingBank?.name || consigneeParty;
  const candidates = [documentsAddressee(lc), consigneeParty].filter(c => c && firstWord(c) === firstWord(name));
  const best = candidates.sort((a, b) => b.length - a.length)[0];
  return best || [lc.issuingBank?.name, lc.issuingBank?.address, lc.issuingBank?.city, lc.issuingBank?.country].filter(Boolean).join(', ');
}

// ---------------------------------------------------------------------------
// Texts the LC orders printed on the documents
// ---------------------------------------------------------------------------

/** Reference numbers in a text (5+ digits), digits only: what must not be lost, nor printed twice. */
function refTokens(text: string): string[] {
  return ((text || '').match(/\d[\d.\/\-]*\d/g) || []).map(t => t.replace(/\D/g, '')).filter(t => t.length >= 5);
}
const tokenPool = (texts: string[]) => `|${texts.flatMap(refTokens).join('|')}|`;
const allCovered = (tokens: string[], pool: string) => tokens.every(t => pool.includes(t));

const DOC_WORDS = /\b(?:DOCUMENTS?|INVOICES?|PACKING\s+LIST|BILLS?\s+OF\s+LADING|B\/L|CERTIFICATE\s+OF\s+ORIGIN|TRANSPORT\s+DOCUMENTS?|DRAFTS?)\b/i;

/**
 * What a clause orders printed on the documents:
 *  "<text> MUST BE APPEARED / MENTIONED / SHOWN IN <documents>",
 *  "<documents> MUST MENTION (THE BELOW:) <text>", or an invoice / packing list / B/L "MENTIONING <text>".
 */
function mandatedText(t: string): string {
  const a = t.match(/^(.*?)[\s,]*\b(?:MUST|SHOULD|SHALL|WILL|TO)\s+(?:ALSO\s+)?(?:BE\s+(?:CLEARLY\s+)?(?:APPEARED|APPEAR|MENTIONED|SHOWN|INDICATED|QUOTED|STATED|PRINTED|INCORPORATED)|APPEAR)\s+(?:IN|ON)\s+(.*)$/i);
  // "BENEFICIARY'S SIGNED COMMERCIAL INVOICE IN 06 (SIX) COPIES CERTIFYING IMPORT AGAINST ... MUST BE MENTIONED IN ALL
  // DOCUMENTS" (LOL/0361): what is mandated starts after the invoice's own words
  // sentences end at ". " (not after "NO.") or at a "." the SWIFT text ran into the next word ("DOCUMENTS.COVER NOTE", LOL/0361)
  if (a && DOC_WORDS.test(a[2])) return (a[1].split(/(?<!\b[A-Z]|\bNO)\.\s+(?=[A-Z]{2,}\s)|(?<=[A-Z]{3})\.(?=[A-Z]{3,}\s)|\bQUOTING\s+/i).pop() || '')
    .replace(/^(?:BENEFICIARY'?S?\s+)?(?:MANUALLY\s+|DULY\s+)?(?:SIGNED\s+)?(?:COMMERCIAL\s+)?INVOICES?\b[^.]*?\b(?:CERTIFYING|STATING|SHOWING|INDICATING)\s+(?:THAT\s+)?/i, '');
  const b = t.match(/^(.*?)\b(?:MUST|SHOULD|SHALL)\s+(?:ALSO\s+)?(?:MENTION|SHOW|BEAR|INDICATE|QUOTE|CONTAIN)\b\s*(?:THE\s+)?(?:BELOW|FOLLOWING)?\s*[:\-]?\s*(.*)$/i);
  if (b && DOC_WORDS.test(b[1]) && !/CERTIFICATE\s+(?:FROM|ISSUED\s+BY)\s+(?:THE\s+)?(?:CARRIER|SHIPPING)/i.test(b[1])) return b[2];
  const c = t.match(/^(.*?)\bMENTIONING\s*[,:]?\s+(.*)$/i);
  if (c && /\bINVOICES?\b|PACKING\s+LIST|BILLS?\s+OF\s+LADING/i.test(c[1].slice(0, 80)) && !/INSURANCE|ADVI[SC]E/i.test(c[1])) return c[2];
  return '';
}

export interface MandateContext {
  lcNumber: string;
  lcDate: string; // SWIFT YYMMDD
  portOfDischarge: string;
  issuingBank: string; // fullest address
  issuingBankShort: string; // as the consignee clause names it
  applicant: string; // name, address
  hsPrefix: string; // first 6 digits of the shipment's HSN: picks this product's codes out of a list
  hsCodes?: string; // the H.S. codes as 45A writes them, for a bare "H.S. CODE NO." in a mandated text ('' = drop it)
  originCountry?: string; // for "COUNTRY OF ORIGIN TO BE MENTIONED IN ALL DOCUMENTS"
}

/** Puts the values into the LC's placeholders ("L/C NUMBER AND L/C ISSUE DATE", "PORT OF DISCHARGE", ...). */
function fillMandate(content: string, ctx: MandateContext): string[] {
  let s = content.replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim().replace(/^[+\s]+/, '').replace(/[\s,;]+$/, '');
  s = s.replace(/\bL\/?C\s+NUMBER\s+AND\s+L\/?C\s+ISSUE\s+DATE\b/gi, `L/C NUMBER ${ctx.lcNumber} AND L/C ISSUE DATE ${ctx.lcDate}`);
  s = s.replace(/^(?:OUR\s+|THE\s+)?L\/?C\s+(?:NUMBER|NO\.?)\s*,?\s*(?:AND\s+)?(?:ISSUE\s+)?DATE\s*,\s*/i, `LETTER OF CREDIT NUMBER ${ctx.lcNumber} DATE ${ctx.lcDate}\n`);
  // the number has a digit: in "DOCUMENTARY CREDIT NUMBER AND DATE: 411012739444-L" the "AN" of AND is not it
  s = s.replace(/\b(DOCUMENTARY\s+CREDIT\s+(?:NUMBER|NO\.?)(?:\s+AND\s+DATE)?\s*:?\s*(?=[A-Z0-9\-\/]*\d)[A-Z0-9][A-Z0-9\-\/]*)(?![A-Z0-9\-\/])(?![\s,]*(?:DATED?|DT|DTD)\b)/i, `$1 DATE ${ctx.lcDate}`);
  s = s.replace(/\bPORT\s+OF\s+DISCHARGE\b(?!\s*:)\s*,?\s*/gi, `PORT OF DISCHARGE: ${ctx.portOfDischarge} `);
  s = s.replace(/\b(?:L\/?C\s+)?ISSUING\s+BANK'?S?\s+NAME\s+AND\s+BUSINESS\s+IDENTIFICATION\s+NO\.?\s*\(\s*BIN\s*\)\s*:?/i, `LC ISSUING BANK NAME: ${ctx.issuingBankShort} AND BUSINESS IDENTIFICATION NO. (BIN):`);
  s = s.replace(/\b(?:THE\s+)?(?:L\/?C\s+)?ISSUING\s+BANK'?S?\s+NAME\s*(?:,|AND)?\s*ADDRESS(?:ES)?\s*,?\s*/i, `L/C ISSUING BANK: ${ctx.issuingBank.replace(/[.\s]+$/, '')}. `);
  // "APPLICANT'S FULL NAME AND ADDRESS, TIN NO. ..." -> "APPLICANT FULL NAME & ADDRESS: <name, address>. TIN NO. ..." (LOL/0457)
  s = s.replace(/\b(?:THE\s+)?(?:L\/?C\s+)?APPLICANT'?S?\s+FULL\s+NAME\s*(?:,|AND|&)?\s*ADDRESS(?:ES)?\s*,?\s*/i, `APPLICANT FULL NAME & ADDRESS: ${ctx.applicant.replace(/[.\s]+$/, '')}. `);
  s = s.replace(/\b(?:THE\s+)?(?:L\/?C\s+)?APPLICANT'?S?\s+NAME\s*(?:,|AND)?\s*ADDRESS(?:ES)?\s*,?\s*/i, `LC APPLICANT: ${ctx.applicant.replace(/[.\s]+$/, '')}. `);
  // 'IMPORT UNDER BONDED WAREHOUSE SYSTEM' is printed without the LC's quotes
  s = s.replace(/'([A-Z][^']{3,}?)'/g, '$1');
  // a bare "H.S. CODE NO." names the field only: the codes go in, or it is left out where the goods already show them
  if (ctx.hsCodes !== undefined) {
    s = s.replace(/\bH\.?\s*S\.?\s*CODE\s*(?:NO\.?|NUMBER)?\s*(?=,|\s+AND\b)(,?\s*)/i, (_m, sep: string) => (ctx.hsCodes ? `H.S. CODE: ${ctx.hsCodes}${sep}` : ''));
  }
  // "COUNTRY OF ORIGIN" on its own -> "COUNTRY OF ORIGIN: INDIA"
  if (ctx.originCountry && /^COUNTRY\s+OF\s+ORIGIN$/i.test(s)) s = `COUNTRY OF ORIGIN: ${ctx.originCountry}`;
  if (ctx.hsPrefix) {
    // A list of exporter / importer codes ("5205.23.10(INDIA),5205.23.00(BANGLADESH),5205.24.10(INDIA),...")
    // keeps the ones for the shipped product's heading. SWIFT's 65-character lines can split a code
    // ("5205.2 4.00"), so a space inside a code is tolerated and dropped from what is printed.
    const code = String.raw`\d{4}\s?\.?\s?\d\s?\d(?:\s?\.?\s?\d\s?\d(?:\d{0,2}))?\s*(?:\([A-Z ]+\))?`;
    s = s.replace(new RegExp(String.raw`${code}(?:\s*,\s*${code})+`, 'g'), list => {
      const codes = list.split(/\s*,\s*/).map(cd => cd.trim());
      // "5205.13.00, 5205.23.00, 5205.24.00 (IMPORTER), 5205.13.10 (EXPORTER)": the qualifier names the whole group before
      // it, so a kept code takes it over when the code that carried it is left out (LOL/0361)
      const qual = (cd: string) => cd.match(/\(([A-Z ]+)\)\s*$/)?.[0] || '';
      const wanted = (cd: string) => cd.replace(/\D/g, '').startsWith(ctx.hsPrefix);
      codes.forEach((cd, i) => {
        if (qual(cd) || !wanted(cd)) return;
        const next = codes.slice(i + 1).find(qual);
        if (next && !wanted(next)) codes[i] = `${cd} ${qual(next)}`;
      });
      const keep = codes.filter(wanted);
      return keep.length && keep.length < codes.length ? keep.map(cd => cd.replace(/(?<=[\d.])\s+(?=[\d.(])/g, '')).join(',') + (list.match(/\s+$/)?.[0] || '') : list;
    });
  }
  return s.split('\n')
    .flatMap(l => l.split(/\s+(?=[A-H]\)\s)/))
    .map(l => typesetLcLine(l.trim()))
    .filter(Boolean)
    .flatMap(l => wrapLine(l));
}

/**
 * "PACKING: GOODS MUST BE PACKED IN EXPORT STANDARD SEA WORTHY PACKING ... DURING THE TRANSIT WHICH MUST BE CERTIFIED BY
 * THE BENEFICIARY IN THE INVOICE AND THE PACKING LIST" (LOL/0204) -> "WE HEREBY CERTIFYING THAT PACKING: GOODS MUST BE
 * PACKED ... DURING THE TRANSIT." on each document the clause names ('' for the others, and for any other clause).
 */
export function certifiedPackingText(text: string, doc: 'INVOICE' | 'PACKING LIST'): string {
  const t = text.replace(/\s+/g, ' ').trim().replace(/^\+?\s*(?:\(?\d{1,2}\)\s*)?/, '');
  const m = t.match(/^(PACKING\s*:.*?)[\s,]+WHICH\s+(?:MUST|SHOULD|SHALL|IS\s+TO)\s+BE\s+CERTIFIED\s+BY\s+(?:THE\s+)?BENEFICIARY\s+(?:IN|ON)\s+(.*)$/i);
  if (!m || !(doc === 'INVOICE' ? /\bINVOICES?\b/i : /PACKING\s+LIST/i).test(m[2])) return '';
  return `WE HEREBY CERTIFYING THAT ${m[1].replace(/[.\s]+$/, '').toUpperCase()}.`;
}

/** "THESE GOODS IMPORTED UNDER BONDED WAREHOUSE FACILITY." — a fact about the goods, with no order in it. */
export function isGoodsStatement(text: string): boolean {
  const t = text.replace(/\s+/g, ' ').trim().replace(/^\+\s*/, '').replace(/^\(?\d{1,2}\)\s*/, '');
  // "IMPORT UNDER BONDED WARE HOUSE LICENCE SYSTEM." (LOL/0204), "GOODS ARE IMPORTED UNDER BONDED WAREHOUSE ARRANGEMENT" (LOL/0321)
  return (/^(?:(?:THESE|THE)\s+)?(?:GOODS|MERCHANDISES?)\s+(?:ARE\s+|IS\s+|BEING\s+|WILL\s+BE\s+)?(?:IMPORTED|EXPORTED|SHIPPED|PROCURED|PURCHASED)\b/i.test(t)
    || /^IMPORT(?:ED)?\s+UNDER\s+(?:THE\s+)?BOND/i.test(t))
    && !/\b(?:MUST|SHOULD|SHALL|NOT\s+ACCEPTABLE|CERTIFICATE)\b/i.test(t) && t.length < 160;
}

export interface MandateBlock {
  clauseId: string;
  lines: string[];
}

/**
 * Every text the LC orders printed on the documents, in LC order (47A before 46A), with the values filled in.
 * A clause whose reference numbers the goods description / LC reference block already carry is left out,
 * as is one that only names fields without giving any number ("APPLICANT'S IRC NUMBER, H.S. CODE NUMBER").
 */
export function lcMandateBlocks(clauses: LCClause[], ctx: MandateContext, alreadyPrinted: string[]): MandateBlock[] {
  const ordered = [...clauses.filter(c => c.field === '47A'), ...clauses.filter(c => c.field !== '47A')];
  const blocks: MandateBlock[] = [];
  const openedUnder: MandateBlock[] = [];
  for (const c of ordered) {
    const t = c.verbatimText.replace(/\s+/g, ' ').trim().replace(/^\+\s*/, '').replace(/^\(?\d{1,2}\)\s*/, '');
    if (/^THIS\s+L\/?C\s+IS\s+(?:OPENED|ISSUED|ESTABLISHED)\s+UNDER\s+(?!BOND\b)/i.test(t)) {
      blocks.push({ clauseId: c.id, lines: wrapLine(typesetLcLine(t.replace(/\.?$/, '.'))) });
      openedUnder.push(blocks[blocks.length - 1]);
      continue;
    }
    // A statement the LC makes about the goods, to be carried on the documents: "THESE GOODS IMPORTED UNDER
    // BONDED WAREHOUSE FACILITY." (LOL/0457)
    if (isGoodsStatement(t)) {
      blocks.push({ clauseId: c.id, lines: wrapLine(typesetLcLine(t.replace(/[.\s]*$/, '.'))) });
      continue;
    }
    let content = mandatedText(t);
    // "COVER NOTE NUMBER MUST BE MENTIONED IN ALL SHIPPING DOCUMENTS": the number (and date) the clause gives (LOL/0361)
    if (/^(?:INSURANCE\s+)?COVER\s+NOTE\s+(?:NUMBER|NO\.?)(?:\s+AND\s+DATE)?[.\s]*$/i.test(content)) {
      const cn = t.match(/COVER\s+NOTE\s+(?:NUMBER|NO\.?)\s*:?\s*([A-Z0-9][A-Z0-9\/\-]{4,})(?:\s*,?\s*(?:DT|DTD|DATED|DATE)\.?\s*:?\s*(\d[\d.\/-]+\d))?/i);
      if (cn) content = `INSURANCE COVER NOTE NUMBER ${cn[1]}${cn[2] ? ` DT.${cn[2]}` : ''}`;
    }
    // "EXPORT LC/CONTRACT NO. AND BACK TO BACK LC NO. ..." names the export LC the LC quotes elsewhere (LOL/0361)
    content = content.replace(/\b(EXPORT\s+L\/?C(?:\s*\/\s*(?:CONTRACT|SC))?\s+NO\.?)(?=\s+AND\b)/i, m => {
      const e = clauses.map(x => x.verbatimText).join(' ').replace(/\s+/g, ' ')
        .match(/\bEXPORT\s+L\/?C(?:\s*\/\s*(?:CONTRACT|SC))?\s+NO\s*[:.]?\s*([A-Z0-9][A-Z0-9\/\-]{4,})\s*,?\s*(?:DT|DTD|DATED|DATE)\.?\s*:?\s*(\d[\d.\/-]+\d)/i);
      return e ? `${m} ${e[1]} DT: ${e[2]}` : m;
    });
    // "GOODS ARE IMPORTED UNDER BONDED WAREHOUSE ARRANGEMENT MUST BE MENTIONED IN ALL DOCUMENTS" (LOL/0321)
    if (content && content !== t && isGoodsStatement(content)) {
      blocks.push({ clauseId: c.id, lines: wrapLine(typesetLcLine(content.trim().replace(/[.\s]*$/, '.'))) });
      continue;
    }
    // "COUNTRY OF ORIGIN TO BE MENTIONED IN ALL DOCUMENTS" (LOL/0457)
    // (only an order for the documents: "... ON EACH PACKAGE/CARTON" is about the goods, LOL/0087)
    if (ctx.originCountry && /^COUNTRY\s+OF\s+ORIGIN$/i.test(content.trim())
      && /\bBE\s+(?:CLEARLY\s+)?(?:MENTIONED|SHOWN|STATED|PRINTED|INDICATED|APPEARED)\s+(?:IN|ON)\s+(?:ALL\s+|THE\s+)*(?:SHIPPING\s+)?DOCUMENTS\b/i.test(t)) {
      blocks.push({ clauseId: c.id, lines: [`COUNTRY OF ORIGIN: ${ctx.originCountry}`] });
      continue;
    }
    const tokens = refTokens(content);
    if (!tokens.length) continue;
    // the applicant's name and address are printed nowhere else in the description, so that text always goes in
    const namesApplicant = /\bAPPLICANT'?S?\s+(?:FULL\s+)?NAME\b/i.test(content);
    if (!namesApplicant && allCovered(tokens, tokenPool([...alreadyPrinted, ...blocks.flatMap(b => b.lines)]))) continue;
    blocks.push({ clauseId: c.id, lines: fillMandate(content, ctx) });
  }
  // "THIS LC IS OPENED UNDER ..." rides along only with real mandated texts (else the reference block has it)
  return blocks.length > openedUnder.length ? blocks : [];
}

const IRREGULAR_PARTICIPLES = /^(?:SENT|SHOWN|DONE|MADE|WRITTEN|GIVEN|TAKEN|BORNE|PAID|KEPT|SOLD|BUILT|PUT|SET|HELD|BROUGHT|BOUGHT|FOUND|LAID|SPLIT|CUT|DRAWN|KNOWN|SEEN|WORN)$/i;
function isParticiple(word: string): boolean {
  return /^[A-Z]{3,}ED$/i.test(word) || IRREGULAR_PARTICIPLES.test(word);
}

// ---------------------------------------------------------------------------
// Final document set
// ---------------------------------------------------------------------------

/**
 * Bumped whenever the document rules change. A set saved in the browser under an older version is
 * rebuilt from its source data on load, so the screen never shows documents from superseded rules.
 */
export const DOC_GENERATOR_VERSION = '2026-12-23.5';

export function generateFinalDocumentSet(
  draftData: ExportData,
  lcDetails: LCDetails,
  amendments: LCAmendment[] = [],
  bankProfile?: BankProfile,
  shipment?: ShipmentTransportDetails | null
): FinalDocumentSet {
  // The LC as amended: /REPALL/ amendments replace 45A / 46A / 47A outright, so their HS codes etc. win
  const lc = upperCaseLC(applyAmendments(lcDetails, amendments));
  const clauses = allLCClauses(lc).map(c => ({ ...c, verbatimText: deobfuscateEmails(c.verbatimText) }));
  const clauseText = clauses.map(c => c.verbatimText).join('\n');
  const ids = extractLCIdentifiers(lc, clauses);
  // H.S. codes: the LC's for the shipped heading, exporter and importer code both (LOL/0321); an LC that names
  // none gets the pre-shipment HSN as the importer / exporter pair (LOL/0440). With several products in the
  // shipment, each product carries its own code in the description instead (LOL/0481).
  const shipHsn = String(draftData.lineItems[0]?.hsCode || '').replace(/\D/g, '');
  const lcHsText = lcHsCodeText([lc.goodsDescriptionVerbatim, ...clauses.map(c => c.verbatimText)].join('\n'), shipHsn.slice(0, 6));
  // (the clause that lists them prints the exporter / importer pair in its own words, see lcMandateBlocks)
  const lcHsCodes = lcHsText.match(/\d[\d.]{5,}\d/g) || [];
  const severalProducts = draftData.lineItems.filter(l => Number(l.quantity) > 0).length > 1;
  const style = destinationStyle(destinationCountry(lc) || draftData.countryOfFinalDestination || '');
  if (lcHsCodes.length && !ids.hsCode.replace(/\D/g, '').startsWith(shipHsn.slice(0, 6))) ids.hsCode = lcHsCodes[0];
  else if (!ids.hsCode && shipHsn && !severalProducts) ids.hsCode = hsnPairText(shipHsn, style.hsPair);
  // Vietnam sets name the issuing bank after the LC number: "LETTER OF CREDIT NUMBER 2600111200217 DATE 261002 OF
  // HOCHIMINH CITY DEVELOPMENT JOINT STOCK COMMERCIAL BANK" (LOL/0440)
  const issuingBankName = (lc.issuingBank?.name || '').replace(/\s+/g, ' ').replace(/[.,\s]+$/, '').trim();
  const refLines = buildLcReferenceLines(lc, ids, clauses).flatMap(l => style.lcNumberWithBank && issuingBankName
    && /^LETTER\s+OF\s+CREDIT\s+NUMBER\s+\S+\s+DATE\s+\d{6}$/i.test(l.trim()) ? [`${l.trim()} OF`, issuingBankName] : [l]);
  const refParts = lcReferenceParts(lc, ids, clauses);
  const lcDate = toSwiftDate(lc.issueDate);
  const country = destinationCountry(lc);
  const currency = draftData.currency || lc.currency || 'USD';

  // Name and address exactly as LC field 59 gives them (the docs team checks the exporter box against 59)
  const beneficiaryName = beneficiaryNameOnly(lc.beneficiary?.name || draftData.exporter?.name || '');
  const exporter = mergeExporter({
    ...draftData.exporter,
    name: beneficiaryName,
    address: formatAddressLines(beneficiaryAddress(lc, clauses, beneficiaryName, draftData.exporter?.address)).join('\n') || LAHOTI_EXPORTER.address
  });

  const pol = docPort(lc.portOfLoading, draftData.portOfLoading, 'INDIA');
  const pod = docPort(lc.portOfDischarge, draftData.portOfDischarge, country);
  // Final destination / place of receipt: LC 44B / 44A when stated, else the pre-shipment invoice.
  // A pre-shipment final destination that only repeats the port of discharge takes the LC's port wording.
  const samePlace = (x: string, y: string) => {
    const a = placeKey(x), b = placeKey(y);
    return !!a && !!b && (a.includes(b) || b.includes(a));
  };
  const draftFinal = normalizePort(draftData.finalDestination || '');
  const finalDest = lc.placeOfFinalDestination
    ? normalizePort(lc.placeOfFinalDestination)
    : draftFinal && !samePlace(draftFinal, pod) ? draftFinal : pod;
  // "HAMBURG PORT IN GERMANY" (LC 44F): invoice, packing list and COO name the port as the pre-shipment invoice does
  // ("HAMBURG, GERMANY"); the B/L instruction keeps the LC's words (LOL/0481)
  const prePod = normalizePort(draftData.portOfDischarge || '').replace(/\s*,\s*/g, ', ');
  const docPod = /\bPORT\s+IN\b/i.test(lc.portOfDischarge || '') && !/\bANY\b/i.test(lc.portOfDischarge || '') && prePod && samePlace(prePod, pod)
    ? (country && !prePod.includes(country) ? `${prePod}, ${country}` : prePod)
    : pod;
  const docFinal = finalDest === pod ? docPod : finalDest;
  const placeOfReceipt = (lc.placeOfReceipt || draftData.placeOfReceiptByPreCarrier || '').trim().toUpperCase();
  const preCarriageBy = (draftData.preCarriageBy || '').trim().toUpperCase();
  const transport = detectTransportMode(pol, pod, draftData.vesselFlightNo || '', lc);
  const transportDocLabel = transport.isRoad ? 'LR' : 'B/L';

  // ---- shipment facts (pre-shipment invoice + transport document) ----
  const item = draftData.lineItems[0] || ({} as ExportLineItem);
  const qty = Number(draftData.totalQuantity) || Number(item.quantity) || 0;
  const qtyUom = singularUom(item.uom || lc.goodsQuantityUom || '');
  const amount = Number(draftData.totalAmount) || 0;
  const rate = Number(item.rate) || Number(lc.unitPrice) || (qty ? Math.round((amount / qty) * 10000) / 10000 : 0);
  const pkgCount = Number(item.noOfCartons) || Number(draftData.totalCartons) || parseInt(String(item.noAndKindOfPkg || '').replace(/,/g, ''), 10) || 0;
  // Two kinds in one box ("100 CRTNS+PLTS" on the LOL/0481 pre-shipment invoice): Lahoti prints "100 PACKAGES"
  const rawPkgKind = (item.packageKind || inferPackageKind(item.noAndKindOfPkg) || '').toUpperCase();
  const pkgKind = /[A-Z.]\s*(?:\+|&|\bAND\b)\s*[A-Z]/.test(rawPkgKind) ? 'PACKAGES' : rawPkgKind;
  const pkgText = pkgCount ? `${pkgCount} ${pkgKind}` : (item.noAndKindOfPkg || '');
  const grossWt = draftData.totalGrossWtKg ?? null;
  const netWt = draftData.totalNetWtKg ?? null;
  const containerSeal = shipment?.containerSealNo || '';

  const tdNo = shipment?.transportDocNo || '';
  const tdDate = shipment?.transportDocDate || '';
  const otherReference = tdNo ? `${transportDocLabel} No. ${tdNo} DT. ${formatTradeDate(tdDate, '/')}` : (draftData.otherReference || '');
  // Sea shipments: the final invoice is dated the B/L date (LOL/0307, 0321, 0394, 0454); a road shipment keeps
  // the pre-shipment invoice date (LOL/0138, LR dated later)
  const finalInvoiceDate = !transport.isRoad && tdNo && tdDate ? formatTradeDate(tdDate, '/') : draftData.invoiceDate;
  const docsDate = shipment?.documentsDate || tdDate || finalInvoiceDate;
  const vesselForDocs = transport.isRoad ? 'BY ROAD' : (shipment?.vehicleOrVessel || draftData.vesselFlightNo || '');
  // The sea B/L is in when its number is known (stage 4, typed or uploaded)
  const blKnown = !!tdNo && !transport.isRoad;

  // ---- LC-driven wording ----
  const originCountry = originCountryOf(draftData.countryOfOrigin) || 'INDIA';
  // Typos in the hand-typed marks are checked against this shipment's own goods description
  const marksReference = [
    ...draftData.lineItems.map(l => l.description || ''),
    lc.goodsDescriptionVerbatim || '',
    ...(lc.goodsItems || []).map((g: any) => g?.description || '')
  ].join(' ');
  const baseMarks = correctMarksSpelling(item.marksAndNos || '', marksReference);
  // "COUNTRY OF ORIGIN: INDIA" in the marks: Bangladesh sets always carry it, other destinations only when the
  // LC asks for the origin to be marked or mentioned (the Vietnam and Germany sets, LOL/0440 and 0481, do not)
  const originText = [lc.goodsDescriptionVerbatim || '', clauseText].join('\n').replace(/\s+/g, ' ');
  const originAsked = /BANGLADESH/i.test(country || '')
    || /COUNTRY\s+OF\s+ORIGIN[^.]{0,80}?\b(?:MENTION|MARK|PRINT|APPEAR|SHOW|INDICAT|STAT)/i.test(originText)
    || /\b(?:MENTION|MARK|PRINT|SHOW|INDICAT|STAT)\w*[^.]{0,60}?COUNTRY\s+OF\s+ORIGIN/i.test(originText);
  const marksOrigin = originAsked ? originCountry : '';
  const marks = buildMarks(baseMarks, marksOrigin, containerSeal);
  // The B/L instruction goes to the line before the container is stuffed: no container / seal no. on it
  const blMarks = buildMarks(baseMarks, marksOrigin);

  // Buyer's order no. = the proforma invoice in 45A; with several, the one this shipment's sale contract
  // (else its order no.) belongs to — the pre-shipment invoice's order no. is sometimes stale
  const PROFORMA = String.raw`[A-Z]{1,3}\/\d{3,5}[A-Z0-9]*\/\d{2}-\d{2}`;
  const proformas = Array.from((lc.goodsDescriptionVerbatim || '').matchAll(new RegExp(String.raw`(?:PROFORMA\s+INVOICE\s+(?:NO\.?|NUMBER(?:\s+AND\s+DATE)?)\s*[:\-]?\s*|^\.?\s*|(?:,|\bAND)\s*)(${PROFORMA})`, 'gim'))).map(m => m[1]);
  const seqOf = (ref?: string) => (ref || '').match(/\/(\d{3,5}[A-Z]?)\//)?.[1];
  const pickBy = (ref?: string) => (seqOf(ref) ? proformas.find(p => seqOf(p) === seqOf(ref)) : undefined);
  // Several sale contracts in one shipment (LOL/0481): every proforma one of them names is this shipment's
  const ownProformas = Array.from(new Set((draftData.contractNos || []).map(pickBy).filter((p): p is string => !!p)));
  const proformaNo = ownProformas[0] || (proformas.length > 1 && (pickBy(draftData.contractNo) || pickBy(draftData.buyersOrderNo))) || proformas[0];
  // 45A "AS PER PROFORMA INVOICE (AS MENTIONED IN POINT NO.1 OF FIELD 46A)" (LOL/0454, 0545): the proforma is in that
  // clause's "A) PROFORMA INVOICE NUMBER AND DATE: S/0186/26-27". The LC reader's contractReference can instead hold the
  // applicant's own contract ("H) EXPORT CONTRACT NO. ETL/ITX-SC/2026/001"), which is not the buyer's order
  const clauseProforma = proformaNo ? undefined : clauses
    .map(c => c.verbatimText.replace(/\s+/g, ' ').match(new RegExp(String.raw`PROFORMA\s+INVOICE\s+(?:NUMBER(?:\s+AND\s+DATE)?|NO\.?)\s*[:\-]?\s*(${PROFORMA})`, 'i'))?.[1])
    .find(Boolean);
  // Lahoti's own sale contract / proforma number (S/0186/26-27); the applicant's contract no. is not
  const ownRef = (ref?: string) => (ref && new RegExp(String.raw`^\s*${PROFORMA}`, 'i').test(ref) ? ref : '');
  const buyersOrderNo = proformaNo || clauseProforma || ownRef(lc.contractReference) || draftData.buyersOrderNo
    || ownRef(draftData.contractNo) || lc.contractReference || '';

  // 45A for this shipment: only the proforma it ships under, and "PROFORMA INVOICE (AS MENTIONED IN POINT
  // NO.1 OF FIELD 46A)" spelled out from that clause
  const proformaLine = new RegExp(String.raw`^\s*\.?\s*(${PROFORMA})\s*(?:(?:DATE|DATED|DTD?)\.?\s*[:\-]?\s*[\d.\/-]+)?\s*,?\s*$`, 'i');
  // Only a re-issue of the same proforma ("S/0140A/26-27" next to "S/0140/26-27") is dropped; proformas
  // with other numbers stay, as Lahoti prints them all
  const baseSeq = (ref: string) => seqOf(ref)?.replace(/\D/g, '');
  const otherIssue = (ref: string) => !!proformaNo && ref !== proformaNo && !ownProformas.includes(ref) && baseSeq(ref) === baseSeq(proformaNo);
  let goods45A = (lc.goodsDescriptionVerbatim || '').split('\n')
    .filter(l => !(proformas.length > 1 && proformaLine.test(l) && otherIssue(l.match(proformaLine)![1])))
    .join('\n');
  // "NO.S/0079/26-27 DTD.16.06.2026 AND S/0078/26-27 DTD.16.06.2026OF THE BENEFICIARY" (LOL/0204): when this
  // shipment's own proforma is known from its sale contract / order no., only that one is named
  const shipsUnder = proformas.length > 1 && ownProformas.length <= 1 ? (ownProformas[0] || pickBy(draftData.contractNo) || pickBy(draftData.buyersOrderNo)) : undefined;
  if (shipsUnder) {
    const one = String.raw`(${PROFORMA})\s*,?\s*((?:DATE|DATED|DTD?)\.?\s*[:\-]?\s*[\d.\/-]*\d)?`;
    goods45A = goods45A.replace(new RegExp(String.raw`${one}(?:\s*(?:,|AND)\s*${one})+`, 'gi'), list => {
      const own = list.match(new RegExp(String.raw`${shipsUnder.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&')}\s*,?\s*(?:(?:DATE|DATED|DTD?)\.?\s*[:\-]?\s*[\d.\/-]*\d)?`, 'i'));
      return own ? own[0] : list;
    });
  }
  goods45A = goods45A.replace(/(\d)(?=OF\s+THE\s+BENEFICIARY)/gi, '$1 ');
  goods45A = goods45A.replace(/PROFORMA\s+INVOICE\s*\(\s*AS\s+MENTIONED\s+IN\s+POINT\s+NO\.?\s*(\d+)\s+OF\s+FIELD\s+(46A|47A)\s*\)/i, (whole, n: string, field: string) => {
    const ref = clauses.find(c => c.id === `${field}.${n}`)?.verbatimText.replace(/\s+/g, ' ')
      .match(new RegExp(String.raw`PROFORMA\s+INVOICE\s+(?:NUMBER\s+AND\s+DATE|NO\.?)\s*:?\s*(${PROFORMA}\s*(?:DATE|DTD?|DATED)\.?\s*:?\s*[\d.\/-]+)`, 'i'));
    return ref ? `PROFORMA INVOICE NUMBER AND DATE: ${ref[1]}` : whole;
  });
  const lcGoods = { ...lc, goodsDescriptionVerbatim: goods45A };

  // ---- goods: which of the LC's 45A products this shipment carries ----
  const shippedItems = shippedLcItems(lcGoods, draftData);
  // Several products shipped and no H.S. code in the LC: each product gets its own, the invoice HSN for the product it
  // was written for and the same national digits under the heading of the other counts (LOL/0481)
  const lcProducts = shippedItems.length ? lcGoodsItems(lcGoods) : [];
  const perItemHs = (lcIndex: number) => {
    if (!severalProducts || lcHsCodes.length || !shipHsn) return '';
    const own = draftData.lineItems.find(l => {
      const c = `${l.description}\n${l.marksAndNos}`.match(COUNT_RE);
      const ic = (lcProducts[lcIndex]?.description || '').match(COUNT_RE);
      return c && ic && c[1] === ic[1] && c[2] === ic[2];
    });
    const ownHsn = String(own?.hsCode || '').replace(/\D/g, '');
    const derived = cottonYarnHsn(`${lcProducts[lcIndex]?.description || ''} ${own?.description || ''}`, shipHsn);
    // the invoice's HSN belongs to the first product it lists; the others are worked out from their count
    const firstCount = `${draftData.lineItems[0]?.description}\n${draftData.lineItems[0]?.marksAndNos}`.match(COUNT_RE);
    const isFirst = !!own && own === draftData.lineItems.find(l => `${l.description}\n${l.marksAndNos}`.match(COUNT_RE)?.[0] === firstCount?.[0]);
    return hsnPairText(isFirst ? shipHsn : (derived || ownHsn), style.hsPair);
  };
  const multi = shippedItems.length
    ? buildMultiItemGoodsDescription(lcGoods, shippedItems.map(s => ({ lcIndex: s.lcIndex, quantity: s.quantity, uom: s.uom, hsLine: perItemHs(s.lcIndex) })))
    : null;
  const goodsBlock = withoutAnyPort(withContractDates(multi
    ? [...multi.perItem, ...multi.common].join('\n')
    : buildShipmentGoodsDescription(goods45A || item.description || '', qty, item.uom || lc.goodsQuantityUom || '',
      contractProductLine(goods45A, draftData.contractGoods || '', `${item.description || ''}\n${item.marksAndNos || ''}`)), clauses));

  // 42C; without 42C the usance stated in 46A / 78 — never assumed to be at sight
  const lcTerms = buildLcTerms({ ...lc, tenor: deriveTenor(lc, clauses) });
  const incoterm = lcTerms.incoterm || (draftData.termsOfDelivery || '').split('\n')[0].trim();
  const tenor = lcTerms.tenor;
  const lcLine = lcTerms.lcLine;

  // ---- parties ----
  const consigneeParty = findConsigneeParty(clauses);
  const consignee = buildLcConsignee(lc, clauses);
  const issuingBankFull = issuingBankFullAddress(lc, consigneeParty);

  // When the LC orders the applicant's name and address printed together with its BIN ("APPLICANT'S FULL NAME AND
  // ADDRESS, TIN NO. ... BIN/VAT REG NO. ... MUST APPEAR IN ALL SHIPPING DOCUMENTS", LOL/0457), the BIN is printed
  // there, in the description; the buyer / notify box then carries the name and address only. A BIN that is part
  // of field 50 itself stays in the box, as it does for "APPLICANTS NAME, ADDRESS, TIN ..., BIN ..." without the
  // FULL (LOL/0204, 0321, 0454 keep it in the box).
  const binDigits = (ids.applicantBin || '').replace(/\D/g, '');
  const binWithApplicantMandate = !!binDigits && !lc.applicant?.bin && clauses.some(c => {
    const t = c.verbatimText.replace(/\s+/g, ' ');
    return /\bAPPLICANT'?S?\s+FULL\s+NAME\s*(?:,|AND|&)?\s*ADDRESS/i.test(t) && t.replace(/\D/g, '').includes(binDigits) && !!mandatedText(t);
  });
  const applicantBlock = applicantBlockLines(lc, binWithApplicantMandate ? '' : ids.applicantBin, country, ids.applicantBinLabel).join('\n');
  // The LC's own split, checked against the LC reader's list: when the reader found more parties in the notify
  // clause (a wording the rules do not know yet), its list is used, so Notify 2 is never silently dropped
  const ruleNotify = findNotifyParts(clauses);
  const aiNotify = (lc.notifyParties || []).map(p => stripRoleLabel(String(p || '').trim())).filter(Boolean)
    .map(p => (/^(?:THE\s+)?(?:L\/?C\s+)?APPLICANT\.?$/i.test(p) ? 'APPLICANT' : /^(?:THE\s+)?(?:L\/?C\s+)?(?:ISSUING|OPENING)\s+BANK\.?$|^US\.?$/i.test(p) ? 'ISSUING BANK' : p));
  const notifyParts = aiNotify.length > ruleNotify.length ? aiNotify : ruleNotify;
  const notifyBlocks = notifyParts.map(p => {
    if (/^(?:THE\s+)?(?:L\/?C\s+)?APPLICANT\b/i.test(p)) return applicantBlock;
    // "MARKED APPLICANT AND ISSUING BANK WITH ADDRESS AS NOTIFY PARTY" asks for the address only (LOL/0307);
    // otherwise the bank is shown with its BIN (LOL/0087)
    if (/^(?:THE\s+)?(?:L\/?C\s+)?ISSUING\s+BANK$/i.test(p)) {
      const addressOnly = clauses.some(c => /NOTIFY/i.test(c.verbatimText) && /\bWITH\s+(?:FULL\s+|THEIR\s+|ITS\s+)?ADDRESS(?:ES)?\b/i.test(c.verbatimText));
      return [...formatPartyBlock(issuingBankFull, country), ...(ids.issuingBankBin && !addressOnly ? [`BIN NO. ${ids.issuingBankBin}`] : [])].join('\n');
    }
    const binTok = p.match(/\bBIN\s*(?:NO\.?)?\s*[:\-]?\s*[\d\-]+/i)?.[0];
    const body = binTok ? p.replace(binTok, '') : p;
    return [...formatPartyBlock(body, country), ...(binTok ? [binTok.replace(/\s+/g, ' ').trim()] : [])].join('\n');
  });
  const notify1 = notifyBlocks[0] || applicantBlock;
  const notify2 = notifyBlocks[1] || '';

  // ---- what the LC orders printed on the documents (47A / 46A "MUST BE APPEARED IN ALL DOCUMENTS") ----
  // "IRC NO. ..., H.S. CODE NO., ISSUING BANK BIN NO. ... MUST APPEAR IN ALL SHIPPING DOCUMENTS" (LOL/0457): the codes
  // are 45A's; the invoice / packing list / B/L description already shows them in the goods, the B/E header and the
  // certificates' reference block get them written in
  const hsCodes45A = (goods45A.match(/\bH\.?\s*S\.?\s*CODES?\s*(?:NO\.?)?\s*[:\-]?\s*(\d[^\n]*)/i)?.[1] || '').replace(/[.\s]+$/, '').trim();
  const hsInGoods = /\bH\.?\s*S\.?\s*CODE/i.test(goodsBlock);
  const mandateCtx: MandateContext = {
    lcNumber: lc.lcNumber,
    lcDate,
    portOfDischarge: pod,
    issuingBank: issuingBankFull,
    issuingBankShort: consigneeParty || issuingBankFull,
    applicant: [lc.applicant?.name, ...formatAddressLines(applicantAddress(lc), country)].filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/(\.)?\s*$/, ''),
    hsPrefix: String(item.hsCode || '').replace(/\D/g, '').slice(0, 6),
    hsCodes: hsInGoods ? '' : hsCodes45A,
    originCountry
  };
  const mandates = lcMandateBlocks(clauses.filter(c => !isF50Continuation(c.verbatimText)), mandateCtx, [goodsBlock, ...refLines]);
  const mandateLines = mandates.flatMap(b => b.lines);
  // A reference line whose numbers a mandated text already prints is not printed again
  const withMandates = (lines: string[]) => {
    const pool = tokenPool(lines);
    return [...refLines.filter(l => l !== refParts.openedUnder && !(refTokens(l).length && allCovered(refTokens(l), pool))), ...lines];
  };
  const refAndMandate = mandates.length ? withMandates(mandateLines) : refLines;
  // Without the goods above it (B/E header, certificates): the mandated texts with the H.S. codes written in
  const refAndMandateAlone = mandates.length && hsInGoods && hsCodes45A
    ? withMandates(lcMandateBlocks(clauses.filter(c => !isF50Continuation(c.verbatimText)), { ...mandateCtx, hsCodes: hsCodes45A }, refLines).flatMap(b => b.lines))
    : refAndMandate;
  const goodsWithRefs = [goodsBlock, ...refAndMandate].join('\n');

  // ---- invoice certifications & FOB / freight ----
  const invCertifications: string[] = [];
  const originCert = clauses.filter(c => !/^\W*(?:\(?\d+\)\s*)?CERTIFICATE\s+OF\s+ORIGIN\b/i.test(c.verbatimText.trim())).map(c => c.verbatimText).join('\n').replace(/\s+/g, ' ').match(/CERTIFYING\s+(?:THAT\s+)?((?:THE\s+)?(?:MERCHANDISE|GOODS)\s+(?:ARE|IS|TO\s+BE)\s+OF\s+INDIA[N]?\s+ORIGIN)/i);
  if (originCert) {
    invCertifications.push(`WE HEREBY CERTIFYING ${originCert[1].toUpperCase().replace(/\bTO\s+BE\b/, 'ARE')}.`);
  }
  // "BENEFICIARY MUST CERTIFY ON/IN THE INVOICE (TO THE EFFECT) THAT ..." -> that statement, as written.
  // As a 47A condition it heads the invoice certifications (LOL/0087, 0138). As a 46A document requirement of its own
  // it goes below the values, naming "THE ABOVE PROFORMA INVOICE", and gets a beneficiary's certificate too (LOL/0457).
  const CERTIFY_ON_INVOICE = /CERTIFY\s+(?:ON|IN)\s+THE\s+INVOICES?\s+(?:TO\s+THE\s+EFFECT\s+)?THAT\s+(.*?\.)(?=\s|$)/i;
  const certifyOnInvoiceClause = clauses.find(c => CERTIFY_ON_INVOICE.test(c.verbatimText.replace(/\s+/g, ' ')));
  const certifyOnInvoice = certifyOnInvoiceClause?.verbatimText.replace(/\s+/g, ' ').match(CERTIFY_ON_INVOICE);
  const certifyAsDocument = certifyOnInvoiceClause?.field === '46A';
  if (certifyOnInvoice && !certifyAsDocument) {
    invCertifications.push(`WE HEREBY CERTIFYING THAT ${certifyOnInvoice[1].replace(/\s*,\s*/g, ', ').toUpperCase()}`);
  }
  invCertifications.push(...clauses.map(c => certifiedPackingText(c.verbatimText, 'INVOICE')).filter(Boolean));
  const proformaDate = proformaNo
    ? goods45A.replace(/\s+/g, ' ').match(new RegExp(String.raw`${proformaNo.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&')}\s*,?\s*(?:DATED|DTD\.?|DATE|DT\.?)\s*[:\-]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})`, 'i'))?.[1] || ''
    : '';
  const proformaRef = proformaNo ? `NO. ${proformaNo}${proformaDate ? ` DATED ${proformaDate}` : ''}` : '';
  const certifiedOnInvoice = certifyOnInvoice && certifyAsDocument
    ? certifyOnInvoice[1].replace(/\s*,\s*/g, ', ').toUpperCase().replace(/\b(ABOVE\s+(?:STATED\s+|MENTIONED\s+)?PROFORMA\s+INVOICE)\.$/, (_m, w: string) => `${w}${proformaRef ? ` ${proformaRef}` : ''}.`)
    : '';
  const invCertifyAfterValues = certifiedOnInvoice ? [`WE HEREBY CERTIFY THAT ${certifiedOnInvoice}`] : [];
  // "PACKING MUST BE EXPORT STANDARD. A CERTIFICATE TO THIS EFFECT ..." (LOL/0457): the requirement is printed on the
  // invoice, packing list and certificate of origin as the LC words it
  const packingStandardLines = clauses
    .map(c => c.verbatimText.replace(/\s+/g, ' ').trim().replace(/^\+\s*/, '').replace(/^\(?\d{1,2}\)\s*/, ''))
    .filter(t => /^PACKING\s+(?:MUST|SHOULD|SHALL)\s+BE\b/i.test(t))
    .map(t => t.split(/\.\s+/)[0].split(/\s+AND\s+(?:THE\s+)?(?:SHIPPING\s+)?MARKS?\b/i)[0].replace(/[.\s]*$/, '.').toUpperCase());

  // The invoice clause itself: "... SHOWING THE FOB VALUE AND FREIGHT CHARGE SEPARATELY AND TOTAL CFR VALUE OF THE
  // GOODS, PORT OF LOADING AND STATING THAT THE GOODS HEREIN INVOICED CONFORM AS PER PROFORMA INVOICE ..."
  const invoiceClause = (clauses.find(c => /^\W*(?:\(?\d+\)\s*)?(?:BENEFICIARY'?S?\s+)?(?:MANUALLY\s+|DULY\s+)?(?:SIGNED\s+)?(?:\d{1,2}\s*(?:\([A-Z ]+\)\s*)?)?(?:ORIGINAL\s+)?(?:COMMERCIAL\s+)?INVOICES?\b/i.test(c.verbatimText.trim().replace(/^\+\s*/, '')))?.verbatimText || '').replace(/\s+/g, ' ');
  const invoiceStatements: string[] = [];
  const stmt = invoiceClause.match(/\b(STATING|CERTIFYING|CONFIRMING|DECLARING)\s+(?:THAT\s+)?(.*?)(?=\s+AND\s+(?:INVOICE\s+)?MUST\b|\s+(?:AND\s+)?MENTIONING\b|\.\s|\.?$)/i);
  // "... AND CERTIFYING MERCHANDISE ARE STRICTLY IN ACCORDANCE WITH ABOVE STATED PROFORMA INVOICE AND MENTIONING FULL
  // ADDRESS OF APPLICANT AND BENEFICIARY" (LOL/0307): the docs team writes "WE CERTIFY THAT THE MERCHANDISE SUPPLIED
  // ARE ... AND MENTIONING FULL ADDRESS OF APPLICANT AND BENEFICIARY." above the value lines
  let certifyFirst = false;
  // "... CERTIFYING IMPORT AGAINST ... MUST BE MENTIONED IN ALL DOCUMENTS" is a mandate, not a certificate (LOL/0361)
  if (stmt && !/INDIA\s*N?\s+ORIGIN/i.test(stmt[2]) && !/\b(?:MUST|SHOULD|SHALL)\s+BE\s+(?:MENTIONED|SHOWN|STATED|INDICATED)\s+IN\s+ALL\b/i.test(invoiceClause)) {
    let body = stmt[2].replace(/[.\s]+$/, '').toUpperCase();
    if (proformaNo && /\bABOVE\s+(?:STATED\s+|MENTIONED\s+)?PROFORMA\s+INVOICE$/.test(body)) body += ` NO. ${proformaNo}`;
    const mentioning = invoiceClause.match(/\bAND\s+MENTIONING\s+((?:FULL\s+)?ADDRESS(?:ES)?\s+OF\s+(?:THE\s+)?APPLICANT\s+AND\s+(?:THE\s+)?BENEFICIARY)\b/i)?.[1];
    if (/^CERTIFYING$/i.test(stmt[1]) && /\bSTRICTLY\s+IN\s+ACCORDANCE\b/i.test(body)) {
      certifyFirst = true;
      body = body.replace(/^(?:THE\s+)?(MERCHANDISES?|GOODS)\s+(ARE|IS)\b/, 'THE $1 SUPPLIED $2');
      invoiceStatements.push(`WE CERTIFY THAT ${body}${mentioning ? ` AND MENTIONING ${mentioning.toUpperCase().replace(/\s+/g, ' ')}` : ''}.`);
    } else {
      invoiceStatements.push(`WE HEREBY ${stmt[1].toUpperCase()} THAT ${body}.`);
    }
  }
  const valueRe = /\b(?:TOTAL\s+)?(?:FOB|CFR|CIF|CPT|CIP|FCA)\s+VALUE(?:\s+OF\s+THE\s+GOODS)?\b/gi;
  const valueLabels = /\bFREIGHT\b/i.test(invoiceClause) ? Array.from(invoiceClause.matchAll(valueRe)).map(m => m[0].toUpperCase().replace(/\s+/g, ' ')) : [];
  const portOfLoadingOnInvoice = /\b(?:SHOWING|MENTIONING|INDICATING|STATING)\b[^.]*\bPORT\s+OF\s+LOADING\b/i.test(invoiceClause);

  const priceAndFreight = invoiceClause.match(/\bPRICE\s+OF\s+(?:THE\s+)?GOODS\s+AND\s+(FREIGHT\s+CHARGES?)\b/i);
  // "FOB VALUE (GOODS VALUE) AND FREIGHT CHARGE MUST BE MENTIONED SEPARATELY" (LOL/0361): the labels as the LC writes them
  const fobFreightWords = clauseText.match(/\b(FOB\s+VALUE(?:\s*\([A-Z ]+\))?)\s+AND\s+(FREIGHT(?:\s+(?:CHARGES?|VALUE|AMOUNT))?)/i);
  const fobFreightRequired = valueLabels.length > 0 || !!fobFreightWords;
  const binOnBl = /BIN\b[\s\S]*?MENTIONED\s+IN\s+(?:THE\s+)?BILL\s+OF\s+LADING/i.test(clauseText);
  const freightAmount = draftData.freightAmount != null ? Number(draftData.freightAmount) : undefined;
  const insuranceAmount = Number(draftData.insuranceAmount) || 0;
  const fobValue = freightAmount != null ? Math.round((amount - freightAmount - insuranceAmount) * 100) / 100 : undefined;
  let fobFreightBlock = '';
  const money = (v: number | undefined) => (v != null ? `${currency} ${v.toFixed(2)}` : `${currency} ________`);
  if (valueLabels.length) {
    // In the order the LC lists them: "FOB VALUE", "FREIGHT CHARGE", "TOTAL CFR VALUE OF THE GOODS"
    const freightLine = `FREIGHT CHARGE: ${money(freightAmount)}`;
    // With the "STRICTLY IN ACCORDANCE" certificate the values read "PRICE OF THE GOODS 'VALUE' (FOB VALUE)" (LOL/0307)
    const shown = (label: string) => !certifyFirst ? label
      : /^(?:FOB|FCA)\s+VALUE$/.test(label) ? `PRICE OF THE GOODS 'VALUE' (${label})` : label;
    const lines = valueLabels.map(label => `${shown(label)}: ${money(/\b(?:FOB|FCA)\b/.test(label) ? fobValue : amount)}`);
    const fobAt = valueLabels.findIndex(l => /\b(?:FOB|FCA)\b/.test(l));
    lines.splice(fobAt >= 0 ? fobAt + 1 : lines.length, 0, freightLine);
    // "FOB VALUE AND FREIGHT CHARGES SEPARATELY" on a sea invoice: closed with the total (LOL/0307, 0321)
    const term = incoterm.match(/^(CFR|CIF|CPT|CIP|CNF)\b/i)?.[1].toUpperCase();
    if (!transport.isRoad && term && fobAt >= 0 && !valueLabels.some(l => !/\b(?:FOB|FCA)\b/.test(l))) {
      lines.push(`TOTAL ${term} VALUE OF THE GOODS${certifyFirst ? " 'VALUE'" : ''}: ${money(amount)}`);
    }
    fobFreightBlock = lines.join('\n');
  } else if (priceAndFreight) {
    const term = incoterm.match(/^(CFR|CIF|CPT|CIP|CNF)\b/i)?.[1].toUpperCase();
    fobFreightBlock = [
      `PRICE OF THE GOODS (FOB VALUE): ${money(fobValue)}`,
      `${priceAndFreight[1].toUpperCase().replace(/\s+/g, ' ')}: ${money(freightAmount)}`,
      !transport.isRoad && term ? `TOTAL ${term} VALUE: ${money(amount)}` : ''
    ].filter(Boolean).join('\n');
  } else if (fobFreightRequired) {
    // Sea invoices close with the total in the sale term (LOL/0307, 0321, 0454); the road set (0138) does not
    const term = incoterm.match(/^(CFR|CIF|CPT|CIP|CNF)\b/i)?.[1].toUpperCase();
    fobFreightBlock = [
      `${fobFreightWords ? fobFreightWords[1].toUpperCase().replace(/\s+/g, ' ').replace(/\s*\(/, ' (') : 'FOB VALUE'}: ${money(fobValue)}`,
      `FREIGHT CHARGE: ${money(freightAmount)}`,
      !transport.isRoad && term ? `TOTAL ${term} VALUE OF THE GOODS: ${money(amount)}` : ''
    ].filter(Boolean).join('\n');
  }
  if (portOfLoadingOnInvoice) fobFreightBlock = [fobFreightBlock, `PORT OF LOADING: ${pol}`].filter(Boolean).join('\n');

  const customsEntryLine = shipment?.customsEntryNo
    ? `B.C.P. ENTRY NO. ${shipment.customsEntryNo}${shipment.customsEntryDate ? `  DT: ${formatTradeDate(shipment.customsEntryDate, '.')}` : ''}`
    : '';

  const invoiceTail = [
    [
      invCertifications.map(c => wrapToInvoiceColumn(c).join('\n')).join('\n\n'),
      ...(certifyFirst
        ? [invoiceStatements.map(c => wrapToInvoiceColumn(c).join('\n')).join('\n'), fobFreightBlock ? `\n${fobFreightBlock}` : '']
        : [fobFreightBlock, invoiceStatements.map(c => wrapToInvoiceColumn(c).join('\n')).join('\n')])
    ].filter(Boolean).join('\n'),
    invCertifyAfterValues.map(c => wrapToInvoiceColumn(c).join('\n')).join('\n\n'),
    packingStandardLines.join('\n'),
    customsEntryLine ? `\n${customsEntryLine}` : ''
  ];
  const invoiceDescription = [goodsWithRefs, ...invoiceTail].filter(Boolean).join('\n\n');

  const traces = (docType: string, fallbackTarget: string): AppliedClauseTrace[] => clauses
    .filter(c => {
      const docs = (c.appliesToDocument || c.affectedDocuments || []) as string[];
      return docs.includes(docType) || docs.includes('all');
    })
    .map(c => ({
      clauseId: c.id,
      field: c.field,
      verbatimText: c.verbatimText,
      targetField: c.targetField || fallbackTarget,
      summary: c.instructionSummary || c.plainEnglishSummary
    }));

  const amountInWords = numberToWords(amount, currency);
  const pkgDisplay = pkgText;

  // ---- negotiating bank for the Bill of Exchange ----
  const bank = bankProfile
    || sampleBankProfiles.find(b => b.id === shipment?.negotiatingBankId)
    || sampleBankProfiles[0];
  const payToOrderOf = bankPayToText(bank);

  // ---- beneficiary certificates (one per LC clause that asks for one) ----
  // The LC's own name for its number, from the clause as the LC words it ("L/C NUMBER, DATE, ISSUING BANK'S
  // NAME ..." -> "L/C NO.", LOL/0204, 0394), not from the printed text, which spells it out in full
  const mandateRaw = mandates.map(b => clauses.find(c => c.id === b.clauseId)?.verbatimText || '').join(' ');
  const lcNoClause = clauses.map(c => c.verbatimText.replace(/\s+/g, ' '))
    .find(t => /\b(?:L\/?C|CREDIT)\s+(?:NO|NUMBER)\b\.?.{0,40}?\b(?:MUST|SHOULD|SHALL|TO)\s+(?:BE\s+)?(?:APPEAR|APPEARED|MENTIONED|SHOWN|QUOTED)/i.test(t)) || '';
  const lcRefLabel = lcNumberLabel(mandates.length ? `${mandateRaw} ${mandateLines.join(' ')} ${lcNoClause}` : refLines.join(' '));
  const lcHeading = `${lcRefLabel} ${lc.lcNumber} DATE ${lcDate}`;
  // The LC's "must appear on all documents" text follows the two reference lines. Its opening is dropped when it
  // only repeats the line above word for word ("DOCUMENTARY CREDIT NUMBER: 411012739444-L DATE 261026, ..." on
  // LOL/0454); the lettered points A) ... H) each start a line, as on the invoice and the docs team's certificates.
  const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
  // (also the reference block's own "LETTER OF CREDIT NUMBER ... DATE ..." under "L/C NO. ... DATE ...", LOL/0457)
  const repeatOpening = new RegExp(String.raw`^(?:${escRe(lcRefLabel)}|LETTER\s+OF\s+CREDIT\s+NUMBER)\s*:?\s*${escRe(lc.lcNumber)}\s+DATE\s*:?\s*${escRe(lcDate)}\s*[,.]?\s*(?:AND\s+)?`, 'i');
  const footnoteBody = mandates.length
    ? refAndMandateAlone.join(' ').replace(/\s+/g, ' ').trim().replace(repeatOpening, '').replace(/\s+(?=[A-Z]\)\s)/g, '\n')
    : refAndMandate.join(' ');
  const masterFootnote = [
    `INVOICE NO. ${draftData.invoiceNo}`,
    lcHeading,
    footnoteBody,
    mandates.length ? '' : 'COUNTRY OF ORIGIN: INDIA'
  ].filter(Boolean).join('\n');
  const certDate = formatTradeDate(docsDate, '.');
  const signatoryCompany = `For ${exporter.name}`;
  const coverNoteMatch = clauseText.match(/COVER\s*NOTE\s*(?:NO\.?|NUMBER)?\s*(?:AND\s+DATE)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\/\-]*\d[A-Z0-9\/\-]*)\s*,?\s*(?:DTD\.?|DATED|DATE|DT)?\s*[:\-.]?\s*(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})?/i);
  const coverNote = coverNoteMatch?.[1] || '';
  const coverNoteDate = coverNoteMatch?.[2] || '';
  const coverNoteLine = coverNote ? `INSURANCE COVER NOTE NO. ${coverNote}${coverNoteDate ? ` DTD: ${coverNoteDate}` : ''}` : '';
  const goodsNarrationFull = goodsBlock.split('\n').join(' ');
  // Sea shipments (LOL/0307, 0454): one heading line in the LC's own words —
  // "MARINE COVER NOTE NO.: RIPLC/... DT: 01.09.2026. L/C NO. 296526060679 DATE 260907"
  const coverLabel = clauseText.replace(/\s+/g, ' ').match(/\b((?:(?:MARINE|INSURANCE)\s+)?COVER\s*NOTE\s*(?:NO\b\.?|NUMBER))/i)?.[1].toUpperCase().replace(/\s+/g, ' ').replace(/\bNO$/, 'NO.') || 'INSURANCE COVER NOTE NO.';
  const coverDateLabel = coverNoteMatch?.[0].match(/\b(DTD|DATED|DATE|DT)\b/i)?.[1].toUpperCase() || 'DATE';
  const seaAdviceHeading = [
    coverNote ? `${coverLabel}: ${coverNote}${coverNoteDate ? ` ${coverDateLabel}: ${coverNoteDate}` : ''}.` : '',
    `${lcRefLabel} ${lc.lcNumber} DATE ${lcDate}`
  ].filter(Boolean).join(' ');
  const adviceHeading = transport.isRoad ? [coverNoteLine, `L/C NO. ${lc.lcNumber} DATE ${lcDate}`].filter(Boolean) : [seaAdviceHeading];
  const adviceIntro = transport.isRoad ? 'PLEASE NOTE BELOW DETAILS OF SHIPMENT -' : 'WE HAVE SHIPPED:';
  const seaParticulars = [
    { label: 'NAME OF VESSEL NO.', value: vesselForDocs },
    { label: 'DATE OF SHIPMENT', value: formatTradeDate(tdDate, '.') },
    // with the price of the goods shown apart from the freight, the advice gives it too (LOL/0457)
    { label: 'INVOICE AMOUNT', value: `${currency} ${amount.toFixed(2)}${priceAndFreight && fobValue != null ? ` ( FOB VALUE: ${currency} ${fobValue.toFixed(2)})` : ''}` },
    {
      label: 'QUANTITY',
      value: /^(?:KG|KGS|KILOGRAM)$/.test(qtyUom) && pkgCount && grossWt != null && netWt != null
        ? `${pkgText} (GROSS WEIGHT: ${formatKgs(grossWt)}, NET WEIGHT: ${formatKgs(netWt)})`
        : `${qty.toFixed(3)} ${qtyUom === 'YARD' ? 'YDS' : pluralUom(qtyUom)}`
    },
    { label: 'PORT OF LOADING', value: pol },
    { label: 'PORT OF DISCHARGE', value: pod },
    { label: 'B/L NO.', value: tdNo },
    { label: 'CONTAINER NO.', value: containerSeal.split(/\s*\/\s*/)[0] || '' }
  ];
  const particulars = !transport.isRoad ? seaParticulars : [
    { label: 'DATE OF SHIPMENT', value: formatTradeDate(tdDate, '.') },
    { label: 'ACTUAL VALUE OF GOODS SHIPPED', value: `${currency} ${amount.toFixed(2)}` },
    // Yarn sold by weight: packages with gross / net weight ("470 CARTONS (GROSS WEIGHT: 23,876.000 KGS, NET WEIGHT: 22560.000 KGS)")
    {
      label: 'QUANTITY',
      value: /^(?:KG|KGS|KILOGRAM)$/.test(qtyUom) && pkgCount && grossWt != null && netWt != null
        ? `${pkgDisplay} (GROSS WEIGHT: ${formatKgs(grossWt)}, NET WEIGHT: ${formatKgs(netWt)})`
        : `${qty.toFixed(3)} ${qtyUom === 'YARD' ? 'YDS' : pluralUom(qtyUom)}`
    },
    { label: 'PORT OF LOADING', value: pol },
    { label: 'PORT OF DISCHARGE', value: pod },
    transport.isRoad
      ? { label: 'TRUCK RECEIPT /LR NUMBER AND DATE', value: tdNo ? `${tdNo} DT. ${formatTradeDate(tdDate, '/')}` : '' }
      : { label: 'B/L NUMBER AND DATE', value: tdNo ? `${tdNo} DT. ${formatTradeDate(tdDate, '/')}` : '' },
    ...(!transport.isRoad && vesselForDocs ? [{ label: 'VESSEL', value: vesselForDocs }] : []),
    ...(containerSeal ? [{ label: 'CONTAINER NO./SEAL NO.', value: containerSeal }] : [])
  ];

  const baseCert = (over: Partial<BeneficiaryCertFinal> & Pick<BeneficiaryCertFinal, 'id' | 'title' | 'clauseRef' | 'certType' | 'text'>, clause?: LCClause): BeneficiaryCertFinal => ({
    exporter,
    docHeaderDate: certDate,
    invoiceNo: draftData.invoiceNo,
    lcNumber: lc.lcNumber,
    lcDate,
    footnoteDetails: masterFootnote,
    closingNote: `${signatoryCompany}\n\nAuthorised Signatory`,
    signatoryName: 'Authorised Signatory',
    signatoryCompany,
    appliedClauseTraces: clause ? [{
      clauseId: clause.id,
      field: clause.field,
      verbatimText: clause.verbatimText,
      targetField: 'beneficiaryCertificate',
      summary: clause.instructionSummary || clause.plainEnglishSummary || ''
    }] : [],
    ...over
  });

  // E-mail copies show when they were sent and who sent them (stage 4 inputs)
  const preparedBy = (shipment?.preparedBy || '').trim(); // as the clerk types it (KEDAR HARASKAR / Vaishali Nalawade)
  const sentAt = [certDate, (shipment?.emailSentTime || '').trim().toUpperCase() || defaultMailTime(draftData.invoiceNo || '')].filter(Boolean).join(' ');
  const emailCopy = (id: string, clause: LCClause, recipients: Array<{ address: string; email?: string }>, subject: string, text: string): BeneficiaryCertFinal =>
    baseCert({
      id,
      docTitle: 'EMAIL COPY',
      title: `EMAIL COPY - ${subject}`,
      clauseRef: clause.id,
      certType: 'email_advice_enclosed',
      recipients: recipients.map(r => (transport.isRoad ? { address: r.address } : r)),
      emailDetails: {
        from: `${LAHOTI_DOCS_EMAIL.split('@')[0].toUpperCase()} [${LAHOTI_DOCS_EMAIL}]`,
        sent: sentAt,
        to: recipients.map(r => r.email).filter(Boolean).join('; '),
        subject
      },
      text,
      closingNote: preparedBy ? `Regards,\n${preparedBy}\n${exporter.name}` : `Best Regards\n${exporter.name}`,
      signatoryName: preparedBy,
      signatoryCompany: exporter.name
    }, clause);

  const recipientFor = (r: { party: string; email: string }) => {
    if (/^(?:THE\s+)?(?:L\/?C\s+)?APPLICANT\b/i.test(r.party) || !r.party) {
      return { address: applicantBlock, email: r.email };
    }
    if (/^(?:US|THE\s+ISSUING\s+BANK|ISSUING\s+BANK)$/i.test(r.party)) {
      return { address: formatPartyBlock(consigneeParty || issuingBankFull, country).join('\n'), email: r.email };
    }
    return { address: formatPartyBlock(r.party, country).join('\n'), email: r.email };
  };

  // The applicant's e-mail, wherever the LC gives it ("APPLICANT'S EMAIL ID: x" / "... AND TO THE APPLICANT BY EMAIL-x")
  const applicantEmailAny = (() => {
    const direct = clauses.map(cl => cl.verbatimText.match(/APPLICANT'?S?\s+(?:E-?\s*MAIL(?:\s+ID)?|AT)\s*[:\-]?\s*\(?\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i)?.[1]).find(Boolean);
    if (direct) return direct.toLowerCase();
    for (const cl of clauses) {
      const hit = parseEmailRecipients(cl.verbatimText).find(r => /^(?:THE\s+)?(?:L\/?C\s+)?APPLICANT\b/i.test(r.party));
      if (hit) return hit.email.split(';')[0].trim();
    }
    return '';
  })();
  // The issuing bank's e-mail, wherever the LC gives it ("... MUST INFORM THE L/C ISSUING BANK BY EMAIL: x", LOL/0321)
  const issuingBankEmailAny = clauses.map(cl => cl.verbatimText.replace(/\s+/g, ' ')
    .match(/\b(?:L\/?C\s+)?(?:ISSUING|OPENING)\s+BANK\b[^.@]{0,40}?\bE-?\s*MAIL(?:\s+ID)?\s*[:\-]?\s*\(?\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i)?.[1]).find(Boolean)?.toLowerCase() || '';

  /**
   * "DIRECT TO CENTRAL INSURANCE PLC, HEAD OFFICE: ..., DHAKA-1000, BANGLADESH APPLICANT AND OPENING BANK MENTIONING
   * COVER NOTE NO. ... BY INTERNATIONAL COURIER OR EMAIL: ..." (LOL/0321): the insurer's address ends where the
   * clause goes on to name more addressees or what to mention; each addressee named there is a recipient of its own.
   */
  const ADDRESSEE_ROLES = /\s+((?:(?:THE\s+)?(?:L\/?C\s+)?(?:APPLICANT|OPENING\s+BANK|ISSUING\s+BANK)\s*(?:,|AND|&)?\s*)+)(?=(?:MENTIONING|QUOTING|GIVING|INDICATING|WITH|BY)\b)/i;
  const splitAddressees = (list: Array<{ party: string; email: string }>) => list.flatMap(r => {
    const m = r.party.match(ADDRESSEE_ROLES);
    let party = m ? r.party.slice(0, m.index) : r.party;
    party = party
      .replace(/\s+(?:MENTIONING|QUOTING|GIVING|INDICATING)\b.*$/i, '')
      .replace(/[\s,;:]*\bBY\s+(?:INTERNATIONAL\s+|REGISTERED\s+|ANY\s+)?(?:COURIER|E-?\s*MAIL|FAX|SWIFT|DHL|AIR\s*MAIL)\b.*$/i, '')
      .replace(/[\s,;:]+$/, '');
    const roles = m ? m[1].split(/\s*(?:,|\bAND\b|&)\s*/).map(x => x.trim()).filter(Boolean) : [];
    return [
      { ...r, party },
      ...roles.map(role => /APPLICANT/i.test(role)
        ? { party: 'APPLICANT', email: applicantEmailAny }
        : { party: 'ISSUING BANK', email: issuingBankEmailAny })
    ];
  });

  const beneficiaryCertificates: BeneficiaryCertFinal[] = [];
  clauses.forEach(c => {
    const t = c.verbatimText.replace(/\s+/g, ' ').trim();
    const key = c.id.replace(/\W/g, '');

    // One set of non-negotiable documents to the applicant by e-mail (also when worded "CERTIFICATE CONFIRMING THAT ...")
    if (/NON-?\s*NEGOTIABLE/i.test(t) && findEmails(t).length) {
      const email = findEmails(t)[0];
      // "BENEFICIARY'S CERTIFICATE CONFIRMING THAT ONE SET ... HAS BEEN SENT ..." words the certificate itself: quote it.
      const worded = t.match(/CERTIFICATE\s+(?:CONFIRMING|CERTIFYING|STATING|TO\s+THE\s+EFFECT)\s+THAT\s+(.*?HAS\s+BEEN\s+SENT.*)$/i);
      const send = worded ? null : t.match(/\b(?:MUST|SHOULD|SHALL|TO)\s+(?:BE\s+)?SEND\s+(.*?)\s+(WITHIN\s+.*?)(?=\s+AND\s+(?:A\s+|THE\s+)?(?:BENEFICIARY'?S?\s+|SEPARATE\s+)?CERTIFICATE\b|\s+AND\s+(?:A\s+|THE\s+)?COPY\s+OF\b|\.\s|\.?$)/i);
      // "ONE SET OF NON-NEGOTIABLE DOCUMENTS MUST BE DISPATCHED TO APPLICANT WITHIN 07(SEVEN) WORKING DAYS AFTER SHIPMENT BY
      // INTERNATIONAL COURIER OR E-MAIL: x BENEFICIARY'S CERTIFICATE TO THIS EFFECT ..." (LOL/0321): the documents first
      const sent = worded || send ? null : t.match(/^(?:\W*\d*\W*)?(?:THE\s+)?(?:BENEFICIARY\s+(?:MUST|SHOULD|SHALL)\s+SEND\s+)?((?:ONE|1|01)\s*(?:\(ONE\)\s*)?(?:COMPLETE\s+|FULL\s+)?SET\s+OF\s+NON-?\s*NEGOTIABLE\s+(?:SHIPPING\s+)?DOCUMENTS?)\s+(?:MUST|SHOULD|SHALL|TO)\s+BE\s+(SENT|SEND|DISPATCHED|DESPATCHED|FORWARDED|COURIERED|E-?MAILED)\s+(.*?)(?=\s+(?:AND\s+)?(?:A\s+|THE\s+)?BENEFICIARY'?S?\s+CERTIFICATE\b|\.\s|\.?$)/i);
      if (sent) {
        const verb = /^SEND$/i.test(sent[2]) ? 'SENT' : sent[2].toUpperCase().replace(/^DESPATCHED$/, 'DISPATCHED');
        const rest = sent[3].replace(/\bBY\s+(?:\w+\s+)?COURIER\s+(?:SERVICE\s+)?OR\s+(?=E-?\s*MAIL)/i, 'BY ').replace(/[\s,]+$/, '');
        beneficiaryCertificates.push(baseCert({
          id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE - NON-NEGOTIABLE DOCUMENTS (${c.id})`,
          clauseRef: c.id, certType: 'non_negotiable_docs',
          text: `WE HEREBY CONFIRMING THAT ${sent[1].toUpperCase()} HAS BEEN ${verb} ${rest.toUpperCase()}.`
            .replace(/[A-Z0-9_%+-][A-Z0-9._%+-]*@[A-Z0-9.-]+\.[A-Z]{2,}/gi, e => e.toLowerCase()),
          postTextInstruction: 'EMAIL COPY ENCLOSED'
        }, c));
        const within = rest.match(/\bWITHIN\s+.*?(?=\s+BY\b|$)/i)?.[0].toLowerCase().replace(/\b(\d{1,2})\s*\(\s*([a-z]+)\s*\)\s*/, '$1 ') || '';
        beneficiaryCertificates.push(emailCopy(`bc-${key}-email`, c, [recipientFor({ party: 'APPLICANT', email })],
          `NON-NEGOTIABLE DOCUMENTS FOR OUR INV. NO. ${draftData.invoiceNo}`,
          `Please find attached herewith non-negotiable documents for our invoice no. ${draftData.invoiceNo}${within ? ` ${within}` : ''}.`));
        return;
      }
      if (send) {
        // e-mailed by the docs team: "BY COURIER OR E-MAIL (x)" is certified as "BY E-MAIL (x)"
        const what = send[1].replace(/\bBY\s+(?:\w+\s+)?COURIER\s+(?:SERVICE\s+)?OR\s+(?=E-?\s*MAIL)/i, 'BY ').replace(/[\s,]+$/, '');
        const within = send[2].replace(/[.\s]+$/, '');
        // "SEND ONE SET OF NON-NEGOTIABLE DOCUMENTS DIRECTLY TO THE APPLICANT WITHIN ..." -> "ONE SET ... HAS BEEN SENT
        // DIRECTLY TO THE APPLICANT WITHIN ..." (LOL/0361)
        const toWhom = what.match(/^(.*?DOCUMENTS?)\s+(DIRECTLY\s+TO\s+(?:THE\s+)?(?:L\/?C\s+)?APPLICANT\b.*)$/i);
        beneficiaryCertificates.push(baseCert({
          id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE - NON-NEGOTIABLE DOCUMENTS (${c.id})`,
          clauseRef: c.id, certType: 'non_negotiable_docs',
          text: toWhom
            ? `WE HEREBY CONFIRMING THAT ${toWhom[1].toUpperCase()} HAS BEEN SENT ${toWhom[2].toUpperCase()} ${within.toUpperCase()}.`
              .replace(/[A-Z0-9_%+-][A-Z0-9._%+-]*@[A-Z0-9.-]+\.[A-Z]{2,}/gi, e => e.toLowerCase())
            : `WE HEREBY CONFIRMING THAT ${what.toUpperCase()} HAS BEEN SENT ${within.toUpperCase()}.`,
          postTextInstruction: 'EMAIL COPY ENCLOSED'
        }, c));
        const withinWords = within.toLowerCase().replace(/\b(\d{1,2})\s*\(\s*([a-z]+)\s*\)/, '$2 ($1)');
        const complete = /\bCOMPLETE\s+SET\b/i.test(what);
        beneficiaryCertificates.push(emailCopy(`bc-${key}-email`, c, [recipientFor({ party: 'APPLICANT', email })],
          `ONE ${complete ? 'COMPLETE ' : ''}SET OF NON-NEGOTIABLE DOCUMENTS FOR OUR INV. NO. ${draftData.invoiceNo}`,
          `Please find attached herewith one ${complete ? 'complete ' : ''}set of non-negotiable shipping documents for our invoice no. ${draftData.invoiceNo} ${withinWords}.`));
        return;
      }
      const certText = worded
        ? `WE HEREBY CERTIFY THAT ${worded[1].replace(/^[+\s]+/, '').replace(/[.\s]+$/, '')}`
            .replace(/[A-Z0-9_%+-][A-Z0-9._%+-]*@[A-Z0-9.-]+\.[A-Z]{2,}/gi, e => e.toLowerCase())
        : `WE HEREBY CERTIFY THAT ONE COMPLETE SET OF NON-NEGOTIABLE SHIPPING DOCUMENTS TO THE APPLICANT BY E-MAIL: ${email}`;
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE - NON-NEGOTIABLE DOCUMENTS (${c.id})`,
        clauseRef: c.id, certType: 'non_negotiable_docs',
        text: certText,
        postTextInstruction: 'EMAIL COPY ENCLOSED'
      }, c));
      beneficiaryCertificates.push(emailCopy(`bc-${key}-email`, c, [recipientFor({ party: 'APPLICANT', email })],
        `ONE COMPLETE SET OF NON-NEGOTIABLE DOCUMENTS FOR OUR INV. NO. ${draftData.invoiceNo}`,
        `Please find attached herewith one set of non-negotiable documents for our invoice no. ${draftData.invoiceNo}.`));
      return;
    }

    // "BENEFICIARY'S CERTIFICATE STATING THAT ..."
    const stating = t.match(/BENEFICIARY'?S?\s+CERTIFICATE\s+(?:STATING|CERTIFYING|CONFIRMING)\s+THAT\s+(.*)$/i);
    if (stating) {
      const body = stating[1].replace(/\s+OR\s+E-?\s*CERTIFICATE\s+OF\s+ORIGIN/i, '').replace(/[.\s]+$/, '');
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE (${c.id})`,
        clauseRef: c.id, certType: 'custom', text: `WE HEREBY STATING THAT ${body.toUpperCase()}.`
      }, c));
      return;
    }

    // Shipment advice to insurance company / applicant / bank by e-mail
    if (/INSURANCE/i.test(t) && /ADVISED|ADVISE|ADVICE|DECLARATION\s+OF\s+SHIPMENT/i.test(t) && findEmails(t).length) {
      const parsed = splitAddressees(/DECLARATION\s+OF\s+SHIPMENT/i.test(t) ? parseDeclarationRecipients(t) : parseEmailRecipients(t));
      // "TO APPLICANT AND INSURANCE COMPANY: <address> EMAIL: x" names two addressees; the applicant's
      // e-mail then comes from the clause that gives it ("APPLICANT'S EMAIL ID: ...")
      const applicantEmail = clauses.map(cl => cl.verbatimText.match(/APPLICANT'?S?\s+(?:E-?\s*MAIL(?:\s+ID)?|AT)\s*[:\-]?\s*\(?\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i)?.[1]).find(Boolean)?.toLowerCase() || '';
      let joint = false;
      const split = parsed.flatMap(r => {
        const two = r.party.match(/^(?:THE\s+)?(?:L\/?C\s+)?APPLICANT\s+AND\s+(?:TO\s+)?(?:THE\s+)?(INSURANCE\s+COMPANY\s*:?\s*.*)$/i);
        if (two) joint = true;
        return two ? [{ party: 'APPLICANT', email: applicantEmail }, { party: two[1].replace(/^INSURANCE\s+COMPANY\s*:?\s*/i, ''), email: r.email }] : [r];
      });
      const recips = split.map(recipientFor);
      // The insurer is addressed first (LOL/0307, 0394, 0138), unless the clause names one joint addressee
      // "APPLICANT AND INSURANCE COMPANY": then the applicant comes first, as the clause has it (LOL/0454).
      // A clause that names the insurer only still has the advice go to the applicant as well, first (LOL/0457).
      const namesApplicant = /\bAPPLICANT\b/i.test(t.replace(/\bINSURANCE\s+COVERED\s+BY\s+(?:THE\s+)?APPLICANT\b/i, ''));
      const ordered = joint ? recips
        : !namesApplicant && applicantEmailAny ? [recipientFor({ party: 'APPLICANT', email: applicantEmailAny }), ...recips]
        : [...recips.filter(r => /INSURANCE/i.test(r.address)), ...recips.filter(r => !/INSURANCE/i.test(r.address))];
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}-advice`, docTitle: 'SHIPMENT ADVICE', title: `SHIPMENT ADVICE (${c.id})`,
        clauseRef: c.id, certType: 'shipment_advice_dispatch',
        recipients: ordered, insuranceCoverNote: coverNote, insuranceCoverNoteDate: coverNoteDate,
        goodsNarration: goodsNarrationFull, particulars, adviceHeading,
        text: adviceIntro,
        postTextInstruction: 'PLEASE INSURE THE SHIPMENT.\nENCLOSED HEREWITH E-MAIL COPY.'
      }, c));
      beneficiaryCertificates.push(transport.isRoad
        ? emailCopy(`bc-${key}-email`, c, ordered,
          `Shipment Advice our invoice no: ${draftData.invoiceNo}`,
          `Please Find Attached herewith Shipment Advice for our INV NO. ${draftData.invoiceNo} UNDER\n\n${adviceHeading.join('\n')}`)
        : emailCopy(`bc-${key}-email`, c, ordered,
          `SHIPMENT ADVICE FOR OUR INV. NO. ${draftData.invoiceNo}`,
          `${seaAdviceHeading}\n\nPlease find attached herewith shipment advice for our Inv no. ${draftData.invoiceNo}`));
      return;
    }

    // Shipping advice to the issuing bank after shipment
    const shipAdv = t.match(/SEND\s+THE\s+SHIPPING\s+ADVICE\s+TO\s+(.*?)\s+THROUGH\s+E-?\s*MAIL\s*[:\-]?\s*(\S+@\S+?)\s/i);
    if (shipAdv) {
      const party = shipAdv[1].replace(/[\s,]+$/, '');
      const email = shipAdv[2].replace(/[.,;]+$/, '');
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE - SHIPPING ADVICE (${c.id})`,
        clauseRef: c.id, certType: 'custom',
        text: `WE HEREBY CONFIRMING THAT THE SHIPPING ADVICE TO ${party.toUpperCase()} THROUGH E-MAIL: ${email.toUpperCase()} AFTER SHIPMENT WITH BELOW DETAILS.`
      }, c));
      // "SONALI BANK PLC., LOCAL OFFICE" is the issuing bank: use its full address from the consignee clause
      const bankName = party.split(/[.,]/)[0].trim();
      const fullParty = consigneeParty && consigneeParty.toUpperCase().startsWith(bankName.toUpperCase()) && consigneeParty.length > party.length
        ? consigneeParty
        : party;
      const recip = { address: formatPartyBlock(fullParty, country).join('\n'), email };
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}-advice`, docTitle: 'SHIPPING ADVICE', title: `SHIPPING ADVICE (${c.id})`,
        clauseRef: c.id, certType: 'shipment_advice_dispatch',
        recipients: [recip], insuranceCoverNote: coverNote, insuranceCoverNoteDate: coverNoteDate,
        goodsNarration: goodsNarrationFull, particulars,
        text: 'PLEASE NOTE BELOW DETAILS OF SHIPMENT -',
        postTextInstruction: 'ENCLOSED HEREWITH E-MAIL COPY.'
      }, c));
      beneficiaryCertificates.push(emailCopy(`bc-${key}-email`, c, [recip],
        `Shipping Advice our invoice no: ${draftData.invoiceNo}`,
        `Please Find Attached herewith Shipping Advice for our INV NO. ${draftData.invoiceNo} UNDER\n\n${[coverNoteLine, `L/C NO. ${lc.lcNumber} DATE ${lcDate}`].filter(Boolean).join('\n')}`));
      return;
    }

    if (/FOB\s+VALUE\s+AND\s+FREIGHT/i.test(t) && c.field === '47A') {
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE - FOB & FREIGHT (${c.id})`,
        clauseRef: c.id, certType: 'custom',
        text: `WE HEREBY CONFIRMING THAT ON INVOICE CLEARLY MENTIONED FOB VALUE AND FREIGHT CHARGES.\n` +
          (freightAmount != null
            ? `FREIGHT CHARGES: ${currency} ${freightAmount.toFixed(2)}\nFOB VALUE: ${currency} ${fobValue!.toFixed(2)}`
            : `FREIGHT CHARGES: ${currency} ________\nFOB VALUE: ${currency} ________`)
      }, c));
      return;
    }

    // A clause that asks for "BENEFICIARY'S CERTIFICATE TO THIS EFFECT" is certified in its own words below
    // ("COUNTRY OF ORIGIN HAS BEEN MENTIONED CLEARLY ON THE FACE OF GOODS/PACKAGES ...", LOL/0204, 0394)
    if (/COUNTRY\s+OF\s+ORIGIN\s+(?:TO|MUST|SHOULD|SHALL)\s+BE\s+(?:MENTIONED|MARKED|SHOWN|STATED)/i.test(t) && !/CERTIFICATE\s+(?:TO|IN)\s+THIS\s+EFFECT/i.test(t)) {
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE - COUNTRY OF ORIGIN (${c.id})`,
        clauseRef: c.id, certType: 'country_of_origin',
        text: 'WE HEREBY CERTIFY THAT THE COUNTRY OF ORIGIN IS MENTIONED IN ALL DOCUMENTS.'
      }, c));
      return;
    }

    // "BENEFICIARY MUST CERTIFY ON THE INVOICE THAT ..." standing as its own clause: certified on the invoice and on a
    // beneficiary's certificate of its own (LOL/0457)
    if (certifiedOnInvoice && c === certifyOnInvoiceClause && /^(?:THE\s+)?BENEFICIARY\s+(?:MUST|SHOULD|SHALL|TO)\s+CERTIFY\s+(?:ON|IN)\s+THE\s+INVOICES?\b/i.test(t.replace(/^\(?\d{1,2}\)\s*/, ''))) {
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE (${c.id})`,
        clauseRef: c.id, certType: 'custom',
        text: `WE HEREBY CONFIRM THAT ${certifiedOnInvoice}`
      }, c));
      return;
    }
    // "THESE GOODS IMPORTED UNDER BONDED WAREHOUSE FACILITY." (LOL/0457)
    // (a bare "IMPORT UNDER BONDED WARE HOUSE LICENCE SYSTEM." is printed on the documents only, LOL/0204)
    if (c.field === '47A' && isGoodsStatement(t) && !/^\+?\s*(?:\(?\d{1,2}\)\s*)?IMPORT(?:ED)?\s+UNDER\b/i.test(t.trim())) {
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE (${c.id})`,
        clauseRef: c.id, certType: 'custom',
        text: `WE HEREBY CONFIRM THAT ${t.replace(/^\+?\s*(?:\(?\d{1,2}\)\s*)?/, '').replace(/[.\s]+$/, '').toUpperCase()}.`
      }, c));
      return;
    }

    // "PRE-SHIPMENT INSPECTION CERTIFICATE ISSUED BY BENEFICIARY" is a document Lahoti issues itself
    if (/INSPECTION\s+CERTIFICATE\s+ISSUED\s+BY\s+(?:THE\s+)?BENEFICIARY/i.test(t)) {
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'PRE-SHIPMENT INSPECTION CERTIFICATE', title: `PRE-SHIPMENT INSPECTION CERTIFICATE (${c.id})`,
        clauseRef: c.id, certType: 'custom',
        text: `WE HEREBY CERTIFY THAT THE GOODS UNDER OUR INVOICE NO. ${draftData.invoiceNo} WERE INSPECTED BY US BEFORE SHIPMENT AND FOUND IN ORDER AS PER ${buyersOrderNo ? `PROFORMA INVOICE NO. ${buyersOrderNo}` : 'THE PROFORMA INVOICE'} AND THE L/C TERMS.`
      }, c));
      return;
    }

    // "THE BENEFICIARY MUST INFORM THE L/C ISSUING BANK THROUGH EMAIL: x ... PARTICULARS OF SHIPMENT MENTIONING OUR
    // L/C NUMBER, COMMODITY, QUANTITY OF SHIPMENT, AMOUNT, ... COPY OF SUCH ADVICE ... MUST ACCOMPANY" (LOL/0204):
    // a shipment advice to the issuing bank listing exactly what the clause names, with its e-mail copy
    const bankEmail = findEmails(t)[0];
    if (bankEmail && /\b(?:INFORM|ADVISE|SEND)\b.{0,40}\bISSUING\s+BANK\b/i.test(t) && /PARTICULARS\s+OF\s+SHIPMENT|DETAILS\s+OF\s+SHIPMENT|SHIPMENT\s+DETAILS/i.test(t)) {
      // "..., PORT OF DISCHARGE AND VESSEL NAME" (LOL/0321) are two particulars
      const listed = (t.match(/\bMENTIONING\s+(?:OUR\s+|THE\s+)?(.*?)(?:\.(?!\d)|$)/i)?.[1] || '').split(/\s*,\s*|\s+AND\s+/).map(s => s.trim()).filter(Boolean);
      const qtyText = `${qty.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${pluralUom(qtyUom)}`;
      let commodity = false;
      const items = listed.flatMap(label => {
        const L = label.toUpperCase();
        if (/COMMODITY|GOODS|DESCRIPTION/.test(L)) { commodity = true; return []; }
        const value = /L\/?C|CREDIT/.test(L) ? `${lc.lcNumber} DATE ${lcDate}`
          : /QUANTITY/.test(L) ? qtyText
          : /AMOUNT|VALUE/.test(L) ? `${currency} ${amount.toFixed(2)}`
          : /DATE/.test(L) ? formatTradeDate(tdDate, '.')
          : /PORT\s+OF\s+LOADING/.test(L) ? pol
          : /PORT\s+OF\s+DISCHARGE|DESTINATION/.test(L) ? pod
          : /VESSEL/.test(L) ? vesselForDocs
          : /B\/?L|BILL\s+OF\s+LADING/.test(L) ? tdNo
          : /CONTAINER/.test(L) ? containerSeal.split(/\s*\/\s*/)[0] || ''
          : null;
        return value == null ? [] : [{ label: L, value }];
      });
      // the bank with its branch address as the LC writes it elsewhere (notify party / drawee), else the consignee
      const bankName = (consigneeParty || issuingBankFull).split(/[.,]/)[0].trim().toUpperCase();
      const bankFull = [...notifyParts, ...clauses.map(cl => cl.verbatimText.replace(/\s+/g, ' ').match(new RegExp(String.raw`${escRe(bankName)}[^()]*?${escRe(country || 'BANGLADESH')}`, 'i'))?.[0] || ''), consigneeParty, issuingBankFull]
        .filter(p => p && p.toUpperCase().startsWith(bankName))
        .sort((a, b) => b.length - a.length)[0] || consigneeParty || issuingBankFull;
      const recip = { address: formatPartyBlock(bankFull, country).join('\n'), email: bankEmail };
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}-advice`, docTitle: 'SHIPMENT ADVICE', title: `SHIPMENT ADVICE TO ISSUING BANK (${c.id})`,
        clauseRef: c.id, certType: 'shipment_advice_dispatch',
        recipients: [recip], insuranceCoverNote: coverNote, insuranceCoverNoteDate: coverNoteDate, adviceHeading: [seaAdviceHeading],
        goodsNarration: commodity ? goodsNarrationFull : '',
        particulars: items.length ? items : particulars,
        text: commodity ? 'COMMODITY:' : 'PLEASE NOTE BELOW DETAILS OF SHIPMENT -',
        postTextInstruction: 'ENCLOSED HEREWITH E-MAIL COPY.'
      }, c));
      beneficiaryCertificates.push(emailCopy(`bc-${key}-email`, c, [recip],
        `SHIPMENT ADVICE FOR OUR INV. NO. ${draftData.invoiceNo}`,
        `Please find attached herewith shipment advice for our invoice no. ${draftData.invoiceNo}`));
      return;
    }

    // "PACKING: GOODS MUST BE PACKED IN EXPORT STANDARD SEA WORTHY PACKING ..." / "PACKING: MUST BE EXPORT STANDARD
    // SEA WORTHY." — the docs team certifies it on its own beneficiary's certificate (LOL/0204, 0394)
    if (/^\+?\s*PACKING\s*:/i.test(t) && /\bMUST\s+BE\b/i.test(t)) {
      const statement = t.replace(/^\+?\s*/, '')
        .replace(/[\s,]*\bWHICH\s+MUST\s+BE\s+CERTIFIED\b.*$/i, '')
        .replace(/\bGOODS\s+MUST\s+BE\b/i, 'GOODS HAVE BEEN')
        .replace(/\bMUST\s+BE\b/i, 'HAS BEEN')
        .replace(/[.\s]+$/, '')
        .toUpperCase();
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE - PACKING (${c.id})`,
        clauseRef: c.id, certType: 'custom',
        text: `WE HEREBY CERTIFYING THAT IN THIS SHIPMENT ${statement}.`
      }, c));
      return;
    }

    // "A CERTIFICATE ISSUED BY BENEFICIARY TO THE EFFECT THAT ONE SET OF NON-NEGOTIABLE DOCUMENTS HAS BEEN SENT
    // TO APPLICANT BY AN FASTEST COURIER WITHIN 07 ( SEVEN) DAYS ..." / "BENEFICIARY ISSUE A CERTIFICATE THAT ..."
    const toEffect = t.match(/\bCERTIFICATE\s+(?:ISSUED\s+BY\s+(?:THE\s+)?BENEFICIARY\s+)?(?:TO\s+THE\s+EFFECT\s+)?THAT\s+(.*)$/i);
    const issuedByOther = /CERTIFICATE\s+(?:ISSUED\s+BY|FROM)\s+(?!(?:THE\s+)?BENEFICIARY)/i.test(t);
    if (toEffect && !issuedByOther && !/^(?:BENEFICIARY'?S?\s+)?CERTIFICATE\s+OF\s+ORIGIN/i.test(t)) {
      const statement = toEffect[1]
        .replace(/\s+AND\s+(?:A\s+)?COPY\s+OF\b.*$/i, '')
        .replace(/\b(?:MUST|SHOULD|SHALL)\s+BE\b/i, 'HAS BEEN')
        .replace(/\b(\d{1,2})\s*\(\s*([A-Z]+)\s*\)/g, '($1) ($2)')
        .replace(/[.\s]+$/, '')
        .toUpperCase();
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE (${c.id})`,
        clauseRef: c.id, certType: /NON-?\s*NEGOTIABLE/i.test(t) ? 'non_negotiable_docs' : 'custom',
        text: `WE HEREBY CERTIFY THAT ${statement}.`,
        ...(/COURIER/i.test(statement) ? { postTextInstruction: 'COURIER COPY ENCLOSED' } : /E-?\s*MAIL/i.test(statement) ? { postTextInstruction: 'EMAIL COPY ENCLOSED' } : {})
      }, c));
      return;
    }

    // "<condition> MUST BE ... A CERTIFICATE (ISSUED BY THE BENEFICIARY) TO THIS EFFECT MUST ACCOMPANY ..."
    const effect = t.match(/^(.*?)\.?\s*(?:A|BENEFICIARY'?S?)\s+CERTIFICATE\s+(?:ISSUED\s+BY\s+THE\s+BENEFICIARY\s+)?(?:(?:TO|IN)\s+THIS\s+EFFECT|REGARDING\s+COMPLIANCE\s+OF\s+THE\s+ABOVE)/i);
    if (effect && !/INSURANCE|SHIPPING\s+ADVICE/i.test(t) && !(/NON-?\s*NEGOTIABLE/i.test(t) && findEmails(t).length)) {
      const statement = effect[1]
        .replace(/[\s,]+AND$/i, '')
        // "... MUST BE MENTIONED" -> "HAS BEEN MENTIONED"; "PACKING MUST BE EXPORT STANDARD" stays as written (LOL/0457)
        .replace(/\b(?:(?:MUST|SHOULD|SHALL)\s+BE|TO\s+BE)\s+(?=(?:(?:CLEARLY|DULY|PROPERLY|LEGIBLY|ALSO)\s+)?([A-Z]+))/i, (whole, next: string) => (isParticiple(next) ? 'HAS BEEN ' : whole))
        .replace(/\bAT\s+(?=WITHIN\b)/i, '')
        .replace(/\bDAYS\.\s+AFTER\b/i, 'DAYS AFTER')
        .replace(/\s*\/\s*/g, '/')
        .replace(/\)(?=[A-Z])/gi, ') ')
        .replace(/\bSHIPMENT(?=BY\b)/i, 'SHIPMENT ')
        .replace(/[.\s]+$/, '')
        .toUpperCase();
      beneficiaryCertificates.push(baseCert({
        id: `bc-${key}`, docTitle: 'BENEFICIARY CERTIFICATE', title: `BENEFICIARY CERTIFICATE (${c.id})`,
        clauseRef: c.id, certType: /COUNTRY\s+OF\s+ORIGIN/i.test(statement) ? 'country_of_origin' : /NON-?\s*NEGOTIABLE/i.test(statement) ? 'non_negotiable_docs' : 'custom',
        text: `WE HEREBY CERTIFY THAT ${statement}.`,
        ...(/NON-?\s*NEGOTIABLE/i.test(statement) ? { postTextInstruction: /COURIER/i.test(statement) ? 'COURIER COPY ENCLOSED' : 'EMAIL COPY ENCLOSED' } : {})
      }, c));
      // Non-negotiable documents sent "BY EMAIL" without a usable address in the clause ("BY EMAIL." on LOL/0394,
      // "EMAIL-RUNARIZVIFASHIONS.COM" on LOL/0204): the e-mail copy goes to the applicant's address given elsewhere
      if (/NON-?\s*NEGOTIABLE/i.test(statement) && /\bE-?\s*MAIL\b/i.test(statement) && !/COURIER/i.test(statement)) {
        const token = statement.match(/E-?\s*MAIL\s*[:\-.]?\s*([A-Z0-9._-]+\.[A-Z]{2,})\b/i)?.[1].toLowerCase() || '';
        const email = applicantEmailAny || token;
        beneficiaryCertificates.push(emailCopy(`bc-${key}-email`, c, [recipientFor({ party: 'APPLICANT', email })],
          `ONE SET OF NON-NEGOTIABLE DOCUMENTS FOR OUR INV. NO. ${draftData.invoiceNo}`,
          `Please find attached herewith one set of non-negotiable documents for our invoice no. ${draftData.invoiceNo}.`));
      }
    }
  });

  // "CERTIFICATE OF ORIGIN ... STATING THAT MERCHANDISES ARE OF INDIA ORIGIN" -> that statement on the COO
  const cooClause = clauses.find(c => /CERTIFICATE\s+OF\s+ORIGIN/i.test(c.verbatimText) && /\b(?:STATING|CERTIFYING)\b/i.test(c.verbatimText))?.verbatimText.replace(/\s+/g, ' ') || '';
  const cooStatement = cooClause.replace(/'(INDIA[N]?)'/gi, '$1').match(/\b(STATING|CERTIFYING)\s+(?:THAT\s+)?((?:THE\s+)?(?:MERCHANDISE|GOODS)S?\s+(?:ARE|IS)\s+OF\s+INDIA[N]?\s+ORIGIN)/i);
  const cooAsksLcNo = /\b(?:THIS\s+)?(?:L\/?C|CREDIT)\s+(?:NO|NUMBER)\b/i.test(cooClause);
  const originAsMentioned = cooClause.match(/\bCERTIFYING\s+(?:THAT\s+)?THE\s+COUNTRY\s+OF\s+ORIGIN\s+OF\s+(?:THE\s+)?GOODS\s+AS\s+MENTIONED\s+IN\s+(.+?)\s*(?:\.\s|\.?$)/i);
  const originAsMentionedLine = (() => {
    if (!originAsMentioned) return '';
    const where = originAsMentioned[1].trim();
    const point = where.match(/^POINT\s+NO\.?\s*(\d+)\s+(?:OF\s+)?FIELD\s+(46A|47A)$/i);
    const proforma = point
      ? clauses.find(c => c.id === `${point[2].toUpperCase()}.${point[1]}`)?.verbatimText.replace(/\s+/g, ' ')
          .match(new RegExp(String.raw`PROFORMA\s+INVOICE\s+(?:NUMBER\s+AND\s+DATE|NO\.?)\s*:?\s*(${PROFORMA}\s*(?:DATE|DTD?|DATED)\.?\s*:?\s*[\d.\/-]+)`, 'i'))
      : null;
    return `WE HEREBY CERTIFYING THAT THE COUNTRY OF ORIGIN OF THE GOODS AS MENTIONED IN ${proforma ? `PROFORMA INVOICE NUMBER ${proforma[1].toUpperCase()}` : where.toUpperCase()}`;
  })();
  const cooGoods = [
    `${pkgDisplay}, ${goodsBlock.split('\n').join(' ').replace(/[.,\s]+$/, '')}${ids.hsCode && !mandates.length && !/H\.?\s*S\.?\s*CODE/i.test(`${ids.hsCode}\n${goodsBlock}\n${refLines.join('\n')}`) ? `, HS Code: ${ids.hsCode}` : ''}`,
    [refAndMandate.join(' '), ...packingStandardLines].join(' '),
    cooAsksLcNo ? lcLine : '',
    cooStatement
      ? (/STATING/i.test(cooStatement[1]) ? `WE CONFIRM THAT ${cooStatement[2].toUpperCase()}.` : `WE HEREBY ${cooStatement[1].toUpperCase()} THAT ${cooStatement[2].toUpperCase()}.`)
      : originAsMentionedLine || (originCert ? `WE CERTIFYING ${originCert[1].toUpperCase()} ${lcLine}` : '')
  ].filter(Boolean).join('\n');

  // ---- packing list: what the LC asks it to evidence, and the packing-details table ----
  const packingClause = clauses.find(c => /^\W*(?:\(?\d+\)\s*)?(?:\+\s*)?(?:DETAILED\s+|SIGNED\s+)*PACKING\s+LIST\b/i.test(c.verbatimText.trim().replace(/^\+\s*/, '')))?.verbatimText.replace(/\s+/g, ' ') || '';
  const evidencing = packingClause.match(/\b(EVIDENCING|CERTIFYING|STATING|CONFIRMING)\s+(?:THAT\s+)?(.*?)(?=\s+AND\s+MUST\b|\s+(?:AND\s+)?MENTIONING\b|\.\s|\.?$)/i);
  const eachWeights = packingClause.match(/GROSS\s+AND\s+NET\s+WEIGHTS?\s+OF\s+(?:THE\s+)?([A-Z]+)\s+OF\s+EACH\b/i);
  const unitName = pkgKind.replace(/S$/, '');
  const perPkg = (w: number | null) => (w != null && pkgCount ? (Math.round((w / pkgCount) * 100) / 100).toFixed(2) : '');
  const perPackageWeightLines = eachWeights && unitName && perPkg(grossWt) && perPkg(netWt)
    ? ['', `GROSS WEIGHT OF THE ${eachWeights[1].toUpperCase()} OF EACH ${unitName}: ${perPkg(grossWt)} KGS`, '',
      `NET WEIGHT OF THE ${eachWeights[1].toUpperCase()} OF EACH ${unitName}: ${perPkg(netWt)} KGS`]
    : [];
  // "EVIDENCING PACKING IN PALLETS AND CARTONS" (LOL/0481) is certified as a fact of this shipment:
  // "WE HEREBY CERTIFY THAT THE GOODS HAVE BEEN PACKED IN PALLETS AND CARTONS FOR THIS SHIPMENT."
  const evidencedPacking = evidencing?.[2].replace(/[.\s]+$/, '').match(/^PACK(?:ING|ED)\s+(IN\s+.*)$/i);
  const packingStatements = [
    evidencedPacking ? `WE HEREBY CERTIFY THAT THE GOODS HAVE BEEN PACKED ${evidencedPacking[1].toUpperCase()} FOR THIS SHIPMENT.`
      : evidencing ? `WE HEREBY ${evidencing[1].toUpperCase()} THAT ${evidencing[2].replace(/[.\s]+$/, '').toUpperCase()}.` : '',
    // "QUANTITY, GROSS WEIGHT OF THE GOODS MUST BE MENTIONED IN PACKING LIST AND TRANSPORT DOCUMENTS."
    clauses.some(c => /GROSS\s+WEIGHT[^.]*MUST\s+BE\s+MENTIONED\s+IN\s+PACKING\s+LIST/i.test(c.verbatimText)) && grossWt != null
      ? `TOTAL GROSS WEIGHT OF GOODS: ${formatKgs(grossWt)}` : '',
    // "PACKING: MUST BE EXPORT STANDARD SEA WORTHY."
    ...clauses.map(c => c.verbatimText.replace(/\s+/g, ' ').trim().replace(/^\(?\d{1,2}\)\s*/, '')).filter(t => /^PACKING\s*:/i.test(t))
      .map(t => certifiedPackingText(t, 'PACKING LIST') || (/CERTIFIED\s+BY\s+(?:THE\s+)?BENEFICIARY/i.test(t) ? '' : t.replace(/[.\s]+$/, ''))),
    ...(packingStandardLines.length ? ['', ...packingStandardLines] : []),
    ...perPackageWeightLines
  ].filter(Boolean).flatMap(l => wrapLine(l));
  const marksLines = (baseMarks || '').split('\n').map(l => l.trim()).filter(Boolean);
  const countLines = marksLines.slice(0, 2).filter((l, k) => k === 0 || !/COUNTRY|CARTON|ROLL|BALE|PALLET|TOTAL|CONTAINER|NOS\b/i.test(l));
  const perUnit = (w: number | null) => (w != null && pkgCount ? Math.round((w / pkgCount) * 100) / 100 : null);
  // Cartons / bales / pallets carry a per-lot details table; rolls of fabric do not
  const showPackingDetails = !/ROLL/i.test(pkgKind);

  return {
    generatorVersion: DOC_GENERATOR_VERSION,
    commercialInvoice: {
      exporter,
      invoiceNo: draftData.invoiceNo,
      invoiceDate: finalInvoiceDate,
      irnno: draftData.irnno || undefined,
      copyLabel: '',
      otherReference,
      consignee,
      buyerIfOtherThanConsignee: applicantBlock,
      notifyParty: notify1,
      buyersOrderNo,
      buyersOrderDate: '',
      lcReference: lc.lcNumber,
      lcDateReference: lcDate,
      termsOfDelivery: [incoterm, lcLine].filter(Boolean).join('\n'),
      paymentTenorLine: tenor,
      tenor,
      countryOfOrigin: 'INDIAN ORIGIN',
      countryOfFinalDestination: country || draftData.countryOfFinalDestination,
      preCarriageBy,
      placeOfReceipt,
      vesselFlightNo: vesselForDocs,
      portOfLoading: pol,
      portOfDischarge: docPod,
      finalDestination: docFinal,
      currency,
      lineItems: multi && shippedItems.length > 1
        // One row per LC product shipped (LC price); the lines 45A states for all products close the last row
        ? shippedItems.map((s, k) => ({
          ...item,
          marksAndNos: k === 0 ? marks : '',
          noAndKindOfPkg: k === 0 ? pkgDisplay : '',
          description: k === shippedItems.length - 1
            ? [[multi.perItem[k], ...multi.common, ...refLines].join('\n'), ...invoiceTail].filter(Boolean).join('\n\n')
            : multi.perItem[k],
          quantity: s.quantity,
          uom: s.uom,
          unitOfRate: s.uom,
          rate: s.unitPrice,
          amount: s.amount
        }))
        : [{
          ...item,
          marksAndNos: marks,
          noAndKindOfPkg: pkgDisplay,
          description: invoiceDescription,
          quantity: qty,
          uom: qtyUom,
          unitOfRate: qtyUom,
          rate: shippedItems.length === 1 ? shippedItems[0].unitPrice : rate,
          amount
        }],
      totalQuantity: qty,
      totalAmount: amount,
      amountInWords,
      declarationText: INVOICE_DECLARATION,
      additionalDeclarations: [],
      rexNumber: '',
      fobValue,
      freightAmount,
      showFobFreightSplit: fobFreightRequired,
      exchangeRate: draftData.exchangeRate,
      showExchangeRate: false,
      appliedClauseTraces: traces('invoice', 'invoice.description')
    },
    packingList: {
      exporter,
      invoiceNo: draftData.invoiceNo,
      invoiceDate: transport.isRoad ? finalInvoiceDate : formatTradeDate(finalInvoiceDate, '-'),
      exporterRef: '',
      buyersOrderNo,
      buyersOrderDate: '',
      otherReference,
      consignee,
      buyerIfOtherThanConsignee: applicantBlock,
      countryOfOrigin: 'INDIAN ORIGIN',
      countryOfFinalDestination: country || draftData.countryOfFinalDestination,
      preCarriageBy,
      placeOfReceipt,
      vesselFlightNo: vesselForDocs,
      portOfLoading: pol,
      portOfDischarge: docPod,
      finalDestination: docFinal,
      termsOfDelivery: [incoterm, lcLine, '', tenor].join('\n').trim(),
      marksAndNos: marks,
      containerNo: containerSeal,
      noAndKindOfPkg: pkgDisplay,
      goodsDescriptionVerbatim: [goodsWithRefs, ...packingStatements].join('\n'),
      remarks: '',
      bakedPalletQuote: '',
      // One lot per shipment: count from the shipping mark, weights per package (lot no. is typed in stage 5).
      // Several counts packed in pallets and cartons together (LOL/0481: "100 CRTNS+PLTS"): a row per count, and the
      // per-unit weights, which one total cannot give, are left for the clerk
      packingRows: severalProducts && countLines.length > 1
        ? countLines.map((count, k) => ({
          lotNo: '',
          count,
          noOfUnits: '',
          containerSealNo: k === 0 ? containerSeal : '',
          netWtKg: null,
          grossWtKg: null
        }))
        : [{
          lotNo: '',
          count: countLines.join(' '),
          noOfUnits: pkgDisplay,
          containerSealNo: containerSeal,
          netWtKg: /[+&]/.test(pkgDisplay) ? null : perUnit(netWt),
          grossWtKg: /[+&]/.test(pkgDisplay) ? null : perUnit(grossWt)
        }],
      // the LC's own word: "DETAILED PACKING LIST" (LOL/0321, 0481) / "DETAIL PACKING LIST" (LOL/0087, 0394 actual)
      docHeading: (clauseText.match(/\b(DETAIL(?:ED|S)?)\s+PACKING\s+LIST/i)?.[1].toUpperCase() || '') ? `${clauseText.match(/\b(DETAIL(?:ED|S)?)\s+PACKING\s+LIST/i)![1].toUpperCase()} PACKING LIST` : 'PACKING LIST',
      copyLabel: '',
      showPackingDetails,
      totalNetWtKg: netWt,
      totalGrossWtKg: grossWt,
      totalCartonsOrPackages: pkgDisplay,
      appliedClauseTraces: traces('packing_list', 'packingList.description')
    },
    billOfLading: {
      exporter,
      shipper: exporter,
      invoiceNo: draftData.invoiceNo,
      invoiceDate: finalInvoiceDate,
      consignee,
      consigneeVatBin: '',
      buyerIfOtherThanConsignee: applicantBlock,
      notifyParty1: notify1,
      notifyParty1VatBin: '',
      notifyParty2: notify2,
      notifyParty2VatBin: '',
      // An instruction to the line: vessel and container are not known to it yet (LOL/0307, 0394 instructions).
      // Once the B/L is in (uploaded or typed in stage 4), its vessel and container are shown as well.
      vesselFlightNo: blKnown ? vesselForDocs : '',
      portOfLoading: pol,
      portOfDischarge: pod,
      finalDestination: finalDest,
      marksAndNos: blKnown ? marks : blMarks,
      packagesCountAndKind: pkgDisplay,
      goodsDescription: mandates.length
        ? [goodsBlock, ...refAndMandate, ...packingStatements.filter(l => /TOTAL\s+GROSS\s+WEIGHT/i.test(l))].join('\n')
        : [goodsBlock, refParts.lcLine && style.lcNumberWithBank && issuingBankName ? `${refParts.lcLine} OF\n${issuingBankName}` : refParts.lcLine].join('\n'),
      referencesInDescription: mandates.length > 0,
      totalGrossWtKg: grossWt,
      totalNetWtKg: netWt,
      containerSealNos: blKnown ? containerSeal : '',
      freightStatus: /FREIGHT\s+COLLECT/i.test(clauseText) ? 'FREIGHT COLLECT' : 'FREIGHT PREPAID',
      shippingBillNo: shipment?.shippingBillNo || '',
      shippingBillDate: shipment?.shippingBillDate || '',
      // "14(FOURTEEN) DAYS FREE TIME CONTAINER DETENTION IS ALLOWED AT THE PORT OF DESTINATION SHOULD BE MENTIONED ..."
      freeDetentionClause: (() => {
        const m = clauseText.replace(/\s+/g, ' ').match(/\b(\d{1,3})\s*(?:\([A-Z ]+\))?\s*DAYS\s+FREE\s+(?:TIME\s+)?(?:CONTAINER\s+)?DETENTION/i);
        return m ? `${Number(m[1])} DAYS FREE CONTAINER DETENTION AT DESTINATION PORT` : '';
      })(),
      agentDetailsAtDestination: 'AGENT ADDRESS/TEL/FAX NO. AT DESTINATION PORT',
      blWeightCheckClause: 'CHECK NET/GR WT/ NO. OF CARTON AS PER SHIPPING BILL',
      lcNumber: lc.lcNumber,
      lcDate,
      insuranceCoverNote: refParts.coverNote,
      exportLcSclNo: refParts.exportLcSc,
      vatApplicant: refParts.vatApplicant || (binOnBl ? ids.applicantBin : ''),
      vatIssuingBank: refParts.vatIssuingBank || (binOnBl ? ids.issuingBankBin : ''),
      hsCodeNo: refParts.hsCode,
      tinNo: refParts.tin,
      ircNo: refParts.irc,
      binNo: refParts.bin,
      underBond: refParts.underBond,
      cleanOnBoardClause: !transport.isRoad,
      appliedClauseTraces: traces('bill_of_lading', 'billOfLading.instructions')
    },
    certificateOfOrigin: {
      exporter,
      invoiceNo: draftData.invoiceNo,
      invoiceDate: formatTradeDate(finalInvoiceDate, '-'),
      consignee: applicantBlock,
      countryOfOrigin: 'INDIA',
      issuingAuthority: 'BOMBAY CHAMBER OF COMMERCE AND INDUSTRY',
      originDeclaration: `The undersigned hereby declare that the above details and statements are correct that all the good(s) were produced in India and that they comply with the origin requirements for export to ${country ? country.charAt(0) + country.slice(1).toLowerCase() : 'the importing country'} (Importing Country)`,
      goodsDescription: cooGoods,
      marksAndNos: marks,
      quantityWithUom: `${qty.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} ${pluralUom(qtyUom)}`,
      grossWeightKg: grossWt,
      netWeightKg: netWt,
      portOfLoading: pol,
      portOfDischarge: docPod,
      vesselFlightNo: vesselForDocs,
      containerSealNos: containerSeal,
      cartonCountOrPackages: pkgDisplay,
      hsCode: ids.hsCode,
      lcNumber: lc.lcNumber,
      lcDate,
      contractReference: buyersOrderNo,
      insuranceCoverNote: '',
      termsOfDelivery: incoterm,
      placeAndDateOfIssue: `MUMBAI, ${formatTradeDate(docsDate, '-')}`,
      vatApplicant: '',
      vatIssuingBank: '',
      appliedClauseTraces: traces('certificate_of_origin', 'coo.goodsDescription')
    },
    billOfExchange: {
      currency,
      amount,
      invoiceNo: draftData.invoiceNo,
      invoiceDate: formatTradeDate(finalInvoiceDate, '-'),
      // Bill of exchange is dated the transport document date; tenor and drawee are the LC's, never assumed
      date: formatTradeDate(tdDate || docsDate, '-'),
      tenor,
      amountInWords,
      drawnUnderBank: lc.issuingBank?.name || '',
      lcNumber: lc.lcNumber,
      lcDate,
      drawee: deriveDrawee(lc, clauses),
      drawer: exporter,
      accountOf: pkgDisplay,
      // Lahoti rule (2026-12-23): land export -> BY ROAD (never the truck no.); sea -> the vessel and voyage, blank
      // for the clerk until the vessel is known
      packagesShippedBy: vesselForDocs,
      blAirBillRef: tdNo ? `${tdNo} DT.${formatTradeDate(tdDate, '/', true)}` : '',
      // An LC that orders nothing onto all documents, outside Bangladesh, has the draft line alone (LOL/0440, 0481);
      // the Vietnam set names the issuing bank after it ("... DATE 261002 OF HOCHIMINH CITY DEVELOPMENT JOINT STOCK
      // COMMERCIAL BANK")
      headerText: (() => {
        const drawnUnder = markedDrawnUnder(clauses) || `DRAWN UNDER ${draftDrawnOn(clauses) && !/^(?:US|(?:THE\s+)?ISSUING\s+BANK)$/i.test(draftDrawnOn(clauses)) ? `${draftDrawnOn(clauses)} ` : ''}${draftLcRefText(clauses, lc.lcNumber, lcDate)}`;
        if (!mandates.length && !/BANGLADESH/i.test(country || '')) {
          return style.lcNumberWithBank && issuingBankName ? `${drawnUnder} OF ${issuingBankName}` : drawnUnder;
        }
        // The draft line already names the credit: the mandated text's own opening "LETTER OF CREDIT NUMBER 141626230085
        // DATE 261025" is not printed a second time (LOL/0457 B/E: "... DATE 261025 IRC NO.BA-0168972 ...")
        const lcNo = (lc.lcNumber || '').trim();
        let rest = refAndMandateAlone.join(' ');
        // The number is matched whatever its separators ("411012739444-L" / "411012739444 L" / "411012739444L"), and
        // under any of the LC's names for it ("DOCUMENTARY CREDIT NUMBER AND DATE:", "EXPORT L/C NO.", "THE LC NO.")
        const bare = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (lcNo && bare(drawnUnder).includes(bare(lcNo))) {
          const no = bare(lcNo).split('').join(String.raw`[\s\-\/.]*`);
          // every opening that names it: a reference line put in front ("LETTER OF CREDIT NUMBER .. DATE ..") and the LC's own
          const opening = new RegExp(String.raw`^\s*(?:(?:THE|OUR|SAID|EXPORT|IMPORT|IRREVOCABLE)\s+)*(?:(?:LETTER\s+OF|DOCUMENTARY)\s+CREDIT|L\s?\/\s?C|LC|DC|CREDIT)\s*(?:NUMBER|NO\.?|#)\s*(?:AND\s+DATE\s*)?[:\-]?\s*${no}(?![A-Z0-9])\s*(?:[,.]?\s*(?:(?:L\/C|LC|DC)\s+)?(?:ISSUE\s+)?(?:DATED?|DTD?\.?)\s*[:\-]?\s*[\d.\/-]*\d)?\s*[,.;]?\s*(?:AND\s+)?`, 'i');
          while (opening.test(rest)) rest = rest.replace(opening, '');
        }
        return [drawnUnder, rest, mandates.length ? '' : 'COUNTRY OF ORIGIN: INDIA'].filter(Boolean).join('\n');
      })(),
      payToOrderOf,
      presentingBankProfile: bank,
      appliedClauseTraces: traces('bill_of_exchange', 'billOfExchange')
    },
    beneficiaryCertificates
  };
}

export function generateComplianceChecklist(
  lcDetails: LCDetails,
  shipmentDate?: string
): ComplianceChecklist {
  const presentationDays = lcDetails.presentationPeriodDays || lcDetails.periodForPresentationDays || 21;
  const deadline = presentationDeadline(lcDetails, shipmentDate);
  const iso = (d: Date | null) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '');
  const ship = parseTradeDate(shipmentDate);
  const latest = parseTradeDate(lcDetails.latestShipmentDate);
  const addDays = (n: number) => (ship ? iso(new Date(ship.getTime() + n * 86400000)) : '');
  const clauseText = [...(lcDetails.field46AClauses || []), ...(lcDetails.field47AClauses || [])].map(c => c.verbatimText).join('\n');

  const items: ComplianceChecklist['items'] = [
    {
      id: 'chk-presentation',
      title: `Present documents within ${presentationDays} days of shipment date`,
      clauseRef: 'Field 48',
      deadline: iso(deadline),
      status: 'pending',
      description: ship
        ? `Documents must reach the negotiating bank by ${iso(deadline)} (and not after LC expiry ${lcDetails.expiryDate || ''}).`
        : 'Enter the LR / B/L date to calculate the presentation deadline.'
    },
    {
      id: 'chk-latest-shipment',
      title: 'Shipment on or before latest shipment date',
      clauseRef: 'Field 44C',
      deadline: lcDetails.latestShipmentDate || '',
      status: ship && latest ? (ship <= latest ? 'verified' : 'action_needed') : 'pending',
      description: `Latest shipment date ${lcDetails.latestShipmentDate || 'not stated'}; shipment date ${shipmentDate || 'not yet entered'}.`
    }
  ];

  if (/ADVISED\s+BY\s+COURIER|INSURANCE\s+COMPANY/i.test(clauseText)) {
    const m = clauseText.match(/WITHIN\s+(\w+)\s+DAYS\s+OF\s+SHIPMENT/i);
    const words: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5, SIX: 6, SEVEN: 7, EIGHT: 8, NINE: 9, TEN: 10 };
    const n = m ? (Number(m[1]) || words[m[1].toUpperCase()] || 7) : 7;
    items.push({
      id: 'chk-shipment-advice',
      title: 'Shipment advice to applicant, issuing bank and insurance company',
      clauseRef: '46A',
      deadline: addDays(n),
      status: 'pending',
      description: `Send the shipment advice within ${n} days of shipment and keep a copy for the document set.`
    });
  }
  if (/NON-?\s*NEGOTIABLE/i.test(clauseText)) {
    items.push({
      id: 'chk-non-negotiable',
      title: 'One set non-negotiable documents e-mailed to applicant',
      clauseRef: '46A',
      deadline: addDays(0),
      status: 'pending',
      description: 'E-mail the non-negotiable set and attach the certificate and e-mail copy to the originals.'
    });
  }
  if (/SHIPPING\s+ADVICE/i.test(clauseText)) {
    items.push({
      id: 'chk-shipping-advice-bank',
      title: 'Shipping advice e-mailed to issuing bank after shipment',
      clauseRef: '47A',
      status: 'pending',
      description: 'Send value shipped, truck receipt / B/L no. & date and the beneficiary certificate to the issuing bank.'
    });
  }

  return {
    blDate: shipmentDate || '',
    presentationDeadline: iso(deadline),
    lcExpiryDate: lcDetails.expiryDate || '',
    allPassed: false,
    items
  };
}

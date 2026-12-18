// Pre-shipment invoices, sale contracts and B/L facts for the three shipments Lahoti's docs team compared
// against the app in Dec 2026 (LOL/0307, LOL/0454, LOL/0394). Values are typed from the real documents in
// doc/client-feedback-2026-12/. The LCs are in lc0307.ts / lc0454.ts / lc0394.ts.
import { LCAmendment, LCClause, PreShipmentInvoiceData, SaleContractData, ShipmentTransportDetails } from '../../src/types';

const LAHOTI = {
  name: 'LAHOTI OVERSEAS LIMITED',
  address: '307, ARUN CHAMBERS,\nTARDEO ROAD,\nMUMBAI - 400 034 INDIA',
  cin: 'L74999MH1995PLC087643',
  gstin: '27AAACL2578H1ZE',
  pan: 'AAACL2578H'
};

const contract = (contractNo: string, contractDate: string): SaleContractData =>
  ({ documentType: 'sales', contractNo, contractDate, exporter: { name: LAHOTI.name, address: '' }, buyer: { name: '', address: '' }, orderCurrency: 'USD', items: [] } as unknown as SaleContractData);

// ---------------------------------------------------------------- LOL/0307 Liberty Knitwear
export const contract0307 = contract('S/0140/26-27', '17-08-2026');
export const pre0307: PreShipmentInvoiceData = {
  invoiceNo: 'LOL/0307/26-27',
  invoiceDate: '21/09/2026',
  buyersOrderNo: 'S/0085/26-27', // stale on the pre-shipment invoice; the contract is S/0140
  otherReference: 'BL No.',
  consignee: 'TO THE ORDER OF SHAHJALAL ISLAMIBANK PLC\nGULSHAN HUB, DHAKA-1212\nBANGLADESH',
  buyer: 'LIBERTY KNITWEAR LTD.\nG-88/1, CHANDRA, PALLI BIDDYUT,\nKALIAKOIR, GAZIPUR, BANGLADESH.',
  portOfLoading: 'MUNDRA, INDIA',
  portOfDischarge: 'CHITTAGONG,BANGLADESH',
  finalDestination: 'CHITTAGONG,BANGLADESH',
  countryOfOrigin: 'INDIAN ORIGIN',
  countryOfFinalDestination: 'BANGLADESH',
  termsOfDeliveryAndPayment: 'CFR CHITTAGONG,BANGLADESH(INCOTERM 2020)\nLC NO.296526060679-P DT. 07.09.2026\n\nAT 10 DAYS FROM BL DATE',
  exporter: LAHOTI,
  marksAndNos: 'NE 26/1 CH-CMPT\nBCI COTTON\nCARTON NOS :\n1 - 470\nTOTAL GROSS WT :\n23,876.000 KGS\nTOTAL NET WT :\n22560.000 KGS\nCONTAINER NO/SEAL NO :',
  packageCount: 470,
  packageKind: 'CARTONS',
  goodsQuantity: 22560,
  goodsQuantityUom: 'KGS',
  totalAmount: 70612.8,
  currency: 'USD',
  grossWeightKg: 23876,
  netWeightKg: 22560,
  freightAmount: 1020,
  insuranceAmount: 0,
  exchangeRate: 95.1,
  hsnCode: '52052310',
  items: [{ description: '100 PERCENT BCI COTTON COMBED\nCOMPACT GREY YARN ON CONES FOR KNITTING\nNE 26/1 CH--BCI COTTON', quantity: 22560, uom: 'KGS', rate: 3.13, amount: 70612.8 }]
} as PreShipmentInvoiceData;
export const ship0307: ShipmentTransportDetails = {
  transportDocNo: 'EGLV100670057115',
  transportDocDate: '25/09/2026',
  vehicleOrVessel: 'EVER ETHIC VOY NO: 185E',
  containerSealNo: 'ESGU1685765/EMCFLL2765',
  documentsDate: '25.09.2026',
  negotiatingBankId: 'scb-in',
  preparedBy: 'Kedar Haraskar',
  emailSentTime: '16.20 PM'
};

// ---------------------------------------------------------------- LOL/0454 Echotex
export const contract0454 = contract('S/0186/26-27', '16-09-2026');
export const pre0454: PreShipmentInvoiceData = {
  invoiceNo: 'LOL/0454/26-27',
  invoiceDate: '16/11/2026',
  buyersOrderNo: 'S/0186/26-27',
  otherReference: 'BL No.',
  consignee: 'TO THE ORDER OF STANDARD CHARTERED BANK\nDHAKA, BANGLADESH',
  buyer: 'ECHOTEX LIMITED\nWARD NO 07, HOLDING NO. A-30\nCHANDRA, KALIAKOIR, GAZIPUR - 1751\nBANGLADESH\nBIN NO. 000368453-0103',
  portOfLoading: 'MUNDRA, INDIA',
  portOfDischarge: 'CHITTAGONG,BANGLADESH',
  finalDestination: 'CHITTAGONG,BANGLADESH',
  countryOfOrigin: 'INDIAN ORIGIN',
  countryOfFinalDestination: 'BANGLADESH',
  termsOfDeliveryAndPayment: 'CFR CHATTOGRAM SEAPORT, CHITTAGONG\n\nL/C NO.411012739444-L-P DT. 26.10.2026\n\nAT 120 DAYS FROM B/L DATE',
  exporter: LAHOTI,
  marksAndNos: 'NE 34/1 CH\nBCI COTTYON\nCARTON NOS :\n1 - 480\nTOTAL GROSS WT :\n23,136.000 KGS\nTOTAL NET WT :\n21772.800 KGS\nCONTAINER NO/SEAL NO :',
  packageCount: 480,
  packageKind: 'CARTONS',
  goodsQuantity: 21772.8,
  goodsQuantityUom: 'KGS',
  totalAmount: 71850.24,
  currency: 'USD',
  grossWeightKg: 23136,
  netWeightKg: 21772.8,
  freightAmount: 990,
  insuranceAmount: 0,
  exchangeRate: 93.65,
  hsnCode: '52052410',
  items: [{ description: '100 PERCENT BCI COTTON COMBED\nGREY YARN ON CONES FOR KNITTING\nNE 34/1 CH-BCI COTTON', quantity: 21772.8, uom: 'KGS', rate: 3.3, amount: 71850.24 }]
} as PreShipmentInvoiceData;
export const ship0454: ShipmentTransportDetails = {
  transportDocNo: 'OOLU4055377469',
  transportDocDate: '19/11/2026',
  vehicleOrVessel: 'OOCL WASHINGTON VOY.NO.099 E',
  containerSealNo: 'OOLU9593080/IND0105670',
  documentsDate: '19.11.2026',
  negotiatingBankId: 'scb-in'
};

// ---------------------------------------------------------------- LOL/0394 M S Dyeing (+ amendment 1)
export const contract0394 = contract('S/0212/26-27', '23-09-2026');
export const pre0394: PreShipmentInvoiceData = {
  invoiceNo: 'LOL/0394/26-27',
  invoiceDate: '29/10/2026',
  buyersOrderNo: 'S/0212/26-27',
  otherReference: 'BL No.',
  consignee: 'TO THE ORDER OF AL-ARAFAH ISLAMI BANK PLC.,\nBIN NO.000096915-0208)',
  buyer: 'M.S. DYEING, PRINTING & FINISHING LTD\nPLOT NO:-B-237,B-252, B-260-273 BSCIC\nINDUSTRIAL ESTATE ENAYET NAGAR,\nFATULLAH, NARAYANGANJ 1420,\nBANGLADESH.',
  portOfLoading: 'MUNDRA, INDIA',
  portOfDischarge: 'CHITTAGONG,BANGLADESH',
  finalDestination: 'CHITTAGONG,BANGLADESH',
  countryOfOrigin: 'INDIAN ORIGIN',
  countryOfFinalDestination: 'BANGLADESH',
  termsOfDeliveryAndPayment: 'CFR CHATTOGRAM SEA PORT, BANGLADESH (INCOTERMS 2020)\nL/C NO.109126050118-P DT. 01.10.2026\n\nAT SIGHT',
  exporter: LAHOTI,
  marksAndNos: 'NE 26/1 CH-CMPT\nCARTON NOS :\n1 - 470\nTOTAL GROSS WT :\n23,876.000 KGS\nTOTAL NET WT :\n22560.000 KGS\nCONTAINER NO/SEAL NO :',
  packageCount: 470,
  packageKind: 'CARTONS',
  goodsQuantity: 22560,
  goodsQuantityUom: 'KGS',
  totalAmount: 67680,
  currency: 'USD',
  grossWeightKg: 23876,
  netWeightKg: 22560,
  freightAmount: 1020,
  insuranceAmount: 0,
  exchangeRate: 94.2,
  hsnCode: '52052310',
  items: [{ description: '100 PERCENT COTTON COMBED COMPACT\nGREY YARN ON CONES FOR KNITTING\nNE 30/1 CH-CMPT', quantity: 22560, uom: 'KGS', rate: 3, amount: 67680 }]
} as PreShipmentInvoiceData;
export const ship0394: ShipmentTransportDetails = {
  transportDocNo: 'EGLV100670059878',
  transportDocDate: '04/11/2026',
  vehicleOrVessel: 'EVER LYRIC VOY NO:077E',
  containerSealNo: 'EITU9329393/EMCFLK0205',
  documentsDate: '04.11.2026',
  negotiatingBankId: 'yes-in'
};

const clause = (field: '46A' | '47A', n: number, verbatimText: string): LCClause => ({
  id: `${field}.${n}`, field, clauseNumber: n, clauseMarker: `(${n})`, verbatimText,
  plainEnglishSummary: '', type: 'bake_in_instruction', affectedDocuments: ['all'], appliesToDocument: ['all']
} as LCClause);

/** MT707 no. 1 of 04.10.2026: 45B, 46B and 47B all "/REPALL/" — the whole fields are replaced. */
export const amendment0394: LCAmendment = {
  id: 'amd-1',
  amendmentNo: '1',
  amendmentDate: '261004',
  narrative: '45B/46B/47B REPALL',
  changes: [],
  goodsDescriptionReplacement: '26/1 CCH- 100 COTTON COMBED COMPACT YARN FOR 100 PERCENT EXPORT\nORIENTED READYMADE GARMENTS INDUSTRY.\n.\nTOTAL QUANTITY 67,680.00 KGS\n.\nCFR CHATTOGRAM SEA PORT, BANGLADESH (INCOTERMS 2020) AS PER\nPROFORMA INVOICE NO: S/0212/26-27, DATE:23-09-2026 OF THE\nBENEFICIARY.\n.\nTHEPRICE,QUALITY,QUANTITY AND SPECIFICATION OF THE GOODS\nMUST BE IN ACCORDANCE WITH THE ABOVE PROFORMA INVOICE.',
  replacesAll46A: true,
  replacesAll47A: true,
  patchedClauses: [
    clause('46A', 1, "BENEFICIARY'S DRAFT IN DUPLICATE DRAWN ON AL-ARAFAH ISLAMI BANK PLC.,HEAD OFFICE CORPORATE BRANCH, 63, PURANA PALTAN, DHAKA-1000, BANGLADESH UNDER THIS CREDIT AT SIGHT FOR FULL INVOICE VALUE."),
    clause('46A', 2, "MANUALLY SIGNED INVOICES IN6(SIX) REMARKING CFR VALUE AND FREIGHT SEPARATELY CERTIFYING MERCHANDISE IS OF INDIA ORIGIN MENTIONING IRC NO.BA-0170489 APPLICANT'S TIN NO.170030795879 BIN NO.001926315-0204 AND EXPORTER H.S. CODE: 52052310 IMPORTER H.S. CODE: 52052300."),
    clause('46A', 3, "FULL SET CLEAN 'SHIPPED ON BOARD' BILL OF LADING PLUS 03 (THREE) NON NEGOTIABLE COPIES MARKED ''FREIGHT PREPAID'' DRAWN OR ENDORSED TO THE ORDER OF AL-ARAFAH ISLAMI BANK PLC (BIN NO.000096915-0208) NOTIFYING M S DYEING PRINTING AND FINISHING LTD. PLOT NO.B-237-252,B-260-273 BSCIC INDUSTRIAL AREA,ENAYET NAGER FATULLAH, NARAYANGANJ-1420,BANGLADESH AND AL-ARAFAH ISLAMI BANK PLC.,HEAD OFFICE CORPORATE BRANCH, 63, PURANA PALTAN,DHAKA-1000, BANGLADESH"),
    clause('46A', 4, 'INSURANCE COVERED BY APPLICANT.ALL SHIPMENTS UNDER THIS CREDIT MUST BE ADVISED BY THE BENEFICIARY WITHIN 15(FIFTEEN) WORKING DAYS AFTER SHIPMENT DIRECT TO FEDERAL INSURANCE COMPANY LTD, HEAD OFFICE: NAVANA D.H TOWER (6TH FLOOR), 6, PANTHAPATH, DHAKA-1215, BANGLADESH. TEL: PABX: 02223374054 55 02223374068-69, 02223374056, 02223374057, 02223374058, .BY EMAIL:HEADOFFICE(A)FEDERALINSUBD.COM TO THE APPLICANT BY EMAIL. MSDYEING AT GMAIL.COM MENTIONING COVER NOTE NO FICL/DHK/MC-02479/09/2026,DATE: 30-09-2026 AND L/C NO. GIVING FULL DETAILS OF SHIPMENT. A BENEFICIARY CERTIFICATE REGARDING COMPLIANCE OF THE ABOVE REQUEST MUST ACCOMPANY SHIPPING DOCUMENTS.'),
    clause('46A', 5, 'CERTIFICATE OF ORIGIN IN DUPLICATE FROM CHAMBER OF COMMERCE/ GOVERNMENT APPROVED/BENEFICIARY AGENCY REQUIRED.'),
    clause('46A', 6, 'DETAILED PACKING LIST IN 6 (SIX) FOLDS DULY SIGNED BY THE BENEFICIARY.'),
    clause('46A', 7, 'ONE SET OF NON NEGOTIABLE DOCUMENTS MUST BE DISPATCHED TO APPLICANT AT WITHIN 07 (SEVEN) WORKING DAYS. AFTER SHIPMENT BY EMAIL. BENEFICIARYS CERTIFICATE TO THIS EFFECT MUST ACCOMPANY THE SHIPPING DOCUMENTS.'),
    clause('46A', 8, "COUNTRY OF ORIGIN MUST BE MENTIONED CLEARLY ON THE FACE OF GOODS/PACKAGES OF GOODS/POTS/BOX/CONTAINER ETC. BENEFICIARY'S CERTIFICATE TO THIS EFFECT MUST ACCOMPANY WITH THE SHIPPING DOCUMENTS."),
    clause('46A', 9, 'A CERTIFICATE ISSUED BY THE CARRIER OR ITS AGENT STATING THAT TRANSPORTATION/ SHIPMENT HAS BEEN EFFECTED IN COMPLIANCE WITH BANGLADESH LAWS AND REGULATIONS REGARDING VESSEL FLAGS, CARRIER FLAGS, PORTS, SHIPMENT AND TRANSHIPMENT MUST ACCOMPANY EACH SET OF DOCUMENTS.'),
    clause('46A', 10, 'BENEFICIARY ISSUE A CERTIFICATE THAT THE QUANTITY, QUALITY, CLASSIFICATION, DESCRIPTION, SPECIFICATION, WEIGHT OF THE GOODS ARE FULLY AS PER LC TERMS.'),
    clause('47A', 1, 'DOCS EVIDENCING SHIPMENT PRIOR TO L/C DATE NOT ACCEPTABLE.'),
    clause('47A', 2, 'CLAUSED, SHORT FORM, BLANK BACK AND CHARTER PARTY BILL OF LADING NOT ACCEPTABLE.'),
    clause('47A', 3, "L/C NUMBER, DATE, ISSUING BANK'S NAME,ADDRESS,APPLICANTS NAME ADDRESS,EXPORT S/C:MS-GOR-AIBL-004-2026,DATE: 08-06-2026 TIN NO.170030795879 AND BIN NO.001926315-0204 MUST BE MENTIONED IN ALL SHIPPING DOCUMENTS EXCEPT SHIPPING LINE'S CERTIFICATES."),
    clause('47A', 4, "AGAINST EACH SET OF IMPORT DOCUMENTS 'ARRANGEMENT OF PAYMENT CHARGE' MAXIMUM AMOUNT OF EQV USD 50.00 AND 'DISCREPANCY CHARGE (IF ANY)' MAXIMUM AMOUNT OF EQV USD 50.00 WITH RELATED 'SWIFT CHARGE' EQV USD 11.00 WILL BE DEDUCTED FROM THE BILL VALUE."),
    clause('47A', 5, 'QUANTITY, GROSS WEIGHT OF THE GOODS MUST BE MENTIONED IN PACKING LIST AND TRANSPORT DOCUMENTS.'),
    clause('47A', 6, 'ALL DOCUMENTS MUST BE IN ENGLISH.'),
    clause('47A', 7, 'PACKING: MUST BE EXPORT STANDARD SEA WORTHY.'),
    clause('47A', 8, 'THE NAME OF SHIPPING AGENT WITH DETAILED ADDRESS (TELEPHONE/MOBILE AND FAX NO.) MUST BE MENTIONED IN BILL OF LADING AT THE PORT OF DISCHARGE.'),
    clause('47A', 9, 'THIS LC IS OPENED UNDER EDF FACILITY.'),
    clause('47A', 10, '(+/-5 PCT) MORE OR LESS QUANTITY AND AMOUNT ACCEPTABLE.')
  ],
  appliedAt: '2026-10-13'
};

// ---------------------------------------------------------------- LOL/0204 Rizvi Fashions (LC 106626060234, MT799 amendment)
export const contract0204 = contract('S/0078/26-27', '16-06-2026');
export const pre0204: PreShipmentInvoiceData = {
  invoiceNo: 'LOL/0204/26-27',
  invoiceDate: '31/07/2026',
  buyersOrderNo: 'S/0078/26-27',
  otherReference: 'BL No.',
  consignee: 'TO THE ORDER OF AL-ARAFAH ISLAMI BANK PLC.,\n(BIN NO.000096915-0208)',
  buyer: 'RIZVI FASHIONS LIMITED\nANWAR JANG ROAD 1 NO.\nKALMA BAZAR, SAVAR\nDHAKA - 1341, BANGLADESH',
  portOfLoading: 'MUNDRA, INDIA',
  portOfDischarge: 'CHITTAGONG,BANGLADESH',
  finalDestination: 'CHITTAGONG,BANGLADESH',
  countryOfOrigin: 'INDIAN ORIGIN',
  countryOfFinalDestination: 'BANGLADESH',
  termsOfDeliveryAndPayment: 'CFR CHATTOGRAM PORT, BANGLADESH(INCOTERMS 2020)\n\nL/C NO.106626060234-P DT. 29.06.2026\n\nAT 90 DAYS FROM THE DATE OF B/L',
  exporter: LAHOTI,
  marksAndNos: 'NE 28/1 CH-CMPT\nBCI COTTON\nCARTON NOS :\n1 - 470\nTOTAL GROSS WT :\n23,876.000 KGS\nTOTAL NET WT :\n22560.000 KGS\nCONTAINER NO/SEAL NO :',
  packageCount: 470,
  packageKind: 'CARTONS',
  goodsQuantity: 22560,
  goodsQuantityUom: 'KGS.',
  totalAmount: 68808,
  currency: 'USD',
  grossWeightKg: 23876,
  netWeightKg: 22560,
  freightAmount: 923,
  insuranceAmount: 0,
  exchangeRate: 95.45,
  hsnCode: '52052310',
  items: [{ description: '100 PERCENT BCI COTTON COMBED COMPACT GREY YARN ON CONES FOR KNITTING\nNE 28/1 CH-CMPT-BCI COTTON', quantity: 22560, uom: 'KG', rate: 3.05, amount: 68808 }]
} as PreShipmentInvoiceData;
export const ship0204: ShipmentTransportDetails = {
  transportDocNo: 'MEDUXW998959',
  transportDocDate: '08/08/2026',
  vehicleOrVessel: 'CONTI MAKALU - IV632A',
  containerSealNo: 'TIIU4540125/40HC',
  documentsDate: '12.08.2026'
};
/** MT799 of 02.07.2026, as the amendment extractor returns it: clause (02) of 46A with the new H.S. codes. */
export const amendment0204: LCAmendment = {
  id: 'amd-1',
  amendmentNo: '1',
  amendmentDate: '260702',
  narrative: "2. IN CLAUSE (02) UNDER F46A OF THE LC PLEASE INSERT THE WORDS AS: ''BANGLADESH HS CODE:5205.23.00 AND INDIA HS CODE: 5205.23.10'' WITH THE EXISTING",
  changes: [{ field: '41D', oldValue: 'ANY BANK OF INDIA BY NEGOTIATION', newValue: 'ANY BANK BY NEGOTIATION', impact: '' }],
  patchedClauses: [clause('46A', 2, 'MANUALLY SIGNED INVOICES IN 6(SIX) FOLDS REMARKING FOB VALUE AND FREIGHT SEPARATELY CERTIFYING MERCHANDISE IS OF INDIA ORIGIN MENTIONING IRC NO.BA-216085 AND BANGLADESH HS CODE:5205.23.00 AND INDIA HS CODE: 5205.23.10.')],
  appliedAt: '2026-07-03'
};

// ---------------------------------------------------------------- LOL/0457 Sam Ree Dyeing (LC 141626230085, 1st amendment)
export const contract0457 = contract('S/0228/26-27', '30/09/2026');
/** As the pre-shipment extractor returned it (port of loading printed as the terminal code "GTI"). */
export const pre0457: PreShipmentInvoiceData = {
  invoiceNo: 'LOL/0457/26-27',
  invoiceDate: '26/11/2026',
  buyersOrderNo: 'S/0228/26-27',
  otherReference: 'BL No.',
  consignee: 'TO THE ORDER OF DHAKA BANK PLC,\nGULSHAN BRANCH\nGULSHAN AVENUE, GULSHAN-1\nDHAKA - 1212',
  buyer: 'SAM REE DYEING (BD) LTD.\n68/1, GULSHAN AVENUE,GULSHAN DHAKA-1212\nMOUZA - 1248 & 268, PLOT - 395 & 393\nGHORASHAL, POLASH 1613\nNORSHINGDI, BANGLADESH,',
  portOfLoading: 'GTI',
  portOfDischarge: 'CHITTAGONG,BANGLADESH',
  finalDestination: 'CHITTAGONG,BANGLADESH',
  countryOfOrigin: 'INDIAN ORIGIN',
  countryOfFinalDestination: 'BANGLADESH',
  termsOfDeliveryAndPayment: 'CFR CHITTAGONG SEAPORT,BANGLADESH(INCOTERM 2020)\n\nLC NO.141626230085-PP DT. 25.10.2026\n\nAT SIGHT',
  exporter: LAHOTI,
  marksAndNos: 'NE 32/2 KH\nCARTON NOS :\n1 - 418\nTOTAL GROSS WT :\n20,047.280 KGS\nTOTAL NET WT :\n18960.480 KGS\nCONTAINER NO/SEAL NO :',
  packageCount: 418,
  packageKind: 'CARTONS',
  goodsQuantity: 18960.48,
  goodsQuantityUom: 'KGS',
  totalAmount: 59725.51,
  currency: 'USD',
  grossWeightKg: 20047.28,
  netWeightKg: 18960.48,
  freightAmount: 1150,
  insuranceAmount: 0,
  exchangeRate: 92.4,
  hsnCode: '52053410',
  items: [{ description: '100 PERCENT COTTON CARDED GREY\nYARN ON CONES FOR KNITTING\nNE 32/2 KH', quantity: 18960.48, uom: 'KG', rate: 3.15, amount: 59725.51 }]
} as PreShipmentInvoiceData;
export const ship0457: ShipmentTransportDetails = {
  transportDocNo: 'EGLV100650422781',
  transportDocDate: '02/12/2026',
  vehicleOrVessel: 'NORTHERN PRACTISE VOY NO: 52E',
  containerSealNo: 'DRYU9845402/EMCLWH9565',
  documentsDate: '02.12.2026',
  negotiatingBankId: 'yes-in'
};
/** 1st amendment as the amendment extractor returned it: 47A clause 3 BIN/VAT 0306 -> 0310. */
export const amendment0457: LCAmendment = {
  id: 'amd-1',
  amendmentNo: '1',
  amendmentDate: '2026-12-06',
  narrative: "/ADD/+IN F47A CLAUSE 3 PLEASE READ ' BIN/VAT REG\nNO.000901658-0310'\nI/O ' BIN/VAT REG NO.000901658-0306'",
  changes: [],
  patchedClauses: [clause('47A', 3, "APPLICANT'S FULL NAME AND ADDRESS, TIN NO.296931280595\nBIN/VAT REG NO.000901658-0310 MUST APPEAR IN ALL\nSHIPPING DOCUMENTS EXCEPT BILL OF EXCHANGE")],
  appliedAt: '2026-12-06'
};

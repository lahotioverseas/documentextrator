// LOL/0204/26-27 Rizvi Fashions, Al-Arafah Islami Bank LC 106626060234 (amended by MT799 of 02.07.2026)
// LC: what the app's LC extractor (src/server/extractors/lc.ts) returned for the real MT700, clauses mapped and classified as Stage 3 does.
import { LCDetails } from '../../src/types';

export const lc = {
  "lcNumber": "106626060234",
  "issueDate": "260629",
  "advisingBankRef": "003ELUC261800001",
  "stepReference": "1846 260629MSHQINBBAXXX2378166149",
  "advisingBank": {
    "name": "MASHREQ BANK",
    "branch": null,
    "swift": "MSHQINBBXXX",
    "address": "MUMBAI IN"
  },
  "issuingBank": {
    "name": "AL-ARAFAH ISLAMI BANK PLC.",
    "swift": "ALARBDDH066",
    "city": "DHAKA",
    "country": "BD"
  },
  "formOfCredit": "IRREVOCABLE",
  "applicableRules": "UCP LATEST VERSION",
  "expiryDate": "260830",
  "expiryPlace": "INDIA",
  "applicant": {
    "name": "RIZVI FASHIONS LTD.",
    "address": "ANWAR JANG ROAD 1 NO KALMA BAZAR, SAVAR, DHAKA- 1341 BANGLADESH",
    "country": "BANGLADESH",
    "bin": "000478608-0112",
    "tin": "249030670259",
    "vat": null
  },
  "beneficiary": {
    "name": "LAHOTI OVERSEAS LIMITED.",
    "address": "307, ARUN CHAMBERS, TARDEO ROAD,\nMUMBAI CENTRAL MUMBAI,\nMAHARASHTRA-400034, INDIA"
  },
  "irnNumber": null,
  "currency": "USD",
  "amount": 207552,
  "tolerancePercentage": {
    "positive": null,
    "negative": null
  },
  "availableWith": "ANY BANK OF INDIA",
  "availableBy": "BY NEGOTIATION",
  "tenor": "At 90 DAYS FROM THE DATE OF BILL OF LADING",
  "partialShipment": "ALLOWED",
  "transhipment": "ALLOWED",
  "portOfLoading": "ANY PORT OF INDIA",
  "portOfDischarge": "CHATTOGRAM PORT, BANGLADESH",
  "placeOfReceipt": null,
  "placeOfFinalDestination": null,
  "latestShipmentDate": "260815",
  "goodsDescriptionVerbatim": "YARN FOR 100 PCT.EXPORT ORIENTED READYMADE GARMENTS INDUSTRY.\n\nCFR CHATTOGRAM PORT, BANGLADESH(INCOTERMS 2020) AS PER PROFORMA INVOICE\nNO.S/0079/26-27 DTD.16.06.2026 AND S/0078/26-27 DTD.16.06.2026OF THE BENEFICIARY.\n\nTHE QUANTITY, QUALITY, CLASSIFICATION, DESCRIPTION, MODEL NO. SPECIFICATION,WEIGHT OF THE GOODS ARE FULLY AS PER MENTIONED PROFORMA INVOICE.",
  "contractReference": "S/0079/26-27",
  "drawee": "ALARBDDH066\nAL-ARAFAH ISLAMI BANK PLC.\nMOTIJHEEL BRANCH\nDHAKA BD",
  "goodsQuantity": null,
  "goodsQuantityUom": null,
  "unitPrice": null,
  "freightTotal": null,
  "goodsItems": [
    {
      "description": "YARN FOR 100 PCT.EXPORT ORIENTED READYMADE GARMENTS INDUSTRY.\n\nCFR CHATTOGRAM PORT, BANGLADESH(INCOTERMS 2020)",
      "quantity": 0,
      "uom": null,
      "unitPrice": null,
      "amount": null,
      "contractRef": "S/0079/26-27"
    },
    {
      "description": "YARN FOR 100 PCT.EXPORT ORIENTED READYMADE GARMENTS INDUSTRY.\n\nCFR CHATTOGRAM PORT, BANGLADESH(INCOTERMS 2020)",
      "quantity": 0,
      "uom": null,
      "unitPrice": null,
      "amount": null,
      "contractRef": "S/0078/26-27"
    }
  ],
  "applicantBank": "ALARBDDH066\nAL-ARAFAH ISLAMI BANK PLC.\nMOTIJHEEL BRANCH\nDHAKA BD",
  "periodForPresentationDays": 16,
  "presentationPeriodDays": 16,
  "confirmationInstructions": "WITHOUT",
  "chargesNarrative": "ALL FOREIGN BANK CHARGES INCLUDING REIMBURSEMENT BANK'S CHARGES OUTSIDE BANGLADESH ARE ON BENEFICIARY'S ACCOUNT.",
  "instructionsToBank": "(1) UPON RECEIPT OF DOCUMENTS STRICTLY COMPLYING CREDIT TERMS AND CONDITIONS.WE SHALL ARRANGE REMITTANCE OF FUND TO YOUR DESIGNATED BANK AS PER YOUR INSTRUCTION ON OR BEFORE MATURITY. ON THE DATE OF NEGOTIATION, NEGOTIATING BANK MUST INFORM TO ISSUING BANK (ALARBDDH066) REGARDING STATUS OF NEGOTIATION. (2) DISCREPANT DOCUMENTS MUST NOT BE NEGOTIATED EVEN UNDER RESERVE OR GUARANTEE WITHOUT PRIOR APPROVAL OF ISSUING BANK. (3) DOCUMENTS TO BE FORWARDED TO AL-ARAFAH ISLAMI BANK PLC.,MOTIJHEEL BRANCH,161 RAHMAN MANSION MOTIJHEEL C/A,DHAKA-1000,BANGLADESH BY DHL OR ANY REPUTED COURIER SERVICE.",
  "field46AClauses": [
    {
      "id": "46A.1",
      "field": "46A",
      "clauseNumber": 1,
      "clauseMarker": "(1)",
      "verbatimText": "BENEFICIARY'S DRAFT IN DUPLICATE DRAWN ON AL-ARAFAH ISLAMI BANK PLC. ,MOTIJHEEL BRANCH,161,RAHMAN MANSION MOTIJHEEL C/A DHAKA-1000,BANGLADESH AT UNDER THIS CREDIT FOR FULL INVOICE VALUE.",
      "category": "document_requirement",
      "instructionSummary": "Present draft in duplicate drawn on specified beneficiary bank for full invoice value.",
      "plainEnglishSummary": "Present draft in duplicate drawn on specified beneficiary bank for full invoice value.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "bill_of_exchange"
      ],
      "appliesToDocument": [
        "bill_of_exchange"
      ],
      "isAutoAppliable": true,
      "targetField": "billOfExchange.drawee",
      "instructionDetail": "Present draft in duplicate drawn on specified beneficiary bank for full invoice value."
    },
    {
      "id": "46A.2",
      "field": "46A",
      "clauseNumber": 2,
      "clauseMarker": "(2)",
      "verbatimText": "MANUALLY SIGNED INVOICES IN 6(SIX) FOLDS REMARKING FOB VALUE AND FREIGHT SEPARATELY CERTIFYING MERCHANDISE IS OF INDIA ORIGIN MENTIONING IRC NO.BA-216085 AND H.S.CODE NO. (BANGLADESH) 5205.24.00, (INDIA) 5205.24.10.",
      "category": "declaration",
      "instructionSummary": "Invoice must be manually signed and declare FOB/freight values, India origin, IRC number, and HS codes.",
      "plainEnglishSummary": "Invoice must be manually signed and declare FOB/freight values, India origin, IRC number, and HS codes.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "invoice"
      ],
      "appliesToDocument": [
        "invoice"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.declarationText",
      "instructionDetail": "Invoice must be manually signed and declare FOB/freight values, India origin, IRC number, and HS codes."
    },
    {
      "id": "46A.3",
      "field": "46A",
      "clauseNumber": 3,
      "clauseMarker": "(3)",
      "verbatimText": "FULL SET ORIGINAL CLEAN 'SHIPPED ON BOARD' BILL OF LADING PLUS 03 (THREE) NON NEGOTIABLE COPIES MARKED\"FREIGHT PREPAID\" DRAWN ON OR ENDORSED TO THE ORDER OF AL-ARAFAH ISLAMI BANK PLC., (BIN NO.000096915-0208) NOTIFYING APPLICANT AND AL-ARAFAH ISLAMI BANK PLC., MOTIJHEEL BRANCH,161,RAHMAN MANSION MOTIJHEEL C/A DHAKA-1000,BANGLADESH.",
      "category": "shipping_rule",
      "instructionSummary": "Present full set of clean shipped-on-board B/L marked Freight Prepaid, consigned to issuing bank.",
      "plainEnglishSummary": "Present full set of clean shipped-on-board B/L marked Freight Prepaid, consigned to issuing bank.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "bill_of_lading"
      ],
      "isAutoAppliable": true,
      "targetField": "billOfLading.notifyParty",
      "instructionDetail": "Present full set of clean shipped-on-board B/L marked Freight Prepaid, consigned to issuing bank."
    },
    {
      "id": "46A.4",
      "field": "46A",
      "clauseNumber": 4,
      "clauseMarker": "(4)",
      "verbatimText": "INSURANCE COVERED BY APPLICANT. ALL SHIPMENTS UNDER THIS CREDIT MUST BE ADVISED BY THE BENEFICIARY WITHIN 5(FIVE) WORKING DAYS AFTER SHIPMENT DIRECT TO ASIA PACIFIC GENERAL INSURANCE COMPANY LTD. HEAD OFFICE: HOMESTEAD GULSHAN LINK TOWER (6TH FLOOR) TA-99 , GULSHAN , BADDA LINK ROAD, DHAKA-1212 BANGLADESH, BY MAIL-APGIC AT BDCOM.COM, APGICLHO.UW AT GMAIL.COM AND TO THE APPLICANT BY EMAIL-RUNA AT RIZVIFASHIONS.COM. MENTIONING COVER NOTE NO.APGIC/MB/MC/0466/06/2026 DTD 29.06.2026. GIVING FULL DETAILS OF SHIPMENT.A BENEFICIARY CERTIFICATE REGARDING COMPLIANCE OF THE ABOVE REQUEST MUST ACCOMPANY SHIPPING DOCUMENTS.",
      "category": "special_instruction",
      "instructionSummary": "Advise insurance company and applicant of shipment by email within 5 working days; provide certificate.",
      "plainEnglishSummary": "Advise insurance company and applicant of shipment by email within 5 working days; provide certificate.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "beneficiary_certificate"
      ],
      "appliesToDocument": [
        "beneficiary_certificate"
      ],
      "isAutoAppliable": false,
      "targetField": "beneficiaryCertificate.content"
    },
    {
      "id": "46A.5",
      "field": "46A",
      "clauseNumber": 5,
      "clauseMarker": "(5)",
      "verbatimText": "CERTIFICATE OF ORIGIN IN DUPLICATE FROM CHAMBER OF COMMERCE/GOVERNMENT APPROVED AGENCY REQUIRED.",
      "category": "document_requirement",
      "instructionSummary": "Provide certificate of origin in duplicate issued by a Chamber of Commerce or government agency.",
      "plainEnglishSummary": "Provide certificate of origin in duplicate issued by a Chamber of Commerce or government agency.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "certificate_of_origin"
      ],
      "appliesToDocument": [
        "certificate_of_origin"
      ],
      "isAutoAppliable": false,
      "targetField": "certificateOfOrigin.issuer"
    },
    {
      "id": "46A.6",
      "field": "46A",
      "clauseNumber": 6,
      "clauseMarker": "(6)",
      "verbatimText": "DETAILED PACKING LIST IN 6 (SIX) FOLDS DULY SIGNED BY THE BENEFICIARY.",
      "category": "document_requirement",
      "instructionSummary": "Provide detailed packing list in 6 folds, duly signed by the beneficiary.",
      "plainEnglishSummary": "Provide detailed packing list in 6 folds, duly signed by the beneficiary.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "packing_list"
      ],
      "appliesToDocument": [
        "packing_list"
      ],
      "isAutoAppliable": true,
      "targetField": "packingList.signature",
      "instructionDetail": "Provide detailed packing list in 6 folds, duly signed by the beneficiary."
    },
    {
      "id": "46A.7",
      "field": "46A",
      "clauseNumber": 7,
      "clauseMarker": "(7)",
      "verbatimText": "ONE SET OF NON-NEGOTIABLE DOCUMENTS MUST BE DISPATCHED TO APPLICANT WITHIN 07(SEVEN)WORKING DAYS AFTER SHIPMENTBY EMAIL-RUNARIZVIFASHIONS.COM. BENEFICIARY'S CERTIFICATE TO THIS EFFECT MUST ACCOMPANY THE SHIPPING DOCUMENTS.",
      "category": "special_instruction",
      "instructionSummary": "Dispatch non-negotiable documents to applicant via email within 7 working days; include compliance certificate.",
      "plainEnglishSummary": "Dispatch non-negotiable documents to applicant via email within 7 working days; include compliance certificate.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "beneficiary_certificate"
      ],
      "appliesToDocument": [
        "beneficiary_certificate"
      ],
      "isAutoAppliable": false,
      "targetField": "beneficiaryCertificate.complianceStatement"
    },
    {
      "id": "46A.8",
      "field": "46A",
      "clauseNumber": 8,
      "clauseMarker": "(8)",
      "verbatimText": "COUNTRY OF ORIGIN MUST BE MENTIONED CLEARLY ON THE FACE OF GOODS/PACKAGES OF GOODS/POTS/BOX/CONTAINER ETC. BENEFICIARY'S CERTIFICATE TO THIS EFFECT MUST ACCOMPANY WITH THE SHIPPING DOCUMENTS.",
      "category": "declaration",
      "instructionSummary": "Country of origin must be marked on packaging; provide certificate of compliance with shipping documents.",
      "plainEnglishSummary": "Country of origin must be marked on packaging; provide certificate of compliance with shipping documents.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "beneficiary_certificate"
      ],
      "appliesToDocument": [
        "beneficiary_certificate"
      ],
      "isAutoAppliable": true,
      "targetField": "beneficiaryCertificate.declarationText",
      "instructionDetail": "Country of origin must be marked on packaging; provide certificate of compliance with shipping documents."
    },
    {
      "id": "46A.9",
      "field": "46A",
      "clauseNumber": 9,
      "clauseMarker": "(9)",
      "verbatimText": "SHIPMENT/TRANSHIPMENT OF GOODS DESTINED FOR BANGLADESH BY ISRAELI FLAG VESSEL/CARRIER IS PROHIBITED. A CERTIFICATE IN THIS REGARD ISSUED BY THE CARRIER/AGENT OF THE CARRIER MUST ACCOMPANY WITH THE DOCUMENTS.",
      "category": "shipping_rule",
      "instructionSummary": "Israeli flag vessels are prohibited; carrier must provide certificate confirming compliance.",
      "plainEnglishSummary": "Israeli flag vessels are prohibited; carrier must provide certificate confirming compliance.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "bill_of_lading"
      ],
      "isAutoAppliable": false,
      "targetField": "billOfLading.vesselCompliance"
    },
    {
      "id": "46A.10",
      "field": "46A",
      "clauseNumber": 10,
      "clauseMarker": "(10)",
      "verbatimText": "WITHIN 5(FIVE) WORKING DAYS AFTER SHIPMENT THE BENEFICIARY MUST INFORM THE L/C ISSUING BANK THROUGH EMAIL: OPMGR.MOTIJHEEL(AT)AL-ARAFAHBANK.COM OR BY INTERNATIONAL COURIER PARTICULARS OF SHIPMENT MENTIONING OUR L/C NUMBER,COMMODITY, QUANTITY OF SHIPMENT, AMOUNT, SHIPMENT DATE, PORT OF LOADING, PORT OF DISCHARGE BANGLADESH.COPY OF SUCH ADVICE ALONG WITH COURIER RECEIPT MUST ACCOMPANY THE ORIGINAL SHIPPING DOCUMENTS.",
      "category": "special_instruction",
      "instructionSummary": "Notify issuing bank of shipment details via email/courier within 5 working days; include receipt in presentation.",
      "plainEnglishSummary": "Notify issuing bank of shipment details via email/courier within 5 working days; include receipt in presentation.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "presentation.courierReceipt"
    }
  ],
  "field47AClauses": [
    {
      "id": "47A.1",
      "field": "47A",
      "clauseNumber": 1,
      "clauseMarker": "(1)",
      "verbatimText": "DOCS EVIDENCING SHIPMENT PRIOR TO L/C DATE NOT ACCEPTABLE.",
      "category": "banking_condition",
      "instructionSummary": "Shipment date cannot precede the Letter of Credit issuance date.",
      "plainEnglishSummary": "Shipment date cannot precede the Letter of Credit issuance date.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "billOfLading.shipmentDate"
    },
    {
      "id": "47A.2",
      "field": "47A",
      "clauseNumber": 2,
      "clauseMarker": "(2)",
      "verbatimText": "CLAUSED, SHORT FORM, BLANK BACK AND CHARTER PARTY BILL OF LADING NOT ACCEPTABLE.",
      "category": "shipping_rule",
      "instructionSummary": "Claused, short form, blank back, and charter party bills of lading are rejected.",
      "plainEnglishSummary": "Claused, short form, blank back, and charter party bills of lading are rejected.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "bill_of_lading"
      ],
      "isAutoAppliable": false,
      "targetField": "billOfLading.documentType"
    },
    {
      "id": "47A.3",
      "field": "47A",
      "clauseNumber": 3,
      "clauseMarker": "(3)",
      "verbatimText": "L/C NUMBER, DATE, ISSUING BANK'S NAME,ADDRESS,APPLICANTS NAME, ADDRESS, TIN 249030670259, BIN/VAT REG.NO.000478608-0112 AND EXPORT L/C/SALES CONTRACT NO: PEPCO/RFL/SS27/08 DTD: 15.06.2026 MUST BE MENTIONED IN ALL SHIPPING DOCUMENTS.",
      "category": "declaration",
      "instructionSummary": "Include LC number, date, bank/applicant info, TIN, BIN/VAT, and sales contract number on all documents.",
      "plainEnglishSummary": "Include LC number, date, bank/applicant info, TIN, BIN/VAT, and sales contract number on all documents.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.headerDetails",
      "instructionDetail": "Include LC number, date, bank/applicant info, TIN, BIN/VAT, and sales contract number on all documents."
    },
    {
      "id": "47A.4",
      "field": "47A",
      "clauseNumber": 4,
      "clauseMarker": "(4)",
      "verbatimText": "ALL DOCUMENTS MUST BE IN ENGLISH.",
      "category": "banking_condition",
      "instructionSummary": "All submitted documents must be written in English language.",
      "plainEnglishSummary": "All submitted documents must be written in English language.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "allDocuments.language"
    },
    {
      "id": "47A.5",
      "field": "47A",
      "clauseNumber": 5,
      "clauseMarker": "(5)",
      "verbatimText": "PACKING: GOODS MUST BE PACKED IN EXPORT STANDARD SEA WORTHY PACKING TO AVOID DAMAGE/PILFERAGE DURING THE TRANSIT WHICH MUST BE CERTIFIED BY THE BENEFICIARY IN THE INVOICE AND THE PACKING LIST.",
      "category": "declaration",
      "instructionSummary": "Certify on invoice and packing list that goods are packed in seaworthy export-standard packaging.",
      "plainEnglishSummary": "Certify on invoice and packing list that goods are packed in seaworthy export-standard packaging.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "invoice",
        "packing_list"
      ],
      "appliesToDocument": [
        "invoice",
        "packing_list"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.packagingDeclaration",
      "instructionDetail": "Certify on invoice and packing list that goods are packed in seaworthy export-standard packaging."
    },
    {
      "id": "47A.6",
      "field": "47A",
      "clauseNumber": 6,
      "clauseMarker": "(6)",
      "verbatimText": "EACH SET OF DISCREPANT DOCUMENT IF ACCEPTED AN AMOUNT OF DOCUMENT VALUE UP TO USD 10000,00 FOR USD 30 AND DOCUMENT VALUE USD10001.00 TO USD 50000,00 FOR USD 50 AND DOCUMENT VALUE USD 50001.00 AND ABOVE FOR USD 100 PLUS SWIFT CHARGE WILL BE DEDUCTED FROM THE BILL VALUE AS DISCREPANCY CHARGES.",
      "category": "discrepancy_rule",
      "instructionSummary": "Discrepancies will incur fees ranging from USD 30 to USD 100 based on document value plus swift charges.",
      "plainEnglishSummary": "Discrepancies will incur fees ranging from USD 30 to USD 100 based on document value plus swift charges.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "discrepancy.fees"
    },
    {
      "id": "47A.7",
      "field": "47A",
      "clauseNumber": 7,
      "clauseMarker": "(7)",
      "verbatimText": "QUANTITY, GROSS AND NET WEIGHT OF THE GOODS MUST BE MENTIONED IN INVOICE,PACKING LIST AND BILL OF LADING .",
      "category": "document_requirement",
      "instructionSummary": "Quantities, gross weight, and net weight must be stated on invoice, packing list, and bill of lading.",
      "plainEnglishSummary": "Quantities, gross weight, and net weight must be stated on invoice, packing list, and bill of lading.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "invoice",
        "packing_list",
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "invoice",
        "packing_list",
        "bill_of_lading"
      ],
      "isAutoAppliable": true,
      "targetField": "document.weightDetails",
      "instructionDetail": "Quantities, gross weight, and net weight must be stated on invoice, packing list, and bill of lading."
    },
    {
      "id": "47A.8",
      "field": "47A",
      "clauseNumber": 8,
      "clauseMarker": "(8)",
      "verbatimText": "THE NAME OF SHIPPING AGENT/LOCAL AGENT WITH DETAILED ADDRESS MUST BE MENTIONED IN BILL OF LADING AT PORT OF DISCHARGE.",
      "category": "shipping_rule",
      "instructionSummary": "Include the name and detailed address of the shipping agent at the port of discharge on the B/L.",
      "plainEnglishSummary": "Include the name and detailed address of the shipping agent at the port of discharge on the B/L.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "bill_of_lading"
      ],
      "isAutoAppliable": true,
      "targetField": "billOfLading.shippingAgent",
      "instructionDetail": "Include the name and detailed address of the shipping agent at the port of discharge on the B/L."
    },
    {
      "id": "47A.9",
      "field": "47A",
      "clauseNumber": 9,
      "clauseMarker": "(9)",
      "verbatimText": "IMPORT UNDER BONDED WARE HOUSE LICENCE SYSTEM.",
      "category": "banking_condition",
      "instructionSummary": "Import is conducted under the bonded warehouse license system.",
      "plainEnglishSummary": "Import is conducted under the bonded warehouse license system.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "invoice.importSystem"
    },
    {
      "id": "47A.10",
      "field": "47A",
      "clauseNumber": 10,
      "clauseMarker": "(10)",
      "verbatimText": "MATURITY DATE WILL BE COUNTED FROM THE DATE OF BILL OF LADING .",
      "category": "banking_condition",
      "instructionSummary": "The maturity date for payment is calculated starting from the date of the bill of lading.",
      "plainEnglishSummary": "The maturity date for payment is calculated starting from the date of the bill of lading.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "billOfExchange.maturityDate"
    },
    {
      "id": "47A.11",
      "field": "47A",
      "clauseNumber": 11,
      "clauseMarker": "(11)",
      "verbatimText": "14 DAYS FREE CONTAINER DETENTION ALLOWED AT DESTINATION PORT WHICH MUST BE MENTIONED IN BL.",
      "category": "shipping_rule",
      "instructionSummary": "14 days of free container detention at the destination port must be explicitly mentioned on the B/L.",
      "plainEnglishSummary": "14 days of free container detention at the destination port must be explicitly mentioned on the B/L.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "bill_of_lading"
      ],
      "isAutoAppliable": true,
      "targetField": "billOfLading.detentionClause",
      "instructionDetail": "14 days of free container detention at the destination port must be explicitly mentioned on the B/L."
    }
  ]
} as unknown as LCDetails;

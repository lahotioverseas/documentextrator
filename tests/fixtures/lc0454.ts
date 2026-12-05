// LOL/0454/26-27 Echotex, Standard Chartered LC 411012739444-L (no 42C/42A: tenor and drawee only in 78)
// LC: what the app's LC extractor (src/server/extractors/lc.ts) returned for the real MT700, clauses mapped as Stage 3 maps them.
import { LCDetails } from '../../src/types';

export const lc = {
  "lcNumber": "411012739444-L",
  "issueDate": "261026",
  "advisingBankRef": "811-11-0180963",
  "stepReference": "ISS 000",
  "advisingBank": {
    "name": "DBS BANK INDIA LIMITED",
    "branch": "MUMBAI",
    "swift": "DBSSINBBXXX",
    "address": null
  },
  "issuingBank": {
    "name": "STANDARD CHARTERED BANK",
    "swift": "SCBLBDDXXXX",
    "city": "DHAKA",
    "country": "BANGLADESH"
  },
  "formOfCredit": "IRREVOCABLE",
  "applicableRules": "UCP LATEST VERSION",
  "expiryDate": "270117",
  "expiryPlace": "INDIA",
  "applicant": {
    "name": "ECHOTEX LIMITED",
    "address": "WARD NO. 07, HOLDING NO. A-30,\nCHANDRA, KALIAKOIR,\nGAZIPUR 1751, BANGLADESH",
    "country": "BANGLADESH",
    "bin": "000368453-0103",
    "tin": "276801336656"
  },
  "beneficiary": {
    "name": "LAHOTI OVERSEAS LIMITED",
    "address": "307, ARUN CHAMBERS,\nTARDEO ROAD,\nMUMBAI-400 034,INDIA"
  },
  "irnNumber": "260326120201220",
  "currency": "USD",
  "amount": 372240,
  "tolerancePercentage": {
    "positive": 5,
    "negative": 5
  },
  "availableWith": "ANY BANK",
  "availableBy": "BY NEGOTIATION",
  "partialShipment": "ALLOWED",
  "transhipment": "ALLOWED",
  "portOfLoading": "ANY PORT OF INDIA",
  "portOfDischarge": "CHATTOGRAM SEAPORT, BANGLADESH",
  "latestShipmentDate": "270103",
  "goodsDescriptionVerbatim": "+ NE 34/1-100 PCT BCI COTTON COMBED YARN ON CONE FOR\nKNITTING.OCS NPOP\nQTY: 112,800 KGS AT THE RATE USD 3.30/KG\nAND OTHER DETAILS AS PER PROFORMA INVOICE (AS MENTIONED IN POINT\nNO.1 OF FIELD 46A) ISSUEDBY THE BENEFICIARY.\nINCOTERMS 2020 CFR CHATTOGRAM SEAPORT, BANGLADESH",
  "contractReference": "S/0186/26-27",
  "goodsQuantity": 112800,
  "goodsQuantityUom": "KGS",
  "unitPrice": 3.3,
  "goodsItems": [
    {
      "description": "NE 34/1-100 PCT BCI COTTON COMBED YARN ON CONE FOR KNITTING.OCS NPOP",
      "quantity": 112800,
      "uom": "KGS",
      "unitPrice": 3.3,
      "amount": 372240,
      "contractRef": "S/0186/26-27"
    }
  ],
  "periodForPresentationDays": 15,
  "presentationPeriodDays": 15,
  "confirmationInstructions": "WITHOUT",
  "chargesNarrative": "ALL BANK CHARGES ARISING OUTSIDE OF THE ISSUING BANK'S COUNTER WILL BE BORNE BY THE BENEFICIARY.",
  "instructionsToBank": "+ DOCUMENTS TO BE DESPATCHED TO STANDARD CHARTERED BANK, 67\nGULSHAN AVENUE, DHAKA 1212, BANGLADESH. IN ONE LOT EXPEDITIOUSLY\n+ PRESENTING BANK MUST CERTIFY ON ITS COVERING SCHEDULE THAT THE\nAMOUNT OF EACH DRAWING HAS BEEN ENDORSED ON THE CREDIT\n+ REIMBURSEMENT: PAYMENT WILL BE RELEASED BY US IN THE CURRENCY\nOF THE CREDIT ON DUE DATE (120 DAYS FROM THE DATE OF BILL OF\nLADING) AGAINST DOCUMENTS PRESENTED IN CONFORMITY WITH THE TERMS\nOF THE CREDIT THROUGH ACU MECHANISM. WE WILL DEDUCT USD125.00\nBEING OUR REIMBURSEMENT CHARGES FROM PROCEEDS.\n+ DOCS TO BE PRESENTED TO SCB BRANCH WHICH HAS SPECIAL HANDLING\nINSTRUCTIONS.",
  "field46AClauses": [
    {
      "id": "46A.1",
      "field": "46A",
      "clauseNumber": 1,
      "clauseMarker": "1.",
      "verbatimText": "+ BENEFICIARY'S SIGNED INVOICES (1 ORIGINAL AND 5 COPIES) SHOWING THE FOB VALUE AND FREIGHT CHARGE SEPARATELY AND TOTAL CFR VALUE OF THE GOODS, PORT OF LOADING AND STATING THAT THE GOODS HEREIN INVOICED CONFORM AS PER PROFORMA INVOICE ISSUED BY THE BENEFICIARY AND INVOICE MUST MENTION THE BELOW:\nA) PROFORMA INVOICE NUMBER AND DATE:\nS/0186/26-27 DATE: 16.09.2026\nB) APPLICANT'S BIN (BUSINESS IDENTIFICATION NUMBER):\n000368453-0103\nC) APPLICANT'S TIN (TAX IDENTIFICATION NUMBER): 276801336656\nD) COUNTRY OF ORIGIN: INDIA\nE) IMPORTER'S IRC NUMBER: 260326120201220\nF) H.S. CODE NUMBER: 5205.24.00(IMPORTER),5205.24.10(EXPORTER)\nG) INSURANCE COVER NOTE NUMBER AND DATE:\nUIC/DZO/MC-0516/10/2026 DATE: 19.10.2026\nH) EXPORT CONTRACT NO. ETL/ITX-SC/2026/001 DATE: 15.06.2026",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "46A.2",
      "field": "46A",
      "clauseNumber": 2,
      "clauseMarker": "2.",
      "verbatimText": "+ CERTIFICATE OF ORIGIN (1 ORIGINAL AND 2 COPIES) ISSUED BY THE CHAMBER OF COMMERCE/CONCERNED GOVERNMENT AGENCY/APPROVED AUTHORITY/ORGANISATION OF THE EXPORTING COUNTRY CERTIFYING THE COUNTRY OF ORIGIN OF THE GOODS AS MENTIONED IN POINT NO.1 OF FIELD 46A.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "46A.3",
      "field": "46A",
      "clauseNumber": 3,
      "clauseMarker": "3.",
      "verbatimText": "+ PACKING LIST: ONE ORIGINAL AND TWO COPIES EVIDENCING SHIPMENT HAS BEEN EFFECTED IN EXPORT STANDARD SEAWORTHY PACKING AND ORIGIN OF GOODS HAS BEEN MENTIONED ON OUTSIDE OF THE PACKAGES AND MUST MENTION APPLICANT'S IRC NUMBER, H.S. CODE NUMBER, APPLICANT'S TAX IDENTIFICATION NUMBER (TIN).",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "46A.4",
      "field": "46A",
      "clauseNumber": 4,
      "clauseMarker": "4.",
      "verbatimText": "+ FULL SET OF CLEAN SHIPPED ON BOARD MARINE/OCEAN BILL OF LADING MADE OUT TO THE ORDER OF STANDARD CHARTERED BANK, DHAKA, BANGLADESH,MARKED FREIGHT PREPAID AND NOTIFY PARTY L/C APPLICANT AND MUST MENTION APPLICANT'S IRC NUMBER, H.S. CODE NUMBER, APPLICANT'S TAX IDENTIFICATION NUMBER (TIN).",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "46A.5",
      "field": "46A",
      "clauseNumber": 5,
      "clauseMarker": "5.",
      "verbatimText": "+ A CERTIFICATE FROM THE CARRIER OR THEIR AGENT MUST MENTION THAT SHIPMENT TO BE EFFECTED PER LINER VESSEL WHICH MUST SEAWORTHY.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "46A.6",
      "field": "46A",
      "clauseNumber": 6,
      "clauseMarker": "6.",
      "verbatimText": "+ SHIPMENT ADVICE: INSURANCE WILL BE COVERED BY APPLICANT. AFTER SHIPMENT THE SHIPPER MUST ADVISE BY EMAIL TO APPLICANT AND INSURANCE COMPANY: PIONEER INSURANCE PLC, GULSHAN BRANCH,RUPAYAN GOLDEN AGE(4TH FLOOR)PLOT NO.06,BLOCK NO.CWN(C),99 GULSHAN AVENUE.DHAKA-1212.\nEMAIL: GULSHAN@PIONEERINSURANCE.COM.BD.PICLGLB@GMAIL.COM\nGIVING FULL DETAILS OF SHIPMENT MENTIONING TRANSSHIPMENT IF APPLICABLE FOR INSURANCE PURPOSES UNDER THEIR INSURANCE COVER NOTE NUMBER AND DATE AS MENTIONED IN POINT NO.1 OF FIELD 46A AND A COPY OF THIS SHIPMENT ADVICE IS REQUIRED ALONG WITH SHIPPING DOCUMENTS.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "46A.7",
      "field": "46A",
      "clauseNumber": 7,
      "clauseMarker": "7.",
      "verbatimText": "+ BENEFICIARY'S CERTIFICATE CONFIRMING THAT ONE SET OF NON-NEGOTIABLE SHIPPING DOCUMENTS HAS BEEN SENT DIRECTLY TO APPLICANT WITHIN 7(SEVEN) DAYS AFTER SHIPMENT BY APPLICANT'S EMAIL ID: TOUFIQ@ECHOSOURCING.COM",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "46A.8",
      "field": "46A",
      "clauseNumber": 8,
      "clauseMarker": "8.",
      "verbatimText": "+ USTER TEST REPORT MUST ACCOMPANY WITH THE ORIGINAL SHIPPING DOCUMENTS.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    }
  ],
  "field47AClauses": [
    {
      "id": "47A.1",
      "field": "47A",
      "clauseNumber": 1,
      "clauseMarker": "1.",
      "verbatimText": "ALL DOCUMENTS MUST BE ISSUED IN ENGLISH LANGUAGE.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.2",
      "field": "47A",
      "clauseNumber": 2,
      "clauseMarker": "2.",
      "verbatimText": "ALL SHIPPING DOCUMENTS EXCEPT VESSEL CERTIFICATE MUST MENTION APPLICANT'S BIN AND MASTER CONTRACT/LC NUMBER AS MENTIONED POINT NO.1 FIELD 46A.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.3",
      "field": "47A",
      "clauseNumber": 3,
      "clauseMarker": "3.",
      "verbatimText": "SHIPPING DOCUMENTS EVIDENCING SHIPMENT DATE PRIOR TO L/C ISSUANCE DATE IS NOT ACCEPTABLE.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.4",
      "field": "47A",
      "clauseNumber": 4,
      "clauseMarker": "4.",
      "verbatimText": "A DISCREPANCY FEE OF USD70.00 WILL BE DEDUCTED FROM THE PROCEEDS IF DOCUMENTS ARE PRESENTED WITH DISCREPANCY(IES) AND ACCEPTANCE OF SUCH DOCUMENTS PRESENTED WITH DISCREPANCY(IES) DOES NOT IN ANY WAY ALTER THE TERMS AND CONDITIONS OF THIS CREDIT.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.5",
      "field": "47A",
      "clauseNumber": 5,
      "clauseMarker": "5.",
      "verbatimText": "TOLERANCE (+/-) 05 PCT IS ALLOWED FOR BOTH AMOUNT AND QUANTITY",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.6",
      "field": "47A",
      "clauseNumber": 6,
      "clauseMarker": "6.",
      "verbatimText": "STANDARD CHARTERED BANK AT THE ADVISING LOCATION HAS SPECIAL ARRANGEMENTS WITH US (ISSUING BANK) FOR HANDLING OF DOCUMENTS AND FINANCING UNDER THIS LC AT ATTRACTIVE INTEREST RATES AND CHARGES",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.7",
      "field": "47A",
      "clauseNumber": 7,
      "clauseMarker": "7.",
      "verbatimText": "ALL SHIPPING DOCUMENTS MUST MENTION DOCUMENTARY CREDIT NUMBER: 411012739444-L , BANGLADESH BANK DC REFERENCE NUMBER: 249026062415 AND LC ISSUING BANK'S NAME AND BUSINESS IDENTIFICATION NO(BIN): 000002689-0002.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.8",
      "field": "47A",
      "clauseNumber": 8,
      "clauseMarker": "8.",
      "verbatimText": "SHIPMENT/TRANSHIPMENT SHOULD BE CARRIED OUT BY COMPANIES OPERATING IN ACCORDANCE WITH THE MARITIME LAWS AND PORT REGULATIONS OF BANGLADESH, REGARDING VESSEL FLAG, AIRPORT, SEAPORT SHIPMENT AND TRANSHIPMENT.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    },
    {
      "id": "47A.9",
      "field": "47A",
      "clauseNumber": 9,
      "clauseMarker": "9.",
      "verbatimText": "ALL PARTIES TO THIS TRANSACTION ARE ADVISED THAT BANKS MAY BE UNABLE TO PROCESS A TRANSACTION THAT INVOLVES COUNTRIES, REGIONS, ENTITIES, VESSELS OR INDIVIDUALS SANCTIONED BY THE UNITED NATIONS, THE UNITED STATES, THE EUROPEAN UNION, THE UNITED KINGDOM OR ANY OTHER RELEVANT GOVERNMENT AND/OR REGULATORY AUTHORITY AND THAT SUCH AUTHORITIES MAY REQUIRE DISCLOSURE OF INFORMATION.\nSCB IS NOT LIABLE IF IT, OR ANY OTHER PERSON, FAILS OR DELAYS TO PERFORM THE TRANSACTION OR DISCLOSES INFORMATION AS A RESULT OF ACTUAL OR POTENTIAL BREACH OF SUCH SANCTIONS.",
      "plainEnglishSummary": "",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ]
    }
  ]
} as unknown as LCDetails;

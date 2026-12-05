// LOL/0394/26-27 M S Dyeing, Al-Arafah Islami Bank LC 109126050118 (amended by MT707 /REPALL/)
// LC: what the app's LC extractor (src/server/extractors/lc.ts) returned for the real MT700, clauses mapped as Stage 3 maps them.
import { LCDetails } from '../../src/types';

export const lc = {
  "lcNumber": "109126050118",
  "issueDate": "261001",
  "advisingBankRef": "528110462957-S",
  "issuingBank": {
    "name": "AL-ARAFAH ISLAMI BANK PLC.",
    "swift": "ALARBDDHA091",
    "city": "DHAKA"
  },
  "formOfCredit": "IRREVOCABLE",
  "applicableRules": "UCP LATEST VERSION",
  "expiryDate": "261130",
  "expiryPlace": "INDIA",
  "applicant": {
    "name": "M S DYEING PRINTING AND FINISHING LTD.",
    "address": "PLOT NO. B-237,252,260-273\nBSCIC, INDUSTRIAL AREA,\nENAYETNAGAR FATULLAH, NARAYANGONJ"
  },
  "beneficiary": {
    "name": "LAHOTI OVERSEAS LIMITED.",
    "address": "307, ARUN CHAMBERS, TARDEO ROAD,\nMUMBAI CENTRAL MUMBAI,\nMAHARASHTRA-400034, INDIA"
  },
  "currency": "USD",
  "amount": 203040,
  "tolerancePercentage": {
    "positive": null,
    "negative": null
  },
  "availableWith": "ANY BANK IN INDIA",
  "availableBy": "BY NEGOTIATION",
  "tenor": "AT SIGHT",
  "partialShipment": "ALLOWED",
  "transhipment": "ALLOWED",
  "portOfLoading": "ANY SEA PORT OF INDIA",
  "portOfDischarge": "CHATTOGRAM SEA PORT, BANGLADESH",
  "latestShipmentDate": "261115",
  "goodsDescriptionVerbatim": "YARN FOR 100 PERCENT EXPORT ORIENTED READYMADE GARMENTS\nINDUSTRY.\n\nTOTAL QUANTITY  67,680.00 KGS\n\nCFR CHATTOGRAM SEA PORT, BANGLADESH (INCOTERMS 2020) AS\nPER PROFORMA INVOICE NO:S/0212/26-27,DATE:23-09-2026 OF\nTHE BENEFICIARY.\n.\nTHEPRICE,QUALITY,QUANTITY AND SPECIFICATION OF THE GOODS\nMUST BE IN ACCORDANCE WITH THE ABOVE PROFORMA INVOICE.",
  "contractReference": "S/0212/26-27",
  "drawee": "ALARBDDHA091\nAL-ARAFAH ISLAMI BANK PLC.\nHEAD OFFICE CORPORATE BRANCH\nDHAKA",
  "goodsQuantity": 67680,
  "goodsQuantityUom": "KGS",
  "goodsItems": [
    {
      "description": "YARN FOR 100 PERCENT EXPORT ORIENTED READYMADE GARMENTS INDUSTRY.",
      "quantity": 67680,
      "uom": "KGS",
      "unitPrice": null,
      "amount": null,
      "contractRef": "S/0212/26-27"
    }
  ],
  "applicantBank": "ALARBDDHA091\nAL-ARAFAH ISLAMI BANK PLC.\nHEAD OFFICE CORPORATE BRANCH\nDHAKA",
  "periodForPresentationDays": 16,
  "presentationPeriodDays": 16,
  "confirmationInstructions": "WITHOUT",
  "chargesNarrative": "ALL FOREIGN BANK CHARGES INCLUDING\nREIMBURSEMENT BANK'S CHARGES\nOUTSIDE BANGLADESH ARE ON\nBENEFICIARY'S ACCOUNT.",
  "instructionsToBank": "(1) UPON RECEIPT OF DOCUMENTS STRICTLY COMPLYING CREDIT TERMS AND\nCONDITIONS.WE SHALL ARRANGE REMITTANCE OF FUND TO YOUR DESIGNATED\nBANK AS PER YOUR INSTRUCTION IN EQUIVALENT USD..\n(2) DISCREPANT DOCUMENTS MUST NOT BE NEGOTIATED EVEN UNDER\nRESERVE OR GUARANTEE WITHOUT PRIOR APPROVAL OF ISSUING BANK..\n(3) DOCUMENTS TO BE FORWARDED TO AL-ARAFAH ISLAMI BANK PLC.,HEAD\nOFFICE CORPORATE BRANCH, 63, PURANA PALTAN,DHAKA-1000,BANGLADESH\nBY ANY REPUTED COURIER SERVICE.",
  "field46AClauses": [
    {
      "id": "46A.1",
      "field": "46A",
      "clauseNumber": 1,
      "clauseMarker": "(1)",
      "verbatimText": "BENEFICIARY'S DRAFT IN DUPLICATE DRAWN ON AL-ARAFAH ISLAMI\nBANK PLC ,HEAD OFFICE CORPORATE BRANCH, 63, PURANA PALTAN,\nDHAKA-1000, BANGLADESH UNDER THIS CREDIT AT SIGHT FOR FULL\nINVOICE VALUE.",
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
      "clauseMarker": "(2)",
      "verbatimText": "MANUALLY SIGNED INVOICES IN 6(SIX) FOLDS REMARKING CFR VALUE\nAND FREIGHT SEPARATELY CERTIFYING MERCHANDISE IS OF INDIA ORIGIN\nMENTIONING IRC NO.BA-0170489 APPLICANT'S TIN NO.170030795879\nBIN NO.001926315-0204 AND EXPORTER H.S. CODE:52052300",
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
      "clauseMarker": "(3)",
      "verbatimText": "FULL SET CLEAN 'SHIPPED ON BOARD' BILL OF LADING PLUS 03\n(THREE) NON NEGOTIABLE COPIES MARKED ''FREIGHT PREPAID'' DRAWN OR\nENDORSED TO THE ORDER OF AL-ARAFAH ISLAMI BANK PLC., (BIN\nNO.000096915-0208) NOTIFYING M S DYEING PRINTING AND FINISHING\nLTD.\nPLOT NO. B-237-252,B-260-273 BSCIC INDUSTRIAL AREA,ENAYET NAGER\nFATULLAH,\nNARAYANGANJ-1420,BANGLADESH AND AL-ARAFAH ISLAMI BANK PLC.,HEAD\nOFFICE CORPORATE BRANCH, 63, PURANA PALTAN,DHAKA-1000, BANGLADESH",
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
      "clauseMarker": "(4)",
      "verbatimText": "INSURANCE COVERED BY APPLICANT. ALL SHIPMENTS UNDER THIS\nCREDIT MUST BE ADVISED BY THE BENEFICIARY WITHIN 15(FIFTEEN)\nWORKING DAYS AFTER SHIPMENT DIRECT TO FEDERAL INSURANCE COMPANY\nLTD, HEAD OFFICE: NAVANA D.H TOWER (6TH FLOOR), 6, PANTHAPATH,\nDHAKA-1215, BANGLADESH. TEL: PABX: 02223374054-55,\n02223374068-69, 02223374056, 02223374057, 02223374058,\n02223374063, 02223374065, 02223374067, FAX: 02223374062.BY\nEMAIL: HEADOFFICE(A)FEDERALINSUBD.COM TO THE APPLICANT BY BY\nINTERNATIONAL COURIER MENTIONING COVER NOTE NO:\nFICL/DHK/MC-02479/09/2026, DATE: 30-09-2026 AND L/C NO.GIVING\nFULL DETAILS OF SHIPMENT. A BENEFICIARY CERTIFICATE REGARDING\nCOMPLIANCE OF THE ABOVE REQUEST MUST ACCOMPANY SHIPPING\nDOCUMENTS.",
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
      "clauseMarker": "(5)",
      "verbatimText": "CERTIFICATE OF ORIGIN IN DUPLICATE FROM CHAMBER OF COMMERCE /\nGOVERNMENT APPROVED/BENEFICIARY AGENCY REQUIRED.",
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
      "clauseMarker": "(6)",
      "verbatimText": "DETAILED PACKING LIST IN 6 (SIX) FOLDS DULY SIGNED BY THE\nBENEFICIARY.",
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
      "clauseMarker": "(7)",
      "verbatimText": "ONE SET OF NON-NEGOTIABLE DOCUMENTS MUST BE DISPATCHED TO\nAPPLICANT AT (MSDYEING AT GMAIL.COM) WITHIN 07(SEVEN)WORKING\nDAYS\nAFTER SHIPMENT BY E-MAIL. BENEFICIARY'S CERTIFICATE TO THIS\nEFFECT MUST ACCOMPANY THE SHIPPING DOCUMENTS.",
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
      "clauseMarker": "(8)",
      "verbatimText": "COUNTRY OF ORIGIN MUST BE MENTIONED CLEARLY ON THE FACE OF\nGOODS/PACKAGES OF GOODS/POTS/BOX/CONTAINER ETC. BENEFICIARY'S\nCERTIFICATE TO THIS EFFECT MUST ACCOMPANY WITH THE SHIPPING\nDOCUMENTS.",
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
      "id": "46A.9",
      "field": "46A",
      "clauseNumber": 9,
      "clauseMarker": "(9)",
      "verbatimText": "A CERTIFICATE ISSUED BY THE CARRIER OR ITS AGENT STATING THAT\nTRANSPORTATION/ SHIPMENT HAS BEEN EFFECTED IN COMPLIANCE WITH\nBANGLADESH LAWS AND REGULATIONS REGARDING VESSEL FLAGS,\nCARRIER FLAGS, PORTS, SHIPMENT AND TRANSHIPMENT MUST\nACCOMPANY EACH SET OF DOCUMENTS.",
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
      "id": "46A.10",
      "field": "46A",
      "clauseNumber": 10,
      "clauseMarker": "(10)",
      "verbatimText": "BENEFICIARY ISSUE A CERTIFICATE THAT THE QUANTITY, QUALITY,\nCLASSIFICATION, DESCRIPTION, SPECIFICATION, WEIGHT OF THE GOODS\nARE FULLY AS PER LC TERMS.",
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
      "clauseMarker": "(1)",
      "verbatimText": "DOCS EVIDENCING SHIPMENT PRIOR TO L/C DATE NOT ACCEPTABLE.",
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
      "clauseMarker": "(2)",
      "verbatimText": "CLAUSED, SHORT FORM, BLANK BACK AND CHARTER PARTY BILL OF\nLADING NOT ACCEPTABLE.",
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
      "clauseMarker": "(3)",
      "verbatimText": "L/C NUMBER, DATE, ISSUING BANK'S NAME, ADDRESS, APPLICANTS NAME\nADDRESS, EXPORT S/C:MS-GOR-AIBL-004-2026,DATE: 08-06-2026\nTIN NO.170030795879 AND BIN NO.001926315-0204 MUST BE MENTIONED\nIN ALL SHIPPING DOCUMENTS EXCEPT SHIPPING LINE'S CERTIFICATES.",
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
      "clauseMarker": "(4)",
      "verbatimText": "AGAINST EACH SET OF IMPORT DOCUMENTS 'ARRANGEMENT OF PAYMENT\nCHARGE' MAXIMUM AMOUNT OF EQV USD 50.00 AND 'DISCREPANCY\nCHARGE (IF ANY)' MAXIMUM AMOUNT OF EQV USD 50.00 WITH\nRELATED 'SWIFT CHARGE' EQV USD 11.00 WILL BE\nTHE BILL VALUE.",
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
      "clauseMarker": "(5)",
      "verbatimText": "QUANTITY, GROSS WEIGHT OF THE GOODS MUST BE MENTIONED\nIN PACKING LIST AND TRANSPORT DOCUMENTS.",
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
      "clauseMarker": "(6)",
      "verbatimText": "ALL DOCUMENTS MUST BE IN ENGLISH.",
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
      "clauseMarker": "(7)",
      "verbatimText": "PACKING: MUST BE EXPORT STANDARD SEA WORTHY.",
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
      "clauseMarker": "(8)",
      "verbatimText": "THE NAME OF SHIPPING AGENT WITH DETAILED ADDRESS\n(TELEPHONE/MOBILE AND FAX NO.) MUST BE MENTIONED IN BILL OF\nLADING AT THE PORT OF DISCHARGE.",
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
      "clauseMarker": "(9)",
      "verbatimText": "THIS LC IS OPENED UNDER EDF FACILITY.",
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
      "id": "47A.10",
      "field": "47A",
      "clauseNumber": 10,
      "clauseMarker": "(10)",
      "verbatimText": "(+/-5 PCT) MORE OR LESS QUANTITY AND AMOUNT ACCEPTABLE.",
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
      "id": "47A.11",
      "field": "47A",
      "clauseNumber": 11,
      "clauseMarker": "(11)",
      "verbatimText": "BENEFICIARY SHOULD SUMBIT GLOBAL ORGANIC TEXTILE\nSTANDARD (GORT) CERTIFICATE WITH ORIGINAL SHIPPING DOCUMENTS.",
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

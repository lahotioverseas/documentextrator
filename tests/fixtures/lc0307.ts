// LOL/0307/26-27 Liberty Knitwear, Shahjalal Islami Bank LC 296526060679 (150 days from B/L, table-style 45A)
// LC: what the app's LC extractor (src/server/extractors/lc.ts) returned for the real MT700, clauses mapped as Stage 3 maps them.
import { LCDetails } from '../../src/types';

export const lc = {
  "lcNumber": "296526060679",
  "issueDate": "260907",
  "advisingBankRef": "0393NXLC0176627",
  "stepReference": "UELBPR-126",
  "advisingBank": {
    "name": "ICICI BANK LIMITED",
    "branch": "GLOBAL TRADE SERVICES UNIT-MUMBAI",
    "swift": "ICICINBBCTS",
    "address": "MUMBAI IN"
  },
  "issuingBank": {
    "name": "SHAHJALAL ISLAMI BANK PLC.",
    "swift": "SJBLBDDHGUL",
    "city": "DHAKA",
    "country": "BANGLADESH"
  },
  "formOfCredit": "IRREVOCABLE",
  "applicableRules": "UCP LATEST VERSION",
  "expiryDate": "261220",
  "expiryPlace": "INDIA",
  "applicant": {
    "name": "LIBERTY KNITWEAR LTD.",
    "address": "G-88/1,CHANDRA,PALLI BIDDYUT,\nKALIAKOIR,GAZIPUR, BANGLADESH",
    "country": "BANGLADESH"
  },
  "beneficiary": {
    "name": "LAHOTI OVERSEAS LIMITED",
    "address": "307, ARUN CHAMBERS, TARDEO ROAD,\nMUMBAI CENTRAL, MUMBAI,\nMAHARASHTRA, 400034, INDIA"
  },
  "currency": "USD",
  "amount": 1091904,
  "tolerancePercentage": {
    "positive": null,
    "negative": null
  },
  "availableWith": "ANY BANK IN INDIA",
  "availableBy": "BY NEGOTIATION",
  "tenor": "150 DAYS FROM THE DATE OF BL",
  "partialShipment": "ALLOWED",
  "transhipment": "ALLOWED",
  "portOfLoading": "ANY PORT OF INDIA",
  "portOfDischarge": "CHATTOGRAM SEA PORT,BANGLADESH",
  "latestShipmentDate": "261130",
  "goodsDescriptionVerbatim": "YARN FOR 100 PERCENT EXPORT ORIENTED READYMADE GARMENTS\nINDUSTRY.\n.\nNE 26/1 CCH- 100% BCI COTTON COMBED COMPACT YARN FOR KNITTING\nQUANTITY RATE AMOUNT\n112800.00 KG @3.13 USD 353064.00\n.\nNE 34/1 CCH- 100% BCI COTTON COMBED COMPACT YARN FOR KNITTING\nQUANTITY RATE AMOUNT\n112800.00 KG @3.37 USD 380136.00\n.\nNE 30/1 CCH- 100% BCI COTTON COMBED COMPACT YARN FOR KNITTING\nQUANTITY RATE AMOUNT\n112800.00 KG @3.18 USD 358704.00\n.\nTOTAL QUANTITY 338400.00 KG\nTOTAL PRICE USD 1091904.00\n.\nQUANTITY/QUALITY/UNIT PRICE AND OTHER DETAILS AS PER\nBENEFICIARY'S PROFORMA INVOICE NO.\nS/0140/26-27 DATE 17.08.2026\nS/0140A/26-27 DATE 17.08.2026\n.\nSALES TERM: CFR, CHATTOGRAM, BANGLADESH'. (INCOTERMS 2020)",
  "contractReference": "S/0140/26-27",
  "drawee": "SJBLBDDHCPC\nSHAHJALAL ISLAMI BANK PLC.\nCTSD - GULSHAN HUB\nDHAKA BD",
  "goodsQuantity": 338400,
  "goodsQuantityUom": "KG",
  "goodsItems": [
    {
      "description": "YARN FOR 100 PERCENT EXPORT ORIENTED READYMADE GARMENTS\nINDUSTRY.\n.\nNE 26/1 CCH- 100% BCI COTTON COMBED COMPACT YARN FOR KNITTING",
      "quantity": 112800,
      "uom": "KG",
      "unitPrice": 3.13,
      "amount": 353064,
      "contractRef": null
    },
    {
      "description": "NE 34/1 CCH- 100% BCI COTTON COMBED COMPACT YARN FOR KNITTING",
      "quantity": 112800,
      "uom": "KG",
      "unitPrice": 3.37,
      "amount": 380136,
      "contractRef": null
    },
    {
      "description": "NE 30/1 CCH- 100% BCI COTTON COMBED COMPACT YARN FOR KNITTING",
      "quantity": 112800,
      "uom": "KG",
      "unitPrice": 3.18,
      "amount": 358704,
      "contractRef": null
    }
  ],
  "applicantBank": "SJBLBDDHGUL\nSHAHJALAL ISLAMI BANK PLC.\nGULSHAN BRANCH\nDHAKA BD",
  "periodForPresentationDays": 20,
  "presentationPeriodDays": 20,
  "confirmationInstructions": "WITHOUT",
  "chargesNarrative": "ALL BANKING CHARGES OUTSIDE\nBANGLADESH INCLUDING REIMBURSEMENT\nCHARGES ARE ON BENEFICIARY'S\nACCOUNT.",
  "instructionsToBank": "AA.SETTLEMENT CHARGE USD 50.00 AND RELATED CABLE CHARGE USD 20.00\nWILL BE DEDUCTED FROM EACH BILL VALUE FOR PER SET OF\nPRESENTATION.\nBB.DOCUMENTS MUST BE SENT BY REGISTERED MAIL/SUCCESSIVE COURIER\nIN ONE LOT TO SHAHJALAL ISLAMI BANK PLC,CTSD - GULSHAN HUB\nHOUSE NO. 11, ROAD NO. 113/A, GULSHAN-2, DHAKA-1212,BANGLADESH",
  "field46AClauses": [
    {
      "id": "46A.1",
      "field": "46A",
      "clauseNumber": 1,
      "clauseMarker": "01.",
      "verbatimText": "DRAFT IN DUPLICATE DRAWN ON SHAHJALAL ISLAMI BANK PLC,CTSD - GULSHAN HUB, DHAKA BANGLADESH MENTIONING L/C NUMBER AND L/C ISSUE DATE.",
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
      "clauseMarker": "02.",
      "verbatimText": "BENEFICIARYS SIGNED COMMERCIAL INVOICE IN DUPLICATE APPEARED FOB VALUE AND FREIGHT CHARGES SEPARATELY AND CERTIFYING MERCHANDISE ARE STRICTLY IN ACCORDANCE WITH ABOVE STATED PROFORMA INVOICE AND MENTIONING FULL ADDRESS OF APPLICANT AND BENEFICIARY.",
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
      "clauseMarker": "03.",
      "verbatimText": "DETAILED PACKING LIST IN DUPLICATE ISSUED BY THE BENEFICIARY SHOWING GROSS AND NET WEIGHT OF THE MERCHANDISE OF EACH PACKET/BALES/ROLLS/CARTON SEPARATELY.",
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
      "clauseMarker": "04.",
      "verbatimText": "BILL OF LADING MADE OUT TO THE ORDER OF SHAHJALAL ISLAMI BANK PLC,CTSD - GULSHAN HUB,DHAKA-1212,BANGLADESH SHOWING 'FREIGHT PREPAID' AND MARKED APPLICANT AND ISSUING BANK WITH ADDRESS AS NOTIFY PARTY.",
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
      "clauseMarker": "05.",
      "verbatimText": "CERTIFICATE OF ORIGIN IN DUPLICATE FROM CHAMBER OF COMMERCE OR SIMILAR INSTITUTE OR BENEFICIARY OF THE EXPORTING COUNTRY MENTIONING EXPORT CONTRACT NO, THIS LC NO. AND DATE STATING THAT MERCHANDISES ARE OF INDIA ORIGIN.",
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
      "clauseMarker": "06.",
      "verbatimText": "SHIPMENT UNDER THIS CREDIT TO BE ADVISED BY THE BENEFICIARY WITHIN 07 DAYS AFTER SHIPMENT DIRECTLY TO REPUBLIC INSURANCE PLC,HR BHABAN 6TH AND 9TH FLOOR,26/1,KAKRAIL,DHAKA-1000,EMAIL.info@riplcbd.com, APPLICANT (EMAIL:zahir@mfgbd.net,zakir@mfgbd.net) AND US (EMAIL:gulshan@sjblbd.com) MENTIONING MARINE COVER NOTE NO.RIPLC/MKB/MC-0552/09/2026 DT:01.09.2026.SUCH ADVICE TO THIS EFFECT MUST BE ACCOMPANIED WITH THE ORIGINAL DOCUMENTS.",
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
      "clauseMarker": "07.",
      "verbatimText": "A CERTIFICATE ISSUED BY SHIPPING COMPANY TO THE EFFECT THAT SHIPMENT/TRANSSHIPMENT SHOULD BE CARRIED OUT BY COMPANIES OPERATING IN ACCORDANCE WITH THE LAWS AND REGULATIONS OF BANGLADESH, THE UNITED STATES OF AMERICA, THE EUROPEAN UNION AND THE UNITED NATIONS REGARDING VESSELS, FLAGS, PORTS, SHIPMENT AND TRANSSHIPMENT.",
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
      "clauseMarker": "08.",
      "verbatimText": "A CERTIFICATE ISSUED BY BENEFICIARY TO THE EFFECT THAT ONE SET OF NON-NEGOTIABLE DOCUMENTS HAS BEEN SENT TO APPLICANT BY AN FASTEST COURIER WITHIN 07 ( SEVEN) DAYS FROM THE DATE OF SHIPMENT AND COPY OF DIGITAL COURIER RECEIPT WITHOUT SIGNATURE IS ACCEPTABLE.",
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
      "clauseMarker": "10.",
      "verbatimText": "PRE-SHIPMENT INSPECTION CERTIFICATE ISSUED BY COMPETENT AUTHORITY/BENEFICIARY MUST BE ACCOMPANIED WITH THE ORIGINAL DOCUMENTS",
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
      "clauseMarker": "01.",
      "verbatimText": "SALES CONTRACT: LKL/ALDI/002/2026 DT:01.03.2026,APPLICANT'S TIN.194652818748,BIN NO 000862637-1406, L/C NUMBER AND L/C ISSUE DATE MUST BE APPEARED IN ALL DOCUMENTS.",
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
      "clauseMarker": "02.",
      "verbatimText": "IMPORTER'S IRC NO.260326120363620,H.S CODE 5205.23.10(INDIA),5205.23.00(BANGLADESH),5205.24.10(INDIA),5205.24.00(BANGLADESH) PORT OF DISCHARGE,ISSUING BANK'S BIN NO.000443918-0101 AND MARINE COVER NOTE NO.RIPLC/MKB/MC-0552/09/2026 DT:01.09.2026 MUST BE APPEARED IN COMMERCIAL INVOICE, PACKING LIST AND BILL OF LADING.",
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
      "clauseMarker": "03.",
      "verbatimText": "ALL DOCUMENTS SHOULD BE IN ENGLISH AND BE DATED NOT EARLIER THAN THE DATE OF ISSUING OF THE L/C.",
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
      "clauseMarker": "04.",
      "verbatimText": "IN CASE OF DISCREPANT DOCUMENT DISCREPANCY FEE OF USD 30.00 FOR PER SET OF PRESENTATION WILL BE DEDUCTED FROM EACH BILL AMOUNT AT THE TIME OF PAYMENT.",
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
      "clauseMarker": "05.",
      "verbatimText": "THE NAME OF SHIPPING AGENT IN BANGLADESH WITH DETAILED ADDRESS (TEL./FAX NO.) MUST BE MENTIONED IN THE BILL OF LADING.",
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
      "clauseMarker": "06.",
      "verbatimText": "14(FOURTEEN) DAYS FREE TIME CONTAINER DETENTION IS ALLOWED AT THE PORT OF DESTINATION SHOULD BE MENTIONED ON THE ORIGINAL BL OR SHIPPING LINE CERTIFICATE.",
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
      "clauseMarker": "07.",
      "verbatimText": "EXPORT CONTRACT NO.LKL/ALDI/002/2026 DT:01.03.2026 AND BBL/C NO.296526060679 DATE 07.09.2026 WILL BE MENTIONED IN CERTIFICATE OF ORIGIN.",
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
      "clauseMarker": "08.",
      "verbatimText": "THIRD PARTY DOCUMENTS ACCEPTABLE.",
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
      "clauseMarker": "09.",
      "verbatimText": "TOLERANCE MORE OR LESS 5 PCT IN BOTH QUANTITY AND AMOUNT IS ACCEPTABLE.",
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

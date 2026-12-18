// LOL/0457/26-27 Sam Ree Dyeing (BD) Ltd, Dhaka Bank LC 141626230085 (1st amendment: 47A clause 3 BIN/VAT)
// LC: what the app's LC extractor (src/server/extractors/lc.ts) returned for the real MT700, clauses mapped and classified as Stage 3 does.
import { LCDetails } from '../../src/types';

export const lc = {
  "lcNumber": "141626230085",
  "issueDate": "261025",
  "advisingBankRef": "0393NXLC0236527",
  "stepReference": null,
  "advisingBank": {
    "name": "ICICI BANK LIMITED",
    "branch": "GLOBAL TRADE SERVICES UNIT-MUMBAI",
    "swift": "ICICINBBCTS",
    "address": "MUMBAI IN"
  },
  "issuingBank": {
    "name": "DHAKA BANK PLC.",
    "swift": "DHBLBDDHTOD",
    "city": "DHAKA",
    "country": "BANGLADESH"
  },
  "formOfCredit": "IRREVOCABLE",
  "applicableRules": "UCP LATEST VERSION",
  "expiryDate": "270115",
  "expiryPlace": "INDIA",
  "applicant": {
    "name": "SAM REE DYEING (BD) LTD",
    "address": "68/1, GULSHAN AVENUE, GULSHAN-1\nDHAKA-1212, BANGLADESH\nCONTINUATION IN FIELD 47A",
    "country": "BANGLADESH",
    "bin": null,
    "tin": null,
    "vat": null
  },
  "beneficiary": {
    "name": "LAHOTI OVERSEAS LIMITED",
    "address": "307\nARUN CHAMBERS TARDEO ROAD,\nMUMBAI CENTRAL MUMBAI\nMAHARASHTHA 400034 INDIA"
  },
  "irnNumber": null,
  "currency": "USD",
  "amount": 122880.24,
  "tolerancePercentage": {
    "positive": 5,
    "negative": 5
  },
  "availableWith": "ANY BANK IN INDIA",
  "availableBy": "BY NEGOTIATION",
  "tenor": "SIGHT",
  "partialShipment": "ALLOWED",
  "transhipment": "ALLOWED",
  "portOfLoading": "ANY SEAPORT IN INDIA",
  "portOfDischarge": "CHATTOGRAM SEAPORT, BANGLADESH",
  "placeOfReceipt": null,
  "placeOfFinalDestination": null,
  "latestShipmentDate": "261231",
  "goodsDescriptionVerbatim": "NE 32/2 100PCT COTTON CARDED GREY YARNS FOR KNITTING\nQUANTITY:39009.60KGS, PRICE: USD3.15/KG\nH.S. CODE: 5205.34.00(IMPORTER), 5205.34.10(EXPORTER)\n.\nTOTAL VALUE:USD122,880.24 (INCLUDING FREIGHT CHARGE)\n.\nTRADE TERM : CFR CHATTOGRAM SEAPORT, BANGLADESH\n(INCOTERMS 2020)\n.\nALL OTHER DETAILS AS PER BENEFICIARY'S PROFORMA\nINVOICE NO.S/0228/26-27 DATED 30.09.2026",
  "contractReference": "S/0228/26-27",
  "drawee": "DHBLBDDHGUL\nDHAKA BANK PLC.\nGULSHAN BRANCH\nDHAKA BD",
  "goodsQuantity": 39009.6,
  "goodsQuantityUom": "KGS",
  "unitPrice": 3.15,
  "freightTotal": null,
  "goodsItems": [
    {
      "description": "NE 32/2 100PCT COTTON CARDED GREY YARNS FOR KNITTING\nH.S. CODE: 5205.34.00(IMPORTER), 5205.34.10(EXPORTER)",
      "quantity": 39009.6,
      "uom": "KGS",
      "unitPrice": 3.15,
      "amount": 122880.24,
      "contractRef": "S/0228/26-27"
    }
  ],
  "applicantBank": null,
  "notifyParties": [
    "APPLICANT",
    "LC ISSUING BANK: DHAKA BANK PLC., GULSHAN BRANCH, PLOT NO.7 SE(D), HOLDING NO.24, GULSHAN AVENUE, GULSHAN-1, DHAKA-1212, BANGLADESH."
  ],
  "periodForPresentationDays": 15,
  "presentationPeriodDays": 15,
  "confirmationInstructions": "WITHOUT",
  "chargesNarrative": "ALL BANK CHARGES OUTSIDE OF\nBANGLADESH ARE ON BENEFICIARY'S A/C\nINCLUDING REIMBURSEMENT CHARGES.",
  "instructionsToBank": "01) UPON RECEIPT OF THE STIPULATED DOCUMENTS IN STRICTLY\nCOMPLIANCE WITH CREDIT TERMS WE SHALL REMIT THE PROCEEDS IN\nTHE CURRENCY OF THE CREDIT AS PER NEGOTIATING BANK'S INSTRUCTION\nON THEIR FORWARDING SCHEDULE.\n.\n02) ORIGINAL DOC'S MUST BE SENT BY ANY REPUTED INTERNATIONAL\nCOURIER SERVICE WITH DUPLICATE DOC'S BY SUBSEQUENT AIRMAIL TO\nDHAKA BANK PLC., CPC-TRADE OPERATIONS, 71, PURANA PALTAN\nLANE, VIP ROAD,DHAKA-1000, BANGLADESH THROUGH BANKING\nCHANNEL.",
  "field46AClauses": [
    {
      "id": "46A.1",
      "field": "46A",
      "clauseNumber": 1,
      "clauseMarker": "1)",
      "verbatimText": "BENEFICIARY'S DRAFTS DRAWN IN DUPLICATE.",
      "category": "document_requirement",
      "instructionSummary": "Prepare two original copies of the draft (bill of exchange).",
      "plainEnglishSummary": "Prepare two original copies of the draft (bill of exchange).",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "bill_of_exchange"
      ],
      "appliesToDocument": [
        "bill_of_exchange"
      ],
      "isAutoAppliable": true,
      "targetField": "billOfExchange.copies",
      "instructionDetail": "Prepare two original copies of the draft (bill of exchange)."
    },
    {
      "id": "46A.2",
      "field": "46A",
      "clauseNumber": 2,
      "clauseMarker": "2)",
      "verbatimText": "FULL SET OF 3/3 ORIGINAL CLEAN SHIPPED ON BOARD 'OCEAN BILL\nOF LADING' MADE OUT TO THE ORDER OF DHAKA BANK PLC.,\nGULSHAN BRANCH, PLOT NO.7 SE(D), HOLDING NO.24, GULSHAN AVENUE,\nGULSHAN-1, DHAKA-1212, BANGLADESH SHOWING 'FREIGHT PREPAID' AND\nALSO NOTIFY LC APPLICANT AND LC ISSUING BANK: DHAKA BANK PLC.,\nGULSHAN BRANCH, PLOT NO.7 SE(D), HOLDING NO.24, GULSHAN AVENUE,\nGULSHAN-1, DHAKA-1212, BANGLADESH.",
      "category": "shipping_rule",
      "instructionSummary": "Prepare full set of 3/3 original clean shipped on board B/Ls consigned to order of Dhaka Bank PLC with specified notify party details.",
      "plainEnglishSummary": "Prepare full set of 3/3 original clean shipped on board B/Ls consigned to order of Dhaka Bank PLC with specified notify party details.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "bill_of_lading"
      ],
      "isAutoAppliable": true,
      "targetField": "billOfLading.consignee",
      "instructionDetail": "Prepare full set of 3/3 original clean shipped on board B/Ls consigned to order of Dhaka Bank PLC with specified notify party details."
    },
    {
      "id": "46A.3",
      "field": "46A",
      "clauseNumber": 3,
      "clauseMarker": "3)",
      "verbatimText": "BENEFICIARY'S SIGNED 02 (TWO) ORIGINAL COMMERCIAL INVOICE\nPLUS 04 (FOUR) COPIES SHOWING NET WEIGHT(IN KG), GROSS WEIGHT.\nCOMMERCIAL INVOICE MUST CLEARLY SHOW THE PRICE OF\nTHE GOODS AND FREIGHT CHARGES SEPARATELY IN THE CURRENCY OF THE\nCREDIT.",
      "category": "document_requirement",
      "instructionSummary": "Provide two signed original commercial invoices plus four copies showing separate unit prices and freight charges, with gross and net weights.",
      "plainEnglishSummary": "Provide two signed original commercial invoices plus four copies showing separate unit prices and freight charges, with gross and net weights.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "invoice"
      ],
      "appliesToDocument": [
        "invoice"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.body",
      "instructionDetail": "Provide two signed original commercial invoices plus four copies showing separate unit prices and freight charges, with gross and net weights."
    },
    {
      "id": "46A.4",
      "field": "46A",
      "clauseNumber": 4,
      "clauseMarker": "4)",
      "verbatimText": "CERTIFICATE OF ORIGIN ISSUED BY COMPETENT AUTHORITY OF THE\nEXPORTING\nCOUNTRY CERTIFYING THAT THE MERCHANDISE ARE OF 'INDIA' ORIGIN.\nCERTIFICATE OF ORIGIN ISSUED BY ANY USA, UK, EU AND UN SANCTION\nCOUNTRY WILL NOT BE ACCEPTABLE.",
      "category": "document_requirement",
      "instructionSummary": "Certificate of Origin must state Indian origin; USA, UK, EU, or UN origin certificates are strictly prohibited.",
      "plainEnglishSummary": "Certificate of Origin must state Indian origin; USA, UK, EU, or UN origin certificates are strictly prohibited.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "certificate_of_origin"
      ],
      "appliesToDocument": [
        "certificate_of_origin"
      ],
      "isAutoAppliable": true,
      "targetField": "certificateOfOrigin.originStatement",
      "instructionDetail": "Certificate of Origin must state Indian origin; USA, UK, EU, or UN origin certificates are strictly prohibited."
    },
    {
      "id": "46A.5",
      "field": "46A",
      "clauseNumber": 5,
      "clauseMarker": "5)",
      "verbatimText": "COUNTRY OF ORIGIN TO BE MENTIONED IN ALL DOCUMENTS EXCEPT\nBILL OF EXCHANGE. A CERTIFICATE TO THIS EFFECT TO BE ACCOMPANIED\nWITH\nORIGINAL DOCUMENTS.",
      "category": "declaration",
      "instructionSummary": "Ensure country of origin is stated on all documents except bill of exchange; provide a separate beneficiary certificate confirming compliance.",
      "plainEnglishSummary": "Ensure country of origin is stated on all documents except bill of exchange; provide a separate beneficiary certificate confirming compliance.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.declarationText",
      "instructionDetail": "Ensure country of origin is stated on all documents except bill of exchange; provide a separate beneficiary certificate confirming compliance."
    },
    {
      "id": "46A.6",
      "field": "46A",
      "clauseNumber": 6,
      "clauseMarker": "6)",
      "verbatimText": "ORIGINAL PACKING LIST IN 03 (THREE) COPIES SHOWING TOTAL NET\nAND GROSS WEIGHT.",
      "category": "document_requirement",
      "instructionSummary": "Present three original copies of the packing list detailing total net and gross weights.",
      "plainEnglishSummary": "Present three original copies of the packing list detailing total net and gross weights.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "packing_list"
      ],
      "appliesToDocument": [
        "packing_list"
      ],
      "isAutoAppliable": true,
      "targetField": "packingList.weights",
      "instructionDetail": "Present three original copies of the packing list detailing total net and gross weights."
    },
    {
      "id": "46A.7",
      "field": "46A",
      "clauseNumber": 7,
      "clauseMarker": "7)",
      "verbatimText": "COUNTRY OF ORIGIN MUST BE MENTIONED/PRINTED ON THE\nCONTAINER/PACKAGES OF GOODS AND A CERTIFICATE IN THIS EFFECT\nMUST ACCOMPANY THE ORIGINAL DOCUMENTS.",
      "category": "special_instruction",
      "instructionSummary": "Country of origin must be marked on packages/containers and verified by a beneficiary certificate in the document set.",
      "plainEnglishSummary": "Country of origin must be marked on packages/containers and verified by a beneficiary certificate in the document set.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "beneficiaryCertificate.markingClause"
    },
    {
      "id": "46A.8",
      "field": "46A",
      "clauseNumber": 8,
      "clauseMarker": "8)",
      "verbatimText": "BENEFICIARY MUST SEND ONE COMPLETE SET OF NON-NEGOTIABLE\nDOCUMENTS TO APPLICANT'S HEAD OFFICE: 68/1, GULSHAN AVENUE,\nGULSHAN-1, DHAKA, BANGLADESH BY COURIER OR E-MAIL\n(SUPPLYCHAIN(AT)UNIONGROUP.COM) WITHIN 07 (SEVEN) DAYS\nFROM THE DATE OF SHIPMENT AND BENEFICIARY'S CERTIFICATE TO THIS\nEFFECT MUST ACCOMPANY THE ORIGINAL DOCUMENTS.",
      "category": "special_instruction",
      "instructionSummary": "Send non-negotiable set to applicant by courier/email within 7 days of shipment and provide beneficiary certificate confirming compliance.",
      "plainEnglishSummary": "Send non-negotiable set to applicant by courier/email within 7 days of shipment and provide beneficiary certificate confirming compliance.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "beneficiaryCertificate.courierProof"
    },
    {
      "id": "46A.9",
      "field": "46A",
      "clauseNumber": 9,
      "clauseMarker": "9)",
      "verbatimText": "ALL SHIPMENT UNDER THIS CREDIT MUST BE ADVISED BY THE\nBENEFICIARY IMMEDIATELY AFTER SHIPMENT TO PARAMOUNT INSURANCE\nCOMPANY LIMITED, PRINCIPAL BRANCH, HOUSE 22, ROAD\n113/A,GULSHAN-2,DHAKA-1212, BANGLADESH BY E-MAIL: PICL AT\nPARAMOUNTGROUPBD.COM MENTIONING MARINE COVER NOTE NO.\nPRM/PB/MC-96877/10/2026 DATED 19.10.2026. A COPY OF SUCH ADVICE\nMUST ACCOMPANY THE SHIPPING DOCUMENTS.",
      "category": "special_instruction",
      "instructionSummary": "Notify insurance company via email immediately after shipment and include a copy of the advice in shipping documents.",
      "plainEnglishSummary": "Notify insurance company via email immediately after shipment and include a copy of the advice in shipping documents.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "shippingDocuments.insuranceAdviceCopy"
    },
    {
      "id": "46A.10",
      "field": "46A",
      "clauseNumber": 10,
      "clauseMarker": "10)",
      "verbatimText": "BENEFICIARY MUST CERTIFY ON THE INVOICE THAT THE QUANTITY,\nQUALITY, UNIT PRICES AND OTHER PARTICULARS OF THE MERCHANDISE\nSUPPLIED ARE STRICTLY IN CONFORMITY WITH THE ABOVE PROFORMA\nINVOICE.",
      "category": "declaration",
      "instructionSummary": "Include signed beneficiary statement on the invoice confirming conformity with the proforma invoice.",
      "plainEnglishSummary": "Include signed beneficiary statement on the invoice confirming conformity with the proforma invoice.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "invoice"
      ],
      "appliesToDocument": [
        "invoice"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.declarationText",
      "instructionDetail": "Include signed beneficiary statement on the invoice confirming conformity with the proforma invoice."
    },
    {
      "id": "46A.11",
      "field": "46A",
      "clauseNumber": 11,
      "clauseMarker": "11)",
      "verbatimText": "SHIPMENT BY ISRAELI AND ANY SANCTIONED COUNTRY'S FLAG\nVESSELS/FLAG CARRYING VESSEL ARE PROHIBITED.A CERTIFICATE FROM\nSHIPPING COMPANY OR THEIR AGENT MUST ACCOMPANY THE ORIGINAL\nSHIPPING DOCUMENTS.",
      "category": "shipping_rule",
      "instructionSummary": "Shipment on Israeli or sanctioned flag vessels is prohibited; include shipping company certificate confirming vessel compliance.",
      "plainEnglishSummary": "Shipment on Israeli or sanctioned flag vessels is prohibited; include shipping company certificate confirming vessel compliance.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "bill_of_lading"
      ],
      "appliesToDocument": [
        "bill_of_lading"
      ],
      "isAutoAppliable": true,
      "targetField": "billOfLading.vesselCertification",
      "instructionDetail": "Shipment on Israeli or sanctioned flag vessels is prohibited; include shipping company certificate confirming vessel compliance."
    }
  ],
  "field47AClauses": [
    {
      "id": "47A.1",
      "field": "47A",
      "clauseNumber": 1,
      "clauseMarker": "1)",
      "verbatimText": "IRC NO.BA-0168972, H.S. CODE NO., ISSUING BANK\nBIN NO.000000521-0002 AND 'IMPORT UNDER BONDED\nWAREHOUSE SYSTEM' MUST APPEAR IN ALL SHIPPING\nDOCUMENTS EXCEPT BILL OF EXCHANGE.",
      "category": "declaration",
      "instructionSummary": "Include mandatory IRC, HS Code, BIN numbers and bonded warehouse statement on all documents except bill of exchange.",
      "plainEnglishSummary": "Include mandatory IRC, HS Code, BIN numbers and bonded warehouse statement on all documents except bill of exchange.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.declarationText",
      "instructionDetail": "Include mandatory IRC, HS Code, BIN numbers and bonded warehouse statement on all documents except bill of exchange."
    },
    {
      "id": "47A.2",
      "field": "47A",
      "clauseNumber": 2,
      "clauseMarker": "2)",
      "verbatimText": "OUR LC NO. AND DATE MUST APPEAR IN ALL DOCUMENTS.",
      "category": "declaration",
      "instructionSummary": "Ensure LC number and date are printed on all presented documents.",
      "plainEnglishSummary": "Ensure LC number and date are printed on all presented documents.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.header",
      "instructionDetail": "Ensure LC number and date are printed on all presented documents."
    },
    {
      "id": "47A.3",
      "field": "47A",
      "clauseNumber": 3,
      "clauseMarker": "3)",
      "verbatimText": "APPLICANT'S FULL NAME AND ADDRESS, TIN NO.296931280595\nBIN/VAT REG NO.000901658-0306 MUST APPEAR IN ALL\nSHIPPING DOCUMENTS EXCEPT BILL OF EXCHANGE",
      "category": "declaration",
      "instructionSummary": "Include applicant name, address, TIN, and BIN/VAT numbers on all documents except bill of exchange.",
      "plainEnglishSummary": "Include applicant name, address, TIN, and BIN/VAT numbers on all documents except bill of exchange.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.applicantDetails",
      "instructionDetail": "Include applicant name, address, TIN, and BIN/VAT numbers on all documents except bill of exchange."
    },
    {
      "id": "47A.4",
      "field": "47A",
      "clauseNumber": 4,
      "clauseMarker": "4)",
      "verbatimText": "THESE GOODS IMPORTED UNDER BONDED WAREHOUSE FACILITY.",
      "category": "declaration",
      "instructionSummary": "Add declaration that goods are imported under bonded warehouse facility.",
      "plainEnglishSummary": "Add declaration that goods are imported under bonded warehouse facility.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.declarationText",
      "instructionDetail": "Add declaration that goods are imported under bonded warehouse facility."
    },
    {
      "id": "47A.5",
      "field": "47A",
      "clauseNumber": 5,
      "clauseMarker": "5)",
      "verbatimText": "DOCUMENTS CONTAINING ANY DISCREPANCY MUST NOT BE NEGOTIATED\nEVEN AGAINST GUARANTEE OR UNDER RESERVE AND DOCUMENTS\nCONTAINING ANY DISCREPANCY PRESENTED USD 100.00 WILL BE\nDEDUCTED BEING THE CHARGE OF DISCREPANCY AND SWIFT CHARGES UPON\nWAIVER.",
      "category": "discrepancy_rule",
      "instructionSummary": "Discrepant documents are unacceptable and subject to a 100 USD penalty fee.",
      "plainEnglishSummary": "Discrepant documents are unacceptable and subject to a 100 USD penalty fee.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "general.presentation"
    },
    {
      "id": "47A.6",
      "field": "47A",
      "clauseNumber": 6,
      "clauseMarker": "6)",
      "verbatimText": "DOCUMENTS DATED PRIOR TO OPENING DATE OF THIS LC ARE NOT\nACCEPTABLE.",
      "category": "banking_condition",
      "instructionSummary": "Ensure all documents are dated on or after the LC opening date.",
      "plainEnglishSummary": "Ensure all documents are dated on or after the LC opening date.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "general.documentDates"
    },
    {
      "id": "47A.7",
      "field": "47A",
      "clauseNumber": 7,
      "clauseMarker": "7)",
      "verbatimText": "PACKING MUST BE EXPORT STANDARD. A CERTIFICATE TO THIS\nEFFECT ISSUED BY BENEFICIARY MUST ACCOMPANY ORIGINAL SHIPPING\nDOCUMENTS.",
      "category": "declaration",
      "instructionSummary": "Include a beneficiary certificate confirming that packing is export standard.",
      "plainEnglishSummary": "Include a beneficiary certificate confirming that packing is export standard.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "beneficiary_certificate"
      ],
      "appliesToDocument": [
        "beneficiary_certificate"
      ],
      "isAutoAppliable": true,
      "targetField": "beneficiaryCertificate.packagingStatement",
      "instructionDetail": "Include a beneficiary certificate confirming that packing is export standard."
    },
    {
      "id": "47A.8",
      "field": "47A",
      "clauseNumber": 8,
      "clauseMarker": "8)",
      "verbatimText": "DHAKA BANK PLC. IS TO COMPLY WITH THE RESOLUTIONS ADOPTED\nBY THE UNITED NATIONS SECURITY COUNCIL AS WELL AS THE SANCTIONS\nIMPOSED BY USA, EU AND THE UK. CONSEQUENTLY, IF ANY PARTY,ENTITY,\nINDIVIDUALS, VESSELS/AIRLINES, GOODS AND/OR IT'S SOURCES AND\nORIGIN, SERVICES, COUNTRY, ETC. RELATING TO THE SHIPMENTS AND/OR\nDOCUMENTS DRAWN UNDER THIS DOCUMENTARY CREDIT APPEARS TO BE\nAND/OR SUBSEQUENTLY REVEALS TO HAVE ANY INVOLVEMENT, DIRECTLY OR\nINDIRECTLY, WITH ANY OF THOSE ON WHOM THERE IS PROHIBITION BY\nSUCH RESOLUTIONS OR SANCTIONS TO DEAL OR TRANSACT WITH, THEN\nPAYMENT AGAINST THE SAME WILL BE REFUSED AND/OR CALL BACK FUNDS\nIF SUCH PAYMENT MEANTIME GET EFFECTED IN ANY MANNER.",
      "category": "banking_condition",
      "instructionSummary": "Ensure full compliance with international sanctions and UN resolutions; payment is refused for prohibited parties/entities.",
      "plainEnglishSummary": "Ensure full compliance with international sanctions and UN resolutions; payment is refused for prohibited parties/entities.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "general.compliance"
    },
    {
      "id": "47A.9",
      "field": "47A",
      "clauseNumber": 9,
      "clauseMarker": "09)",
      "verbatimText": "PLUS / MINUS 05 (FIVE) PCT TOLERANCE IN QUANTITY AND VALUE\nARE\nACCEPTABLE.",
      "category": "shipping_rule",
      "instructionSummary": "A 5% tolerance in quantity and value is permitted.",
      "plainEnglishSummary": "A 5% tolerance in quantity and value is permitted.",
      "type": "compliance_rule",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": false,
      "targetField": "invoice.amounts"
    },
    {
      "id": "47A.10",
      "field": "47A",
      "clauseNumber": 10,
      "clauseMarker": "10)",
      "verbatimText": "CONTINUATION OF F50:\nFACTORY: MOUZA-1248-268, PLOT-395-393, GHORASHAL,\nDIST.NORSHINGDI, BANGLADESH.",
      "category": "special_instruction",
      "instructionSummary": "Include the provided factory address details in shipping documentation.",
      "plainEnglishSummary": "Include the provided factory address details in shipping documentation.",
      "type": "bake_in_instruction",
      "affectedDocuments": [
        "all"
      ],
      "appliesToDocument": [
        "all"
      ],
      "isAutoAppliable": true,
      "targetField": "invoice.factoryAddress",
      "instructionDetail": "Include the provided factory address details in shipping documentation."
    }
  ]
} as unknown as LCDetails;

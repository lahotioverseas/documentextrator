// Transport document issued by the carrier (B/L, sea waybill, LR / lorry receipt, air waybill) — optional
// upload in stage 4 that fills the B/L / LR number, date, vessel or truck, containers and seals
import { Type, ThinkingLevel } from '@google/genai';
import { callGeminiWithFallback } from '../gemini/client';
import { cleanAndParseJSON, sanitizeAIOutput } from '../gemini/json';
import { buildImageParts } from '../gemini/parts';
import { answerAll } from '../gemini/schema';

export async function extractTransportDoc(body: any) {
  const { imageParts, textContent } = body;
  const parts = buildImageParts(imageParts, textContent, 'Document raw text');

  const prompt = `You are a precise export documentation auditor for Lahoti Overseas Ltd.
The attached document is the TRANSPORT DOCUMENT issued by the carrier for one export shipment: a Bill of Lading,
Sea Waybill, LR / Lorry Receipt / consignment note (road), or Air Waybill.
Extract it into JSON. Use ONLY what is printed; return null for anything not printed. Copy text verbatim; do not compute.

FIELDS:
- docType: "BL" (bill of lading), "SEA_WAYBILL", "LR" (lorry receipt / consignment note / truck receipt), "AWB" (air waybill) or "OTHER".
- docNo: the B/L No. / LR No. / AWB No. exactly as printed (e.g. "OOLU4055377469", "26554"). A B/L number
  carries the carrier's 4-letter code in front (EGLV, OOLU, MAEU, MEDU, ...): when the code is printed beside the
  number, in its own box or in the barcode line, join it without a space (e.g. "EGLV 100670059878" -> "EGLV100670059878").
- issueDate: the date of issue of the document. onBoardDate: the "SHIPPED ON BOARD" / "LADEN ON BOARD" notation date, null if none.
  Write both dates as DD/MM/YYYY (e.g. "19 NOV 2026" -> "19/11/2026").
- vesselName and voyageNo (sea, e.g. "OOCL WASHINGTON" and "099E"); vehicleNo (road truck no., e.g. "WB23D1234"); flightNo (air).
- containers: one entry per container: containerNo (e.g. "OOLU9593080"), sealNo (e.g. "IND0105670"), containerType (e.g. "40HC").
- portOfLoading, portOfDischarge, placeOfReceipt, placeOfDelivery: as printed.
- packageCount / packageKind: total packages (e.g. 480 and "CARTONS").
- grossWeightKg / netWeightKg: total weights in KGS as numbers.
- shipper, consignee, notifyParty: each COMPLETE box verbatim with line breaks.
- carrier: the shipping line / transporter / airline name.
- freightTerms: e.g. "FREIGHT PREPAID".`;

  parts.push({ text: prompt });

  const response = await callGeminiWithFallback({
    contents: { parts },
    config: {
      systemInstruction: 'Extract transport document (B/L, LR, AWB) data into strict JSON, verbatim, from the attached document only. Missing fields are null.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: answerAll({
        type: Type.OBJECT,
        properties: {
          docType: { type: Type.STRING },
          docNo: { type: Type.STRING },
          issueDate: { type: Type.STRING },
          onBoardDate: { type: Type.STRING },
          vesselName: { type: Type.STRING },
          voyageNo: { type: Type.STRING },
          vehicleNo: { type: Type.STRING },
          flightNo: { type: Type.STRING },
          containers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                containerNo: { type: Type.STRING },
                sealNo: { type: Type.STRING },
                containerType: { type: Type.STRING }
              },
              required: ['containerNo']
            }
          },
          portOfLoading: { type: Type.STRING },
          portOfDischarge: { type: Type.STRING },
          placeOfReceipt: { type: Type.STRING },
          placeOfDelivery: { type: Type.STRING },
          packageCount: { type: Type.NUMBER },
          packageKind: { type: Type.STRING },
          grossWeightKg: { type: Type.NUMBER },
          netWeightKg: { type: Type.NUMBER },
          shipper: { type: Type.STRING },
          consignee: { type: Type.STRING },
          notifyParty: { type: Type.STRING },
          carrier: { type: Type.STRING },
          freightTerms: { type: Type.STRING }
        },
        required: ['docType', 'docNo']
      })
    }
  });

  return sanitizeAIOutput(cleanAndParseJSON(response.text));
}

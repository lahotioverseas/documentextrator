// MT707 Amendment
import { Type, ThinkingLevel } from '@google/genai';
import { callGeminiWithFallback } from '../gemini/client';
import { cleanAndParseJSON, sanitizeAIOutput } from '../gemini/json';
import { buildImageParts } from '../gemini/parts';

export async function extractAmendment(body: any) {
  const { imageParts, textContent, currentLC } = body;
  const parts = buildImageParts(imageParts, textContent, 'Amendment raw text');

  const prompt = `Extract SWIFT MT707 Letter of Credit Amendment details.
Identify changed fields (e.g. 31D Expiry Date, 44C Latest Shipment Date, 48 Presentation Period, 32B Amount increase/decrease, 45A/46A/47A clause modifications) and provide exact old and new values.
Do NOT invent placeholder values. If a field is not altered, do not list it.

Whole-field replacement (codeword /REPALL/ in 45B, 46B or 47B):
- 45B /REPALL/: put the complete new goods description, verbatim, in goodsDescriptionReplacement.
- 46B /REPALL/: set replacesAll46A true and return EVERY clause of the new 46A text in patchedClauses, one per numbered item, ids "46A.1", "46A.2", ... in order, field "46A".
- 47B /REPALL/: set replacesAll47A true and return EVERY clause of the new 47A text the same way (ids "47A.n", field "47A").
- /ADD/ or /DELETE/ items: return only the added or changed clauses in patchedClauses, numbered as in the LC.
- A change to part of an existing clause ("IN CLAUSE (02) UNDER F46A PLEASE INSERT THE WORDS ... WITH THE EXISTING",
  "READ ... INSTEAD OF ...", "DELETE THE WORDS ..."), also when it comes as a free-format MT799 / 79 narrative:
  return that clause in patchedClauses with its id ("46A.2") and verbatimText = the COMPLETE clause as it reads
  after the change (the current clause text below with the words inserted, replaced or deleted), never only the
  inserted words. When the inserted words give a new value for something the clause already states (new H.S.
  codes, a new cover note no.), the new value takes the place of the old one in the clause.
- Changes to other fields (41D, 31D, 44C, 32B ...) go in changes, with the new value verbatim.
- New 42C (drafts at): tenor, verbatim (e.g. "AT 120 DAYS FROM THE DATE OF BILL OF LADING"). New 42A (drawee): drawee, verbatim.
Leave a field out when the amendment does not change it.

Current LC Context:
LC Number: ${currentLC?.lcNumber || 'Unknown'}
Current Amount: ${currentLC?.amount}
Current Expiry: ${currentLC?.expiryDate}
Current Latest Shipment: ${currentLC?.latestShipmentDate}
Current Presentation Days: ${currentLC?.periodForPresentationDays || currentLC?.presentationPeriodDays}
Current 46A Clauses: ${JSON.stringify((currentLC?.field46AClauses || currentLC?.raw46AClauses || []).map((c: any) => ({ id: c.id, clauseNumber: c.clauseNumber, verbatimText: c.verbatimText })))}
Current 47A Clauses: ${JSON.stringify((currentLC?.field47AClauses || currentLC?.raw47AClauses || []).map((c: any) => ({ id: c.id, clauseNumber: c.clauseNumber, verbatimText: c.verbatimText })))}`;

  parts.push({ text: prompt });

  const response = await callGeminiWithFallback({
    contents: { parts },
    config: {
      systemInstruction: 'Extract MT707 SWIFT LC Amendment into structured JSON with clause-level diff tracking. Output valid compact JSON.',
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          amendmentNo: { type: Type.STRING },
          amendmentDate: { type: Type.STRING },
          narrative: { type: Type.STRING },
          goodsDescriptionReplacement: { type: Type.STRING },
          replacesAll46A: { type: Type.BOOLEAN },
          replacesAll47A: { type: Type.BOOLEAN },
          tenor: { type: Type.STRING },
          drawee: { type: Type.STRING },
          changes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                field: { type: Type.STRING },
                oldValue: { type: Type.STRING },
                newValue: { type: Type.STRING },
                impact: { type: Type.STRING }
              },
              required: ['field', 'oldValue', 'newValue', 'impact']
            }
          },
          patchedClauses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                field: { type: Type.STRING },
                clauseNumber: { type: Type.NUMBER },
                verbatimText: { type: Type.STRING },
                plainEnglishSummary: { type: Type.STRING },
                type: { type: Type.STRING, enum: ['bake_in_instruction', 'compliance_rule'] },
                affectedDocuments: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                targetField: { type: Type.STRING }
              }
            }
          }
        },
        required: ['amendmentNo', 'amendmentDate', 'narrative', 'changes']
      }
    }
  });

  return sanitizeAIOutput(cleanAndParseJSON(response.text));
}

// Response schemas: make the model answer every field.
//
// Gemini may leave out any property that is not listed in `required`. On some runs it returned only the
// required LC fields (no 31C date, 42C tenor, 42A drawee, 44E/44F ports or 45A goods), and the
// documents then fell back to the pre-shipment invoice. Listing every property as required forces an
// answer; the ones that were optional become nullable so "not in the document" is still null, not a guess.
export function answerAll(schema: any): any {
  if (!schema || typeof schema !== 'object') return schema;
  if (schema.items) return { ...schema, items: answerAll(schema.items) };
  if (!schema.properties) return schema;
  const wasRequired = new Set<string>(schema.required || []);
  const properties: Record<string, any> = {};
  for (const [key, prop] of Object.entries<any>(schema.properties)) {
    const inner = answerAll(prop);
    properties[key] = wasRequired.has(key) ? inner : { ...inner, nullable: true };
  }
  return { ...schema, properties, required: Object.keys(properties) };
}

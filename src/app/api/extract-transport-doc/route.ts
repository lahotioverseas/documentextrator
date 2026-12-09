import { aiRoute } from '@/server/http';
import { extractTransportDoc } from '@/server/extractors/transportDoc';

export const runtime = 'nodejs';
export const maxDuration = 300;

export const POST = aiRoute('extract-transport-doc', 'B/L / LR extraction failed', extractTransportDoc);

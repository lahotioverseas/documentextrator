import { SaleContractData } from '../types';
import { numberToWords } from './documentGenerators';

const filled = (v: unknown) => v !== undefined && v !== null && String(v).trim() !== '';

/**
 * Several sale contracts shipped under one LC (LOL/0481: S/0245/26-27 NE 30/1 and S/0245A/26-27 NE 36/1) are
 * read as one contract: every product from every contract, the values added up. Parties, terms and bank come
 * from the first contract; a field it leaves empty is taken from the next one that has it.
 */
export function mergeSaleContracts(contracts: Array<SaleContractData | null | undefined>): SaleContractData | null {
  const list = contracts.filter((c): c is SaleContractData => !!c);
  if (list.length <= 1) return list[0] || null;
  const [first, ...rest] = list;

  const merged: SaleContractData = { ...first };
  for (const c of rest) {
    for (const [k, v] of Object.entries(c) as Array<[keyof SaleContractData, unknown]>) {
      if (!filled(merged[k]) && filled(v)) (merged as any)[k] = v;
    }
  }

  merged.items = list.flatMap(c => c.items || []).map((it, i) => ({ ...it, itemNo: i + 1 }));
  const sum = (pick: (c: SaleContractData) => number) => Math.round(list.reduce((a, c) => a + (Number(pick(c)) || 0), 0) * 100) / 100;
  const itemsValue = (c: SaleContractData) => (c.items || []).reduce((a, it) => a + (Number(it.netValue) || 0), 0);
  merged.totalValue = sum(c => c.totalValue || itemsValue(c));
  merged.totalValueWords = numberToWords(merged.totalValue, merged.orderCurrency || 'USD');

  const nos = list.map(c => (c.contractNo || '').trim()).filter(Boolean);
  merged.contractNos = Array.from(new Set(nos));
  // The first contract's number still names the file (invoice no.); the list carries the rest
  merged.contractNo = first.contractNo || nos[0] || '';
  const fcl = Array.from(new Set(list.map(c => (c.fclCount || '').trim()).filter(Boolean)));
  if (fcl.length > 1) merged.fclCount = fcl.join(' + ');
  merged.documentRequirements = Array.from(new Set(list.flatMap(c => c.documentRequirements || [])));
  merged.termsAndConditions = Array.from(new Set(list.flatMap(c => c.termsAndConditions || [])));
  return merged;
}

/** The contract the rest of the flow works from: the main one plus any added ones. */
export const effectiveContract = (s: { contractData: SaleContractData | null; additionalContracts?: SaleContractData[] }) =>
  mergeSaleContracts([s.contractData, ...(s.additionalContracts || [])]);

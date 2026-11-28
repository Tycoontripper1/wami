import { extractList } from '@/utils/extractList';
import { API_ENDPOINTS } from './config';
import { apiClient } from './client';

/* Banks for payouts: the list a seller picks from, and the account-name check.
   GET  /banks                                   -> [{ name, code }]
   POST /banks/resolve { account_number, bank_code } -> { account_name }
   An unknown account answers 422 `account_not_found`. */

export interface Bank {
  name: string;
  code: string;
}

let cache: Bank[] | null = null;

/** Every bank, sorted by name. Kept for the session after the first call. */
export async function getBanks(): Promise<Bank[]> {
  if (cache) return cache;
  const res = await apiClient.get<any>(API_ENDPOINTS.BANKS.LIST);
  const list = extractList<any>(res.data)
    .map((b) => ({ name: String(b.name ?? '').trim(), code: String(b.code ?? '').trim() }))
    .filter((b) => b.name && b.code)
    .sort((a, b) => a.name.localeCompare(b.name));
  cache = list;
  return list;
}

/** The name on the account, or throws with the server's message. */
export async function resolveAccount(accountNumber: string, bankCode: string): Promise<string> {
  const res = await apiClient.post<any>(API_ENDPOINTS.BANKS.RESOLVE, { account_number: accountNumber, bank_code: bankCode });
  const d: any = res.data ?? {};
  const name = d.account_name ?? d.name ?? d.data?.account_name;
  if (!name) throw new Error('We could not find that account. Check the number and the bank.');
  return String(name);
}

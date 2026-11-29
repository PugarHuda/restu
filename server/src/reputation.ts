// Address reputation from on-chain data (tonapi, TON testnet): is the account flagged
// as a scam, and has it ever been used? Fails open (null) so a slow API never blocks
// a decision; the other checks still run.
export interface Reputation { scam: boolean; status: string; name?: string }

export function createReputation(base = 'https://testnet.tonapi.io', timeoutMs = 4000) {
  const cache = new Map<string, { at: number; rep: Reputation | null }>()
  return async function reputation(address: string): Promise<Reputation | null> {
    const hit = cache.get(address)
    if (hit && Date.now() - hit.at < 10 * 60_000) return hit.rep
    let rep: Reputation | null = null
    try {
      const res = await fetch(`${base}/v2/accounts/${encodeURIComponent(address)}`, { signal: AbortSignal.timeout(timeoutMs) })
      if (res.status === 404) rep = { scam: false, status: 'nonexist' }
      else if (res.ok) {
        const j = await res.json() as { is_scam?: boolean; status?: string; name?: string }
        rep = { scam: Boolean(j.is_scam), status: j.status ?? 'unknown', name: j.name }
      }
    } catch { /* timeout or network: fail open */ }
    cache.set(address, { at: Date.now(), rep })
    return rep
  }
}

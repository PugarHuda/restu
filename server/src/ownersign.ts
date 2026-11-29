// Non-custodial execution (TON_EXECUTION=owner): Restu never holds a wallet.
// After the wearer approves (tap on G2), the owner gets a Telegram button that opens
// their own wallet (Tonkeeper) with the transfer prefilled; they sign there.
// Restu then watches the chain for that exact transfer (amount + comment) and reports it.
import type { ApprovalRequest, TonTransferPayload } from './types.ts'

const TONCENTER = 'https://testnet.toncenter.com/api/v2'

export function transferLinks(p: TonTransferPayload, id: string) {
  const nano = BigInt(Math.round(p.amount * 1e9)).toString()
  const text = encodeURIComponent(`restu-${id}`)
  return {
    comment: `restu-${id}`,
    nano,
    tonkeeper: `https://app.tonkeeper.com/transfer/${p.address}?amount=${nano}&text=${text}`,
    ton: `ton://transfer/${p.address}?amount=${nano}&text=${text}`,
  }
}

interface Watch { id: string; address: string; nano: bigint; comment: string; until: number }

export function createOwnerSigner(d: {
  askOwner: (text: string, url: string) => Promise<void>
  onConfirmed: (requestId: string, detail: string) => void
  apiKey?: string
}) {
  const watches: Watch[] = []

  async function check() {
    for (const w of [...watches]) {
      if (Date.now() > w.until) { watches.splice(watches.indexOf(w), 1); continue }
      try {
        const url = `${TONCENTER}/getTransactions?address=${encodeURIComponent(w.address)}&limit=20${d.apiKey ? `&api_key=${d.apiKey}` : ''}`
        const j = await (await fetch(url, { signal: AbortSignal.timeout(8000) })).json() as { result?: any[] }
        const hit = (j.result ?? []).find(t => t.in_msg?.message?.trim() === w.comment && BigInt(t.in_msg?.value ?? 0) >= w.nano)
        if (hit) {
          watches.splice(watches.indexOf(w), 1)
          d.onConfirmed(w.id, `signed by the owner, seen on TON testnet (tx ${String(hit.transaction_id?.hash ?? '').slice(0, 12)}...)`)
        }
      } catch { /* rate limit or network: try again next round */ }
      await new Promise(r => setTimeout(r, 1200)) // toncenter allows ~1 rps without a key
    }
  }
  setInterval(() => { check().catch(() => {}) }, 30_000)

  return {
    pending: () => watches.length,
    async send(r: ApprovalRequest): Promise<string> {
      const p = r.payload as TonTransferPayload
      const l = transferLinks(p, r.id)
      await d.askOwner(`✍️ Sign in your wallet: ${p.amount} GRAM to @${String(p.to).replace(/^@/, '')}\n${p.address}\nApproved on your glasses. Restu holds no keys; it confirms once the transfer is on-chain.`, l.tonkeeper)
      watches.push({ id: r.id, address: p.address, nano: BigInt(l.nano), comment: l.comment, until: Date.now() + 30 * 60_000 })
      return `waiting for your signature in your own wallet (comment ${l.comment})`
    },
  }
}

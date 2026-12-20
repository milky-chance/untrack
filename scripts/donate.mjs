// Turns donate.json into static HTML (pill under the result + sheet with real QR codes).
// QR codes are generated at build time, so visitors load no QR library or third-party widget.
import { readFileSync } from 'node:fs';
import QRCode from 'qrcode';

const FORMATS = {
  btc: /^(bc1[ac-hj-np-z02-9]{11,71}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/,
  evm: /^0x[0-9a-fA-F]{40}$/,
  sol: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
  trx: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const CUP =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3.5c0 1 1 1 1 2s-1 1-1 2M12 3.5c0 1 1 1 1 2s-1 1-1 2"/></svg>';
const COPY =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';
const CHECK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

export async function donateParts(file = process.env.DONATE_FILE) {
  const cfg = file ? JSON.parse(readFileSync(file, 'utf8')) : { coins: [] };
  const coins = (cfg.coins || []).filter((c) => (c.address || '').trim());
  if (!coins.length) return { pill: '', sheet: '', coins: [] };

  for (const c of coins) {
    c.address = c.address.trim();
    const re = FORMATS[c.id];
    if (re && !re.test(c.address)) {
      throw new Error(`donate.json: "${c.tab}" address does not look like a valid ${c.network} address.`);
    }
    c.qr = await QRCode.toString(c.address, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      color: { dark: '#0a0a0bff', light: '#ffffffff' },
    });
    c.qr = c.qr.replace('<svg ', `<svg class="dn-qr-svg" role="img" aria-label="QR code for the ${esc(c.tab)} address" `);
  }

  const pill = `<div class="support"><p class="support-text">Free, no ads, no tracking.</p><button type="button" class="coffee" id="donate-open">${CUP}Buy me a coffee <span class="crypto">crypto</span></button></div>`;

  const tabs = coins
    .map((c, i) => `<button type="button" role="tab" class="dn-tab" data-coin="${c.id}" aria-selected="${i === 0}">${esc(c.tab)}</button>`)
    .join('');
  const panels = coins
    .map(
      (c, i) => `<div class="dn-panel" data-coin="${c.id}" role="tabpanel"${i === 0 ? '' : ' hidden'}>
        <div class="dn-pay">
          <div class="dn-qr">${c.qr}</div>
          <div class="dn-info">
            <span class="dn-net">${esc(c.network)}</span>
            <div class="dn-accepts">Accepts ${esc(c.accepts)}</div>
            <div class="dn-addr">${esc(c.address)}</div>
          </div>
        </div>
        <button type="button" class="dn-copy" data-addr="${esc(c.address)}">${COPY}<span>Copy address</span></button>
        <p class="dn-warn"><b>${esc(c.warning)}</b> Anything else sent here is lost.</p>
      </div>`,
    )
    .join('\n');

  const sheet = `<dialog class="dn-sheet" id="donate" aria-labelledby="donate-title">
    <div class="dn-grab" aria-hidden="true"></div>
    <div class="dn-head">
      <h2 id="donate-title">${CUP}Buy me a coffee</h2>
      <button type="button" class="dn-close" id="donate-close" aria-label="Close">×</button>
    </div>
    <p class="dn-sub">untrack doesn't show ads or sell your data. Support from the people who use it is what keeps it running. No account needed, and any amount is appreciated. Thank you.</p>
    <div class="dn-tabs" role="tablist" aria-label="Coin">${tabs}</div>
    ${panels}
    <div class="dn-foot"><span>${CHECK}No sign-up</span><span>${CHECK}No payment company in between</span></div>
  </dialog>`;

  return { pill, sheet, coins };
}

import { call, addr, API, KEY_URL, MemecoinApiError } from './lib/client.js';
import { usd, pct, num, short, ago, yes, table } from './lib/format.js';
export { API, KEY_URL, MemecoinApiError };
export const USAGE = 'Usage: memecoin-bundle-checker <mint> [--json] [--exit-code]';

/** Wallets that bought in the coin's launch block, and in the two blocks after. */
export const bundles = (mint, o = {}) => call('/v1/memecoin/token/' + addr(mint, 'mint') + '/bundles', o);

const who = (w) => typeof w === 'string' ? w : w.wallet || w.address || JSON.stringify(w);
const sol = (w) => typeof w === 'object' && w.sol != null ? num(w.sol) + ' SOL' : '';

export function view(d) {
  const out = [
    'Coin:     ' + d.mint, 'Creator:  ' + (d.creator || '-') + (d.creator_bought_sol != null ? '  (bought ' + num(d.creator_bought_sol) + ' SOL)' : ''),
    'Bundled:  ' + (d.bundlers || []).length + ' wallets in the launch block, ' + num(d.bundled_sol) + ' SOL',
    'Next blk: ' + (d.next_block_buyers || []).length + ' wallets',
    (d.bundlers || []).length ? 'Verdict:  BUNDLED' : 'Verdict:  no same-block buyers found',
  ];
  for (const w of d.bundlers || []) out.push('  ' + who(w) + '  ' + sol(w));
  if (d.means) out.push('', d.means);
  if (d.fully_read === false) out.push('(not every transaction could be read yet)');
  return out.join('\n');
}

export async function run(args) {
  if (!args._[0]) throw new Error(USAGE);
  const data = await bundles(args._[0]);
  return { data, text: view(data) };
}

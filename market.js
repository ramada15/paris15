const B = 'https://data.alpaca.markets/v2/stocks/';
const hd = () => ({ 'APCA-API-KEY-ID': process.env.ALPACA_KEY, 'APCA-API-SECRET-KEY': process.env.ALPACA_SECRET });
const get = async u => {
  const r = await fetch(B + u, { headers: hd() });
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 120));
  return r.json();
};
const ago = n => new Date(Date.now() - n * 864e5).toISOString();
const out = (c, b) => ({ statusCode: c, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify(b) });

exports.handler = async e => {
  if (!process.env.ALPACA_KEY || !process.env.ALPACA_SECRET)
    return out(500, { _error: 'مفاتيح Alpaca غير مضافة في Netlify (ALPACA_KEY و ALPACA_SECRET)' });
  const syms = ((e.queryStringParameters || {}).symbols || '').toUpperCase().split(',')
    .map(s => s.trim()).filter(s => /^[A-Z.]{1,6}$/.test(s)).slice(0, 20);
  const res = {};
  await Promise.all(syms.map(async s => {
    try {
      const [d, m, t] = await Promise.all([
        get(`${s}/bars?timeframe=1Day&start=${ago(12)}&feed=iex&limit=10`),
        get(`${s}/bars?timeframe=15Min&start=${ago(4)}&feed=iex&limit=1000`),
        get(`${s}/trades/latest?feed=iex`)
      ]);
      res[s] = { daily: d.bars || [], bars: m.bars || [], price: t.trade ? t.trade.p : null };
    } catch (x) { res[s] = { error: x.message }; }
  }));
  return out(200, res);
};

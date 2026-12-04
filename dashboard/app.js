// Token Radar v6 page: renders the board from window.RADAR (zdata.js), no fetch, no network.
// The compact rows are arrays in this field order: [rank, slug, name, category, chain, tvl,
// change7d, ageDays, implied, size, odds, valueLow, valueHigh, rankLow, rankHigh, capital,
// holdDays, gas, weeklyCost, breakEven, breakEvenHourly, verdict]. The page rebuilds each row's
// farm plan from these numbers with the same builder the model uses, so the page never
// paraphrases the plan: what the detail view shows is what board.json carries.

/** A whole-dollar figure with thousands separators, for the farm steps. */
function fmtUsd(v) {
  return '$' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** A money figure the way the board prints it. */
function fmtMoney(v) {
  if (v >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return '$' + (v / 1e6).toFixed(1) + 'M';
  if (v >= 1e3) return '$' + (v / 1e3).toFixed(0) + 'K';
  return '$' + v.toFixed(0);
}

/** A step as one string: its action, then its cost and time, within 20..600 characters. */
function stepText(text, cost, time) {
  let s = text + ' Cost: ' + cost + '. Time: ' + time + '.';
  if (s.length > 600) s = s.slice(0, 596) + '...';
  if (s.length < 20) s = s + ' Hold the position and check the protocol\'s own page.';
  return s;
}

/** The main farming action for a category, in words a farmer can follow. */
function mainAction(p) {
  const c = (p.category || '').toLowerCase();
  const cap = fmtUsd(p.capital);
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'Lend ' + cap + ' of USDC into ' + p.name + '\'s lending market on ' + p.chain + ' and leave the supply earning.';
  if (c.includes('dex') || c.includes('amm') || c.includes('swap') || c.includes('yield') || c.includes('leveraged')) return 'Add ' + cap + ' of USDC-paired liquidity to ' + p.name + '\'s deepest pool on ' + p.chain + ' and keep the position in range.';
  if (c.includes('bridge')) return 'Bridge ' + cap + ' of USDC onto ' + p.chain + ' through ' + p.name + ' and put the bridged funds to work in its app.';
  if (c.includes('stak') || c.includes('restak')) return 'Stake ' + cap + ' of the chain\'s staking asset through ' + p.name + ' and hold the receipt token.';
  if (c.includes('perpetual') || c.includes('derivative')) return 'Post ' + cap + ' of USDC as margin on ' + p.name + ' and open one small hedged position.';
  if (c.includes('prediction')) return 'Fund ' + cap + ' and take one position in a live market on ' + p.name + '.';
  if (c.includes('rwa')) return 'Mint ' + cap + ' of ' + p.name + '\'s yield-bearing asset on ' + p.chain + ' and hold it.';
  if (c.includes('stable')) return 'Mint or deposit ' + cap + ' through ' + p.name + '\'s stablecoin on ' + p.chain + '.';
  if (c.includes('insurance')) return 'Buy ' + cap + ' of cover from ' + p.name + ' on ' + p.chain + ' and keep the policy active.';
  return 'Deposit ' + cap + ' of USDC into ' + p.name + ' on ' + p.chain + ' and keep the position open.';
}

/** The second qualifying action: a different feature of the same protocol. */
function secondAction(p) {
  const c = (p.category || '').toLowerCase();
  const small = fmtUsd(Math.max(10, Math.round(p.capital / 5)));
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'Borrow ' + small + ' against the supply on ' + p.name + ' and repay it within the week, so the position shows both sides.';
  if (c.includes('dex') || c.includes('amm') || c.includes('swap') || c.includes('yield') || c.includes('leveraged')) return 'Swap ' + small + ' through ' + p.name + '\'s pool on ' + p.chain + ' so the wallet shows trading as well as liquidity.';
  if (c.includes('bridge')) return 'Bridge ' + small + ' back through ' + p.name + ' the following week, so the wallet shows repeated use.';
  if (c.includes('stak') || c.includes('restak')) return 'Restake the rewards ' + p.name + ' pays out instead of withdrawing them, so the stake compounds.';
  if (c.includes('perpetual') || c.includes('derivative')) return 'Close the hedge on ' + p.name + ' and open a fresh one the next week, so the account stays active.';
  if (c.includes('prediction')) return 'Settle one market on ' + p.name + ' and open a second small position, so the account shows more than one outcome.';
  if (c.includes('rwa')) return 'Claim the yield ' + p.name + ' pays on the position and hold it in the same wallet.';
  if (c.includes('stable')) return 'Swap ' + small + ' of the stable asset back to USDC through ' + p.name + ', so the wallet shows both directions.';
  if (c.includes('insurance')) return 'Renew or top up the cover on ' + p.name + ' before it lapses, so the policy stays continuous.';
  return 'Use a second feature of ' + p.name + ' on ' + p.chain + ', such as a vote or a swap, so the wallet shows more than one action.';
}

/**
 * A protocol's farm plan: nine steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chain, TVL, age, implied value, launch odds), never from
 * a hand-written list of names. The economics step states the costed verdict plainly.
 */
function buildFarmSteps(p) {
  const cap = fmtUsd(p.capital);
  const weekly = '$' + p.weeklyCost.toFixed(2);
  const breakEven = fmtUsd(p.breakEven);
  const hourly = '$' + p.breakEvenHourly.toFixed(2);
  const implied = fmtUsd(p.impliedValue);
  const oddsPct = Math.round(p.odds * 100) + '%';
  return [
    stepText('Open a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline', 'under $3 of gas for the first transaction', '5 minutes'),
    stepText(mainAction(p), cap + ' of capital and about $' + p.gas + ' of gas', '15 minutes to set up'),
    stepText(secondAction(p), 'about $' + Math.max(2, Math.round(p.capital / 25)) + ' of gas', '10 minutes'),
    stepText('Make one qualifying action each week — a deposit, a borrow, a swap or a vote — so the wallet stays active in every snapshot', 'about ' + weekly + ' a week', '10 minutes a week'),
    stepText('Hold the position for at least ' + p.holdDays + ' days so the activity is counted in more than one snapshot', 'the ' + cap + ' stays in the position', p.holdDays + ' days'),
    stepText('Farming costs about ' + weekly + ' a week: $' + p.gas + ' of gas twice a week plus the 4% a year the ' + cap + ' would earn in T-bills. Over 12 weeks that is ' + breakEven + ', so the airdrop must be worth at least ' + breakEven + ' — about ' + hourly + ' an hour of your time — to beat doing nothing', breakEven + ' over 12 weeks', '12 weeks'),
    stepText('Before you withdraw, open the protocol\'s own points or rewards page and claim only from the link it publishes', 'nothing to check, and never pay to claim', '10 minutes'),
    stepText('No token is announced for ' + p.name + ': farming is speculative. The model puts its implied value at ' + implied + ' with launch odds ' + oddsPct + ', so the position can end up worth the yield alone — never deposit money you need back', 'nothing to check', '2 minutes to read'),
    stepText('Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it', 'nothing but the log', '5 minutes'),
  ];
}

// The builder is also usable from Node, so the entry's own checks can prove the page shows exactly
// what board.json carries: `node -e "const a=require('./dashboard/app.js'); ..."`.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { buildFarmSteps: buildFarmSteps, fmtUsd: fmtUsd, fmtMoney: fmtMoney };
}

/** One compact row array, decoded into the object the plan builder and the table read. */
function decodeRow(a) {
  return {
    rank: a[0], slug: a[1], name: a[2], category: a[3], chain: a[4], tvl: a[5],
    change: a[6], age: a[7], implied: a[8], size: a[9], odds: a[10],
    low: a[11], high: a[12], rankLow: a[13], rankHigh: a[14],
    capital: a[15], holdDays: a[16], gas: a[17], weeklyCost: a[18],
    breakEven: a[19], breakEvenHourly: a[20], verdict: a[21],
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    const D = window.RADAR;
    const rows = D.rows.map(decodeRow);
    const live = D.live.map(function (l) {
      return { slug: l[0], name: l[1], category: l[2], chain: l[3], tvl: l[4], mcap: l[5], change: l[6] };
    });

    document.getElementById('meta').textContent =
      'Snapshot ' + D.as_of + ' · ' + D.board_size + ' protocols ranked · watchlist ' + D.watchlist_size + ' covered · ' +
      D.early_size + ' early finds below the floor · model ' + D.model_version;

    const sc = D.size_curve;
    const se = D.size_evidence;
    const oe = D.odds_evidence;
    document.getElementById('stats').innerHTML =
      '<div><b>' + D.board_size + '</b><span>ranked</span></div>' +
      '<div><b>' + D.watchlist_size + '/' + D.watchlist_size + '</b><span>watchlist covered</span></div>' +
      '<div><b>' + sc.n_train + '</b><span>traded comps</span></div>' +
      '<div><b>' + sc.slope.toFixed(2) + '</b><span>size-curve slope</span></div>' +
      '<div><b>' + se.five_fold_rmse.toFixed(3) + '</b><span>5-fold log-RMSE</span></div>' +
      '<div><b>' + oe.loo_brier.toFixed(3) + '</b><span>odds Brier (LOO)</span></div>';

    document.getElementById('methodBody').innerHTML =
      '<p><b>Implied value = size value &times; launch odds.</b> The size value comes from a Huber size curve fitted on the snapshot\'s own ' + sc.n_train + ' token-bearing protocols: log(market cap) = ' + sc.intercept.toFixed(3) + ' + ' + sc.slope.toFixed(3) + ' &times; log(TVL), R&sup2; ' + sc.r2.toFixed(3) + '. The launch odds come from a regularised logistic model of whether a protocol records a token, on log TVL, log age and seven-day growth, clamped to [0.30, 0.95]. No protocol name is ever special-cased.</p>' +
      '<table class="ev"><thead><tr><th>Check</th><th>5-fold CV</th><th>Leave-one-out</th><th>Walk-forward</th></tr></thead><tbody>' +
      '<tr><td>Size curve log-RMSE</td><td>' + se.five_fold_rmse.toFixed(3) + '</td><td>' + se.loo_rmse.toFixed(3) + '</td><td>' + se.walk_forward_rmse.toFixed(3) + '</td></tr>' +
      '<tr><td>Size curve Spearman</td><td>' + se.five_fold_spearman.toFixed(3) + '</td><td>' + se.loo_spearman.toFixed(3) + '</td><td>' + se.walk_forward_spearman.toFixed(3) + '</td></tr>' +
      '<tr><td>Size curve miss (typical &times;)</td><td>&times;' + se.five_fold_miss.toFixed(2) + '</td><td>&times;' + se.loo_miss.toFixed(2) + '</td><td>&times;' + se.walk_forward_miss.toFixed(2) + '</td></tr>' +
      '<tr><td>Flat median baseline log-RMSE</td><td>' + se.flat_five_fold_rmse.toFixed(3) + '</td><td>' + se.flat_loo_rmse.toFixed(3) + '</td><td>' + se.flat_walk_forward_rmse.toFixed(3) + '</td></tr>' +
      '</tbody></table>' +
      '<p>Launch odds: leave-one-out Brier ' + oe.loo_brier.toFixed(3) + ' against a base-rate ' + oe.base_brier.toFixed(3) + ', AUC ' + oe.auc.toFixed(3) + '. <b>Forward in time the odds do not beat the base rate</b>, so they are clamped and the size value carries the ranking; the dashboard says so rather than hiding it.</p>' +
      '<p><b>What was tested and dropped:</b> seven-day growth and age inside the size curve, a quadratic TVL term, category dummies and a chain count all failed leave-one-out or walk-forward validation, so the size curve is the TVL line alone. The previous entry (radar-5, OLS with shrunk growth and age terms) measured 5-fold log-RMSE ' + D.previous_fit.five_fold_rmse.toFixed(3) + ', Spearman ' + D.previous_fit.five_fold_spearman.toFixed(3) + ' on the same snapshot: this curve sits at the same ceiling, within noise. What is new is the radar around it — launch odds, costed farm plans, bootstrap uncertainty.</p>' +
      '<p><b>Uncertainty:</b> every implied value carries a P10–P90 band and a rank range from 200 bootstrap refits of the size curve. <b>Farm economics:</b> every plan is costed over 12 weeks at the protocol\'s own gas, with the 4% a year the capital would earn in T-bills counted as a cost, and a break-even airdrop figure. Verdict FARM means the weekly cost is at most $8 and the launch odds at least 55%; WATCH means the weekly cost is at most $14 or the odds at least 45%; anything costlier with lower odds is SKIP.</p>';

    const catSel = document.getElementById('catF');
    const chainSel = document.getElementById('chainF');
    const cats = Array.from(new Set(rows.map(function (r) { return r.category || '—'; }))).sort();
    const chains = Array.from(new Set(rows.map(function (r) { return r.chain; }))).sort();
    cats.forEach(function (c) { const o = document.createElement('option'); o.textContent = c; catSel.appendChild(o); });
    chains.forEach(function (c) { const o = document.createElement('option'); o.textContent = c; chainSel.appendChild(o); });

    function pct(v) {
      if (v === null || v === undefined) return '—';
      return (v > 0 ? '+' : '') + v.toFixed(1) + '%';
    }
    function ageText(a) {
      if (a === null || a === undefined) return '—';
      if (a < 365) return a + 'd';
      return (a / 365).toFixed(1) + 'y';
    }

    function render() {
      const q = document.getElementById('q').value.trim().toLowerCase();
      const cat = catSel.value;
      const chain = chainSel.value;
      const ver = document.getElementById('verF').value;
      const sort = document.getElementById('sortF').value;
      let list = rows.filter(function (r) {
        if (q && (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' + r.chain).toLowerCase().indexOf(q) < 0) return false;
        if (cat && (r.category || '—') !== cat) return false;
        if (chain && r.chain !== chain) return false;
        if (ver && r.verdict !== ver) return false;
        return true;
      });
      const key = { rank: function (r) { return r.rank; }, tvl: function (r) { return -r.tvl; }, odds: function (r) { return -r.odds; }, breakeven: function (r) { return r.breakEven; }, age: function (r) { return -(r.age === null ? -1 : r.age); } }[sort];
      list.sort(function (a, b) { return key(a) - key(b); });
      const tb = document.getElementById('rows');
      tb.innerHTML = list.map(function (r) {
        return '<tr data-slug="' + r.slug + '">' +
          '<td>' + r.rank + '</td>' +
          '<td class="name">' + r.name + '<span>' + r.slug + '</span></td>' +
          '<td>' + (r.category || '—') + '</td>' +
          '<td>' + r.chain + '</td>' +
          '<td class="num">' + fmtMoney(r.tvl) + '</td>' +
          '<td class="num">' + pct(r.change) + '</td>' +
          '<td class="num">' + ageText(r.age) + '</td>' +
          '<td class="num">' + fmtMoney(r.size) + '</td>' +
          '<td class="num">' + Math.round(r.odds * 100) + '%</td>' +
          '<td class="num strong">' + fmtMoney(r.implied) + '</td>' +
          '<td class="num">' + fmtMoney(r.low) + '–' + fmtMoney(r.high) + '</td>' +
          '<td class="num">#' + r.rankLow + '–#' + r.rankHigh + '</td>' +
          '<td><span class="verdict ' + r.verdict.toLowerCase() + '">' + r.verdict + '</span></td>' +
          '</tr>';
      }).join('');
      document.getElementById('count').textContent = list.length + ' of ' + rows.length + ' protocols shown.';
      tb.querySelectorAll('tr').forEach(function (tr) {
        tr.addEventListener('click', function () { showDetail(tr.getAttribute('data-slug')); });
      });
    }

    function showDetail(slug) {
      const r = rows.find(function (x) { return x.slug === slug; });
      if (!r) return;
      const p = {
        name: r.name, category: r.category, chain: r.chain, capital: r.capital,
        holdDays: r.holdDays, gas: r.gas, weeklyCost: r.weeklyCost, breakEven: r.breakEven,
        breakEvenHourly: r.breakEvenHourly, impliedValue: r.implied, odds: r.odds,
      };
      document.getElementById('dName').textContent = '#' + r.rank + ' — ' + r.name;
      document.getElementById('dMeta').textContent =
        (r.category || '—') + ' · ' + r.chain + ' · TVL ' + fmtMoney(r.tvl) + ' · 7d ' + pct(r.change) +
        ' · age ' + ageText(r.age) + ' · size value ' + fmtMoney(r.size) + ' · launch odds ' + Math.round(r.odds * 100) +
        '% · implied ' + fmtMoney(r.implied) + ' · P10–P90 ' + fmtMoney(r.low) + '–' + fmtMoney(r.high) +
        ' · rank range #' + r.rankLow + '–#' + r.rankHigh;
      document.getElementById('dGrid').innerHTML =
        '<div><b>' + fmtMoney(r.implied) + '</b><span>implied value</span></div>' +
        '<div><b>' + Math.round(r.odds * 100) + '%</b><span>launch odds</span></div>' +
        '<div><b>' + fmtUsd(r.capital) + '</b><span>capital to farm</span></div>' +
        '<div><b>$' + r.weeklyCost.toFixed(2) + '/wk</b><span>farming cost</span></div>' +
        '<div><b>' + fmtUsd(r.breakEven) + '</b><span>break-even airdrop</span></div>' +
        '<div><b>$' + r.breakEvenHourly.toFixed(2) + '/h</b><span>break-even hourly</span></div>';
      document.getElementById('dSteps').innerHTML = buildFarmSteps(p).map(function (s) {
        return '<li>' + s + '</li>';
      }).join('');
      const d = document.getElementById('detail');
      d.hidden = false;
      // No scrollIntoView: in the detail-only layout the detail already sits right under the
      // controls, and a forced scroll only moves the header out of a screenshot's frame.
    }

    document.getElementById('liveRows').innerHTML = live.map(function (l) {
      return '<tr><td class="name">' + l.name + '<span>' + l.slug + '</span></td>' +
        '<td>' + (l.category || '—') + '</td><td>' + l.chain + '</td>' +
        '<td class="num">' + fmtMoney(l.tvl) + '</td>' +
        '<td class="num">' + fmtMoney(l.mcap || 0) + '</td>' +
        '<td class="num">' + pct(l.change) + '</td></tr>';
    }).join('');

    document.getElementById('src').textContent = D.source;
    ['q', 'catF', 'chainF', 'verF', 'sortF', 'preOnly'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', render);
    });
    document.getElementById('themeBtn').addEventListener('click', function () {
      document.documentElement.classList.toggle('light');
    });
    render();
    // Deep links for the three screenshots: ?view=detail&slug=… opens one protocol's detail,
    // ?view=filtered&cat=… opens the board filtered to one category, and no parameter shows the
    // board as it loads. The page never scrolls on its own otherwise.
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view === 'detail') {
      const slug = params.get('slug') || (rows.length > 0 ? rows[0].slug : '');
      // A detail link shows the protocol alone: the board and the live table are hidden, so the
      // detail sits near the top and a screenshot of the link shows it, not an empty scroll.
      document.body.classList.add('detail-only');
      if (slug) showDetail(slug);
    } else if (view === 'filtered') {
      const cat = params.get('cat');
      if (cat) {
        catSel.value = cat;
        render();
      }
    }
  });
}

'use strict';
// The same list teaches a perk on the street and previews a build at home.
const pointText = n => n + (n === 1 ? ' point' : ' points');
const feeText = () => respecCost() ? fmtCash(respecCost()) : 'Free';
function perkList(pn) {
  const draft = pn.kind === 'respec', trade = pn.trade || TRADES[0];
  const { build, points } = draft ? draftBuild(pn.picks) : { build: S.perks, points: S.perkPts };
  let h = '<div class="perks"><div class="perkline"><strong>' + pointText(points) + ' left</strong><span>'
    + (draft ? 'Preview · ' + feeText() : 'Respec at your safehouse') + '</span></div>';
  const labels = draft ? TRADES : [...TRADES, 'Earn'];
  h += '<div class="trades">' + labels.map(t => btn(t + (t === 'Earn' ? '' : '<small>' + perkSpent(build, t) + ' spent</small>'), 'trade', t, false, t === trade ? 'primary' : '')).join('') + '</div>';
  if (!draft && S.bonuses) h += row('Mastermind', 'A big job paid a bonus.', btn('Choose', 'bonus', '', false, 'primary'));
  if (trade === 'Earn') {
    h += '<p>Earn one point for each rank, district and set of ten tapes, and one for landing every stunt jump.</p>';
    for (const [key, title, count, goal] of perkGoals()) {
      h += row(title + ' <em>' + Math.min(count, goal) + ' / ' + goal + '</em>', title === 'Gold medals' ? 'Win gold at different landmarks.' : 'Take photos around the county.',
        S.perkGoals.includes(key) ? '<span class="tag own">Earned</span>' : '<span class="tag">+1 point</span>');
    }
    h += row('Safehouse training', 'Buy up to three points at any safehouse you own. ' + (perkPrices[S.trained] ? 'Next one costs ' + fmtCash(perkPrices[S.trained]) + '.' : 'Training complete.'), '<span class="tag">' + S.trained + ' / 3</span>');
    h += '<p>With Mastermind, choose cash or a point after a contact’s big job.</p>';
    return h + '</div>';
  }
  for (const [id, p] of Object.entries(PERKS)) {
    if (p.trade !== trade) continue;
    const lv = build[id], full = lv === p.max, need = needsTrade(build, p);
    const title = p.name + (p.max > 1 ? ' <em>' + dots(lv, p.max) + '</em>' : '');
    const desc = p.desc + (p.max > 1 ? ' per rank.' : '') + (need ? ' <b>Spend ' + pointText(4 - perkSpent(build, trade)) + ' more in ' + trade + ' first.</b>' : '')
      + (id === 'wind' && lv && S.windDay === S.day ? ' Ready again tomorrow.' : '');
    h += row(title, desc, full ? '<span class="tag own">' + (draft ? 'Picked' : 'Learned') + '</span>'
      : btn(pointText(p.cost), draft ? 'pickperk' : 'perk', id, !canLearn(build, points, id), 'primary'));
  }
  return h + '</div>';
}
function perkHomeRows(poi) {
  const fee = respecCost(), cost = perkPrices[S.trained], busy = !perkHome(poi);
  const reason = busy ? 'Finish the job and lose the police first.' : '';
  return row('Perks', pointText(S.perkPts) + ' to spend.', btn('Open', 'status', 'perks'))
    + row('Respec', reason || 'Reassign every point. Preview before you pay. First time free, then $1,000.', btn('Respec · ' + feeText(), 'respec', '', busy || !perkSpent(S.perks) || S.cash < fee))
    + row('Training · ' + S.trained + ' / 3', cost ? reason || 'Buy one perk point. Three purchases per county.' : 'Training complete.', cost ? btn(fmtCash(cost), 'train', '', busy || S.cash < cost) : '');
}
function respecHtml(pn) {
  const { build, points, changed } = draftBuild(pn.picks);
  let h = head('Safehouse · Respec', pn.review ? 'Review your perks' : 'Choose your perks',
    pn.review ? pointText(points) + ' unspent. Your new build replaces the old one.' : 'All points refunded in this preview. Cancel to keep your old perks.');
  h += '<div class="body">';
  if (pn.review) {
    for (const t of TRADES) {
      const summary = Object.entries(PERKS).filter(([id, p]) => p.trade === t && build[id]).map(([id, p]) => p.name + (p.max > 1 ? ' × ' + build[id] : ''));
      h += row(t, summary.join(' · ') || 'None', '<span class="tag">' + pointText(perkSpent(build, t)) + '</span>');
    }
    h += '<p>Max health ' + P.maxHp + ' → ' + (100 + build.tough * 25) + ' · Cash ' + fmtCash(S.cash) + ' → ' + fmtCash(S.cash - respecCost()) + '</p>';
  } else h += perkList(pn);
  return h + '</div><footer class="draftbar">' + btn('Cancel', 'close', '', false, 'ghost')
    + (pn.review ? btn('Edit', 'editperks') + btn('Confirm · ' + feeText(), 'applyperks', '', false, 'primary')
      : btn('Undo', 'undoperk', '', !pn.picks.length) + btn('Review', 'reviewperks', '', !changed, 'primary')) + '</footer>';
}
function perkAction(act, arg, pn) {
  const poi = pn.poi, draft = pn.kind === 'respec', sc = $('panel').querySelector('.body');
  const y = sc?.scrollTop || 0;
  switch (act) {
    case 'trade': pn.trade = arg; break;
    case 'perk': if (!draft) buyPerk(arg); break;
    case 'pickperk': if (draft && draftBuild([...pn.picks, arg])) pn.picks.push(arg); break;
    case 'undoperk': if (draft && pn.picks.length) pn.trade = PERKS[pn.picks.pop()].trade; break;
    case 'reviewperks': case 'editperks': pn.review = act === 'reviewperks'; break;
    case 'applyperks':
      if (draft && pn.review && confirmBuild(poi, pn.picks)) closePanel();
      return;
    case 'train': case 'respec':
      if (pn.kind === 'safehouse' && perkHome(poi)) openPanel(act, poi, null, { picks: [], then: () => openPanel('safehouse', poi) });
      return;
    case 'trainpoint':
      if (pn.kind === 'train' && trainPoint(poi)) closePanel();
      return;
    case 'bonus': openPanel('bonus', null, null, { then: () => openPanel('status', null, 'perks') }); return;
    case 'reward':
      if (pn.kind === 'bonus' && claimBonus(arg)) { closePanel(); toast(arg === 'cash' ? 'Mastermind · +$3,000' : 'Mastermind · +1 perk point'); }
      return;
  }
  renderPanel();
  if (['perk', 'pickperk', 'undoperk'].includes(act)) $('panel').querySelector('.body').scrollTop = y;
  const b = [...$('panel').querySelectorAll('button:not(:disabled)')].find(e => e.dataset.act === act && e.dataset.arg === arg);
  if (b && !IN.touch) b.focus({ preventScroll: true });
}

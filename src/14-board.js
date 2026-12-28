'use strict';
// ---------------------------------------------------------------------------
// A contact's board, in two parts. District path: the one next step towards holding the district (districtStep in
// 12-story.js), with one button. Side jobs: two to choose from (boardPair in 12-jobs.js), and the rest behind a button.
// The user wanted a player to see at a glance what moves the district forward and which job sounds fun (MISSION-PLAN.md).
// ---------------------------------------------------------------------------
// A side job in a few words: what is special about playing it, and what to bring. The full text is under Details.
function jobFeel(o) {
  const D = o.data;
  switch (o.type) {
    case 'courier': return o.calm ? 'Walk or drive at your own pace' : D.variant === 'hot' ? 'Expect a chase, then beat the clock' : D.variant === 'fragile' ? 'Protect fragile cargo and beat the clock' : 'Beat the clock to the drop-off';
    case 'sprint': return 'Bring a car · Checkpoints against the clock';
    case 'fare': return o.calm ? 'Bring a car · A gentle drive, no clock' : 'Bring a car · Drive smoothly and beat the clock';
    case 'rounds': return 'Many stops in any order, against the clock';
    case 'haul': return o.calm ? 'They lend you the car · Bring it in clean, no clock' : 'They lend you the ' + (D.vtype === 'bus' ? 'bus' : 'truck') + ' · Beat the clock' + (D.chase ? ' and expect a chase' : '');
    case 'race': return 'Bring a fast car · Beat three rivals';
    case 'boost': return 'Steal one car and keep it clean';
    case 'smuggle': return 'Take any boat · Beat the clock';
    case 'wreck': return 'Ram or shoot parked cars, against the clock';
    case 'turf': return 'Fight for a block';
    case 'hit': return D.mobile ? 'Stop a moving car' : 'Get past bodyguards';
    case 'convoy': return 'Bring a car · Ambush a guarded van';
    case 'getaway': return 'Bring a car · Expect a chase';
    case 'heist': return 'Hold a room, then expect a chase';
    default: return '';
  }
}
const JOB_GO = { courier: 'Take delivery', sprint: 'Start sprint', fare: 'Take fare', rounds: 'Start rounds', haul: 'Take the load', race: 'Enter race', boost: 'Steal the car', smuggle: 'Fetch the crates', wreck: 'Wreck them', turf: 'Clear the block', hit: 'Take contract', convoy: 'Ambush convoy', getaway: 'Drive getaway', heist: 'Start heist' };
const jobGo = o => (o.calm ? { courier: 'Take errand', fare: 'Take easy ride', haul: 'Deliver the car' }[o.type] : JOB_GO[o.type]) || 'Take job';
// What the job does for you in this district, as it is now: pull never more than is left, and nothing where it no longer counts.
function jobGain(o, d) {
  const s = S.districts[d.id], add = s.owned ? 0 : Math.min(o.inf, 100 - s.inf);
  if (!add) return '';
  const full = s.inf + add >= 100 && !s.big && !o.phone;
  return '+' + add + '% pull' + (full ? ' · <b>' + (d.campaign ? 'Unlocks an optional bonus job' : 'Unlocks the big job') + '</b>' : '');
}
function offerCard(o, d, bonus) {
  const busy = !!G.quest, more = ['+' + o.xp + ' rep', o.own ? firstName(d) + '’s own trade pays ' + Math.round(o.own * 100) + '% extra' : ''].filter(Boolean).join(' · ');
  return '<article class="offer job"><div class="otop"><h3>' + esc(bonus ? o.title : o.label) + (bonus ? ' <span class="chip">Contact bonus</span>' : '') + '</h3><span class="pay">' + fmtCash(o.cash) + '</span></div><div class="obot"><div><p class="feel">' + esc(jobFeel(o)) + (jobRounds(o) ? ' · Pistol and armour on loan' : '') + '</p><span>' + metres(o.travel) + (bonus ? ' · Optional. It does not claim the district' : jobGain(o, d) ? ' · ' + jobGain(o, d) : '') + '</span></div>' + btn(jobGo(o), 'take', bonus ? 'big' : o.id, busy, busy ? '' : 'primary') + '</div>'
    + '<details><summary>Details</summary><p>' + (bonus ? '' : '<b>' + esc(o.title) + '.</b> ') + esc(o.text) + '</p><p>' + esc(more) + '</p></details></article>';
}
// The district path; once the district is yours, a line with what it gives you. During a job it says the step and offers nothing to start, but the
// deed can still be signed.
function pathCard(d, poi) {
  const st = districtStep(d), busy = !!G.quest, who = esc(firstName(d)), name = esc(d.name), s = S.districts[d.id];
  if (st.kind === 'owned') return '<p class="held"><b>You run ' + name + '.</b> ' + esc(DKIND[d.key].perkText) + '</p>';
  let title = '', text = '', go = '', pay = '';
  switch (st.kind) {
    case 'pull': title = 'Build pull · ' + s.inf + '% of 100%'; text = 'Choose any local job. Reach 100% to unlock ' + who + '’s big job.'; break;
    case 'big': { const o = bigOffer(poi); if (!o) return ''; title = 'Complete ' + esc(o.title) + ' to win ' + who + '’s support'; text = esc(o.text); pay = fmtCash(o.cash) + ' · ' + o.xp + ' rep · ' + metres(o.travel); go = btn('Start big job', 'take', 'big', busy, 'primary go'); break; }
    case 'safe': title = 'Buy the safehouse · ' + (st.short ? fmtCash(st.short) + ' short' : fmtCash(st.cost)); text = st.short ? 'It costs ' + fmtCash(st.cost) + '. Any job that pays gets you closer.' : 'You have the money. Then ' + who + ' helps you take ' + name + '.'; if (!st.short) go = btn('Show me the way', 'wayto', d.pois.safehouse[0].id, false, 'primary go'); break;
    case 'ready': title = 'Take ' + name; text = (takeoverWaves(d) === 2 ? 'Two' : 'Three') + ' waves, and the boss comes with the last. We’ll lend you a pistol, ammo and body armour.' + ' Holding it: ' + esc(DKIND[d.key].perkText); pay = fmtCash(takeoverPay(d)) + ' · 300 rep'; go = btn('Launch takeover', 'take', 'takeover', busy, 'primary go'); break;
    case 'story': { const o = storyOffer(d); title = esc(st.title); text = '<b>Required to claim ' + name + '.</b> ' + esc(storyDescription(d)); pay = fmtCash(o.cash) + ' · ' + o.xp + ' rep'; go = btn('Start mission', 'story', '', busy, 'primary go'); break; }
    case 'deed': title = 'Buy the deed · ' + (st.short ? fmtCash(st.short) + ' to go' : fmtCash(st.cost)); text = st.short ? 'The whole district costs ' + fmtCash(st.cost) + '. Earn cash anywhere: no particular job is needed.' : 'The whole district, signed over to you.'; if (!st.short) go = btn('Review deed', 'deed', '', false, 'primary go'); break;
  }
  return '<article class="offer path"><div class="ptop"><span class="eyebrow">District path</span>' + (d.campaign ? '' : takeoverMeter(d)) + '</div><h3>' + title + '</h3><p>' + text + '</p>'
    + (go || pay ? '<div class="obot"><span>' + pay + '</span>' + (busy && st.kind !== 'deed' && st.kind !== 'safe' ? '<span>After the job you are on</span>' : go) + '</div>' : '') + '</article>';
}
function boardHtml(d, poi) {
  const offers = boardOffers(poi), pair = boardPair(poi), st = districtStep(d), bonus = d.campaign ? bigOffer(poi) : null, busy = !!G.quest, all = !!UI.panel.more;
  const card = o => offerCard(o, d), n = offers.length + (bonus ? 1 : 0), shut = !all && (busy || ['big', 'ready', 'story'].includes(st.kind));   // a mission of the path is ready: it comes first, alone
  let h = '<div class="who">' + face(d) + '<p class="story"><b>' + TRUST[trust(d)] + '</b>' + esc(d.campaign ? campaignVoice(d) : storyLine(d)) + '</p></div>';
  if (busy) { const o = missionNow(G.quest); h += '<div class="note onjob"><div><b>' + esc(G.quest.title) + '</b><span>' + esc(o.obj) + '</span></div>' + btn('Back to the job', 'close', '', false, 'primary go') + '</div>'; }
  h += pathCard(d, poi);
  if (!n) h += '<p class="empty">Nothing else right now. There will be more work later today.</p>';
  else if (shut) h += btn('Side jobs (' + n + ')', 'morejobs', '', false, 'more');
  else {
    h += '<div class="sidehead"><span class="eyebrow">Side jobs</span><span>' + (busy ? 'After the job you are on' : 'Choose one') + '</span></div>' + pair.map(card).join('');
    if (all) h += offers.filter(o => !pair.includes(o)).map(card).join('') + (bonus ? offerCard(bonus, d, true) : '');
    else if (n > pair.length) h += btn('More jobs (' + (n - pair.length) + ')', 'morejobs', '', false, 'more');
  }
  if (all) { const next = Object.keys(QT).filter(t => QT[t].rank > S.rank && QT[t].rank < 50).sort((a, b) => QT[a].rank - QT[b].rank)[0]; if (next) h += '<p class="empty">' + esc(QT[next].label) + ' jobs open up at rank ' + QT[next].rank + '.</p>'; }
  if (busy) h += '<p class="leave">' + btn('Walk away from ' + esc(G.quest.title), 'abandon', '', false, 'ghost') + '</p>';
  return h;
}
// The rest of the same board. The focus goes to the first job that was not there before.
function moreJobs() {
  const p = $('panel'), y = p.querySelector('.body').scrollTop, had = new Set([...p.querySelectorAll('[data-act=take]')].map(b => b.dataset.arg));
  UI.panel.more = true; sfx('ui'); renderPanel(); p.querySelector('.body').scrollTop = y;
  const cards = [...p.querySelectorAll('.offer.job')], fresh = cards.find(c => !had.has(c.querySelector('[data-act=take]').dataset.arg)), b = fresh && (fresh.querySelector('button:not(:disabled)') || fresh.querySelector('summary'));
  if (b) { b.focus({ preventScroll: true }); fresh.scrollIntoView({ block: 'nearest' }); }
}

'use strict';
/* ====== EDIT THIS: your roll number ====== */
const ROLL_NUMBER = "YOUR_ROLL_NUMBER_HERE";
/* ========================================= */

const KEY = 'skillswap.state', VERSION = 1, START = 10, HOUR = 3600000, MIN = 60000;
const CATS = ['Programming','Web Development','Artificial Intelligence','Graphic Design','Video Editing','Mathematics','Languages','Music','Photography','Digital Marketing'];
const LEVELS = ['Beginner','Intermediate','Advanced'];
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S, storageOK = true;
const ui = { q:'', cat:'', lvl:'', sort:'', bk:null, draft:[] };

/* ---------- seed ---------- */
function seed() {
  const now = Date.now();
  const members = ['Rahul Sharma','Aman Verma','Priya Singh','Arjun Mehta','Sneha Kapoor'].map((name, i) => ({ id:'M' + (i + 1), name, startCredits:START }));
  const defs = [
    ['Python Fundamentals','M1','Programming','Beginner',60,3,4.6,18],
    ['Logo & Brand Design','M2','Graphic Design','Intermediate',60,3,4.8,22],
    ['React Basics','M3','Web Development','Intermediate',60,4,4.5,11],
    ['Intro to Machine Learning','M4','Artificial Intelligence','Advanced',60,5,4.9,9],
    ['Video Editing with Premiere','M5','Video Editing','Beginner',30,2,4.3,14],
    ['Calculus Crash Course','M3','Mathematics','Intermediate',60,3,4.7,16],
    ['Conversational French','M5','Languages','Beginner',30,1,4.2,8],
    ['Guitar Chords in a Day','M4','Music','Beginner',30,2,4.4,12],
    ['Portrait Photography','M2','Photography','Intermediate',60,4,4.6,10],
    ['SEO Essentials','M1','Digital Marketing','Beginner',30,1,4.1,7],
    ['Data Structures in Java','M4','Programming','Advanced',60,5,4.8,13],
    ['HTML & CSS Layouts','M5','Web Development','Beginner',30,2,4.5,20],
    ['Figma UI Design','M3','Graphic Design','Advanced',60,4,4.7,6]
  ];
  const hrs = [9,11,14,16,18,20];
  const offers = defs.map((d, i) => {
    const m = members.find(x => x.id === d[1]);
    const slots = [];
    for (let k = 0; k < 5; k++) {
      const t = new Date(now); t.setDate(t.getDate() + ((i + k * 3) % 7) + 1); t.setHours(hrs[(i + k) % 6], 0, 0, 0);
      slots.push({ id:`O${i+1}-s${k+1}`, start:t.getTime(), bookingId:null });
    }
    if (i % 4 === 0) { slots.push({ id:`O${i+1}-s6`, start:Math.ceil((now + 90 * MIN) / MIN) * MIN, bookingId:null }); }
    return { id:'O' + (i + 1), title:d[0], mentorId:m.id, mentorName:m.name, category:d[2], level:d[3], duration:d[4], cost:d[5], ratingSum:+(d[6] * d[7]).toFixed(2), ratingCount:d[7], slots };
  });
  // demo booking whose start time already passed, so a mentor can complete it
  const o2 = offers[1], st = Math.floor((now - HOUR) / MIN) * MIN;
  o2.slots.push({ id:'O2-s7', start:st, bookingId:'SS-' + new Date().getFullYear() + '-001' });
  const bid = 'SS-' + new Date().getFullYear() + '-001';
  return {
    version:VERSION, current:'M1', seq:1, tseq:1, reserve:0, members, offers,
    bookings:[{ id:bid, offerId:'O2', slotId:'O2-s7', learnerId:'M1', mentorId:'M2', title:o2.title, mentorName:o2.mentorName, start:st, duration:60, cost:3, status:'Booked', rating:null, refund:null, created:now }],
    ledger:[{ id:'T1', memberId:'M1', type:'Booking', amount:-3, bookingId:bid, date:now, note:o2.title + ' booking' }]
  };
}
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === VERSION && Array.isArray(s.members) && Array.isArray(s.offers) && Array.isArray(s.bookings) && Array.isArray(s.ledger)) return s;
    }
  } catch (e) { storageOK = false; }
  const s = seed(); persist(s); return s;
}
function persist(s = S) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); }
  catch (e) { if (storageOK) { storageOK = false; setTimeout(() => toast('Storage is unavailable. Changes will be lost on refresh.', 'warn'), 0); } }
}

/* ---------- selectors / helpers ---------- */
const me = () => S.members.find(m => m.id === S.current);
const mem = id => S.members.find(m => m.id === id);
const bal = id => mem(id).startCredits + S.ledger.filter(t => t.memberId === id).reduce((a, t) => a + t.amount, 0);
const earned = id => S.ledger.filter(t => t.memberId === id && t.type === 'Earning').reduce((a, t) => a + t.amount, 0);
const spent = id => S.ledger.filter(t => t.memberId === id && t.type === 'Booking').reduce((a, t) => a - t.amount, 0);
const refunded = id => S.ledger.filter(t => t.memberId === id && t.type === 'Refund').reduce((a, t) => a + t.amount, 0);
const held = () => S.bookings.filter(b => b.status === 'Booked').reduce((a, b) => a + b.cost, 0);
const avg = o => o.ratingCount ? o.ratingSum / o.ratingCount : 0;
const openSlots = o => o.slots.filter(s => !s.bookingId && s.start > Date.now()).sort((a, b) => a.start - b.start);
const fmtDate = t => new Date(t).toLocaleDateString(undefined, { weekday:'short', day:'numeric', month:'short' });
const fmtTime = t => new Date(t).toLocaleTimeString(undefined, { hour:'numeric', minute:'2-digit' });
const fmtFull = t => fmtDate(t) + ', ' + fmtTime(t);
const stars = v => { const r = Math.round(v); return '<span class="stars" aria-label="' + v.toFixed(1) + ' out of 5">' + '★'.repeat(r) + '☆'.repeat(5 - r) + '</span> ' + v.toFixed(1); };
const sgn = n => (n > 0 ? '+' : '') + n;
function toast(msg, kind = 'ok') {
  const d = document.createElement('div'); d.className = 'toast ' + (kind === 'ok' ? '' : kind); d.textContent = msg;
  $('#toasts').appendChild(d); setTimeout(() => d.remove(), 4500);
}
function addLedger(memberId, type, amount, bookingId, note) {
  S.ledger.push({ id:'T' + (++S.tseq), memberId, type, amount, bookingId, date:Date.now(), note });
}
function reconciles() {
  const total = S.members.reduce((a, m) => a + bal(m.id), 0) + held() + S.reserve;
  return total === S.members.reduce((a, m) => a + m.startCredits, 0);
}

/* ---------- business rules ---------- */
function validateBooking(o, slot, mid) {
  if (!o || o.mentorId === mid) return 'You cannot book your own skill offer.';
  if (!slot || slot.bookingId) return 'This time slot is no longer available.';
  if (slot.start <= Date.now()) return 'This time slot is in the past and cannot be booked.';
  if (bal(mid) < o.cost) return "You don't have enough credits to book this session.";
  const act = S.bookings.filter(b => b.learnerId === mid && b.status === 'Booked');
  if (act.length >= 3) return 'You have reached the maximum limit of 3 active bookings.';
  const end = slot.start + o.duration * MIN;
  if (act.some(b => slot.start < b.start + b.duration * MIN && b.start < end)) return 'You already have another session scheduled during this time.';
  return null;
}
function book(offerId, slotId) {
  const mid = S.current, o = S.offers.find(x => x.id === offerId), slot = o && o.slots.find(s => s.id === slotId);
  const err = validateBooking(o, slot, mid);
  if (err) return { error:err };
  let id;
  do { id = `SS-${new Date().getFullYear()}-${String(++S.seq).padStart(3, '0')}`; } while (S.bookings.some(b => b.id === id));
  S.bookings.push({ id, offerId:o.id, slotId:slot.id, learnerId:mid, mentorId:o.mentorId, title:o.title, mentorName:o.mentorName, start:slot.start, duration:o.duration, cost:o.cost, status:'Booked', rating:null, refund:null, created:Date.now() });
  slot.bookingId = id;
  addLedger(mid, 'Booking', -o.cost, id, o.title + ' booking');
  persist();
  return { id, o, slot };
}
function refundFor(b, now = Date.now()) { return b.start - now >= 2 * HOUR ? b.cost : Math.floor(b.cost * 0.5); }
function cancel(bid) {
  const b = S.bookings.find(x => x.id === bid);
  if (!b || b.learnerId !== S.current) return { error:'Session not found.' };
  if (b.status !== 'Booked') return { error:'Only sessions with status Booked can be cancelled.' };
  const ref = refundFor(b);
  b.status = 'Cancelled'; b.refund = ref;
  S.reserve += b.cost - ref;
  addLedger(b.learnerId, 'Refund', ref, b.id, 'Refund for ' + b.title);
  const o = S.offers.find(x => x.id === b.offerId), sl = o && o.slots.find(s => s.id === b.slotId);
  if (sl) sl.bookingId = null;
  persist();
  return { ref };
}
function complete(bid) {
  const b = S.bookings.find(x => x.id === bid);
  if (!b || b.mentorId !== S.current) return { error:'Session not found.' };
  if (b.status === 'Cancelled') return { error:'A cancelled session cannot be completed.' };
  if (b.status !== 'Booked') return { error:'This session is already completed.' };
  if (Date.now() < b.start) return { error:'You can complete a session only after its start time.' };
  b.status = 'Completed';
  addLedger(b.mentorId, 'Earning', b.cost, b.id, 'Taught ' + b.title);
  persist();
  return { ok:true };
}
function rate(bid, n) {
  const b = S.bookings.find(x => x.id === bid);
  if (!b || b.learnerId !== S.current) return { error:'Session not found.' };
  if (b.status !== 'Completed') return { error:'You can rate only completed sessions.' };
  if (b.rating !== null) return { error:'You have already rated this session.' };
  if (!(Number.isInteger(n) && n >= 1 && n <= 5)) return { error:'Choose a rating from 1 to 5.' };
  b.rating = n;
  const o = S.offers.find(x => x.id === b.offerId); o.ratingSum += n; o.ratingCount += 1;
  persist();
  return { ok:true };
}
function createOffer(f) {
  const now = Date.now();
  const slots = f.slots.filter(t => t > now);
  if (!f.title.trim() || !CATS.includes(f.category) || !LEVELS.includes(f.level) || ![30, 60].includes(f.duration) || !(f.cost >= 1 && f.cost <= 5 && Number.isInteger(f.cost)) || !slots.length || slots.length !== f.slots.length)
    return { error:'Please complete all required fields and add at least one valid time slot.' };
  const id = 'O' + (Math.max(0, ...S.offers.map(o => +o.id.slice(1))) + 1), m = me();
  S.offers.push({ id, title:f.title.trim(), mentorId:m.id, mentorName:m.name, category:f.category, level:f.level, duration:f.duration, cost:f.cost, ratingSum:0, ratingCount:0, slots:[...new Set(slots)].sort().map((t, i) => ({ id:`${id}-s${i+1}`, start:t, bookingId:null })) });
  persist();
  return { ok:true };
}

/* ---------- modal helpers ---------- */
function showModal(html) { const m = $('#modal'); m.innerHTML = '<div class="box" role="dialog" aria-modal="true">' + html + '</div>'; m.hidden = false; const f = m.querySelector('button'); if (f) f.focus(); }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; ui.bk = null; }
function confirmBox(title, text, yes) {
  return new Promise(res => {
    showModal(`<h2>${esc(title)}</h2><p>${text}</p><div class="row"><button class="btn alt" data-act="no">Keep it</button><button class="btn danger" data-act="yes">${esc(yes)}</button></div>`);
    $('#modal').onclick = e => { const a = e.target.closest('[data-act]'); if (a || e.target.id === 'modal') { $('#modal').onclick = null; closeModal(); res(!!a && a.dataset.act === 'yes'); } };
  });
}

/* ---------- views ---------- */
function offerCard(o) {
  const open = openSlots(o), mine = o.mentorId === S.current;
  const btn = !open.length ? '<span class="full">FULLY BOOKED</span>' : '';
  return `<article class="card offer"><h3>${esc(o.title)}</h3><div class="muted small">by ${esc(o.mentorName)}</div>
  <div class="tags"><span class="tag">${esc(o.category)}</span><span class="tag ${o.level}">${o.level}</span><span class="tag">${o.duration} min</span></div>
  <div>${o.ratingCount ? stars(avg(o)) + ` <span class="muted small">(${o.ratingCount})</span>` : '<span class="muted small">No ratings yet</span>'}</div>
  <div class="small muted">${open.length} slot${open.length === 1 ? '' : 's'} available</div>
  <div class="foot"><span class="cost">${o.cost} cr</span>${btn}<button class="btn sm" data-act="open" data-id="${o.id}" ${!open.length || mine ? 'disabled' : ''} ${mine ? 'title="You cannot book your own offer"' : ''}>${mine ? 'Your offer' : 'Book now'}</button></div></article>`;
}
function vMarket() {
  let list = S.offers.filter(o => {
    const q = ui.q.trim().toLowerCase();
    return (!q || o.title.toLowerCase().includes(q) || o.mentorName.toLowerCase().includes(q)) && (!ui.cat || o.category === ui.cat) && (!ui.lvl || o.level === ui.lvl);
  });
  const sorts = { lo:(a, b) => a.cost - b.cost, hi:(a, b) => b.cost - a.cost, rh:(a, b) => avg(b) - avg(a), rl:(a, b) => avg(a) - avg(b) };
  if (sorts[ui.sort]) list.sort(sorts[ui.sort]);
  const opt = (arr, v) => arr.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  return `<h2>Marketplace</h2><p class="muted">Spend credits to learn. ${S.offers.length} offers from ${S.members.length} mentors.</p>
  <div class="tools card" style="margin:14px 0">
  <input type="search" id="q" placeholder="Search skill or mentor" value="${esc(ui.q)}" aria-label="Search">
  <select id="cat" aria-label="Category"><option value="">All categories</option>${opt(CATS, ui.cat)}</select>
  <select id="lvl" aria-label="Difficulty"><option value="">All levels</option>${opt(LEVELS, ui.lvl)}</select>
  <select id="sort" aria-label="Sort"><option value="">Sort by</option><option value="lo" ${ui.sort === 'lo' ? 'selected' : ''}>Lowest cost</option><option value="hi" ${ui.sort === 'hi' ? 'selected' : ''}>Highest cost</option><option value="rh" ${ui.sort === 'rh' ? 'selected' : ''}>Highest rating</option><option value="rl" ${ui.sort === 'rl' ? 'selected' : ''}>Lowest rating</option></select></div>
  <div id="results">${resultsHTML(list)}</div>`;
}
const resultsHTML = list => list.length ? `<div class="grid g3">${list.map(offerCard).join('')}</div>` : '<div class="empty">No skills match these filters. Clear the search or choose another category.</div>';
function refreshResults() {
  let list = S.offers.filter(o => { const q = ui.q.trim().toLowerCase(); return (!q || o.title.toLowerCase().includes(q) || o.mentorName.toLowerCase().includes(q)) && (!ui.cat || o.category === ui.cat) && (!ui.lvl || o.level === ui.lvl); });
  const sorts = { lo:(a, b) => a.cost - b.cost, hi:(a, b) => b.cost - a.cost, rh:(a, b) => avg(b) - avg(a), rl:(a, b) => avg(a) - avg(b) };
  if (sorts[ui.sort]) list.sort(sorts[ui.sort]);
  $('#results').innerHTML = resultsHTML(list);
}
function vHome() {
  const m = me(), id = m.id;
  const learner = S.bookings.filter(b => b.learnerId === id), teach = S.bookings.filter(b => b.mentorId === id);
  const up = [...learner.map(b => ({ ...b, role:'Learning' })), ...teach.map(b => ({ ...b, role:'Teaching' }))].filter(b => b.status === 'Booked').sort((a, b) => a.start - b.start).slice(0, 5);
  const mentors = {};
  S.offers.forEach(o => { const x = mentors[o.mentorId] || (mentors[o.mentorId] = { n:o.mentorName, s:0, c:0 }); x.s += o.ratingSum; x.c += o.ratingCount; });
  const top = Object.values(mentors).filter(x => x.c).map(x => ({ n:x.n, a:x.s / x.c, c:x.c })).sort((a, b) => b.a - a.a).slice(0, 3);
  const comp = S.bookings.filter(b => b.status === 'Completed').length, act = S.bookings.filter(b => b.status === 'Booked').length;
  const totE = S.ledger.filter(t => t.type === 'Earning').reduce((a, t) => a + t.amount, 0), totS = S.ledger.filter(t => t.type === 'Booking').reduce((a, t) => a - t.amount, 0);
  const st = (n, l) => `<div class="card stat"><b>${n}</b><span>${l}</span></div>`;
  return `<section class="hero"><span class="roll">ROLL NUMBER: ${esc(ROLL_NUMBER)}</span>
  <h1>Teach one hour.<br>Learn one hour.</h1>
  <p>SkillSwap lets students trade what they know for what they want to learn. Earn credits by teaching, spend them on sessions with peers. No money involved.</p>
  <div class="row"><a class="btn" style="background:#fff;color:var(--indigo)" href="#market">Explore skills</a><a class="btn alt" href="#mentor">Offer a skill</a><button class="btn alt" data-act="reset">Reset demo</button></div></section>
  <div class="sec"><h2>${esc(m.name)}</h2><span class="muted small">Your activity</span></div>
  <div class="grid g4">${st(bal(id), 'Available credits')}${st(learner.filter(b => b.status === 'Booked').length, 'Active sessions (learning)')}${st(teach.filter(b => b.status === 'Completed').length, 'Skills taught')}${st(learner.filter(b => b.status === 'Completed').length, 'Skills learned')}</div>
  <div class="sec"><h2>Upcoming sessions</h2></div>
  ${up.length ? `<div class="grid g2">${up.map(b => `<div class="card"><span class="st Booked">${b.role}</span> <b>${esc(b.title)}</b><div class="muted small">${fmtFull(b.start)} · ${b.duration} min · ${b.id}</div></div>`).join('')}</div>` : '<div class="empty">Nothing scheduled. Browse the marketplace to book your first session.</div>'}
  <div class="sec"><h2>Platform</h2><span class="${reconciles() ? 'ok-line' : 'bad-line'} small">${reconciles() ? '✓ Credits reconcile (wallets + held + reserve)' : '✗ Credit mismatch'}</span></div>
  <div class="grid g4">${st(S.members.length, 'Members')}${st(S.offers.length, 'Skill offers')}${st(comp, 'Completed sessions')}${st(act, 'Active sessions')}${st(totE, 'Credits earned')}${st(totS, 'Credits spent')}</div>
  <div class="sec"><h2>Top-rated mentors</h2></div>
  ${top.length ? `<div class="grid g3">${top.map((t, i) => `<div class="card"><b>${i + 1}. ${esc(t.n)}</b><div>${stars(t.a)} <span class="muted small">(${t.c} ratings)</span></div></div>`).join('')}</div>` : '<div class="empty">No ratings yet.</div>'}`;
}
function vWallet() {
  const id = S.current, rows = S.ledger.filter(t => t.memberId === id).sort((a, b) => b.date - a.date);
  const heldMine = S.bookings.filter(b => b.learnerId === id && b.status === 'Booked').reduce((a, b) => a + b.cost, 0);
  const st = (n, l) => `<div class="card stat"><b>${n}</b><span>${l}</span></div>`;
  return `<div class="sec" style="margin-top:0"><h2>Wallet</h2><button class="btn alt sm" data-act="csv">Export CSV</button></div>
  <div class="grid g4">${st(bal(id), 'Current balance')}${st(earned(id), 'Total earned')}${st(spent(id), 'Total spent')}${st(refunded(id), 'Total refunded')}${st(heldMine, 'Held in booked sessions')}</div>
  <p class="${reconciles() ? 'ok-line' : 'bad-line'} small">Balance = ${me().startCredits} starting credits ${sgn(rows.reduce((a, t) => a + t.amount, 0))} from ledger = ${bal(id)}. ${reconciles() ? 'All platform credits reconcile.' : 'Platform mismatch!'}</p>
  <div class="card scroll"><table class="tbl"><thead><tr><th>Date</th><th>Type</th><th>Details</th><th>Booking</th><th>Credits</th></tr></thead><tbody>
  ${rows.map(t => `<tr><td>${fmtFull(t.date)}</td><td>${t.type}</td><td>${esc(t.note || '')}</td><td>${t.bookingId || '-'}</td><td class="${t.amount >= 0 ? 'pos' : 'neg'}">${sgn(t.amount)}</td></tr>`).join('')}
  <tr><td>Start</td><td>Initial credits</td><td>Welcome allocation</td><td>-</td><td class="pos">+${me().startCredits}</td></tr></tbody></table></div>`;
}
function vSessions() {
  const list = S.bookings.filter(b => b.learnerId === S.current).sort((a, b) => a.start - b.start);
  if (!list.length) return '<h2>My sessions</h2><div class="empty" style="margin-top:14px">No sessions yet. Book one from the marketplace.</div>';
  return `<h2>My sessions</h2><div class="card scroll" style="margin-top:14px"><table class="tbl"><thead><tr><th>Booking</th><th>Skill</th><th>Mentor</th><th>Date</th><th>Time</th><th>Length</th><th>Paid</th><th>Status</th><th>Action</th></tr></thead><tbody>
  ${list.map(b => `<tr><td>${b.id}</td><td>${esc(b.title)}</td><td>${esc(b.mentorName)}</td><td>${fmtDate(b.start)}</td><td>${fmtTime(b.start)}</td><td>${b.duration} min</td><td>${b.cost}</td><td><span class="st ${b.status}">${b.status}</span>${b.status === 'Cancelled' ? `<div class="small muted">Refunded ${b.refund}</div>` : ''}</td>
  <td>${b.status === 'Booked' ? `<button class="btn danger sm" data-act="cancel" data-id="${b.id}">Cancel</button>` : b.status === 'Completed' ? (b.rating ? `<span class="stars">${'★'.repeat(b.rating)}${'☆'.repeat(5 - b.rating)}</span>` : `<span>${[1, 2, 3, 4, 5].map(n => `<button class="starbtn" data-act="rate" data-id="${b.id}" data-n="${n}" aria-label="${n} stars">★</button>`).join('')}</span>`) : '-'}</td></tr>`).join('')}</tbody></table></div>`;
}
function vMentor() {
  const mine = S.offers.filter(o => o.mentorId === S.current);
  const bks = S.bookings.filter(b => b.mentorId === S.current).sort((a, b) => a.start - b.start);
  const opt = arr => arr.map(x => `<option>${x}</option>`).join('');
  return `<h2>Mentor desk</h2>
  <div class="card" style="margin-top:14px"><h3>Create a skill offer</h3>
  <form class="f" id="offerForm" novalidate style="margin-top:12px">
   <label class="wide">Skill title<input type="text" id="oTitle" maxlength="60"></label>
   <label>Category<select id="oCat"><option value="">Select…</option>${opt(CATS)}</select></label>
   <label>Difficulty<select id="oLvl">${opt(LEVELS)}</select></label>
   <label>Duration<select id="oDur"><option value="30">30 minutes</option><option value="60">60 minutes</option></select></label>
   <label>Credit cost (1–5)<input type="number" id="oCost" min="1" max="5" value="2"></label>
   <label class="wide">Add a date and time slot<span class="row"><input type="datetime-local" id="oSlot"><button type="button" class="btn alt sm" data-act="addslot">Add slot</button></span></label>
   <div class="wide slotlist" id="drafts">${draftHTML()}</div>
   <div class="wide err" id="oErr"></div>
   <div class="wide"><button class="btn" type="submit">Publish offer</button></div></form></div>
  <div class="sec"><h2>Your offers</h2></div>
  ${mine.length ? `<div class="grid g3">${mine.map(offerCard).join('')}</div>` : '<div class="empty">You have not offered a skill yet.</div>'}
  <div class="sec"><h2>Bookings on your offers</h2></div>
  ${bks.length ? `<div class="card scroll"><table class="tbl"><thead><tr><th>Booking</th><th>Learner</th><th>Skill</th><th>Date</th><th>Time</th><th>Length</th><th>Credits</th><th>Status</th><th></th></tr></thead><tbody>
  ${bks.map(b => `<tr><td>${b.id}</td><td>${esc(mem(b.learnerId).name)}</td><td>${esc(b.title)}</td><td>${fmtDate(b.start)}</td><td>${fmtTime(b.start)}</td><td>${b.duration} min</td><td>${b.cost}</td><td><span class="st ${b.status}">${b.status}</span></td>
  <td>${b.status === 'Booked' ? `<button class="btn ok sm" data-act="complete" data-id="${b.id}">Mark completed</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No bookings yet. Learners will appear here.</div>'}`;
}
const draftHTML = () => ui.draft.length ? ui.draft.map(t => `<span class="slotchip">${fmtFull(t)}<button type="button" data-act="rmslot" data-t="${t}" aria-label="Remove slot">×</button></span>`).join('') : '<span class="muted small">No slots added yet.</span>';

/* ---------- booking modal ---------- */
function bookModal() {
  const o = S.offers.find(x => x.id === ui.bk.offerId), slots = o.slots.slice().sort((a, b) => a.start - b.start), days = {};
  slots.forEach(s => (days[fmtDate(s.start)] = days[fmtDate(s.start)] || []).push(s));
  const sel = ui.bk.slotId;
  showModal(`<h2>${esc(o.title)}</h2><p class="muted">Mentor: <b>${esc(o.mentorName)}</b> · ${esc(o.category)} · ${o.level} · ${o.duration} min · <b>${o.cost} credits</b></p>
  <p class="small">Your balance: <b>${bal(S.current)}</b> credits</p>
  ${Object.entries(days).map(([d, ss]) => `<div class="day">${d}</div>${ss.map(s => { const un = s.bookingId || s.start <= Date.now(); return `<button class="slotbtn ${s.id === sel ? 'sel' : ''}" data-act="pick" data-s="${s.id}" ${un ? 'disabled' : ''}>${fmtTime(s.start)}</button>`; }).join('')}`).join('')}
  <div class="err" id="bkErr" style="margin-top:8px"></div>
  <div class="row"><button class="btn alt" data-act="close">Close</button><button class="btn" data-act="confirmbook" ${sel ? '' : 'disabled'}>Confirm booking</button></div>`);
}

/* ---------- render / events ---------- */
function render() {
  const v = (location.hash.slice(1) || 'home'), view = { home:vHome, market:vMarket, wallet:vWallet, sessions:vSessions, mentor:vMentor }[v] ? v : 'home';
  $('#view').innerHTML = { home:vHome, market:vMarket, wallet:vWallet, sessions:vSessions, mentor:vMentor }[view]();
  document.querySelectorAll('#nav a').forEach(a => { a.classList.toggle('on', a.dataset.v === view); a.toggleAttribute('aria-current', a.dataset.v === view); });
  $('#member').innerHTML = S.members.map(m => `<option value="${m.id}" ${m.id === S.current ? 'selected' : ''}>${esc(m.name)}</option>`).join('');
  $('#topBal').textContent = bal(S.current) + ' credits';
}
function toCSV() {
  const rows = [['Date', 'Type', 'Details', 'Booking', 'Credits'], ['', 'Initial credits', 'Welcome allocation', '', me().startCredits]];
  S.ledger.filter(t => t.memberId === S.current).forEach(t => rows.push([new Date(t.date).toISOString(), t.type, t.note || '', t.bookingId || '', t.amount]));
  const blob = new Blob([rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')], { type:'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'skillswap-wallet.csv'; a.click(); URL.revokeObjectURL(a.href);
}
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el || $('#modal').onclick) return;
  const { act, id } = el.dataset;
  if (act === 'open') { ui.bk = { offerId:id, slotId:null }; bookModal(); }
  else if (act === 'close') closeModal();
  else if (act === 'pick') { ui.bk.slotId = el.dataset.s; bookModal(); }
  else if (act === 'confirmbook') {
    const r = book(ui.bk.offerId, ui.bk.slotId);
    if (r.error) { const sl = S.offers.find(x => x.id === ui.bk.offerId).slots.find(x => x.id === ui.bk.slotId); if (!sl || sl.bookingId || sl.start <= Date.now()) ui.bk.slotId = null; bookModal(); $('#bkErr').textContent = r.error; toast(r.error, 'error'); return; }
    closeModal(); render();
    toast(`Your session has been booked successfully! Booking ID: ${r.id}`);
  }
  else if (act === 'cancel') {
    const b = S.bookings.find(x => x.id === id); if (!b) return;
    const ref = refundFor(b);
    if (!await confirmBox('Cancel this session?', `${esc(b.title)} on ${fmtFull(b.start)}.<br>You will be refunded <b>${ref}</b> of ${b.cost} credits${ref < b.cost ? ' (less than 2 hours before the start, so 50% rounded down)' : ''}.`, 'Cancel session')) return;
    const r = cancel(id); r.error ? toast(r.error, 'error') : toast(`Your session has been cancelled. Refund: ${r.ref} credit${r.ref === 1 ? '' : 's'}.`); render();
  }
  else if (act === 'complete') { const r = complete(id); r.error ? toast(r.error, 'error') : toast('Session completed! Credits have been added to your wallet.'); render(); }
  else if (act === 'rate') { const r = rate(id, +el.dataset.n); r.error ? toast(r.error, 'error') : toast('Thank you! Your rating has been submitted.'); render(); }
  else if (act === 'addslot') {
    const t = new Date($('#oSlot').value).getTime();
    if (!t || isNaN(t)) return ($('#oErr').textContent = 'Pick a date and time first.');
    if (t <= Date.now()) return ($('#oErr').textContent = 'Past time slots are not allowed.');
    if (!ui.draft.includes(t)) ui.draft.push(t);
    ui.draft.sort((a, b) => a - b); $('#oErr').textContent = ''; $('#drafts').innerHTML = draftHTML();
  }
  else if (act === 'rmslot') { ui.draft = ui.draft.filter(t => t !== +el.dataset.t); $('#drafts').innerHTML = draftHTML(); }
  else if (act === 'csv') toCSV();
  else if (act === 'reset') {
    if (await confirmBox('Reset demo?', 'This restores the original members, offers, credits and ledger, and removes all new offers, bookings and ratings.', 'Reset everything')) {
      S = seed(); persist(); ui.draft = []; render(); toast('Demo data restored. Every member has 10 credits.');
    }
  }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'offerForm') return; e.preventDefault();
  const r = createOffer({ title:$('#oTitle').value, category:$('#oCat').value, level:$('#oLvl').value, duration:+$('#oDur').value, cost:Number($('#oCost').value), slots:ui.draft.slice() });
  if (r.error) { $('#oErr').textContent = r.error; toast(r.error, 'error'); return; }
  ui.draft = []; toast('Offer published. It is now visible in the marketplace.'); render();
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; refreshResults(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'cat') { ui.cat = t.value; refreshResults(); }
  else if (t.id === 'lvl') { ui.lvl = t.value; refreshResults(); }
  else if (t.id === 'sort') { ui.sort = t.value; refreshResults(); }
  else if (t.id === 'member') { S.current = t.value; persist(); ui.draft = []; render(); toast('Switched to ' + me().name + '.'); }
});
$('#resetBtn').dataset.act = 'reset';
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden && !$('#modal').onclick) closeModal(); });
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !$('#modal').onclick) closeModal(); });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
window.addEventListener('storage', e => { if (e.key === KEY) { S = load(); render(); } });

S = load();
render();
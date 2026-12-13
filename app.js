/* Level-up Guide. Game data lives in data.js, images in sprites.js. */
(() => {
'use strict';

const MAXES = [40,50,60,70,80,90,100,200,300,400,500,600,700,800,900];
const TIER_FOR = {40:16,50:18,60:20,70:21,80:23,90:24,100:25,200:27,300:28,400:29,500:32,600:34,700:35,800:37,900:39};
const LAIR = [[1,3,4],[2,3,5],[7,4,5],[12,4,6],[22,5,6],[31,5,7],[44,6,7],[67,7,7],[84,7,8]];
const SLOTS = [3,21,41];
const SPELL = [14,26,39,58,76,88];
const EVENTS = [[20,'NectarMerger'],[21,'Seasonal events'],[32,'Sibling Rivalry','if you meet its requirements'],[42,'Dinosnores','if you meet its requirements']];
const DAILY = [[8,'Locked Chest'],[15,'Frozen Minion'],[19,'The Thief'],[28,'The Merchant'],[35,'The Cultist']];
const CHAMPS = [
  {name:'The Peasant',l:5,hp:'100',chest:'Ice Chest',ci:'Ice Chest',feed:'50',from:'Skeletons, Zombies and Mummies',drops:'Ice and poison runes'},
  {name:'The Knight',l:10,hp:'500',chest:'Poison Chest',ci:'Poison Chest',feed:'100',from:'Eye Monsters, Spiders and Werewolves',drops:'Poison runes, sometimes blood'},
  {name:'The Cleric',l:24,hp:'2,500',chest:'Blood Chest',ci:'Blood Chest',feed:'250',from:'Bats, Snakes and Shades',drops:'Blood runes, sometimes moon'},
  {name:'The Paladin',l:32,hp:'7,500',chest:'Moon Chest',ci:'Moon Chest',feed:'500',from:'Banshees, Ghouls and Imps',drops:'Moon runes, sometimes death'},
  {name:'The Rival',l:37,hp:'15,000',chest:'Death Chest',ci:'Death Chest',feed:'1,000',from:'Abominations, Demons and Golden Geese',drops:'Death runes'},
  {name:'The Protector',l:47,hp:'25k to 1b',chest:'Galactic Chest',ci:'Galactic Chest',feed:'2,500',from:'Undead Aliens, Guzzlers and Spirits'},
  {name:'The Mech',l:79,hp:'500k',chest:'Energy Cubes',ci:'Energy Cube L1',feed:'5,000',from:'Cherubs and Unicorns'},
  {name:'The King',tier:30,hp:'5m',chest:'Time Piece',ci:'Time Piece L1',feed:'10,000',from:'Runelings, Holo Crabs or Battle Lobsters'}
].map((c,i) => ({...c, img:'champ'+i}));
/* Devourer level at which the Dietician can block each minion, with its sprite */
const BLOCKABLE = [['Skeleton',15,'Skeleton L1'],['Eye Monster',18,'Eye Monster L1'],['Spider',21,'Spider L1'],['Zombie',24,'Zombie L1'],['Werewolf',27,'Werewolf L1'],['Mummy',30,'Mummy L1'],['Snake',33,'Snake L1'],['Bat',36,'Bat L1'],['Shade',39,'Shade L1'],['Golden Goose',42,'Golden Goose L1'],['Ghoul',45,'Ghoul L1'],['Banshee',48,'Banshee L1'],['Imp',51,'Imp L1'],['Abomination',54,'Abomination L1'],['Demon',57,'Demon L1'],['Undead Alien',60,'Undead Alien L1'],['Guzzler',70,'Guzzler 1'],['Peaceful Spirit',80,'Peaceful Spirit L1'],['Vengeful Spirit',85,'Vengeful Spirit L1'],['Cherub',95,'Cherub A'],['Unicorn',100,'Unicorn'],['Runeling',300,'Runeling Empty']];
const GUIDE_BLOCKS = [[24,['Spider','Eye Monster','Zombie']],[27,['Spider','Werewolf','Eye Monster']],[33,['Spider','Snake','Werewolf']],[36,['Spider','Snake','Bat']],[42,['Spider','Snake','Golden Goose']]];
const LEG_SCRIPT = {1:'Lich',2:'Gorgon',3:'Harpy',4:'Robo Chicken',5:'Reaper',8:'Cyclops',12:'Archdemon',16:'Shield Bot',25:'Soul Stalker',35:'The Cursed',40:'The Colossus',45:'The Infernal'};
const LEG_WOB = {Lich:2,Gorgon:2,Harpy:2,'Robo Chicken':3,Reaper:4,Cyclops:4,Archdemon:4,'Shield Bot':4,'Soul Stalker':6,'The Cursed':7,'The Colossus':7,'The Infernal':7};
const LEG_POOLS = [ /* [up to craving number, pool] */
  [24,['Lich','Gorgon','Harpy','Robo Chicken']],
  [34,['Lich','Gorgon','Harpy','Robo Chicken','Cyclops','Archdemon','Shield Bot']],
  [39,['Gorgon','Harpy','Robo Chicken','Archdemon','Shield Bot']],
  [44,['Lich','Harpy','Robo Chicken','Reaper','Soul Stalker']],
  [49,['Lich','Gorgon','Robo Chicken','Reaper','Cyclops','Shield Bot','Soul Stalker']],
  [Infinity,Object.keys(LEG_WOB)]
];

/* ---------- state ---------- */
const KEY = 'nmlg.state';
const S = {level:1, max:50, bonus:0, blocks:[], tier:1, hideDone:false};
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
let tab = 'overview';
const revealed = new Set();
const opened = new Set();

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-US');
const img = (k, cls='ico') => SPRITES[k] ? `<img class="${cls}" src="${SPRITES[k]}" alt="">` : `<span class="${cls}"></span>`;
const reward = n => {
  if (n <= 200) { const [food,text,icon] = DATA.rewards[n]; return {food,text:text.replace('—»','→'),icon}; }
  const [,text,icon] = DATA.rewards[((n-101)%100)+101]; /* rewards repeat every 100 levels past 100 */
  return {food:10000000 + 500000*(n-100), text, icon};
};
const spoil = l => l > 100 && l > S.level;
const veil = (l, key, html) => spoil(l) && !revealed.has(key)
  ? `<div class="spoil" data-spoil="${key}" tabindex="0" role="button" aria-label="Show spoiler"><div>${html}</div></div>` : html;
const band = l => [...DATA.bands].reverse().find(b => b.lo <= l);
const cravingFood = base => Math.round(base * (1 + S.bonus/100));
const slotsAt = l => SLOTS.filter(s => l >= s).length;
const blockSlots = () => S.max >= 100 ? 5 : 3;
const canBlock = () => S.max >= 60;
const activeBlocks = () => canBlock() ? S.blocks.filter(n => BLOCKABLE.some(b => b[0]===n && b[1] <= S.level)).slice(0, blockSlots()) : [];
const isCreature = (entry, name) => entry.startsWith(name);
const nextOf = list => list.find(x => x > S.level);
const needsRun = l => l > S.max ? `<span class="tag">needs a higher run max</span>` : '';
const devourer = l => 'Devourer ' + (1 + slotsAt(l));
const card = (id, title, body, extra='') => `<article class="card" id="c-${id}"><div class="bar"><h2>${title}</h2>${extra}</div><div class="body">${body}</div></article>`;
const nextBox = html => `<div class="next">${html}</div>`;

/* ---------- what is finished ---------- */
function finished() {
  const L = S.level;
  return {
    lair: L >= 84, forgotten: L >= 95, spell: L >= 88, events: L >= 42,
    daily: L >= 35 && S.max > 40,
    champions: L >= 79 && S.tier >= 30
  };
}

/* ---------- Levels tab cards ---------- */
function rewardsCard() {
  let rows = '';
  for (let n = S.level+1; n <= Math.min(S.level+3, 900); n++) {
    const r = reward(n);
    rows += veil(n, 'r'+n, `<div class="row">${img(r.icon)}<div class="grow"><b class="num">Level ${n}</b> ${needsRun(n)}<br>${r.text}</div><span class="num">${fmt(r.food)}<br><span class="tag">food</span></span></div>`);
  }
  if (S.level >= S.max) rows = `<p class="note">You’ve reached this run’s max. Time to use the Time Machine.</p>` + rows;
  return card('rewards','Level rewards', rows);
}

function cravingsCard() {
  const L = S.level, b = band(L), slots = slotsAt(L);
  if (!b) return card('cravings','Cravings', `<p>Cravings start at level 3.</p>`);
  const food = cravingFood(b.food);
  const toNext = L < S.max ? Math.ceil(reward(L+1).food / food) : null;
  const on = activeBlocks();
  const blockedBy = e => on.find(n => isCreature(e[1], n));
  const pool = b.r.filter(e => !blockedBy(e));
  const entry = (e, right, cls='') => `<div class="row">${img(e[2],'ico sm')}<span class="grow ${cls}">${e[0]}× ${e[1]}</span><span class="tag">${right}</span></div>`;

  let h = `<div class="stats">
    <div class="stat"><small>Slots</small><b>${slots} of 3</b></div>
    <div class="stat"><small>Food each</small><b>${fmt(food)}</b></div>
    <div class="stat"><small>To level ${toNext ? L+1 : 'up'}</small><b>${toNext ? '≈ '+fmt(toNext) : 'maxed'}</b></div></div>`;
  h += `<p class="note">${S.bonus ? `${fmt(b.food)} base plus your ${S.bonus}% bonus.` : 'Base amount. Add your craving bonus at the top.'}${toNext ? ' The count is cravings alone, without other feeding.' : ''}</p>`;
  if (SLOTS[slots]) h += `<p class="note">Next slot at level ${SLOTS[slots]}.</p>`;

  if (canBlock()) {
    const usable = BLOCKABLE.filter(x => x[1] <= L), upcoming = BLOCKABLE.find(x => x[1] > L);
    h += `<h3 class="sub">Your blocks, ${on.length} of ${blockSlots()}</h3>`;
    h += usable.length ? `<div class="chips">${usable.map(([n,,s]) => {
      const p = on.includes(n);
      return `<button type="button" class="chip" data-block="${n}" aria-pressed="${p}" ${!p && on.length >= blockSlots() ? 'disabled' : ''}>${img(s,'ico sm')}${n}</button>`;
    }).join('')}</div>` : `<p class="note">Nothing can be blocked yet.</p>`;
    if (upcoming) h += veil(upcoming[1], 'blk', `<p class="note">Next: ${upcoming[0]} from level ${upcoming[1]}.</p>`);
  }

  if (b.s.length) h += `<h3 class="sub">Scripted, from level ${b.lo}</h3>` + b.s.map(e => entry(e,'certain')).join('');
  if (b.r.length) {
    const odds = pool.length ? (100/pool.length).toFixed(1)+'%' : '';
    h += `<h3 class="sub">Random pool, ${pool.length} possible</h3>` + pool.map(e => entry(e, odds)).join('');
    h += b.r.filter(blockedBy).map(e => entry(e,'blocked','blocked')).join('');
    if (b.s.length) h += `<p class="note">Random cravings begin once the scripted ones are done.</p>`;
  } else h += `<p class="note">No random pool here, only scripted cravings.</p>`;

  const nb = DATA.bands.find(x => x.lo > L);
  if (nb) h += veil(nb.lo, 'nb', nextBox(`Pool changes at <b>level ${nb.lo}</b>, ${fmt(cravingFood(nb.food))} food each.`));
  const info = canBlock() ? `<button type="button" class="info" data-guide aria-label="Guide’s recommended blocks">i</button>` : '';
  return card('cravings','Cravings', h, info);
}

function guideDialog() {
  const L = S.level, b = band(L);
  const current = [...GUIDE_BLOCKS].reverse().find(g => g[0] <= L);
  let h = GUIDE_BLOCKS.map(g => `<div class="row"><b class="num" style="width:62px">${g[0]}${g[0]===42?'+':''}</b><span class="grow">${g[1].join(', ')}</span>${g===current?'<span class="tag">you</span>':''}</div>`).join('');
  if (current && b) {
    const idle = current[1].filter(n => !b.r.some(e => isCreature(e[1], n)));
    if (idle.length) h += `<p class="note">${idle.join(' and ')} ${idle.length>1?'aren’t':'isn’t'} in your random pool at level ${L}, so blocking ${idle.length>1?'them':'it'} changes nothing yet.</p>`;
  }
  $('dlg-title').textContent = 'Recommended blocks';
  $('dlg-body').innerHTML = h + `<p class="note">From the wiki’s General Guide, listed by Devourer level.</p>`;
  $('dlg').showModal();
}

/* nth legendary craving: every 5 levels to 200, every 4 to 400, every 3 to 800, then every 2 */
const legLevel = n => n <= 20 ? 100+5*n : n <= 70 ? 200+4*(n-20) : n <= 202 ? 400+3*(n-70) : 800+2*(n-202);
function legendaryNext(count) {
  const out = [];
  for (let n = 1; n <= 302 && out.length < count; n++) if (legLevel(n) > S.level) out.push(n);
  return out;
}
const legSprite = name => name === 'Shield Bot' ? 'Shield Bot Mana' : name;
function legendaryCard() {
  const rows = legendaryNext(3).map(n => {
    const lv = legLevel(n), s = LEG_SCRIPT[n];
    let body;
    if (s) body = `<div class="row">${img(legSprite(s))}<span class="grow">${s}<br><span class="tag">scripted</span></span><span class="num">${LEG_WOB[s]} Wobulars</span></div>`;
    else {
      const pool = LEG_POOLS.find(p => n <= p[0])[1];
      body = `<p class="note">One of ${pool.length}, ${(100/pool.length).toFixed(1)}% each</p><div class="chips">${pool.map(p => `<span class="chip">${img(legSprite(p),'ico sm')}${p} (${LEG_WOB[p]})</span>`).join('')}</div>`;
    }
    return `<h3 class="sub">Number ${n}, level ${lv} ${needsRun(lv)}</h3>${body}`;
  }).join('');
  const inner = rows + `<p class="note">Needs the Space Rocket. Rewards are Wobulars, and an unfinished scripted craving pushes later ones back.</p>`;
  const full = card('legendary','Legendary cravings', veil(101,'leg',inner));
  return S.max >= 200 ? full
    : `<details class="mini" data-open="d-legendary" ${opened.has('d-legendary')?'open':''} id="fold-legendary"><summary>Legendary cravings<span>from level 105</span></summary>${full}</details>`;
}

function lairCard() {
  const i = LAIR.filter(x => x[0] <= S.level).length - 1, [,w,h] = LAIR[i], nx = LAIR[i+1];
  const grid = (cw,ch,ow,oh) => `<div class="grid" style="grid-template-columns:repeat(${cw},13px)">${Array.from({length:cw*ch},(_,k) => `<i class="${(k%cw)>=ow || Math.floor(k/cw)>=oh ? 'new':''}"></i>`).join('')}</div>`;
  let body = `<div class="lair"><figure>${grid(w,h,w,h)}<b class="num">${w}×${h}</b><br><span class="tag">now, ${w*h} spaces</span></figure>`;
  if (nx) body += `<figure>${grid(nx[1],nx[2],w,h)}<b class="num">${nx[1]}×${nx[2]}</b><br><span class="tag">level ${nx[0]}</span></figure>`;
  body += `</div>`;
  if (nx) body += nextBox(`+${nx[1]*nx[2]-w*h} spaces at <b>level ${nx[0]}</b> ${needsRun(nx[0])}`);
  return card('lair','Lair', body);
}

function forgottenRow(f) {
  const id = 'f-'+f.name;
  return `<details class="row fx" data-open="${id}" ${opened.has(id)?'open':''}><summary>${img(f.icon)}<span class="grow">${f.name}<br><span class="tag">${f.ing.map(x=>x[0]).join(' + ')}</span></span><span class="tag">effect</span></summary><p>${f.fx}</p></details>`;
}
function forgottenCard() {
  const have = DATA.forgotten.filter(f => f.l <= S.level), nl = nextOf([35,45,55,65,75,85,95]);
  let h = '';
  if (nl) h += `<h3 class="sub">Added at level ${nl} ${needsRun(nl)}</h3>` + DATA.forgotten.filter(f => f.l === nl).map(forgottenRow).join('');
  h += `<h3 class="sub">Your pool, ${have.length} of ${DATA.forgotten.length}</h3>` + have.map(forgottenRow).join('');
  h += `<p class="note">Needs the Ancient Tablet, summoned once from a level 3+ Lectern.</p>`;
  return card('forgotten','Forgotten Minions', h);
}

const champOpen = c => c.tier ? S.tier >= c.tier : S.level >= c.l;
const champWhen = c => c.tier ? `Feat tier ${c.tier}` : `Level ${c.l}`;
function champBlock(c) {
  const h = `<div class="row">${img(c.img,'ico big')}<div class="grow"><b class="num">${c.name}</b><br><span class="tag">${champWhen(c)}. Merge ${c.from}</span></div></div>
    <div class="stats"><div class="stat"><small>Health</small><b>${c.hp}</b></div><div class="stat"><small>${c.chest}</small>${img(c.ci,'ico sm mid')}</div><div class="stat"><small>Feed</small><b>${c.feed}</b></div></div>
    ${c.drops ? `<p class="note">${c.drops}</p>` : ''}`;
  return c.tier && !champOpen(c) && !revealed.has('king')
    ? `<div class="spoil" data-spoil="king" tabindex="0" role="button" aria-label="Show spoiler"><div>${h}</div></div>`
    : veil(c.l || 0, c.img, h);
}
const nextChamp = () => CHAMPS.find(c => !champOpen(c));
function championsCard() {
  const have = CHAMPS.filter(champOpen), nx = nextChamp();
  let h = '';
  if (nx) h += `<h3 class="sub">Next ${nx.l ? needsRun(nx.l) : ''}</h3>` + champBlock(nx);
  if (have.length) h += `<h3 class="sub">Unlocked</h3>` + [...have].reverse().map(c => `<details class="mini" data-open="${c.img}" ${opened.has(c.img)?'open':''}><summary>${c.name}<span>${champWhen(c)}</span></summary>${champBlock(c)}</details>`).join('');
  return card('champions','Champions', h);
}

function dailyCard() {
  const rows = DAILY.map(([l,n]) => `<div class="row">${img(n)}<span class="grow">${n}</span><span class="tag">${S.level>=l?'unlocked':'level '+l}</span></div>`).join('')
    + `<div class="row">${img('The Body Snatcher')}<span class="grow">The Body Snatcher</span><span class="tag">${S.max>40?'unlocked':'after Time Machine'}</span></div>`;
  return card('daily','Daily things', rows + `<p class="note">These appear as you merge, with a daily limit on each.</p>`);
}

function spellCard() {
  const nx = nextOf(SPELL);
  const h = `<div class="chips">${SPELL.map((l,i) => `<span class="chip" style="padding:2px 12px;${S.level<l?'opacity:.45':''}">Page ${i+1}, level ${l}</span>`).join('')}</div>`
    + (nx ? nextBox(`Page ${SPELL.indexOf(nx)+1} at <b>level ${nx}</b> ${needsRun(nx)}`) : '');
  return card('spell','Spell book', h);
}

function eventsCard() {
  const h = EVENTS.map(([l,n,c]) => `<div class="row"><span class="grow">${n}${c?`<br><span class="tag">${c}</span>`:''}</span><span class="tag">${S.level>=l?'unlocked':'level '+l}</span></div>`).join('');
  return card('events','Events', h);
}

function renderLevels() {
  const done = finished();
  const cards = [['rewards',rewardsCard],['cravings',cravingsCard],['lair',lairCard],['forgotten',forgottenCard],['champions',championsCard],['spell',spellCard],['daily',dailyCard],['events',eventsCard]];
  if (S.max >= 200) cards.splice(2, 0, ['legendary',legendaryCard]);
  const titles = {lair:'Lair',forgotten:'Forgotten Minions',champions:'Champions',spell:'Spell book',daily:'Daily things',events:'Events'};
  const open = cards.filter(([k]) => !done[k]).map(([,f]) => f()).join('');
  const folded = cards.filter(([k]) => done[k]).map(([k,f]) => `<details class="mini" data-open="d-${k}" ${opened.has('d-'+k)?'open':''} id="fold-${k}"><summary>${titles[k]}<span>all unlocked</span></summary>${f()}</details>`).join('');
  $('levels').innerHTML = open + (S.max < 200 ? legendaryCard() : '') + folded;
}

/* ---------- Overview ---------- */
function tile(go, title, big, small, hide) {
  const inner = `<span class="big">${big}</span><p>${small}</p>`;
  return `<button type="button" class="tile" data-go="${go}"><h3>${title}</h3>${hide ? `<span class="spoil-lite">Spoiler</span>` : inner}</button>`;
}
function renderOverview() {
  const L = S.level, done = finished();
  let h = `<div class="xp" role="img" aria-label="Level ${L} of ${S.max}"><i style="width:${100*L/S.max}%"></i></div>`;

  if (L < S.max) {
    const r = reward(L+1);
    h += `<button type="button" class="card hero" data-go="rewards">${img(devourer(L),'')}<span class="grow"><strong>Level ${L+1}</strong>${spoil(L+1) ? 'Spoiler' : r.text}<br><span class="tag">${fmt(r.food)} food</span></span>${spoil(L+1)?'':img(r.icon)}</button>`;
  } else h += `<button type="button" class="card hero" data-go="rewards">${img(devourer(L),'')}<span class="grow"><strong>Run complete</strong>Time to use the Time Machine.</span></button>`;

  h += `<div class="tiles">`;
  const b = band(L);
  if (b) {
    const f = cravingFood(b.food), n = L < S.max ? Math.ceil(reward(L+1).food/f) : 0, on = activeBlocks();
    h += tile('cravings','Cravings', n ? `≈ ${fmt(n)} to go` : `${slotsAt(L)} slots`, `${fmt(f)} food each, ${slotsAt(L)} slot${slotsAt(L)>1?'s':''}${canBlock()?`, ${on.length} blocked`:''}`);
  } else h += tile('cravings','Cravings','Locked','Start at level 3');

  if (!done.lair) {
    const i = LAIR.filter(x => x[0] <= L).length-1, [,w,ht] = LAIR[i], nx = LAIR[i+1];
    h += tile('lair','Lair',`${w}×${ht}`, `${nx[1]}×${nx[2]} at level ${nx[0]}`);
  }
  if (!done.forgotten) {
    const nl = nextOf([35,45,55,65,75,85,95]), add = DATA.forgotten.filter(f => f.l === nl);
    h += tile('forgotten','Forgotten Minions', add.map(f => img(f.icon,'')).join(''), `${DATA.forgotten.filter(f=>f.l<=L).length} of 21 now. These join at level ${nl}`);
  }
  if (!done.champions) {
    const c = nextChamp();
    h += tile('champions','Next champion', img(c.img,'') + (c.l ? `Lv ${c.l}` : `Tier ${c.tier}`), c.name, (c.tier && !champOpen(c)) || spoil(c.l||0));
  }
  if (!done.daily) {
    const d = DAILY.find(x => x[0] > L);
    h += d ? tile('daily','Daily things', img(d[1],'')+`Lv ${d[0]}`, `${d[1]} is next`)
           : tile('daily','Daily things', img('The Body Snatcher','')+'Later', 'Body Snatcher needs the Time Machine');
  }
  if (!done.spell) {
    const nx = nextOf(SPELL);
    h += tile('spell','Spell book', `Page ${SPELL.indexOf(nx)}`, `Page ${SPELL.indexOf(nx)+1} at level ${nx}`);
  }
  if (!done.events) {
    const e = EVENTS.find(x => x[0] > L);
    h += tile('events','Events', `Lv ${e[0]}`, `${e[1]} unlocks`);
  }
  if (S.max >= 200) {
    const n = legendaryNext(1)[0];
    h += tile('legendary','Legendary cravings', n ? `Lv ${legLevel(n)}` : 'All done', n ? 'Next one' : '', L <= 100);
  }
  const f = DATA.feats[S.tier-1];
  h += tile('feats','Feats', img(f.icon,'')+`Tier ${S.tier}`, `Unlocks ${f.unlock}`, false);
  h += `</div>`;

  const names = {lair:'Lair',forgotten:'Forgotten Minions',champions:'Champions',spell:'Spell book',daily:'Daily things',events:'Events'};
  const all = Object.keys(names).filter(k => done[k]);
  if (all.length) h += `<p class="done-line">All unlocked: ${all.map(k => names[k]).join(', ')}</p>`;
  $('overview').innerHTML = h;
}

/* ---------- Timeline ---------- */
function renderTimeline() {
  const L = S.level;
  let rows = '';
  for (let n = 1; n <= S.max; n++) {
    if (S.hideDone && n < L) continue;
    const r = reward(n), x = [];
    DATA.forgotten.filter(f => f.l === n).forEach(f => x.push(`${img(f.icon,'')}${f.name}`));
    EVENTS.filter(e => e[0] === n).forEach(e => x.push(`${e[1]} unlocks`));
    if (canBlock()) BLOCKABLE.filter(b => b[1] === n).forEach(b => x.push(`${img(b[2],'')}Can block ${b[0]}`));
    const b = DATA.bands.find(b => b.lo === n);
    if (b) x.push(`Cravings ${n===3?'start at':'now give'} ${fmt(cravingFood(b.food))} food`);
    if (n > 100) for (let k = 1; k <= 302; k++) if (legLevel(k) === n) x.push(`Legendary craving ${k}${LEG_SCRIPT[k] ? ': '+LEG_SCRIPT[k] : ''}`);
    const inner = `<div class="grow">${r.text}${n>1?`<br><span class="tag">${fmt(r.food)} food</span>`:''}${x.map(t => `<div class="extra">${t}</div>`).join('')}</div>${img(r.icon,'ico sm')}`;
    rows += `<div class="lv${n<=L?' done':''}${n===L?' here':''}" ${n===L?'id="here" aria-current="step"':''}><span class="n">${n}</span>${veil(n,'t'+n,`<div style="display:flex;gap:8px">${inner}</div>`).replace('class="spoil"','class="spoil grow"')}</div>`;
  }
  $('timeline').innerHTML = `<div class="tl-top"><span><b class="num">Level ${L} of ${S.max}</b><br><span class="tag">${S.max-L} to go</span></span><button type="button" class="btn" data-hide>${S.hideDone?'Show previous':'Hide previous'}</button></div>
    <div class="xp"><i style="width:${100*L/S.max}%"></i></div>${rows}<div class="end">Time Machine: run max ${S.max} reached</div>`;
}
const scrollHere = () => { const el = $('here'); if (el) el.scrollIntoView({block:'start'}); };

/* ---------- Feats ---------- */
function tierCard(t, label) {
  const f = DATA.feats[t-1];
  if (!f) return `<article class="card tier"><div class="body"><p class="note">Tier 39 is the last one.</p></div></article>`;
  const need = TIER_FOR[S.max] < t ? MAXES.find(m => TIER_FOR[m] >= t) : null;
  const select = label === 'Current'
    ? `<select class="jump" data-jump aria-label="Jump to tier">${DATA.feats.map(x => `<option value="${x.n}" ${x.n===t?'selected':''}>Tier ${x.n}</option>`).join('')}</select>` : '';
  return `<article class="card tier${label==='Current'?' cur':''}"><div class="bar">${select || `<h2>Tier ${t}</h2>`}<span>${need ? `needs max ${need}` : label}</span></div>
    <div class="unlock">${img(f.icon,'ico sm')}Unlocks ${f.unlock}</div>
    ${f.tasks.map(([task,ti,rw,ri]) => `<div class="row">${img(ti,'ico sm')}<span class="grow">${task}</span><span class="rw">${img(ri,'ico sm')}${rw}</span></div>`).join('')}</article>`;
}
const chevron = up => `<svg viewBox="0 0 16 10" aria-hidden="true"><path d="${up?'M0 10L8 0l8 10z':'M0 0l8 10 8-10z'}"/></svg>`;
function renderFeats() {
  $('feats').innerHTML = `<button type="button" class="arrow" data-tier="-1" ${S.tier<=1?'disabled':''}>${chevron(true)}Previous tier</button>
    ${tierCard(S.tier,'Current')}${tierCard(S.tier+1,'Next')}
    <button type="button" class="arrow" data-tier="1" ${S.tier>=39?'disabled':''}>Next tier${chevron(false)}</button>`;
  spoilerToast();
}
let toastTimer;
function spoilerToast() {
  if (S.tier + 1 <= 25) return; /* tiers 26+ need a run past level 100 */
  try { if (sessionStorage.getItem('nmlg.warned')) return; sessionStorage.setItem('nmlg.warned','1'); } catch { if (spoilerToast.done) return; }
  spoilerToast.done = true;
  const t = $('toast'); t.textContent = 'Spoiler warning'; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 3000);
}
function setTier(t) { S.tier = Math.min(39, Math.max(1, t)); save(); renderFeats(); }

/* ---------- shell ---------- */
const RENDER = {timeline:renderTimeline, overview:renderOverview, levels:renderLevels, feats:renderFeats};
const render = () => RENDER[tab]();
function show(name) {
  tab = name;
  $('toast').hidden = true;
  for (const v of Object.keys(RENDER)) $(v).hidden = v !== name;
  document.querySelectorAll('#nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === name));
  document.body.classList.toggle('on-feats', name === 'feats');
  render();
  window.scrollTo(0,0);
  if (name === 'timeline') requestAnimationFrame(scrollHere);
}
function jump(id) {
  history.pushState({tab: id==='feats'?'feats':'levels'}, '');
  if (id === 'feats') return show('feats');
  if (finished()[id]) opened.add('d-'+id);
  show('levels');
  const el = $('fold-'+id) || $('c-'+id);
  if (el) requestAnimationFrame(() => { el.scrollIntoView({block:'start'}); el.classList.add('flash'); });
}

function syncInputs() {
  $('lvl').value = S.level; $('max').value = S.max; $('bonus').value = S.bonus;
}
function setLevel(n, typing) {
  S.level = Math.min(S.max, Math.max(1, n));
  save();
  if (!typing) $('lvl').value = S.level;
  render();
}

$('max').innerHTML = MAXES.map(m => `<option value="${m}">${m}</option>`).join('');
S.max = MAXES.includes(+S.max) ? +S.max : 50;
S.level = Math.min(S.max, Math.max(1, parseInt(S.level,10) || 1));
S.tier = Math.min(39, Math.max(1, parseInt(S.tier,10) || 1));
S.bonus = Math.max(0, parseInt(S.bonus,10) || 0);
S.blocks = Array.isArray(S.blocks) ? S.blocks : [];
syncInputs();

$('minus').onclick = () => setLevel(S.level-1);
$('plus').onclick = () => setLevel(S.level+1);
$('lvl').oninput = e => {
  const v = e.target.value.replace(/\D/g,'').slice(0,3); e.target.value = v;
  /* apply only values inside the run, so a half-typed number is left alone */
  if (+v >= 1 && +v <= S.max) setLevel(+v, true);
};
$('lvl').onchange = e => setLevel(parseInt(e.target.value,10) || S.level);
$('bonus').oninput = e => {
  e.target.value = e.target.value.replace(/\D/g,'').slice(0,4);
  S.bonus = +e.target.value || 0; save(); render();
};
for (const id of ['lvl','bonus']) {
  $(id).onfocus = e => e.target.select();
  $(id).onblur = syncInputs;
  $(id).onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
}
$('max').onchange = e => { S.max = +e.target.value; setLevel(S.level); };

$('nav').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  history.replaceState({tab:b.dataset.tab}, '');
  show(b.dataset.tab);
};
window.onpopstate = e => show(e.state?.tab || 'overview');

document.querySelector('main').addEventListener('click', e => {
  const s = e.target.closest('[data-spoil]');
  if (s) { revealed.add(s.dataset.spoil); s.classList.remove('spoil'); s.removeAttribute('data-spoil'); s.removeAttribute('role'); s.removeAttribute('tabindex'); s.removeAttribute('aria-label'); return; }
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.go) jump(t.dataset.go);
  else if (t.dataset.block) {
    const n = t.dataset.block, on = activeBlocks();
    const later = S.blocks.filter(x => !on.includes(x) && x !== n);
    S.blocks = on.includes(n) ? [...on.filter(x => x !== n), ...later] : [...on, n, ...later];
    save(); render();
  }
  else if ('guide' in t.dataset) guideDialog();
  else if ('hide' in t.dataset) { S.hideDone = !S.hideDone; save(); renderTimeline(); window.scrollTo(0,0); if (!S.hideDone) scrollHere(); }
  else if (t.dataset.tier) setTier(S.tier + +t.dataset.tier);
});
document.querySelector('main').addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.spoil) { e.preventDefault(); e.target.click(); }
});
document.querySelector('main').addEventListener('change', e => { if (e.target.matches('[data-jump]')) setTier(+e.target.value); });
/* remember which folds are open across re-renders */
document.addEventListener('toggle', e => {
  const k = e.target.dataset?.open; if (k) e.target.open ? opened.add(k) : opened.delete(k);
}, true);

history.replaceState({tab:'overview'}, '');
show('overview');
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
})();

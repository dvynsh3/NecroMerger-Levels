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
const S = {level:1, max:50, bonus:0, blocks:[], tier:1, floor:1, done:{}, hideDone:false};
let stored = null;
try { stored = JSON.parse(localStorage.getItem(KEY)); Object.assign(S, stored || {}); } catch {}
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
/* Only events stay unlocked after a Time Machine run; everything else follows this run's level.
   "seen" is the highest level ever reached: the previous run's max, or this run's level. */
const seen = () => Math.max(S.level, MAXES[MAXES.indexOf(S.max)-1] || 0);
const spoil = l => l > 100 && l > seen();
const veil = (l, key, html) => spoil(l) && !revealed.has(key)
  ? `<div class="spoil" data-spoil="${key}" tabindex="0" role="button" aria-label="Show spoiler"><div>${html}</div></div>` : html;
const band = l => [...DATA.bands].reverse().find(b => b.lo <= l);
const cravingFood = base => S.bonus ? Math.round(base * S.bonus/100) : base;
const slotsAt = l => SLOTS.filter(s => l >= s).length;
const blockSlots = () => S.max >= 100 ? 5 : 3;
const canBlock = () => S.max >= 60;
const activeBlocks = () => canBlock() ? S.blocks.filter(n => BLOCKABLE.some(b => b[0]===n && b[1] <= S.level)).slice(0, blockSlots()) : [];
const isCreature = (entry, name) => entry.startsWith(name);
const nextOf = list => list.find(x => x > S.level);
const food = n => `<span class="fd">${fmt(n)}<img src="${SPRITES.Food}" alt="food"></span>`;
/* level a feat task asks for, or 0 */
const taskLevel = t => +(t.match(/Reach (?:the )?Devourer level (\d+)/i)?.[1] || 0);
const featFloor = () => DATA.feats.reduce((best,f) => f.tasks.some(t => taskLevel(t[0]) && taskLevel(t[0]) <= S.level) ? f.n : best, 1);
const isDone = (tier, i) => {
  const set = S.done[tier+'-'+i];
  if (set !== undefined) return !!set;
  const need = taskLevel(DATA.feats[tier-1].tasks[i][0]);
  return tier < featFloor() || (need > 0 && need <= S.level);
};
const doneCount = tier => [0,1,2,3].filter(i => isDone(tier,i)).length;
/* follow the tier your level implies when it rises; on a drop, only if you were still sitting on it */
function applyFloor() {
  const f = featFloor();
  if (f > S.floor) S.tier = Math.max(S.tier, f);
  else if (f < S.floor && S.tier === S.floor) S.tier = f;
  S.floor = f;
}
const overMax = l => l > S.max ? ', past this run’s max' : '';
const needsRun = l => l > S.max ? `<span class="tag">needs a higher run max</span>` : '';
const devourer = l => 'Devourer ' + (1 + slotsAt(l));
const card = (id, title, body, extra='') => `<article class="card bone" id="c-${id}"><div class="bar"><h2>${title}</h2>${extra}</div>${body}</article>`;
const nextBox = html => `<div class="next">${html}</div>`;

/* ---------- what is finished ---------- */
function finished() {
  const L = S.level;
  return {
    lair: L >= 84, forgotten: L >= 95, spell: L >= 88, events: seen() >= 42,
    daily: L >= 35 && S.max > 40,
    champions: L >= 79 && S.tier >= 30
  };
}

/* ---------- Levels tab cards ---------- */
function rewardsCard() {
  let rows = '';
  for (let n = S.level+1; n <= Math.min(S.level+5, 900); n++) {
    const r = reward(n);
    rows += veil(n, 'r'+n, `<div class="row">${img(r.icon)}<div class="grow"><b class="lvl">Lvl ${n}</b> ${needsRun(n)}<br>${r.text}</div><span class="num">${food(r.food)}</span></div>`);
  }
  if (S.level >= S.max) rows = `<p class="note">You’ve reached this run’s max. Time to use the Time Machine.</p>` + rows;
  return card('rewards','Level rewards', rows);
}

function cravingsCard() {
  const L = S.level, b = band(L), slots = slotsAt(L);
  if (!b) return card('cravings','Cravings', `<p>Cravings start at level 3.</p>`);
  const cf = cravingFood(b.food);
  const toNext = L < S.max ? Math.ceil(reward(L+1).food / cf) : null;
  const on = activeBlocks();
  const blockedBy = e => on.find(n => isCreature(e[1], n));
  const pool = b.r.filter(e => !blockedBy(e));
  const entry = (e, right, cls='') => `<div class="cell ${cls}">${img(e[2],'ico sm')}<span class="grow">${e[0]}× ${e[1]}</span>${right ? `<span class="tag">${right}</span>` : ''}</div>`;
  const duo = list => `<div class="duo">${list.join('')}</div>`;

  let h = `<div class="stats">
    <div class="stat"><small>Slots</small><b>${slots} of 3</b></div>
    <div class="stat"><small>Each gives</small>${food(cf)}</div>
    <div class="stat"><small>To level ${toNext ? L+1 : 'up'}</small><b>${toNext ? '≈ '+fmt(toNext) : 'maxed'}</b></div></div>`;
  h += `<p class="note">${S.bonus ? `${fmt(b.food)} base, times your ${S.bonus}% bonus.` : 'Base amount. Add your craving bonus at the top.'}${toNext ? ' The count is cravings alone, without other feeding.' : ''}</p>`;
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

  if (b.s.length) h += `<h3 class="sub">Scripted, from level ${b.lo}</h3>` + duo(b.s.map(e => entry(e,'')));
  if (b.r.length) {
    const odds = pool.length ? (100/pool.length).toFixed(1)+'%' : '';
    h += `<h3 class="sub">Random pool, ${pool.length} possible, ${odds} each</h3>` + duo([...pool.map(e => entry(e,'')), ...b.r.filter(blockedBy).map(e => entry(e,'','blocked'))]);
    if (b.s.length) h += `<p class="note">Random cravings begin once the scripted ones are done.</p>`;
  } else h += `<p class="note">No random pool here, only scripted cravings.</p>`;

  const nb = DATA.bands.find(x => x.lo > L);
  if (nb) h += veil(nb.lo, 'nb', nextBox(`Pool changes at <b>level ${nb.lo}</b> ${food(cravingFood(nb.food))} each`));
  const info = canBlock() ? `<button type="button" class="info" data-guide aria-label="Guide’s recommended blocks">i</button>` : '';
  return card('cravings','Cravings', h, info);
}

function guideDialog() {
  const L = S.level, b = band(L);
  const current = [...GUIDE_BLOCKS].reverse().find(g => g[0] <= L);
  let h = GUIDE_BLOCKS.map(g => `<div class="row"><b class="num" style="width:46px">${g[0]}${g[0]===42?'+':''}${g===current?'<br><span class="tag">you</span>':''}</b><span class="grow blk">${g[1].map(n => `<span>${img((BLOCKABLE.find(x => x[0]===n)||[])[2],'ico')}<em>${n}</em></span>`).join('')}</span></div>`).join('');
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

const minion = f => `<button type="button" class="minion" data-minion="${f.name}">${img(f.icon,'')}${f.name}</button>`;
function minionDialog(name) {
  const f = DATA.forgotten.find(x => x.name === name);
  $('dlg-title').textContent = f.name;
  $('dlg-body').innerHTML = `<div class="row">${img(f.icon,'ico big')}<span class="grow">${f.fx}</span></div><h3 class="sub">Merge these</h3><div class="duo">${f.ing.map(x => `<div class="cell">${img(x[1])}<span>${x[0]}</span></div>`).join('')}</div>`;
  $('dlg').showModal();
}
function forgottenCard() {
  const have = DATA.forgotten.filter(f => f.l <= S.level), nl = nextOf([35,45,55,65,75,85,95]);
  let h = '';
  if (nl) h += `<h3 class="sub">Added at level ${nl} ${needsRun(nl)}</h3><div class="minions">${DATA.forgotten.filter(f => f.l === nl).map(minion).join('')}</div>`;
  h += `<h3 class="sub">Your pool, ${have.length} of ${DATA.forgotten.length}</h3><div class="minions">${have.map(minion).join('')}</div>`;
  if (!have.length) h += `<p class="note">None yet in this run.</p>`;
  h += `<p class="note">Tap a minion for its recipe and effect. Needs the Ancient Tablet.</p>`;
  return card('forgotten','Forgotten Minions', h);
}

const champOpen = c => c.tier ? S.tier >= c.tier : S.level >= c.l;
const champWhen = c => c.tier ? `Feat tier ${c.tier}` : `Level ${c.l}`;
function champBlock(c) {
  const h = `<div class="row">${img(c.img,'ico big')}<div class="grow"><b class="num">${c.name}</b><br><span class="tag">${champWhen(c)}. Merge ${c.from}</span></div></div>
    <div class="stats"><div class="stat"><small>Health</small><b>${c.hp}</b></div><div class="stat"><small>Reward</small>${img(c.ci,'ico sm mid')}</div><div class="stat"><small>Feed</small><span class="fd">${c.feed}<img src="${SPRITES.Food}" alt="food"></span></div></div>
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
  const R = S.level;
  const cell = (n, state) => `<div class="cell">${img(n)}<span class="grow">${n.replace('The ','')}<br><span class="tag">${state}</span></span></div>`;
  const cells = DAILY.map(([l,n]) => cell(n, R>=l ? 'unlocked' : 'level '+l)).join('')
    + cell('The Body Snatcher', S.max>40 ? 'unlocked' : 'after Time Machine');
  return card('daily','Daily things', `<div class="duo">${cells}</div><p class="note">These appear as you merge, with a daily limit on each.</p>`);
}

function spellCard() {
  const nx = nextOf(SPELL);
  const h = `<div class="pages">${SPELL.map((l,i) => `<div class="page${S.level<l?' off':''}">${i+1}<small>Lvl ${l}</small></div>`).join('')}</div>`
    + (nx ? `<div class="next">Page ${SPELL.indexOf(nx)+1} at <b>level ${nx}</b> ${needsRun(nx)}</div>` : '');
  return card('spell','Spell book', h);
}

function eventsCard() {
  const h = EVENTS.map(([l,n,c]) => `<div class="row"><span class="grow">${n}${c?`<br><span class="tag">${c}</span>`:''}</span><span class="tag">${seen()>=l?'unlocked':'level '+l}</span></div>`).join('');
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


/* ---------- Runes ---------- */
/* every champion's minion stations: [minion, minion sprite, station, station sprite, station level, resource] */
const ST = {
  'The Peasant': [['Mummy','Mummy L1','Supply Cupboard','Supply Cupboard L1',5,'Slime'],['Zombie','Zombie L1','Grave','Grave L1',5,'Mana']],
  'The Knight': [['Werewolf','Werewolf L2','Altar','Altar L1',2,'Darkness'],['Eye Monster','Eye Monster L1','Supply Cupboard','Supply Cupboard L1',2,'Slime']],
  'The Cleric': [['Bat','Bat L1','Altar','Altar L1',5,'Darkness'],['Shade','Shade L1','Lectern','Lectern L1',2,'Mana']],
  'The Paladin': [['Banshee','Banshee L1','Lectern','Lectern L1',5,'Mana'],['Imp','Imp L1','Portal','Portal L1',3,'Darkness'],['Ghoul','Ghoul L1','Fridge','Fridge L1',3,'Slime']],
  'The Rival': [['Demon','Demon L1','Portal','Portal L1',5,'Darkness'],['Abomination','Abomination L1','Fridge','Fridge L1',5,'Slime']],
  'The Protector': [['Undead Alien','Undead Alien L1','Crashed Saucer','Crashed Saucer All L1',3,'Variable'],['Guzzler','Guzzler 1','Crashed Saucer','Crashed Saucer All L1',5,'Variable']],
  'The Mech': [['Cherub','Cherub A','Prism','Prism L1 Ice',1,'Variable'],['Unicorn','Unicorn','Prism','Prism L1 Ice',2,'Variable']],
  'The King': [['Runeling','Runeling Empty','Meteor','Meteor L1 All',2,'Variable'],['Holo Crab','Holo Crab L5','2D Printer','2D Printer L1 Darkness Mana',1,'Variable'],['Battle Lobster','Battle Lobster Charged','2D Printer','2D Printer L1 Darkness Mana',2,'Variable']]
};
/* [card title, icon, champions in order: the one whose chest drops it directly first] */
const RUNES = [
  ['Ice runes','Ice Runes L1',['The Peasant']],
  ['Poison runes','Poison Runes L2',['The Knight','The Peasant']],
  ['Blood runes','Blood Runes L2',['The Cleric','The Knight']],
  ['Moon runes','Moon Runes L2',['The Paladin','The Cleric']],
  ['Death runes','Death Runes L2',['The Rival','The Paladin']],
  ['Astral coins','Astro Coin L1',['The Protector']],
  ['Energy cubes','Energy Cube L1',['The Mech','The Protector']],
  ['Time pieces','Time Piece L1',['The King']]
];
function runeStations(champs) {
  const all = champs.flatMap((c,ci) => ST[c].map((r,ri) => ({c, ci, ri, r})));
  const rows = [];
  for (const res of ['Darkness','Slime','Mana']) {              // one station per resource: the direct champion's if it has one, else the lowest level
    const cand = all.filter(x => x.r[5] === res);
    const direct = cand.filter(x => x.ci === 0), pool = direct.length ? direct : cand;
    const best = pool.reduce((a,b) => !a || b.r[4] < a.r[4] ? b : a, null);
    if (best) rows.push(best);
  }
  const seen = new Set();
  for (const x of all.filter(x => x.r[5] === 'Variable')) {      // one row per station, the lowest level
    if (seen.has(x.r[2])) continue; seen.add(x.r[2]);
    const same = all.filter(y => y.ci === x.ci && y.r[2] === x.r[2] && y.r[5] === 'Variable');
    rows.push(same.reduce((a,b) => b.r[4] < a.r[4] ? b : a));
  }
  return rows.sort((a,b) => a.ci - b.ci || a.ri - b.ri);          // champion order, then the order in each champion's own list
}
const RES = r => r === 'Variable' ? ['Darkness','Slime','Mana'] : [r];
function renderRunes() {
  const byName = Object.fromEntries(CHAMPS.map(c => [c.name, c]));
  $('runes').innerHTML = championsCard() + RUNES.map(([title, icon, champs]) => {
    const chips = champs.map(n => { const c = byName[n], open = champOpen(c);
      return `<span class="chip${open?'':' off'}">${img(c.img,'')}<span>${n.replace('The ','')}${open?'':`<br><small>${c.l ? 'at Lvl '+c.l : 'Tier '+c.tier}</small>`}</span></span>`; }).join('');
    const rows = runeStations(champs).map(({c, r}) => {
      const open = champOpen(byName[c]);
      return `<div class="srow${open?'':' off'}">${img(r[3],'')}${img(r[1],'')}<span class="grow"><b class="num">Lvl ${r[4]} ${r[2]}</b><br><span class="tag">for ${r[0]}</span></span><span class="res" title="${r[5]}">${RES(r[5]).map(k => img(k,'')).join('')}</span></div>`;
    }).join('');
    let body = `<div class="chips">${chips}</div><div class="stations">${rows}</div>`;
    const king = champs.includes('The King') && !champOpen(byName['The King']) && !revealed.has('king');
    if (king) body = `<div class="spoil" data-spoil="king" tabindex="0" role="button" aria-label="Show spoiler"><div>${body}</div></div>`;
    return card('rune-'+title.split(' ')[0].toLowerCase(), `${img(icon,'ico')} ${title}`, body);
  }).join('');
}

/* ---------- Overview ---------- */
function tile(go, title, big, small, hide, cls='') {
  return `<button type="button" class="tile bone" data-go="${go}"><h3>${title}</h3>${hide ? `<span class="big">Spoiler</span>` : `<span class="big ${cls}">${big}</span><p>${small}</p>`}</button>`;
}
function miniLair(w,h,nw,nh) {
  return `<span class="grid" style="grid-template-columns:repeat(${nw},7px);gap:1px">${Array.from({length:nw*nh},(_,k) => `<i class="${(k%nw)>=w || Math.floor(k/nw)>=h ? 'new':''}" style="width:7px;height:7px"></i>`).join('')}</span>`;
}
function renderOverview() {
  const L = S.level, done = finished();
  const xp = `<div class="xp" role="img" aria-label="Level ${L} of ${S.max}"><i style="width:${100*L/S.max}%"></i><span>Level ${L} of ${S.max}</span></div>`;
  let h = `<button type="button" class="hero bone" data-go="rewards"><span class="hero-top">${img(devourer(L),'dev')}`;
  if (L < S.max) {
    const r = reward(L+1);
    h += `<span class="grow" style="flex:1;min-width:0"><strong>Next lvl ${L+1}</strong><span class="what">${spoil(L+1) ? 'Spoiler' : r.text}</span>${food(r.food)}</span>${spoil(L+1)?'':img(r.icon)}`;
  } else h += `<span><strong>Run complete</strong><span class="what">Time to use the Time Machine.</span></span>`;
  h += `</span>${xp}`;
  const later = [L+2, L+3].filter(n => n <= S.max);
  if (later.length) h += `<span class="after">${later.map(n => spoil(n) ? `<span>Spoiler</span>` : `<span><b class="lvl">Lvl ${n}</b>${img(reward(n).icon,'ico sm')}${food(reward(n).food)}</span>`).join('')}</span>`;
  h += `</button>`;

  const b = band(L);
  if (b) {
    const f = cravingFood(b.food), n = L < S.max ? Math.ceil(reward(L+1).food/f) : 0, on = activeBlocks();
    const uniq = list => { const got = new Set(); return list.filter(e => !got.has(e[1]) && got.add(e[1])); };
    const sc = uniq(b.s), rest = uniq(b.r.filter(e => !on.some(x => isCreature(e[1],x))));
    const group = (cls, name, list) => list.length ? `<span class="group ${cls}"><span class="gname">${name}</span><span class="pool">${list.map(e => `<span title="${e[0]}× ${e[1]}">${img(e[2],'')}<em>${e[0]}</em></span>`).join('')}</span></span>` : '';
    h += `<button type="button" class="bone tile cravetile" data-go="cravings"><h3>Cravings, ${slotsAt(L)} slot${slotsAt(L)>1?'s':''}, ${S.bonus ? S.bonus + '%' : '???'} bonus</h3>
      <span class="crave-line">${food(f)}<span>${n ? `≈ ${fmt(n)} to level up` : 'run complete'}</span></span>
      <span class="split${sc.length && rest.length ? ' two' : ''}">${group('scripted', 'Scripted', sc)}${group('rest', sc.length ? 'Other cravings' : 'Random cravings', rest)}</span></button>`;
  } else h += `<button type="button" class="bone tile" data-go="cravings"><h3>Cravings</h3><p>Start at level 3</p></button>`;

  const tiles = [];
  const ARR = '<svg class="arr" viewBox="0 0 10 7" aria-hidden="true"><path d="M0 0h2v1h1v1h1v1h1v1H4v1H3v1H2v1H0V6h1V5h1V4h1V3H2V2H1V1H0zM5 0h2v1h1v1h1v1h1v1H9v1H8v1H7v1H5V6h1V5h1V4h1V3H7V2H6V1H5z"/></svg>';
  if (!done.lair) {
    const i = LAIR.filter(x => x[0] <= L).length-1, [,w,ht] = LAIR[i], nx = LAIR[i+1];
    const cur = i ? img('Rewards Lair Expansion '+i,'') : `<span class="nada">${w}×${ht}</span>`;
    tiles.push(tile('lair','Lair', `<span class="pair">${cur}${ARR}${img('Rewards Lair Expansion '+(i+1),'')}</span>`, `${w}×${ht} to ${nx[1]}×${nx[2]} at level ${nx[0]}`));
  }
  if (!done.forgotten) {
    const nl = nextOf([35,45,55,65,75,85,95]), add = DATA.forgotten.filter(f => f.l === nl);
    const lastL = Math.max(...DATA.forgotten.filter(f => f.l <= S.level).map(f => f.l)), prev = DATA.forgotten.filter(f => f.l === lastL);
    const have = DATA.forgotten.filter(f => f.l <= S.level).length;
    const grp = list => {
      if (list.length === 5) {            // 2×2 with the Vampire in the middle, overlapping the top pair and overlapped by the bottom pair
        const vamp = list.find(f => f.name === 'Vampire'), o = list.filter(f => f !== vamp);
        return `<span class="mini2 m5">${[o[0], o[1], vamp, o[2], o[3]].map(f => img(f.icon,'')).join('')}</span>`;
      }
      return `<span class="mini2">${list.map(f => img(f.icon,'')).join('')}</span>`;
    };
    tiles.push(tile('forgotten','Forgotten Minions', `<span class="pair">${grp(prev)}${ARR}${grp(add)}</span>`, `${have} to ${have+add.length} of 21 at level ${nl}${overMax(nl)}`));
  }
  if (!done.champions) {
    const c = nextChamp();
    tiles.push(tile('champions','Next champion', img(c.img,'') + (c.l ? `at Lvl ${c.l}` : `Tier ${c.tier}`), c.name + overMax(c.l||0), (c.tier && !champOpen(c)) || spoil(c.l||0)));
  }
  if (!done.daily) {
    const d = DAILY.find(x => x[0] > S.level);
    tiles.push(d ? tile('daily','Daily things', img(d[1],'')+`Lvl ${d[0]}`, `${d[1]} is next`)
           : tile('daily','Daily things', img('The Body Snatcher','')+'Later', 'Body Snatcher needs the Time Machine'));
  }
  if (!done.spell) {
    const nx = nextOf(SPELL), p = SPELL.indexOf(nx);
    tiles.push(tile('spell','Spell book', `<span class="pair">${p ? img('Spell Page '+p,'') + ARR : ''}${img('Spell Page '+(p+1),'')}</span>`, `${p ? 'Page ' + p + ' to ' + (p+1) : 'Page 1'} at level ${nx}${overMax(nx)}`));
  }
  if (!done.events) {
    const e = EVENTS.find(x => x[0] > seen());
    tiles.push(tile('events','Events', `Lvl ${e[0]}`, `${e[1]} unlocks`));
  }
  if (S.max >= 200) {
    const n = legendaryNext(1)[0];
    tiles.push(tile('legendary','Legendary cravings', n ? `Lvl ${legLevel(n)}` : 'All done', n ? 'Next one' : '', n && spoil(legLevel(n))));
  }
  const f = DATA.feats[S.tier-1];
  const featsBar = `<button type="button" class="bone tile featbar" data-go="feats"><h3>Tier ${S.tier} Feats (${doneCount(S.tier)}/4)</h3><span class="fu">Unlocks ${f.unlock}${img(f.icon,'')}</span></button>`;
  const slim = t => t.replace('class="bone tile ', 'class="bone tile strip ').replace('class="tile ', 'class="tile strip ');
  /* late in the game little is left to unlock: slim strips, and cravings get the space */
  const sparse = tiles.length <= 1;
  $('overview').classList.toggle('sparse', sparse);
  if (sparse) h += tiles.map(slim).join('');
  else {
    const last = tiles.length % 2 ? slim(tiles.pop()) : '';
    h += `<div class="tiles">${tiles.join('')}</div>${last}`;
  }
  h += featsBar;
  $('overview').innerHTML = h;
}

/* ---------- Timeline ---------- */
function renderTimeline() {
  const L = S.level;
  let rows = '';
  for (let n = 1; n <= S.max; n++) {
    if (S.hideDone && n < L) continue;
    const r = reward(n), x = [];
    const yours = n > L && n <= seen() ? ', already yours' : '';
    DATA.forgotten.filter(f => f.l === n).forEach(f => x.push(`${img(f.icon,'')}${f.name}`));
    EVENTS.filter(e => e[0] === n).forEach(e => x.push(`${e[1]} unlocks${yours}`));
    if (canBlock()) BLOCKABLE.filter(b => b[1] === n).forEach(b => x.push(`${img(b[2],'')}Can block ${b[0]}`));
    const b = DATA.bands.find(b => b.lo === n);
    if (b) x.push(`Cravings ${n===3?'start at':'now give'} ${food(cravingFood(b.food))}`);
    if (n > 100) for (let k = 1; k <= 302; k++) if (legLevel(k) === n) x.push(`Legendary craving ${k}${LEG_SCRIPT[k] ? ': '+LEG_SCRIPT[k] : ''}`);
    const inner = `<div class="grow">${r.text}${n>1?`<br><span class="need">${food(r.food)}</span>`:''}${x.map(t => `<div class="extra">${t}</div>`).join('')}</div>${img(r.icon,'ico')}`;
    rows += `<div class="lv${n<=L?' done':''}${n===L+1?' here':''}" ${n===L+1?'id="here" aria-current="step"':n===L?'id="cur"':''}><span class="n">${n}</span>${veil(n,'t'+n,`<div class="lvrow">${inner}</div>`).replace('class="spoil"','class="spoil grow"')}</div>`;
  }
  $('timeline').innerHTML = `<div class="tl-top"><span><b class="num">Level ${L} of ${S.max}</b><br><span class="tag">${S.max-L} to go</span></span><button type="button" class="btn" data-hide>${S.hideDone?'Show previous':'Hide previous'}</button></div>
    ${rows}<div class="end">Time Machine: run max ${S.max} reached</div>`;
}
const scrollHere = () => { const el = $('cur') || $('here'); if (el) el.scrollIntoView({block:'start'}); };

/* ---------- Feats ---------- */
function tierCard(t, current) {
  const f = DATA.feats[t-1];
  if (!f) return `<article class="tier"><div class="rod"><h2>The end</h2></div><div class="paper"><p class="unlock">Tier 39 is the last one.</p></div></article>`;
  const need = TIER_FOR[S.max] < t ? MAXES.find(m => TIER_FOR[m] >= t) : null;
  const complete = doneCount(t) === 4;
  const prize = `<span class="prize"><small>${complete ? 'Unlocked' : 'Tier reward'}</small><b>${f.unlock.replace(/^the /,'')}</b></span>`;
  const move = complete && current && t < 39 ? `<button type="button" data-tier="1">Go to tier ${t+1}</button>` : '';
  const unlock = `<div class="unlock${complete ? ' got' : ''}">${img(f.icon,'')}${prize}${move}</div>`;
  return `<article class="tier"><div class="rod"><h2>Tier ${t}</h2><span>${need ? `max ${need}` : `${doneCount(t)}/4`}</span></div>
    <div class="paper">${unlock}<div class="tasks">${f.tasks.map(([task,ti,rw,ri],i) =>
      `<button type="button" class="task" data-task="${t}-${i}" aria-pressed="${isDone(t,i)}"><span class="art">${img(ti,'')}</span><span class="what"><span class="name">${task.replace(/\.$/,'')}</span><span class="rw">${img(ri,'')}${rw}</span></span><span class="tick" aria-hidden="true"><svg viewBox="0 0 9 7"><path d="M0 3h2v1h1v1h1V4h1V3h1V2h1V1h1V0h1v2H8v1H7v1H6v1H5v1H4v1H3V6H2V5H1V4H0z"/></svg></span></button>`).join('')}</div></div></article>`;
}
const chevron = up => `<svg viewBox="0 0 16 10" aria-hidden="true"><path d="${up?'M0 10L8 0l8 10z':'M0 0l8 10 8-10z'}"/></svg>`;
function renderFeats() {
  $('feats').innerHTML = `${tierCard(S.tier,true)}${tierCard(S.tier+1,false)}
    <div class="pager">
      <button type="button" data-tier="-1" ${S.tier<=1?'disabled':''}>${chevron(true)}Previous</button>
      <select class="jump" data-jump aria-label="Jump to tier">${DATA.feats.map(x => `<option value="${x.n}" ${x.n===S.tier?'selected':''}>Tier ${x.n}</option>`).join('')}</select>
      <button type="button" data-tier="1" ${S.tier>=39?'disabled':''}>Next${chevron(false)}</button>
    </div>`;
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
const RENDER = {timeline:renderTimeline, runes:renderRunes, overview:renderOverview, levels:renderLevels, feats:renderFeats};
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
  $('lvl').value = 'Lvl ' + S.level; $('max').value = S.max; $('bonus').value = 'Cravings: ' + (S.bonus ? S.bonus + '%' : '???');
}
function setLevel(n, typing) {
  S.level = Math.min(S.max, Math.max(1, n));
  applyFloor(); save();
  if (!typing) $('lvl').value = document.activeElement === $('lvl') ? S.level : 'Lvl ' + S.level;
  render();
}

$('max').innerHTML = MAXES.map(m => `<option value="${m}">Max lvl ${m}</option>`).join('');
S.max = MAXES.includes(+S.max) ? +S.max : 50;
S.level = Math.min(S.max, Math.max(1, parseInt(S.level,10) || 1));
S.tier = Math.min(39, Math.max(1, parseInt(S.tier,10) || 1));
S.bonus = Math.max(0, parseInt(S.bonus,10) || 0);
S.blocks = Array.isArray(S.blocks) ? S.blocks : [];
S.floor = Math.max(1, parseInt(S.floor,10) || 1);
S.done = S.done && typeof S.done === 'object' ? S.done : {};
if (stored && stored.v !== 3) S.tier = S.floor = featFloor();
S.v = 3;
applyFloor(); save(); syncInputs();
document.querySelectorAll('[data-sprite]').forEach(i => i.src = SPRITES[i.dataset.sprite]);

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
  $(id).onfocus = e => { const t = e.target; t.value = id === 'lvl' ? S.level : (S.bonus || ''); setTimeout(() => t.select(), 0); };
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
  else if (t.dataset.minion) minionDialog(t.dataset.minion);
  else if (t.dataset.task) {
    const [tier,i] = t.dataset.task.split('-').map(Number);
    S.done[t.dataset.task] = isDone(tier,i) ? 0 : 1; save(); renderFeats();
    document.querySelector(`[data-task="${tier}-${i}"]`)?.focus({preventScroll:true});
  }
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

// keep the layout height fixed while the on-screen keyboard is open
(function () {
  const set = () => { const a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && window.__appH) return; window.__appH = innerHeight; document.documentElement.style.setProperty('--appH', innerHeight + 'px'); };
  set(); addEventListener('resize', set); addEventListener('orientationchange', () => { window.__appH = 0; setTimeout(set, 300); });
})();

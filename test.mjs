import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{onDay,openState,beachDay,weekday,asOption,nextQuestion,surprise,dogBan,miles}from'./logic.js';
const J=n=>JSON.parse(readFileSync(new URL(`data/${n}.json`,import.meta.url))),ev=J('events'),wk=J('weekly'),pl=J('places'),ve=J('venues');
for(const e of ev){assert.match(e.date,/^\d{4}-\d\d-\d\d$/,e.title);assert.match(e.start,/^\d\d:\d\d$/,e.title);assert.match(e.url,/^https:/,e.title);if(e.venue)assert(ve[e.venue],e.venue)}
for(const w of wk)assert(ve[w.venue],w.venue);
for(const p of pl){assert(p.at,p.name);assert.match(p.url,/^https:/);if(p.hours)for(let d=0;d<7;d++)assert(Array.isArray(p.hours[d]),p.name+d)}
const d=pl.find(p=>p.name=='DalBam Moon Night');assert(d.favorite);
assert.equal(openState(d,'2026-12-14',20).state,'closed');assert.equal(openState(d,'2026-12-15',20).text,'Open now, until 1 am');
assert.equal(openState(d,'2026-12-16',.5).now,true);assert.equal(openState(d,'2026-12-14',.5).state,'closed');assert.equal(openState(d,'2026-12-15',12).text,'Opens at 6 pm');
const n=(x,t)=>onDay(x,ev,wk).filter(e=>e.title.includes(t)).length;
assert.equal(n('2026-12-16','Young Lions'),1);assert.equal(n('2026-12-20','Farmers Market'),1);assert.equal(n('2026-12-22','Collective'),1);assert.equal(n('2026-12-15','Collective'),0);assert.equal(n('2027-04-07','Young Lions'),1);assert.equal(weekday('2026-12-15'),2);
const H=(f,w,c,r)=>[...Array(8)].map((_,i)=>({hour:9+i,feels:f,wind:w,cloud:c,rain:r}));
assert.equal(beachDay(H(75,6,10,0),68).verdict,'yes');assert.equal(beachDay(H(60,6,10,0),68).verdict,'maybe');assert.equal(beachDay(H(52,6,10,0),68).verdict,'no');assert.equal(beachDay(H(75,6,10,80),68).verdict,'maybe');assert.equal(beachDay(H(75,6,90,80),68).verdict,'no');assert.equal(beachDay(H(75,6,10,0),68,true).verdict,'no');assert.equal(beachDay([],68).verdict,'none');
assert.equal(n('2027-01-06','telescope'),1);assert.equal(n('2027-01-13','telescope'),0);assert.equal(n('2026-12-17','contemporary'),1);assert.equal(n('2027-01-10','contemporary'),1);
// Every path through the chooser must end, and no answer may lead to nothing.
let paths=0;
for(let i=0;i<30;i++){const d=new Date(Date.UTC(2026,11,15+i,12)).toISOString().slice(0,10),all=onDay(d,ev,wk).filter(e=>!e.tags.includes('Family')&&!e.tags.includes('Meetings')).map(asOption);assert(all.length,d);assert.equal(new Set(all.map(o=>o.id)).size,all.length,'duplicate on '+d);
 for(const hour of[null,12,19]){const go=(p,a)=>{assert(p.length);assert(a.length<=5);const q=nextQuestion(p,a,hour);if(!q){paths++;return}assert(q.opts.length>1);for(const o of q.opts)go(o.left,[...a,q.id]);go(p,[...a,q.id])};go(all,[])}
 const s=surprise(all,[],18);if(s){assert(s.know);assert.notEqual(surprise(all,[s.id],18)?.id,s.id)}}
const sp=J('spots');for(const x of sp){assert(x.at);for(let d=0;d<7;d++)assert(x.hours[d].length,x.name)}
assert.deepEqual(dogBan('2026-12-16'),[9,16]);assert.deepEqual(dogBan('2027-04-01'),[9,18]);assert.deepEqual(dogBan('2027-10-31'),[9,18]);assert.deepEqual(dogBan('2027-11-01'),[9,16]);
for(const n of['Wayfarer Bread & Pastry','Michi Michi'])assert(pl.find(p=>p.name==n).favorite);
assert.equal(openState(pl.find(p=>p.name=='Michi Michi'),'2026-12-16',10).state,'closed');assert.equal(openState(pl.find(p=>p.name=='Michi Michi'),'2026-12-17',10).now,true);
assert(Math.abs(miles([32.748,-117.16],[32.8128,-117.2686])-7.7)<.3);
console.log('Chooser paths checked:',paths);
console.log('All checks pass:',ev.length,'events,',wk.length,'weekly,',pl.length,'places');

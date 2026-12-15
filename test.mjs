import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{onDay,openState,beachDay,weekday}from'./logic.js';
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
console.log('All checks pass:',ev.length,'events,',wk.length,'weekly,',pl.length,'places');

// Pure rules, with no page code, so they can be tested with `node test.mjs`.
export const pad=n=>String(n).padStart(2,'0');
export const addDays=(d,n)=>{const x=new Date(d+'T12:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
export const weekday=d=>new Date(d+'T12:00Z').getUTCDay();
export const clock=h=>{h=((h%24)+24)%24;const H=Math.floor(h),m=Math.round((h-H)*60);return(H%12||12)+(m?':'+pad(m):'')+(H<12?' am':' pm')};
export const num=t=>+t.slice(0,2)+t.slice(3,5)/60;

// Everything on a date: dated events plus weekly regulars, without listing one twice.
export function onDay(date,events,weekly){
  const a=events.filter(e=>e.date==date),wd=weekday(date),nth=Math.ceil(+date.slice(8)/7);
  for(const w of weekly){
    if(w.day!=wd||(w.weeks&&!w.weeks.includes(nth)))continue;
    if(a.some(e=>e.venue==w.venue&&Math.abs(num(e.start)-num(w.start))<.6))continue;
    const hol=['12-24','12-25','12-31','01-01'].includes(date.slice(5));
    a.push({...w,date,note:hol?'It’s a holiday, so this may be off. Check first.':w.note||'Regular event. Check first.'});
  }
  return a.sort((x,y)=>x.start.localeCompare(y.start));
}

// Is a place open? hour is null for "that day in general". Closing times past midnight are over 24.
export function openState(p,date,hour=null){
  if(!p.hours)return{state:'unknown',text:'Hours not confirmed'};
  const wd=weekday(date),t=p.hours[wd]||[],list=t.map(([a,b])=>clock(a)+' to '+clock(b)).join(', ');
  if(hour!=null){
    const y=(p.hours[(wd+6)%7]||[]).find(([,b])=>b>24&&hour<b-24);
    if(y)return{state:'open',now:true,text:'Open now, until '+clock(y[1])};
    const n=t.find(([a,b])=>hour>=a&&hour<b);if(n)return{state:'open',now:true,text:'Open now, until '+clock(n[1])};
    const l=t.find(([a])=>a>hour);if(l)return{state:'open',text:'Opens at '+clock(l[0])};
    return{state:'closed',text:t.length?'Closed for the day':'Closed all day'};
  }
  return t.length?{state:'open',text:list}:{state:'closed',text:'Closed all day'};
}

// Beach-chair score for one hour, 0 to 100. feels already includes sun and wind.
export function hourScore(h,want){
  let s=100;
  s-=5*Math.max(0,want-h.feels);s-=3*Math.max(0,h.feels-88);
  s-=3*Math.max(0,h.wind-10);s-=.3*Math.max(0,h.cloud-50);
  s-=h.rain>=40?50:h.rain>=20?15:0;
  return Math.max(0,Math.round(s));
}
export function beachDay(hours,want,danger=false){
  const S=hours.map(h=>({...h,score:hourScore(h,want)}));
  const run=min=>{let best=null,cur=[];for(const h of S){if(h.score>=min&&(!cur.length||h.hour==cur.at(-1).hour+1))cur.push(h);else cur=h.score>=min?[h]:[];if(!best||cur.length>best.length)best=[...cur]}return best&&best.length>=2?best:null};
  const good=run(75),ok=run(50),w=good||ok,avg=k=>S.reduce((n,h)=>n+h[k],0)/(S.length||1),why=[];
  const peak=S.length?Math.max(...S.map(h=>h.feels)):0;
  if(peak<want)why.push(`it only feels like ${Math.round(peak)}° at best`);if(avg('wind')>12)why.push('it’s breezy');if(avg('cloud')>70)why.push('it’s mostly cloudy');if(S.some(h=>h.rain>=40))why.push('rain is likely');
  return{verdict:!S.length?'none':danger?'no':good?'yes':ok?'maybe':'no',from:w&&w[0].hour,to:w&&w.at(-1).hour+1,hours:S,why};
}

// ---- Help me choose ----
// Each option is {id, title, sub, kind, mood, free, start, know}. start is an hour, or null for any time.
export const asOption=e=>{const t=e.tags,has=x=>t.includes(x),s=num(e.start);return{id:'e:'+e.title+e.start,title:e.title,sub:e.place,url:e.url,note:e.note,venue:e.venue,start:s,end:e.end?num(e.end):null,dur:has('Jazz')||has('Shows')?2.5:1.5,free:has('Free')||has('Markets'),know:!!e.know||(has('Free')&&has('Jazz')),
  kind:has('Jazz')||has('Shows')?'music':has('Outdoors')?'outside':has('Art')?'art':'browse',sort:!has('Jazz')&&!has('Shows')?null:/symphony|jacobs music|balboa theatre|humphreys|chapel|conrad|organ/i.test(e.place)?'big':has('Jazz')?'club':'fun',cuisine:null,mood:e.mood||(has('Markets')||/jam|dj|revue|market|contest|car show/i.test(e.title+e.place)?'lively':'calm')}};
export const QUESTIONS=[
 {id:'kind',ask:'What sounds good?',opts:[['Something to eat',o=>o.kind=='food'||o.kind=='treat'],['Music or a show',o=>o.kind=='music'],['Being outside',o=>o.kind=='outside'],['Art or a wander',o=>o.kind=='art'||o.kind=='browse']]},
 {id:'food',ask:'How hungry are you?',opts:[['Hungry, a real meal',o=>o.kind=='food'],['Just coffee or a treat',o=>o.kind=='treat']],only:o=>o.kind=='food'||o.kind=='treat'},
 {id:'cuisine',ask:'What are you craving?',only:o=>o.kind=='food',by:'cuisine'},
 {id:'sort',ask:'What kind of night?',only:o=>o.kind=='music',opts:[['Jazz, up close',o=>o.sort=='club'],['A proper concert',o=>o.sort=='big'],['Comedy, drag or dancing',o=>o.sort=='fun']]},
 {id:'mood',ask:'What’s your energy like?',opts:[['Low, keep it calm',o=>o.mood=='calm'],['Up for something lively',o=>o.mood=='lively']]},
 {id:'free',ask:'Spending money?',opts:[['Keep it free',o=>o.free],['Happy to spend',o=>!o.free]]},
 {id:'when',ask:'When do you want to go?',opts:[['Daytime',o=>o.start!=null&&o.start<17],['Evening',o=>o.start!=null&&o.start>=17],['Whenever',o=>o.start==null]]},
 {id:'clock',ask:'What time suits you?',only:o=>o.start>=17,opts:[['Early, before 7',o=>o.start<19],['Around 7 to 8',o=>o.start>=19&&o.start<20],['Late, 8 or after',o=>o.start>=20]]},
 {id:'time',ask:'How long do you have?',opts:[['Under an hour',o=>o.dur<1],['An hour or two',o=>o.dur<=2],['Plenty of time',o=>true]]},
 {id:'miles',ask:'How far will you go?',only:o=>o.mi!=null,opts:[['Walkable, about a mile',o=>o.mi<=1.2],['Short drive, under 5 miles',o=>o.mi<=5],['Anywhere',o=>true]]},
 {id:'far',ask:'How far will you go?',only:o=>o.near!=null&&o.mi==null,opts:[['Stay near Hillcrest',o=>o.near],['I’ll travel',o=>!o.near]]},
 {id:'soon',ask:'How soon?',opts:[['Right now',(o,h)=>o.start==null||o.start<=h+.75],['Later on',(o,h)=>o.start!=null&&o.start>h+.75]],live:true}];
// Within about 2.5 miles of central Hillcrest.
export const isNear=at=>at?Math.hypot((at[0]-32.748)*69,(at[1]+117.16)*58)<2.5:null;
// Picks the question that splits what is left most evenly. Answers that fit nothing are never offered.
export function nextQuestion(pool,asked,hour=null){
  if(pool.length<2||asked.length>=5)return null;let best=null;
  for(const q of QUESTIONS){if(asked.includes(q.id)||(q.live&&hour==null)||(q.id=='when'&&hour!=null)||(q.only&&!pool.every(q.only)))continue;
    const list=q.by?[...new Set(pool.map(o=>o[q.by]))].map(c=>[c,o=>o[q.by]==c]):q.opts,opts=list.map(([label,f])=>({label,left:pool.filter(o=>f(o,hour))})).filter(o=>o.left.length);
    if(opts.length<2)continue;const score=opts.reduce((n,o)=>n+o.left.length**2,0)/opts.reduce((n,o)=>n+o.left.length,0);if(opts.every(o=>o.left.length==pool.length))continue;
    if(q.id=='kind')return{id:q.id,ask:q.ask,opts};if(score<pool.length&&(!best||score<best.score))best={id:q.id,ask:q.ask,opts,score}}
  return best;
}
// Straight-line miles between two [lat, lng] points.
export const miles=(a,b)=>a&&b?Math.hypot((a[0]-b[0])*69,(a[1]-b[1])*58.1):null;
// San Diego city beaches ban dogs from 9 am to 4 pm, or to 6 pm from April through October.
export const dogBan=date=>{const m=+date.slice(5,7);return[9,m>=4&&m<=10?18:16]};
// Something they may not know about, preferring the soonest, skipping what was already shown.
export const surprise=(all,seen,hour)=>all.filter(o=>o.know&&!seen.includes(o.id)).sort((a,b)=>(a.rank||0)-(b.rank||0)||Math.abs((a.start??hour)-hour)-Math.abs((b.start??hour)-hour))[0]||null;
export const rankFinal=p=>[...p].sort((a,b)=>(b.fav||0)-(a.fav||0)||(a.mi!=null&&b.mi!=null?Math.round(a.mi)-Math.round(b.mi):0)||(b.know-a.know)||(a.start??99)-(b.start??99));

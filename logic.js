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
    a.push({...w,date,note:hol?'Usually on, but it’s a holiday. Check first.':'Regular night. Check first.'});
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

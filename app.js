import{addDays,weekday,clock,num,onDay,openState,beachDay,asOption,nextQuestion,surprise,rankFinal,isNear,miles,dogBan}from'./logic.js';
const CHECKED='December 15, 2026',TIDE='9410230'; // NOAA station at La Jolla
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('sdt-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('sdt-'+k,JSON.stringify(v))}catch{}}};
const now=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return{date:`${p.year}-${p.month}-${p.day}`,hour:+p.hour+p.minute/60}};
const fmt=(d,o)=>new Date(d+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',...o}),json=async(u,again=true)=>{try{const r=await fetch(u,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error(r.status);return await r.json()}catch(e){if(!again)throw e;await new Promise(f=>setTimeout(f,1500));return json(u,false)}};
const load=n=>json(`data/${n}.json`);
let me=null,locMsg='',sand=null,pick=null,day=now().date,tab='today',tag='All',seed=0,wx=null,wxErr=false,map,layer,data;
const today=()=>day==now().date,maps=(n,a)=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(n+' '+a+' San Diego');
const hearts=()=>store.get('hearts',{}),fav=p=>hearts()[p.name]??p.favorite;
const left=()=>onDay(day,data.events,data.weekly).filter(e=>!today()||(e.end?num(e.end):num(e.start)+1)>now().hour);
const st=p=>openState(p,day,today()?now().hour:null),rank={open:0,unknown:1,closed:2};
const holiday=()=>/-(12-2[45]|12-31|01-01|07-04)$/.test(day)?'Holiday hours may differ. Check before you go.':'';
const dog=()=>store.get('dog',false),mi=p=>miles(me,p.at),far=m=>m==null?'':(m<.15?'Right here':m.toFixed(m<10?1:0)+' mi away');
const eats=()=>data.places.filter(p=>!dog()||p.dogs).sort((a,b)=>rank[st(a).state]-rank[st(b).state]||fav(b)-fav(a)||(me?mi(a)-mi(b):0)||a.name.localeCompare(b.name));
const T=t=>clock(num(t));

async function weather(){
  const id=store.get('beach',data.beaches[0].name),b=data.beaches.find(x=>x.name==id)||data.beaches[0],[la,lo]=b.at,tz='timezone=America%2FLos_Angeles',t0=now().date;wx=null;wxErr=false;draw();
  const R=await Promise.allSettled([
    json(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&hourly=temperature_2m,apparent_temperature,wind_speed_10m,cloud_cover,precipitation_probability,uv_index&daily=sunset,precipitation_sum&past_days=3&forecast_days=7&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&${tz}`),
    json(`https://marine-api.open-meteo.com/v1/marine?latitude=${la}&longitude=${lo}&hourly=wave_height&forecast_days=7&length_unit=imperial&${tz}`),
    json(`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${t0.replace(/-/g,'')}&range=168&station=${TIDE}&product=predictions&datum=MLLW&time_zone=lst_ldt&units=english&interval=hilo&format=json`),
    json(`https://api.weather.gov/alerts/active?point=${la},${lo}`),
    json(`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?date=latest&station=${TIDE}&product=water_temperature&time_zone=lst_ldt&units=english&format=json`)]);
  if(b.name!=store.get('beach',data.beaches[0].name))return;
  const v=R.map(r=>r.status=='fulfilled'?r.value:null);
  if(v[0]){wx={beach:b.name,f:v[0],m:v[1],t:v[2],a:v[3],s:v[4],at:Date.now()};store.set('wx',wx)}else{const s=store.get('wx',null);if(s&&s.beach==b.name)wx={...s,old:true};else wxErr=true}
  draw();
}
const scene=v=>`<svg viewBox="0 0 400 150" role="img" aria-label="Beach chair under an umbrella by the sea"><path fill="${v=='no'||v=='none'?'#cfdde2':'#bfe6f3'}" d="M0 0h400v150H0z"/>${v=='no'||v=='none'?'':`<circle cx="322" cy="38" r="21" fill="#ffc93c"/>`}${v=='yes'?'':`<path fill="#fff" d="M258 58h96a17 17 0 0 0-19-24 29 29 0 0 0-53 3 17 17 0 0 0-24 21z"/>`}<path fill="#2c9db3" d="M0 78h400v40H0z"/><path stroke="#fff" stroke-width="3" opacity=".7" d="M20 90h46M120 98h34M250 89h52M335 100h40"/><path fill="#f6dfb3" d="M0 112q110-16 210-4t190-4v46H0z"/><path stroke="#7b5230" stroke-width="5" d="m150 138-18-104"/><path fill="#c8174f" d="M52 62Q70 14 128 12q58-4 82 36z"/><path fill="#fff" d="M91 55q8-32 37-43 26 14 43 40z"/><path fill="none" stroke="#14272e" stroke-width="4" stroke-linecap="round" d="m180 142 44-34M184 108l44 34M176 110h44"/><path fill="none" stroke="#f08a24" stroke-width="9" stroke-linecap="round" d="m180 110 42 2 24-42"/></svg>`;
function beach(){
  sand=null;
  if(!wx)return scene('none')+`<div class="bt"><h2>${wxErr?'No forecast right now':'Checking the beach'}</h2><p>${wxErr?'The weather service didn’t answer. Check your connection, then reopen the app.':'Getting sun, wind and tides.'}</p></div>`;
  const h=wx.f.hourly,n=now(),sun=wx.f.daily.sunset[wx.f.daily.time.indexOf(day)],end=sun?num(sun.slice(11)):17,rows=[];
  h.time.forEach((t,i)=>{const H=+t.slice(11,13);if(t.slice(0,10)==day&&H>=9&&H+1<=end+.5&&(!today()||H+1>n.hour)&&h.temperature_2m[i]!=null)rows.push({hour:H,temp:h.temperature_2m[i],feels:h.apparent_temperature[i],wind:h.wind_speed_10m[i],cloud:h.cloud_cover[i],rain:h.precipitation_probability[i]??0,uv:h.uv_index[i]??0})});
  const al=(wx.a?.features||[]).map(f=>f.properties).filter(a=>a.status=='Actual'&&(a.onset||a.effective||'').slice(0,10)<=day&&(a.ends||a.expires||'9').slice(0,10)>=day),bad=al.some(a=>/Tsunami|Severe Thunderstorm|Tornado|High Wind Warning|Flood Warning|Hurricane|Tropical Storm/i.test(a.event));
  const want=store.get('want',68),r=beachDay(rows,want,bad);
  if(r.verdict=='none')return scene('none')+`<div class="bt"><h2>Beach time is over for today</h2><p>Tap tomorrow above to see how it looks.</p></div>`;
  sand={verdict:r.verdict,from:r.from,to:Math.min(r.to??end,end),end,cloud:rows.at(-1)?.cloud??100};
  const bd=data.beaches.find(x=>x.name==wx.beach),ban=dogBan(day),clash=dog()&&bd.dogs!='any';
  const win=r.from!=null?`${clock(r.from)} to ${clock(Math.min(r.to,end))}`:'',in_=r.hours.filter(x=>r.from==null||(x.hour>=r.from&&x.hour<r.to)),mx=k=>Math.max(...in_.map(x=>x[k])),mid=k=>in_.reduce((a,x)=>a+x[k],0)/in_.length;
  const why=r.why.length?r.why.join(', and ').replace(/, and (?=.*, and )/g,', '):'';
  const head=clash&&r.verdict!='no'?'Nice beach day, but not here with your dog':{yes:'Yes, bring the beach chair',maybe:'Maybe, bring a layer',no:'Not a beach-chair day'}[r.verdict],sub=bad?'There’s a weather warning for this beach.':r.verdict=='no'?(why?why[0].toUpperCase()+why.slice(1)+'.':'No two comfortable hours in a row.'):`Best from ${win}${r.verdict=='maybe'&&why?', but '+why:''}.`;
  const j=wx.m?.hourly,ix=j?j.time.indexOf(`${day}T${String(Math.floor(in_[Math.floor(in_.length/2)].hour)).padStart(2,'0')}:00`):-1,wave=ix>=0?j.wave_height[ix]:null,sv=parseFloat(wx.s?.data?.[0]?.v),sea=today()&&sv>40?sv:null;
  const tide=(wx.t?.predictions||[]).filter(x=>x.t.slice(0,10)==day).map(x=>(x.type=='H'?'High ':'Low ')+clock(num(x.t.slice(11)))).join(', ');
  const i0=wx.f.daily.time.indexOf(day),rain=wx.f.daily.precipitation_sum.slice(Math.max(0,i0-3),i0+1).reduce((a,b)=>a+(b||0),0),u=mx('uv');
  return scene(r.verdict)+`<div class="bt"><h2>${head}</h2><p><b>${esc(wx.beach)}.</b> ${esc(sub)}</p>${clash?`<p class="warn">${bd.dogs=='city'?`Dogs aren’t allowed here from ${clock(ban[0])} to ${clock(ban[1])}, and need a leash the rest of the day.`:'Dog rules are different at this beach. Check the signs first.'}</p><button type="button" data-dogbeach>Check Dog Beach instead</button>`:''}${dog()&&mx('temp')>=80?'<p class="warn">Warm for dogs. Bring water, and test the sand and pavement with your hand.</p>':''}${al.map(a=>`<p class="warn">${esc(a.event)}. Read it at weather.gov before you go.</p>`).join('')}${wx.old?`<p class="warn">You’re offline. This forecast is from ${new Date(wx.at).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'})}.</p>`:''}
<div class="facts"><div><b>${Math.round(mx('temp'))}°</b><span>High${r.from!=null?' in that window':''}</span></div><div><b>${Math.round(mx('feels'))}°</b><span>Feels like</span></div><div><b>${Math.round(mid('wind'))} mph</b><span>Wind</span></div><div><b>${Math.round(mid('cloud'))}%</b><span>Cloud</span></div><div><b>${Math.round(u)}</b><span>UV${u>=3?', wear sunscreen':''}</span></div><div><b>${sun?clock(end):'-'}</b><span>Sunset</span></div></div>
<div class="hrs">${r.hours.map(x=>`<div class="${x.score>=75?'g':x.score>=50?'m':''}"><i></i>${x.hour%12||12}</div>`).join('')}</div><p class="lg"><i style="background:#2f9e6b"></i>Good<i style="background:#ffd98a"></i>OK<i style="background:#fff"></i>Skip</p>
${tide?`<p><b>Tides:</b> ${tide}. High tide leaves less sand.</p>`:''}${sea!=null||wave!=null?`<p><b>${sea!=null?'Water':'Surf'}:</b> ${[sea!=null?Math.round(sea)+'° at La Jolla now':'',wave!=null?'waves about '+wave.toFixed(1)+' ft':''].filter(Boolean).join(', ')}.</p>`:''}
<p>${rain>.2?'<b>Rain in the last few days can make the water unsafe.</b> ':''}Swimming? Check <a href="https://www.sdbeachinfo.com">sdbeachinfo.com</a> for closures first.</p></div>`;
}
const item=(e,when)=>`<div class="it"><time datetime="${e.date}T${e.start}">${when?fmt(e.date,{month:'short',day:'numeric'})+'<br>':''}${T(e.start)}</time><div><h3>${esc(e.title)}</h3><p>${esc(e.place)}${e.end?'. Until '+T(e.end):''}</p>${e.note?`<p class="n">${esc(e.note)}</p>`:''}</div><a href="${esc(e.url)}">Details</a></div>`;
const food=p=>{const s=st(p),f=fav(p);return`<div class="it eat"><div><h3>${esc(p.name)}</h3><p class="${s.state=='open'?'op':'cl'}">${esc(s.text)}</p><p>${esc(p.kind)}. ${esc(p.address)}, ${esc(p.area)}</p>${p.dogs||me?`<p>${[far(mi(p)),p.dogs?'Dogs OK outside':''].filter(Boolean).join('. ')}</p>`:''}${p.note?`<p class="n">${esc(p.note)}</p>`:''}<div class="lk"><a href="${esc(p.url)}">Website</a><a href="${esc(maps(p.name,p.address))}">Directions</a></div></div><button class="ht" type="button" data-h="${esc(p.name)}" aria-pressed="${!!f}" aria-label="Favorite ${esc(p.name)}"><svg viewBox="0 0 24 24"><path d="M12 21S3 14.500 3 8.500A4.800 4.800 0 0 1 12 6a4.800 4.800 0 0 1 9 2.500C21 14.500 12 21 12 21z"/></svg></button></div>`};
function plan(){
  const every=dog()?[]:left(),grown=every.filter(e=>!e.tags.includes('Family')&&!e.tags.includes('Meetings')),ev=[...grown.filter(e=>e.tags.includes('Jazz')||e.tags.includes('Shows')),...grown.filter(e=>!e.tags.includes('Jazz')&&!e.tags.includes('Shows'))],op=eats().filter(p=>st(p).state=='open'),fs=op.filter(fav),pool=[...fs,...op.filter(p=>!fav(p))],e=ev.length?ev[(seed)%ev.length]:null,p=pool.length?pool[seed%pool.length]:null;
  return(p?`<div class="it"><span class="lab">Eat</span><div><h3>${esc(p.name)}</h3><p>${esc(p.kind)}. ${esc(st(p).text)}</p></div><a href="${esc(maps(p.name,p.address))}">Go</a></div>`:'<p>Nothing on your list is open for the rest of the day.</p>')+(dog()?(()=>{const s=spots();if(!s.length)return'<p style="padding:12px 0">No dog spots left for the day.</p>';const o=s[seed%s.length];return`<div class="it"><span class="lab">Do</span><div><h3>${esc(o.title)}</h3><p>${esc(o.sub)}</p>${o.note?`<p class="n">${esc(o.note)}</p>`:''}</div><a href="${esc(spot(o))}">Go</a></div>`})():e?`<div class="it"><span class="lab">Do</span><div><h3>${esc(e.title)}</h3><p>${T(e.start)}. ${esc(e.place)}</p>${e.note?`<p class="n">${esc(e.note)}</p>`:''}</div><a href="${esc(e.url)}">Details</a></div>`:'<p style="padding:12px 0">Nothing to suggest that day. The To do tab has everything listed.</p>');
}
function dos(){
  const w=$('q').value.trim().toLowerCase().replace(/’/g,"'").split(/\s+/).filter(Boolean),hit=s=>{s=s.toLowerCase().replace(/’/g,"'");return w.every(x=>s.includes(x))};$('tags').hidden=w.length>0||dog();
  if(w.length){const t0=now().date,a=data.events.filter(e=>e.date>=t0&&hit([e.title,e.place,...e.tags].join(' '))),p=data.places.filter(x=>hit([x.name,x.kind,x.area,x.address].join(' ')));return p.map(food).join('')+a.map(e=>item(e,true)).join('')||'<p>No matches. Try a shorter word.</p>'}
  if(dog())return `<p class="soft">Places that welcome dogs. Event listings rarely say, so they’re hidden. Switch to “Just me” on Today to see them.</p>`+spots().map(o=>`<div class="it eat"><div><h3>${esc(o.title)}</h3><p class="op">${esc(o.open)}</p><p>${esc(o.sub)}</p>${o.mi!=null?`<p>${far(o.mi)}</p>`:''}${o.note?`<p class="n">${esc(o.note)}</p>`:''}</div><a href="${esc(spot(o))}">Go</a></div>`).join('');
  return left().filter(e=>tag=='All'||e.tags.includes(tag)).map(e=>item(e)).join('')||`<p>Nothing ${tag=='All'?'':'tagged '+tag+' '}left on this day. Try another day or filter.</p>`;
}
function pins(){
  if(tab!='map'||!window.L)return;
  if(!map){map=L.map('map',{scrollWheelZoom:false,minZoom:10,maxZoom:17,maxBounds:[[32.5,-117.65],[33.1,-116.8]],renderer:L.canvas({padding:.5})}).setView([32.77,-117.18],11);map.attributionControl.setPrefix(false).addAttribution('U.S. Census Bureau');layer=L.layerGroup().addTo(map);
    load('map').then(f=>L.geoJSON({type:'FeatureCollection',features:f},{interactive:false,style:x=>x.properties.k=='w'?{stroke:false,fillColor:'#c3dcf5',fillOpacity:1}:{color:x.properties.k=='p'?'#f0bd62':'#d3d2cc',weight:{l:2,s:3,p:4.5}[x.properties.k]}}).addTo(map)).catch(()=>{})}
  map.invalidateSize();layer.clearLayers();const pts=[],add=(at,c,h,t)=>{pts.push(at);L.marker(at,{title:t,alt:t,icon:L.divIcon({className:'',html:`<div class="pin" style="--p:${c}"></div>`,iconSize:[26,26],iconAnchor:[13,31],popupAnchor:[0,-28]})}).bindPopup(h,{maxWidth:240}).addTo(layer)};
  const g={};if(dog())for(const o of spots())add(o.pt,'#c8174f',`<b>${esc(o.title)}</b><br>${esc(o.open)}<br>${esc(o.sub)}`,o.title);
  for(const e of dog()?[]:left())if(data.venues[e.venue])(g[e.venue]??=[]).push(e);
  for(const v in g)add(data.venues[v],'#c8174f',`<b>${esc(v)}</b><br>`+g[v].map(e=>`${T(e.start)}: <a href="${esc(e.url)}">${esc(e.title)}</a>`).join('<br>'),v);
  for(const p of eats())if(p.at&&st(p).state=='open')add(p.at,'#b85c00',`<b>${esc(p.name)}</b><br>${esc(st(p).text)}<br><a href="${esc(maps(p.name,p.address))}">Directions</a>`,p.name);
  const b=data.beaches.find(x=>x.name==store.get('beach',data.beaches[0].name));if(b)add(b.at,'#0a7a8f',`<b>${esc(b.name)}</b>`,b.name);
  if(me){pts.push(me);L.circleMarker(me,{radius:8,color:'#fff',weight:3,fillColor:'#1a6fe0',fillOpacity:1}).bindPopup('You are here').addTo(layer)}
  map.fitBounds(pts,{padding:[30,36],maxZoom:14,animate:false});
}
function draw(){
  const t=now().date;if(day<t)day=t;
  $('days').innerHTML=[...Array(7)].map((_,i)=>{const d=addDays(t,i);return`<button type="button" data-d="${d}" aria-pressed="${d==day}">${i?fmt(d,{weekday:'short'}):'Today'}<small>${fmt(d,{month:'short',day:'numeric'})}</small></button>`}).join('');
  $('beach').innerHTML=beach();for(const b of $('who').children)b.setAttribute('aria-pressed',(b.dataset.w=='1')==dog());for(const b of document.querySelectorAll('[data-loc]'))b.textContent=locText();$('hol').textContent=holiday();$('want').textContent=store.get('want',68)+'°';$('plan').innerHTML=plan();
  const tg=['All','Jazz','Shows','Free','Outdoors','Art','Markets','Family','Community','Meetings'];$('tags').innerHTML=tg.map(x=>`<button type="button" aria-pressed="${x==tag}">${x}</button>`).join('');$('dos').innerHTML=dos();$('eats').innerHTML=eats().map(food).join('');pins();if(tab=='pick'&&(!pick||!pick.trail.length&&!pick.end)){const w=pick?.who??null;pick=fresh();pick.who=w;choose()}
}
// ---- Help me choose ----
const spots=()=>{const h=now().hour,t0=today();return data.spots.filter(s=>dog()||!s.dogOnly).map(s=>{const r=(s.hours[weekday(day)]||[]).find(([,b])=>!t0||b>h+.5);return r&&{id:'s:'+s.name,title:s.name,sub:s.sub,note:s.note,url:s.url,pt:s.at,kind:'outside',mood:s.mood,free:true,dur:s.dur||1,know:true,start:t0&&r[0]<=h?null:r[0],end:r[1],mi:miles(me,s.at),near:isNear(s.at),open:t0&&r[0]<=h?'Good to go now':'From '+clock(r[0])}}).filter(Boolean).sort((a,b)=>(a.mi??0)-(b.mi??0))};
function options(){
  const D=dog(),out=(D?[]:left()).filter(e=>!e.tags.includes('Meetings')&&!e.tags.includes('Family')).map(x=>({...asOption(x),near:isNear(data.venues[x.venue]),mi:miles(me,data.venues[x.venue])})),h=now().hour,t0=today();
  out.push(...spots());
  for(const p of data.places){if(D&&!p.dogs)continue;const s=st(p);if(s.state!='open')continue;const r=(p.hours[weekday(day)]||[]).find(([a,b])=>!t0||b>h);out.push({id:'p:'+p.name,title:p.name,sub:`${p.kind}. ${p.address}, ${p.area}`,open:s.text,url:p.url,at:p,note:p.note,kind:/coffee|dessert|bakery/i.test(p.kind)?'treat':'food',dur:/coffee|dessert|bakery/i.test(p.kind)?.75:1.5,mi:mi(p),mood:/late night|shared plates|mediterranean/i.test(p.kind)?'lively':'calm',free:false,start:s.now?null:r?r[0]:null,fav:fav(p)?1:0,know:false,near:isNear(p.at),cuisine:p.kind.split(',')[0]})}
  let b=wx?.beach;if(sand&&b){let q=data.beaches.find(x=>x.name==b);const own=b,swap=D&&q.dogs!='any';if(swap){q=data.beaches.find(x=>x.dogs=='any');b=q.name}
    if(sand.verdict!='no'&&sand.from!=null)out.push({id:'beach',title:`Beach chair at ${b}`,sub:`Best from ${clock(sand.from)} to ${clock(sand.to)}.${sand.verdict=='maybe'?' Bring a layer.':''}${swap?` Dogs are welcome here. Forecast is for ${own}.`:''}`,dur:2.5,mi:mi(q),near:isNear(q.at),pt:q.at,kind:'outside',mood:'calm',free:true,start:sand.from,end:sand.to,know:false});
    if(sand.cloud<80&&(!t0||h<sand.end))out.push({id:'sunset',title:`Sunset at ${b}`,sub:`The sun sets at ${clock(sand.end)}. Get there 20 minutes early.`,dur:1,mi:mi(q),near:isNear(q.at),pt:q.at,kind:'outside',mood:'calm',free:true,start:sand.end-.35,end:sand.end+.3,know:true,rank:1});
    const lo=(wx.t?.predictions||[]).find(x=>x.type=='L'&&x.t.slice(0,10)==day&&+x.v<=.5&&num(x.t.slice(11))>8&&num(x.t.slice(11))<sand.end&&(!t0||num(x.t.slice(11))>h-.5));
    if(lo&&!D){const L=num(lo.t.slice(11));out.push({id:'pools',title:'Tide pools at low tide',sub:`Low tide is at ${clock(L)}, ${(+lo.v).toFixed(1)} ft. Try Dike Rock, north of Scripps Pier.`,dur:1.5,mi:miles(me,[32.8715,-117.2533]),near:false,note:'Rocks are slippery. Keep an eye on the waves and leave the animals where they are.',pt:[32.8715,-117.2533],kind:'outside',mood:'calm',free:true,start:L-.75,end:L+1,know:true,rank:-1})}}
  return out;
}
const fresh=()=>{const a=options();return{all:a,pool:a,trail:[],seen:[],end:false,tip:null,who:null}};
const spot=o=>o.pt?`https://www.google.com/maps/search/?api=1&query=${o.pt}`:o.at?maps(o.at.name,o.at.address):o.venue?maps(o.venue,''):null;
const when=o=>o.open||(o.start==null?'Any time':o.start<=now().hour&&today()?'On now'+(o.end?', until '+clock(o.end):''):(/^(beach|pools)$/.test(o.id)?'Around ':'Starts at ')+clock(o.start));
function choose(){
  const v=$('v-pick'),p=pick,top=`<div class="row" style="margin-top:0"><button type="button" data-a="home">Back</button>${p.trail.length?'<button type="button" data-a="reset">Start over</button>':''}</div>${p.who!=null?`<p class="trail"><button type="button" data-a="reset" aria-label="Change who is coming">${p.who?'Me and my dog':'Just me'}</button>${p.trail.map((t,i)=>`<button type="button" data-a="undo" data-i="${i}" aria-label="Change answer: ${esc(t.label)}">${esc(t.label)}</button>`).join('')}</p>`:''}`;
  if(p.who==null){v.innerHTML=top+`<h2>Who’s with you?</h2><div class="ans"><button type="button" class="big" data-a="who" data-w="0">Just me</button><button type="button" class="big" data-a="who" data-w="1">Me and my dog</button></div><button type="button" class="loc" data-loc>${locText()}</button><p class="soft">With your location on, the closest options come first. It stays on this phone.</p>`;return}
  if(!p.all.length){v.innerHTML=top+`<h2>Nothing listed for the rest of the day</h2><p class="soft">Everything I know about is closed or over.</p><button type="button" class="big" data-a="tomorrow">Try tomorrow</button>`;return}
  const q=p.end?null:nextQuestion(p.pool,p.trail.map(t=>t.id),today()?now().hour:null);
  if(!q){const[o,...rest]=rankFinal(p.pool);
    if(!o){v.innerHTML=top+`<h2>You’ve ruled out everything</h2><p class="soft">Change an answer above, or start over.</p>`;return}
    const m=spot(o);v.innerHTML=top+`<div class="win"><p>How about this?</p><h2>${esc(o.title)}</h2><p><b>${esc(when(o))}</b>${o.free?'. Free':''}</p><p>${esc(o.sub)}</p>${o.mi!=null?`<p>${far(o.mi)}</p>`:''}${o.note?`<p class="n">${esc(o.note)}</p>`:''}${holiday()?`<p class="n">${holiday()}</p>`:''}<div class="lk">${m?`<a class="cta" href="${esc(m)}">Directions</a>`:''}${o.url?`<a href="${esc(o.url)}">Details</a>`:''}</div></div><button type="button" class="big" data-a="no" data-o="${esc(o.id)}">Not that one</button><p class="soft">${rest.length?rest.length+(rest.length==1?' backup':' backups')+' left: '+esc(rest.slice(0,4).map(x=>x.title).join(', '))+(rest.length>4?' and more':''):'That’s the last one left.'}</p>`;return}
  const t=p.tip;v.innerHTML=top+`<h2>${q.ask}</h2><div class="ans">${q.opts.map((o,i)=>`<button type="button" class="big" data-a="ans" data-i="${i}">${esc(o.label)}<small>${o.left.length} ${o.left.length==1?'option':'options'}</small></button>`).join('')}<button type="button" class="big any" data-a="any">Don’t mind</button></div>
${t?`<div class="tip"><p><b>Did you know?</b></p><h3>${esc(t.title)}</h3><p>${esc(when(t))}${t.free?'. Free':''}. ${esc(t.sub)}</p><button type="button" data-a="take">Ooh, that one</button></div>`:''}
<p class="soft">${p.pool.length} still in the running: ${esc(p.pool.slice(0,6).map(x=>x.title).join(', '))}${p.pool.length>6?' and more':''}.${wx?'':' Beach ideas will join once the forecast loads.'}</p>`;p.q=q;
}
const locText=()=>locMsg||(me?'Using your location. Turn off':'Use my location');
const replay=tr=>{pick.pool=pick.all;pick.trail=[];pick.end=false;for(const t of tr){pick.pool=t.pool;pick.trail.push(t)}};
const tip=()=>{const s=surprise(pick.all,pick.seen,today()?now().hour:17);pick.tip=s;if(s)pick.seen.push(s.id)};
$('v-pick').onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a,p=pick;
  if(a=='home'){pick=null;show('today');return}
  if(a=='reset'){pick=fresh()}
  if(a=='who'){store.set('dog',b.dataset.w=='1');draw();pick=fresh();pick.who=b.dataset.w=='1'}
  if(a=='undo')replay(p.trail.slice(0,+b.dataset.i));
  if(a=='ans'||a=='any'){const o=a=='ans'?p.q.opts[+b.dataset.i]:{label:'Don’t mind',left:p.pool};p.pool=o.left;p.trail.push({id:p.q.id,label:o.label,pool:o.left});tip()}
  if(a=='take'){p.pool=[p.tip,...p.pool.filter(x=>x.id!=p.tip.id)].map((x,i)=>({...x,fav:i?x.fav:9}));p.end=true}
  if(a=='no'){p.pool=p.pool.filter(x=>x.id!=b.dataset.o);p.end=true}
  if(a=='tomorrow'){day=addDays(now().date,1);pick=null;draw();return}
  choose();scrollTo(0,0)};
const locate=()=>{if(!navigator.geolocation){locMsg='This browser can’t share location';draw();return}locMsg='Finding you';draw();
  navigator.geolocation.getCurrentPosition(g=>{const c=[g.coords.latitude,g.coords.longitude];locMsg='';if(miles(c,[32.748,-117.16])>60){me=null;store.set('loc',false);locMsg='You’re outside San Diego, so distances are off'}else{me=c;store.set('loc',true)}after()},e=>{me=null;store.set('loc',false);locMsg=e.code==1?'Location is blocked. Allow it in your phone’s settings':'Couldn’t find you. Tap to try again';after()},{timeout:12000,maximumAge:3e5})};
const after=()=>{draw();if(tab=='pick'&&pick&&!pick.trail.length&&!pick.end){const w=pick.who;pick=fresh();pick.who=w;choose()}};
document.addEventListener('click',e=>{if(e.target.closest('[data-loc]')){if(me){me=null;locMsg='';store.set('loc',false);after()}else locate()}if(e.target.closest('[data-dogbeach]')){const n=data.beaches.find(x=>x.dogs=='any').name;store.set('beach',n);$('spot').value=n;weather()}});
$('who').onclick=e=>{const b=e.target.closest('button');if(b){store.set('dog',b.dataset.w=='1');seed=0;draw()}};
$('go').onclick=()=>{pick=fresh();show('pick');choose()};
const show=v=>{tab=v;for(const x of['today','pick','do','eat','map'])$('v-'+x).hidden=x!=v;for(const b of document.querySelectorAll('nav button'))b.dataset.v==(v=='pick'?'today':v)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');scrollTo(0,0);pins()};
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(b)show(b.dataset.v)};
$('days').onclick=e=>{const b=e.target.closest('button');if(b){day=b.dataset.d;seed=0;pick=null;const x=$('days').scrollLeft;draw();$('days').scrollLeft=x}};
$('tags').onclick=e=>{const b=e.target.closest('button');if(b){tag=b.textContent;const x=$('tags').scrollLeft;draw();$('tags').scrollLeft=x}};
$('q').oninput=()=>{$('dos').innerHTML=dos()};$('mix').onclick=()=>{seed++;$('plan').innerHTML=plan()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;const h=hearts();h[b.dataset.h]=b.getAttribute('aria-pressed')!='true';store.set('hearts',h);draw()});
const bump=n=>{store.set('want',Math.min(80,Math.max(58,store.get('want',68)+n)));draw()};$('cool').onclick=()=>bump(-1);$('warm').onclick=()=>bump(1);
try{const n=['events','weekly','places','beaches','venues','spots'],r=await Promise.all(n.map(load));data=Object.fromEntries(n.map((k,i)=>[k,r[i]]));
  $('chk').textContent=CHECKED;$('spot').innerHTML=data.beaches.map(b=>`<option>${esc(b.name)}</option>`).join('');$('spot').value=store.get('beach',data.beaches[0].name);$('spot').onchange=()=>{store.set('beach',$('spot').value);weather()};
  weather();if(store.get('loc',false))locate();let last=Date.now(),seen=now().date;document.addEventListener('visibilitychange',()=>{if(document.hidden)return;const t=now().date;if(t!=seen){if(day==seen)day=t;seen=t}if(Date.now()-last>18e5){last=Date.now();weather()}else draw()});
}catch(e){console.error(e);$('beach').innerHTML='<div class="bt"><h2>The listings didn’t load</h2><p>Check your connection, then reopen the app.</p></div>'}
if('serviceWorker'in navigator&&location.protocol=='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

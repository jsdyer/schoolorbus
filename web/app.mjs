import {config} from './config.mjs';
import {calendar,classify,compass,day,findSchools,forecast,local,longDay,mentions,shift} from './model.mjs';

const $=id=>document.getElementById(id);
const write=(id,text)=>{$(id).textContent=text};
function add(parent,tag,text) {
  const item=document.createElement(tag);
  item.textContent=text;
  parent.append(item);
  return item;
}
const clock=t=>local(t,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
const key='coolcode:schoolorbus:school';
let schools=[],selected=null,pinned='',today=day();
$('date').value=today;

function showCalendar(){
  const date=$('date').value;
  write('today',longDay(today)+' · Atlantic');
  write('date-note',calendar(today,selected));
  write('cal-day',date?longDay(date):'Choose a date');
  write('cal-note',date?calendar(date,selected):'');
  const next=config.calendar.find(([from,, ,group])=>from>date&&group==='all');
  $('next-date').disabled=!date||!next;
  $('next-date').onclick=()=>{if(next){$('date').value=next[0];showCalendar()}};
}
$('date').onchange=showCalendar;
$('reset-date').onclick=()=>{$('date').value=day();showCalendar()};
showCalendar();

function showSchool(id) {
  selected=schools.find(s=>s.id===id)??null;
  $('school').value=selected?.id??'';
  $('detail').hidden=!selected;
  $('save').disabled=!selected||id===pinned;
  write('save',selected&&id===pinned?'Saved':'Save school');
  if(selected){
    write('name',selected.name);
    write('place',selected.community+' · '+selected.level);
    write('family','Family of schools · '+selected.family);
    $('profile').href='https://www.hrce.ca/school/'+selected.id;
    $('compass').href=compass(selected.name);
  }else{
    $('profile').removeAttribute('href');$('compass').removeAttribute('href');
  }
  showCalendar();
}
function filter(id=''){
  const found=findSchools(schools,$('query').value),menu=$('school');
  menu.replaceChildren(new Option(found.length?'Choose a listing':'No listings',''));
  for(const s of found)menu.add(new Option(s.name,s.id));
  menu.disabled=!found.length;
  write('results',found.length===schools.length?schools.length+' listings · Save one school on this browser, or try an example.':
    found.length?found.length+' of '+schools.length+' listings · Matching names, communities and families.':
    'No match. Try a shorter name or use HRCE’s school finder below.');
  showSchool(id||(found.length===1?found[0].id:''));
}
function jump(id){$('query').value='';filter(id)}
function showSaved(){
  const saved=$('saved'), school=schools.find(s=>s.id===pinned);
  saved.replaceChildren();
  saved.hidden=!school;
  if(!school)return;
  add(saved,'span','On this device');
  add(saved,'button',school.name).onclick=()=>jump(school.id);
  add(saved,'button','Forget').onclick=()=>save('');
}
function save(id){
  try{
    if(id)localStorage.setItem(key,id);else localStorage.removeItem(key);
    pinned=id;showSaved();showSchool(selected?.id);
    write('results',id?'School saved on this device.':'Saved school removed.');
  }catch{write('results','Browser storage unavailable. Use this school in the current tab.')}
}
async function init(){
  const r=await fetch('./schools.json');
  if(!r.ok)throw Error();
  const data=await r.json();
  if(!Array.isArray(data.schools)||!data.schools.length||data.schools.some(s=>!s?.name||!s.family||!s.level||!s.community||!/^[a-z0-9-]+$/.test(s.id)))throw Error();
  schools=data.schools;
  write('coverage',schools.length+' listings across '+new Set(schools.map(s=>s.family)).size+' families. HRCE directory checked '+data.checked+'. Guidance and 2026–27 calendar reviewed '+config.reviewed+'.');
  try{pinned=localStorage.getItem(key)||''}catch{ /* No persistence needed. */ }
  $('query').disabled=false;
  $('query').oninput=()=>filter();
  $('query').onkeydown=e=>{if(e.key==='Enter')$('school').focus()};
  $('school').onchange=()=>showSchool($('school').value);
  $('save').onclick=()=>save(selected.id);
  for(const id of config.examples){
    const school=schools.find(s=>s.id===id);
    if(school)add($('examples'),'button',school.name).onclick=()=>jump(id);
  }
  add($('examples'),'button','Clear').onclick=()=>{jump('');$('query').focus()};
  filter(pinned);showSaved();
}
init().catch(()=>{
  write('results','School directory unavailable. Check the HRCE school finder or reload.');
  $('school').replaceChildren(new Option('Directory unavailable'));
  add($('results'),'a',' Open school finder').href='https://www.hrce.ca/families/school-finder';
});

async function request(url,kind){
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),config.timeoutMs);
  try{
    const response=await fetch(url,{signal:controller.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error();
    const body=await response.text();
    if(body.length>700000||!body.trim())throw Error();
    return kind==='json'?JSON.parse(body):body;
  }finally{clearTimeout(timer)}
}
let checked=0;
function resetNotice(text){
  for(const id of ['classes','buses','early'])write(id,'Unverified');
  write('result-title','No current announcement verified');
  write('notice-result',text);write('checked','');
  $('excerpt').hidden=true;write('excerpt','');
  $('matches').hidden=true;write('matches','');checked=0;
}
function announcement(markup) {
  // A template is inert. Do not insert any HRCE markup, media or URLs into the document.
  const fragment=document.createElement('template');
  fragment.innerHTML=markup;
  const cards=fragment.content.querySelectorAll('main .cancellation-content-block');
  if(cards.length!==1)throw Error();
  const card=cards[0];
  if(card.querySelector('.field--name-field-no-cancellations-title'))return null;
  const h=card.querySelector('h3');
  if(!h)throw Error();
  const heading=h.textContent.replace(/\s+/g,' ').trim();
  h.remove();
  const times=card.querySelectorAll('time[datetime]');
  if(times.length>1)throw Error();
  const stamp=times[0]?.getAttribute('datetime');
  times[0]?.remove();
  const body=card.textContent.replace(/\s+/g,' ').trim();
  if(!heading||!body||heading.length>180)throw Error();
  return {heading,body,stamp};
}
$('fetch').onclick=async()=>{
  $('fetch').disabled=true;
  resetNotice('Checking HRCE’s public announcement…');
  try{
    const card=announcement(await request(config.notice));
    checked=Date.now();
    const result=card&&classify(card,checked);
    if(!card){
      write('notice-result','The regional page shows its undated default. It cannot confirm today’s classes or your bus. Check official messages and route alerts.');
    }else if(result.verified){
      write('result-title','Regional announcement for '+longDay(day(checked)));
      ['classes','buses','early'].forEach((id,i)=>write(id,result.values[i]));
      write('notice-result','Read the full HRCE announcement and check for a newer message or school-specific changes.');
    }else{
      write('notice-result','A message was found but its date, scope or wording needs review. Open HRCE’s announcement for the full text and any exceptions.');
    }
    if(card){
      const text=card.heading+' — '+card.body;
      write('excerpt','HRCE excerpt · '+text.split(' ').slice(0,22).join(' ')+(text.split(' ').length>22?'…':''));
      $('excerpt').hidden=false;
      const {named,exceptions}=mentions(text,schools);
      if(named.length||exceptions){
        const el=$('matches');
        el.hidden=false;
        if(exceptions)add(el,'mark','Possible exception');
        if(named.length){
          el.append(' Directory names in the message ');
          for(const name of named){add(el,'mark',name);el.append(' ')}
        }
        el.append('Check the date and exact wording in ');
        add(el,'a','HRCE’s full announcement').href=config.notice;
        el.append('.');
      }
    }
    write('checked','Checked '+clock(checked)+' · '+(result?.issueTime?'Source timestamp '+clock(result.issueTime):'Issue time unverified'));
  }catch{
    resetNotice('Could not verify the regional page. Open HRCE and BusPlanner directly. No decision was inferred.');
  }finally{$('fetch').disabled=false}
};

const defaults={delay:'07:35',early:'14:50',lunch:'11:50'};
let previous='';
function plan(){
  const action=$('scenario').value;
  $('travels').hidden=action!=='early';
  const mode=action==='early'&&$('travel').value==='walk'?'lunch':action;
  $('time-box').hidden=!(mode in defaults);
  if(mode!==previous&&mode in defaults)$('usual').value=defaults[mode];
  previous=mode;
  const values={
    delay:['Usual morning bus pickup',config.transitionMinutes,'Pickup moves two hours later. Confirm your stop time and any changes to morning programs.'],
    early:['Usual school dismissal',-config.transitionMinutes,'This is the bus pickup at school. Arrival at home depends on the route.'],
    lunch:['Usual lunch time',0,'Students who do not take the school bus leave at their usual lunch hour.'],
    buses:['Arrange another way','Check that staff are on site before drop-off. Confirm the return trip with the school.'],
    close:['No trip to class','Check the exact school or family in the notice. Ask separately about child care.'],
    winter:['Check your winter stop','A different stop may apply in the morning, afternoon or both. Use the BusPlanner notice for the location and time.']
  };
  const [title,detail,actionNote]=values[mode];
  if(mode in defaults)write('time-label',title);
  write('when',mode in defaults?shift($('usual').value,detail)||'Check the time':title);
  write('advice',(actionNote||detail)+(action==='early'?' For Primary through Grade 6, the school must notify a guardian or designate before release.':''));
}
$('scenario').onchange=$('travel').onchange=$('usual').oninput=plan;
plan();

let version=0,weatherUpdated=0;
const station=$('station'),weather=$('forecast');
for(const [id,name] of config.places)station.add(new Option(name,id));
station.onchange=()=>{
  ++version;weatherUpdated=0;weather.replaceChildren();$('wx').disabled=false;
  $('wx-window').href='/weatherwindow/?place='+station.value;
  $('official-wx').href='https://weather.gc.ca/en/location/index.html?coords='+config.places[station.selectedIndex][2];
};
station.onchange();
$('wx').onclick=async()=>{
  const run=++version,place=station.value;
  weatherUpdated=0;
  $('wx').disabled=true;weather.textContent='Checking Environment Canada…';
  try{
    const raw=await request(config.forecast+place+'?f=json','json');
    if(run!==version)return;
    const data=forecast(raw,place);
    if(!data)throw Error();
    weatherUpdated=data.updated;
    weather.replaceChildren();
    const tiles=add(weather,'div','');tiles.className='hours';
    for(const {t,temp,condition} of data.hours){
      const tile=add(tiles,'div','');
      add(tile,'span',local(t,{weekday:'short',hour:'numeric',timeZoneName:'short'}));
      add(tile,'strong',temp===null?'—':temp+' °C');
      add(tile,'span',condition);
    }
    add(weather,'p',station.selectedOptions[0].text+' · ECCC city page updated '+clock(data.updated)+'.').className='small';
  }catch{
    if(run===version)weather.textContent='Forecast unavailable or out of date. Check Environment Canada directly.';
  }finally{if(run===version)$('wx').disabled=false}
};
function expire(){
  const now=Date.now();
  if(day(now)!==today){
    if($('date').value===today)$('date').value=day(now);
    today=day(now);showCalendar();
  }
  if(checked&&(now<checked||day(checked)!==today||now-checked>=config.noticeAgeMinutes*60000))resetNotice('The previous check expired. Check HRCE again.');
  if(weatherUpdated&&(now-weatherUpdated>config.weatherAgeMinutes*60000||weatherUpdated>now+300000)){
    weatherUpdated=0;weather.textContent='Forecast expired. Check again.';
  }
}
setInterval(expire,30000);
document.addEventListener('visibilitychange',expire);
window.addEventListener('pageshow',expire);

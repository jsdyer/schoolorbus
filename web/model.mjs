import {config,winterFamilies} from './config.mjs';
const zone='America/Halifax';
export function local(t, options) {
  return new Intl.DateTimeFormat('en-CA',{timeZone:zone,...options}).format(t);
}
export function day(t=Date.now()) {
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(t);
  return ['year','month','day'].map(k=>parts.find(v=>v.type===k).value).join('-');
}
export function longDay(iso){
  return local(Date.parse(iso+'T12:00:00Z'),{weekday:'short',month:'short',day:'numeric',year:'numeric'});
}
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
export function findSchools(schools,query) {
  const q=query.trim().split(/\s+/).map(fold).filter(Boolean);
  if(!q.length&&query.trim())return [];
  return schools.filter(s=>q.every(t=>[s.name,s.community,s.family].some(x=>fold(x).includes(t))));
}
export function compass(name) {
  const query=name.split(' (')[0].replace(/Elem\.$/,'Elementary')
    .replace(' Jr ',' Junior ').replace(' Sr ',' Senior ').replace('Robert Kemp','Robert K')
    .replace(/ (School|Elementary)$/,'').replace(/['’]/g,' ').replaceAll('.',' ').replaceAll('-',' ').replace(/\s+/g,' ').trim();
  return 'https://coolcode.ca/schoolcompass/?'+new URLSearchParams({province:'NS',board:'Halifax Regional Centre for Education',query});
}

export function calendar(iso,school) {
  if(!/^\d{4}-\d\d-\d\d$/.test(iso)||iso<config.calendarFrom||iso>config.calendarTo)return 'Outside the 2026–27 calendar. Check the school year with HRCE.';
  const match=config.calendar.find(([a,b])=>iso>=a&&iso<=b);
  if(!match)return [0,6].includes(new Date(iso+'T12:00:00Z').getUTCDay())?'Weekend. Check directly for activities.':'No general break listed. Check your school for local changes.';
  const [,,label,level]=match;
  if(level==='all')return 'No classes scheduled · '+label;
  if(level==='note')return label+'. Check your school’s timetable.';
  const group=level==='senior'?'high school only':'elementary, middle and junior high only';
  const hint=school&&school.level.includes('Senior')&&school.level.includes('Junior')?' Check the grade at this shared site.':'';
  return label+' · no classes for '+group+'.'+hint;
}
export function shift(value,minutes) {
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))return null;
  const [h,m]=value.split(':').map(Number);
  const total=h*60+m+minutes;
  if(total<0||total>=1440)return null;
  const hours=Math.floor(total/60);
  return (hours%12||12)+':'+String(total%60).padStart(2,'0')+(hours>=12?' pm':' am');
}
export function replay(record,family){
  if(!winterFamilies.includes(family))return ['Unclassified','See the original notice for this school.'];
  if(record.type==='early')return ['Opened, then dismissed early','Bused students left two hours before regular dismissal. Other students left at lunch.'];
  if(record.type==='all')return ['Classes cancelled','Region-wide decision.'];
  if(record.type==='split'&&record.closed.includes(family))return ['Closed for the day','The notice included this family.'];
  if(record.type==='split')return ['Two hours late','Morning bus pickups also shifted two hours. Lunch and dismissal stayed at their usual times.'];
  return ['Unclassified','Read the source.'];
}

// A direct name match is a reading aid. It cannot assign a decision to a school.
export function mentions(text,schools){
  const words=' '+text.toLowerCase().replace(/[^a-z0-9]+/g,' ')+' ';
  const named=[...new Set(schools.flatMap(s=>[s.family,s.name]))].filter(label=>
    words.includes(' '+label.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' '));
  const exceptions=/\b(except|excluding|unless|only|some)\b/i.test(text);
  return {named,exceptions};
}

// Never turn an undated heading, a regional exception or an ambiguous clause into a status.
export function classify({heading,body,stamp},now=Date.now()){
  const unknown={verified:false};
  if(!heading||!body||heading.length+body.length>380||/no cancellations|no closures|guidelines/i.test(heading+' '+body))return unknown;
  const date=local(now,{month:'long',year:'numeric',day:'numeric'}).replace(',','');
  const words=(heading+' '+body).replace(/\s+/g,' ').replaceAll(',','').trim();
  const dates=words.match(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2} \d{4}\b/gi)||[];
  if(dates.length!==1||dates[0].toLowerCase()!==date.toLowerCase())return unknown;
  if(/\b(except|excluding|unless|some|selected|famil(?:y|ies)|certain|other|tomorrow|yesterday|update|correction|revised|cancelled notice|rescinded|may|could|will decide|possible|if|not|remain|reopen|only)\b/i.test(words.replace(dates[0],'')))return unknown;
  const patterns=[
    [/\ball (?:hrce )?schools are closed for the day[.!]?$/i,'Closed for the day','Check route notices','See closure notice'],
    [/\ball (?:hrce )?schools are open (?:but |and )?all (?:school )?buses are cancelled for the day[.!]?$/i,'Open per notice','All buses cancelled','Unverified'],
    [/\ball (?:hrce )?schools are delayed in opening by two hours and bus pickups are delayed by two hours[.!]?$/i,'Two hours late','Pickup two hours late','Unverified'],
    [/\ball (?:hrce )?schools are open but will dismiss students early[.!]?$/i,'Open per notice','See dismissal notice','Early dismissal']
  ];
  const normalized=words.replace(dates[0],'').replace(/\s+/g,' ').trim();
  const pattern=patterns.find(([regex])=>regex.test(normalized));
  if(!pattern)return unknown;
  const prefix=normalized.split(/\ball (?:hrce )?schools are/i)[0];
  if(!/^(?:[\s.:–—-]|announcement|school cancellations|hrce|weather|today|for|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)*$/i.test(prefix))return unknown;
  const issued=Date.parse(stamp);
  const issueTime=Number.isFinite(issued)&&/(Z|[+-]\d\d:\d\d)$/.test(stamp)&&issued<=now&&day(issued)===day(now)?issued:null;
  if(stamp&&issueTime===null)return unknown;
  return {verified:true,values:pattern.slice(1),issueTime};
}
export function forecast(data,id,now=Date.now()) {
  const p=data?.properties,updated=Date.parse(p?.lastUpdated);
  if(p?.identifier!==id||!config.places.some(([key,name])=>id===key&&p.name?.en===name)||!Number.isFinite(updated)
    ||updated>now+5*60000||now-updated>config.weatherAgeMinutes*60000||!Array.isArray(p.hourlyForecastGroup?.hourlyForecasts))return null;
  const hours=p.hourlyForecastGroup.hourlyForecasts.flatMap(row=>{
    const t=Date.parse(row?.timestamp),c=row?.temperature;
    if(!Number.isFinite(t)||t<now||t>=now+86400000||!config.forecastHours.includes(Number(local(t,{hour:'2-digit',hourCycle:'h23'}))))return [];
    const temp=c?.units?.en==='C'&&Number.isFinite(c?.value?.en)?c.value.en:null;
    return [{t,temp,condition:typeof row.condition?.en==='string'?row.condition.en:'No description'}];
  }).sort((a,b)=>a.t-b.t);
  return hours.length?{hours,updated}:null;
}

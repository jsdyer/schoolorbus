import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendar,classify,compass,day,findSchools,forecast,local,mentions,replay,shift} from '../web/model.mjs';
import {archive,config,winterFamilies} from '../web/config.mjs';

const data=JSON.parse(readFileSync(new URL('../web/schools.json',import.meta.url)));
const schools=data.schools;
const now=Date.parse('2026-12-21T08:51:00Z');
test('search covers joined attributes, punctuation and extra schools',()=>{
  assert.ok(config.examples.every(id=>schools.some(s=>s.id===id)));
  assert.deepEqual(findSchools(schools,'AJ smeltzer sackville').map(x=>x.name),['A.J. Smeltzer Junior High']);
  assert.equal(findSchools(schools,'---').length,0);
  assert.equal(findSchools(schools,'no such listing').length,0);
  assert.equal(findSchools(schools,'').length,schools.length);
  const extra={name:'L’École-test',community:'New Town',family:'New Family'};
  assert.deepEqual(findSchools([...schools,extra],'école town family'),[extra]);
  assert.ok(findSchools(schools,'Bedford').length>1);
});
test('School Compass receives only the normalized public listing and NS board',()=>{
  for(const school of schools){
    const link=new URL(compass(school.name));
    assert.equal(link.origin,'https://coolcode.ca');
    assert.equal(link.pathname,'/schoolcompass/');
    assert.equal(link.searchParams.get('province'),'NS');
    assert.equal(link.searchParams.get('board'),'Halifax Regional Centre for Education');
    assert.ok(link.searchParams.get('query').length>1);
  }
  assert.equal(new URL(compass('St. Mary’s Elementary (Annex)')).searchParams.get('query'),'St Mary s');
});
test('calendar separates breaks, weekend, grade restrictions and missing data',()=>{
  assert.match(calendar('2026-12-21'),/professional practice/);
  assert.match(calendar('2027-01-03'),/Winter break/);
  assert.match(calendar('2027-01-04'),/First day back/);
  assert.match(calendar('2027-02-01',{level:'Junior High - Senior High'}),/high school only. Check the grade/);
  assert.match(calendar('2027-03-05'),/junior high only/);
  assert.match(calendar('2027-04-03'),/Weekend/);
  assert.match(calendar('2027-04-05'),/No general break/);
  assert.match(calendar('2027-06-30'),/Last day/);
  assert.match(calendar('2027-07-01'),/Outside/);
  assert.match(calendar(''),/Outside/);
  for(const [i,[a,b]] of config.calendar.entries()){
    assert.ok(a<=b&&a>=config.calendarFrom&&b<=config.calendarTo);
    if(i)assert.ok(a>config.calendar[i-1][1]);
  }
});
test('morning pickup, early dismissal at school and lunch hour are different calculations',()=>{
  assert.equal(shift('07:35',120),'9:35 am');
  assert.equal(shift('14:50',-120),'12:50 pm');
  assert.equal(shift('11:05',0),'11:05 am');
  assert.equal(shift('00:00',0),'12:00 am');
  for(const [start,offset] of [['23:00',120],['01:50',-120],['25:00',120],['',120]])assert.equal(shift(start,offset),null);
});
test('Atlantic calendar day includes winter and daylight boundaries',()=>{
  assert.equal(day(Date.parse('2026-12-22T03:59:59Z')),'2026-12-21');
  assert.equal(day(Date.parse('2026-06-22T03:00:00Z')),'2026-06-22');
  assert.equal(local(now,{hour:'numeric',hourCycle:'h23'}),'04');
});
const prefix='Monday, December 21, 2026. ';
const closed='All HRCE schools are closed for the day.';
const check=(statement,stamp)=>classify({heading:'Announcement',body:statement,stamp},now);
test('only specific same-day regional decisions set labels, each independently',()=>{
  const r=check(prefix+closed,'2026-12-21T04:05:00-04:00');
  assert.ok(r.verified);
  assert.equal(r.issueTime,Date.parse('2026-12-21T08:05:00Z'));
  assert.deepEqual(r.values,['Closed for the day','Check route notices','See closure notice']);
  assert.deepEqual(check(prefix+'All HRCE schools are open but all buses are cancelled for the day.').values,['Open per notice','All buses cancelled','Unverified']);
  assert.equal(check(prefix+'All schools are delayed in opening by two hours and bus pickups are delayed by two hours.').values[1],'Pickup two hours late');
  assert.equal(check(prefix+'All HRCE schools are open but will dismiss students early.').values[2],'Early dismissal');
  assert.equal(check(prefix+closed).issueTime,null);
});
test('default, undated, stale, conditional, multiple and conflicting decisions stay unverified',()=>{
  for(const message of ['No cancellations',closed,'December 20, 2026 '+closed,'December 21, 2025 '+closed,
    prefix+'No closures',prefix+'Possibly '+closed,prefix+'Bus delays. '+closed,prefix+'If it snows, '+closed,
    prefix+closed+' Except Bay View.',prefix+closed+' Reopening later.',prefix+closed+prefix+closed,
    prefix+closed+' School starts two hours late.',prefix+'Some schools may close.']){
      assert.equal(check(message).verified,false,message);
  }
  for(const timestamp of ['2026-12-21T03:05:00Z','2026-12-22T09:00:00Z','invalid'])assert.equal(check(prefix+closed,timestamp).verified,false);
});
test('forecast requires fresh and matching place, real hours and Celsius units',()=>{
  const p={identifier:'ns-19',name:{en:'Halifax'},lastUpdated:new Date(now).toISOString(),
    hourlyForecastGroup:{hourlyForecasts:[7,11,12,15,19,20].map(hour=>({
      timestamp:'2026-12-21T'+String(hour).padStart(2,'0')+':00:00Z',temperature:{value:{en:-3},units:{en:hour===15?'F':'C'}},condition:{en:'Flurries'}
    }))}};
  const run=()=>forecast({properties:p},'ns-19',now);
  assert.deepEqual(run().hours.map(h=>h.temp),[-3,null,-3]);
  assert.equal(forecast({properties:p},'ns-40',now),null);
  p.name.en='Other';assert.equal(run(),null);p.name.en='Halifax';
  p.lastUpdated='2026-12-21T01:00:00Z';assert.equal(run(),null);
  p.lastUpdated='2026-12-22T01:00:00Z';assert.equal(run(),null);
  assert.equal(forecast({},'ns-19',now),null);
});
test('historical split decisions stay separate from new families',()=>{
  const feb=archive.find(d=>d.date==='2026-02-02');
  assert.equal(replay(feb,'Bay View')[0],'Closed for the day');
  assert.equal(replay(feb,'Citadel High')[0],'Two hours late');
  assert.equal(replay(feb,'New Family')[0],'Unclassified');
  assert.match(replay(archive.find(d=>d.type==='early'),'Citadel High')[0],/early/);
  assert.match(replay(archive.find(d=>d.type==='all'),'Citadel High')[0],/cancelled/);
  for(const d of archive){
    assert.ok(d.source.startsWith('https://'));
    assert.ok((d.closed||[]).every(name=>winterFamilies.includes(name)));
  }
});

test('an exception may name several families without assigning them any status',()=>{
  const text='All closed except Bay View, Citadel High.';
  const result=mentions(text,schools);
  assert.ok(result.named.includes('Bay View')&&result.named.includes('Citadel High'));
  assert.ok(result.exceptions);
  assert.equal(check(prefix+text).verified,false);
});

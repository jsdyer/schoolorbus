import {archive,winterFamilies as families} from './config.mjs';
import {longDay,replay} from './model.mjs';

const $=id=>document.getElementById(id);
function draw(){
  const record=archive.find(d=>d.date===$('day').value);
  for(const key of ['first','second']){
    const [title,detail]=replay(record,$(key).value);
    $(key+'-date').textContent=longDay(record.date);
    $(key+'-result').textContent=title;
    $(key+'-reason').textContent=detail;
  }
  $('reason').textContent=record.reason;
  $('story').textContent=record.outlet+' · '+longDay(record.date)+' · '+record.at;
  $('story').href=record.source;
}
function init(){
  const presets={first:'Bay View',second:'Citadel High'};
  if(!Object.values(presets).every(x=>families.includes(x)))throw Error();
  for(const key in presets){
    $(key).replaceChildren(...families.map(f=>new Option(f,f)));
    $(key).value=presets[key];
  }
  $('day').replaceChildren(...archive.map(d=>new Option(longDay(d.date),d.date)));
  $('day').value='2026-02-02';
  for(const id of ['day','first','second']){
    $(id).onchange=draw;$(id).disabled=false;
  }
  draw();
}
init();

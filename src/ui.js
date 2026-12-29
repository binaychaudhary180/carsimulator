import { ROADS } from './world.js';

export function createUI(actions) {
  const $=id=>document.getElementById(id);
  const read=(key,fallback)=>{
    try { const v=localStorage.getItem('openroad.'+key); return v===null?fallback:JSON.parse(v); }
    catch { return fallback; }
  };
  const save=(key,value)=>{try {localStorage.setItem('openroad.'+key,JSON.stringify(value));} catch {}};
  let sound=read('sound',true)===true;
  let quality=read('quality',matchMedia('(pointer: coarse)').matches?'low':'high')==='low'?'low':'high';
  let mode='start', settingsFrom='start';
  const rpm=$('rpm');
  const bars=Array.from({length:24},()=>{const el=document.createElement('i');rpm.append(el);return el;});
  const map=$('map'), ctx=map.getContext('2d');
  const base=document.createElement('canvas');base.width=220;base.height=220;
  const b=base.getContext('2d'), scale=220/420;
  const coord=v=>(v+210)*scale;
  b.fillStyle='#748a66';b.fillRect(0,0,220,220);
  b.fillStyle='#a9b3a3';
  for(let x=-120;x<=120;x+=80) for(let z=-120;z<=120;z+=80) {
    b.fillRect(coord(x-31),coord(z-31),62*scale,62*scale);
    b.fillStyle='#889780';b.fillRect(coord(x-28),coord(z-28),56*scale,56*scale);
    b.fillStyle='#a9b3a3';
  }
  b.fillStyle='#3c5056';
  for(const r of ROADS) {
    b.fillRect(coord(r-7),0,14*scale,220);
    b.fillRect(0,coord(r-7),220,14*scale);
  }
  function syncSettings() {
    $('sound-setting').checked=sound;
    $('sound').textContent=sound?'♪':'×';
    $('sound').setAttribute('aria-label',sound?'Mute sound':'Enable sound');
    $('quality').value=quality;
  }
  function toggleSound(value) {
    sound=value;save('sound',sound);syncSettings();actions.audio(sound);
  }
  function show(next) {
    mode=next;
    document.body.dataset.mode=next;
    $('start').hidden=next!=='start';
    $('hud').hidden=next==='start'||(next==='settings' && settingsFrom==='start');
    $('modal').hidden=next!=='paused' && next!=='settings';
    $('pause-actions').hidden=next!=='paused';
    $('settings-content').hidden=next!=='settings';
    $('dialog-title').textContent=next==='settings'?'Settings':'Paused';
    actions.mode(next);
    if(next==='paused') $('resume').focus();
    if(next==='settings') $('sound-setting').focus();
  }
  function settings(from) {settingsFrom=from;show('settings');}
  $('play').onclick=()=>show('playing');
  $('start-settings').onclick=()=>settings('start');
  $('pause-btn').onclick=()=>{if(mode==='playing') show('paused');};
  $('resume').onclick=()=>show('playing');
  $('reset').onclick=()=>{actions.reset();show('playing');};
  $('main-menu').onclick=()=>{actions.reset();show('start');};
  $('pause-settings').onclick=()=>settings('paused');
  $('settings-back').onclick=()=>show(settingsFrom);
  $('sound').onclick=()=>toggleSound(!sound);
  $('sound-setting').onchange=e=>toggleSound(e.target.checked);
  $('quality').onchange=e=>{quality=e.target.value;save('quality',quality);actions.quality(quality);};
  syncSettings();
  return {
    get mode(){return mode;}, get sound(){return sound;}, get quality(){return quality;},
    init(){show('start');},
    pause(){
      if(mode==='playing') show('paused');
      else if(mode==='paused') show('playing');
      else if(mode==='settings') show(settingsFrom);
    },
    camera(modeName){$('camera-label').textContent=modeName==='hood'?'HOOD CAMERA':'CHASE CAMERA';},
    update(car,input) {
      $('speed').textContent=Math.round(Math.abs(car.speed)*3.6);
      $('gear').textContent=car.speed>0.3?'D':car.speed<-.3?'R':'N';
      $('distance').textContent=(car.distance/1000).toFixed(2)+' km';
      $('brake').textContent=input.handbrake?'HANDBRAKE ON':'HANDBRAKE OFF';
      const level=Math.min(24,3+Math.abs(car.speed)/44*19+(input.gas?2:0));
      bars.forEach((bar,i)=>bar.classList.toggle('lit',i<level));
      ctx.drawImage(base,0,0);
      ctx.save();ctx.translate(coord(car.x),coord(car.z));ctx.rotate(-car.yaw);
      ctx.fillStyle='#f4d28c';ctx.strokeStyle='#24363a';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
  };
}

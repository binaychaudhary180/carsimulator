export function createControls(onAction) {
  const held=new Set(), pointers=new Map();
  let active=false;
  const keys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyC','KeyR','Escape']);
  const down=e=>{
    if(!keys.has(e.code)) return;
    if(active || e.code==='Escape') e.preventDefault();
    if(!active && e.code!=='Escape') return;
    if(!e.repeat) {
      if(e.code==='Escape') onAction('pause');
      if(active && e.code==='KeyC') onAction('camera');
      if(active && e.code==='KeyR') onAction('reset');
    }
    if(active) held.add(e.code);
  };
  const up=e=>held.delete(e.code);
  function clear() {
    held.clear(); pointers.clear();
    document.querySelectorAll('[data-control].pressed').forEach(b=>b.classList.remove('pressed'));
  }
  window.addEventListener('keydown',down);
  window.addEventListener('keyup',up);
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) clear();});
  for(const button of document.querySelectorAll('[data-control]')) {
    button.addEventListener('pointerdown',e=>{
      if(!active) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,button);
      button.classList.add('pressed');
    });
    const release=e=>{
      pointers.delete(e.pointerId);
      if(!Array.from(pointers.values()).includes(button)) button.classList.remove('pressed');
    };
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',release);
    button.addEventListener('contextmenu',e=>e.preventDefault());
  }
  return {
    setActive(value) { active=value; clear(); },
    clear,
    read() {
      const touch=new Set(Array.from(pointers.values(),b=>b.dataset.control));
      const has=(...codes)=>codes.some(c=>held.has(c));
      return {
        gas:has('KeyW','ArrowUp')||touch.has('gas'),
        brake:has('KeyS','ArrowDown')||touch.has('brake'),
        left:has('KeyA','ArrowLeft')||touch.has('left'),
        right:has('KeyD','ArrowRight')||touch.has('right'),
        handbrake:has('Space')||touch.has('handbrake')
      };
    }
  };
}

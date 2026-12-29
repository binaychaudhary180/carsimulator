import * as THREE from 'three';
import { createWorld } from './world.js';
import { createCar, Vehicle } from './car.js';
import { createControls } from './controls.js';
import { createUI } from './ui.js';
import './style.css';

function engineAudio() {
  let context, oscillator, harmonic, filter, gain;
  function start() {
    if(!context) {
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio) return;
      try {
        context=new Audio();
        oscillator=context.createOscillator();oscillator.type='sawtooth';
        harmonic=context.createOscillator();harmonic.type='triangle';
        filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=260;
        gain=context.createGain();gain.gain.value=0;
        oscillator.connect(filter);harmonic.connect(filter);filter.connect(gain);gain.connect(context.destination);
        oscillator.start();harmonic.start();
      } catch { return; }
    }
    if(context.state==='suspended') context.resume().catch(()=>{});
  }
  return {
    start,
    update(enabled,speed,gas) {
      if(!context || !gain) return;
      const t=context.currentTime, f=42+Math.abs(speed)*2.8+(gas?16:0);
      oscillator.frequency.setTargetAtTime(f,t,0.08);
      harmonic.frequency.setTargetAtTime(f*2,t,0.08);
      filter.frequency.setTargetAtTime(180+Math.abs(speed)*9+(gas?100:0),t,0.1);
      gain.gain.setTargetAtTime(enabled?0.035:0,t,0.08);
    }
  };
}

function boot() {
  const canvas=document.getElementById('scene');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xb9d7df);
  scene.fog=new THREE.FogExp2(0xb9d7df,0.0034);
  const camera=new THREE.PerspectiveCamera(60,1,0.08,700);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(530,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{top:{value:new THREE.Color(0x619bbd)},horizon:{value:new THREE.Color(0xb9d7df)}},
    vertexShader:'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 top; uniform vec3 horizon; varying vec3 p; void main(){float h=normalize(p).y; gl_FragColor=vec4(mix(horizon,top,smoothstep(0.0,0.8,h)),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
  }));
  scene.add(sky);
  scene.add(new THREE.HemisphereLight(0xd8ecf3,0xb2aa8c,2.0));
  const sun=new THREE.DirectionalLight(0xffe1b0,2.4);
  sun.castShadow=true;
  sun.shadow.camera.left=-40;sun.shadow.camera.right=40;
  sun.shadow.camera.top=40;sun.shadow.camera.bottom=-40;
  sun.shadow.camera.near=1;sun.shadow.camera.far=180;
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-0.0005;
  scene.add(sun,sun.target);
  const colliders=createWorld(scene);
  const vehicle=new Vehicle(colliders);
  const car=createCar();scene.add(car.root);
  const audio=engineAudio();
  let view='chase', ui, controls;
  function quality(level) {
    const high=level==='high';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,high?1.75:1));
    renderer.shadowMap.enabled=high;
    sun.shadow.mapSize.set(high?1024:512,high?1024:512);
    sun.shadow.needsUpdate=true;
    resize();
  }
  function resize() {
    const w=window.innerWidth,h=window.innerHeight;
    renderer.setSize(w,h,false);camera.aspect=w/h;
    camera.fov=Math.min(92,Math.max(60,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(Math.PI/6)*0.65/camera.aspect))));
    camera.updateProjectionMatrix();
  }
  function reset() {vehicle.reset();view='chase';ui.camera(view);snap=true;}
  controls=createControls(action=>{
    if(action==='pause') ui.pause();
    if(action==='reset') reset();
    if(action==='camera') {view=view==='chase'?'hood':'chase';ui.camera(view);}
  });
  document.getElementById('camera-label').onclick=()=>{
    if(ui.mode==='playing') {view=view==='chase'?'hood':'chase';ui.camera(view);}
  };
  ui=createUI({
    reset,quality,
    audio(enabled){if(enabled) audio.start();},
    mode(mode) {
      controls.setActive(mode==='playing');
      if(mode==='playing') {if(ui.sound) audio.start();snap=true;}
      else audio.update(false,0,false);
    }
  });
  let snap=true;
  quality(ui.quality);ui.init();
  window.addEventListener('resize',resize);
  window.addEventListener('blur',()=>{if(ui.mode==='playing') ui.pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && ui.mode==='playing') ui.pause();});
  const desired=new THREE.Vector3(), target=new THREE.Vector3(), look=new THREE.Vector3();
  const forward=new THREE.Vector3(), right=new THREE.Vector3(), origin=new THREE.Vector3();
  const ray=new THREE.Ray(), hitPoint=new THREE.Vector3(), bounds=new THREE.Box3();
  let last=0, accumulator=0, hudTime=0;
  function frame(ms) {
    requestAnimationFrame(frame);
    if(document.hidden) {last=0;accumulator=0;return;}
    const dt=last?Math.min((ms-last)/1000,0.05):0;last=ms;
    const input=controls.read();
    if(ui.mode==='playing') {
      accumulator+=dt;
      while(accumulator>=1/120) {vehicle.step(1/120,input);accumulator-=1/120;}
    } else accumulator=0;
    car.update(vehicle,dt,ui.mode==='playing' && (input.brake || input.handbrake));
    forward.set(-Math.sin(vehicle.yaw),0,-Math.cos(vehicle.yaw));
    right.set(Math.cos(vehicle.yaw),0,-Math.sin(vehicle.yaw));
    origin.set(vehicle.x,0,vehicle.z);
    if(ui.mode==='start' || (ui.mode==='settings' && document.body.dataset.mode==='settings' && document.getElementById('hud').hidden)) {
      if(camera.aspect<0.85) {
        desired.copy(origin).addScaledVector(right,2.4).addScaledVector(forward,-11.5);desired.y=3.5;
        target.copy(origin).addScaledVector(forward,1.0);target.y=2.15;
      } else {
        desired.copy(origin).addScaledVector(right,6.3).addScaledVector(forward,-9.2);desired.y=3.6;
        target.copy(origin).addScaledVector(right,-5.2).addScaledVector(forward,0.5);target.y=1.6;
      }
    } else if(view==='hood') {
      desired.copy(origin).addScaledVector(forward,1.05);desired.y=1.33;
      target.copy(origin).addScaledVector(forward,18);target.y=1.2;
    } else {
      const portrait=Math.max(1,Math.min(1.55,0.55/camera.aspect));
      desired.copy(origin).addScaledVector(forward,-(6.7+Math.abs(vehicle.speed)*0.035)*portrait);desired.y=(2.8+Math.abs(vehicle.speed)*0.012)*portrait;
      target.copy(origin).addScaledVector(forward,3.0);target.y=1.0;
      // Keep the chase camera on the near side of buildings.
      const delta=desired.clone().sub(origin);delta.y=0;
      const length=delta.length();delta.normalize();
      ray.set(new THREE.Vector3(origin.x,1.5,origin.z),delta);
      let nearest=length;
      for(const c of colliders) {
        bounds.min.set(c.x-c.hx,0,c.z-c.hz);
        bounds.max.set(c.x+c.hx,50,c.z+c.hz);
        if(ray.intersectBox(bounds,hitPoint)) nearest=Math.min(nearest,ray.origin.distanceTo(hitPoint)-0.5);
      }
      if(nearest<length) {desired.x=origin.x+delta.x*Math.max(1.5,nearest);desired.z=origin.z+delta.z*Math.max(1.5,nearest);}
    }
    if(snap) {camera.position.copy(desired);look.copy(target);snap=false;}
    else {
      camera.position.lerp(desired,1-Math.exp(-dt*5));
      look.lerp(target,1-Math.exp(-dt*7));
    }
    camera.lookAt(look);
    car.root.visible=!(view==='hood' && camera.position.distanceTo(origin)<2.1 && ui.mode!=='start');
    sky.position.copy(camera.position);
    sun.position.set(vehicle.x-35,65,vehicle.z+25);
    sun.target.position.set(vehicle.x,0,vehicle.z);
    audio.update(ui.sound && ui.mode==='playing',vehicle.speed,input.gas);
    hudTime+=dt;
    if(hudTime>=0.08) {ui.update(vehicle,input);hudTime=0;}
    renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    document.getElementById('error-text').textContent='The graphics context was lost. Reload to restart the 3D view.';
    document.getElementById('error').hidden=false;
    if(ui.mode==='playing') ui.pause();
  });
}

try { boot(); }
catch(error) {
  console.error(error);
  document.getElementById('error-text').textContent='WebGL could not initialize. Enable hardware acceleration or try a browser with WebGL support.';
  document.getElementById('error').hidden=false;
}

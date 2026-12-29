import * as THREE from 'three';
import { LIMIT } from './world.js';

export function createCar() {
  const root=new THREE.Group();
  function mesh(geometry,color,parent=root,options={}) {
    const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:0.45,...options}));
    m.castShadow=true;
    parent.add(m);
    return m;
  }
  function box(w,h,d,x,y,z,color,parent=root,options={}) {
    const m=mesh(new THREE.BoxGeometry(w,h,d),color,parent,options);
    m.position.set(x,y,z);
    return m;
  }
  function hull(rings,color) {
    const vertices=[];
    for (const [z,w,low,high] of rings) vertices.push(-w,low,z,w,low,z,w,high,z,-w,high,z);
    const indices=[0,2,1,0,3,2];
    for(let i=0;i<rings.length-1;i++) for(let j=0;j<4;j++) {
      const a=i*4+j,b=i*4+(j+1)%4,c=b+4,d=a+4;
      indices.push(a,b,d,b,c,d);
    }
    const n=(rings.length-1)*4;
    indices.push(n,n+1,n+2,n,n+2,n+3);
    const g=new THREE.BufferGeometry();
    g.setIndex(indices);
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();
    return mesh(g,color,root,{side:THREE.DoubleSide,metalness:0.25});
  }
  const red=0xc74b30, dark=0x202c32;
  box(1.72,0.22,3.85,0,0.39,0,dark);
  hull([[-2.12,0.76,0.46,0.72],[-1.65,0.94,0.44,0.95],[-0.55,0.96,0.44,1.02],[1.45,0.95,0.46,0.96],[2.05,0.83,0.49,0.8]],red);
  hull([[-0.91,0.76,0.98,1.02],[-0.32,0.64,1.0,1.57],[0.77,0.65,1.0,1.57],[1.27,0.77,0.97,1.04]],0x284653);
  box(1.29,0.075,1.12,0,1.59,0.22,red);
  // Rear glass louvers and window pillars.
  for(let i=0;i<5;i++) {
    const z=0.82+i*0.09, y=1.55-i*0.09;
    box(1.23,0.025,0.055,0,y,z,0x38454a);
  }
  for(const s of [-1,1]) {
    const pillar=box(0.065,0.48,0.09,s*0.72,1.28,0.76,red);
    pillar.rotation.z=s*0.12;
  }
  for(const s of [-1,1]) {
    box(0.13,0.15,0.28,s*0.98,1.06,-0.56,red);
    box(0.035,0.055,0.29,s*0.958,0.94,0.64,0xd9b9a0);
    box(0.08,0.12,2.45,s*0.94,0.48,0.08,dark);
    box(0.48,0.12,0.09,s*0.49,0.75,-2.105,0xe8e5bb,root,{emissive:0x5a5030});
  }
  box(1.48,0.13,0.13,0,0.51,-2.1,dark);
  box(1.56,0.13,0.13,0,0.52,2.06,dark);
  box(0.42,0.13,0.04,0,0.65,2.145,0xc8c2a8);
  box(1.25,0.065,0.25,0,0.93,1.84,red);
  for(const s of [-1,1]) {
    box(0.2,0.1,0.18,s*0.56,0.44,2.1,0x788486);
    box(0.14,0.055,0.02,s*0.56,0.44,2.2,dark);
  }
  const brakeLights=[];
  for(const s of [-1,1]) {
    const m=box(0.52,0.15,0.085,s*0.52,0.77,2.06,0xa62b21,root,{emissive:0x380800});
    brakeLights.push(m);
  }
  const wheels=[];
  for(const x of [-0.91,0.91]) for(const z of [-1.32,1.31]) {
    const pivot=new THREE.Group();
    pivot.position.set(x,0.39,z);
    root.add(pivot);
    const spin=new THREE.Group();
    pivot.add(spin);
    const tire=mesh(new THREE.CylinderGeometry(0.38,0.38,0.23,18),0x22282b,spin);
    tire.rotation.z=Math.PI/2;
    const rim=mesh(new THREE.CylinderGeometry(0.23,0.23,0.242,12),0x9ba6a6,spin,{metalness:0.65});
    rim.rotation.z=Math.PI/2;
    const hub=mesh(new THREE.CylinderGeometry(0.095,0.095,0.25,8),dark,spin);
    hub.rotation.z=Math.PI/2;
    for(let i=0;i<3;i++) {
      const spoke=box(0.25,0.035,0.39,0,0,0,dark,spin);
      spoke.rotation.x=i*Math.PI/3;
    }
    wheels.push({pivot,spin,front:z<0});
  }
  let rotation=0;
  return {root, update(state,dt,braking) {
    root.position.set(state.x,0.08,state.z);
    root.rotation.y=state.yaw;
    rotation-=state.speed*dt/0.38;
    for(const w of wheels) {
      w.spin.rotation.x=rotation;
      w.pivot.rotation.y=w.front ? state.steer*0.48 : 0;
    }
    for(const m of brakeLights) m.material.emissive.setHex(braking?0xe53717:0x380800);
  }};
}

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export class Vehicle {
  constructor(colliders=[]) { this.colliders=colliders; this.reset(); }
  reset() {
    this.x=0; this.z=35; this.yaw=0; this.speed=0; this.steer=0;
    this.distance=0; this.stuck=0;
  }
  step(dt,input) {
    const target=Number(input.left)-Number(input.right);
    this.steer+=(target-this.steer)*Math.min(1,dt*6);
    const gas=!!input.gas, brake=!!input.brake;
    let acceleration=0;
    if(gas!==brake) {
      if(gas) acceleration=this.speed < -0.15 ? 15 : 8.5;
      else acceleration=this.speed > 0.15 ? -17 : -4.8;
    }
    const old=this.speed;
    this.speed+=acceleration*dt;
    if((gas!==brake) && old*this.speed<0 && Math.abs(old)>0.15) this.speed=0;
    const drag=(0.65+0.0038*this.speed*this.speed)*(input.handbrake?3.7:1)*dt;
    if(Math.abs(this.speed)<=drag) this.speed=0;
    else this.speed-=Math.sign(this.speed)*drag;
    this.speed=clamp(this.speed,-10,44);
    const grip=input.handbrake?0.57:1;
    this.yaw+=this.steer*this.speed*0.105*grip/(1+Math.abs(this.speed)*0.035)*dt;
    const nx=this.x-Math.sin(this.yaw)*this.speed*dt;
    const nz=this.z-Math.cos(this.yaw)*this.speed*dt;
    const radius=1.05;
    const hit= Math.abs(nx)>LIMIT-2 || Math.abs(nz)>LIMIT-2 ||
      this.colliders.some(c=>Math.abs(nx-c.x)<c.hx+radius && Math.abs(nz-c.z)<c.hz+radius);
    if(hit) {
      this.speed*=-0.22;
      this.stuck+=dt;
    } else {
      this.distance+=Math.hypot(nx-this.x,nz-this.z);
      this.x=nx; this.z=nz;
      if(Math.abs(this.speed)>0.5) this.stuck=0;
    }
    if(!Number.isFinite(this.x+this.z+this.yaw+this.speed) || this.stuck>2) this.reset();
  }
}

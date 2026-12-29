import * as THREE from 'three';

export const ROADS = [-160, -80, 0, 80, 160];
export const LIMIT = 196;

export function createWorld(scene) {
  let seed = 43171;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const choose = a => a[Math.floor(random() * a.length)];
  const colliders = [];
  const batches = new Map();
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const cone = new THREE.ConeGeometry(1, 1, 7);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 7);
  const crown = new THREE.IcosahedronGeometry(1, 1);
  const geometries = { box: cube, cone, cylinder, crown };
  function piece(kind, color, x, y, z, sx, sy, sz, emissive = false) {
    const key = kind + ':' + color + ':' + emissive;
    if (!batches.has(key)) batches.set(key, { kind, color, emissive, matrices: [] });
    const obj = new THREE.Object3D();
    obj.position.set(x, y, z);
    obj.scale.set(sx, sy, sz);
    obj.updateMatrix();
    batches.get(key).matrices.push(obj.matrix);
  }
  const box = (c,x,y,z,a,b,d,e=false) => piece('box',c,x,y,z,a,b,d,e);
  box(0x718c62, 0,-0.52,0, 440,1,440);
  // Road surfaces are flush at intersections.
  for (const r of ROADS) {
    box(0x39464b, r,0.005,0,14,0.06,408);
    box(0x39464b, 0,0.009,r,408,0.06,14);
  }
  // Zebra crossings at each junction.
  for(const x of ROADS) for(const z of ROADS) {
    for(const side of [-1,1]) for(let stripe=-5;stripe<=5;stripe+=2) {
      box(0xc4cec6,x+stripe,0.057,z+side*9,0.85,0.018,2.4);
      box(0xc4cec6,x+side*9,0.059,z+stripe,2.4,0.018,0.85);
    }
  }
  for (const r of ROADS) {
    for (let t=-200; t<=200; t+=5) {
      if (ROADS.some(q => Math.abs(t-q)<11)) continue;
      box(0xe9c77b,r,0.048,t,0.15,0.018,2.7);
      box(0xe9c77b,t,0.05,r,2.7,0.018,0.15);
    }
    for (let t=-198; t<=198; t+=4) {
      if (ROADS.some(q => Math.abs(t-q)<10)) continue;
      for (const s of [-1,1]) {
        box(0xc7d1cb,r+s*6.35,0.05,t,0.12,0.018,4.02);
        box(0xc7d1cb,t,0.052,r+s*6.35,4.02,0.018,0.12);
      }
    }
  }
  const walls = [0xc4aa91,0xb4c0ba,0xd1bd9e,0x879fa3,0xc6957c];
  for (let ix=0; ix<4; ix++) for (let iz=0; iz<4; iz++) {
    const x=-120+ix*80, z=-120+iz*80;
    box(0xaeb4ab,x,0.09,z,65,0.22,65);
    box(0x81966c,x,0.22,z,61,0.1,61);
    const park = (ix*3+iz*5)%5 === 0;
    if (park) {
      box(0xb1a38b,x,0.29,z,3,0.08,60);
      box(0xb1a38b,x,0.30,z,60,0.08,3);
      for (const dx of [-23,-13,13,23]) for (const dz of [-23,-13,13,23]) {
        const tx=x+dx+(random()-.5)*2, tz=z+dz+(random()-.5)*2;
        const h=3+random()*2;
        piece('cylinder',0x705642,tx,0.3+h/2,tz,0.32,h,0.32);
        piece('cone',choose([0x486c43,0x55794b,0x648552]),tx,h+1.1,tz,2.3,5,2.3);
        colliders.push({x:tx,z:tz,hx:0.55,hz:0.55});
      }
    } else {
      for (const dx of [-15,15]) for (const dz of [-15,15]) {
        const bx=x+dx, bz=z+dz, w=17+random()*5, d=17+random()*5;
        const h=7+Math.floor(random()*6)*3.2;
        const wall=choose(walls);
        box(0x888b82,bx,0.36,bz,w+1,0.25,d+1);
        box(wall,bx,0.4+h/2,bz,w,h,d);
        box(0x536365,bx,h+0.58,bz,w+0.5,0.38,d+0.5);
        box(0x75817d,bx+2,h+1.05,bz,4,0.65,3);
        if(h<15) {
          box(0x67847e,bx,3.5,bz+d/2+0.4,w+0.3,0.22,1.1);
          box(0x536365,bx,0.4+h*0.47,bz,w+0.16,0.18,d+0.16);
        }
        for (let y=2.4; y<h-0.5; y+=3.2) {
          for (let u=-w/2+2; u<w/2-1; u+=3.1) {
            for (const s of [-1,1]) box(0x55757e,bx+u,y,bz+s*(d/2+0.025),1.65,1.35,0.06);
          }
          for (let u=-d/2+2; u<d/2-1; u+=3.1) {
            for (const s of [-1,1]) box(0x55757e,bx+s*(w/2+0.025),y,bz+u,0.06,1.35,1.65);
          }
        }
        colliders.push({x:bx,z:bz,hx:w/2+0.3,hz:d/2+0.3});
      }
    }
    // Street furniture sits on the sidewalk, outside the driving lanes.
    for (const dx of [-31,31]) for (const dz of [-24,24]) {
      const lx=x+dx, lz=z+dz;
      box(0x536263,lx,2.8,lz,0.16,5.2,0.16);
      box(0x536263,lx-Math.sign(dx)*0.6,5.3,lz,1.35,0.14,0.16);
      box(0xf1ddaa,lx-Math.sign(dx)*1.1,5.22,lz,0.7,0.14,0.38,true);
    }
    for(const dx of [-30,30]) for(const dz of [-9,9]) {
      const tx=x+dx,tz=z+dz;
      piece('cylinder',0x705642,tx,1.7,tz,0.23,2.8,0.23);
      piece('crown',choose([0x57774a,0x668650,0x4d7046]),tx,4.1,tz,1.65,2.05,1.65);
      colliders.push({x:tx,z:tz,hx:0.4,hz:0.4});
    }
    box(0x426770,x-31,1.5,z-29,0.12,2.5,0.12);
    box(0x326477,x-31,2.55,z-29,1.8,0.75,0.12);
  }
  // Low perimeter landscaping gives the finite map a visible edge.
  for (const r of [-207,207]) {
    box(0x64785a,r,0.6,0,2,1.2,416);
    box(0x64785a,0,0.6,r,416,1.2,2);
  }
  for (let i=0;i<90;i++) {
    const side=i%4, t=(random()-.5)*450, edge=216+random()*20;
    const x=side<2 ? (side===0?edge:-edge) : t;
    const z=side>=2 ? (side===2?edge:-edge) : t;
    piece('cone',choose([0x53734c,0x607f52,0x6a8657]),x,3,z,3,7+random()*5,3);
  }
  for (const b of batches.values()) {
    const material=new THREE.MeshStandardMaterial({color:b.color, roughness:0.88,
      emissive:b.emissive?0x5d4826:0x000000});
    const mesh=new THREE.InstancedMesh(geometries[b.kind],material,b.matrices.length);
    b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.receiveShadow=true;
    mesh.castShadow=b.kind!=='box' || !b.matrices.length || b.matrices.length<500;
    scene.add(mesh);
  }
  return colliders;
}

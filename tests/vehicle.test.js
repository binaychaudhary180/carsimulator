import test from 'node:test';
import assert from 'node:assert/strict';
import { Vehicle } from '../src/car.js';

const input=(values={})=>({gas:false,brake:false,left:false,right:false,handbrake:false,...values});
function drive(car,seconds,keys) {
  for(let i=0;i<Math.round(seconds*120);i++) car.step(1/120,input(keys));
}

test('accelerates forward, brakes and reverses',()=>{
  const car=new Vehicle();
  drive(car,2,{gas:true});
  assert.ok(car.speed>0 && car.z<35 && car.distance>0);
  drive(car,3,{brake:true});
  assert.ok(car.speed<0);
  assert.ok(car.speed>=-10);
});

test('steering turns left and reset restores spawn',()=>{
  const car=new Vehicle();
  drive(car,1,{gas:true,left:true});
  assert.ok(car.yaw>0 && car.x<0);
  car.reset();
  assert.equal(car.x,0);
  assert.equal(car.z,35);
  assert.equal(car.distance,0);
});

test('collision prevents entering a building',()=>{
  const car=new Vehicle([{x:0,z:30,hx:3,hz:1}]);
  drive(car,2,{gas:true});
  assert.ok(car.z>=32.05);
});

test('coasting slows the car and forward speed stays bounded',()=>{
  const car=new Vehicle();
  drive(car,5,{gas:true});
  assert.ok(car.speed<=44);
  const speed=car.speed;
  drive(car,1,{});
  assert.ok(car.speed<speed);
  car.speed=44;
  drive(car,1,{gas:true});
  assert.ok(car.speed<=44);
});

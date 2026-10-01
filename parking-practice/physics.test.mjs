import assert from 'node:assert/strict';
import {travel,VEHICLE,SCENES,LEVELS,corners,overlapsRect,touchesLine,parked,integrate} from './dist/physics.mjs';
for(const map of ['reverse','parallel'])for(let level=0;level<3;level++){
 const sc=SCENES[map],R=VEHICLE.wheelbase/Math.tan(VEHICLE.maxSteer);let state={...sc.start,v:0,steer:0,gear:'R'};
 const legs=map==='reverse'?[[-Math.PI/2*R,VEHICLE.maxSteer],[-4.1,0]]:[[-.88*R,VEHICLE.maxSteer],[-.88*R,-VEHICLE.maxSteer]];
 for(const [distance,steer]of legs){const n=Math.ceil(Math.abs(distance)/.01);for(let i=0;i<n;i++){state=travel(state,distance/n,steer);assert(!LEVELS[map][level].obstacles.some(r=>overlapsRect(state,r)),`${map} ${level} obstacle`);assert(!sc.lines.some(([x,y,a,b])=>touchesLine(state,{x,y},{x:a,y:b})),`${map} ${level} line`);assert(corners(state).every(p=>p.x>=.6&&p.y>=.6&&p.x<=sc.width-.6&&p.y<=sc.height-.6));}}
 assert(parked(state,sc.bay,sc.heading));console.log(`${map}: level ${level+1} route verified`);
}
const origin={x:2,y:3,theta:.4,steer:.2,v:0,gear:'P'},back=travel(travel(origin,5,.2),-5,.2);assert(Math.hypot(back.x-origin.x,back.y-origin.y)<1e-9);assert(Math.abs(back.theta-origin.theta)<1e-9);
let car={...origin,gear:'D'};for(let i=0;i<300;i++)car=integrate(car,.01,{});assert(Math.abs(car.v-.42)<1e-9);for(let i=0;i<100;i++)car=integrate(car,.01,{brake:true});assert.equal(car.v,0);
assert(overlapsRect({x:1,y:1,theta:0},{x:1,y:.5,w:1,h:1}));assert(!overlapsRect({x:1,y:1,theta:0},{x:10,y:10,w:1,h:1}));
console.log('Geometry reversibility, creep, braking and obstacle overlap passed.');

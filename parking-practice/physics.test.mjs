import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {travel,VEHICLE,SCENES,LEVELS,corners,overlapsRect,touchesLine,parked,integrate,changeGear,sceneFocus,returnSteering} from './dist/physics.mjs';
for(const map of ['reverse','parallel'])for(let level=0;level<3;level++){
 const sc=SCENES[map],R=VEHICLE.wheelbase/Math.tan(VEHICLE.maxSteer);let state={...sc.start,v:0,steer:0,gear:'R'};
 const legs=map==='reverse'?[[-Math.PI/2*R,VEHICLE.maxSteer],[-4.1,0]]:[[-.88*R,VEHICLE.maxSteer],[-.88*R,-VEHICLE.maxSteer]];
 for(const [distance,steer]of legs){const n=Math.ceil(Math.abs(distance)/.01);for(let i=0;i<n;i++){state=travel(state,distance/n,steer);assert(!LEVELS[map][level].obstacles.some(r=>overlapsRect(state,r)),`${map} ${level} obstacle`);assert(!sc.lines.some(([x,y,a,b])=>touchesLine(state,{x,y},{x:a,y:b})),`${map} ${level} line`);assert(corners(state).every(p=>p.x>=.6&&p.y>=.6&&p.x<=sc.width-.6&&p.y<=sc.height-.6));}}
 assert(parked(state,sc.bay,sc.heading));console.log(`${map}: level ${level+1} route verified`);
}
const origin={x:2,y:3,theta:.4,steer:.2,v:0,gear:'P'},back=travel(travel(origin,5,.2),-5,.2);assert(Math.hypot(back.x-origin.x,back.y-origin.y)<1e-9);assert(Math.abs(back.theta-origin.theta)<1e-9);
for(const gear of ['D','R']) {
 let car={...origin,gear,hold:true};
 for(let i=0;i<200;i++)car=integrate(car,.01,{});
 assert.equal(car.v,0);assert.equal(car.x,origin.x);assert.equal(car.y,origin.y);
 for(let i=0;i<100;i++)car=integrate(car,.01,{throttle:true});
 assert(gear==='D'?car.v>0:car.v<0);assert.equal(car.hold,false);
 for(let i=0;i<300;i++)car=integrate(car,.01,{});
 assert(Math.abs(Math.abs(car.v)-.483)<1e-9);
 for(let i=0;i<100;i++)car=integrate(car,.01,{brake:true});
 assert.equal(car.v,0);assert.equal(car.hold,true);
 const stop={...car};
 for(let i=0;i<500;i++)car=integrate(car,.01,{});
 assert.equal(car.x,stop.x);assert.equal(car.y,stop.y);assert.equal(car.v,0);
 car=changeGear(car,gear==='D'?'R':'D');
 assert.equal(car.hold,true);
 for(let i=0;i<100;i++)car=integrate(car,.01,{});
 assert.equal(car.v,0);
 car=integrate(car,.1,{throttle:true,brake:true});assert.equal(car.v,0);
 car=integrate(car,.1,{throttle:true});assert(Math.abs(car.v)>0);assert.equal(car.hold,false);
 assert.equal(changeGear(car,'P'),car,'Moving car must reject shifting');
}

assert(overlapsRect({x:1,y:1,theta:0},{x:1,y:.5,w:1,h:1}));assert(!overlapsRect({x:1,y:1,theta:0},{x:10,y:10,w:1,h:1}));
console.log('Geometry, six parking routes, Auto Hold in D/R, brake priority, restart and shift guard passed.');

for(const scene of Object.values(SCENES)){const f=sceneFocus(scene);assert(f.w<scene.width&&f.h<scene.height);for(const p of corners(scene.start))assert(p.x>f.x&&p.x<f.x+f.w&&p.y>f.y&&p.y<f.y+f.h);assert(scene.bay.x>=f.x&&scene.bay.x+scene.bay.w<=f.x+f.w);assert(scene.bay.y>=f.y&&scene.bay.y+scene.bay.h<=f.y+f.h);}
let fast={...origin,gear:"D",hold:true};for(let i=0;i<500;i++)fast=integrate(fast,.01,{throttle:true});assert(Math.abs(fast.v-2.185)<1e-9);assert(fast.v*3.6<8);console.log("Focused initial view and modest speed increase passed.");

for(const direction of [-1,1])for(const side of [-1,1]){let angle=540*side;for(let i=0;i<80;i++)angle=returnSteering(angle,direction,.01);assert(Math.abs(angle)<320&&Math.sign(angle)===side);const stopped=angle;for(let i=0;i<200;i++)angle=returnSteering(angle,0,.01);assert.equal(angle,stopped);assert.equal(returnSteering(angle,direction,.1,true),angle);for(let i=0;i<500;i++)angle=returnSteering(angle,direction,.01);assert.equal(angle,0);}
assert(Math.abs(returnSteering(400,2,.1))<Math.abs(returnSteering(400,.2,.1)));console.log("Moving-only steering return, hold priority, stop and resume in D/R passed.");

const narrowRoutes=JSON.parse(readFileSync(new URL('./narrow-routes.json',import.meta.url),'utf8'));
for(const [name,legs]of Object.entries(narrowRoutes)){
 const sc=SCENES[name];let state={...sc.start,v:0,steer:0,gear:'P'};
 for(const [distance,steer]of legs){const n=Math.ceil(Math.abs(distance)/.01);for(let i=0;i<n;i++){state=travel(state,distance/n,steer);assert(!LEVELS[name][0].obstacles.some(r=>overlapsRect(state,r)),name+' obstacle');assert(!sc.lines.some(([x,y,a,b])=>touchesLine(state,{x,y},{x:a,y:b})),name+' line');assert(corners(state).every(p=>p.x>.6&&p.y>.6&&p.x<sc.width-.6&&p.y<sc.height-.6),name+' boundary');}}
 assert(parked(state,sc.bay,sc.heading),name+' finish');console.log(name+': multi-maneuver narrow-road route passed');
}

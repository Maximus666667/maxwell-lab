import fs from 'node:fs';
import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../dist/physics.js',import.meta.url),'utf8');
const {Motion,acceleration,laserEvents,laserReflection,G,M,R,L,wheels}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
assert.equal(G,9.81);assert.equal(M,.4);assert.equal(R,.004);assert.equal(L,.65);
for(let i=0;i<wheels.length;i++){
 const m=new Motion(i,false), events={};
 for(let k=0;k<2000&&events.last===undefined;k++) m.advance(.01,seg=>{for(const [key,value] of Object.entries(laserEvents(seg,.4)))if(value!==null&&events[key]===undefined)events[key]=value;});
 const a=acceleration(i), expected=Math.sqrt(.8/a);
 assert.ok(Math.abs(events.center-expected)<1e-8);
 const dt=events.last-events.first, v=2*R/dt, mid=(events.first+events.last)/2;
 assert.ok(Math.abs(v-a*mid)<1e-8);
 assert.ok(Math.abs(.5*a*mid*mid-(.4-a*dt*dt/8))<1e-8);
 console.log(wheels[i].name,JSON.stringify({time:events.center,interval:dt}));
}
assert.ok(laserReflection(.4,.4));assert.ok(!laserReflection(.41,.4));
console.log('PASS: first descent and reflected interval for all wheels');

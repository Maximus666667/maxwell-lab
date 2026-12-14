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

// Prototype 3 regression: analytic first descent at every sensor setting,
// then finite-radius turns and static capture at different frame rates.
const near=(x,y,tol)=>assert.ok(Math.abs(x-y)<tol,`${x} vs ${y}`);
// Independent strip quadrature checks the circular cutouts and excludes overlaps.
for(const [i,w] of wheels.entries()){
 const {body,hub,spokes,shaft,collar,seat,lip}=w;
 near(w.mass,.4,1e-14);
 near(2*body.outer,.130,1e-14);
 assert.equal(shaft.outer,R);
 assert.equal(collar.inner,R);
 assert.ok(collar.offset+collar.depth/2<=shaft.depth/2);
 assert.ok(body.depth/2<.020);
 const parts=[shaft,collar,collar,body];
 let total=0,inertia=0;
 if(i){
  assert.equal(spokes.count,i===1?8:6);
  assert.equal(hub.inner,R);
  assert.equal(spokes.inner,hub.outer);
  assert.equal(spokes.outer,seat?.inner??body.inner);
  if(i===2){
   assert.equal(seat.outer,body.inner);
   assert.equal(lip.outer,body.outer);
   assert.ok(lip.inner>body.inner&&lip.inner<body.outer);
   assert.ok(body.depth/2+lip.depth<.020);
   assert.ok(body.mass+2*lip.mass>.24);
   assert.ok((body.I+2*lip.I)/w.I>.90);
   parts.push(seat,lip,lip);
  }else{
   assert.ok(!seat&&!lip);
   assert.ok(spokes.mass+hub.mass>.14);
  }
  assert.ok(spokes.width/2<hub.outer*Math.sin(Math.PI/spokes.count));
  parts.push(hub);
  const dy=spokes.width/10000;
  for(let n=0;n<10000;n++){
   const y=(n+.5)*dy-spokes.width/2;
   const a=Math.sqrt(hub.outer**2-y*y),b=Math.sqrt(spokes.outer**2-y*y);
   const dm=spokes.count*2700*spokes.depth*dy*(b-a);
   total+=dm;
   inertia+=dm*((a*a+a*b+b*b)/3+y*y);
  }
 }else assert.equal(body.inner,R);
 for(const part of parts){
  const density=part===shaft||part===collar||part===lip||(part===body&&i===2)?7870:2700;
  const scale=Math.PI*part.depth*density;
  total+=scale*(part.outer**2-part.inner**2);
  inertia+=scale*(part.outer**4-part.inner**4)/2;
 }
 near(total,M,1e-10);
 near(inertia,w.I,1e-13);
 near(w.I,[.000632142549,.000721382609,.000977464725][i],1e-12);
 // Explicit ideal reference for the textbook limits in works 01–04.
 for(const h of [.1,.2,.3,.4,.5,.6]){
  const m=new Motion(i,false);
  let e;
  m.advance(5,seg=>{if(!m.bounces)e=laserEvents(seg,h);});
  const t=e.center,dt=e.last-e.first,a=2*h/(t*t);
  near(M*R**2*(G/a-1),inertia,1e-13);
  near(.5*(M+inertia/R**2)*((2*R/dt)**2+(a*dt/2)**2),M*G*h,1e-9);
  near(h/t**2,acceleration(i)/2,1e-12);
  near(t*t*acceleration(0)/(2*h),(M*R**2+w.I)/(M*R**2+wheels[0].I),1e-11);
 }
}
// Independent prototype 3 trajectory, same loss coefficients, 0.5 ms step.
const stopTimes=[201.327703663,225.049214334,290.261371282];
const firstHeights=[.552314062774,.557454692360,.568264188744];
const topCounts=[139,144,156];
const b=1.2267147450407971,f=.029883072077606466;
for(const [i,w] of wheels.entries()){
 const A=M+w.I/R**2;
 // User experiments always use the dissipative trajectory. Check the actual
 // readout precision and the assumptions behind the five lab methods.
 const experiment=new Motion(i);
 assert.equal(experiment.loss,true);
 const F=M*G-f;
 let previousAcceleration=Infinity,levels=0;
 experiment.advance(50,seg=>{
  if(experiment.bounces)return;
  for(let j=1;j<=6;j++){
   const h=j/10,{center,first,last}=laserEvents(seg,h);
   const t=Number(center.toFixed(3)),interval=Number((last-first).toFixed(4));
   const effective=2*h/t**2;
   assert.ok(M*R**2*(G/effective-1)>w.I);
   assert.ok(effective<previousAcceleration);
   previousAcceleration=effective;
   const speed=2*R/interval;
   assert.ok(.5*A*speed**2<M*G*h);
   // Invert the exact first-descent law using only the rounded time.
   let lo=M,hi=200;
   for(let n=0;n<55;n++){
    const mass=(lo+hi)/2;
    const distance=F/b*(t+mass/b*Math.expm1(-b*t/mass));
    if(distance>h)lo=mass;else hi=mass;
   }
   near((hi-M)*R**2/w.I,1,.001);
   if(j===4){
    assert.equal(t,[2.906,3.099,3.597][i]);
    assert.equal(interval,[.0295,.0314,.0364][i]);
   }
   levels++;
  }
 });
 assert.equal(levels,6);
 assert.ok(experiment.turns.length>=4);
 let height=L;
 for(const {x} of experiment.turns){
  assert.ok(L-x>0&&L-x<height);
  height=L-x;
 }
 experiment.place(.2);
 assert.ok(experiment.loss);
 for(const loss of [false,true]){
  const descent=t=>loss?(M*G-f)/b*(t+A/b*Math.expm1(-b*t/A)):acceleration(i)*t*t/2;
  const first=new Motion(i,loss);
  first.advance(7,seg=>{
   if(first.bounces)return;
   for(let j=60;j<=610;j++){
    const h=j/1000,{first:start,center,last}=laserEvents(seg,h);
    assert.ok(start<center&&center<last);
    near(descent(start),h-R,1e-11);
    near(descent(center),h,1e-11);
    near(descent(last),h+R,1e-11);
   }
  });
  assert.equal(first.bounces,1);
  for(const dt of [1/144,1/30,.37,2]){
   const m=new Motion(i,loss);
   let energy=M*G*L,peaks=0,bottoms=0;
   function check(){
    const E=M*G*(L-m.x)+m.kinetic;
    assert.ok(m.tension>0&&m.x>=-1e-10&&m.x<=L);
    if(!loss)near(E,M*G*L,1e-8);
    else assert.ok(E<=energy+1e-10);
    energy=E;
   }
   while(m.t<(loss?450:80)&&!m.stopped){
    m.advance(dt,undefined,event=>{
     check();
     if(event==='bottom'){
      bottoms++;
      near(m.v,0,1e-12);
      assert.ok(m.omega!==0&&m.wrap===0);
      near(m.tension,M*(G+R*m.omega**2)/2,1e-10);
     }else if(event==='top'){
      peaks++;
      near(m.omega,0,1e-12);
      if(peaks===1)near(L-m.x,loss?firstHeights[i]:L,1e-9);
     }
    });
    check();
   }
   assert.equal(m.stopped,loss);
   assert.equal(peaks,m.turns.length);
   assert.ok(bottoms>=5);
   if(loss){
    near(m.t,stopTimes[i],1e-5);
    assert.equal(peaks,topCounts[i]);
    const q=m.q;
    m.advance(1);
    assert.equal(m.q,q);
   }
  }
  for(const side of [-1,1]){
   const m=new Motion(i,loss);
   for(const H of [.4,R,.001,1e-6,0]){
    m.place(L-H,side);
    near(m.v,0,1e-12);
    assert.equal(m.bounces,0);
    assert.equal(m.turns.length,0);
    m.advance(1);
    assert.ok(m.stopped||m.t>.99);
    assert.ok(m.tension>0);
   }
  }
 }
}
console.log('PASS: 3306 sensor settings, both modes, 4 frame steps, turns, energy, tension, manual release and stopping');

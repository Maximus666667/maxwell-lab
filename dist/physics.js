export const G=9.81,M=.4,R=.004,L=.65;
export const wheels=[{name:'Сплошной диск',I:.00084},{name:'Колесо со спицами',I:.00118},{name:'Массивный обод',I:.00152}];
export const acceleration=i=>G/(1+wheels[i].I/(M*R*R));
export const fallTime=(h,i)=>Math.sqrt(2*h/acceleration(i));
export class Motion{
 constructor(i=0,loss=false){this.i=i;this.loss=loss;this.x=0;this.v=0;this.t=0;this.angle=0;this.winding=1;this.bounces=0;this.turns=[];this.stopped=false;}
 advance(dt,onCross=()=>{}){let left=dt;for(let k=0;k<12&&left>1e-10&&!this.stopped;k++){
 const a=acceleration(this.i)*(this.loss?(this.v<0?1.02:.98):1);
 const bottom=(-this.v+Math.sqrt(this.v*this.v+2*a*(L-this.x)))/a;
 const apex=this.v<0?-this.v/a:Infinity;const step=Math.min(left,Math.max(0,bottom),apex);const ox=this.x,ov=this.v,ot=this.t;
 this.x+=ov*step+.5*a*step*step;this.v+=a*step;this.angle+=this.winding*(this.x-ox)/R;this.t+=step;
 if(ov<0&&this.v>=0)this.turns.push({t:ot-ov/a,x:ox-ov*ov/(2*a)});
 onCross({x:ox,v:ov,t:ot,a,dt:step,end:this.x});left-=step;if(apex<=step+1e-12)this.v=0;
 if(bottom<=step+1e-10){this.x=L;this.v=-Math.abs(this.v)*(this.loss?.90:1);this.winding*=-1;this.bounces++;if(this.loss&&this.v*this.v/(2*a)<.0005){this.v=0;this.stopped=true;}}
 }}
}
export function crossing(segment,x){const {v,a,t,dt}=segment;const d=v*v+2*a*(x-segment.x);if(d<0)return null;const q=(-v+Math.sqrt(d))/a;return q>=-1e-9&&q<=dt+1e-9&&v+a*q>0?t+Math.max(0,q):null;}

// At beam height h, the falling shaft first reflects at h-r, its center
// crosses at h, and reflection ceases at h+r. All events are analytic within
// an integration segment, independent of render frequency.
export function laserEvents(segment,h){return {first:crossing(segment,h-R),center:crossing(segment,h),last:crossing(segment,h+R)};}
export function laserReflection(x,h){return Math.abs(x-h)<=R+1e-12;}

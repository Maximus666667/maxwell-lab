export const G=9.81,M=.4,R=.004,L=.65;

// Dimensions in metres, densities in kg/m³. All inertias refer to the shaft axis.
const aluminium=2700, steel=7870, outerRadius=.065;
function cylinder(inner,outer,depth,density){
 const mass=Math.PI*(outer**2-inner**2)*depth*density;
 return {inner,outer,depth,density,mass,I:mass*(inner**2+outer**2)/2};
}
const shaft=cylinder(0,R,.230,steel);
const collar={...cylinder(R,.007,.007,steel),offset:.110};


// Intersection of a disk with the half-strip x>=0, |y|<=half.
// Central sector plus two triangles: area and polar second moment of area.
function strip(radius,half){
 const x=Math.sqrt(radius**2-half**2),theta=Math.asin(half/radius);
 return {
  area:radius**2*theta+half*x,
  polar:(radius**4*theta+half**3*x+half*x**3/3)/2
 };
}
function radialSpokes(inner,outer,count,width,depth){
 const from=strip(inner,width/2),to=strip(outer,width/2);
 const factor=count*depth*aluminium;
 return {count,inner,outer,width,depth,density:aluminium,
  mass:factor*(to.area-from.area),I:factor*(to.polar-from.polar)};
}
function assembly(name,{hub=null,spokes=null,seat=null,lip=null}={}){
 const parts=[shaft,collar,collar];
 if(spokes)parts.push(hub,spokes);
 // A single profiled steel ring: annular web plus the extra thickness
 // on each face of its outer edge. No overlap with the aluminium seat.
 if(seat)parts.push(seat,lip,lip);
 const inner=seat?.outer??spokes?.outer??R;
 const density=seat?steel:aluminium;
 const remaining=M-parts.reduce((sum,p)=>sum+p.mass,0);
 const depth=remaining/(Math.PI*(outerRadius**2-inner**2)*density);
 if(!(depth>0))throw new Error('Invalid rotor mass budget');
 const body=cylinder(inner,outerRadius,depth,density);
 parts.push(body);
 return {name,shaft,collar,hub,spokes,seat,lip,body,
  mass:parts.reduce((sum,p)=>sum+p.mass,0),I:parts.reduce((sum,p)=>sum+p.I,0)};
}
const broadHub=cylinder(R,.017,.018,aluminium);
const lightHub=cylinder(R,.011,.016,aluminium);
const seat=cylinder(.046,.050,.0065,aluminium);
export const wheels=[
 assembly('Сплошной диск'),
 assembly('Колесо со спицами',{
  hub:broadHub,spokes:radialSpokes(broadHub.outer,.056,8,.011,.011)
 }),
 assembly('Массивный обод',{
  hub:lightHub,spokes:radialSpokes(lightHub.outer,seat.inner,6,.004,seat.depth),
  // Extra depth per face balances the wider rim and lighter spokes at unchanged inertia.
  seat,lip:cylinder(.061,outerRadius,.005331985921899782,steel)
 })
];
export const acceleration=i=>G/(1+wheels[i].I/(M*R*R));
export const fallTime=(h,i)=>Math.sqrt(2*h/acceleration(i));

// q = rφ increases during the first descent. H is upward, scene x downward.
const edge=Math.PI*R/2;
const height=q=>Math.abs(q)>=edge?R+Math.abs(q)-edge:2*R*Math.sin(q/(2*R))**2;
const position=H=>H>=R?edge+H-R:2*R*Math.asin(Math.sqrt(H/(2*R)));
const slope=q=>Math.abs(q)>=edge?Math.sign(q):Math.sin(q/R);
const curvature=q=>Math.abs(q)>=edge?0:Math.cos(q/R)/R;
// Prototype 3 reference scenario (SI). Static and sliding thresholds are equal.
const dry=.029883072077606466, viscous=1.2267147450407971, local=10.754491375406213;

function rate(J,loss,q,u,dir){
 const s=slope(q), c=curvature(q);
 const D=loss?dry*dir+viscous*u+local*(1-s*s)*u*Math.abs(u):0;
 return (-M*s*(G+c*u*u)-D)/(J+M*s*s);
}

// Integrate a single sliding branch. Keep friction direction fixed until the
// zero-speed event is resolved, even when an RK stage is beyond that event.
function transition(J,loss,q,u,dir,h){
 const a=rate(J,loss,q,u,dir);
 const v=u+h*a/2, b=rate(J,loss,q+h*u/2,v,dir);
 const w=u+h*b/2, c=rate(J,loss,q+h*v/2,w,dir);
 const z=u+h*c, d=rate(J,loss,q+h*w,z,dir);
 return {q:q+h*(u+2*v+2*w+z)/6,u:u+h*(a+2*b+2*c+d)/6};
}

// Exact displacement and speed for dv/dt = a0 - beta*v.
function line(v,a0,beta,t){
 const a=a0-beta*v,z=t*beta;
 const f=z===0?1:-Math.expm1(-z)/z;
 const g=z<.001?.5-z/6+z*z/24-z**3/120+z**4/720:(1-f)/z;
 return {dx:t*(v+a*t*g),v:v+a*t*f};
}
function root(h,hit){
 let lo=0,hi=h;
 for(let j=0;j<48;j++){
  const t=(lo+hi)/2;
  if(hit(t))hi=t;else lo=t;
 }
 return hi;
}

export class Motion {
 // Only explicit reference calculations opt out of dissipation.
 constructor(i=0,loss=true){
  this.i=i;
  this.loss=loss;
  this.J=wheels[i].I/(R*R);
  this.place(0,-1);
 }
 // Manual release starts a new trajectory on the current winding branch.
 place(x,side=Math.sign(this.q)||-1){
  this.initialHeight=L-Math.max(0,Math.min(L,x));
  this.q=side*position(this.initialHeight);
  this.u=0;
  this.t=0;
  this.bounces=0;
  this.turns=[];
  this.stopped=this.atRest();
 }
 atRest(){return this.u===0&&M*G*Math.abs(slope(this.q))<=(this.loss?dry:0);}
 get x(){return L-height(this.q);}
 get v(){return -slope(this.q)*this.u;}
 get angle(){return (this.q+position(L))/R;}
 get omega(){return this.u/R;}
 get winding(){return -Math.sign(this.q||this.u);}
 get kinetic(){return .5*(M*this.v**2+this.J*this.u**2);}
 get tension(){
  const a=this.stopped?0:rate(this.J,this.loss,this.q,this.u,Math.sign(this.u)||-Math.sign(this.q));
  return M*(G+slope(this.q)*a+curvature(this.q)*this.u**2)/2;
 }
 get wrap(){return Math.max(0,Math.abs(this.q)-edge);}
 // Mirrored x because the scene uses rotation.z = -angle.
 get contact(){return {x:slope(this.q),y:R*curvature(this.q)};}

 advance(dt,onCross=()=>{},onEvent=()=>{}){
  let left=dt;
  while(left>1e-14&&!this.stopped){
   const {q,u,J,loss}=this;
   const side=Math.sign(q),dir=Math.sign(u)||-side;
   const rising=side===dir;
   const outer=Math.abs(q)>edge||(Math.abs(q)===edge&&rising);
   let h=left,turn=false,boundary=null,next;
   if(outer){
    const beta=loss?viscous/(J+M):0;
    const a0=(M*G+(loss?(rising?dry:-dry):0))/(J+M);
    const v=this.v;
    const at=t=>line(v,a0,beta,t);
    if(rising){
     const peak=beta?Math.log1p(-beta*v/a0)/beta:-v/a0;
     if(peak<=h){h=peak;turn=true;}
    }else if(at(h).dx>=Math.abs(q)-edge){
     h=root(h,t=>at(t).dx>=Math.abs(q)-edge);
     boundary=side*edge;
    }
    const end=at(h);
    next={q:q-side*end.dx,u:-side*end.v};
    if(!rising)onCross({x:this.x,v,t:this.t,a:a0,beta,dt:h,end:this.x+end.dx});
   }else{
    h=Math.min(h,.002,.025*R/Math.max(.001,Math.abs(u)));
    const at=t=>transition(J,loss,q,u,dir,t);
    const target=side===-dir?0:dir*edge;
    const hit=z=>dir*(z.q-target)>=0||dir*z.u<=0;
    next=at(h);
    if(hit(next)){
     h=root(h,t=>hit(at(t)));
     next=at(h);
     if(dir*next.u<=0)turn=true;
     else boundary=target;
    }
   }
   this.t+=h;
   left-=h;
   this.q=boundary??next.q;
   this.u=turn?0:next.u;
   if(turn){
    // In the conservative limit the initial height is an exact invariant.
    if(!loss)this.q=dir*position(this.initialHeight);
    this.stopped=this.atRest();
    if(!this.stopped)this.turns.push({t:this.t,x:this.x});
    onEvent(this.stopped?'stop':'top');
   }else if(boundary===0){
    this.bounces++;
    onEvent('bottom');
   }
  }
 }
}

export function crossing(segment,x){
 const {v,a,t,dt,beta=0}=segment;
 const dx=x-segment.x;
 if(dx< -1e-12||x>segment.end+1e-12)return null;
 if(dx<=0)return t;
 return t+root(dt,h=>line(v,a,beta,h).dx>=dx);
}
// At beam height h, the falling shaft first reflects at h-r, its center
// crosses at h, and reflection ceases at h+r. All events are analytic within
// an integration segment, independent of render frequency.
export function laserEvents(segment,h){return {first:crossing(segment,h-R),center:crossing(segment,h),last:crossing(segment,h+R)};}
export function laserReflection(x,h){return Math.abs(x-h)<=R+1e-12;}

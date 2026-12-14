import {labWorks} from './lab-works.js';
import {theory} from './theory.js';
import * as T from './vendor/three.module.js';
import {SoftwareRenderer} from './software-renderer.js?v=1.0.15';
import {G,M,R,L,wheels,acceleration,Motion,laserEvents,laserReflection} from './physics.js';
const $=s=>document.querySelector(s);
let wi=0,power=false,armed=false,running=false,latched=true,paused=false,slow=1,h=.4,sensorLocked=true,meterMode=0,result=null,entry=null,elapsed=0,readingState='Питание выключено',motion=new Motion(),samples=[],graphType='energy';
let latchPhase=0,latchMotion='locked';
const connected={power:true,start:true,sensor:true};
const tooltip=$('#tooltip'),notice=$('#status');
const portLabels={power:'Питание',start:'Старт',sensor:'Датчик'};
let statusTimeout,tipTimeout,hover=null;
function hideTip(){
 clearTimeout(tipTimeout);
 hover=null;
 tooltip.classList.remove('shown');
}
function status(message){
 hideTip();
 clearTimeout(statusTimeout);
 notice.textContent=message;
 notice.hidden=false;
 requestAnimationFrame(()=>{
  placeHint(notice);
  notice.classList.add('shown');
 });
 statusTimeout=setTimeout(()=>notice.classList.remove('shown'),2800);
}
function meterText() {
  if (!power || !connected.power) return '—.———';
  if (result !== null) return result.toFixed(meterMode ? 4 : 3);
  return armed && running && meterMode === 0 ? elapsed.toFixed(3) : '0.000';
}
function update() {
  $('#pause').setAttribute('aria-checked', String(paused));
  $('#slow').setAttribute('aria-checked', String(slow !== 1));
  if (displayTexture) paintDisplay();
}
function invalidate(s){armed=false;result=null;entry=null;readingState=s;update();}
function prepare(){if(!power||!connected.power){status('Сначала включите питание прибора.');return;}if(!latched||latchMotion!=='locked'){status('Поднимите маятник до фиксации');return;}armed=true;result=null;entry=null;elapsed=0;readingState='Готов · ожидание стартового контакта';status('Нажмите рычаг фиксатора');update();}
function lift(){running=false;motion=new Motion(wi);latched=false;latchMotion='closing';paused=false;invalidate('Колесо у верхнего упора · защёлки закрываются');syncGeometry();}
function beginFall(){latched=false;latchMotion='open';running=true;paused=false;motion=new Motion(wi);startGraph();elapsed=0;if(!(armed&&power&&connected.power&&connected.start)){invalidate('Нет подготовленного стартового сигнала');status('Колесо движется. Измерение не запущено.');}else {readingState='Измерение · ожидание датчика';status('Измерение началось');}update();}
function release(){if(latchMotion==='opening'||latchMotion==='closing'){status('Дождитесь завершения движения защёлок.');return;}if(!latched){status('Поднимите маятник к фиксатору');return;}latchMotion='opening';}
function port(name){connected[name]=!connected[name];if(running&&armed)invalidate('Измерение прервано: изменено подключение');if(name==='power'&&!connected.power){power=false;invalidate('Питание отключено');}setPlugStateTarget(name);status((connected[name]?'Подключён':'Отключён')+' разъём «'+portLabels[name]+'».');syncCables();syncGeometry();update();}
function changeWheel(n){if(running){status('Остановите и поднимите колесо перед заменой.');return;}wi=n;buildWheel();spareGroups.forEach((g,k)=>g.visible=k!==wi);lift();status('Установлено: '+wheels[wi].name);}
function setH(v){h=Math.max(.06,Math.min(.61,v));if(running&&armed)invalidate('Измерение прервано: датчик перемещён');syncGeometry();}
function togglePower() {
  if (!connected.power) {
    status('Подключите кабель питания.');
    return;
  }
  power = !power;
  invalidate(power ? 'Прибор включён · подготовьте измерение' : 'Питание выключено');
  syncGeometry();
}
function resetMeter() {
  invalidate('Сброс · подготовьте новый опыт');
}
function toggleMeterMode() {
  if (running && armed) {
    status('Завершите измерение перед переключением режима.');
    return;
  }
  meterMode = 1-meterMode;
  invalidate('Режим изменён · подготовьте измерение');
}
function togglePause() {
  paused = !paused;
  status(paused ? 'Модель на паузе' : 'Моделирование продолжается.');
  update();
}
const workSelect = $('#experiment');
workSelect.onchange = () => {
  const index = workSelect.selectedIndex;
  meterMode = index === 1 ? 1 : 0;
  lift();
};
$('#pause').onclick = togglePause;
$('#slow').onclick = () => {
  slow = slow === 1 ? .25 : 1;
  update();
};

const scene=new T.Scene();scene.background=new T.Color('#e8edf3');scene.fog=new T.Fog('#e8edf3',6,15);
const camera=new T.PerspectiveCamera(36,1,.02,35);let az=.18,el=.16,distance=2.8,target=new T.Vector3(0,1.39,0),cameraFlight=null;
const initialView={az:.18,el:.16,distance:2.8,target:new T.Vector3(0,1.39,0)};
function focusView(point,range=distance,angles=null){cameraFlight={target:point.clone(),distance:range,az:angles?.az??az,el:angles?.el??el};}
function limitTarget(){target.x=Math.max(-3.25,Math.min(3.25,target.x));target.y=Math.max(.35,Math.min(3.35,target.y));target.z=Math.max(-2.25,Math.min(4.25,target.z));}
let renderer,software=false;try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}catch(e){renderer=new SoftwareRenderer();software=true;status('Программный 3D-режим · WebGL недоступен. Все измерения работают.');}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;$('#scene').append(renderer.domElement);
scene.add(new T.HemisphereLight(0xf7fbef,0x86917c,2.7));const light=new T.DirectionalLight(0xfff5d6,2.4);light.position.set(-3,6,4);scene.add(light);
const metal=new T.MeshStandardMaterial({color:0x9fa9ac,metalness:.55,roughness:.52}),dark=new T.MeshStandardMaterial({color:0x344554,roughness:.72}),wood=new T.MeshStandardMaterial({color:0xbca98b,roughness:.9}),cream=new T.MeshStandardMaterial({color:0xdde2e5,roughness:.78}),red=new T.MeshStandardMaterial({color:0xa65338,roughness:.72});
const interactive=[];function pick(obj,label,action,drag){obj.userData={label,action,drag};interactive.push(obj);return obj;}
function box(w,h,d,mat,x,y,z,parent=scene){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
function cyl(r,len,mat,x,y,z,parent=scene,segments=20){const m=new T.Mesh(new T.CylinderGeometry(r,r,len,segments),mat);m.position.set(x,y,z);parent.add(m);return m;}
function label(text,w,hh,x,y,z,parent=scene,bg='#edf0df',fg='#334b3f',size=32,font='Arial',weight=400){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*hh/w);const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=fg;ctx.font=`${weight} ${size}px ${font}`;ctx.textAlign='center';ctx.textBaseline='middle';text.split('\n').forEach((s,i,a)=>ctx.fillText(s,256,c.height/2+(i-(a.length-1)/2)*(size+12)));const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(w,hh),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}));m.position.set(x,y,z);parent.add(m);return m;}
const floorMat=new T.MeshStandardMaterial({color:0xb8b9b5,roughness:.95}),wallMat=new T.MeshStandardMaterial({color:0xd8dbd8,roughness:.96});
// Subdivided surfaces stay visible in the lightweight software renderer near frame edges.
function roomPanel(width,height,x,y,z,rotationX=0,rotationY=0,material=wallMat){const mesh=new T.Mesh(new T.PlaneGeometry(width,height,Math.ceil(width/.45),Math.ceil(height/.45)),material);mesh.position.set(x,y,z);mesh.rotation.set(rotationX,rotationY,0);scene.add(mesh);return mesh;}
// An enclosed teaching room, with actual openings in the left and right walls.
// The plain wall beyond the teaching table is 2 m farther away (z = 5).
// Extend every adjoining surface together; the apparatus keeps its coordinates.
const floorY=-.009;
roomPanel(8,8.2,0,floorY,1,-Math.PI/2,0,floorMat);const grout=new T.MeshStandardMaterial({color:0xa6aaa8,roughness:1});for(let x=-3.5;x<=3.5;x+=.5)box(.002,.001,8.0,grout,x,-.009,1);for(let z=-2.5;z<=4.5;z+=.5)box(7.9,.001,.002,grout,0,-.009,z);roomPanel(8,4,0,2,-3,0,0,wallMat);roomPanel(8,4,0,2,5,0,Math.PI,wallMat);roomPanel(8,8.2,0,4,1,Math.PI/2,0,cream);
roomPanel(6.2,1.12,-4,.56,0,0,Math.PI/2,wallMat);roomPanel(6.2,1.05,-4,3.475,0,0,Math.PI/2,wallMat);
roomPanel(1.9,4,-4,2,4.05,0,Math.PI/2,wallMat);
// Three equal openings in the left wall. The reveal, glazing, sash and sill share
// the same center, so no pale strip can appear beside the frame from oblique views.
for(const [z,width] of [[-2.825,.55],[-.95,.60],[.95,.60],[2.825,.55]])roomPanel(width,1.83,-4,2.035,z,0,Math.PI/2,wallMat);
const sash=new T.MeshStandardMaterial({color:0xd6dad6,metalness:.15,roughness:.67});
const glass=new T.MeshStandardMaterial({color:0xc5d9df,transparent:true,opacity:.33,metalness:.03,roughness:.24,side:T.DoubleSide});
for(const z of [-1.90,0,1.90]){
 // Opening: 1.30 × 1.83 m (z ± .65, y 1.12–2.95).
 // Leave the actual opening visible in the fallback renderer; WebGL gets glass.
 if(!software){const pane=roomPanel(1.20,1.70,-4,2.035,z,0,Math.PI/2,glass);pane.castShadow=false;}
 for(const dz of [-.65,.65]){
  box(.15,1.87,.065,sash,-3.94,2.035,z+dz); // shallow wall reveal
  box(.075,1.75,.045,sash,-3.85,2.035,z+dz*.91); // inner sash
 }
 for(const y of [1.115,2.955])box(.15,.075,1.37,sash,-3.94,y,z);
 for(const y of [1.17,2.90])box(.075,.045,1.20,sash,-3.85,y,z);
 box(.075,1.75,.044,sash,-3.85,2.035,z); // two casements
 box(.067,.040,1.20,sash,-3.84,2.04,z); // upper and lower panes
 box(.20,.045,1.48,cream,-3.82,1.10,z); // interior sill
 box(.020,.075,.025,metal,-3.795,1.86,z+.055); // casement latch
}
// A single measured opening in the right wall, with a recessed frame and leaf.
const doorCenter=1.46;
const laserWall=roomPanel(3.8,4,4,2,-1.2,0,-Math.PI/2,wallMat);
roomPanel(.88,4,4,2,2.66,0,-Math.PI/2,wallMat);
roomPanel(1.52,1.62,4,3.19,doorCenter,0,-Math.PI/2,wallMat);
roomPanel(1.9,4,4,2,4.05,0,-Math.PI/2,wallMat);
const doorFrame=new T.MeshStandardMaterial({color:0xe1e0d8,roughness:.76});
const doorLeaf=new T.MeshStandardMaterial({color:0x9d8567,roughness:.83});
const doorRecess=new T.MeshStandardMaterial({color:0x816d59,roughness:.9});
// The casing overlaps the wall opening. A dark stop backs the narrow leaf reveals.
const jambWidth=.12,doorLeft=doorCenter-.67,doorRight=doorCenter+.67;
const lintelY=2.30,sillY=floorY+.035,leafFace=3.94,reveal=.004;
const clearWidth=doorRight-doorLeft;
for(const z of [doorLeft-jambWidth/2,doorRight+jambWidth/2]){
 box(.08,lintelY-floorY,jambWidth,doorFrame,3.96,(floorY+lintelY)/2,z);
}
box(.08,.11,clearWidth+2*jambWidth,doorFrame,3.96,lintelY+.055,doorCenter);
box(.10,sillY-floorY,clearWidth,metal,3.95,(floorY+sillY)/2,doorCenter);
box(.02,lintelY-sillY,clearWidth,doorRecess,3.99,(lintelY+sillY)/2,doorCenter);
box(.04,lintelY-sillY-2*reveal,clearWidth-2*reveal,doorLeaf,leafFace+.02,(lintelY+sillY)/2,doorCenter);
// Two inset fields leave a clear stile for the lock and handle.
for(const [y,height] of [[.59,.82],[1.68,.92]]){
 box(.004,height,.99,doorRecess,leafFace-.002,y,doorCenter);
 box(.006,height-.036,.954,doorLeaf,leafFace-.007,y,doorCenter);
}
for(const y of [.42,1.15,1.88]){
 box(.018,.075,.038,metal,leafFace-.009,y,doorLeft+.023);
 box(.006,.075,.028,metal,3.917,y,doorLeft-.014);
 cyl(.010,.082,metal,3.914,y,doorLeft,scene,32);
}
const lockZ=doorRight-.09;
function doorFitting(radius,depth,y,x){
 const fitting=cyl(radius,depth,metal,x,y,lockZ,scene,40);
 fitting.rotation.z=Math.PI/2;
}
doorFitting(.042,.012,1.05,leafFace-.006);
doorFitting(.015,.052,1.05,leafFace-.038);
upperPart(.024,.024,.168,.006,metal,leafFace-.076,1.05,lockZ-.070);
doorFitting(.026,.008,.94,leafFace-.004);
box(.002,.021,.006,doorRecess,leafFace-.009,.94,lockZ);
// Butt the side runs against the end runs and terminate at the casing.
const trimDepth=.025,trimHeight=.105,trimY=floorY+trimHeight/2;
const trimStart=-3+trimDepth,trimEnd=5-trimDepth;
for(const z of [-3+trimDepth/2,5-trimDepth/2])box(8,trimHeight,trimDepth,cream,0,trimY,z);
function sideTrim(side,from,to){
 box(trimDepth,trimHeight,to-from,cream,side*(4-trimDepth/2),trimY,(from+to)/2);
}
sideTrim(-1,trimStart,trimEnd);
sideTrim(1,trimStart,doorLeft-jambWidth);
sideTrim(1,doorRight+jambWidth,trimEnd);
// One surface-mounted socket on the right wall, left of the classroom door.
const outlet=new T.Group();outlet.position.set(3.994,.67,-.72);outlet.rotation.y=-Math.PI/2;scene.add(outlet);
const outletShell=new T.MeshStandardMaterial({color:0xf0f0eb,roughness:.78});
const outletFace=new T.MeshStandardMaterial({color:0xf8f8f4,roughness:.72});
const outletRecess=new T.MeshStandardMaterial({color:0xd9dbd7,roughness:.88});
const outletContact=new T.MeshStandardMaterial({color:0xb29446,metalness:.55,roughness:.45});
const outletDark=new T.MeshStandardMaterial({color:0x4c504e,roughness:.96});
const outletBodyShape=roundedShape(.092,.092,.012),outletBodyOpening=new T.Path();
outletBodyOpening.absarc(0,0,.031,0,Math.PI*2,true);outletBodyShape.holes.push(outletBodyOpening);
const outletBody=new T.Mesh(new T.ExtrudeGeometry(outletBodyShape,{depth:.035,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:3,curveSegments:32}),outletShell);
outlet.add(outletBody);
const outletPlateShape=roundedShape(.084,.084,.009),outletOpening=new T.Path();
outletOpening.absarc(0,0,.031,0,Math.PI*2,true);outletPlateShape.holes.push(outletOpening);
const outletPlate=new T.Mesh(new T.ExtrudeGeometry(outletPlateShape,{depth:.002,bevelEnabled:false,curveSegments:32}),outletFace);
outletPlate.position.z=.0355;outlet.add(outletPlate);
const outletWell=new T.Mesh(new T.CircleGeometry(.0305,48),outletRecess);outletWell.position.z=.028;outlet.add(outletWell);
const outletRim=new T.Mesh(new T.RingGeometry(.029,.031,48),outletRecess);outletRim.position.z=.0378;outlet.add(outletRim);
for(const x of [-.012,.012]){
 const hole=new T.Mesh(new T.CircleGeometry(.0043,24),outletDark);hole.position.set(x,0,.0285);outlet.add(hole);
}
const outletScrew=new T.Mesh(new T.CircleGeometry(.0027,20),new T.MeshStandardMaterial({color:0x929795,metalness:.45,roughness:.55}));
outletScrew.position.set(0,0,.0288);outlet.add(outletScrew);
for(const y of [-.027,.027])box(.011,.003,.002,outletContact,0,y,.032,outlet);
// All scenery stays beyond the exterior face of the window wall (x < -4).
// One generated sky texture gives both renderers a horizon without image files.
const skyCanvas=document.createElement('canvas');skyCanvas.width=128;skyCanvas.height=256;
const skyCtx=skyCanvas.getContext('2d'),skyGradient=skyCtx.createLinearGradient(0,0,0,256);
skyGradient.addColorStop(0,'#91b5cf');skyGradient.addColorStop(.55,'#c3d9e4');skyGradient.addColorStop(1,'#d7e4e7');
skyCtx.fillStyle=skyGradient;skyCtx.fillRect(0,0,128,256);
skyCtx.fillStyle='rgba(255,255,255,.21)';
for(const [x,y,w] of [[8,48,52],[66,78,48],[25,121,70]]){
 skyCtx.beginPath();skyCtx.ellipse(x,y,w/2,5,0,0,Math.PI*2);skyCtx.fill();
}
const skyTexture=new T.CanvasTexture(skyCanvas);skyTexture.colorSpace=T.SRGBColorSpace;
const skyMat=new T.MeshBasicMaterial({map:skyTexture,side:T.DoubleSide,fog:false});
roomPanel(16,5.2,-8.15,2.6,0,0,Math.PI/2,skyMat);
// Sidewalk, curb and a quiet road run parallel to the classroom windows.
const paving=new T.MeshStandardMaterial({color:0xb9b9ae,roughness:1}),asphalt=new T.MeshStandardMaterial({color:0x626b70,roughness:1});
const kerb=new T.MeshStandardMaterial({color:0xd1cec0,roughness:1}),marking=new T.MeshBasicMaterial({color:0xe8e4d3});
box(.93,.045,6.15,paving,-4.50,-.017,0);
box(.10,.09,6.15,kerb,-5.015,-.006,0);
box(1.95,.020,6.15,asphalt,-6.04,-.023,0);
box(.37,.05,6.15,paving,-7.20,-.017,0);
for(const z of [-2.5,-1.25,0,1.25,2.5])box(.035,.003,.40,marking,-6.06,-.010,z);
// Distant buildings have varied roof lines and rows of framed windows.
const facades=[0xa9b4b1,0xc6bdb0,0xa5afb5,0xb8b5aa].map(color=>new T.MeshStandardMaterial({color,roughness:1}));
const exteriorPane=new T.MeshStandardMaterial({color:0x667f89,roughness:.8}),exteriorFrame=new T.MeshStandardMaterial({color:0xd7d6ca,roughness:1});
for(const [i,z,width,height] of [[0,-2.48,1.20,2.78],[1,-.93,1.12,3.06],[2,.77,1.28,2.70],[3,2.44,1.14,3.18]]){
 box(.26,height,width,facades[i],-7.37,height/2,z);
 box(.32,.075,width+.055,facades[i],-7.37,height+.027,z);
 const floors=Math.floor((height-.34)/.62),columns=width>1.2?3:2;
 for(let row=0;row<floors;row++)for(let col=0;col<columns;col++){
  const wz=z+(col-(columns-1)/2)*(columns===3?.35:.43),wy=.53+row*.62;
  box(.012,.28,.22,exteriorFrame,-7.227,wy,wz);
  box(.014,.235,.175,exteriorPane,-7.216,wy,wz);
  box(.017,.018,.25,exteriorFrame,-7.209,wy-.15,wz);
 }
}
// Irregular foliage clusters and visible branching replace the paired spheres.
const bark=new T.MeshStandardMaterial({color:0x766a56,roughness:1});
const leafMaterials=[0x657c62,0x738968,0x829475,0x6e8469].map(color=>new T.MeshStandardMaterial({color,roughness:1}));
const leafGeometry=new T.IcosahedronGeometry(1,1);
function outdoorBranch(a,b,r){const delta=new T.Vector3().subVectors(b,a);const branch=new T.Mesh(new T.CylinderGeometry(r*.64,r,delta.length(),7),bark);branch.position.copy(a).addScaledVector(delta,.5);branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());scene.add(branch);}
for(const [i,z] of [-2.16,.08,2.12].entries()){
 const x=-5.28+(i===1?.12:0),height=1.66+(i===1?.12:0);
 outdoorBranch(new T.Vector3(x,0,z),new T.Vector3(x,height,z),.071);
 const lobes=[[-.08,2.29,-.37,.34],[.06,2.47,.05,.39],[.12,2.26,.42,.34],[-.19,2.03,.08,.36],[.16,1.99,-.18,.34],[-.04,2.69,-.11,.29]];
 for(let k=0;k<lobes.length;k++){
  const [dx,y,dz,r]=lobes[k],end=new T.Vector3(x+dx,y-.13+(i===1?.10:0),z+dz);
  if(k<5)outdoorBranch(new T.Vector3(x,height-.08,z),end,.026);
  const crown=new T.Mesh(leafGeometry,leafMaterials[(i+k)%leafMaterials.length]);
  crown.position.set(x+dx,y+(i===1?.10:0),z+dz);
  crown.scale.set(r*.94,r*(1.02+(k%3)*.09),r*(1.12+(k%2)*.08));scene.add(crown);
 }
}
// A slender streetlight gives the roadway scale without dominating the windows.
const streetMetal=new T.MeshStandardMaterial({color:0x68746e,roughness:.75});
cyl(.023,2.55,streetMetal,-6.80,1.275,-1.50,scene,8);
box(.70,.028,.034,streetMetal,-6.46,2.53,-1.50);
box(.16,.017,.075,cream,-6.12,2.51,-1.50);
const ceilingLight=new T.MeshBasicMaterial({color:0xf7f6e8});
for(const z of [0,3])for(const x of [-1.3,1.3]){box(.7,.035,.24,metal,x,4.0,z);box(.62,.006,.20,ceilingLight,x,3.973,z);}
// A single board surface carries the writing. It has no coloured sign laid on top.
const chalkCanvas=document.createElement('canvas');chalkCanvas.width=1024;chalkCanvas.height=380;
const chalkTexture=new T.CanvasTexture(chalkCanvas);chalkTexture.colorSpace=T.SRGBColorSpace;
function paintChalk(){
 const ctx=chalkCanvas.getContext('2d');ctx.fillStyle='#344346';ctx.fillRect(0,0,1024,380);
 ctx.textBaseline='middle';ctx.textAlign='left';ctx.lineJoin='round';
 const lines=[['Маятник Максвелла',83,129,96,840],['I = mr² (gt² / 2h − 1)',565,258,72,375]];
 for(const [value,x,y,size,maxWidth] of lines){
  ctx.font=`500 ${size}px "Caveat Board", "Segoe Script", cursive`;
  ctx.strokeStyle='rgba(232,237,225,.20)';ctx.lineWidth=1.2;ctx.strokeText(value,x,y,maxWidth);
  ctx.fillStyle='#e4e9d9';ctx.fillText(value,x,y,maxWidth);
 }
 chalkTexture.needsUpdate=true;
}
paintChalk();
const chalkFont=new FontFace('Caveat Board','url("./fonts/caveat-board.woff")');
chalkFont.load().then(face=>{document.fonts.add(face);paintChalk();}).catch(()=>{});
const boardX=-.3,boardY=2.05,boardW=3.5,boardH=1.3,rail=.025;
const boardFace=-2.90,railFront=boardFace+.012;
// A solid back and full-depth rails close the sides when seen obliquely.
box(boardW,boardH,boardFace+3-.001,wood,boardX,boardY,(boardFace-.001-3)/2);
roomPanel(boardW,boardH,boardX,boardY,boardFace,0,0,new T.MeshBasicMaterial({map:chalkTexture,side:T.DoubleSide}));
for(const sign of [-1,1]){
 box(boardW+2*rail,rail,railFront+3,wood,boardX,boardY+sign*(boardH+rail)/2,(railFront-3)/2);
 box(rail,boardH,railFront+3,wood,boardX+sign*(boardW+rail)/2,boardY,(railFront-3)/2);
}
const portraitLoader = new T.TextureLoader();
const portraitFrame = new T.MeshStandardMaterial({color:0x463c33,roughness:.8});
const portraitMat = new T.MeshBasicMaterial({color:0xf0ebe1});
const portraitTrim = new T.MeshBasicMaterial({color:0xbab0a0});
for (const [x, file, name, aspect] of [
  [-2.65, 'maxwell-portrait.png', 'Максвелл', 488 / 554],
  [2.05, 'newton-1689.jpg', 'Ньютон', 500 / 702],
]) {
  const height = .531;
  const openingAspect = 500 / 702;
  const width = height * openingAspect;
  box(.56,.76,.024,portraitFrame,x,2.08,-2.875);
  box(.532,.732,.008,portraitMat,x,2.08,-2.860);
  box(width+.006,.538,.003,portraitTrim,x,2.13,-2.855);

  const texture = portraitLoader.load('./assets/'+file);
  texture.colorSpace = T.SRGBColorSpace;
  // Center the wider photograph inside the shared opening without stretching it.
  const geometry = new T.PlaneGeometry(width,height);
  const uv = geometry.attributes.uv;
  const visibleWidth = openingAspect / aspect;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, .5 + (uv.getX(i) - .5) * visibleWidth);
  }
  const photo = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({map:texture}),
  );
  photo.position.set(x,2.13,-2.852);
  scene.add(photo);
  label(name,.46,.06,x,1.806,-2.852,scene,'#f0ebe1','#211a15',53,'Georgia',600);
}

function desk(x,z,s=1){box(1.3*s,.065,.7*s,wood,x,.76,z);for(const a of [-1,1])for(const b of [-1,1])box(.04,.73,.04,dark,x+a*.55*s,.37,z+b*.27*s);}
for(let i=0;i<3;i++){desk(-1.6+i*1.65,-1.8,.8);box(.48,.04,.42,wood,-1.6+i*1.65,.44,-1.17);box(.48,.35,.035,wood,-1.6+i*1.65,.65,-.98);for(const dx of [-.20,.20])for(const dz of [-.16,.16])box(.028,.42,.028,dark,-1.6+i*1.65+dx,.21,-1.17+dz);for(const dx of [-.20,.20])box(.025,.36,.025,dark,-1.6+i*1.65+dx,.61,-.98);}
box(2.25,.085,1.08,wood,.05,.8,.1);for(const a of [-1,1])for(const b of [-1,1])box(.065,.77,.065,dark,.05+a*.95,.39,.1+b*.42);
const equipmentStart=scene.children.length;
// Keep the full dimensions and planar faces. Only the edge strips follow
// the rounded profile, with matching normals across adjacent box faces.
function upperPart(w,h,d,r,mat,x,y,z,parent=scene){
 const steps=7;
 const geometry=new T.BoxGeometry(w,h,d,steps,steps,steps);
 const {position,normal}=geometry.attributes;
 const half=new T.Vector3(w,h,d).multiplyScalar(.5);
 const inner=half.clone().addScalar(-r);
 const n=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<position.count;i++){
  v.fromBufferAttribute(position,i).divide(half).multiplyScalar(steps).round();
  const sx=Math.sign(v.x),sy=Math.sign(v.y),sz=Math.sign(v.z);
  n.set(v.x-sx,v.y-sy,v.z-sz).normalize();
  v.set(sx*inner.x,sy*inner.y,sz*inner.z).addScaledVector(n,r);
  position.setXYZ(i,v.x,v.y,v.z);
  normal.setXYZ(i,n.x,n.y,n.z);
 }
 const part=new T.Mesh(geometry,mat);
 part.position.set(x,y,z);
 parent.add(part);
 return part;
}
upperPart(.66,.035,.39,.004,dark,-.28,.86,0);
upperPart(.63,.012,.36,.0018,metal,-.28,.882,0);
for(const x of [-.57,.01])cyl(.012,1.085,metal,x,1.4175,0,scene,48);
upperPart(.65,.025,.04,.0018,metal,-.28,1.96,0);
for(const x of [-.57,.01])upperPart(.045,.028,.055,.003,dark,x,1.943,0);
const postFootGeometry=roundedCylinderGeometry(.025,.018,.0015);
for(const x of [-.57,.01]){
 const foot=new T.Mesh(postFootGeometry,metal);
 foot.position.set(x,.886,0);
 scene.add(foot);
}
const top=1.82,cx=-.28;const scaleGroup=new T.Group();scene.add(scaleGroup);box(.055,.80,.004,cream,-.63,1.47,.0095,scaleGroup);
// The graduation is drawn once as a texture: one millimetre per mark, labelled in centimetres.
const rulerCanvas=document.createElement('canvas');rulerCanvas.width=128;rulerCanvas.height=1400;const rc=rulerCanvas.getContext('2d');rc.fillStyle='#edf0e9';rc.fillRect(0,0,128,1400);rc.fillStyle='#273c40';rc.strokeStyle='#273c40';rc.lineWidth=1;
for(let mm=0;mm<=700;mm++){const y=mm*2+.5;rc.beginPath();rc.moveTo(110,Math.min(y,1399));rc.lineTo(mm%100===0?44:mm%10===0?70:93,Math.min(y,1399));rc.stroke();if(mm%100===0&&mm<700){rc.font='29px Arial';rc.textAlign='left';rc.textBaseline='middle';rc.fillText(String(mm/10),2,Math.max(16,y));}}
const rulerTexture=new T.CanvasTexture(rulerCanvas);rulerTexture.colorSpace=T.SRGBColorSpace;const rulerFace=new T.Mesh(new T.PlaneGeometry(.047,.7),new T.MeshBasicMaterial({map:rulerTexture,side:T.DoubleSide}));rulerFace.position.set(-.63,top-.35,.012);scaleGroup.add(rulerFace);
pick(scaleGroup,'Нажмите, чтобы приблизить линейку',()=>focusView(new T.Vector3(-.52,1.48,.04),1.45,{az:.15,el:.05}));
let wheelGroup=new T.Group(),rotor=new T.Group();scene.add(wheelGroup);wheelGroup.position.set(cx,top,0);wheelGroup.add(rotor);
// Local finishes keep the teaching room unchanged while giving the instrument
// distinct brushed metal, painted housing and matte fibre surfaces.
const wheelSteel=new T.MeshStandardMaterial({color:0x89999b,metalness:.66,roughness:.39});
const clampSteel=new T.MeshStandardMaterial({color:0x819094,metalness:.53,roughness:.48});
const screwSteel=new T.MeshStandardMaterial({color:0xa7b2b2,metalness:.7,roughness:.34});
const threadSteel=new T.MeshStandardMaterial({color:0x637478,metalness:.62,roughness:.43});
const sensorCoat=new T.MeshStandardMaterial({color:0x879593,metalness:.28,roughness:.55});
const sensorFace=new T.MeshStandardMaterial({color:0x26383d,metalness:.12,roughness:.72});
const threadMat=new T.MeshStandardMaterial({color:0x39464a,metalness:0,roughness:.93});
const markInk=new T.MeshStandardMaterial({color:0xb65b3f,metalness:0,roughness:.86});
const reflective=new T.MeshStandardMaterial({color:0xd5ded8,metalness:.1,roughness:.87});
// A closed annular section, with a bore for the shaft or the spokes.
function rotorRing(part,material,lip=null){
 const {inner,outer,depth}=part,z=depth/2;
 const profile=lip?[
  [inner,-z],[lip.inner,-z],[lip.inner,-z-lip.depth],[outer,-z-lip.depth],
  [outer,z+lip.depth],[lip.inner,z+lip.depth],[lip.inner,z],[inner,z],[inner,-z]
 ]:[[inner,-z],[outer,-z],[outer,z],[inner,z],[inner,-z]];
 // Split adjacent faces at each corner. Keep the annular faces flat and
 // the cylindrical walls smooth, including the two recesses in the steel rim.
 const points=[];
 for(let j=1;j<profile.length;j++){
  points.push(new T.Vector2(...profile[j-1]),new T.Vector2(...profile[j]));
 }
 const geometry=new T.LatheGeometry(points,144);
 const normal=geometry.attributes.normal;
 for(let j=0;j<normal.count;j++){
  const k=(j%points.length)&~1;
  const dr=points[k+1].x-points[k].x,dy=points[k+1].y-points[k].y;
  const phi=2*Math.PI*Math.floor(j/points.length)/geometry.parameters.segments;
  normal.setXYZ(j,Math.sign(dy)*Math.sin(phi),-Math.sign(dr),Math.sign(dy)*Math.cos(phi));
 }
 const mesh=new T.Mesh(geometry,material);
 mesh.rotation.x=Math.PI/2;
 return mesh;
}
function spokeGeometry({inner,outer,width,depth}){
 // Clip the two ends of the strip to the hub and rim circles.
 const a=Math.asin(width/(2*inner)),b=Math.asin(width/(2*outer));
 const outline=new T.Shape();
 outline.absarc(0,0,outer,-b,b,false);
 outline.absarc(0,0,inner,a,-a,true);
 outline.closePath();
 return new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:8})
  .translate(0,0,-depth/2);
}
function makeRotor(parent,index){
 const {body,hub,spokes,shaft,collar,seat,lip}=wheels[index];
 const alloy=new T.MeshStandardMaterial({color:0xb9c3c6,metalness:.48,roughness:.39});
 const rimMaterial=body.density===shaft.density
  ?new T.MeshStandardMaterial({color:0x536673,metalness:.59,roughness:.32}):alloy;
 parent.add(rotorRing(body,rimMaterial,lip));
 if(seat)parent.add(rotorRing(seat,alloy));
 if(spokes){
  parent.add(rotorRing(hub,alloy));
  const geometry=spokeGeometry(spokes);
  for(let k=0;k<spokes.count;k++){
   const spoke=new T.Mesh(geometry,alloy);
   spoke.rotation.z=Math.PI/2+2*Math.PI*k/spokes.count;
   parent.add(spoke);
  }
 }
 const axle=cyl(shaft.outer,shaft.depth,wheelSteel,0,0,0,parent,48);
 axle.rotation.x=Math.PI/2;
 // Reflective paint and the orientation mark have negligible mass.
 const stripe=cyl(shaft.outer+.00006,.012,reflective,0,0,.026,parent,48);
 stripe.rotation.x=Math.PI/2;
 for(const sign of [-1,1]){
  const end=rotorRing(collar,clampSteel);
  end.position.z=sign*collar.offset;
  parent.add(end);
 }
 const face=spokes||body;
 box(.003,.010,.00008,markInk,0,.035,face.depth/2+.00004,parent);
}
function buildWheel(){
 const geometries=new Set(),materials=new Set();
 for(const child of rotor.children){
  geometries.add(child.geometry);
  materials.add(child.material);
 }
 rotor.clear();
 for(const geometry of geometries)geometry.dispose();
 for(const material of materials){
  if(![reflective,wheelSteel,clampSteel,markInk].includes(material))material.dispose();
 }
 makeRotor(rotor,wi);
}
buildWheel();pick(wheelGroup,'Перетащите маятник по вертикали',null,'wheel');
const upperMount=upperPart(.035,.045,.23,.002,metal,cx,1.938,0);
for(const z of [-.105,.105]){
 cyl(.006,.02,dark,cx,1.919,z,scene,36);
 upperPart(.012,.02,.018,.001,dark,cx,1.93,z);
}
upperPart(.035,.035,.035,.002,metal,cx,1.925,0);
// The reflective band spans z=.020..032; the nearest winding begins at
// |z|=.040. The fibre's centreline clears the 4 mm axle and its own radius.
// The last turn ends at |z|=.040, clear of the reflective band.
// Both strands share one helix, mirrored along the axle. Its inner end
// rotates with the shaft; the free end travels axially as turns accumulate.
const coilSegments=560,coilSides=7,threadRadius=R+.0006;
const maxWrap=new Motion().wrap;
const tube=new T.BufferGeometry();
const ringSize=coilSides+1;
const vertices=new T.BufferAttribute(new Float32Array((coilSegments+1)*ringSize*3),3);
const normals=new T.BufferAttribute(new Float32Array(vertices.array.length),3);
const faces=[];
for(let j=0;j<coilSegments;j++)for(let k=0;k<coilSides;k++){
 const a=j*ringSize+k,b=a+ringSize;
 faces.push(a,b,a+1,b,b+1,a+1);
}
tube.setIndex(faces);
tube.setAttribute('position',vertices);
tube.setAttribute('normal',normals);
tube.boundingSphere=new T.Sphere(new T.Vector3(0,0,.0575),.02);
const section=Array.from({length:ringSize},(_,k)=>{
 const angle=2*Math.PI*k/coilSides;
 return [Math.cos(angle),Math.sin(angle)];
});
const strands=[-1,1].map(side=>{
 const coil=new T.Mesh(tube,threadMat);
 wheelGroup.add(coil);
 const anchor=new T.Vector3(cx,1.948,side*.075);
 const free=cyl(.0006,.1,threadMat,cx,1.9,anchor.z,scene,7);
 return {side,coil,anchor,free};
});
const upVector=new T.Vector3(0,1,0);
function syncThreads(){
 const wrap=motion.wrap,sign=Math.sign(motion.q)||1;
 const count=Math.ceil(coilSegments*wrap/maxWrap);
 const tip=motion.contact;
 const z=.040+.035*wrap/maxWrap;
 // The strand leaving the axle is tangent on the straight branch.
 // Within the turn follow the rotating attachment point instead.
 const angle=Math.atan2(tip.y,tip.x);
 if(count){
  for(let j=0;j<=count;j++){
   const f=j/count,a=(f-1)*wrap/R;
   const x=Math.cos(a),y=Math.sin(a);
   for(let k=0;k<ringSize;k++){
    const [radial,axial]=section[k],i=j*ringSize+k;
    const radius=threadRadius+.00045*radial;
    vertices.setXYZ(i,radius*x,radius*y,.040+f*(z-.040)+.00045*axial);
    normals.setXYZ(i,radial*x,radial*y,axial);
   }
  }
  vertices.needsUpdate=normals.needsUpdate=true;
 }
 tube.setDrawRange(0,count*coilSides*6);
 for(const {side,coil,anchor,free} of strands){
  coil.visible=count>0;
  coil.scale.set(1,sign,side);
  coil.rotation.z=angle;
  const end=new T.Vector3(cx+threadRadius*tip.x,wheelGroup.position.y+threadRadius*tip.y,side*z);
  const delta=anchor.clone().sub(end);
  free.scale.y=delta.length()/.1;
  free.position.lerpVectors(end,anchor,.5);
  free.quaternion.setFromUnitVectors(upVector,delta.normalize());
 }
}
// One torque shaft operates both hooks. Their shelves support the end caps,
// while the common rotation withdraws the shelves before the wheel can fall.
const latch=new T.Group();scene.add(latch);
upperPart(.16,.014,.36,.002,dark,cx+.025,1.942,0,latch);
const pivotX=cx+.052,pivotY=1.872;
for(const z of [-.166,.166]){
 upperPart(.028,.075,.035,.0025,metal,pivotX,1.910,z,latch);
 const bush=cyl(.012,.038,dark,pivotX,pivotY,z,latch,48);bush.rotation.x=Math.PI/2;
}
const releaseRotor=new T.Group();releaseRotor.position.set(pivotX,pivotY,0);latch.add(releaseRotor);
const shaft=cyl(.006,.3696,metal,0,0,0,releaseRotor,48);shaft.rotation.x=Math.PI/2;
// Sweep a single round bar along two tangent quarter bends. The flat run
// touches the underside of the axle collar when the latch is closed.
function makeHookGeometry(){
 const radius=.007,bend=.011,stem=.023,upper=.002;
 const lower=pivotY-top+wheels[0].collar.outer+radius;
 const sides=40,vertices=[],normals=[],indices=[];
 function ring(x,y,angle,r=radius,roll=0){
  const start=vertices.length/3;
  for(let i=0;i<sides;i++){
   const a=2*Math.PI*i/sides,c=Math.cos(a),s=Math.sin(a);
   const nx=Math.sin(angle)*c,ny=-Math.cos(angle)*c;
   vertices.push(x+r*nx,y+r*ny,r*s);
   normals.push(nx*Math.cos(roll)-Math.cos(angle)*Math.sin(roll),
    ny*Math.cos(roll)-Math.sin(angle)*Math.sin(roll),s*Math.cos(roll));
   if(start){
    const u=start+i,v=start+(i+1)%sides;
    indices.push(u-sides,v-sides,u,u,v-sides,v);
   }
  }
 }
 ring(-.0055,-upper,0);
 for(let i=0;i<=24;i++){
  const a=i*Math.PI/48;
  ring(-stem+bend*(1-Math.sin(a)),-upper-bend*(1-Math.cos(a)),a);
 }
 for(let i=0;i<=24;i++){
  const a=i*Math.PI/48;
  ring(-stem-bend*(1-Math.cos(a)),-lower+bend*(1-Math.sin(a)),Math.PI/2-a);
 }
 // Round the lip of the free end and close its face.
 const end=-.0785,fillet=.0015;
 for(let i=0;i<=8;i++){
  const a=i*Math.PI/16;
  ring(end+fillet*(1-Math.sin(a)),-lower,0,radius-fillet*(1-Math.cos(a)),a);
 }
 const centre=vertices.length/3;
 vertices.push(end,-lower,0);normals.push(-1,0,0);
 for(let i=0;i<sides;i++)indices.push(centre,centre-sides+i,centre-sides+(i+1)%sides);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setIndex(indices);
 return geometry;
}
const hookGeometry=makeHookGeometry();
for(const sign of [-1,1]){
 const z=sign*.111;
 const collar=cyl(.011,.025,dark,0,0,z,releaseRotor,48);collar.rotation.x=Math.PI/2;
 const hook=new T.Mesh(hookGeometry,metal);hook.position.z=z;releaseRotor.add(hook);
 const pivotHead=cyl(.008,.027,metal,0,0,z,releaseRotor,48);pivotHead.rotation.x=Math.PI/2;
}
// The lever is fixed to the same shaft, with a visible pivot and two end stops.
const handleZ=.185;
function roundedCylinderGeometry(radius,length,fillet,sides=48,steps=6){
 const profile=[new T.Vector2(0,-length/2)];
 for(const side of [-1,1])for(let i=0;i<=steps;i++){
  const a=(i+(side<0?-steps:0))*Math.PI/(2*steps);
  profile.push(new T.Vector2(radius-fillet+fillet*Math.cos(a),
   side*(length/2-fillet)+fillet*Math.sin(a)));
 }
 profile.push(new T.Vector2(0,length/2));
 return new T.LatheGeometry(profile,sides);
}
function leverPart(radius,length,fillet,material,x){
 const part=new T.Mesh(roundedCylinderGeometry(radius,length,fillet),material);
 part.rotation.x=Math.PI/2;
 part.position.set(x,0,handleZ);
 releaseRotor.add(part);
 return part;
}
const leverHub=leverPart(.014,.025,.0012,dark,0);
const leverArm=upperPart(.073,.009,.014,.002,red,-.042,0,handleZ,releaseRotor);
const grip=leverPart(.009,.026,.002,red,-.083);
// Rotation stops are inside the right bearing block; the lever's angular
// travel is limited by latchPhase, so no unsupported external stops are drawn.
const startHousing = upperPart(.025,.053,.035,.001,dark,cx,1.916,-.034,latch);
const startInletLength = .010;
const startInletRadius = .006;
const startBoreRadius = .003;
// The inlet's back rim lies on the housing face; its open mouth faces -Z.
const startInletMouth = startHousing.position.clone();
// Keep the gland below the mount and the axial run beside the rear thread.
startInletMouth.y=upperMount.position.y-upperMount.geometry.parameters.height/2-startInletRadius-.002;
startInletMouth.x+=startHousing.geometry.parameters.width/2-startInletRadius-.001;
startInletMouth.z -= startHousing.geometry.parameters.depth/2 + startInletLength;
const startInletShape = new T.Shape();
startInletShape.absarc(0,0,startInletRadius,0,2*Math.PI,false);
const startBore = new T.Path();
startBore.absarc(0,0,startBoreRadius,0,2*Math.PI,true);
startInletShape.holes.push(startBore);
const startInlet = new T.Mesh(new T.ExtrudeGeometry(startInletShape,{
 depth:startInletLength,bevelEnabled:false,curveSegments:16,
}),dark);
startInlet.position.copy(startInletMouth);
latch.add(startInlet);
const startCableEnd = startInletMouth.clone().add(new T.Vector3(0,0,.006));
pick(leverArm,'Освободить ось',release);pick(grip,'Освободить ось',release);
const sensor=new T.Group();sensor.position.x=-.57;scene.add(sensor);
// The slit and both ears share the screw's clamping parameter. Only the ring
// flexes: the sensor, ruler pointer and its bracket retain their positions.
const clampOuter=.016;
function clampGeometry(t){
 const gap=.07+.11*t,start=Math.PI/2+gap,end=start+2*Math.PI-2*gap;
 const outline=new T.Shape(),outer=clampOuter,inner=.01225;
 outline.absarc(0,0,outer,start,end,false);
 outline.lineTo(inner*Math.cos(end),inner*Math.sin(end));
 outline.absarc(0,0,inner,end,start,true);outline.closePath();
 return new T.ExtrudeGeometry(outline,{depth:.022,steps:1,bevelEnabled:false,curveSegments:32});
}
const collar=new T.Mesh(clampGeometry(0),clampSteel);
collar.rotation.x=Math.PI/2;collar.position.y=.011;sensor.add(collar);
const clampEars=[];
for(const sign of [-1,1]){
 const x=sign*.0046,ear=box(.007,.014,.010,clampSteel,x,0,.019,sensor);
 const bore=cyl(.0035,.001,screwSteel,x,0,.0245,sensor,16);bore.rotation.x=Math.PI/2;
 clampEars.push({sign,ear,bore});
}
const profile=new T.Shape(),r=.003,hw=.022,hh=.015;
profile.moveTo(-hw+r,-hh);profile.lineTo(hw-r,-hh);profile.quadraticCurveTo(hw,-hh,hw,-hh+r);profile.lineTo(hw,hh-r);profile.quadraticCurveTo(hw,hh,hw-r,hh);profile.lineTo(-hw+r,hh);profile.quadraticCurveTo(-hw,hh,-hw,hh-r);profile.lineTo(-hw,-hh+r);profile.quadraticCurveTo(-hw,-hh,-hw+r,-hh);
const head=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:.024,steps:1,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:2,curveSegments:3}),sensorCoat);head.position.set(.060,0,.018);sensor.add(head);
// Two perpendicular straight legs joined by a tangent quarter-circle.
const headRear=head.position.z-head.geometry.parameters.options.bevelThickness;
const bracketX=head.position.x-.014,bendRadius=.009,rodRadius=.0045;
const bracketPath=new class extends T.Curve{
 getPoint(t,out=new T.Vector3()){
  const first=bracketX-bendRadius-clampOuter,arc=Math.PI*bendRadius/2;
  const s=t*(first+arc+headRear-bendRadius);
  if(s<=first)return out.set(clampOuter+s,0,0);
  if(s>=first+arc)return out.set(bracketX,0,bendRadius+s-first-arc);
  const angle=(s-first)/bendRadius;
  return out.set(bracketX-bendRadius+bendRadius*Math.sin(angle),0,bendRadius*(1-Math.cos(angle)));
 }
}();
const bracket=new T.TubeGeometry(bracketPath,64,rodRadius,24,false);
// Cope the first ring to the curved collar, including its polygonal tolerance.
const rim=bracket.attributes.position;
for(let i=0;i<=bracket.parameters.radialSegments;i++){
 rim.setX(i,Math.sqrt(clampOuter**2-rim.getZ(i)**2)-.000025);
}
sensor.add(new T.Mesh(bracket,screwSteel));
box(.039,.026,.0015,clampSteel,.060,0,.0415,sensor);
box(.002,.028,.019,clampSteel,.084,0,.026,sensor);
box(.0015,.023,.016,sensorFace,.086,0,.026,sensor);
const emitter=cyl(.003,.0018,red,.088,0,.026,sensor,16);emitter.rotation.z=Math.PI/2;
const receiver=cyl(.003,.0018,dark,.088,.008,.026,sensor,16);receiver.rotation.z=Math.PI/2;
const indicatorMaterial=new T.MeshBasicMaterial({color:0x623a35});
cyl(.004,.0015,clampSteel,.060,.0172,.029,sensor,16);
const indicator=cyl(.002,.0016,indicatorMaterial,.060,.0182,.029,sensor,16);
// The rear cable entry sits clear of the bracket's attachment on the same face.
const sensorJackLocal=new T.Vector3(.064,0,.0065);
const socket=cyl(.005,.012,sensorFace,.064,0,.0125,sensor,16);socket.rotation.x=Math.PI/2;
// One right-handed helical ridge runs through the ears. The plain shaft and
// retained knob rotate and travel together, with a short captive axial stroke.
const screwAssembly=new T.Group();screwAssembly.position.z=.022;sensor.add(screwAssembly);
const threadPoints=[],threadStart=-.021,threadEnd=.016,threadPitch=.0018;
for(let k=0;k<=360;k++){
 const u=k/360,a=2*Math.PI*(threadEnd-threadStart)*u/threadPitch;
 threadPoints.push(new T.Vector3(threadStart+(threadEnd-threadStart)*u,.0023*Math.cos(a),.0023*Math.sin(a)));
}
// One fixed, indexed mesh: a 3 mm plain tip, then one continuous helical ridge
// through the ears and up to the knob. Both surfaces share the screw transform.
const shaftGeometry=new T.CylinderGeometry(.00195,.00195,.041,20);
shaftGeometry.rotateZ(Math.PI/2);shaftGeometry.translate(-.0035,0,0);
const ridgeGeometry=new T.TubeGeometry(new T.CatmullRomCurve3(threadPoints),360,.00068,8,false);
const screwGeometry=new T.BufferGeometry(),shaftCount=shaftGeometry.getAttribute('position').count;
for(const [attribute,size] of [['position',3],['normal',3],['uv',2]]){
 screwGeometry.setAttribute(attribute,new T.Float32BufferAttribute([
  ...shaftGeometry.getAttribute(attribute).array,...ridgeGeometry.getAttribute(attribute).array
 ],size));
}
const shaftIndices=Array.from(shaftGeometry.index.array),ridgeIndices=Array.from(ridgeGeometry.index.array,i=>i+shaftCount);
screwGeometry.setIndex([...shaftIndices,...ridgeIndices]);
screwGeometry.addGroup(0,shaftIndices.length,0);
screwGeometry.addGroup(shaftIndices.length,ridgeIndices.length,1);
shaftGeometry.dispose();ridgeGeometry.dispose();
const screw=new T.Mesh(screwGeometry,[screwSteel,threadSteel]);screwAssembly.add(screw);
const screwHandle=new T.Group();screwHandle.position.x=.0205;screwAssembly.add(screwHandle);
const knurled=new T.MeshStandardMaterial({color:0x899598,metalness:.65,roughness:.45});
const sensorKnob=cyl(.0085,.007,screwSteel,0,0,0,screwHandle,24);sensorKnob.rotation.z=Math.PI/2;
for(let k=0;k<16;k++){
 const a=k*Math.PI/8;
 const ridge=cyl(.0005,.005,knurled,0,Math.cos(a)*.0085,Math.sin(a)*.0085,screwHandle,6);
 ridge.rotation.z=Math.PI/2;
}
let screwTravel=0,screwTarget=0,lastClampShape=0;function setSensorLock(v){sensorLocked=v;screwTarget=v?0:1;status(v?'Датчик закреплён.':'Перетащите датчик по стойке');}
pick(screwHandle,'Винт датчика',()=>setSensorLock(!sensorLocked),'screw');
pick(screw,'Винт датчика',()=>setSensorLock(!sensorLocked));
pick(sensor,'Нажмите, чтобы настроить высоту',openSensorSettings,'sensor');
// A single straight pointer joins the collar to the graduation. The thin
// ruler sits nearly flush with the post, so only a shallow depth slope is needed.
const marker=new T.Group();sensor.add(marker);
const arrowMetal=new T.MeshStandardMaterial({color:0xd87937,metalness:.38,roughness:.46});
const arrowBase=new T.Vector3(-.011,0,.011),arrowEnd=new T.Vector3(-.036,0,.0155);
const arrowVector=new T.Vector3().subVectors(arrowEnd,arrowBase);
const arrowStem=new T.Mesh(new T.CylinderGeometry(.00125,.00125,arrowVector.length(),8),arrowMetal);
arrowStem.position.copy(arrowBase).add(arrowEnd).multiplyScalar(.5);arrowStem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),arrowVector.normalize());marker.add(arrowStem);
const arrowHead=new T.Shape();arrowHead.moveTo(-.043,0);arrowHead.lineTo(-.035,.0035);arrowHead.lineTo(-.035,-.0035);arrowHead.closePath();
const tip=new T.Mesh(new T.ShapeGeometry(arrowHead),new T.MeshStandardMaterial({color:0xe17d35,metalness:.3,roughness:.5,side:T.DoubleSide}));tip.position.z=.016;marker.add(tip);
const laserOrigin=emitter.position.x+emitter.geometry.parameters.height/2;
const laserZ=emitter.position.z;
const wallX=laserWall.position.x-sensor.position.x;
// Short axial segments keep the beam visible in the software renderer
// even when the wall end lies outside the camera's clipping planes.
const beam=new T.Mesh(new T.CylinderGeometry(.00035,.00035,1,8,64),
 new T.MeshBasicMaterial({color:0xff2616,transparent:true,opacity:.065,depthWrite:false,fog:false,toneMapped:false}));
beam.rotation.z=-Math.PI/2;
const impact=new T.Mesh(new T.SphereGeometry(.0022,10,8),new T.MeshBasicMaterial({color:0xff3c22}));
function laserSpotTexture(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');
 const glow=ctx.createRadialGradient(64,64,0,64,64,64);
 glow.addColorStop(0,'#ff5538');
 glow.addColorStop(.14,'#ff1005');
 glow.addColorStop(.25,'rgba(255,0,0,.98)');
 glow.addColorStop(.34,'rgba(255,0,0,.46)');
 glow.addColorStop(.54,'rgba(255,0,0,.12)');
 glow.addColorStop(1,'rgba(255,0,0,0)');
 ctx.fillStyle=glow;
 ctx.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 return map;
}
const wallSpot=new T.Mesh(new T.PlaneGeometry(.028,.028),
 new T.MeshBasicMaterial({map:laserSpotTexture(),transparent:true,depthWrite:false,fog:false,
  toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
wallSpot.rotation.y=-Math.PI/2;
wallSpot.position.set(wallX-.0002,0,laserZ);
beam.userData.blendLast=wallSpot.userData.blendLast=true;
for(const light of [beam,impact,wallSpot]){
 // Light must not intercept clicks intended for equipment behind it.
 light.raycast=()=>{};
 sensor.add(light);
}
function syncLaser(){
 const enabled=power&&connected.power&&connected.sensor;
 const blocked=laserReflection(motion.x,h);
 const dy=motion.x-h;
 const end=blocked?wheelGroup.position.x-sensor.position.x-Math.sqrt(Math.max(0,R*R-dy*dy)):wallX;
 beam.visible=enabled;
 beam.scale.y=end-laserOrigin;
 beam.position.set((laserOrigin+end)/2,0,laserZ);
 wallSpot.visible=enabled&&!blocked;
 impact.visible=enabled&&blocked;
 impact.position.set(end,0,laserZ);
 indicator.material.color.setHex(impact.visible?0xff3c22:0x623a35);
}
let lastImpact=false;
const meter=new T.Group();meter.position.set(.47,.95,.13);scene.add(meter);
const caseMetal=new T.MeshStandardMaterial({color:0xbec5c7,metalness:.46,roughness:.48});
const caseEdge=new T.MeshStandardMaterial({color:0xe1e4e1,metalness:.45,roughness:.38});
const panelBlack=new T.MeshStandardMaterial({color:0x24292d,metalness:.15,roughness:.65});
const ventBlack=new T.MeshStandardMaterial({color:0x121a1c,roughness:.91});
const rubber=new T.MeshStandardMaterial({color:0x1a1c1d,roughness:.92});
const plugMetal=new T.MeshStandardMaterial({color:0xaeb8b6,metalness:.78,roughness:.27});
const displayDark=new T.MeshStandardMaterial({color:0x061e10,metalness:.06,roughness:.32});
const litGreen=new T.MeshBasicMaterial({color:0xb0eb9a}),dimGreen=new T.MeshBasicMaterial({color:0x21412b});
function roundedShape(w,h,r){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
// Round exposed rims inside the original cylinder envelope.
function instrumentPart(radius,length,material,x,y,z,parent,fillet){
 const geometry=roundedCylinderGeometry(radius,length,fillet,radius>=.009?48:32,4);
 const part=new T.Mesh(geometry,material);
 part.position.set(x,y,z);
 parent.add(part);
 return part;
}
function roundedPart(w,h,d,r,mat,x,y,z,parent=meter,bevelSegments=4,curveSegments=10){
 const geometry=new T.ExtrudeGeometry(roundedShape(w,h,r),{
  depth:d,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments,curveSegments
 });
 const part=new T.Mesh(geometry,mat);
 part.position.set(x,y,z);
 parent.add(part);
 return part;
}
// The aluminium shell and its four feet occupy the original table footprint.
const shellShape=roundedShape(.39,.20,.018),shellPowerBore=new T.Path();
shellPowerBore.absarc(-.121,-.062,.00325,0,Math.PI*2,true);shellShape.holes.push(shellPowerBore);
const shell=new T.Mesh(new T.ExtrudeGeometry(shellShape,{depth:.19,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:5,curveSegments:12}),caseMetal);
shell.position.set(0,.025,-.095);meter.add(shell);
for(const x of [-.152,.152])for(const z of [-.066,.066]){const foot=instrumentPart(.015,.034,rubber,x,-.094,z,meter,.0016);}
const frontTrimShape=roundedShape(.375,.188,.015),trimDcHole=new T.Path();
trimDcHole.absarc(-.121,-.062,.0063,0,Math.PI*2,true);frontTrimShape.holes.push(trimDcHole);
const frontTrim=new T.Mesh(new T.ExtrudeGeometry(frontTrimShape,{depth:.003,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:5,curveSegments:12}),caseEdge);
frontTrim.position.set(0,.025,.097);meter.add(frontTrim);
const panelShape=roundedShape(.358,.174,.010);
const powerAperture=new T.Path();powerAperture.absarc(-.130,-.018,.0126,0,Math.PI*2,true);
panelShape.holes.push(powerAperture);
const dcAperture=new T.Path();dcAperture.absarc(-.121,-.062,.0063,0,Math.PI*2,true);
panelShape.holes.push(dcAperture);
const panelFace=new T.Mesh(new T.ExtrudeGeometry(panelShape,{depth:.002,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:5,curveSegments:12}),panelBlack);
panelFace.position.set(0,.025,.102);meter.add(panelFace);
// Seat each rear part against the actual bevelled surface in meter coordinates.
function seatRearPart(part,surfaceZ){
 part.geometry.computeBoundingBox();
 const {min,max}=part.geometry.boundingBox;
 part.position.z=surfaceZ-max.z;
 return part.position.z+min.z;
}
shell.geometry.computeBoundingBox();
const rearPlate=roundedPart(.369,.182,.002,.013,caseEdge,0,shell.position.y,0);
const rearFaceZ=seatRearPart(rearPlate,shell.position.z+shell.geometry.boundingBox.min.z);
for(const y of [.060,.026,-.008])for(let i=0;i<22;i++){
 seatRearPart(roundedPart(.0037,.024,.0007,.0018,ventBlack,-.122+i*.0116,y,0,meter,2,5),rearFaceZ);
}
const screwDepth=.0017;
function panelScrew(x,y,z,back=false){
 const head=instrumentPart(.004,screwDepth,plugMetal,x,y,z,meter,.0003);
 head.rotation.x=Math.PI/2;
 const slotZ=back?z-screwDepth/2-.00035:z+.0015;
 box(.004,.00055,.0007,ventBlack,x,y,slotZ,meter);
 box(.00055,.004,.0007,ventBlack,x,y,slotZ,meter);
}
for(const x of [-.170,.170])for(const y of [-.050,.100]){
 panelScrew(x,y,.108);
 panelScrew(x,y,rearFaceZ-screwDepth/2,true);
}
function faceText(s,w,h,x,y,z=.110,size=28,bg='#24292d',fg='#e8ece8',parent=meter,weight='normal'){
 const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);
 const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle=fg;
 ctx.font=`${weight} ${size*2}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';
 s.split('\n').forEach((line,i,lines)=>ctx.fillText(line,256,c.height/2+(i-(lines.length-1)/2)*(size*2+12)));
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx,transparent:true,alphaTest:.06,depthWrite:false,side:T.DoubleSide}));
 // Silk-screen print sits just above the panel, not several millimetres away.
 m.position.set(x,y,parent===meter&&z>=.109&&z<=.1115?.1058:z);parent.add(m);return m;
}
faceText('ЛАБОРАТОРНЫЙ\nСЕКУНДОМЕР',.090,.025,-.072,.095,.111,26);
faceText('МЛ-01',.052,.024,.025,.095,.111,50);
faceText('Опыт\n«Маятник Максвелла»',.092,.025,.113,.095,.111,23);
const fineRule=new T.MeshBasicMaterial({color:0xd9dfdd});
for(const x of [-.020,.062])box(.0007,.022,.0003,fineRule,x,.095,.1058,meter);
// Each digit is composed of seven shallow solid segments; only its illumination changes.
const displayFrame=roundedPart(.195,.047,.0085,.008,rubber,-.057,.060,.1035);
roundedPart(.187,.039,.002,.006,displayDark,-.057,.060,.111);
pick(displayFrame,'Нажмите, чтобы приблизить секундомер',()=>viewMeter());
const digitBars=[];
for(let i=0;i<5;i++){
 const x=-.084+i*.025, bars=[];
 for(const [dx,dy,w,h] of [[0,.016,.018,.0025],[.010,.008,.0025,.014],[.010,-.008,.0025,.014],[0,-.016,.018,.0025],[-.010,-.008,.0025,.014],[-.010,.008,.0025,.014],[0,0,.018,.0025]])bars.push(box(w,h,.001,dimGreen,x+dx,.060+dy,.115,meter));
 digitBars.push(bars);
}
const decimalDots=[];for(let i=0;i<4;i++)decimalDots.push(box(.003,.003,.001,litGreen,-.071+i*.025,.040,.115,meter));
faceText('с',.012,.020,.033,.058,.115,48,'#061e10','#b0eb9a');
// The READY legend is part of the display glass, using a small pixel matrix.
const readyGlyphs={
 'Г':['11111','10000','10000','10000','10000','10000','10000'],
 'О':['01110','10001','10001','10001','10001','10001','01110'],
 'Т':['11111','00100','00100','00100','00100','00100','00100'],
 'В':['11110','10001','10001','11110','10001','10001','11110']
};
const readyCanvas=document.createElement('canvas');readyCanvas.width=116;readyCanvas.height=32;
const readyCtx=readyCanvas.getContext('2d');readyCtx.fillStyle='#ffffff';
for(const [index,letter] of [...'ГОТОВ'].entries())for(let row=0;row<7;row++)for(let col=0;col<5;col++)
 if(readyGlyphs[letter][row][col]==='1')readyCtx.fillRect(14+index*18+col*3,5+row*3,3,3);
const readyTexture=new T.CanvasTexture(readyCanvas);readyTexture.magFilter=T.NearestFilter;readyTexture.colorSpace=T.SRGBColorSpace;
const readyInk=new T.MeshBasicMaterial({map:readyTexture,color:dimGreen.color.clone(),transparent:true,alphaTest:.1,depthWrite:false});
const readyLegend=new T.Mesh(new T.PlaneGeometry(.044,.014),readyInk);
readyLegend.position.set(-.124,.060,.1153);meter.add(readyLegend);
let readyGlow=0;
const readyBright=new T.Color(0xc4ffad);
function updateReadyLegend(dt){
 const waiting=power&&connected.power&&armed&&!running&&latchMotion==='locked';
 readyGlow=waiting?1-(1-readyGlow)*Math.exp(-Math.min(dt,.05)*13):0;
 readyInk.color.copy(dimGreen.color).lerp(readyBright,readyGlow);
}
let displayTexture=true;
function paintDisplay(){const value=meterText(),chars=value.replace('.','').slice(0,5),map={0:[0,1,2,3,4,5],1:[1,2],2:[0,1,6,4,3],3:[0,1,6,2,3],4:[5,6,1,2],5:[0,5,6,2,3],6:[0,5,6,4,2,3],7:[0,1,2],8:[0,1,2,3,4,5,6],9:[0,1,2,3,5,6]};digitBars.forEach((bars,i)=>bars.forEach((bar,k)=>{bar.material=power&&connected.power&&i<chars.length&&map[chars[i]]?.includes(k)?litGreen:dimGreen;}));decimalDots.forEach((dot,i)=>dot.visible=power&&connected.power&&value.indexOf('.')===i+1);powerLamp.material=power&&connected.power?litGreen:dimGreen;modeLamps[0].material=power&&connected.power&&meterMode===0?litGreen:dimGreen;modeLamps[1].material=power&&connected.power&&meterMode===1?litGreen:dimGreen;}
const buttonMotions=[];
function faceButton(x,y,w,h,caption,mat,action,ink='#f3f3f0'){
 const assembly=new T.Group();assembly.position.set(x,y,0);meter.add(assembly);
 roundedPart(w,h,.0055,.004,mat,0,0,.1025,assembly);
 faceText(caption,w-.003,h-.004,0,0,.1095,caption.length>8?25:33,'#'+mat.color.getHexString(),ink,assembly);
 pick(assembly,{'ГОТОВ':'Подготовить измерение','СТАРТ/СТОП':'Освободить ось','СБРОС':'Сбросить показание','РЕЖИМ':'Сменить режим измерения'}[caption],action);
 const motion={assembly,target:0,velocity:0};assembly.userData.buttonMotion=motion;buttonMotions.push(motion);
 return assembly;
}
faceText('СЕТЬ',.039,.010,-.130,.031,.111,33);
const powerSeat=new T.Mesh(new T.TorusGeometry(.0118,.0007,16,64),rubber);
powerSeat.position.set(-.130,.007,.1052);meter.add(powerSeat);
const powerRecess=cyl(.0125,.0005,rubber,-.130,.007,.1017,meter,40);powerRecess.rotation.x=Math.PI/2;
const powerCap=new T.Group();powerCap.position.set(-.130,.007,0);meter.add(powerCap);
const powerButton=instrumentPart(.011,.008,new T.MeshStandardMaterial({color:0xc83022,metalness:.28,roughness:.43}),0,0,.105,powerCap,.0012);powerButton.rotation.x=Math.PI/2;
pick(powerCap,'Питание прибора',togglePower);
const powerLockedZ=-.0036,powerBottomZ=-.0067;
let powerPressTarget=0,powerVisualState=power,powerPhase='idle',powerPhaseTime=0,powerPhaseStart=0;
const powerInk=new T.MeshBasicMaterial({color:0xf4f5ef});
const powerArc=[];for(let i=0;i<=18;i++){const a=Math.PI*(2/3+5*i/54);powerArc.push(new T.Vector3(.0058*Math.cos(a),.0058*Math.sin(a),.1095));}
powerCap.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(powerArc),48,.00055,10,false),powerInk));
box(.0014,.006,.0008,powerInk,0,.006,.1095,powerCap);
roundedPart(.014,.006,.0008,.0025,rubber,-.130,.022,.1034);
const powerLamp=new T.Mesh(new T.ShapeGeometry(roundedShape(.010,.003,.0015)),dimGreen);
powerLamp.position.set(-.130,.022,.1055);meter.add(powerLamp);
box(.0007,.039,.0003,fineRule,-.095,.014,.1058,meter);
const buttonGray=new T.MeshStandardMaterial({color:0x697175,metalness:.23,roughness:.48});
faceButton(-.049,.014,.061,.023,'ГОТОВ',buttonGray,prepare);
faceButton(.037,.014,.078,.023,'СТАРТ/СТОП',new T.MeshStandardMaterial({color:0xbd3024,metalness:.27,roughness:.43}),release);
faceButton(.123,.014,.060,.023,'СБРОС',buttonGray,resetMeter);
function panelOutline(w,h,r,x,y,gap){
 const t=.00065,z=.1058,top=h/2,bottom=-h/2,side=w/2;
 box(w-2*r,t,.0003,fineRule,x,y+bottom,z,meter);
 const run=(w-2*r-gap)/2;
 for(const sign of [-1,1]){
  box(run,t,.0003,fineRule,x+sign*(gap/2+run/2),y+top,z,meter);
  box(t,h-2*r,.0003,fineRule,x+sign*side,y,z,meter);
 }
 for(const [dx,dy,a] of [[side-r,top-r,0],[-side+r,top-r,Math.PI/2],[-side+r,bottom+r,Math.PI],[side-r,bottom+r,Math.PI*1.5]]){
  const arc=new T.Mesh(new T.RingGeometry(r-t,r,10,1,a,Math.PI/2),fineRule);
  arc.position.set(x+dx,y+dy,z);meter.add(arc);
 }
}
panelOutline(.104,.050,.007,.113,.058,.044);
faceText('Режим',.044,.008,.113,.079,.111,38);
const modeLamps=[];for(const y of [.070,.056]){
 const seat=instrumentPart(.0042,.0012,rubber,.082,y,.105,meter,.00024);seat.rotation.x=Math.PI/2;
 const lamp=instrumentPart(.0028,.0007,dimGreen,.082,y,.10555,meter,.00018);lamp.rotation.x=Math.PI/2;modeLamps.push(lamp);
}
faceText('Время спуска',.076,.010,.130,.070,.111,32);
faceText('Интервал',.068,.010,.124,.056,.111,33);
faceButton(.115,.042,.061,.011,'РЕЖИМ',buttonGray,toggleMeterMode);
panelOutline(.322,.044,.007,0,-.033,.090);
faceText('ПОДКЛЮЧЕНИЯ',.094,.010,0,-.011,.111,30);
const cableMeshes={},plugObjects={},plugTargets={},plugRests={},plugPhases={};let plugDrag=null,spareDrag=null;
const socketXs=[-.121,-.022,.084],socketY=-.037;
const powerDockZ=.1144;
const socketBlack=new T.MeshStandardMaterial({color:0x25292a,metalness:.28,roughness:.42});
const socketContact=new T.MeshStandardMaterial({color:0xa18b69,metalness:.72,roughness:.32});
for(const [index,name] of ['power','start','sensor'].entries()){
 const x=socketXs[index],y=socketY,plastic=new T.MeshStandardMaterial({color:[0x25282b,0xc93527,0x2a9d48][index],metalness:.03,roughness:.62});
 let socket;
 if(index===0){
  // A recessed 5.5 × 2.1 mm DC inlet in a compact square plastic housing.
  const dcShape=roundedShape(.014,.014,.0016),hole=new T.Path();
  hole.absarc(0,0,.0048,0,Math.PI*2,true);dcShape.holes.push(hole);
  const housingMat=new T.MeshStandardMaterial({color:0x111313,metalness:.06,roughness:.84,side:T.DoubleSide});
  socket=new T.Mesh(new T.ExtrudeGeometry(dcShape,{depth:.00135,bevelEnabled:true,bevelSize:.00028,bevelThickness:.00025,bevelSegments:5,curveSegments:48}),housingMat);
  socket.position.set(x,y,.10455);meter.add(socket);
  // Fine raised perimeter moulding, integral with the compact square housing.
  const framePath=roundedShape(.0135,.0135,.00145).getPoints(48).map(p=>new T.Vector3(x+p.x,y+p.y,.10695));
  const frame=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(framePath,true),framePath.length,.00016,5,true),socketBlack);
  meter.add(frame);
  // The narrow moulded collar projects 1.6 mm beyond the square housing.
  // Its bore clears the plug's plastic neck while leaving the barrel seated inside.
  const lipProfile=[[.0037,.1061],[.00475,.1061],[.00475,.10745],[.00455,.1077],[.0038,.1077],[.0037,.10745]];
  const lip=new T.Mesh(new T.LatheGeometry(lipProfile.map(([r,z])=>new T.Vector2(r,z-.1061)),48),housingMat);
  lip.rotation.x=Math.PI/2;lip.position.set(x,y,.1061);meter.add(lip);
  // A flared entry leads to a 5.72 mm bore around the 5.5 mm plug barrel.
  const cupProfile=[[0,.0898],[.00286,.0898],[.00286,.0987],[.00310,.0990],[.00310,.1036],[.0035,.1049],[.0048,.1061]];
  const cup=new T.Mesh(new T.LatheGeometry(cupProfile.map(([r,z])=>new T.Vector2(r,z-.0898)),48),new T.MeshStandardMaterial({color:0x090a0a,metalness:0,roughness:.95,side:T.DoubleSide}));
  cup.rotation.x=Math.PI/2;cup.position.set(x,y,.0898);meter.add(cup);
  const innerRim=new T.Mesh(new T.TorusGeometry(.00477,.00016,8,48),socketBlack);
  innerRim.position.set(x,y,.10675);meter.add(innerRim);
  // Axial metal pin with a rounded nose, rooted in the rear contact carrier.
  const pinBase=cyl(.00152,.0008,socketContact,x,y,.0909,meter,32);pinBase.rotation.x=Math.PI/2;
  const pinShaft=cyl(.00104,.0130,plugMetal,x,y,.0977,meter,32);pinShaft.rotation.x=Math.PI/2;
  const pinTip=new T.Mesh(new T.SphereGeometry(.00104,24,16),plugMetal);pinTip.position.set(x,y,.1042);meter.add(pinTip);
  // A shaped spring contact runs along the lower bore, not across its mouth.
  const springMetal=new T.MeshStandardMaterial({color:0xbfc0b8,metalness:.82,roughness:.27,side:T.DoubleSide});
  const leafVerts=[],leafFaces=[],steps=24;
  for(let j=0;j<=steps;j++){
   const t=j/steps,a=Math.PI*1.27+Math.PI*.46*t,r=.00307;
   const z=.1005+.00055*Math.sin(Math.PI*t);
   for(const radius of [r-.00010,r+.00010])leafVerts.push(x+Math.cos(a)*radius,y+Math.sin(a)*radius,z);
   if(j<steps)leafFaces.push(j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2);
  }
  const springGeometry=new T.BufferGeometry();springGeometry.setAttribute('position',new T.Float32BufferAttribute(leafVerts,3));springGeometry.setIndex(leafFaces);springGeometry.computeVertexNormals();
  meter.add(new T.Mesh(springGeometry,springMetal));
  const tabCurve=new T.CatmullRomCurve3([new T.Vector3(x-.0024,y-.0015,.0997),new T.Vector3(x-.0028,y-.0018,.1002),new T.Vector3(x-.0028,y-.0021,.1011),new T.Vector3(x-.0025,y-.0023,.1017)]);
  meter.add(new T.Mesh(new T.TubeGeometry(tabCurve,16,.00017,8,false),springMetal));
 }else{
  const mounting=instrumentPart(.013,.006,rubber,x,y,.106,meter,.0008);mounting.rotation.x=Math.PI/2;
  const well=cyl(.0088,.001,ventBlack,x,y,.1085,meter,40);well.rotation.x=Math.PI/2;
  socket=new T.Mesh(new T.TorusGeometry(.010,.002,16,64),[socketBlack,plastic,caseEdge][index]);socket.position.set(x,y,.110);meter.add(socket);
  const sleeve=new T.Mesh(new T.TorusGeometry(.0058,.0008,12,48),plugMetal);sleeve.position.set(x,y,.1105);meter.add(sleeve);
  const contact=new T.Mesh(new T.RingGeometry(.0035,.0044,48),socketContact);contact.position.set(x,y,.1096);meter.add(contact);
 }
 const plug=new T.Group();plug.position.set(x,y,index===0?powerDockZ:.1175);meter.add(plug);
 if(index===0){
  const innerMetal=new T.MeshStandardMaterial({color:0x58605e,metalness:.55,roughness:.44,side:T.DoubleSide});
  const barrelMetal=plugMetal.clone();barrelMetal.side=T.DoubleSide;barrelMetal.transparent=false;barrelMetal.opacity=1;barrelMetal.depthWrite=true;
  const barrelProfile=[new T.Vector2(.00105,-.0225),new T.Vector2(.00105,-.006),new T.Vector2(.00275,-.006),new T.Vector2(.00275,-.0225)];
  const barrel=new T.Mesh(new T.LatheGeometry(barrelProfile,40),barrelMetal);
  barrel.rotation.x=Math.PI/2;plug.add(barrel);
  const innerBore=new T.Mesh(new T.CylinderGeometry(.00105,.00105,.0165,32,1,true),innerMetal);
  innerBore.rotation.x=Math.PI/2;innerBore.position.z=-.01425;plug.add(innerBore);
  const barrelLip=new T.Mesh(new T.RingGeometry(.00105,.00275,40),barrelMetal);
  barrelLip.position.z=-.0225;barrelLip.rotation.y=Math.PI;plug.add(barrelLip);
  const mouth=new T.Mesh(new T.TorusGeometry(.00260,.00024,12,48),rubber);
  mouth.position.z=-.02265;plug.add(mouth);
  const neck=instrumentPart(.0035,.007,plastic,0,0,-.0045,plug,.0003);neck.rotation.x=Math.PI/2;
  roundedPart(.014,.013,.0195,.004,plastic,0,0,-.005,plug);
  for(let j=0;j<7;j++)roundedPart(.0145+j*.00056,.013+j*.00042,.00135,.004,plastic,0,0,-.004+j*.0027,plug);
  roundedPart(.020,.016,.016,.003,plastic,0,0,.0135,plug);
  const polarity=faceText('−   +',.014,.005,0,.0093,.0215,28,'#25282b','#9ca29d',plug);
  polarity.rotation.x=-Math.PI/2;
  const flexCore=new T.Mesh(new T.CylinderGeometry(.0037,.006,.019,40),plastic);
  flexCore.rotation.x=Math.PI/2;flexCore.position.z=.0405;plug.add(flexCore);
  for(let j=0;j<6;j++){
   const relief=instrumentPart(.0064-j*.00048,.0018,plastic,0,0,.031+j*.00345,plug,.00036);
   relief.rotation.x=Math.PI/2;
  }
 }else{
  const pin=instrumentPart(.0032,.031,plugMetal,0,0,-.016,plug,.00032);pin.rotation.x=Math.PI/2;
  const collar=instrumentPart(.006,.007,plugMetal,0,0,-.001,plug,.00045);collar.rotation.x=Math.PI/2;
  const neck=instrumentPart(.007,.015,plastic,0,0,.009,plug,.00065);neck.rotation.x=Math.PI/2;
  roundedPart(.020,.015,.022,.003,plastic,0,0,.012,plug);
  // Continuous strain relief from the plug body through all three ribs.
  const boot=new T.Mesh(new T.CylinderGeometry(.0036,.0055,.012,40),plastic);
  boot.rotation.x=Math.PI/2;
  boot.position.z=.040;
  plug.add(boot);
  for(let j=0;j<4;j++)upperPart(.014,.0007,.0009,.00028,rubber,0,.0082,.016+j*.004,plug);
  for(let j=0;j<3;j++){const relief=instrumentPart(.007-j*.0007,.002,plastic,0,0,.038+j*.004,plug,.0004);relief.rotation.x=Math.PI/2;}
 }
 plugObjects[name]=plug;
 plugTargets[name]=plug.position.clone();
 plugRests[name]=new T.Vector3(x,-.094,.32+index*.04);
 plugPhases[name]=null;
 if(index===0){
  faceText('ПИТАНИЕ',.061,.009,-.074,-.031,.111,36);
  faceText('12 В',.060,.010,-.080,-.044,.111,42);
  // Font-independent DC marking, silk-screened level with the 12 V label.
  box(.0128,.0010,.0002,fineRule,-.0552,-.0414,.1058,meter);
  for(const sx of [-.0595,-.0552,-.0509])box(.0037,.0010,.0002,fineRule,sx,-.0467,.1058,meter);
 }
 else faceText(index===1?'СТАРТ':'ДАТЧИК',index===1?.053:.050,.011,index===1?.030:.133,-.036,.111,36);
 pick(socket,'Гнездо «'+portLabels[name]+'»',()=>{if(!connected[name])status('Поднесите к гнезду соответствующий штекер.');});
 socket.userData.portName=name;
 pick(plug,'Штекер «'+portLabels[name]+'»',()=>port(name),'plug');plug.userData.portName=name;
}
// Cable ends derive from the actual sockets; the fixed runs follow the frame.
const powerBlock=new T.Group();powerBlock.position.set(.88,.870,-.25);scene.add(powerBlock);
const supplyCase=new T.MeshStandardMaterial({color:0x303234,metalness:.04,roughness:.84});
const supplySeam=new T.MeshStandardMaterial({color:0x101213,roughness:.96});
const supplyFace=new T.MeshStandardMaterial({color:0x252729,metalness:.04,roughness:.78});
const supplyInk=new T.MeshBasicMaterial({color:0xb7bdbd});
const supplyScrew=new T.MeshStandardMaterial({color:0x5b5d5d,metalness:.32,roughness:.67});
const supplyRubber=new T.MeshStandardMaterial({color:0x101213,roughness:.97});
// The moulded 145 × 105 × 50 mm enclosure sits on four short rubber feet.
// One uninterrupted outer skin prevents the two lid bevels from opening a dark gap.
roundedPart(.145,.050,.105,.007,supplyCase,0,0,-.0525,powerBlock);
// The mould joint remains a fine, level line around the original split height.
box(.1472,.00028,.00018,supplySeam,0,.004,.0536,powerBlock);
box(.00018,.00028,.1072,supplySeam,-.0736,.004,0,powerBlock);
box(.00018,.00028,.1072,supplySeam,.0736,.004,0,powerBlock);
box(.1472,.00028,.00018,supplySeam,0,.004,-.0536,powerBlock);
for(const x of [-.058,.058])for(const z of [-.043,.043])instrumentPart(.005,.005,supplyRubber,x,-.0285,z,powerBlock,.0006);
// The paired shallow vent recesses and four screw heads occupy the upper lid.
for(const x of [-.039,.039])for(let j=0;j<5;j++){
 const slot=new T.Mesh(new T.ExtrudeGeometry(roundedShape(.027,.0015,.0007),{depth:.00025,bevelEnabled:false,curveSegments:8}),supplySeam);
 slot.rotation.x=-Math.PI/2;slot.position.set(x,.0261,-.029+j*.0055);powerBlock.add(slot);
}
for(const x of [-.062,.062])for(const z of [-.043,.043]){
 cyl(.0033,.0005,supplyScrew,x,.026,z,powerBlock,40);
 box(.0036,.00018,.00045,supplySeam,x,.02636,z,powerBlock);
 box(.00045,.00018,.0036,supplySeam,x,.02636,z,powerBlock);
}
// Front badge, fine light border, DC symbol, divider and power indicator.
const supplyPanelLift=.0055;
const supplyBadge=new T.Group();supplyBadge.position.x=.009;powerBlock.add(supplyBadge);
roundedPart(.108,.027,.0008,.0035,supplyFace,-.009,-.0045+supplyPanelLift,.0535,supplyBadge);
const badgePath=roundedShape(.105,.024,.0032).getPoints(48).map(p=>new T.Vector3(p.x-.009,p.y-.0045+supplyPanelLift,.0555));
supplyBadge.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(badgePath,true),badgePath.length,.00021,5,true),supplyInk));
const supplyTextDrop=.0035;
faceText('Блок питания',.053,.0075,-.0285,.0025+supplyPanelLift-supplyTextDrop,.056,31,'#252729','#c8cdcc',supplyBadge,'600');
faceText('12 V',.031,.011,-.020,-.0055+supplyPanelLift-supplyTextDrop,.056,70,'#252729','#c8cdcc',supplyBadge,'600');
box(.011,.0007,.0002,supplyInk,-.044,-.0035+supplyPanelLift-supplyTextDrop,.0562,supplyBadge);
for(const x of [-.0476,-.044,-.0404])box(.0027,.0007,.0002,supplyInk,x,-.0075+supplyPanelLift-supplyTextDrop,.0562,supplyBadge);
box(.00045,.019,.00025,supplyInk,.008,-.0045+supplyPanelLift,.0561,supplyBadge);
const ledSeat=cyl(.0031,.00055,supplyRubber,.031,-.0045+supplyPanelLift,.056,supplyBadge,40);ledSeat.rotation.x=Math.PI/2;
const ledGlowCanvas=document.createElement('canvas');ledGlowCanvas.width=128;ledGlowCanvas.height=128;
const ledGlowCtx=ledGlowCanvas.getContext('2d');
const ledGradient=ledGlowCtx.createRadialGradient(64,64,9,64,64,64);
ledGradient.addColorStop(0,'rgba(117,255,89,.38)');ledGradient.addColorStop(.42,'rgba(77,244,67,.17)');ledGradient.addColorStop(1,'rgba(77,244,67,0)');
ledGlowCtx.fillStyle=ledGradient;ledGlowCtx.fillRect(0,0,128,128);
const ledGlow=new T.Mesh(new T.PlaneGeometry(.014,.014),new T.MeshBasicMaterial({map:new T.CanvasTexture(ledGlowCanvas),transparent:true,depthWrite:false,side:T.DoubleSide}));
ledGlow.position.set(.031,-.0045+supplyPanelLift,.05632);supplyBadge.add(ledGlow);
const powerSupplyLed=cyl(.0022,.00065,new T.MeshBasicMaterial({color:0x76ff5d}),.031,-.0045+supplyPanelLift,.0564,supplyBadge,40);powerSupplyLed.rotation.x=Math.PI/2;
// Side gland and tapered ribbed strain relief overlap the existing black cable.
const gland=instrumentPart(.006,.0038,supplyRubber,.073,-.006,0,powerBlock,.0005);gland.rotation.z=-Math.PI/2;
const boot=new T.Mesh(new T.CylinderGeometry(.0027,.0037,.031,40),supplyRubber);
boot.rotation.z=-Math.PI/2;boot.position.set(.088,-.006,0);powerBlock.add(boot);
for(let j=0;j<6;j++){
 const rib=instrumentPart(.0063-j*.0005,.0014,supplyRubber,.077+j*.004,-.006,0,powerBlock,.00028);
 rib.rotation.z=-Math.PI/2;
}
// Fixed 230 V lead: the rear IEC C7 moulding and wall plug stay inserted.
const mainsPlastic=new T.MeshStandardMaterial({color:0x17191a,roughness:.88});
const mainsCableMat=new T.MeshStandardMaterial({color:0x202224,roughness:.82});
const mainsMetal=new T.MeshStandardMaterial({color:0x515455,metalness:.35,roughness:.62});
const iec=new T.Group();iec.position.set(.855,.864,-.303);iec.rotation.y=Math.PI;scene.add(iec);
roundedPart(.038,.024,.002,.003,mainsPlastic,0,0,0,iec);
for(const x of [-.016,.016]){
 const screw=cyl(.0016,.0006,mainsMetal,x,0,.0024,iec,40);screw.rotation.x=Math.PI/2;
 box(.0018,.00025,.00025,supplySeam,x,0,.0029,iec);
}
roundedPart(.028,.017,.022,.005,mainsPlastic,0,0,.002,iec);
for(let j=0;j<7;j++)upperPart(.016,.0005,.001,.0002,mainsPlastic,0,.0092,.005+j*.0021,iec);
const iecBoot=new T.Mesh(new T.CylinderGeometry(.0036,.0065,.023,40),mainsPlastic);
iecBoot.rotation.x=Math.PI/2;iecBoot.position.z=.035;iec.add(iecBoot);
for(let j=0;j<5;j++){
 const rib=instrumentPart(.0067-j*.00057,.0015,mainsPlastic,0,0,.027+j*.004,iec,.0003);
 rib.rotation.x=Math.PI/2;
}
const mainsPlug=new T.Group();mainsPlug.position.set(3.994,.67,-.72);mainsPlug.rotation.y=-Math.PI/2;scene.add(mainsPlug);
const plugNose=instrumentPart(.018,.012,mainsPlastic,0,0,.037,mainsPlug,.001);plugNose.rotation.x=Math.PI/2;
roundedPart(.031,.024,.036,.008,mainsPlastic,0,0,.042,mainsPlug);
for(let j=0;j<5;j++)upperPart(.014,.0005,.001,.0002,mainsPlastic,0,.0125,.049+j*.0038,mainsPlug);
const mainsPlugBoot=new T.Mesh(new T.CylinderGeometry(.0037,.0065,.021,40),mainsPlastic);
mainsPlugBoot.rotation.x=Math.PI/2;mainsPlugBoot.position.z=.087;mainsPlug.add(mainsPlugBoot);
for(let j=0;j<4;j++){
 const rib=instrumentPart(.0065-j*.00065,.0014,mainsPlastic,0,0,.078+j*.004,mainsPlug,.00028);
 rib.rotation.x=Math.PI/2;
}
const mainsRun=new T.CurvePath();
mainsRun.add(new T.CubicBezierCurve3(
 new T.Vector3(.855,.864,-.344),new T.Vector3(.855,.855,-.414),
 new T.Vector3(1.11,.846,-.415),new T.Vector3(1.181,.846,-.415)));
mainsRun.add(new T.CubicBezierCurve3(
 new T.Vector3(1.181,.846,-.415),new T.Vector3(1.27,.846,-.415),
 new T.Vector3(1.25,-.004,-.52),new T.Vector3(1.48,-.004,-.52)));
mainsRun.add(new T.CubicBezierCurve3(
 new T.Vector3(1.48,-.004,-.52),new T.Vector3(1.72,-.004,-.54),
 new T.Vector3(1.92,-.004,-.68),new T.Vector3(2.18,-.004,-.62)));
mainsRun.add(new T.CubicBezierCurve3(
 new T.Vector3(2.18,-.004,-.62),new T.Vector3(2.42,-.004,-.56),
 new T.Vector3(2.68,-.004,-.57),new T.Vector3(2.92,-.004,-.67)));
mainsRun.add(new T.CubicBezierCurve3(
 new T.Vector3(2.92,-.004,-.67),new T.Vector3(3.16,-.004,-.78),
 new T.Vector3(3.40,-.004,-.72),new T.Vector3(3.60,-.004,-.72)));
mainsRun.add(new T.CubicBezierCurve3(
 new T.Vector3(3.60,-.004,-.72),new T.Vector3(3.84,-.004,-.72),
 new T.Vector3(3.80,.67,-.72),new T.Vector3(3.897,.67,-.72)));
const mainsWire=new T.Mesh(new T.TubeGeometry(mainsRun,320,.0035,10,false),mainsCableMat);
scene.add(mainsWire);
const wireMaterials=[new T.MeshStandardMaterial({color:0x202428,roughness:.78}),new T.MeshStandardMaterial({color:0xc6382b,roughness:.72}),new T.MeshStandardMaterial({color:0x27804a,roughness:.74})];
function setPlugStateTarget(name){
 const index=['power','start','sensor'].indexOf(name),p=plugTargets[name];
 if(connected[name]){plugPhases[name]='approach';p.set(socketXs[index],socketY,.153);}
 else{plugPhases[name]='withdraw';p.set(socketXs[index],socketY,.175);}
}
function updatePlugs(dt){
 let moved=false;
 for(const [index,name] of ['power','start','sensor'].entries()){
  const plug=plugObjects[name],target=plugTargets[name];
  if(plug.position.distanceTo(target)>.00025){
   const following=plugDrag?.name===name&&plugDrag.active&&!plugDrag.pulling&&plugPhases[name]===null;
   plug.position.lerp(target,1-Math.exp(-dt*(following?27:13)));moved=true;
  }
  else if(plugPhases[name]==='pullout'){
   plug.position.copy(target);plugPhases[name]=null;moved=true;
   if(plugDrag?.name===name){plugDrag.pulling=false;
    if(plugDrag.desired)target.copy(plugDrag.desired);}
   else target.copy(plugRests[name]);
  }else if(plugPhases[name]==='withdraw'){
   plug.position.copy(target);plugPhases[name]=null;target.copy(plugRests[name]);moved=true;
  }else if(plugPhases[name]==='approach'){
   plug.position.copy(target);plugPhases[name]='insert';target.set(socketXs[index],socketY,index===0?powerDockZ:.1175);moved=true;
  }else if(plugPhases[name]==='insert'){plug.position.copy(target);plugPhases[name]=null;moved=true;}
 }
 if(moved)syncCables();
}
function syncCables(){
 scene.updateMatrixWorld(true);
 for(const [i,name] of ['power','start','sensor'].entries()){
  if(cableMeshes[name]){scene.remove(cableMeshes[name]);cableMeshes[name].geometry.dispose();}
  const plug=plugObjects[name];
  meter.updateMatrixWorld(true);
  // The cable starts inside the last strain-relief ring, so there is no gap
  // between the separate tube mesh and the rigid plug assembly.
  const p=plug.localToWorld(new T.Vector3(0,0,name==='power'?.050:.042));
  // Each lead leaves the front face, settles onto the table and follows its own lane.
  // The return runs stay beyond the right side and rear of the instrument housing.
  const front=Math.max(.34+i*.045,p.z+.055),outer=.99+i*.055,rear=-.35-i*.025,lane=.065+i*.018;
  const settle=new T.Vector3(p.x+.08,.847,front);
  const pts=[p];let leadStart=p;
  if(p.z<.25&&p.x>.17&&p.x<.74&&p.y>.86&&p.y<1.09){
   // A plug carried behind the case takes its lead round the nearest side.
   const side=p.x<.47?.21:.73;
   const bend=new T.CubicBezierCurve3(p,
    new T.Vector3((p.x+side)/2,p.y,p.z-.015),
    new T.Vector3(side,p.y,p.z-.015),new T.Vector3(side,p.y,p.z));
   for(let k=1;k<=10;k++)pts.push(bend.getPoint(k/10));
   leadStart=new T.Vector3(side,.847,front);pts.push(leadStart);
  }
  const lead=new T.CubicBezierCurve3(leadStart,
   new T.Vector3(leadStart.x,leadStart.y-.002,leadStart.z+.030),
   new T.Vector3(p.x+.015,.847,front),settle);
  for(let k=1;k<=12;k++)pts.push(lead.getPoint(k/12));
  if(name==='power'){
   const tableBend=new T.Vector3(outer-.24,.847,front);
   const bootEnd=new T.Vector3(.979,.864,-.25);
   pts.push(tableBend);
   // One continuous bend turns the tabletop run into the boot's horizontal axis.
   const supplyLead=new T.CubicBezierCurve3(tableBend,
    new T.Vector3(1.06,.847,front),
    new T.Vector3(1.06,.864,-.25),bootEnd);
   for(let k=1;k<=28;k++)pts.push(supplyLead.getPoint(k/28));
  }else{
   pts.push(new T.Vector3(outer-.06,.847,front),new T.Vector3(outer,.847,front-.06));
   pts.push(new T.Vector3(outer,.847,rear+.07),new T.Vector3(outer-.07,.847,rear),new T.Vector3(lane+.10,.847,rear),new T.Vector3(lane,.847,rear+.06),new T.Vector3(lane,.847,-.22),new T.Vector3(lane,.92,-.055));
   // The red lead runs just below the mounting plate and enters the rear of its gland.
   if(name==='start'){
    pts.push(
     new T.Vector3(lane,1.850,-.055),
     new T.Vector3(.055,1.906,-.056),
     new T.Vector3(.008,1.921,-.057),
     new T.Vector3(-.133,1.921,-.057),
     startInletMouth.clone().add(new T.Vector3(.048,.002,-.018)),
     startInletMouth.clone().add(new T.Vector3(.021,0,-.022)),
     startInletMouth.clone().add(new T.Vector3(.009,0,-.022)),
     startInletMouth.clone().add(new T.Vector3(.0026,0,-.0194)),
     startInletMouth.clone().add(new T.Vector3(0,0,-.013)),
     startInletMouth.clone().add(new T.Vector3(0,0,-.006)),
     startCableEnd.clone(),
    );
   }else{
    // Behind the crossbeam, with clearance above the latch plate and slack at the sensor.
    const jack=sensor.localToWorld(sensorJackLocal.clone());
    pts.push(
     new T.Vector3(lane,1.873,-.045),
     new T.Vector3(.059,1.945,-.036),
     new T.Vector3(-.018,1.971,-.032),
     new T.Vector3(-.407,1.971,-.032),
     new T.Vector3(jack.x+.035,1.945,-.041),
     new T.Vector3(jack.x,1.880,-.054),
     new T.Vector3(jack.x,jack.y+.100,-.054),
     new T.Vector3(jack.x,jack.y+.065,-.054),
     new T.Vector3(jack.x,jack.y+.040,-.054),
    );
    // Turn from the vertical run into the socket along its axis.
    for(let k=1;k<=8;k++){
     const a=k*Math.PI/16;
     pts.push(new T.Vector3(jack.x,jack.y+.040*(1-Math.sin(a)),-.014-.040*Math.cos(a)));
    }
    pts.push(jack.clone().add(new T.Vector3(0,0,-.010)),jack);
   }
  }
  const curve=new T.CatmullRomCurve3(pts,false,'centripetal');
  // Keep the complete DC lead above the tabletop, including spline overshoot.
  let cableCurve=name==='power'?new class extends T.Curve{
   getPoint(t,target=new T.Vector3()){
    curve.getPoint(t,target);
    target.y=Math.max(target.y,.8465); // table top .8425 + cable radius .0025 + clearance
    return target;
   }
  }():curve;
  let segments=name==='power'?240:150;
  if(name==='start'||name==='sensor'){
   // Sample the tight bend independently of the length of the movable lead.
   curve.arcLengthDivisions=32*(pts.length-1);
   const split=1-(name==='sensor'?.13:.09)/curve.getLength();
   // Refine only the upper run, retaining the original samples below it.
   const samples=[0],bendSegments=45;
   for(let j=1;j<=segments;j++){
    const steps=curve.getPointAt(split*j/segments).y>1.8?6:1;
    for(let k=1;k<=steps;k++)samples.push(split*(j-1+k/steps)/segments);
   }
   const mainSegments=samples.length-1;
   segments=mainSegments+bendSegments;
   const at=u=>{
    const j=u*segments;
    if(j>=mainSegments)return split+(1-split)*(j-mainSegments)/bendSegments;
    const i=Math.floor(j);
    return T.MathUtils.lerp(samples[i],samples[i+1],j-i);
   };
   cableCurve=new class extends T.Curve{
    getPointAt(u,out){return curve.getPointAt(at(u),out);}
    getTangentAt(u,out){return curve.getTangentAt(at(u),out);}
   }();
  }
  const mesh=new T.Mesh(new T.TubeGeometry(cableCurve,segments,.0025,name==='power'?8:12,false),wireMaterials[i]);scene.add(mesh);cableMeshes[name]=mesh;
 }
}
box(.07,.012,.025,metal,-.60,1.12,.005);
upperPart(.07,.012,.025,.001,metal,-.60,1.78,.005);
const passportCanvas = document.createElement('canvas');
passportCanvas.width = 2048;
passportCanvas.height = 1152;
const passportInk = passportCanvas.getContext('2d');
const passportTexture = new T.CanvasTexture(passportCanvas);
passportTexture.colorSpace = T.SRGBColorSpace;

const passportRows = [
  ['Масса сборки', 'm', '0,400 кг'],
  ['Радиус оси', 'r', '4,00 мм'],
  ['Внешний радиус', 'R', '65 мм'],
  ['Ускорение свободного падения', 'g', '9,81 м/с²'],
];

function paintPassport(family) {
  const ink = passportInk;
  const left = 96, right = 1952, top = 260, rowHeight = 198;
  const symbolLeft = 1280, valueLeft = 1488;
  const bottom = top + passportRows.length*rowHeight;
  const labelX = left+24;
  ink.fillStyle = '#f7f5eb';
  ink.fillRect(0,0,2048,1152);
  ink.strokeStyle = '#34464b';
  ink.lineWidth = 9;
  ink.strokeRect(36,36,1976,1080);

  ink.fillStyle = '#20262B';
  ink.textBaseline = 'middle';
  ink.textAlign = 'center';
  ink.font = `700 98px ${family}`;
  ink.fillText('ПАСПОРТ МАЯТНИКА',1024,152);

  ink.strokeStyle = '#8b938f';
  ink.lineWidth = 4;
  ink.beginPath();
  for (const x of [symbolLeft,valueLeft]) {
    ink.moveTo(x,top);
    ink.lineTo(x,bottom);
  }
  for (let i=0; i<=passportRows.length; i++) {
    const y = top+i*rowHeight;
    ink.moveTo(left,y);
    ink.lineTo(right,y);
  }
  ink.stroke();

  // Fit the longest name first, then use one size for every cell.
  const preferredSize = 88;
  ink.font = `400 ${preferredSize}px ${family}`;
  const nameWidth = Math.max(...passportRows.map(([name]) => ink.measureText(name).width));
  const size = Math.min(preferredSize,Math.floor(preferredSize*(symbolLeft-labelX-24)/nameWidth));
  const regular = `400 ${size}px ${family}`;
  const italic = `italic 400 ${size}px ${family}`;
  passportRows.forEach(([name,symbol,value],index) => {
    const y = top+(index+.5)*rowHeight;
    ink.font = regular;
    ink.textAlign = 'left';
    ink.fillText(name,labelX,y);
    ink.textAlign = 'center';
    ink.font = italic;
    ink.fillText(symbol,(symbolLeft+valueLeft)/2,y);
    ink.font = regular;
    ink.fillText(value,(valueLeft+right)/2,y);
  });
  passportTexture.needsUpdate = true;
}

paintPassport('Arial, sans-serif');
const passportFonts = [
  new FontFace('PT Sans','url("./fonts/PT_Sans-Web-Regular.ttf")',{weight:'400'}),
  new FontFace('PT Sans','url("./fonts/PT_Sans-Web-Bold.ttf")',{weight:'700'}),
  new FontFace('PT Sans','url("./fonts/PT_Sans-Web-Italic.ttf")',{weight:'400',style:'italic'}),
];
Promise.all(passportFonts.map(font => font.load())).then(fonts => {
  fonts.forEach(font => document.fonts.add(font));
  paintPassport('"PT Sans", sans-serif');
}).catch(error => console.warn('Не удалось загрузить PT Sans для паспорта.',error));

const passportStand = new T.Group();
passportStand.position.set(-.81,.8425,.46);
scene.add(passportStand);
const passportBaseHeight = .006;
box(.33,passportBaseHeight,.153,dark,0,passportBaseHeight/2,.001,passportStand);

const passportFace = new T.Group();

passportFace.scale.setScalar(.83);
passportFace.rotation.x = -38*Math.PI/180;
passportStand.add(passportFace);
const passportFaceHeight = .269;
const passportFaceDepth = .012;
passportFace.position.y = passportBaseHeight + passportFace.scale.y * (
  passportFaceHeight/2*Math.cos(passportFace.rotation.x)
  - passportFaceDepth/2*Math.sin(passportFace.rotation.x)
);
box(.47,passportFaceHeight,passportFaceDepth,dark,0,0,0,passportFace);

// Use the two rear corners of the tilted board as the brace's contact edge.
passportFace.updateMatrix();
const rearCorner = y => new T.Vector3(0,y,-passportFaceDepth/2).applyMatrix4(passportFace.matrix);
const rearBottom = rearCorner(-passportFaceHeight/2);
const rearTop = rearCorner(passportFaceHeight/2);
const passportBraceProfile = new T.Shape();
passportBraceProfile.moveTo(rearTop.z,passportBaseHeight);
passportBraceProfile.lineTo(rearBottom.z,passportBaseHeight);
passportBraceProfile.lineTo(rearTop.z,rearTop.y);
passportBraceProfile.closePath();
const passportBrace = new T.Mesh(
  new T.ExtrudeGeometry(passportBraceProfile,{depth:.052,bevelEnabled:false}),
  dark,
);
passportBrace.rotation.y = -Math.PI/2;
passportBrace.position.x = .026;
passportStand.add(passportBrace);

const plate = new T.Mesh(
  new T.PlaneGeometry(.46,.25875),
  new T.MeshBasicMaterial({map:passportTexture}),
);
plate.position.z = .0065;
passportFace.add(plate);
pick(plate,'Нажмите, чтобы открыть паспорт',()=>openHelp('Паспорт'));
const spareGroups=[];
for(let k=0;k<3;k++){
 const stand=new T.Group();stand.position.set(.27+k*.17,.945,-.185);scene.add(stand);
 upperPart(.14,.014,.30,.0025,dark,0,-.096,0,stand);
 for(const z of [-.105,.105]){
  upperPart(.025,.075,.025,.002,metal,0,-.055,z,stand);
  upperPart(.032,.013,.030,.0018,dark,0,-.011,z,stand);
 }
 const spare=new T.Group();stand.add(spare);makeRotor(spare,k);spare.visible=k!==wi;
 spareGroups.push(spare);pick(spare,wheels[k].name,()=>changeWheel(k),'spare');spare.userData.spareIndex=k;
}
function syncGeometry(){wheelGroup.position.y=top-motion.x;syncThreads();rotor.rotation.z=-motion.angle;releaseRotor.rotation.z=.85*latchPhase;sensor.position.y=top-h;syncLaser();}
function viewMeter(){focusView(new T.Vector3(.46,.94,.12),.78,{az:.08,el:.15});}
$('#home').onclick=()=>focusView(initialView.target,initialView.distance,initialView);
const ray=new T.Raycaster(),pointer=new T.Vector2();let drag=null,prev={x:0,y:0},down=null;
function hit(e){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(interactive,true);if(!hits.length)return null;let o=hits[0].object;while(o&&!o.userData.label)o=o.parent;return o;}
function hitPlane(e,y,out){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),out))out.copy(ray.ray.at(1,out));return out;}
function pointerRay(e){
 const r=renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
 ray.setFromCamera(pointer,camera);
 return ray.ray;
}
function beginSpareDrag(object,e){
 const start=object.getWorldPosition(new T.Vector3());
 pointerRay(e);
 const projected=start.clone().project(camera);
 return {object,index:object.userData.spareIndex,active:false,start,
  rest:object.position.clone(),offset:new T.Vector2(projected.x,projected.y).sub(pointer)};
}
function moveSpare(e,grab){
 // Keep the grab offset in screen space. Interpolating projected depth
 // confines the centre to the depth range between the stand and the latch.
 pointerRay(e);
 const centre=pointer.clone().add(grab.offset);
 const latch=new T.Vector3(cx,top,0);
 const a=grab.start.clone().project(camera),b=latch.clone().project(camera);
 const path=new T.Vector2(b.x-a.x,b.y-a.y);
 const travel=centre.clone().sub(a).dot(path);
 const t=path.lengthSq()>1e-10?T.MathUtils.clamp(travel/path.lengthSq(),0,1):0;
 const world=new T.Vector3(centre.x,centre.y,T.MathUtils.lerp(a.z,b.z,t)).unproject(camera);
 const nearLatch=world.distanceTo(latch)<.25;
 grab.object.position.copy(grab.object.parent.worldToLocal(world));
 return nearLatch;
}
function draggedPlugPosition(e,grab){
 const p=new T.Vector3();
 if(!pointerRay(e).intersectPlane(grab.plane,p))return plugObjects[grab.name].position.clone();
 p.add(grab.offset);
 // The tabletop is a physical floor, not a boundary on the cursor's path.
 p.y=Math.max(.856,p.y);
 const local=meter.worldToLocal(p);
 // Expanded by the plug body and its 31.5 mm contact pin. The sweep stops
 // large mouse movements crossing the case between two pointer events.
 const solid=new T.Box3(new T.Vector3(-.207,-.090,-.159),new T.Vector3(.207,.135,.153));
 const old=plugObjects[grab.name].position,step=local.clone().sub(old),length=step.length();
 if(solid.containsPoint(old)&&connected[grab.name]===false&&grab.pulling){local.z=Math.max(local.z,.153);return local;}
 const inside=q=>q.x>solid.min.x&&q.x<solid.max.x&&q.y>solid.min.y&&q.y<solid.max.y&&q.z>solid.min.z&&q.z<solid.max.z;
 if(length>.00001&&solid.containsPoint(old)&&!inside(old)){
  if(inside(old.clone().addScaledVector(step,.0005/length))){
   if(old.z>=solid.max.z-.0001)local.z=solid.max.z;
   else if(old.z<=solid.min.z+.0001)local.z=solid.min.z;
   else if(old.x<=solid.min.x+.0001)local.x=solid.min.x;
   else if(old.x>=solid.max.x-.0001)local.x=solid.max.x;
   else if(old.y>=solid.max.y-.0001)local.y=solid.max.y;
   else local.y=solid.min.y;
  }
 }
 if(length>.00001&&!solid.containsPoint(old)){
  const direction=step.clone().divideScalar(length);
  const contact=new T.Ray(old.clone(),direction).intersectBox(solid,new T.Vector3());
  if(contact&&old.distanceTo(contact)<length){
   const after=contact.clone().addScaledVector(direction,.0005);
   if(inside(after)){
    // Slide along the case face instead of jumping back to the first ray hit.
    if(old.z>=solid.max.z-.0001)local.z=solid.max.z;
    else if(old.z<=solid.min.z+.0001)local.z=solid.min.z;
    else if(old.x<=solid.min.x+.0001)local.x=solid.min.x;
    else if(old.x>=solid.max.x-.0001)local.x=solid.max.x;
    else if(old.y>=solid.max.y-.0001)local.y=solid.max.y;
    else local.copy(contact).addScaledVector(direction,-.0001);
   }
  }
 }
 if(solid.containsPoint(local)){
  if(old.z>=.1529)local.z=.153;
  else if(old.z<=-.1589)local.z=-.159;
  else if(old.x<=-.207)local.x=-.207;
  else if(old.x>=.207)local.x=.207;
  else if(old.y>=.135)local.y=.135;
  else local.y=-.090;
 }
 return local;
}
function restingPlugPosition(e,name,from){
 const p=from?meter.localToWorld(from.clone()):new T.Vector3();
 if(!from)hitPlane(e,.856,p);
 p.y=.856;
 // Keep the released plug on the actual tabletop, in front of the instrument.
 p.x=Math.max(-.96,Math.min(1.12,p.x));
 p.z=Math.max(.30,Math.min(.60,p.z));
 for(let pass=0;pass<3;pass++)for(const other of ['power','start','sensor']){
  if(other===name||connected[other])continue;
  const q=meter.localToWorld(plugRests[other].clone());
  let dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
  if(d<.075){if(d<.0001){dx=name==='sensor'?.01:-.01;dz=.01;d=Math.hypot(dx,dz);}
   p.x+=dx/d*(.075-d);p.z+=dz/d*(.075-d);}
 }
 return meter.worldToLocal(p);
}
function plugSocketProximity(e,grab){
 const r=renderer.domElement.getBoundingClientRect();let nearest=null,best=Infinity;
 const x=e.clientX+grab.screenOffsetX,y=e.clientY+grab.screenOffsetY;
 for(const [i,name] of ['power','start','sensor'].entries()){
  const at=meter.localToWorld(new T.Vector3(socketXs[i],socketY,.112)).project(camera);
  const sx=r.left+(at.x+1)*r.width/2,sy=r.top+(1-at.y)*r.height/2;
  const d=Math.hypot(x-sx,y-sy);
  if(d<best){best=d;nearest=name;}
 }
 return {name:nearest,distance:best};
}
renderer.domElement.oncontextmenu=e=>e.preventDefault();
// Project equipment bounds only when a hint opens, never in the animation loop.
function placeHint(node){
 const {clientWidth:w,clientHeight:h}=node.parentElement;
 const width=node.offsetWidth,height=node.offsetHeight;
 const slots=[];
 for(const y of [h-height-12,12,(h-height)/2,(h-height)/4,3*(h-height)/4]){
  for(const x of [12,w-width-12])slots.push({x,y,score:0});
 }
 const projection=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 const transform=new T.Matrix4(),bounds=new T.Box3();
 for(const root of scene.children.slice(equipmentStart)){
  root.traverseVisible(obj=>{
   if(!obj.isMesh||obj===beam||obj===wallSpot)return;
   const geo=obj.geometry;
   if(geo.boundingBox)bounds.copy(geo.boundingBox);
   else bounds.setFromBufferAttribute(geo.attributes.position);
   transform.multiplyMatrices(projection,obj.matrixWorld);
   bounds.applyMatrix4(transform);
   if(bounds.max.z< -1||bounds.min.z>1)return;
   const left=(1+bounds.min.x)*w/2-6,right=(1+bounds.max.x)*w/2+6;
   const upper=(1-bounds.max.y)*h/2-6,lower=(1-bounds.min.y)*h/2+6;
   for(const slot of slots){
    const dx=Math.min(right,slot.x+width)-Math.max(left,slot.x);
    const dy=Math.min(lower,slot.y+height)-Math.max(upper,slot.y);
    if(dx>0&&dy>0)slot.score+=dx*dy;
   }
  });
 }
 const best=slots.reduce((a,b)=>b.score<a.score?b:a);
 node.style.left=best.x+'px';
 node.style.top=best.y+'px';
 return best.score===0;
}
function hintFor(obj){
 const {label,drag,portName,action}=obj.userData;
 if(obj===powerCap){
  if(!connected.power)return 'Перетащите штекер питания к гнезду';
  return power?'Нажмите, чтобы выключить МЛ‑01':'Нажмите, чтобы включить МЛ‑01';
 }
 if(obj===screw||obj===screwHandle)return sensorLocked?'Нажмите, чтобы ослабить винт':'Нажмите, чтобы затянуть винт';
 if(obj===sensor&&!sensorLocked)return 'Перетащите датчик или нажмите для точной настройки';
 if(portName){
  const name='«'+portLabels[portName]+'»';
  if(connected[portName])return 'Нажмите, чтобы отсоединить штекер '+name;
  return drag==='plug'?'Перетащите штекер к гнезду '+name:'Перетащите сюда штекер '+name;
 }
 if(drag==='spare')return running?'Сначала перетащите маятник к фиксатору':label+' — нажмите или перетащите к фиксатору';
 if(drag==='wheel')return latched?'Потяните маятник вниз':'Перетащите маятник вверх или вниз';
 if(action===prepare||action===release){
  if(action===prepare&&!connected.power)return 'Перетащите штекер питания к гнезду';
  if(action===prepare&&!power)return 'Сначала нажмите «СЕТЬ»';
  if(latchMotion==='opening'||latchMotion==='closing')return 'Дождитесь остановки защёлок';
  if(!latched)return 'Перетащите маятник к фиксатору';
  return action===prepare?'Нажмите, чтобы подготовить измерение':'Нажмите, чтобы освободить ось';
 }
 if(action===resetMeter)return 'Нажмите, чтобы сбросить показание';
 if(action===toggleMeterMode)return running&&armed?'Дождитесь конца измерения':'Нажмите, чтобы сменить режим';
 return label;
}
let hoverPoint;
function positionTooltip(){
 const area=tooltip.parentElement.getBoundingClientRect();
 const gap=14,margin=8;
 function offset(pos,size,limit){
  const start=pos+gap+size<=limit-margin?pos+gap:pos-gap-size;
  return Math.max(margin,Math.min(start,limit-size-margin));
 }
 tooltip.style.left=offset(hoverPoint.clientX-area.left,tooltip.offsetWidth,area.width)+'px';
 tooltip.style.top=offset(hoverPoint.clientY-area.top,tooltip.offsetHeight,area.height)+'px';
}
function hoverAt(e){
 const obj=hit(e);
 renderer.domElement.style.cursor=obj?(obj.userData.drag?'grab':'pointer'):'default';
 hoverPoint={clientX:e.clientX,clientY:e.clientY};
 if(obj===hover){
  if(obj&&tooltip.classList.contains('shown'))positionTooltip();
  return;
 }
 hideTip();
 if(!obj||down||e.pointerType==='touch'||cameraFlight)return;
 hover=obj;
 tipTimeout=setTimeout(()=>{
  if(notice.classList.contains('shown')||cameraFlight||hit(hoverPoint)!==obj){hideTip();return;}
  tooltip.textContent=hintFor(obj);
  positionTooltip();
  tooltip.classList.add('shown');
  tipTimeout=setTimeout(()=>tooltip.classList.remove('shown'),3200);
 },450);
}
for(const type of ['pointerdown','pointerleave','pointercancel','wheel']){
 renderer.domElement.addEventListener(type,hideTip);
}
window.addEventListener('blur',hideTip);
window.addEventListener('resize',()=>{hideTip();notice.classList.remove('shown');});
document.addEventListener('keydown',hideTip);
renderer.domElement.onpointerdown=e=>{if(e.button!==0&&e.button!==1&&e.button!==2)return;cameraFlight=null;const o=e.button===0?hit(e):null;if(o===powerCap)powerPressTarget=power?powerBottomZ:-.00045;if(o?.userData.buttonMotion){const m=o.userData.buttonMotion;m.target=-.0013;m.assembly.position.z=Math.min(m.assembly.position.z,-.00035);}down={x:e.clientX,y:e.clientY,o};prev={x:e.clientX,y:e.clientY};if(e.button===1){drag='pan';}else if(e.button===2||!o){drag='camera';}else if(o.userData.drag){drag=o.userData.drag;if(drag==='screw')down.screwStart=screwTarget;if(drag==='plug'){
 const name=o.userData.portName,world=plugObjects[name].getWorldPosition(new T.Vector3());
 camera.updateMatrixWorld();const normal=camera.getWorldDirection(new T.Vector3());
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,world),at=new T.Vector3();
 pointerRay(e).intersectPlane(plane,at);
 const bounds=renderer.domElement.getBoundingClientRect(),screen=world.clone().project(camera);
 plugDrag={name,plane,offset:world.clone().sub(at),screenOffsetX:bounds.left+(screen.x+1)*bounds.width/2-e.clientX,screenOffsetY:bounds.top+(1-screen.y)*bounds.height/2-e.clientY,active:false,originConnected:connected[name],leftSocket:false,dock:false,desired:plugObjects[name].position.clone()};
 }if(drag==='spare')spareDrag=beginSpareDrag(o,e);if(drag==='sensor')down.height=h;if(drag==='wheel'){if(running)sampleMotion();running=false;latched=false;latchPhase=1;latchMotion='open';motion.place(motion.x);invalidate('Ручное перемещение · измерение прервано');syncGeometry();}}renderer.domElement.setPointerCapture(e.pointerId);};
renderer.domElement.onpointermove=e=>{
 const dy=e.clientY-prev.y,dx=e.clientX-prev.x;
 if(drag==='screw'){
  screwTarget=Math.max(0,Math.min(1,down.screwStart+(e.clientX-down.x)/80));sensorLocked=screwTarget<.04;
 }else if(drag==='camera'){
  az-=dx*.007;el=Math.max(-1.15,Math.min(1.35,el+dy*.005));
 }else if(drag==='pan'){
  camera.updateMatrixWorld();const factor=2*distance*Math.tan(camera.fov*Math.PI/360)/Math.max(1,renderer.domElement.clientHeight);
  const right=new T.Vector3().setFromMatrixColumn(camera.matrix,0),up=new T.Vector3().setFromMatrixColumn(camera.matrix,1);
  target.addScaledVector(right,-dx*factor).addScaledVector(up,dy*factor);limitTarget();
 }else if(drag==='plug'&&plugDrag){
  const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y),name=plugDrag.name;
  if(!plugDrag.active&&moved>5){plugDrag.active=true;if(connected[name]){
   port(name);const i=['power','start','sensor'].indexOf(name);
   plugDrag.pulling=true;plugPhases[name]='pullout';
   plugTargets[name].set(socketXs[i],socketY,.153);
  }else plugPhases[name]=null;}
  if(plugDrag.active){
   if(moved>70)plugDrag.leftSocket=true;
   const at=draggedPlugPosition(e,plugDrag);
   const eligible=!plugDrag.originConnected||plugDrag.leftSocket;
   const near=plugSocketProximity(e,plugDrag);
   if(eligible&&near.name===name&&near.distance<130){
    const t=Math.min(1,(130-near.distance)/80),forwardStep=Math.min(1,t*2),forward=forwardStep*forwardStep*(3-2*forwardStep);
    at.z+=(.153-at.z)*forward;
    const rise=Math.max(0,t*2-1),smooth=rise*rise*(3-2*rise),i=['power','start','sensor'].indexOf(name);
    at.x+=(socketXs[i]-at.x)*smooth;at.y+=(socketY-at.y)*smooth;
   }
   plugDrag.dock=eligible&&near.name===name&&near.distance<(plugDrag.dock?62:50);
   plugDrag.desired.copy(at);
   if(!plugDrag.pulling)plugTargets[name].copy(at);
  }
 }else if(drag==='spare'&&spareDrag){
  if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)spareDrag.active=true;
  if(spareDrag.active)moveSpare(e,spareDrag);
 }else if(drag){
  const factor=2*distance*Math.tan(camera.fov*Math.PI/360)/renderer.domElement.clientHeight;
  if(drag==='wheel'){motion.place(motion.x+dy*factor);syncGeometry();}
  if(drag==='sensor'&&(down.moved||Math.abs(e.clientY-down.y)>=5)){
   if(sensorLocked&&!down.moved)status('Сначала ослабьте винт датчика.');
   down.moved=true;
   const mm=Math.round((down.height+(e.clientY-down.y)*factor)*1000);
   if(!sensorLocked&&mm!==Math.round(h*1000))applyHeight(mm);
  }
 }else{
  hoverAt(e);
 }
 prev={x:e.clientX,y:e.clientY};
};
renderer.domElement.onpointerup=e=>{
 powerPressTarget=power?powerLockedZ:0;for(const m of buttonMotions)m.target=0;
 if(drag==='plug'&&plugDrag){
  const name=plugDrag.name;
  if(!plugDrag.active){if(connected[name])port(name);else status('Перетащите штекер к своему гнезду.');}
  else if(plugDrag.dock&&!connected[name])port(name);
  else{plugRests[name].copy(restingPlugPosition(e,name,plugObjects[name].position));
   if(plugDrag.pulling){plugPhases[name]='withdraw';plugTargets[name].set(plugObjects[name].position.x,plugObjects[name].position.y,.153);}
   else{plugPhases[name]=null;plugTargets[name].copy(plugRests[name]);}
   status('Подведите штекер к своему гнезду');}
  plugDrag=null;
 }
 if(drag==='spare'&&spareDrag){
  const {object,index,active,rest}=spareDrag;
  const install=!active||moveSpare(e,spareDrag);
  object.position.copy(rest);
  spareDrag=null;
  if(install)changeWheel(index);
  else status('Поднесите ось к верхнему креплению.');
 }
 if(drag==='wheel'){if(motion.x<.012){lift();}else{running=!motion.stopped;startGraph();status('Для измерения запустите маятник из фиксатора');}}
 if(drag==='screw'&&down){if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)down.o?.userData.action?.();else status(sensorLocked?'Датчик закреплён.':'Перетащите датчик по стойке');}
 else if((!drag||drag==='sensor')&&down&&!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)down.o?.userData.action?.();
 drag=null;down=null;
};
renderer.domElement.onpointercancel=e=>{powerPressTarget=power?powerLockedZ:0;for(const m of buttonMotions)m.target=0;if(plugDrag?.active){const name=plugDrag.name;plugRests[name].copy(restingPlugPosition(e,name,plugObjects[name].position));
 if(plugDrag.pulling){plugPhases[name]='withdraw';plugTargets[name].set(plugObjects[name].position.x,plugObjects[name].position.y,.153);}
 else{plugPhases[name]=null;plugTargets[name].copy(plugRests[name]);}}
 if(spareDrag){spareDrag.object.position.copy(spareDrag.rest);spareDrag=null;}
 drag=null;plugDrag=null;down=null;};

renderer.domElement.onwheel=e=>{e.preventDefault();cameraFlight=null;distance=Math.max(.35,Math.min(8,distance*Math.exp(e.deltaY*.001)));};
renderer.domElement.ondblclick=e=>{if(hit(e))return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(scene.children,true);const h=hits.find(v=>v.object.isMesh&&v.distance<12);if(h)focusView(h.point,Math.max(.45,Math.min(distance,1.2)));};
const help={
'Начало':`<p>Установка предназначена для изучения поступательного и вращательного движения маятника Максвелла. При спуске часть потенциальной энергии переходит в кинетическую энергию движения центра масс и вращения колеса с осью. Остальная часть рассеивается вследствие сопротивления. По времени спуска определяют момент инерции сборки, а по длительности отражения света оценивают скорость маятника. Высоты последовательных подъёмов позволяют проследить затухание колебаний.</p>
<div style="overflow-x:auto;margin:1.25em 0">
<figure style="margin:0;min-width:620px">
<svg viewBox="0 0 816 546" role="img" aria-label="Общий вид установки во время спуска колеса. Номера соответствуют перечню основных узлов." style="display:block;width:100%;height:auto;background:white">
<clipPath id="apparatus-frame"><path d="M0 0H816V440H775V546H0Z"/></clipPath>
<image clip-path="url(#apparatus-frame)" href="assets/installation.png" width="816" height="546"/>
<path d="M786.6 436.2 793 446 794.3 434.4 791.5 437Z" fill="#222"/>
<text x="800" y="465" text-anchor="end" font-family="Arial, sans-serif" font-size="14" fill="#17232b">К сети</text>
<defs><path id="apparatus-leaders" d="
M256.29 95.69 212 61H24
M239 129 212 125H24
M270.03 173.9 212 189H24
M325.3 106.95 482 82H666
M331.41 151 482 151H666
M587.46 327.78 482 220H666
M665.8 353.1 770 277H586
M125 333 25 447H211
M468 355 337 483H153
M520 433.4 465 519H246"/></defs>
<g fill="none" stroke-width=".8" stroke="#28343c">
<use href="#apparatus-leaders" stroke="white" stroke-width="2" stroke-opacity=".85"/>
<use href="#apparatus-leaders"/></g>
<g fill="#17232b" stroke="white" stroke-width=".6">
<circle cx="256.29" cy="95.69" r="1.85"/>
<circle cx="239" cy="129" r="1.85"/>
<circle cx="270.03" cy="173.9" r="1.85"/>
<circle cx="325.3" cy="106.95" r="1.85"/>
<circle cx="331.41" cy="151" r="1.85"/>
<circle cx="587.46" cy="327.78" r="1.85"/>
<circle cx="665.8" cy="353.1" r="1.85"/>
<circle cx="125" cy="333" r="1.85"/>
<circle cx="468" cy="355" r="1.85"/>
<circle cx="520" cy="433.4" r="1.85"/>
</g>
<g fill="#17232b" font-family="Arial, sans-serif" font-size="14">
<text x="26" y="55"><tspan font-weight="600">1</tspan><tspan x="49">Штатив</tspan></text>
<text x="26" y="119"><tspan font-weight="600">5</tspan><tspan x="49">Измерительная линейка</tspan></text>
<text x="26" y="183"><tspan font-weight="600">4</tspan><tspan x="49">Оптический датчик</tspan></text>
<text x="484" y="76"><tspan font-weight="600">2</tspan><tspan x="507">Верхний фиксатор</tspan></text>
<text x="484" y="145"><tspan font-weight="600">3</tspan><tspan x="507">Маятник Максвелла</tspan></text>
<text x="484" y="214"><tspan font-weight="600">9</tspan><tspan x="507">Сменные колёса</tspan></text>
<text x="588" y="271"><tspan font-weight="600">7</tspan><tspan x="611">Блок питания 12 В</tspan></text>
<text x="46" y="441"><tspan font-weight="600">10</tspan><tspan x="69">Паспорт маятника</tspan></text>
<text x="155" y="477"><tspan font-weight="600">6</tspan><tspan x="178">Секундомер МЛ‑01</tspan></text>
<text x="248" y="513"><tspan font-weight="600">8</tspan><tspan x="271">Соединительные провода</tspan></text>
</g></svg>
<figcaption>Устройство лабораторной установки</figcaption></figure></div>
<h3>Основные элементы установки</h3>
<ol>
<li><strong>Штатив.</strong> На основании укреплены две вертикальные стойки с верхней перекладиной. К перекладине прикреплены две нити, на которых подвешена ось маятника. Левая стойка служит направляющей для датчика.</li>
<li><strong>Верхний фиксатор.</strong> Два захвата на общем валу удерживают концы оси на одной высоте и обеспечивают одинаковое начальное положение маятника в каждом опыте. Нажмите на красный рычаг, чтобы повернуть вал и освободить ось. В момент освобождения стартовый контакт подаёт сигнал на секундомер.</li>
<li><strong>Маятник Максвелла.</strong> Маятник состоит из колеса и горизонтальной оси, на которую перед пуском намотаны нити. При спуске нити разматываются, а колесо одновременно опускается и вращается. В нижней точке ось на мгновение перестаёт опускаться, но колесо продолжает вращаться в прежнюю сторону. Нити начинают наматываться с противоположной стороны оси, и маятник поднимается. Чтобы вернуть маятник в исходное положение, перетащите колесо вверх к захватам, отпустите его и дождитесь закрытия фиксатора.</li>
<li><strong>Оптический датчик.</strong> Датчик направляет горизонтальный луч на траекторию белой кольцевой полосы на оси маятника. Когда луч попадает на полосу, датчик регистрирует отражённый свет. В этот момент красная точка на стене исчезает. Она лишь показывает ход луча. Для измерения используется сигнал, отражённый от оси. В модели отдельно определяются начало и конец отражения и момент прохождения центра оси через уровень луча. Для настройки ослабьте винт, переместите датчик вдоль стойки и затяните винт. Щелчок по корпусу датчика открывает окно «Высота спуска».</li>
<li><strong>Измерительная линейка.</strong> Шкала рядом с левой стойкой служит для измерения высоты спуска. Нулевое деление соответствует центру оси в верхнем положении. Считайте расстояние от нуля вниз до указателя датчика. Цена деления составляет 1 мм. Чтобы рассмотреть шкалу крупнее, щёлкните по линейке.</li>
<li><strong>Секундомер МЛ‑01.</strong> Электронный секундомер принимает сигналы от стартового контакта и оптического датчика и измеряет промежуток времени в секундах. На передней панели расположены цифровой дисплей, индикаторы режимов, кнопки и три входных разъёма. Чтобы прочитать показания и подписи, щёлкните по рамке дисплея.</li>
<li><strong>Блок питания 12 В.</strong> Блок подаёт на секундомер постоянное напряжение 12 В. Сетевой шнур блока постоянно подключён к розетке, поэтому индикатор блока горит независимо от выключателя МЛ‑01. Перед включением секундомера проверьте, вставлен ли чёрный штекер в гнездо «Питание».</li>
<li><strong>Соединительные провода.</strong> Чёрный провод соединяет секундомер с блоком питания, красный передаёт сигнал освобождения оси на вход «Старт», зелёный — сигнал отражения на вход «Датчик». Чтобы отсоединить штекер, щёлкните по нему. Для подключения перетащите его к соответствующему гнезду.</li>
<li><strong>Сменные колёса.</strong> Сплошной диск, колесо со спицами и колесо с массивным ободом позволяют исследовать влияние распределения массы на время спуска. Масса сборки и радиус оси одинаковы, момент инерции различается. Для замены верните маятник в верхний фиксатор или дождитесь полной остановки. Пока маятник колеблется, заменить колесо нельзя, даже если отсчёт уже завершён или включена пауза. Щёлкните по нужному колесу на подставке или перетащите его к верхнему креплению. Новое колесо автоматически займёт исходное положение.</li>
<li><strong>Паспорт маятника.</strong> На табличке слева от штатива приведены масса сборки, радиус оси, внешний радиус колеса и принятое значение ускорения свободного падения. В расчёт момента инерции по времени спуска входят масса сборки, радиус оси и ускорение свободного падения. Внешний радиус колеса характеризует его размеры. Щёлкните по табличке, чтобы открыть раздел «Паспорт установки».</li>
</ol>
<h3>Органы управления МЛ‑01</h3>
<div style="overflow-x:auto;margin:1em 0">
<figure style="margin:0;min-width:580px">
<svg viewBox="0 0 840 510" role="img" aria-label="Передняя панель МЛ‑01. Кнопки пронумерованы по таблице. Слева направо расположены разъёмы питания, стартового контакта и датчика." style="display:block;width:100%;height:auto;background:white">
<image href="assets/ml-01-panel.png" width="840" height="510"/>
<g font-family="Arial, sans-serif" text-anchor="middle" font-size="18">
<g fill="white" font-weight="600">
<text x="121" y="263">1</text><text x="245" y="248">2</text>
<text x="399" y="248">3</text><text x="589" y="248">4</text>
<text x="571" y="192">5</text>
</g>
<defs><path id="ml01-leaders" d="M178 359V444H290 M376 370V444H477 M588 370V444H682"/></defs>
<use href="#ml01-leaders" fill="none" stroke="white" stroke-width="2.6"/>
<use href="#ml01-leaders" fill="none" stroke="#28343c" stroke-width="1"/>
<g fill="#17232b"><text x="234" y="467">Питание</text><text x="426" y="467">Старт</text><text x="635" y="467">Датчик</text></g>
</g></svg>
<figcaption>Передняя панель секундомера МЛ‑01. Для наглядности на рисунке показан включённый дисплей, а штекеры скрыты.</figcaption>
</figure></div>
<table class="meter-controls"><colgroup><col style="width:28%"><col style="width:72%"></colgroup><thead><tr><th>Орган управления</th><th>Действие</th></tr></thead><tbody>
<tr><td>1. «СЕТЬ»</td><td>Включает и выключает секундомер при подключённом питании.</td></tr>
<tr><td>2. «ГОТОВ»</td><td>Сбрасывает предыдущее показание и переводит прибор в режим ожидания стартового сигнала. Секундомер должен быть включён, а ось закреплена вверху.</td></tr>
<tr><td>3. «СТАРТ/СТОП»</td><td>Освобождает ось, как и красный рычаг фиксатора. Повторное нажатие во время движения не останавливает маятник.</td></tr>
<tr><td>4. «СБРОС»</td><td>Сбрасывает показание и отменяет подготовку или текущее измерение. Движение маятника продолжается.</td></tr>
<tr><td>5. «РЕЖИМ»</td><td>Переключает режимы «Время спуска» и «Интервал». Во время измерения переключение заблокировано. Смена режима сбрасывает показание и отменяет подготовку. Выбранный режим отмечен световым индикатором.</td></tr>
</tbody></table>
<h3>Принцип работы установки</h3>
<ol>
<li>Проверьте все три подключения и включите МЛ‑01 кнопкой «СЕТЬ».</li>
<li>Закрепите маятник в верхнем положении.</li>
<li>Установите датчик на выбранном уровне, затяните винт и запишите отсчёт по линейке.</li>
<li>Выберите режим измерения, нажмите «ГОТОВ» и убедитесь, что на дисплее загорелась надпись «ГОТОВ».</li>
<li>Освободите ось красным рычагом или кнопкой <span class="meter-key">«СТАРТ/СТОП»</span>.</li>
</ol>
<p>Без подготовки прибора или без подключения входа «Старт» маятник начнёт движение, но измерение не запустится. Если вход «Датчик» отключён, прибор не зафиксирует результат. Перемещение датчика или изменение подключений во время отсчёта прерывает измерение.</p>
<p>В режиме <strong>«Время спуска»</strong> прибор измеряет время от освобождения оси до прохождения её центра через уровень луча. Этому промежутку времени соответствует высота спуска, отсчитанная по линейке.</p>
<p>В режиме <strong>«Интервал»</strong> прибор измеряет время от появления до исчезновения отражённого сигнала. В принятой модели регистрации отражения за этот интервал центр оси проходит расстояние, равное диаметру оси. Среднюю скорость маятника на этом участке определяют косвенно, разделив диаметр оси на измеренный интервал времени.</p>
<p>В обоих режимах показание фиксируется при первом спуске. Маятник продолжает движение. Запишите результат в секундах до сброса или смены режима. Сохраните все знаки после запятой — три для времени спуска и четыре для интервала.</p>
<p>Во всех пяти работах действуют одни и те же силы сопротивления. Выбор работы задаёт начальный режим секундомера и возвращает маятник к фиксатору. Установленное колесо сохраняется. Для наблюдения за несколькими подъёмами откройте «Графики» и выберите «Координата». Поскольку отсчёт ведётся вниз, верхним точкам соответствуют минимумы графика.</p>`,
'Теория': theory,
'Работы': labWorks,
'Паспорт':`<section class="help-theory">
<p>На табличке рядом с маятником приведены основные данные для расчётов. Здесь собраны также характеристики измерительных приборов и параметры движения. Значения относятся к виртуальной установке.</p>
<h3>Маятник и сменные колёса</h3>
<p>Масса сборки включает колесо и ось. При замене колеса меняется распределение массы относительно оси вращения. Масса сборки и радиус оси остаются прежними.</p>
<table>
<thead><tr><th>Физическая величина</th><th>Обозначение</th><th>Значение</th></tr></thead>
<tbody>
<tr><td>Масса сборки</td><td><math><mi>m</mi></math></td><td>0,400 кг</td></tr>
<tr><td>Радиус оси для расчёта намотки</td><td><math><mi>r</mi></math></td><td>4,00 мм</td></tr>
<tr><td>Диаметр оси в месте отражения света</td><td><math><mi>d</mi><mo>=</mo><mn>2</mn><mi>r</mi></math></td><td>8,00 мм</td></tr>
<tr><td>Номинальный внешний радиус колеса</td><td><math><mi>R</mi></math></td><td>65 мм</td></tr>
<tr><td>Полный ход центра оси</td><td><math><mi>L</mi></math></td><td>650 мм</td></tr>
<tr><td>Ускорение свободного падения</td><td><math><mi>g</mi></math></td><td>9,81 м/с²</td></tr>
</tbody></table>
<p>Для определения момента инерции по времени спуска используйте радиус оси <math><mi>r</mi><mo>=</mo><mn>0,00400</mn></math> м. Внешний радиус колеса <math><mi>R</mi></math> в эту формулу не входит.</p>
<details><summary>Теоретические моменты инерции для проверки</summary>
<p>В таблице приведены моменты инерции колеса вместе с осью относительно общей оси вращения. В работах 01 и 04 сравните с ними свои результаты после обработки измерений. Для работ 02 и 03 используйте эти значения при расчёте движения. Дополнительные знаки приведены для расчёта времени спуска. Точность экспериментальной оценки определяют по результатам измерений.</p>
<table><thead><tr><th>Колесо</th><th>Момент инерции <math><msub><mi>I</mi><mn>0</mn></msub></math>, кг·м²</th></tr></thead>
<tbody>
${wheels.map(w => `<tr><td>${w.name}</td><td>${w.I.toFixed(9).replace('.', ',')}</td></tr>`).join('')}
</tbody></table>
<p>Момент инерции сборки вычисляется как сумма моментов инерции её деталей. Ось и две концевые втулки стальные. Сплошной диск изготовлен из алюминиевого сплава. У второго колеса увеличенная ступица, восемь широких спиц и узкий обод изготовлены из алюминиевого сплава. У третьего колеса шесть тонких спиц соединяют компактную ступицу с алюминиевым посадочным кольцом. На нём закреплён стальной обод с утолщением по наружному краю. В расчёте приняты плотности 2700 кг/м³ для алюминиевого сплава и 7870 кг/м³ для стали. Массой краски пренебрегают.</p></details>
<h3>Измерительная линейка и оптический датчик</h3>
<table><thead><tr><th>Характеристика</th><th>Значение</th></tr></thead>
<tbody>
<tr><td>Диапазон шкалы линейки</td><td>0–700 мм</td></tr>
<tr><td>Цена деления</td><td>1 мм</td></tr>
<tr><td>Диапазон установки датчика</td><td>60–610 мм</td></tr><tr><td>Шаг установки датчика</td><td>1 мм</td></tr>
<tr><td>Путь центра оси за время отражения</td><td>8,00 мм</td></tr>
</tbody></table>
<p>Нуль шкалы соответствует центру оси в верхнем фиксаторе. Координата <math><mi>x</mi></math> возрастает вниз. Отсчёт у указателя датчика даёт высоту спуска <math><mi>h</mi></math> до уровня луча. Для расчёта энергии нужна высота над нижней точкой <math><mi>H</mi><mo>=</mo><mi>L</mi><mo>−</mo><mi>x</mi></math>. На уровне луча она равна <math><mi>L</mi><mo>−</mo><mi>h</mi></math>.</p>
<p>Датчик регистрирует свет, отражённый белой кольцевой полосой на оси. В модели отражение начинается при <math><mi>x</mi><mo>=</mo><mi>h</mi><mo>−</mo><mi>r</mi></math> и заканчивается при <math><mi>x</mi><mo>=</mo><mi>h</mi><mo>+</mo><mi>r</mi></math>. Поэтому среднюю скорость за этот интервал находят по диаметру оси.</p>
<div class="help-equation"><math display="block"><mover><mi>v</mi><mo>¯</mo></mover><mo>=</mo><mfrac><mi>d</mi><mrow><mi>Δ</mi><mi>t</mi></mrow></mfrac><mo>=</mo><mfrac><mrow><mn>2</mn><mi>r</mi></mrow><mrow><mi>Δ</mi><mi>t</mi></mrow></mfrac></math></div>
<h3>Электронный секундомер МЛ‑01</h3>
<p>Секундомер питается от блока постоянного напряжения 12 В. На индикаторе пять цифровых разрядов. После подготовки прибора и освобождения оси результат фиксируется при первом спуске. Последующие проходы через уровень луча показание не изменяют.</p>
<table><thead><tr><th>Характеристика</th><th>«Время спуска»</th><th>«Интервал»</th></tr></thead>
<tbody>
<tr><td>Измеряемая величина</td><td>Время <math><mi>t</mi></math> от освобождения оси до прохождения её центра через уровень луча</td><td>Длительность <math><mi>Δ</mi><mi>t</mi></math> отражения света от полосы</td></tr>
<tr><td>Наибольшее число в формате дисплея</td><td>99,999 с</td><td>9,9999 с</td></tr>
<tr><td>Цена младшего разряда</td><td>0,001 с</td><td>0,0001 с</td></tr>
<tr><td>Граница округления</td><td>±0,0005 с</td><td>±0,00005 с</td></tr>
</tbody></table>
<p>Значения 99,999 с и 9,9999 с характеризуют пятиразрядный формат индикации. По ним нельзя установить гарантированный диапазон измерений реального прибора. В тетрадь перенесите все цифры показания, включая конечные нули.</p>
<h3>Данные для оценки погрешностей</h3>
<p>При оценке влияния округления берите половину младшего разряда из таблицы. Если в работе требуется учебная оценка приборной погрешности МЛ‑01, примите за её границу один младший разряд выбранного режима. Эти две оценки одного отсчёта не складывают.</p>
<p>При считывании по линейке до ближайшего деления граница округления составляет ±0,5 мм. Для оценки влияния погрешностей массы и размеров в пособии приняты следующие границы.</p>
<table><thead><tr><th>Величина</th><th>Граница погрешности</th></tr></thead>
<tbody>
<tr><td>Масса сборки</td><td>±0,0005 кг</td></tr>
<tr><td>Радиус оси</td><td>±0,005 мм</td></tr>
<tr><td>Диаметр оси</td><td>±0,01 мм</td></tr>
</tbody></table>
<p>Радиус и диаметр связаны равенством <math><mi>d</mi><mo>=</mo><mn>2</mn><mi>r</mi></math>. Вклад одного и того же размера учитывают один раз. В расчёте движения масса и размеры фиксированы, <math><mi>g</mi></math> задано точно. Случайный разброс показаний не моделируется.</p>
<h3>Параметры движения и потерь</h3>
<p>Центр оси движется вертикально. При пуске из фиксатора нижний разворот начинается за 4 мм до нижней точки и заканчивается после подъёма на 4 мм. При малых амплитудах движение может целиком проходить в этой области. В нижней точке вертикальная скорость равна нулю, а вращение продолжается. Даже при крайнем нижнем положении датчика отражение заканчивается на отметке 614 мм, до начала разворота на отметке 646 мм.</p>
<p>Во всех опытах сопротивление действует с начала движения. На первом спуске до уровня датчика оно складывается из постоянной и зависящей от скорости составляющих. Для расчёта времени, скорости и момента инерции в работах 01–04 используйте <math><msub><mi>F</mi><mn>0</mn></msub></math> и <math><mi>b</mi></math>. Дополнительная составляющая с коэффициентом <math><mi>k</mi></math> действует только в области нижнего разворота и влияет на последующие высоты подъёма в работе 05.</p>
<p>Коэффициенты одинаковы для трёх сборок. В таблице приведены округлённые параметры расчётной модели. Они не определялись путём измерений на натурной установке.</p>
<table><thead><tr><th>Параметр модели</th><th>Обозначение</th><th>Значение</th></tr></thead>
<tbody>
<tr><td>Постоянная составляющая сопротивления и порог сопротивления покоя</td><td><math><msub><mi>F</mi><mn>0</mn></msub></math></td><td>0,029883 Н</td></tr>
<tr><td>Коэффициент линейного сопротивления</td><td><math><mi>b</mi></math></td><td>1,226715 кг/с</td></tr>
<tr><td>Коэффициент дополнительных потерь при нижнем развороте</td><td><math><mi>k</mi></math></td><td>10,75 кг/м</td></tr>
</tbody></table>
<p>Доля энергии, теряемой за цикл, зависит от движения колеса. В работе 05 её определяют по высотам соседних верхних точек. При затухании маятник останавливается вблизи нижней точки, когда вращение прекращается и сопротивление покоя удерживает ось.</p>
</section>`,
'Погрешности':`<section class="help-theory">
<nav id="errors-top" tabindex="-1" aria-label="Обработка результатов и погрешности"><ol>
<li><button type="button" data-jump="errors-concepts">Основные понятия</button></li>
<li><button type="button" data-jump="errors-data">Погрешности измерительных приборов</button></li>
<li><button type="button" data-jump="errors-method">Прямые и косвенные измерения</button></li>
<li><button type="button" data-jump="errors-works">Особенности обработки пяти работ</button></li>
<li><button type="button" data-jump="errors-report">Округление и запись результата</button></li>
</ol></nav>
<h3 id="errors-concepts" tabindex="-1">1. Основные понятия</h3>
<p>При обработке опыта нужно выяснить, насколько точно определена искомая величина и можно ли по полученным данным сделать вывод. Например, различие времён спуска двух колёс имеет смысл сопоставить с точностью отсчёта времени.</p>
<p><strong>Абсолютная погрешность</strong> — разность между измеренным и истинным значениями величины. Истинное значение обычно неизвестно, поэтому оценивают границу модуля погрешности <math><mi>δ</mi><mi>Y</mi></math>. Её выражают в тех же единицах, что и результат <math><mi>Y</mi></math>. Для ненулевого результата относительную границу в процентах оценивают по формуле</p>
<div class="help-equation"><math display="block"><mi>ε</mi><mo>=</mo><mfrac><mrow><mi>δ</mi><mi>Y</mi></mrow><mrow><mo>|</mo><mi>Y</mi><mo>|</mo></mrow></mfrac><mo>·</mo><mn>100</mn><mtext> %</mtext></math></div>
<p>Разность <math><mi>Y</mi><mo>−</mo><msub><mi>Y</mi><mn>0</mn></msub></math> показывает отклонение от контрольного значения <math><msub><mi>Y</mi><mn>0</mn></msub></math>. Она может быть вызвана как неточностью отсчёта, так и упрощением расчётной модели. Например, если при определении момента инерции пренебречь сопротивлением, увеличенное время спуска приведёт к систематическому завышению результата.</p>
<button type="button" data-jump="errors-top">К содержанию раздела ↑</button>
<h3 id="errors-data" tabindex="-1">2. Погрешности измерительных приборов</h3>
<table><caption>Границы для одного отсчёта</caption>
<thead><tr><th>Величина</th><th>При округлении</th><th>По учебному правилу для МЛ‑01</th></tr></thead>
<tbody>
<tr><td>Время спуска <math><mi>t</mi></math></td><td>0,0005 с</td><td>0,001 с</td></tr>
<tr><td>Интервал отражения <math><mo>Δ</mo><mi>t</mi></math></td><td>0,00005 с</td><td>0,0001 с</td></tr>
<tr><td>Путь <math><mi>h</mi></math> по линейке</td><td>0,5 мм</td><td>—</td></tr>
</tbody></table>
<p>Для проверки влияния округления берите половину младшего разряда. Для учебной оценки приборной погрешности секундомера берите целый младший разряд. Выберите один способ и укажите его в отчёте. Складывать обе оценки одного показания нельзя.</p>
<p>Граница 0,5 мм относится к чтению шкалы до ближайшего деления. Если проверяете только влияние округления времени при заданной отметке, оставьте высоту неизменной. Точность чтения координаты по графику оцените отдельно.</p>
<p>Масса и размеры в модели фиксированы. Если в задании требуется учесть их паспортные погрешности, укажите это в отчёте. Радиус и диаметр связаны равенством <math><mi>d</mi><mo>=</mo><mn>2</mn><mi>r</mi></math>, поэтому вклад одного размера учитывают один раз. Ускорение <math><mi>g</mi></math> и коэффициенты сопротивления при обработке считайте заданными.</p>
<button type="button" data-jump="errors-top">К содержанию раздела ↑</button>
<h3 id="errors-method" tabindex="-1">3. Прямые и косвенные измерения</h3>
<p><strong>Прямые измерения.</strong> Запишите колесо, режим МЛ‑01, отсчёт по линейке и все цифры показания секундомера, включая конечные нули. Для <math><mi>n</mi></math> повторных измерений одной величины при одинаковых условиях найдите среднее арифметическое.</p>
<div class="help-equation"><math display="block"><mover><mi>y</mi><mo>¯</mo></mover><mo>=</mo><mfrac><mrow><msub><mi>y</mi><mn>1</mn></msub><mo>+</mo><msub><mi>y</mi><mn>2</mn></msub><mo>+</mo><mo>…</mo><mo>+</mo><msub><mi>y</mi><mi>n</mi></msub></mrow><mi>n</mi></mfrac></math></div>
<p>В программе нет случайного шума. Совпадение показаний при повторных пусках не устраняет округления. Делить его границу на корень из числа одинаковых пусков нет оснований.</p>
<p><strong>Косвенные измерения.</strong> Момент инерции, скорость и энергию получают расчётом. Сначала найдите результат <math><mi>Y</mi></math> по записанным данным. Затем определите его нижнюю и верхнюю границы <math><msub><mi>Y</mi><mn>1</mn></msub></math> и <math><msub><mi>Y</mi><mn>2</mn></msub></math>. Для монотонной зависимости подставьте крайние допустимые значения исходных величин в сочетаниях, дающих минимум и максимум. Если величину находите подбором, повторите подбор для каждой границы.</p>
<p>Результат можно представить интервалом. Для симметричной оценки возьмите большее из двух отклонений.</p>
<div class="help-equation"><math display="block"><mi>δ</mi><mi>Y</mi><mo>=</mo><mo>max</mo><mo>(</mo><mi>Y</mi><mo>−</mo><msub><mi>Y</mi><mn>1</mn></msub><mo>,</mo><msub><mi>Y</mi><mn>2</mn></msub><mo>−</mo><mi>Y</mi><mo>)</mo></math></div>
<p><strong>Пример.</strong> Пусть МЛ‑01 показал <math><mo>Δ</mo><mi>t</mi><mo>=</mo><mn>0,0295</mn></math> с. За это время центр оси прошёл <math><mi>d</mi><mo>=</mo><mn>0,00800</mn></math> м. Учитываем только округление времени <math><mi>e</mi><mo>=</mo><mn>0,00005</mn></math> с. Чем короче интервал, тем больше рассчитанная средняя скорость.</p>
<div class="help-equation"><math display="block"><mfrac><mi>d</mi><mrow><mi>Δ</mi><mi>t</mi><mo>+</mo><mi>e</mi></mrow></mfrac><mo>≤</mo><mover><mi>v</mi><mo>¯</mo></mover><mo>≤</mo><mfrac><mi>d</mi><mrow><mi>Δ</mi><mi>t</mi><mo>−</mo><mi>e</mi></mrow></mfrac></math></div>
<p>Получаем приближённо от 0,27073 до 0,27165 м/с. При расчёте потерь энергии подставьте в формулу работы 02 обе скорости до округления. Минимальной скорости соответствует наибольшая потеря.</p>
<button type="button" data-jump="errors-top">К содержанию раздела ↑</button>
<h3 id="errors-works" tabindex="-1">4. Особенности обработки пяти работ</h3>
<table><caption>Как оценить влияние точности отсчётов</caption>
<thead><tr><th>Работа</th><th>Исходные данные</th><th>Порядок оценки</th></tr></thead>
<tbody>
<tr><td>01. Момент инерции</td><td>Путь <math><mi>h</mi></math> и время <math><mi>t</mi></math></td><td>Для нижней границы <math><mi>I</mi></math> возьмите <math><mi>t</mi><mo>−</mo><mi>δ</mi><mi>t</mi></math> и <math><mi>h</mi><mo>+</mo><mi>δ</mi><mi>h</mi></math>, для верхней — <math><mi>t</mi><mo>+</mo><mi>δ</mi><mi>t</mi></math> и <math><mi>h</mi><mo>−</mo><mi>δ</mi><mi>h</mi></math>. В обоих случаях заново подберите приведённую массу <math><mi>A</mi></math> с учётом сопротивления и вычислите <math><mi>I</mi><mo>=</mo><msup><mi>r</mi><mn>2</mn></msup><mo>(</mo><mi>A</mi><mo>−</mo><mi>m</mi><mo>)</mo></math>.</td></tr>
<tr><td>02. Баланс энергии</td><td>Интервал <math><mo>Δ</mo><mi>t</mi></math>, путь <math><mi>h</mi></math>, паспортный <math><msub><mi>I</mi><mn>0</mn></msub></math></td><td>Рассчитайте потери <math><mi>Q</mi></math> при обеих границах интервала. Сравните с расчётом по закону движения. Отдельно оцените влияние замены мгновенной скорости на уровне луча средней скоростью за время отражения.</td></tr>
<tr><td>03. Ускорение</td><td>Значения <math><mi>h</mi></math> и <math><mi>t</mi></math> на шести уровнях</td><td>В формуле <math><msub><mi>a</mi><mtext>э</mtext></msub><mo>=</mo><mfrac><mrow><mn>2</mn><mi>h</mi></mrow><mrow><msup><mi>t</mi><mn>2</mn></msup></mrow></mfrac></math> для минимума уменьшите путь и увеличьте время на соответствующие границы погрешности. Для максимума поступите наоборот. Если у всех шести интервалов нет общей точки, одно постоянное ускорение не описывает серию в пределах принятых границ.</td></tr>
<tr><td>04. Сравнение колёс</td><td>Время спуска при общей отметке <math><mi>h</mi></math></td><td>Для разности двух времён сумма границ округления показаний составляет 0,001 с. Если датчик не перемещали, при проверке прогноза меняйте высоту для всех колёс одинаково. Проверьте, сохраняется ли порядок времён.</td></tr>
<tr><td>05. Затухание</td><td>Координаты соседних вершин <math><msub><mi>x</mi><mi>a</mi></msub></math> и <math><msub><mi>x</mi><mi>b</mi></msub></math></td><td>Закрепите каждый минимум на графике координаты. Проверьте выбор по смене знака скорости с минуса на плюс. Для оценки потери энергии <math><mo>Δ</mo><mi>E</mi><mo>=</mo><mi>m</mi><mi>g</mi><mo>(</mo><msub><mi>x</mi><mi>b</mi></msub><mo>−</mo><msub><mi>x</mi><mi>a</mi></msub><mo>)</mo></math> при заданной массе используйте сумму границ двух отсчётов.</td></tr>
</tbody></table>
<p>Для работы 05 при фиксированных массе и ускорении свободного падения граница погрешности потери энергии за цикл оценивается по формуле</p>
<div class="help-equation"><math display="block"><mi>δ</mi><mo>(</mo><mo>Δ</mo><mi>E</mi><mo>)</mo><mo>≤</mo><mi>m</mi><mi>g</mi><mo>(</mo><mi>δ</mi><msub><mi>x</mi><mi>a</mi></msub><mo>+</mo><mi>δ</mi><msub><mi>x</mi><mi>b</mi></msub><mo>)</mo></math></div><p>Координата под графиком округляется до 0,001 м. Граница округления одного отсчёта равна 0,0005 м. Для двух отсчётов при массе 0,400 кг и ускорении свободного падения 9,81 м/с² получаем 0,003924 Дж. Для первого цикла начальная координата задана точно, поэтому остаётся только 0,001962 Дж. Эти оценки предполагают, что выбраны сами развороты. Погрешность чтения линейки здесь не учитывают.</p><p>Для оценки доли потерь <math><mi>η</mi></math> используйте формулу работы 05. Наименьшую долю получите при наибольшей конечной и наименьшей начальной высоте над нижней точкой, наибольшую — при обратном выборе границ. При заданном ходе оси граница округления высоты равна границе округления координаты. Если нижняя граница начальной высоты не положительна, оценивать долю потерь этим способом нельзя.</p>
<details><summary>Пример расчёта для сплошного диска</summary>
<p>При <math><mi>h</mi><mo>=</mo><mn>0,400</mn></math> м и <math><mi>t</mi><mo>=</mo><mn>2,906</mn></math> с получаем <math><mi>I</mi><mo>≈</mo><mn>0,00063215</mn></math> кг·м². Ниже приведены границы с дополнительными цифрами для проверки вычислений.</p>
<table><thead><tr><th>Что учитываем</th><th>Нижняя граница, кг·м²</th><th>Верхняя граница, кг·м²</th></tr></thead><tbody>
<tr><td>Округление времени</td><td>0,00063193</td><td>0,00063237</td></tr>
<tr><td>Округление времени и отсчёт по линейке</td><td>0,00063111</td><td>0,00063320</td></tr>
</tbody></table>
<p>При пренебрежении сопротивлением те же данные дают <math><msub><mi>I</mi><mtext>п</mtext></msub><mo>≈</mo><mn>0,00065635</mn></math> кг·м². Это выше верхней границы в обоих расчётах. Расхождение с уточнённым результатом нельзя объяснить округлением времени и отсчётом по линейке.</p></details>
<p>В работе 01 сначала усредните результаты повторов на каждой отметке, затем придайте всем шести уровням одинаковый вес. Так же усредните отдельно нижние и верхние границы. При малой разности высот в работе 05 оцените суммарную потерю за несколько циклов по первой и последней вершинам. Промежуточные координаты при сложении сокращаются.</p>
<button type="button" data-jump="errors-top">К содержанию раздела ↑</button>
<h3 id="errors-report" tabindex="-1">5. Округление и запись результата</h3>
<p>Округляйте результат в конце расчёта. В границе погрешности оставьте одну значащую цифру или две, если первая цифра 1 или 2. Результат округлите до того же разряда. Проверьте, что при округлении интервал не сузился.</p>
<p>Для приведённого выше примера измерения скорости с учётом только округления интервала отражения можно записать</p>
<div class="help-equation"><math display="block"><mover><mi>v</mi><mo>¯</mo></mover><mo>=</mo><mo>(</mo><mn>0,2712</mn><mo>±</mo><mn>0,0005</mn><mo>)</mo><mtext> м/с</mtext></math></div>
<p>В отчёте укажите, какие источники погрешности учтены. Если контрольное значение попадает в полученный интервал, результат согласуется с ним при принятых допущениях. Если оно выходит за границы, проверьте единицы, исходные данные и применимость формулы. Когда точности опыта недостаточно для различения двух результатов, отметьте это в выводе.</p>
<button type="button" data-jump="errors-top">К содержанию раздела ↑</button>
</section>`,
'Помощь':`<section class="help-theory">
<nav id="controls-top" tabindex="-1" aria-label="Управление и помощь"><ol>
<li><button type="button" data-jump="controls-1">Первое измерение</button></li>
<li><button type="button" data-jump="controls-2">Камера и меню «Настройки»</button></li>
<li><button type="button" data-jump="controls-3">Настройка установки</button></li>
<li><button type="button" data-jump="controls-4">Повторный пуск и графики</button></li>
<li><button type="button" data-jump="controls-5">Если опыт не получается</button></li>
</ol></nav>
<p>Чтобы закрыть приветственное окно, нажмите любую клавишу или щёлкните мышью. Окно справочника и окна настройки можно закрыть клавишей Esc либо кнопкой «Закрыть» («×»). Наведите указатель на деталь установки, чтобы увидеть подсказку. Кнопки на передней панели МЛ‑01 и рычаг фиксатора можно нажимать прямо в сцене.</p>
<h3 id="controls-1" tabindex="-1">1. Первое измерение</h3>
<p>Для знакомства с установкой выберите в верхнем меню работу 01 «Момент инерции». Кнопка «Методика» открывает в справочнике порядок выполнения выбранной работы и таблицы для записи результатов.</p>
<ol>
<li>Убедитесь, что ось маятника лежит на обоих захватах верхнего фиксатора. Если нужно, перетащите колесо вверх до упора, отпустите и дождитесь закрытия защёлок.</li>
<li>Щёлкните по корпусу датчика на левой стойке. Нажмите «Ослабить винт», введите, например, 40,0 см и нажмите «Затянуть винт». Запишите отсчёт и закройте окно.</li>
<li>Щёлкните по рамке дисплея, чтобы приблизить секундомер. При первом открытии лаборатории все три штекера уже подключены. Включите секундомер кнопкой «СЕТЬ».</li>
<li>Проверьте, что горит индикатор «Время спуска». При необходимости нажмите «РЕЖИМ». Затем нажмите «ГОТОВ» и дождитесь индикации готовности.</li>
<li>Нажмите «СТАРТ/СТОП» на МЛ‑01 или щёлкните по красному рычагу верхнего фиксатора. Достаточно одного из этих действий.</li>
<li>Дождитесь, пока показание перестанет меняться. Запишите время в секундах со всеми знаками после запятой. Маятник продолжит движение.</li>
</ol>
<p><strong>Сначала запишите результат.</strong> Подъём колеса к фиксатору, смена работы, колеса или режима МЛ‑01 сбрасывают показание. Чтобы рассмотреть дисплей, можно менять ракурс прямо во время измерения.</p>
<button type="button" data-jump="controls-top">К содержанию раздела ↑</button>
<h3 id="controls-2" tabindex="-1">2. Камера и меню «Настройки»</h3>
<table><thead><tr><th>Действие</th><th>Как выполнить</th></tr></thead><tbody>
<tr><td>Повернуть камеру</td><td>Удерживайте правую кнопку мыши и перемещайте указатель. Левой кнопкой можно начать поворот на свободном участке сцены.</td></tr>
<tr><td>Сместить вид</td><td>Нажмите и удерживайте колёсико мыши, затем перемещайте мышь.</td></tr>
<tr><td>Приблизить или отдалить установку</td><td>Прокрутите колёсико мыши. Двойной щелчок по неинтерактивной поверхности направляет камеру на выбранную точку.</td></tr>
<tr><td>Рассмотреть шкалу или дисплей</td><td>Щёлкните по линейке или по рамке дисплея МЛ‑01.</td></tr>
<tr><td>Вернуть исходный ракурс</td><td>Выберите «Настройки» → «Вернуть исходный ракурс». Положение маятника и показание прибора сохранятся.</td></tr>
</tbody></table>
<p>В меню «Настройки» (значок шестерёнки) включите «Паузу моделирования», чтобы остановить модельное время. Для продолжения выключите паузу. «Замедленное движение» снижает скорость воспроизведения в четыре раза. В замедленном воспроизведении секундомер по-прежнему показывает время движения в модели. Пересчитывать показания не нужно.</p>
<p>Разрешение сцены подбирается автоматически. Открытие справочника или окна с графиками само по себе не ставит опыт на паузу.</p>
<button type="button" data-jump="controls-top">К содержанию раздела ↑</button>
<h3 id="controls-3" tabindex="-1">3. Настройка установки</h3>
<p><strong>Датчик.</strong> В окне «Высота спуска» ослабьте винт и введите значение от 6 до 61 см. Десятые доли сантиметра отделяйте запятой или точкой. Нажмите Enter, чтобы применить значение. Ползунок удобен для грубой настройки. Кнопки «−1 мм» и «+1 мм» или стрелки ↓ и ↑ в поле ввода меняют высоту на одно деление. После настройки затяните винт. Для перемещения в сцене щёлкните по рифлёной рукоятке винта, перетащите датчик вдоль стойки и снова щёлкните по рукоятке. Высоту спуска отсчитывайте от нулевого деления вниз до указателя датчика.</p>
<p><strong>Подключения.</strong> Чтобы отсоединить штекер, щёлкните по нему или потяните его из гнезда. Чтобы подключить, перетащите свободный штекер к соответствующему гнезду МЛ‑01 и отпустите, когда он совместится с разъёмом.</p>
<table><thead><tr><th>Провод</th><th>Гнездо</th><th>Назначение</th></tr></thead><tbody>
<tr><td>Чёрный</td><td>«Питание»</td><td>Подаёт питание от блока 12 В. После повторного подключения нажмите «СЕТЬ».</td></tr>
<tr><td>Красный</td><td>«Старт»</td><td>Передаёт сигнал освобождения оси из фиксатора.</td></tr>
<tr><td>Зелёный</td><td>«Датчик»</td><td>Передаёт сигнал регистрации отражённого света.</td></tr>
</tbody></table>
<p><strong>Смена колеса.</strong> Верните маятник в верхний фиксатор или дождитесь полной остановки после затухания. Щёлкните по запасному колесу на подставке либо перетащите его к верхнему креплению. Дождитесь фиксации новой сборки. Во время колебаний замена заблокирована, в том числе на паузе и в верхней точке.</p>
<p>Щелчок по табличке на столе открывает «Паспорт установки». Схема оборудования и изображение передней панели МЛ‑01 с обозначениями находятся в разделе «Устройство лабораторной установки».</p>
<button type="button" data-jump="controls-top">К содержанию раздела ↑</button>
<h3 id="controls-4" tabindex="-1">4. Повторный пуск и графики</h3>
<p>Для повторного измерения запишите показание, поднимите колесо до упора и дождитесь фиксации. Проверьте датчик и режим прибора, снова нажмите «ГОТОВ» и освободите ось. Если отпустить колесо ниже захватов, оно будет двигаться свободно, но стартового сигнала для измерения не будет.</p>
<p>При выборе работы 02 автоматически устанавливается режим «Интервал», при выборе остальных работ — «Время спуска». Выбор работы сохраняет установленное колесо. Если после подготовки нажать «РЕЖИМ» до пуска, подготовка отменится. Снова нажмите «ГОТОВ». Во время отсчёта смена режима заблокирована.</p>
<ul>
<li><strong>«Время спуска».</strong> Отсчёт начинается при освобождении оси и заканчивается, когда её центр достигает уровня луча. Запишите три знака после запятой.</li>
<li><strong>«Интервал».</strong> До прохождения белой полосы через уровень луча дисплей показывает нули. Прибор фиксирует длительность отражения света. Запишите четыре знака после запятой.</li>
</ul>
<p><strong>Графики.</strong> Выберите «Координата», «Скорость» или «Энергия». Запись продолжается от пуска до полной остановки маятника. Если вернуть колесо к фиксатору раньше, сохранится пройденный участок. До следующего пуска доступна предыдущая запись, даже если вы сменили колесо или работу. Кнопки «Пауза» и «Продолжить» управляют модельным временем так же, как переключатель в меню «Настройки».</p>
<table><thead><tr><th>Задача</th><th>Действие</th></tr></thead><tbody><tr><td>Прочитать значения</td><td>Наведите указатель на кривую. Над графиком указано время записи, под ним — время и величины для выбранного отсчёта.</td></tr><tr><td>Закрепить точку</td><td>Щёлкните по графику или коснитесь его. Стрелками ← и → переходите к соседним отсчётам. При смене графика выбранный момент сохраняется.</td></tr><tr><td>Изменить масштаб</td><td>Прокрутите колёсико мыши или нажмите «+» либо «−». Перетащите увеличенный график по горизонтали. Для обзора всей записи нажмите «Весь график» или дважды щёлкните по графику.</td></tr><tr><td>Снять фиксацию</td><td>Нажмите «К текущему моменту» или клавишу End, когда график в фокусе.</td></tr><tr><td>Сравнить энергии</td><td>На вкладке «Энергия» нажимайте названия кривых, чтобы скрыть или показать их. Хотя бы одна кривая остаётся видимой.</td></tr></tbody></table>
<button type="button" data-jump="controls-top">К содержанию раздела ↑</button>
<h3 id="controls-5" tabindex="-1">5. Если опыт не получается</h3>
<p>Выберите ситуацию, чтобы увидеть порядок действий.</p>
<details><summary>Дисплей МЛ‑01 не светится</summary><p>Проверьте чёрный штекер в гнезде «Питание» и нажмите «СЕТЬ» на приборе. Горящий индикатор блока питания означает, что сам блок подключён к сети.</p></details>
<details><summary>Датчик не перемещается</summary><p>Щёлкните по корпусу датчика и выберите «Ослабить винт». Когда ползунок станет доступен, задайте высоту и затяните винт. Если измерение уже началось, перед настройкой дождитесь результата или нажмите «СБРОС».</p></details>
<details><summary>Не загорается «ГОТОВ» или не срабатывает фиксатор</summary><p>Проверьте питание МЛ‑01. Перетащите колесо до верхнего упора и отпустите. Пока защёлки движутся, пуск недоступен. Когда они закроются, нажмите «ГОТОВ», затем «СТАРТ/СТОП».</p></details>
<details><summary>Колесо движется, но результата нет</summary><p>В режиме «Интервал» дождитесь прохождения датчика. Если первый спуск уже закончился, проверьте красный и зелёный штекеры. Убедитесь, что ось была освобождена из фиксатора после нажатия «ГОТОВ». Прибор регистрирует только первый спуск. Для нового отсчёта повторите пуск сверху.</p></details>
<details><summary>Измерение прервалось или кнопка «РЕЖИМ» не действует</summary><p>Перемещение датчика, захват колеса мышью или изменение подключений во время отсчёта прерывают измерение. Пока оно идёт, выбор режима заблокирован. Чтобы отменить отсчёт, нажмите «СБРОС». Затем выберите нужный режим и подготовьте новый пуск.</p></details>
<details><summary>Как остановить движение после пуска?</summary><p>Для временной остановки выберите «Настройки» → «Пауза моделирования». Повторное нажатие «СТАРТ/СТОП» не останавливает маятник. «СБРОС» отменяет измерение и возвращает нулевое показание, но колесо продолжает двигаться. Чтобы закончить опыт, верните колесо к захватам.</p></details>
<details><summary>Маятник остановился у нижней точки</summary><p>Откройте «Настройки». Если включена «Пауза моделирования», выключите её. Если амплитуда постепенно уменьшалась и колебания прекратились, маятник остановился из-за сопротивления. Для следующего опыта поднимите его к фиксатору.</p></details>
<button type="button" data-jump="controls-top">К содержанию раздела ↑</button>
</section>`,
'О программе':`<h3>Виртуальная лаборатория «Маятник Максвелла»</h3>
<p>Лаборатория предназначена для изучения поступательного и вращательного движения твёрдого тела в курсе общей физики. В пяти лабораторных работах можно определить момент инерции маятника, проверить, насколько точно равноускоренное движение описывает его спуск, и исследовать превращения механической энергии и её потери.</p>
<p>Для сравнения в лаборатории представлены три сборки одинаковой массы с колёсами одного диаметра. Чем дальше от оси сосредоточена масса, тем больше момент инерции и тем дольше длится спуск с заданной высоты.</p>
<p>Секундомер МЛ‑01 и графики используют одну расчётную модель. Секундомер показывает результат измерения по сигналам установки, а графики позволяют проследить движение и изменение энергии за весь опыт. Параметры сопротивления подобраны для учебных опытов.</p>
<h3>Авторы проекта</h3>
<p>Новосибирский государственный технический университет (НГТУ НЭТИ)</p>
<p><strong>Студенты группы ПМИ-52</strong><br>Максим Быковский<br>Мартин Гарипов<br>Тимур Шуверов</p>
<p><strong>Руководитель проекта</strong><br>А. В. Баранов, кафедра общей физики</p>
<details>
<summary>Учебные материалы</summary>
<ul>
<li>НГТУ. «Механика и термодинамика». Методическое пособие. Введение, разделы В3–В7, и лабораторная работа № 3 «Маятник Обербека».</li>
<li>3B Scientific. <a href="https://www.3bscientific.com/us/maxwell-s-wheel-1000790-u8408305-3b-scientific,p_576_1993.html" target="_blank" rel="noopener">Маятник Максвелла и принцип его действия</a> (на английском языке).</li>
</ul>
</details>
<details>
<summary>Графика, изображения и лицензии</summary>
<p>Трёхмерная сцена построена программно с помощью библиотеки Three.js (<a href="vendor/LICENSE.txt" target="_blank" rel="noopener">лицензия MIT</a>). Модели, изображения и шрифты загружаются вместе с лабораторией.</p>
<p>Для портрета Джеймса Клерка Максвелла использовано изображение, предоставленное авторами проекта. <a href="https://commons.wikimedia.org/wiki/File:GodfreyKneller-IsaacNewton-1689.jpg" target="_blank" rel="noopener">Портрет Исаака Ньютона</a> (по Готфриду Кнеллеру, 1689) взят из Wikimedia Commons и находится в общественном достоянии.</p>
<p>Шрифты распространяются по лицензии SIL Open Font License. В интерфейсе используются <a href="fonts/Golos-OFL.txt" target="_blank" rel="noopener">Golos Text</a> и <a href="fonts/IBM-Plex-OFL.txt" target="_blank" rel="noopener">IBM Plex Mono</a>, на табличке паспорта — <a href="fonts/PT-Sans-OFL.txt" target="_blank" rel="noopener">PT Sans</a>, на доске — <a href="fonts/Caveat-OFL.txt" target="_blank" rel="noopener">Caveat</a>.</p>
</details>`};
const helpDialog = $('#help-dialog');
const helpNav = $('#help-nav');
const helpSelect = $('#help-section-select');
const helpReading = $('#help-reading');
const helpContent = $('#help-content');
const helpSections = new Map([
  ['Начало', 'Устройство лабораторной установки'],
  ['Теория', 'Теоретические сведения'],
  ['Работы', 'Лабораторные работы'],
  ['Паспорт', 'Паспорт установки'],
  ['Погрешности', 'Обработка результатов и погрешности'],
  ['Помощь', 'Управление и помощь'],
  ['О программе', 'О программе'],
]);
const helpButtons = new Map();

for (const [section, title] of helpSections) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = title;
  button.addEventListener('click', () => openHelp(section));
  helpNav.append(button);
  helpButtons.set(section, button);
  helpSelect.add(new Option(title, section));
}

helpContent.addEventListener('click', event => {
  const link = event.target.closest('.help-theory [data-jump]');
  if (!link) return;
  const target = document.getElementById(link.dataset.jump);
  target.focus({preventScroll: true});
  target.scrollIntoView({block: 'start'});
});

function openHelp(section = 'Начало') {
  helpContent.closest('.help-article').classList.toggle('help-compact-title', section === 'Начало' || section === 'Теория' || section === 'Работы' || section === 'Паспорт' || section === 'Погрешности' || section === 'Помощь' || section === 'О программе');
  $('#help-section-title').textContent = helpSections.get(section);
  helpContent.innerHTML = help[section];
  for (const table of helpContent.querySelectorAll('table')) {
    const wrapper = document.createElement('div');
    wrapper.className = 'help-table';
    table.before(wrapper);
    wrapper.append(table);
    for (const heading of table.querySelectorAll('th')) heading.scope = 'col';
  }
  for (const [name, button] of helpButtons) {
    if (name === section) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
  helpSelect.value = section;
  if (!helpDialog.open) helpDialog.showModal();
  helpReading.scrollTop = 0;
  if (getComputedStyle(helpNav).display !== 'none') {
    helpButtons.get(section).scrollIntoView({block: 'nearest'});
  }
}

helpSelect.addEventListener('change', () => openHelp(helpSelect.value));
$('#help').onclick = () => openHelp();
$('#close-dialog').onclick = () => $('#dialog').close();
const sensorDialog=$('#sensor-dialog'),heightRange=$('#height'),heightField=$('#height-reading');
const heightMinus=$('#height-minus'),heightPlus=$('#height-plus'),lockButton=$('#lock');
const minHeight=Number(heightRange.min),maxHeight=Number(heightRange.max);
function refreshSensorSettings(){
 const mm=Math.round(h*1000);
 heightRange.value=mm;
 heightField.value=(mm/10).toFixed(1).replace('.',',');
 heightField.removeAttribute('aria-invalid');
 heightField.disabled=heightRange.disabled=sensorLocked;
 heightMinus.disabled=sensorLocked||mm<=minHeight;
 heightPlus.disabled=sensorLocked||mm>=maxHeight;
 $('#height-note').textContent=sensorLocked?'Для настройки ослабьте винт.':'Введите высоту в см или переместите ползунок.';
 $('#lock-state').textContent=sensorLocked?'Датчик закреплён':'Винт ослаблен';
 lockButton.textContent=sensorLocked?'Ослабить винт':'Затянуть винт';
}
function openSensorSettings(){
 refreshSensorSettings();
 sensorDialog.showModal();
 if(sensorLocked)lockButton.focus();
 else heightField.select();
}
function applyHeight(mm){
 if(sensorLocked)return;
 const metres=Math.max(minHeight,Math.min(maxHeight,mm))/1000;
 if(metres!==h){setH(metres);syncCables();}
 refreshSensorSettings();
}
function commitHeight(){
 const value=heightField.value.trim().replace(',','.');
 const mm=Math.round(Number(value)*10);
 if(!/^\d+(?:\.\d?)?$/.test(value)||mm<minHeight||mm>maxHeight){
  heightField.setAttribute('aria-invalid','true');
  $('#height-note').textContent='Введите от 6 до 61 см с шагом 0,1 см.';
  return false;
 }
 applyHeight(mm);
 return true;
}
heightRange.oninput=()=>applyHeight(Number(heightRange.value));
heightField.onfocus=()=>heightField.select();
heightField.onchange=commitHeight;
heightField.onkeydown=e=>{
 if(e.key==='Enter'){
  e.preventDefault();
  if(commitHeight())heightField.select();
 }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  e.preventDefault();
  if(commitHeight())applyHeight(Number(heightRange.value)+(e.key==='ArrowUp'?1:-1));
 }
};
heightMinus.onclick=()=>applyHeight(Number(heightRange.value)-1);
heightPlus.onclick=()=>applyHeight(Number(heightRange.value)+1);
lockButton.onclick=()=>{
 if(!sensorLocked&&!commitHeight()){heightField.focus();return;}
 setSensorLock(!sensorLocked);
 refreshSensorSettings();
 if(!sensorLocked)heightField.select();
};
$('#sensor-close').onclick=()=>sensorDialog.close();
const graphDialog=$('#dialog'),chart=$('#chart'),graphPause=$('#graph-pause');
const graphButtons=graphDialog.querySelectorAll('[data-graph]');
const graphSeries={
 energy:[['ep','Потенциальная','#20765f'],['ek','Кинетическая','#aa5c0b'],['e','Полная','#465979']],
 x:[['x','Координата','#285f8f']],
 v:[['v','Скорость','#285f8f']]
};
const graphUnits={energy:'E, Дж',x:'x, м',v:'v, м/с'};
const graphNumber=(value,digits)=>value.toFixed(digits).replace('.',',');
const hiddenCurves=new Set();
let graphAxis=null,graphView=null,pinned=null,preview=null,graphDrag=null;
let graphStopped=false;
const minSpan=.2;
function graphPoint(){
 const ep=M*G*(L-motion.x),ek=motion.kinetic;
 return {t:motion.t,x:motion.x,v:motion.v,omega:motion.omega,ep,ek,e:ep+ek};
}
function startGraph(){
 samples=[];
 graphStopped=false;
 graphAxis=graphView=pinned=preview=graphDrag=beforeClick=null;
 sampleMotion();
}
function sampleMotion(){
 const point=graphPoint();
 if(samples.at(-1)?.t===point.t)samples[samples.length-1]=point;
 else samples.push(point);
 graphStopped=motion.stopped;
}
function nearestSample(points,t){
 let i=0,j=points.length-1;
 while(i<j){
  const mid=(i+j)>>1;
  if(points[mid].t<t)i=mid+1;else j=mid;
 }
 return i>0&&t-points[i-1].t<points[i].t-t?i-1:i;
}
for(const [key,name,color] of graphSeries.energy){
 const button=document.createElement('button');
 button.innerHTML=`<i style="background:${color}"></i>${name} <b id="graph-${key}"></b>`;
 button.setAttribute('aria-pressed','true');
 button.setAttribute('aria-label',name+' энергия');
 button.onclick=()=>{
  if(hiddenCurves.has(key))hiddenCurves.delete(key);
  else if(hiddenCurves.size<2)hiddenCurves.add(key);
  for(const [i,[id]] of graphSeries.energy.entries()){
   const item=$('#legend').children[i];
   item.setAttribute('aria-pressed',String(!hiddenCurves.has(id)));
   item.disabled=hiddenCurves.size===2&&!hiddenCurves.has(id);
  }
  drawGraph();
 };
 $('#legend').append(button);
}
function selectGraph(type){
 graphType=type;
 for(const button of graphButtons)button.setAttribute('aria-pressed',String(button.dataset.graph===type));
 $('#legend').hidden=type!=='energy';
 chart.setAttribute('aria-label',(type==='energy'?'Энергия':graphSeries[type][0][1])+' в зависимости от времени');
 drawGraph();
}
$('#graphs').onclick=()=>{
 graphDialog.showModal();
 selectGraph(graphType);
};
graphDialog.addEventListener('close',()=>{preview=graphDrag=null;});
for(const button of graphButtons)button.onclick=()=>selectGraph(button.dataset.graph);
graphPause.onclick=()=>{togglePause();drawGraph();};
function graphFraction(event){
 const {left,right}=graphAxis;
 const x=event.clientX-chart.getBoundingClientRect().left;
 return Math.max(0,Math.min(1,(x-left)/(right-left)));
}
function pointAt(fraction){
 const {points,start,span}=graphAxis;
 return points[nearestSample(points,start+span*fraction)];
}
function setWindow(start,span,follow=false){
 const limit=Math.max(0,graphAxis.duration-span);
 graphView={start:Math.max(0,Math.min(start,limit)),span,follow};
}
function zoomGraph(factor,fraction){
 if(!graphAxis)return;
 const {start,span,duration}=graphAxis;
 const next=Math.max(minSpan,span*factor);
 const anchor=start+fraction*span;
 if(next>=duration)graphView=null;
 else setWindow(anchor-fraction*next,next);
 preview=null;
 drawGraph();
}
function zoomFromButton(factor){
 if(!graphAxis)return;
 const {start,span}=graphAxis;
 const fraction=pinned?Math.max(0,Math.min(1,(pinned.t-start)/span)):.5;
 zoomGraph(factor,fraction);
}
$('#graph-in').onclick=()=>zoomFromButton(.5);
$('#graph-out').onclick=()=>zoomFromButton(2);
$('#graph-all').onclick=()=>{graphView=preview=null;drawGraph();};
function followGraph(){
 pinned=preview=null;
 if(graphView)graphView.follow=true;
 drawGraph();
}
$('#graph-live').onclick=followGraph;
chart.addEventListener('wheel',event=>{
 if(!graphAxis||event.ctrlKey||!event.deltaY)return;
 event.preventDefault();
 zoomGraph(event.deltaY<0?.8:1.25,graphFraction(event));
},{passive:false});
chart.onpointerdown=e=>{
 if(!graphAxis||e.button!==0||!e.isPrimary)return;
 chart.focus({preventScroll:true});
 chart.setPointerCapture(e.pointerId);
 graphDrag={id:e.pointerId,x:e.clientX,start:graphAxis.start,point:pointAt(graphFraction(e)),moved:false};
};
chart.onpointermove=e=>{
 if(!graphAxis)return;
 if(graphDrag){
  if(e.pointerId!==graphDrag.id)return;
  const dx=e.clientX-graphDrag.x;
  if(!graphView||(!graphDrag.moved&&Math.abs(dx)<4))return;
  graphDrag.moved=true;
  const {span,right,left}=graphAxis;
  setWindow(graphDrag.start-dx*span/(right-left),span);
  preview=null;
 }else if(!pinned&&e.pointerType!=='touch')preview=graphFraction(e);
 else return;
 drawGraph();
};
let beforeClick=null;
chart.onmousedown=e=>{if(e.detail===1)beforeClick=pinned;};
chart.onpointerup=e=>{
 if(!graphDrag||e.pointerId!==graphDrag.id)return;
 if(!graphDrag.moved){
  pinned=graphDrag.point;
  if(graphView)graphView.follow=false;
 }
 graphDrag=preview=null;
 drawGraph();
};
chart.onlostpointercapture=()=>{graphDrag=null;};
chart.onpointerleave=()=>{preview=null;drawGraph();};
chart.ondblclick=()=>{
 graphView=preview=null;
 pinned=beforeClick;
 drawGraph();
};
chart.onkeydown=e=>{
 if(!graphAxis||!['ArrowLeft','ArrowRight','Home','End','+','-'].includes(e.key))return;
 e.preventDefault();
 if(e.key==='End')return followGraph();
 if(e.key==='+'||e.key==='-')return zoomFromButton(e.key==='+'?.5:2);
 const {points,start,span}=graphAxis;
 const t=pinned?.t??(preview===null?start+span:pointAt(preview).t);
 let i=nearestSample(points,t);
 if(e.key==='Home')i=0;
 else if(e.key==='ArrowLeft'&&points[i].t>=t)i--;
 else if(e.key==='ArrowRight'&&points[i].t<=t)i++;
 pinned=points[Math.max(0,Math.min(points.length-1,i))];
 preview=null;
 if(graphView){
  graphView.follow=false;
  if(pinned.t<start||pinned.t>start+span)setWindow(pinned.t-span/2,span);
 }
 drawGraph();
};
// Tick intervals are multiples of 1, 2 or 5 in the current decade.
function graphStep(range,count){
 const raw=range/count,unit=10**Math.floor(Math.log10(raw));
 return [1,2,5,10].find(n=>n*unit>=raw)*unit;
}
function drawGraph(){
 if(!graphDialog.open)return;
 const live=running?graphPoint():samples.at(-1)??graphPoint();
 const points=samples.slice();
 if(running&&live.t>points.at(-1)?.t)points.push(live);
 const empty=points.length<2;
 const duration=empty?5:Math.max(minSpan,live.t);
 const span=graphView?.span??duration;
 const start=graphView?.follow?duration-span:graphView?.start??0;
 const end=start+span;
 $('#graph-state').textContent=running?(paused?'Пауза':'Идёт эксперимент'):
  empty?'Ожидание запуска':graphStopped?'Движение завершено':'Опыт прерван';
 $('#graph-clock').textContent='t = '+graphNumber(live.t,2)+' с';
 $('#graph-empty').hidden=!empty;
 graphPause.disabled=!running&&!paused;
 graphPause.textContent=paused?'Продолжить':'Пауза';
 $('#graph-in').disabled=empty||span<=minSpan;
 $('#graph-out').disabled=$('#graph-all').disabled=!graphView;
 $('#graph-live').disabled=!pinned&&(!graphView||graphView.follow);
 chart.classList.toggle('zoomed',!!graphView);
 const w=chart.clientWidth,h=chart.clientHeight;
 if(!w||!h)return;
 const scale=Math.min(3,Math.max(1.5,devicePixelRatio));
 const width=Math.round(w*scale),height=Math.round(h*scale);
 if(chart.width!==width||chart.height!==height){chart.width=width;chart.height=height;}
 const ctx=chart.getContext('2d');
 ctx.setTransform(width/w,0,0,height/h,0,0);
 ctx.clearRect(0,0,w,h);
 const left=49,right=w-26,top=26,bottom=h-38;
 graphAxis=empty?null:{left,right,start,span,duration,points};
 const point=pinned??(preview!==null&&!empty?pointAt(preview):live);
 const energy=graphType==='energy';
 const series=graphSeries[graphType].filter(([key])=>!hiddenCurves.has(key));
 const X=t=>left+(right-left)*(t-start)/span;
 const first=Math.max(0,nearestSample(points,start)-1);
 const last=Math.min(points.length-1,nearestSample(points,end)+1);
 let min=0,max=0;
 for(let i=first;i<=last;i++)for(const [key] of series){
  min=Math.min(min,points[i][key]);max=Math.max(max,points[i][key]);
 }
 const range=Math.max(max-min,.001);
 const step=graphStep(range,Math.max(4,Math.floor((bottom-top)/36)));
 const lo=Math.floor(min/step)*step,hi=Math.max(step,Math.ceil(max/step)*step);
 const Y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
 const digits=step=>Math.max(0,-Math.floor(Math.log10(step)));
 ctx.font='12px "Golos Text", Arial, sans-serif';
 ctx.fillStyle='#505f6e';
 ctx.fillText(graphUnits[graphType],5,14);
 ctx.textAlign='right';
 ctx.fillText('t, с',right,h-2);
 function line(x1,y1,x2,y2,color){
  ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 }
 for(let i=Math.round(lo/step);i<=Math.round(hi/step);i++){
  const y=Y(i*step);
  line(left,y,right,y,i===0?'#96a5b3':'#e0e6eb');
  ctx.fillText(graphNumber(i*step,digits(step)),left-8,y+4);
 }
 ctx.textAlign='center';
 const timeStep=graphStep(span,Math.max(2,Math.floor((right-left)/65)));
 for(let i=Math.ceil(start/timeStep);i*timeStep<=end+1e-9;i++){
  const x=X(i*timeStep);
  line(x,top,x,bottom,'#e0e6eb');
  ctx.fillText(graphNumber(i*timeStep,digits(timeStep)),x,bottom+17);
 }
 const onScreen=point.t>=start-1e-9&&point.t<=end+1e-9;
 if(!empty){
  ctx.save();
  ctx.beginPath();ctx.rect(left-1,top-1,right-left+2,bottom-top+2);ctx.clip();
  for(const [key,,color] of series){
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.lineJoin='round';
   for(let i=first;i<=last;i++)ctx.lineTo(X(points[i].t),Y(points[i][key]));
   ctx.stroke();
  }
  ctx.restore();
  if(onScreen){
   if(pinned||preview!==null){
    ctx.setLineDash([4,4]);
    line(X(point.t),top,X(point.t),bottom,'#64798c');
    ctx.setLineDash([]);
   }
   for(const [key,,color] of series){
    ctx.beginPath();ctx.arc(X(point.t),Y(point[key]),3.5,0,2*Math.PI);
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.stroke();
   }
  }
 }
 if(energy)for(const [key] of graphSeries.energy)$('#graph-'+key).textContent=graphNumber(point[key],3)+' Дж';
 $('#readouts').innerHTML=[['t',point.t,3,'с'],['x',point.x,3,'м'],['v',point.v,3,'м/с'],['ω',point.omega,2,'рад/с']]
  .map(([symbol,value,digits,unit])=>`<span>${symbol} = ${graphNumber(value,digits)} ${unit}</span>`).join('');
 $('#graph-hint').textContent=empty?'До запуска показаны начальные значения модели.':
  pinned?(onScreen?'Точка закреплена. Стрелки ← и → перемещают её по отсчётам.':'Точка закреплена за пределами видимого участка.'):
  preview!==null?'Щёлкните, чтобы закрепить точку.':
  graphView?'Перетащите график для прокрутки. Нажмите на кривую, чтобы закрепить точку.':
  'Нажмите на график, чтобы закрепить точку. Колесо мыши меняет масштаб времени.';
}
$('#assignment').onclick = () => {
  openHelp('Работы');
  const heading = document.getElementById('work-' + (workSelect.selectedIndex + 1));
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start'});
};
function animateMeterButtons(dt){
 const h=Math.min(dt,.05),ease=u=>u*u*(3-2*u);
 for(const m of buttonMotions){
  m.velocity+=(m.target-m.assembly.position.z)*700*h;
  m.velocity*=Math.exp(-28*h);
  m.assembly.position.z=Math.max(-.0015,Math.min(0,m.assembly.position.z+m.velocity*h));
  if(m.target===0&&Math.abs(m.assembly.position.z)<.00001&&Math.abs(m.velocity)<.0001){m.assembly.position.z=0;m.velocity=0;}
 }
 if(power!==powerVisualState){powerVisualState=power;powerPhase=power?'locking':'releasing';powerPhaseTime=0;powerPhaseStart=powerCap.position.z;powerPressTarget=power?powerLockedZ:0;}
 if(powerPhase==='idle')powerCap.position.z+=(powerPressTarget-powerCap.position.z)*(1-Math.exp(-h*22));
 else{
  powerPhaseTime+=h;
  if(powerPhase==='locking'){
   if(powerPhaseTime<.14)powerCap.position.z=powerPhaseStart+(powerBottomZ-powerPhaseStart)*ease(powerPhaseTime/.14);
   else if(powerPhaseTime<.34){const u=(powerPhaseTime-.14)/.20;powerCap.position.z=powerLockedZ+(powerBottomZ-powerLockedZ)*(1-u)**2;}
   else{powerCap.position.z=powerLockedZ;powerPhase='idle';}
  }else{
   if(powerPhaseTime<.09)powerCap.position.z=powerPhaseStart+(powerBottomZ-powerPhaseStart)*ease(powerPhaseTime/.09);
   else if(powerPhaseTime<.34){const u=(powerPhaseTime-.09)/.25;powerCap.position.z=powerBottomZ*(1-ease(u));}
   else{powerCap.position.z=0;powerPhase='idle';}
  }
 }
}
function measureSegment(seg){if(!armed||!connected.sensor||!power||!connected.power||motion.bounces>0)return;
 const {first,center,last}=laserEvents(seg,h);
 if(entry===null&&first!==null)entry=first;
 if(meterMode===0&&center!==null){result=center;armed=false;readingState='Измерение завершено · время спуска';status('Запишите время спуска');}
 if(meterMode===1&&entry!==null&&last!==null){result=last-entry;armed=false;readingState='Измерение завершено · прохождение луча';status('Запишите интервал Δt');}
}
function advanceMotion(dt){
 motion.advance(dt*slow,measureSegment,sampleMotion);
 elapsed=motion.t;
 if(motion.stopped)running=false;
 syncGeometry();
 if(motion.stopped||!samples.length||motion.t-samples.at(-1).t>=.05)sampleMotion();
}
// Sample animation callbacks before limiting the draw rate. Changing the
// drawing buffer never changes the simulation time step or the camera.
let sampleMs=0,sampleFrames=0,fastWindows=0;
function resetGraphicsSample(){
 sampleMs=sampleFrames=fastWindows=0;
}
function adaptGraphics(ms){
 if(software)return;
 if(ms<=0||ms>500){resetGraphicsSample();return;}
 sampleMs+=ms;
 sampleFrames++;
 if(sampleMs<2000)return;
 const average=sampleMs/sampleFrames;
 sampleMs=sampleFrames=0;
 const ceiling=Math.min(devicePixelRatio,1.5);
 const current=renderer.getPixelRatio();
 let next=Math.min(current,ceiling);
 fastWindows=average<19?fastWindows+1:0;
 if(average>26)next=Math.min(ceiling,Math.max(.8,current-.25));
 else if(fastWindows>=3)next=Math.min(ceiling,current+.25);
 if(next!==current){
  renderer.setPixelRatio(next);
  resetGraphicsSample();
 }
}
let last=performance.now(),lastRender=0,lastUi=0;function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,2);last=now;if(document.hidden)return;adaptGraphics(dt*1000);if(latchMotion==='opening'){latchPhase=Math.min(1,latchPhase+Math.min(dt,.05)*4);syncGeometry();if(latchPhase===1)beginFall();}else if(latchMotion==='closing'){latchPhase=Math.max(0,latchPhase-Math.min(dt,.05)*4);syncGeometry();if(latchPhase===0){latchMotion='locked';latched=true;readingState='Колесо закреплено · нажмите «ГОТОВ»';update();}}if(running&&!paused&&(!drag||drag==='camera'||drag==='pan')){advanceMotion(dt);}
animateMeterButtons(dt);
updateReadyLegend(dt);
updatePlugs(Math.min(dt,.05));if(now-lastUi>100){update();drawGraph();lastUi=now;}screwTravel+=(screwTarget-screwTravel)*(1-Math.exp(-Math.min(dt,.05)*11));for(const {sign,ear,bore} of clampEars){ear.position.x=sign*(.0046+.00185*screwTravel);bore.position.x=ear.position.x;}if(Math.abs(screwTravel-lastClampShape)>.012||Math.abs(screwTravel-screwTarget)<.001&&Math.abs(screwTravel-lastClampShape)>.001){collar.geometry.dispose();collar.geometry=clampGeometry(screwTravel);lastClampShape=screwTravel;}screwAssembly.position.x=.0012*screwTravel;screwAssembly.rotation.x=2*Math.PI*(.0012/threadPitch)*screwTravel;if(cameraFlight){const k=1-Math.exp(-Math.min(dt,.05)*9);target.lerp(cameraFlight.target,k);distance+=(cameraFlight.distance-distance)*k;az+=(cameraFlight.az-az)*k;el+=(cameraFlight.el-el)*k;if(target.distanceTo(cameraFlight.target)<.003&&Math.abs(distance-cameraFlight.distance)<.003&&Math.abs(az-cameraFlight.az)<.002&&Math.abs(el-cameraFlight.el)<.002){target.copy(cameraFlight.target);distance=cameraFlight.distance;az=cameraFlight.az;el=cameraFlight.el;cameraFlight=null;}}// A reflection can be shorter than the render interval.
if(impact.visible===lastImpact&&now-lastRender<(software?65:16))return;
lastImpact=impact.visible;
lastRender=now;const elNode=$('#scene'),w=elNode.clientWidth,hh=elNode.clientHeight;if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(hh*renderer.getPixelRatio())){renderer.setSize(w,hh,false);camera.aspect=w/hh;camera.updateProjectionMatrix();}camera.position.set(target.x+Math.sin(az)*Math.cos(el)*distance,target.y+Math.sin(el)*distance,target.z+Math.cos(az)*Math.cos(el)*distance);camera.position.x=Math.max(-3.52,Math.min(3.52,camera.position.x));camera.position.y=Math.max(.3,Math.min(3.62,camera.position.y));camera.position.z=Math.max(-2.52,Math.min(4.52,camera.position.z));camera.lookAt(target);renderer.render(scene,camera);}
syncGeometry();syncCables();update();requestAnimationFrame(frame);
document.addEventListener('visibilitychange',()=>{resetGraphicsSample();last=performance.now();});
window.addEventListener('error',()=>{if(!renderer.domElement.isConnected)$('#webgl-error').hidden=false;});

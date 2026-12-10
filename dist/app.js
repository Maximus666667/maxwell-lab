import * as T from './vendor/three.module.js';
import {SoftwareRenderer} from './software-renderer.js?v=1.0.15';
import {G,M,R,L,wheels,acceleration,Motion,laserEvents,laserReflection} from './physics.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let wi=0,loss=false,power=false,armed=false,running=false,latched=true,paused=false,slow=1,economy=true,h=.4,sensorLocked=true,meterMode=0,result=null,entry=null,elapsed=0,readingState='Питание выключено',motion=new Motion(),samples=[],graphType='energy';
let latchPhase=0,latchMotion='locked';
const connected={power:true,start:true,sensor:true};
const tasks=['Измерьте время спуска с нескольких высот и определите момент инерции.','Измерьте скорость по времени отражённого сигнала и сравните потенциальную и кинетическую энергию.','Изменяйте положение датчика. Проверьте линейность зависимости h от t².','Сравните время спуска трёх колёс при одинаковом положении датчика.','Включён режим потерь. Отмечайте высоту последовательных подъёмов.'];
let statusTimeout;
function status(message) {
  const notice = $('#status');
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(() => { notice.hidden = true; }, 4200);
}
function meterText() {
  if (!power || !connected.power) return '—.———';
  if (result !== null) return result.toFixed(meterMode ? 4 : 3);
  return armed && running && meterMode === 0 ? elapsed.toFixed(3) : '0.000';
}
function update() {
  $('#pause').textContent = paused ? 'Продолжить' : 'Пауза';
  $('#slow').textContent = slow === 1 ? '1×' : '¼×';
  if (displayTexture) paintDisplay();
}
function invalidate(s){armed=false;result=null;entry=null;readingState=s;update();}
function prepare(){if(!power||!connected.power){status('Сначала включите питание прибора.');return;}if(!latched||latchMotion!=='locked'){status('Сначала поднимите колесо в верхнее положение и дождитесь фиксации.');return;}armed=true;result=null;entry=null;elapsed=0;readingState='Готов · ожидание стартового контакта';status('Прибор готов. Нажмите рычаг верхнего фиксатора.');update();}
function lift(){running=false;motion=new Motion(wi,loss);latched=false;latchMotion='closing';paused=false;invalidate('Колесо у верхнего упора · защёлки закрываются');status('Колесо поднято. Защёлки входят под концы оси.');samples=[];syncGeometry();}
function beginFall(){latched=false;latchMotion='open';running=true;paused=false;motion=new Motion(wi,loss);samples=[];elapsed=0;if(!(armed&&power&&connected.power&&connected.start)){invalidate('Нет подготовленного стартового сигнала');status('Колесо движется. Измерение не запущено.');}else {readingState='Измерение · ожидание датчика';status('Ось освобождена. Измерение началось.');}update();}
function release(){if(latchMotion==='opening'||latchMotion==='closing'){status('Дождитесь завершения движения защёлок.');return;}if(!latched){status('Колесо не закреплено. Сначала поднимите его к фиксатору.');return;}latchMotion='opening';status('Рычаг поворачивает вал и оба захвата.');}
function port(name){connected[name]=!connected[name];if(running&&armed)invalidate('Измерение прервано: изменено подключение');if(name==='power'&&!connected.power){power=false;invalidate('Питание отключено');}setPlugStateTarget(name);status((connected[name]?'Подключён':'Отключён')+' разъём «'+({power:'Питание',start:'Старт',sensor:'Датчик'}[name])+'».');syncCables();syncGeometry();update();}
function changeWheel(n){if(running){status('Остановите и поднимите колесо перед заменой.');return;}wi=n;buildWheel();spareGroups.forEach((g,k)=>g.visible=k!==wi);lift();status('Установлено: '+wheels[wi].name+'. Масса сборки и радиус оси сохранены.');}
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
  status(paused ? 'Пауза модели. Физическое время остановлено.' : 'Моделирование продолжается.');
  update();
}
const workSelect = $('#experiment');
workSelect.onchange = () => {
  const index = workSelect.selectedIndex;
  loss = index === 4;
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
roomPanel(8,8.2,0,-.009,1,-Math.PI/2,0,floorMat);const grout=new T.MeshStandardMaterial({color:0xa6aaa8,roughness:1});for(let x=-3.5;x<=3.5;x+=.5)box(.002,.001,8.0,grout,x,-.009,1);for(let z=-2.5;z<=4.5;z+=.5)box(7.9,.001,.002,grout,0,-.009,z);roomPanel(8,4,0,2,-3,0,0,wallMat);roomPanel(8,4,0,2,5,0,Math.PI,wallMat);roomPanel(8,8.2,0,4,1,Math.PI/2,0,cream);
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
roomPanel(3.8,4,4,2,-1.2,0,-Math.PI/2,wallMat);
roomPanel(.88,4,4,2,2.66,0,-Math.PI/2,wallMat);
roomPanel(1.52,1.62,4,3.19,doorCenter,0,-Math.PI/2,wallMat);
roomPanel(1.9,4,4,2,4.05,0,-Math.PI/2,wallMat);
const doorFrame=new T.MeshStandardMaterial({color:0xe1e0d8,roughness:.76});
const doorLeaf=new T.MeshStandardMaterial({color:0x9d8567,roughness:.83});
const doorRecess=new T.MeshStandardMaterial({color:0x816d59,roughness:.9});
box(.08,2.27,1.32,doorLeaf,3.94,1.135,doorCenter);
for(const z of [.75,2.17]){
 box(.15,2.41,.12,doorFrame,3.91,1.205,z); // jamb also covers the aperture edge
 box(.045,2.35,.045,doorRecess,3.82,1.175,z);
}
box(.16,.12,1.51,doorFrame,3.91,2.36,doorCenter);
box(.10,.025,1.49,metal,3.91,.018,doorCenter); // threshold
// Shallow recessed panels and solid cross rails, all flush with the same leaf.
for(const [y,hh] of [[.62,.80],[1.70,.72]]){
 box(.018,hh,1.05,doorRecess,3.889,y,doorCenter);
 box(.019,hh-.065,.99,doorLeaf,3.878,y,doorCenter);
}
for(const y of [.17,1.12,2.13])box(.022,.075,1.13,doorLeaf,3.87,y,doorCenter);
for(const y of [.42,1.15,1.88]){
 cyl(.014,.075,metal,3.822,y,.82,scene,12); // vertical hinge pin
 box(.012,.075,.030,metal,3.812,y,.85); // leaf-side plate
}
const rosette=cyl(.045,.014,metal,3.846,1.03,1.94);rosette.rotation.z=Math.PI/2;
box(.065,.022,.18,metal,3.815,1.03,1.86); // lever handle
box(.018,.045,.025,doorRecess,3.817,.90,1.94); // keyhole escutcheon
for(const z of [-3,5])box(8,.045,.045,cream,0,.10,z);
box(.045,.045,8,cream,-3.92,.10,1);
box(.045,.045,3.80,cream,3.92,.10,-1.2);
box(.045,.045,.88,cream,3.92,.10,2.66);
box(.045,.045,1.9,cream,3.92,.10,4.05);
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
roomPanel(3.5,1.3,-.3,2.05,-2.90,0,0,new T.MeshBasicMaterial({map:chalkTexture,side:T.DoubleSide}));
for(const y of [1.39,2.71])box(3.54,.025,.035,wood,-.3,y,-2.87);
for(const x of [-2.07,1.47])box(.025,1.34,.035,wood,x,2.05,-2.87);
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
box(.66,.035,.39,dark,-.28,.86,0);box(.63,.012,.36,metal,-.28,.882,0);for(const x of [-.57,.01])cyl(.012,1.085,metal,x,1.4175,0);box(.65,.025,.04,metal,-.28,1.96,0);for(const x of [-.57,.01])box(.045,.028,.055,dark,x,1.943,0);
for(const x of [-.57,.01])cyl(.025,.018,metal,x,.886,0);
const top=1.82,cx=-.28;const scaleGroup=new T.Group();scene.add(scaleGroup);box(.055,.80,.004,cream,-.63,1.47,.0095,scaleGroup);
// The graduation is drawn once as a texture: one millimetre per mark, labelled in centimetres.
const rulerCanvas=document.createElement('canvas');rulerCanvas.width=128;rulerCanvas.height=1400;const rc=rulerCanvas.getContext('2d');rc.fillStyle='#edf0e9';rc.fillRect(0,0,128,1400);rc.fillStyle='#273c40';rc.strokeStyle='#273c40';rc.lineWidth=1;
for(let mm=0;mm<=700;mm++){const y=mm*2+.5;rc.beginPath();rc.moveTo(110,Math.min(y,1399));rc.lineTo(mm%100===0?44:mm%10===0?70:93,Math.min(y,1399));rc.stroke();if(mm%100===0&&mm<700){rc.font='29px Arial';rc.textAlign='left';rc.textBaseline='middle';rc.fillText(String(mm/10),2,Math.max(16,y));}}
const rulerTexture=new T.CanvasTexture(rulerCanvas);rulerTexture.colorSpace=T.SRGBColorSpace;const rulerFace=new T.Mesh(new T.PlaneGeometry(.047,.7),new T.MeshBasicMaterial({map:rulerTexture,side:T.DoubleSide}));rulerFace.position.set(-.63,top-.35,.012);scaleGroup.add(rulerFace);
pick(scaleGroup,'Линейка · шкала 1 мм · нажмите для крупного вида',()=>focusView(new T.Vector3(-.52,1.48,.04),1.45,{az:.15,el:.05}));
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
function makeRotor(parent,index){
 const color=new T.MeshStandardMaterial({color:index===2?0x927d59:index===1?0x85958b:0xa3afb1,metalness:.48,roughness:.39});
 if(index===0){const disk=cyl(.065,.016,color,0,0,0,parent,48);disk.rotation.x=Math.PI/2;}
 else{const ring=new T.Mesh(new T.TorusGeometry(.058,index===2?.009:.004,8,48),color);parent.add(ring);const hub=cyl(.013,.018,metal,0,0,0,parent);hub.rotation.x=Math.PI/2;for(let k=0;k<8;k++){const spoke=box(.004,.105,.009,color,0,0,0,parent);spoke.rotation.z=k*Math.PI/4;}}
 const shaft=cyl(R,.23,wheelSteel,0,0,0,parent,24);shaft.rotation.x=Math.PI/2;
 // This unbroken band sits between the wheel hub and the inner winding turn.
 const stripe=cyl(R+.00006,.012,reflective,0,0,.026,parent,24);stripe.rotation.x=Math.PI/2;
 for(const z of [-.11,.11]){const end=cyl(.007,.007,clampSteel,0,0,z,parent,24);end.rotation.x=Math.PI/2;}
 // A flush painted orientation mark belongs to the wheel face (or a spoke),
 // not to the axle where the thread can cover it.
 box(.003,.010,.0008,markInk,0,.044,index===0?.0085:.005,parent);
}
function buildWheel(){while(rotor.children.length){const o=rotor.children.pop();o.geometry?.dispose();if(o.material&&!([metal,dark,wood,cream,red,reflective,wheelSteel,clampSteel,markInk].includes(o.material)))o.material.dispose();}makeRotor(rotor,wi);}

buildWheel();pick(wheelGroup,'Колесо · тяните вверх или вниз',null,'wheel');
box(.035,.045,.23,metal,cx,1.938,0);for(const z of [-.105,.105]){cyl(.006,.02,dark,cx,1.919,z);box(.012,.02,.018,dark,cx,1.93,z);}box(.035,.035,.035,metal,cx,1.925,0);
// The reflective band spans z=.020..032; the nearest winding begins at
// |z|=.040. The fibre's centreline clears the 4 mm axle and its own radius.
const coilSegments=560,coilTurns=L/(2*Math.PI*R),coilSides=7,coils=[],coilGroup=new T.Group();wheelGroup.add(coilGroup);
for(const z of [-.075,.075]){const pts=[];for(let k=0;k<=coilSegments;k++){const a=k/coilSegments*coilTurns*Math.PI*2+Math.PI/2;pts.push(new T.Vector3(Math.cos(a)*.0052,Math.sin(a)*.0052,z+(z>0?-1:1)*k/coilSegments*.035));}const c=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),coilSegments,.00045,coilSides,false),threadMat);coilGroup.add(c);coils.push(c);}
const strings=[];for(const z of [-.075,.075]){const m=cyl(.0006,.1,threadMat,cx,1.9,z,scene,7);strings.push(m);}
// One torque shaft operates both hooks. Their shelves support the end caps,
// while the common rotation withdraws the shelves before the wheel can fall.
const latch=new T.Group();scene.add(latch);
box(.16,.014,.36,dark,cx+.025,1.942,0,latch); // plate intersects the crossbeam
const pivotX=cx+.052,pivotY=1.872;
for(const z of [-.166,.166]){
 box(.028,.075,.035,metal,pivotX,1.910,z,latch); // fixed bearing bracket
 const bush=cyl(.012,.038,dark,pivotX,pivotY,z,latch,16);bush.rotation.x=Math.PI/2;
}
const releaseRotor=new T.Group();releaseRotor.position.set(pivotX,pivotY,0);latch.add(releaseRotor);
const shaft=cyl(.006,.37,metal,0,0,0,releaseRotor,12);shaft.rotation.x=Math.PI/2;
for(const sign of [-1,1]){
 const z=sign*.111;
 const collar=cyl(.011,.025,dark,0,0,z,releaseRotor,16);collar.rotation.x=Math.PI/2;
 const link=cyl(.007,.033,metal,-.012,-.002,z,releaseRotor,12);link.rotation.z=Math.PI/2; // shaft to hook
 cyl(.008,.067,metal,-.023,-.035,z,releaseRotor,12); // upper end meets collar, lower end meets shelf
 const shelf=cyl(.007,.057,metal,-.050,-.065,z,releaseRotor,12);shelf.rotation.z=Math.PI/2; // round contact under the end cap
 const pivotHead=cyl(.008,.027,metal,0,0,z,releaseRotor,12);pivotHead.rotation.x=Math.PI/2;
}
// The lever is fixed to the same shaft, with a visible pivot and two end stops.
const handleZ=.185;
const leverHub=cyl(.014,.025,dark,0,0,handleZ,releaseRotor,16);leverHub.rotation.x=Math.PI/2;
const leverArm=box(.073,.009,.014,red,-.042,0,handleZ,releaseRotor);
const grip=cyl(.009,.026,red,-.083,0,handleZ,releaseRotor,14);grip.rotation.x=Math.PI/2;
// Rotation stops are inside the right bearing block; the lever's angular
// travel is limited by latchPhase, so no unsupported external stops are drawn.
box(.025,.053,.035,dark,cx,1.916,-.034,latch); // start lead gland joins underside of mounting plate
pick(leverArm,'Рычаг фиксатора · поворот общего вала и двух захватов',release);pick(grip,'Рукоятка верхнего фиксатора · освободить ось',release);
const sensor=new T.Group();sensor.position.x=-.57;scene.add(sensor);
// The slit and both ears share the screw's clamping parameter. Only the ring
// flexes: the sensor, ruler pointer and its bracket retain their positions.
function clampGeometry(t){
 const gap=.07+.11*t,start=Math.PI/2+gap,end=start+2*Math.PI-2*gap;
 const outline=new T.Shape(),outer=.016,inner=.01225;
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
const bracketPath=new T.CatmullRomCurve3([
 new T.Vector3(.014,0,-.007),new T.Vector3(.028,0,-.007),
 new T.Vector3(.045,0,-.007),new T.Vector3(.045,0,.018),new T.Vector3(.052,0,.019)
]);
sensor.add(new T.Mesh(new T.TubeGeometry(bracketPath,20,.0045,8,false),screwSteel));
const profile=new T.Shape(),r=.003,hw=.022,hh=.015;
profile.moveTo(-hw+r,-hh);profile.lineTo(hw-r,-hh);profile.quadraticCurveTo(hw,-hh,hw,-hh+r);profile.lineTo(hw,hh-r);profile.quadraticCurveTo(hw,hh,hw-r,hh);profile.lineTo(-hw+r,hh);profile.quadraticCurveTo(-hw,hh,-hw,hh-r);profile.lineTo(-hw,-hh+r);profile.quadraticCurveTo(-hw,-hh,-hw+r,-hh);
const head=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:.024,steps:1,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:2,curveSegments:3}),sensorCoat);head.position.set(.060,0,.018);sensor.add(head);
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
let screwTravel=0,screwTarget=0,lastClampShape=0;function setSensorLock(v){sensorLocked=v;screwTarget=v?0:1;status(v?'Датчик закреплён.':'Винт ослаблен. Перетащите датчик по стойке.');}
pick(screwHandle,'Рифлёная рукоятка лазерного датчика · ослабить / затянуть',()=>setSensorLock(!sensorLocked),'screw');
pick(screw,'Регулировочный винт лазерного датчика · повернуть',()=>setSensorLock(!sensorLocked));
pick(sensor,'Датчик · нажмите для точной настройки или перетащите при ослабленном винте',openSensorSettings,'sensor');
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
const laserOrigin=.090,laserZ=.026,freeReach=.267;
const beam=cyl(.0008,1,new T.MeshBasicMaterial({color:0xc9402f}),laserOrigin+freeReach/2,0,laserZ,sensor,6);beam.rotation.z=-Math.PI/2;beam.scale.y=freeReach;
const impact=new T.Mesh(new T.SphereGeometry(.0022,8,6),new T.MeshBasicMaterial({color:0xff3c22}));sensor.add(impact);
let reflected=false;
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
function roundedPart(w,h,d,r,mat,x,y,z,parent=meter){const m=new T.Mesh(new T.ExtrudeGeometry(roundedShape(w,h,r),{depth:d,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,curveSegments:5}),mat);m.position.set(x,y,z);parent.add(m);return m;}
// The aluminium shell and its four feet occupy the original table footprint.
const shellShape=roundedShape(.39,.20,.018),shellPowerBore=new T.Path();
shellPowerBore.absarc(-.121,-.062,.00325,0,Math.PI*2,true);shellShape.holes.push(shellPowerBore);
const shell=new T.Mesh(new T.ExtrudeGeometry(shellShape,{depth:.19,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,curveSegments:5}),caseMetal);
shell.position.set(0,.025,-.095);meter.add(shell);
for(const x of [-.152,.152])for(const z of [-.066,.066]){const foot=cyl(.015,.034,rubber,x,-.094,z,meter,20);}
const frontTrimShape=roundedShape(.375,.188,.015),trimDcHole=new T.Path();
trimDcHole.absarc(-.121,-.062,.0063,0,Math.PI*2,true);frontTrimShape.holes.push(trimDcHole);
const frontTrim=new T.Mesh(new T.ExtrudeGeometry(frontTrimShape,{depth:.003,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,curveSegments:5}),caseEdge);
frontTrim.position.set(0,.025,.097);meter.add(frontTrim);
const panelShape=roundedShape(.358,.174,.010);
const powerAperture=new T.Path();powerAperture.absarc(-.130,-.018,.0126,0,Math.PI*2,true);
panelShape.holes.push(powerAperture);
const dcAperture=new T.Path();dcAperture.absarc(-.121,-.062,.0063,0,Math.PI*2,true);
panelShape.holes.push(dcAperture);
const panelFace=new T.Mesh(new T.ExtrudeGeometry(panelShape,{depth:.002,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,curveSegments:5}),panelBlack);
panelFace.position.set(0,.025,.102);meter.add(panelFace);
roundedPart(.369,.182,.002,.013,caseEdge,0,.025,-.103);
// Rear ventilation is recessed into the rear plate; the top and sides stay smooth.
for(const y of [.060,.026,-.008])for(let i=0;i<22;i++)roundedPart(.0037,.024,.0007,.0018,ventBlack,-.122+i*.0116,y,-.106);
function panelScrew(x,y,z,back=false){const head=cyl(.004,.0017,plugMetal,x,y,z,meter,12);head.rotation.x=Math.PI/2;box(.004,.00055,.0007,ventBlack,x,y,z+(back?-.0015:.0015),meter);box(.00055,.004,.0007,ventBlack,x,y,z+(back?-.0015:.0015),meter);}
for(const x of [-.170,.170])for(const y of [-.050,.100]){panelScrew(x,y,.108);panelScrew(x,y,-.107,true);}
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
pick(displayFrame,'Дисплей секундомера · нажмите для крупного вида',()=>viewMeter());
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
 pick(assembly,caption,action);
 const motion={assembly,target:0,velocity:0};assembly.userData.buttonMotion=motion;buttonMotions.push(motion);
 return assembly;
}
faceText('СЕТЬ',.039,.010,-.130,.031,.111,33);
const powerSeat=new T.Mesh(new T.TorusGeometry(.0118,.0007,8,32),rubber);
powerSeat.position.set(-.130,.007,.1052);meter.add(powerSeat);
const powerRecess=cyl(.0125,.0005,rubber,-.130,.007,.1017,meter,28);powerRecess.rotation.x=Math.PI/2;
const powerCap=new T.Group();powerCap.position.set(-.130,.007,0);meter.add(powerCap);
const powerButton=cyl(.011,.008,new T.MeshStandardMaterial({color:0xc83022,metalness:.28,roughness:.43}),0,0,.105,powerCap,24);powerButton.rotation.x=Math.PI/2;
pick(powerCap,'Питание прибора',togglePower);
const powerLockedZ=-.0036,powerBottomZ=-.0067;
let powerPressTarget=0,powerVisualState=power,powerPhase='idle',powerPhaseTime=0,powerPhaseStart=0;
const powerInk=new T.MeshBasicMaterial({color:0xf4f5ef});
const powerArc=[];for(let i=0;i<=18;i++){const a=Math.PI*(2/3+5*i/54);powerArc.push(new T.Vector3(.0058*Math.cos(a),.0058*Math.sin(a),.1095));}
powerCap.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(powerArc),18,.00055,4,false),powerInk));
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
 const seat=cyl(.0042,.0012,rubber,.082,y,.105,meter,16);seat.rotation.x=Math.PI/2;
 const lamp=cyl(.0028,.0007,dimGreen,.082,y,.10555,meter,16);lamp.rotation.x=Math.PI/2;modeLamps.push(lamp);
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
  socket=new T.Mesh(new T.ExtrudeGeometry(dcShape,{depth:.00135,bevelEnabled:true,bevelSize:.00028,bevelThickness:.00025,bevelSegments:3,curveSegments:48}),housingMat);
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
  const mounting=cyl(.013,.006,rubber,x,y,.106,meter,24);mounting.rotation.x=Math.PI/2;
  const well=cyl(.0088,.001,ventBlack,x,y,.1085,meter,24);well.rotation.x=Math.PI/2;
  socket=new T.Mesh(new T.TorusGeometry(.010,.002,8,28),[socketBlack,plastic,caseEdge][index]);socket.position.set(x,y,.110);meter.add(socket);
  const sleeve=new T.Mesh(new T.TorusGeometry(.0058,.0008,6,24),plugMetal);sleeve.position.set(x,y,.1105);meter.add(sleeve);
  const contact=new T.Mesh(new T.RingGeometry(.0035,.0044,20),socketContact);contact.position.set(x,y,.1096);meter.add(contact);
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
  const mouth=new T.Mesh(new T.TorusGeometry(.00260,.00024,8,40),rubber);
  mouth.position.z=-.02265;plug.add(mouth);
  const neck=cyl(.0035,.007,plastic,0,0,-.0045,plug,20);neck.rotation.x=Math.PI/2;
  roundedPart(.014,.013,.0195,.004,plastic,0,0,-.005,plug);
  for(let j=0;j<7;j++)roundedPart(.0145+j*.00056,.013+j*.00042,.00135,.004,plastic,0,0,-.004+j*.0027,plug);
  roundedPart(.020,.016,.016,.003,plastic,0,0,.0135,plug);
  const polarity=faceText('−   +',.014,.005,0,.0093,.0215,28,'#25282b','#9ca29d',plug);
  polarity.rotation.x=-Math.PI/2;
  const flexCore=new T.Mesh(new T.CylinderGeometry(.0037,.006,.019,20),plastic);
  flexCore.rotation.x=Math.PI/2;flexCore.position.z=.0405;plug.add(flexCore);
  for(let j=0;j<6;j++){
   const relief=cyl(.0064-j*.00048,.0018,plastic,0,0,.031+j*.00345,plug,20);
   relief.rotation.x=Math.PI/2;
  }
 }else{
  const pin=cyl(.0032,.031,plugMetal,0,0,-.016,plug,16);pin.rotation.x=Math.PI/2;
  const collar=cyl(.006,.007,plugMetal,0,0,-.001,plug,18);collar.rotation.x=Math.PI/2;
  const neck=cyl(.007,.015,plastic,0,0,.009,plug,16);neck.rotation.x=Math.PI/2;
  roundedPart(.020,.015,.022,.003,plastic,0,0,.012,plug);
  for(let j=0;j<4;j++)box(.014,.0007,.0009,rubber,0,.0082,.016+j*.004,plug);
  for(let j=0;j<3;j++){const relief=cyl(.007-j*.0007,.002,plastic,0,0,.038+j*.004,plug,16);relief.rotation.x=Math.PI/2;}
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
 pick(socket,'Гнездо '+name+' · поднесите соответствующий штекер',()=>{if(!connected[name])status('Поднесите к гнезду соответствующий штекер.');});
 pick(plug,'Штекер '+name+' · потяните и вставьте в гнездо',()=>port(name),'plug');plug.userData.portName=name;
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
for(const x of [-.058,.058])for(const z of [-.043,.043])cyl(.005,.005,supplyRubber,x,-.0285,z,powerBlock,18);
// The paired shallow vent recesses and four screw heads occupy the upper lid.
for(const x of [-.039,.039])for(let j=0;j<5;j++){
 const slot=new T.Mesh(new T.ExtrudeGeometry(roundedShape(.027,.0015,.0007),{depth:.00025,bevelEnabled:false,curveSegments:8}),supplySeam);
 slot.rotation.x=-Math.PI/2;slot.position.set(x,.0261,-.029+j*.0055);powerBlock.add(slot);
}
for(const x of [-.062,.062])for(const z of [-.043,.043]){
 cyl(.0033,.0005,supplyScrew,x,.026,z,powerBlock,16);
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
const ledSeat=cyl(.0031,.00055,supplyRubber,.031,-.0045+supplyPanelLift,.056,supplyBadge,20);ledSeat.rotation.x=Math.PI/2;
const ledGlowCanvas=document.createElement('canvas');ledGlowCanvas.width=128;ledGlowCanvas.height=128;
const ledGlowCtx=ledGlowCanvas.getContext('2d');
const ledGradient=ledGlowCtx.createRadialGradient(64,64,9,64,64,64);
ledGradient.addColorStop(0,'rgba(117,255,89,.38)');ledGradient.addColorStop(.42,'rgba(77,244,67,.17)');ledGradient.addColorStop(1,'rgba(77,244,67,0)');
ledGlowCtx.fillStyle=ledGradient;ledGlowCtx.fillRect(0,0,128,128);
const ledGlow=new T.Mesh(new T.PlaneGeometry(.014,.014),new T.MeshBasicMaterial({map:new T.CanvasTexture(ledGlowCanvas),transparent:true,depthWrite:false,side:T.DoubleSide}));
ledGlow.position.set(.031,-.0045+supplyPanelLift,.05632);supplyBadge.add(ledGlow);
const powerSupplyLed=cyl(.0022,.00065,new T.MeshBasicMaterial({color:0x76ff5d}),.031,-.0045+supplyPanelLift,.0564,supplyBadge,20);powerSupplyLed.rotation.x=Math.PI/2;
// Side gland and tapered ribbed strain relief overlap the existing black cable.
const gland=cyl(.006,.0038,supplyRubber,.073,-.006,0,powerBlock,18);gland.rotation.z=-Math.PI/2;
const boot=new T.Mesh(new T.CylinderGeometry(.0027,.0037,.031,18),supplyRubber);
boot.rotation.z=-Math.PI/2;boot.position.set(.088,-.006,0);powerBlock.add(boot);
for(let j=0;j<6;j++){
 const rib=cyl(.0063-j*.0005,.0014,supplyRubber,.077+j*.004,-.006,0,powerBlock,18);
 rib.rotation.z=-Math.PI/2;
}
// Fixed 230 V lead: the rear IEC C7 moulding and wall plug stay inserted.
const mainsPlastic=new T.MeshStandardMaterial({color:0x17191a,roughness:.88});
const mainsCableMat=new T.MeshStandardMaterial({color:0x202224,roughness:.82});
const mainsMetal=new T.MeshStandardMaterial({color:0x515455,metalness:.35,roughness:.62});
const iec=new T.Group();iec.position.set(.855,.864,-.303);iec.rotation.y=Math.PI;scene.add(iec);
roundedPart(.038,.024,.002,.003,mainsPlastic,0,0,0,iec);
for(const x of [-.016,.016]){
 const screw=cyl(.0016,.0006,mainsMetal,x,0,.0024,iec,12);screw.rotation.x=Math.PI/2;
 box(.0018,.00025,.00025,supplySeam,x,0,.0029,iec);
}
roundedPart(.028,.017,.022,.005,mainsPlastic,0,0,.002,iec);
for(let j=0;j<7;j++)box(.016,.0005,.001,mainsPlastic,0,.0092,.005+j*.0021,iec);
const iecBoot=new T.Mesh(new T.CylinderGeometry(.0036,.0065,.023,20),mainsPlastic);
iecBoot.rotation.x=Math.PI/2;iecBoot.position.z=.035;iec.add(iecBoot);
for(let j=0;j<5;j++){
 const rib=cyl(.0067-j*.00057,.0015,mainsPlastic,0,0,.027+j*.004,iec,20);
 rib.rotation.x=Math.PI/2;
}
const mainsPlug=new T.Group();mainsPlug.position.set(3.994,.67,-.72);mainsPlug.rotation.y=-Math.PI/2;scene.add(mainsPlug);
const plugNose=cyl(.018,.012,mainsPlastic,0,0,.037,mainsPlug,32);plugNose.rotation.x=Math.PI/2;
roundedPart(.031,.024,.036,.008,mainsPlastic,0,0,.042,mainsPlug);
for(let j=0;j<5;j++)box(.014,.0005,.001,mainsPlastic,0,.0125,.049+j*.0038,mainsPlug);
const mainsPlugBoot=new T.Mesh(new T.CylinderGeometry(.0037,.0065,.021,20),mainsPlastic);
mainsPlugBoot.rotation.x=Math.PI/2;mainsPlugBoot.position.z=.087;mainsPlug.add(mainsPlugBoot);
for(let j=0;j<4;j++){
 const rib=cyl(.0065-j*.00065,.0014,mainsPlastic,0,0,.078+j*.004,mainsPlug,20);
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
     new T.Vector3(cx+.030,1.917,-.063),
     new T.Vector3(cx+.009,1.916,-.061),
     new T.Vector3(cx,1.916,-.0505),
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
     new T.Vector3(jack.x,jack.y+.065,-.054),
     new T.Vector3(jack.x,jack.y+.019,-.041),
     new T.Vector3(jack.x,jack.y,-.014),
     jack,
    );
   }
  }
  const curve=new T.CatmullRomCurve3(pts,false,'centripetal');
  // Keep the complete DC lead above the tabletop, including spline overshoot.
  const cableCurve=name==='power'?new class extends T.Curve{
   getPoint(t,target=new T.Vector3()){
    curve.getPoint(t,target);
    target.y=Math.max(target.y,.8465); // table top .8425 + cable radius .0025 + clearance
    return target;
   }
  }():curve;
  const mesh=new T.Mesh(new T.TubeGeometry(cableCurve,name==='power'?240:150,.0025,name==='power'?8:6,false),wireMaterials[i]);scene.add(mesh);cableMeshes[name]=mesh;
 }
}
for(const y of [1.12,1.78])box(.07,.012,.025,metal,-.60,y,.005);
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
pick(plate,'Паспорт · характеристики установки',()=>openHelp('Паспорт'));
const spareGroups=[];
for(let k=0;k<3;k++){
 const stand=new T.Group();stand.position.set(.27+k*.17,.945,-.185);scene.add(stand);
 box(.14,.014,.30,dark,0,-.096,0,stand);
 for(const z of [-.105,.105]){box(.025,.075,.025,metal,0,-.055,z,stand);box(.032,.013,.030,dark,0,-.011,z,stand);}
 const spare=new T.Group();stand.add(spare);makeRotor(spare,k);spare.visible=k!==wi;
 spareGroups.push(spare);pick(spare,['Запасной диск','Колесо со спицами','Колесо с ободом'][k]+' · перетащите к верхнему креплению',()=>changeWheel(k),'spare');spare.userData.spareIndex=k;
}
function syncGeometry(){wheelGroup.position.y=top-motion.x;for(const c of coils)c.geometry.setDrawRange(0,Math.floor((L-motion.x)/L*coilSegments)*coilSides*6);rotor.rotation.z=-motion.angle;releaseRotor.rotation.z=.85*latchPhase;sensor.position.y=top-h;reflected=laserReflection(motion.x,h);beam.visible=power&&connected.power&&connected.sensor;const reach=reflected?(cx-sensor.position.x-Math.sqrt(Math.max(0,R*R-(motion.x-h)**2))-laserOrigin):freeReach;beam.scale.y=reach;beam.position.x=laserOrigin+reach/2;impact.visible=beam.visible&&reflected;impact.position.set(laserOrigin+reach,0,laserZ);indicator.material.color.setHex(impact.visible?0xff3c22:0x623a35);for(const m of strings){const tangentY=wheelGroup.position.y+.0052;const len=Math.max(.005,1.948-tangentY);m.scale.y=len/.1;m.position.y=(1.948+tangentY)/2;}}
function viewMeter(){focusView(new T.Vector3(.46,.94,.12),.78,{az:.08,el:.15});}
$('#home').onclick=()=>focusView(initialView.target,initialView.distance,initialView);$('#closeup').onclick=viewMeter;$('#quality').onclick=()=>{economy=!economy;renderer.setPixelRatio(economy?1:Math.min(devicePixelRatio,1.5));$('#quality').textContent=economy?'Экономный режим':'Высокое качество';};
const ray=new T.Raycaster(),pointer=new T.Vector2();let drag=null,prev={x:0,y:0},hover=null,down=null;
function hit(e){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(interactive,true);if(!hits.length)return null;let o=hits[0].object;while(o&&!o.userData.label)o=o.parent;return o;}
function hitPlane(e,y,out){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);if(!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),out))out.copy(ray.ray.at(1,out));return out;}
function pointerRay(e){
 const r=renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
 ray.setFromCamera(pointer,camera);
 return ray.ray;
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
renderer.domElement.onpointerdown=e=>{if(e.button!==0&&e.button!==1&&e.button!==2)return;cameraFlight=null;const o=e.button===0?hit(e):null;if(o===powerCap)powerPressTarget=power?powerBottomZ:-.00045;if(o?.userData.buttonMotion){const m=o.userData.buttonMotion;m.target=-.0013;m.assembly.position.z=Math.min(m.assembly.position.z,-.00035);}down={x:e.clientX,y:e.clientY,o};prev={x:e.clientX,y:e.clientY};if(e.button===1){drag='pan';}else if(e.button===2||!o){drag='camera';}else if(o.userData.drag){drag=o.userData.drag;if(drag==='screw')down.screwStart=screwTarget;if(drag==='plug'){
 const name=o.userData.portName,world=plugObjects[name].getWorldPosition(new T.Vector3());
 camera.updateMatrixWorld();const normal=camera.getWorldDirection(new T.Vector3());
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,world),at=new T.Vector3();
 pointerRay(e).intersectPlane(plane,at);
 const bounds=renderer.domElement.getBoundingClientRect(),screen=world.clone().project(camera);
 plugDrag={name,plane,offset:world.clone().sub(at),screenOffsetX:bounds.left+(screen.x+1)*bounds.width/2-e.clientX,screenOffsetY:bounds.top+(1-screen.y)*bounds.height/2-e.clientY,active:false,originConnected:connected[name],leftSocket:false,dock:false,desired:plugObjects[name].position.clone()};
 }if(drag==='spare')spareDrag={object:o,index:o.userData.spareIndex,active:false};if(drag==='sensor'&&sensorLocked){status('Сначала ослабьте винт датчика.');drag=null;}if(drag==='wheel'){running=false;latched=false;latchPhase=1;latchMotion='open';motion.v=0;invalidate('Ручное перемещение · измерение прервано');syncGeometry();}}renderer.domElement.setPointerCapture(e.pointerId);};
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
  if(spareDrag.active){const point=new T.Vector3();hitPlane(e,.945,point);spareDrag.object.position.copy(spareDrag.object.parent.worldToLocal(point));}
 }else if(drag){
  const factor=2*distance*Math.tan(camera.fov*Math.PI/360)/renderer.domElement.clientHeight;
  if(drag==='wheel'){motion.x=Math.max(0,Math.min(L,motion.x+dy*factor));motion.angle=motion.x/R;syncGeometry();}
  if(drag==='sensor'){setH(h+dy*factor);syncCables();}
 }else{
  hover=hit(e);const tip=$('#tooltip');
  if(hover){const r=$('.scene-area').getBoundingClientRect();tip.style.display='block';tip.style.left=Math.max(4,Math.min(e.clientX-r.left+12,r.width-260))+'px';tip.style.top=e.clientY-r.top+18+'px';tip.textContent=hover.userData.label;renderer.domElement.style.cursor=hover.userData.drag?'grab':'pointer';}
  else{tip.style.display='none';renderer.domElement.style.cursor='default';}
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
   status('Штекер оставлен на столе. Подведите его к соответствующему гнезду.');}
  plugDrag=null;
 }
 if(drag==='spare'&&spareDrag){const {object,index,active}=spareDrag;if(active){const point=new T.Vector3();hitPlane(e,top,point);if(point.distanceTo(new T.Vector3(cx,top,0))<.25)changeWheel(index);else status('Поднесите ось к верхнему креплению.');object.position.set(0,0,0);}else changeWheel(index);spareDrag=null;}
 if(drag==='wheel'){if(motion.x<.012){lift();}else{running=true;motion.t=0;motion.v=0;samples=[];status('Свободное движение после ручного отпускания. Для измерения запустите из фиксатора.');}}
 if(drag==='screw'&&down){if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)down.o?.userData.action?.();else status(sensorLocked?'Датчик закреплён.':'Винт ослаблен. Перетащите датчик по стойке.');}
 else if((!drag||drag==='sensor')&&down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)down.o?.userData.action?.();
 drag=null;down=null;
};
renderer.domElement.onpointercancel=e=>{powerPressTarget=power?powerLockedZ:0;for(const m of buttonMotions)m.target=0;if(plugDrag?.active){const name=plugDrag.name;plugRests[name].copy(restingPlugPosition(e,name,plugObjects[name].position));
 if(plugDrag.pulling){plugPhases[name]='withdraw';plugTargets[name].set(plugObjects[name].position.x,plugObjects[name].position.y,.153);}
 else{plugPhases[name]=null;plugTargets[name].copy(plugRests[name]);}}
 drag=null;plugDrag=null;down=null;};
renderer.domElement.addEventListener('pointerleave',()=>{$('#tooltip').style.display='none';});
renderer.domElement.onwheel=e=>{e.preventDefault();cameraFlight=null;distance=Math.max(.35,Math.min(8,distance*Math.exp(e.deltaY*.001)));};
renderer.domElement.ondblclick=e=>{if(hit(e))return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(scene.children,true);const h=hits.find(v=>v.object.isMesh&&v.distance<12);if(h)focusView(h.point,Math.max(.45,Math.min(distance,1.2)));};
const help={
'Начало':`<h3>Один опыт — шесть действий</h3><ol><li>Проверьте три подключения прибора. Вставленные штекеры видны на передней панели МЛ-01. Для подключения поднесите штекер к соответствующему гнезду.</li><li>Включите питание. Поднимите колесо к верхнему фиксатору.</li><li>Ослабьте винт датчика, переместите его вдоль стойки и затяните винт. Измерьте путь по линейке.</li><li>Нажмите «ГОТОВ» на МЛ-01. Отсчёт ещё не идёт.</li><li>Нажмите красный рычаг фиксатора. Освобождение запускает движение и сигнал «Старт».</li><li>Перепишите время с дисплея в тетрадь. Поднимите колесо для следующего опыта.</li></ol><p>На компьютере: ЛКМ — детали; ЛКМ по пустому месту — вращение; СКМ — перемещение вида; колёсико — масштаб; двойной щелчок по неинтерактивному объекту — фокусировка. На сенсорном экране: перетаскивание пустого места вращает камеру; кнопки крупного вида помогают рассмотреть прибор. Пользуйтесь кнопками и разъёмами МЛ-01 в сцене. Чтобы лучше рассмотреть прибор, откройте «Вид → Прибор крупно».</p><p>Для нового опыта перетащите колесо к верхнему фиксатору и дождитесь, пока захваты закроются. Вне верхнего положения отпускание мыши освобождает колесо; фиксатор там отсутствует.</p>`,
'Теория':`<h3>Две нити, поступательное движение и вращение</h3><p>Для каждой нити натяжение равно T. Масса m и момент инерции I относятся к колесу вместе с осью. При отсутствии проскальзывания v = rω и a = rα.</p><div class="formula">mg − 2T = ma &nbsp; · &nbsp; 2Tr = Iα</div><div class="formula">a = g / (1 + I / mr²)</div><p>Для первого спуска из состояния покоя: h = at²/2. Отсюда:</p><div class="formula">I = mr² (gt² / 2h − 1)</div><p>При выбранном нуле потенциальной энергии внизу Eₚ = mg(L − x), Eₖ = mv²/2 + Iω²/2. В идеальном режиме полная энергия постоянна.</p><p>Момент инерции зависит от распределения массы: I = ∫ρ² dm. Чем дальше масса от оси, тем больше I. У одинаковых по массе колёс с одним радиусом оси большее I означает меньшее ускорение.</p><h3>Разворот</h3><p>При полном разматывании нитей поступательная скорость меняет направление, нити наматываются с другой стороны. Направление вращения непосредственно при нижнем развороте сохраняется. У верхней точки колесо замедляется до нуля и начинает очередной спуск.</p>`,
'Работы':`<h3>01. Определение момента инерции</h3><p>Идеальный режим, время спуска. Выберите не менее пяти положений датчика. Для каждого измерьте h и t. Рассчитайте a и I. Повторите один опыт несколько раз, сравните показания. Предлагаемая таблица: № | h, м | t, с | a, м/с² | I, кг·м². Число измерений — рекомендация, а не требование отсутствующей методички по этой установке.</p><h3>02. Сохранение энергии</h3><p>Переключите прибор на время прохождения луча. Ось диаметром d = 8,00 мм пересекает луч. Измеряется Δt между появлением и исчезновением отражённого сигнала. Средняя скорость v̄ = d/Δt равна мгновенной скорости в середине этого временного интервала при постоянном ускорении. Для идеального спуска xₘ = h − aΔt²/8. Используйте I, определённый в работе 01, чтобы рассчитать энергии. Сравните их сумму с mgL с учётом погрешностей. Приближение xₘ ≈ h допустимо только при пренебрежимо малой поправке. Графики программы показывают расчётную модель.</p><h3>03. Равноускоренное движение</h3><p>Запишите время первого спуска при разных h. Постройте h(t²): идеальная зависимость — прямая, её наклон a/2. Дополнительно постройте h(t).</p><h3>04. Распределение массы</h3><p>Сравните три колеса при одинаковом h. Общая масса, внешний радиус и радиус оси одинаковы. По времени определите I каждого колеса и объясните различия.</p><h3>05. Потери энергии</h3><p>Выберите режим с потерями. Наблюдайте последовательные верхние точки. Замедление и пауза помогают увидеть верхние точки. Если отсчёт по шкале равен xₙ, высота над нижней точкой Hₙ = L − xₙ. В верхней точке Eₙ = mgHₙ. Потеря за цикл ΔE = mg(Hₙ − Hₙ₊₁). Идеальную формулу определения I к этому режиму без поправок не применяйте.</p>`,
'Паспорт':`<table><tr><th>Параметр</th><th>Значение</th></tr><tr><td>Масса сборки каждого колеса</td><td>(0,4000 ± 0,0005) кг</td></tr><tr><td>Эффективный радиус наматывания</td><td>(4,000 ± 0,005) мм</td></tr><tr><td>Диаметр измерительной части оси</td><td>(8,00 ± 0,01) мм</td></tr><tr><td>Внешний радиус</td><td>65 мм</td></tr><tr><td>Ход центра оси</td><td>650 мм</td></tr><tr><td>Ускорение свободного падения модели</td><td>9,81 м/с² — заданная константа</td></tr><tr><td>Линейка</td><td>0–700 мм; деление 1 мм; погрешность отсчёта ±0,5 мм</td></tr><tr><td>Секундомер МЛ–01</td><td>0–999,999 с; шаг 0,001 с</td></tr><tr><td>Режим прохождения луча</td><td>0–99,9999 с; шаг 0,0001 с</td></tr></table><p>По правилу данного пособия приборную погрешность цифрового отсчёта принимаем равной единице младшего разряда. Все характеристики — паспорт виртуальной установки, не характеристики конкретного серийного прибора.</p><p>Ноль шкалы пути совпадает с исходной высотой центра оси. Луч и указатель датчика находятся на отметке h. При движении вниз отражение появляется при пути центра h − r, центр оси проходит уровень луча при пути h, а отражение исчезает при h + r. Секундомер времени спуска фиксирует событие в центре; режим прохождения луча измеряет интервал для пути 2r = 8 мм.</p><details><summary>Теоретические моменты инерции для проверки</summary><p>Диск: 0,000840; спицы: 0,001180; обод: 0,001520 кг·м². Значения включают ось; визуальные формы — схематические представления распределения массы.</p></details>`,
'Погрешности':`<h3>Обработка в тетради</h3><p>Для независимых неопределённостей используйте распространение по частным производным:</p><div class="formula">δI² = (Iδm/m)² + (2Iδr/r)² + (mr²gtδt/h)² + (mr²gt²δh/2h²)²</div><p>Здесь g задано точно. Если в вашей работе g имеет погрешность, добавляется (mr²t²δg/2h)². Формула предполагает независимые вклады; интерпретацию доверительной вероятности согласуйте с преподавателем. При разности двух отсчётов высоты учитываются оба отсчёта.</p><p>Повторения идеального опыта могут дать одинаковый результат. Случайный шум специально не добавляется, но разрешение приборов остаётся конечным. Нельзя объявлять нулевую общую погрешность только потому, что нет разброса повторений.</p><p>По общему пособию: сначала округлите погрешность до одной значащей цифры, затем результат — до того же разряда. В таблицах и на осях укажите единицы СИ. Доверительная вероятность 90% и пять повторений в работе Обербека относятся именно к той работе.</p>`,
'Модель':`<h3>Границы применимости</h3><p>Нити невесомы, нерастяжимы, не проскальзывают; эффективный радиус наматывания постоянен. Равенство натяжений удерживает ось горизонтально. Внешние размеры визуальных деталей упрощены ради быстродействия; нитяная намотка изображается схематично.</p><p>Идеальная модель использует точные участки равноускоренного движения. Нижний разворот представлен мгновенной сменой вертикальной скорости с сохранением энергии. Это предельное приближение: краткий реальный процесс деформации нитей не моделируется. График скорости в этой точке имеет скачок; ускорение разворота не описывается постоянным a.</p><p>Режим потерь: постоянное обобщённое сопротивление F = 0,02mg против движения и коэффициент восстановления вертикальной скорости e = 0,90 при нижнем развороте; вращение связано с движением. Потери сосредоточены в этих двух механизмах. Когда остаточная высота меньше 0,5 мм, движение считается остановившимся. Это учебная модель, не калибровка реальной установки.</p><p>Пауза и замедление управляют физическим временем. При скрытой вкладке симуляция приостанавливается. Изменение колеса или режима начинает новый опыт. Перемещение датчика, отключение кабеля и ручной захват во время отсчёта делают измерение недействительным.</p>`,
'Помощь':`<h3>Почему не работает?</h3><ul><li>Дисплей выключен: подключите питание и нажмите кнопку питания.</li><li>Колесо движется, таймер не запущен: проверьте вход «Старт», закрепите колесо и нажмите «ГОТОВ» до освобождения.</li><li>Таймер не остановился: проверьте подключение датчика. Повторные пересечения после нижнего разворота не завершают измерение первого спуска.</li><li>Датчик не перемещается: ослабьте его винт или откройте настройку датчика.</li><li>Смена колеса недоступна: сначала поднимите и закрепите текущее колесо.</li><li>Движение остановлено: снимите паузу. При больших потерях колесо останавливается естественно.</li></ul><p>«Общий вид» возвращает камеру, «Прибор крупно» приближает дисплей. Экономный режим ограничивает разрешение и частоту кадров до 30 в секунду.</p>`,
'О программе':`<h3>Виртуальная лаборатория «Маятник Максвелла»</h3><p>Версия 1.0.13. Учебная модель для самостоятельных измерений и расчётов в тетради.</p><p><b>Создатели и учебное заведение:</b> сведения будут добавлены позднее.</p><h3>Источники</h3><p>«Механика и термодинамика», методическое пособие НГТУ, предоставленное пользователем: введение В3–В7, лабораторная работа №3 (маятник Обербека). Собственное описание проекта «Маятник Максвелла».</p><p><a href="https://www.3bscientific.com/us/maxwell-s-wheel-1000790-u8408305-3b-scientific,p_576_1993.html" target="_blank" rel="noopener">3B Scientific: принцип действия маятника Максвелла</a>. Собственная конструкция, не цифровая копия серийного прибора.</p><p>Портреты на стене: Джеймс Клерк Максвелл (изображение из предоставленного референса) и <a href="https://commons.wikimedia.org/wiki/File:GodfreyKneller-IsaacNewton-1689.jpg" target="_blank" rel="noopener">Исаак Ньютон, живописный портрет по Готфриду Кнеллеру, 1689</a>. Портрет Ньютона предоставлен Wikimedia Commons как общественное достояние.</p><p>Меловая надпись: шрифт Caveat, <a href="fonts/Caveat-OFL.txt">лицензия SIL OFL</a>. Графика: Three.js, MIT, <a href="vendor/LICENSE.txt">лицензия</a>. Геометрия создана программно. Изображения и шрифт включены в проект; внешние сервисы для работы лаборатории не нужны.</p>`};
function openHelp(tab='Начало'){$('#dialog-title').textContent='Справочник';$('#help-nav').hidden=false;$('#help-nav').innerHTML=Object.keys(help).map(k=>`<button class="${k===tab?'selected':''}" data-help="${k}">${k}</button>`).join('');$('#dialog-content').innerHTML=help[tab];$$('[data-help]').forEach(b=>b.onclick=()=>openHelp(b.dataset.help));if(!$('#dialog').open)$('#dialog').showModal();}
$('#help').onclick=()=>openHelp();$('#about').onclick=()=>openHelp('О программе');$('#close-dialog').onclick=()=>$('#dialog').close();
function openSensorSettings(){$('#dialog-title').textContent='Лазерный датчик';$('#help-nav').hidden=true;$('#dialog-content').innerHTML=`<p>Ползунок повторяет перемещение датчика по стойке. Ослабьте винт перед настройкой и закрепите датчик перед опытом.</p><button id="lock">${sensorLocked?'Ослабить винт':'Затянуть винт'}</button><div id="sensor-controls"><span>6 см</span><input aria-label="Положение датчика" id="height" type="range" min="60" max="610" step="1" value="${h*1000}" ${sensorLocked?'disabled':''}><span>61 см</span></div><p>Отсчёт: <b id="height-reading">${(h*100).toFixed(1)} см</b>. Цена деления — 1 мм.</p><p>На сцене датчик также можно перетаскивать мышкой. Для считывания шкалы нажмите на линейку.</p>`;$('#lock').onclick=()=>{setSensorLock(!sensorLocked);$('#height').disabled=sensorLocked;$('#lock').textContent=sensorLocked?'Ослабить винт':'Затянуть винт';};$('#height').oninput=e=>{setH(+e.target.value/1000);syncCables();$('#height-reading').textContent=(h*100).toFixed(1)+' см';};$('#dialog').showModal();}
function openGraphs(){$('#dialog-title').textContent='Движение и энергия';$('#help-nav').hidden=true;$('#dialog-content').innerHTML=`<p>Расчётные значения модели. Эти графики не заменяют измерения прибором и расчёты в тетради.</p><div class="chart-controls"><select id="graph-type"><option value="energy">Энергия</option><option value="x">Координата</option><option value="v">Скорость</option></select><button id="graph-pause">Пауза / продолжить</button></div><canvas id="chart"></canvas><div id="readouts" class="readouts"></div><p id="legend">Зелёный — потенциальная · охра — кинетическая · серый — полная</p><p>График показывает до 90 с последнего движения. Начало координаты x — верхнее положение, положительное направление — вниз. Ноль потенциальной энергии — внизу.</p>`;$('#graph-type').value=graphType;$('#graph-type').onchange=e=>{graphType=e.target.value;drawGraph();};$('#graph-pause').onclick=togglePause;if(!$('#dialog').open)$('#dialog').showModal();drawGraph();}
$('#assignment').onclick = () => {
  const index = workSelect.selectedIndex;
  $('#dialog-title').textContent = workSelect.selectedOptions[0].textContent;
  $('#help-nav').hidden = true;
  $('#dialog-content').innerHTML = `<p>${tasks[index]}</p><div class="assignment-actions"><button id="graphs">Графики</button><button id="loss" aria-pressed="${loss}">Потери: ${loss ? 'вкл.' : 'выкл.'}</button></div>`;
  $('#graphs').onclick = openGraphs;
  $('#loss').onclick = event => {
    loss = !loss;
    lift();
    event.currentTarget.textContent = 'Потери: ' + (loss ? 'вкл.' : 'выкл.');
    event.currentTarget.setAttribute('aria-pressed',String(loss));
  };
  $('#dialog').showModal();
};
function drawGraph(){const c=$('#chart');if(!c)return;const w=c.clientWidth||700;c.width=w*1.5;c.height=435;const ctx=c.getContext('2d');ctx.scale(1.5,1.5);const height=290,pad=48;ctx.clearRect(0,0,w,height);const series=graphType==='energy'?[{key:'ep',color:'#3f7962'},{key:'ek',color:'#b38d3d'},{key:'e',color:'#8a9186'}]:[{key:graphType,color:'#3f7962'}];const arr=samples.length?samples:[{t:0,x:motion.x,v:motion.v,ep:M*G*(L-motion.x),ek:0,e:M*G*L}];let lo=graphType==='v'?-.6:0,hi=graphType==='energy'?M*G*L*1.08:graphType==='x'?L:.6;const t0=Math.max(0,arr.at(-1).t-90),t1=Math.max(t0+5,arr.at(-1).t);ctx.font='10px "Golos Text", Arial';ctx.fillStyle='#758473';for(let i=0;i<=5;i++){let y=20+(height-pad-20)*i/5;ctx.strokeStyle='#dbe3d4';ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(w-15,y);ctx.stroke();ctx.fillText((hi-(hi-lo)*i/5).toFixed(2),5,y+3);ctx.fillText((t0+(t1-t0)*i/5).toFixed(1),pad+(w-pad-20)*i/5,height-20);}ctx.fillText(graphType==='energy'?'E, Дж':graphType==='x'?'x, м':'v, м/с',6,12);ctx.fillText('t, с',w-28,height-4);for(const s of series){ctx.strokeStyle=s.color;ctx.lineWidth=1.8;ctx.beginPath();let first=true;for(const p of arr){if(p.t<t0)continue;const x=pad+(p.t-t0)/(t1-t0)*(w-pad-20),y=20+(hi-p[s.key])/(hi-lo)*(height-pad-20);if(first){ctx.moveTo(x,y);first=false;}else ctx.lineTo(x,y);}ctx.stroke();}$('#legend').textContent=graphType==='energy'?'Зелёный — потенциальная · охра — кинетическая · серый — полная':'Расчётная зависимость';$('#readouts').textContent=`t = ${motion.t.toFixed(2)} с    x = ${motion.x.toFixed(3)} м    v = ${motion.v.toFixed(3)} м/с    ω = ${(motion.winding*motion.v/R).toFixed(2)} рад/с`;}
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
let last=performance.now(),lastRender=0,lastSample=-1,lastUi=0;function frame(now){requestAnimationFrame(frame);const dt=Math.min((now-last)/1000,2);last=now;if(document.hidden)return;if(latchMotion==='opening'){latchPhase=Math.min(1,latchPhase+Math.min(dt,.05)*4);syncGeometry();if(latchPhase===1)beginFall();}else if(latchMotion==='closing'){latchPhase=Math.max(0,latchPhase-Math.min(dt,.05)*4);syncGeometry();if(latchPhase===0){latchMotion='locked';latched=true;readingState='Колесо закреплено · нажмите «ГОТОВ»';status('Колесо закреплено вверху.');update();}}if(running&&!paused&&(!drag||drag==='camera'||drag==='pan')){motion.advance(dt*slow,seg=>{if(!armed||!connected.sensor||!power||!connected.power||motion.bounces>0)return;const {first,center,last}=laserEvents(seg,h);if(entry===null&&first!==null)entry=first;if(meterMode===0&&center!==null){result=center;armed=false;readingState='Измерение завершено · время спуска';status('Запишите время в тетрадь. Колесо продолжает движение.');}if(meterMode===1&&entry!==null&&last!==null){result=last-entry;armed=false;readingState='Измерение завершено · прохождение луча';status('Запишите Δt. Скорость рассчитывается по d/Δt.');}});elapsed=motion.t;if(motion.stopped)running=false;syncGeometry();if(motion.t-lastSample>.05||motion.t<lastSample){const ek=.5*(M+wheels[wi].I/(R*R))*motion.v*motion.v,ep=M*G*(L-motion.x);samples.push({t:motion.t,x:motion.x,v:motion.v,ek,ep,e:ek+ep});if(samples.length>1800)samples.shift();lastSample=motion.t;}}
animateMeterButtons(dt);
updateReadyLegend(dt);
updatePlugs(Math.min(dt,.05));if(now-lastUi>100){update();drawGraph();lastUi=now;}screwTravel+=(screwTarget-screwTravel)*(1-Math.exp(-Math.min(dt,.05)*11));for(const {sign,ear,bore} of clampEars){ear.position.x=sign*(.0046+.00185*screwTravel);bore.position.x=ear.position.x;}if(Math.abs(screwTravel-lastClampShape)>.012||Math.abs(screwTravel-screwTarget)<.001&&Math.abs(screwTravel-lastClampShape)>.001){collar.geometry.dispose();collar.geometry=clampGeometry(screwTravel);lastClampShape=screwTravel;}screwAssembly.position.x=.0012*screwTravel;screwAssembly.rotation.x=2*Math.PI*(.0012/threadPitch)*screwTravel;if(cameraFlight){const k=1-Math.exp(-Math.min(dt,.05)*9);target.lerp(cameraFlight.target,k);distance+=(cameraFlight.distance-distance)*k;az+=(cameraFlight.az-az)*k;el+=(cameraFlight.el-el)*k;if(target.distanceTo(cameraFlight.target)<.003&&Math.abs(distance-cameraFlight.distance)<.003&&Math.abs(az-cameraFlight.az)<.002&&Math.abs(el-cameraFlight.el)<.002){target.copy(cameraFlight.target);distance=cameraFlight.distance;az=cameraFlight.az;el=cameraFlight.el;cameraFlight=null;}}if(now-lastRender<(software?65:economy?32:16))return;lastRender=now;const elNode=$('#scene'),w=elNode.clientWidth,hh=elNode.clientHeight;if(renderer.domElement.width!==Math.round(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.round(hh*renderer.getPixelRatio())){renderer.setSize(w,hh,false);camera.aspect=w/hh;camera.updateProjectionMatrix();}camera.position.set(target.x+Math.sin(az)*Math.cos(el)*distance,target.y+Math.sin(el)*distance,target.z+Math.cos(az)*Math.cos(el)*distance);camera.position.x=Math.max(-3.52,Math.min(3.52,camera.position.x));camera.position.y=Math.max(.3,Math.min(3.62,camera.position.y));camera.position.z=Math.max(-2.52,Math.min(4.52,camera.position.z));camera.lookAt(target);renderer.render(scene,camera);}
syncGeometry();syncCables();update();requestAnimationFrame(frame);
document.addEventListener('visibilitychange',()=>{last=performance.now();});
window.addEventListener('error',()=>{if(!renderer.domElement.isConnected)$('#webgl-error').hidden=false;});

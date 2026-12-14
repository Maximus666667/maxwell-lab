// Small depth-buffered software renderer for machines without WebGL.
import * as T from './vendor/three.module.js';
export class SoftwareRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');this.ratio=1;this.textures=new WeakMap();}
 setPixelRatio(){this.ratio=1;}getPixelRatio(){return this.ratio;}setSize(w,h){this.domElement.width=Math.round(w*this.ratio);this.domElement.height=Math.round(h*this.ratio);this.buffer=this.ctx.createImageData(this.domElement.width,this.domElement.height);this.depth=new Float32Array(this.domElement.width*this.domElement.height);}
 render(scene,camera){const w=this.domElement.width,h=this.domElement.height;if(!this.buffer)this.setSize(w/this.ratio,h/this.ratio);const data=this.buffer.data;this.depth.fill(Infinity);for(let i=0;i<data.length;i+=4){data[i]=233;data[i+1]=236;data[i+2]=228;data[i+3]=255;}scene.updateMatrixWorld();camera.updateMatrixWorld();const view=camera.matrixWorldInverse,proj=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,view),normal=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3(),light=new T.Vector3(-.4,.8,.5).normalize();
 const overlays=[];
 const draw=o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(!p.visible)return;const geo=o.geometry,attr=geo.attributes.position,uv=geo.attributes.uv,idx=geo.index?.array,mat=Array.isArray(o.material)?o.material[0]:o.material;if(!attr||mat.opacity===0)return;let texture=null;if(mat.map?.image){let cached=this.textures.get(mat.map);if(!cached||cached.version!==mat.map.version){const im=mat.map.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ct=c.getContext('2d');ct.drawImage(im,0,0);cached={version:mat.map.version,data:ct.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height};this.textures.set(mat.map,cached);}texture=cached;}
 const vs=[];for(let j=0;j<attr.count;j++){const world=new T.Vector3().fromBufferAttribute(attr,j).applyMatrix4(o.matrixWorld),z=-world.clone().applyMatrix4(view).z,q=world.clone().applyMatrix4(proj);vs.push({x:(q.x+1)*w/2,y:(1-q.y)*h/2,z:q.z,iz:1/z,world,u:uv?uv.getX(j):0,v:uv?1-uv.getY(j):0});}
 for(let j=0;j<Math.min(idx?.length||attr.count,geo.drawRange.count);j+=3){const a=vs[idx?idx[j]:j],b=vs[idx?idx[j+1]:j+1],c=vs[idx?idx[j+2]:j+2];if(!a||!b||!c||a.z>1||b.z>1||c.z>1||a.z< -1||b.z< -1||c.z< -1)continue;const area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(Math.abs(area)<.01||(mat.side!==T.DoubleSide&&area>=0))continue;const minX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x))),minY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)));ab.subVectors(b.world,a.world);ac.subVectors(c.world,a.world);normal.crossVectors(ab,ac).normalize();const lum=mat.isMeshBasicMaterial?1:.64+.36*Math.max(0,normal.dot(light));const color=mat.color.clone().convertLinearToSRGB(),rr=color.r*255*lum,gg=color.g*255*lum,bb=color.b*255*lum;
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const px=x+.5,py=y+.5,wa=((b.x-px)*(c.y-py)-(b.y-py)*(c.x-px))/area,wb=((c.x-px)*(a.y-py)-(c.y-py)*(a.x-px))/area,wc=1-wa-wb;if(wa<0||wb<0||wc<0)continue;const z=wa*a.z+wb*b.z+wc*c.z,k=y*w+x;if(z>=this.depth[k])continue;const out=k*4;if(texture){const iz=wa*a.iz+wb*b.iz+wc*c.iz,u=(wa*a.u*a.iz+wb*b.u*b.iz+wc*c.u*c.iz)/iz,v=(wa*a.v*a.iz+wb*b.v*b.iz+wc*c.v*c.iz)/iz,tx=Math.max(0,Math.min(texture.w-1,Math.floor(u*texture.w))),ty=Math.max(0,Math.min(texture.h-1,Math.floor(v*texture.h))),ti=(ty*texture.w+tx)*4,alpha=texture.data[ti+3]/255;if(alpha<.06)continue;data[out]=texture.data[ti]*alpha+data[out]*(1-alpha);data[out+1]=texture.data[ti+1]*alpha+data[out+1]*(1-alpha);data[out+2]=texture.data[ti+2]*alpha+data[out+2]*(1-alpha);}else if(o.userData.blendLast){
 const alpha=mat.opacity;
 data[out]+=alpha*(rr-data[out]);
 data[out+1]+=alpha*(gg-data[out+1]);
 data[out+2]+=alpha*(bb-data[out+2]);
 }else{data[out]=rr;data[out+1]=gg;data[out+2]=bb;}if(!o.userData.blendLast)this.depth[k]=z;}
 }};
 scene.traverse(o=>{if(o.userData.blendLast)overlays.push(o);else draw(o);});
 overlays.forEach(draw);
 this.ctx.putImageData(this.buffer,0,0);}
}

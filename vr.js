// The house in a headset. Left stick walks, right stick turns, hold the trigger to point at a spot and let go to stand there, any other button opens the list of rooms
import * as THREE from 'three'
export const HEADSET=/OculusBrowser|Quest/i.test(navigator.userAgent)
// a Quest 2 (or older) has about half the drawing power of a 3: a slightly smaller picture, a thinner coat on the dog, grass only out front
export const SMALL=/Quest( 2)?[;)]/.test(navigator.userAgent)||/[?&]q2/.test(location.search)
// the headset draws straight to its own screens, so the last touch of colour the page adds afterwards is folded into each surface here
export function grade(){THREE.ShaderChunk.colorspace_fragment+=`
#ifdef TONE_MAPPING
{vec3 c_=clamp(gl_FragColor.rgb,0.,1.);c_=clamp(mix(vec3(dot(c_,vec3(.3,.59,.11))),c_,1.05),0.,1.);c_=pow(c_,vec3(1.12,1.14,1.18));c_=mix(c_,c_*c_*(3.-2.*c_),.55);gl_FragColor.rgb=1.-pow(1.-c_,vec3(1.12));}
#endif
`}
// matt surfaces without the mirror part, which they hardly have: colour, baked light, and the light answering the relief
export function lite({t,dt,nt,d,mean,mx,tint,sid,clip,cross,uRO,uSID,uLG,far}){
  const m=new THREE.ShaderMaterial({side:THREE.DoubleSide,clipping:!!clip,clippingPlanes:clip,clipIntersection:!!cross,uniforms:{tL:{value:t.l},tC:{value:t.c},tD:{value:t.d},tF:{value:dt},tN:{value:nt},mx:{value:mx},mn:{value:new THREE.Vector3(...mean)},kd:{value:d?.k??0},ns:{value:new THREE.Vector2(d?.s||1,d?.n??0)},tint:{value:new THREE.Vector3(...tint)},LG:uLG,RO:uRO,SID:uSID},
    vertexShader:`#include <common>
#include <clipping_planes_pars_vertex>
${dt||nt?'attribute vec2 uv1;':''}varying vec2 vA,vD;varying vec3 vW,vNg;void main(){vA=uv;vD=${dt||nt?'uv1':'uv'};vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vNg=mat3(modelMatrix)*normal;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <clipping_planes_vertex>
}`,
    fragmentShader:`#include <common>
#include <clipping_planes_pars_fragment>
uniform sampler2D tL,tC,tD,tF,tN;uniform float mx,kd,LG;uniform vec2 RO,ns;uniform vec3 mn,tint,SID;varying vec2 vA,vD;varying vec3 vW,vNg;void main(){
#include <clipping_planes_fragment>
vec3 alb=texture2D(tC,vA).rgb;${dt?(d.pic?'alb*=texture2D(tF,vD).rgb;':'alb*=mix(vec3(1.),texture2D(tF,vD).rgb/mn,kd);'):''}${sid?'alb*=SID;':''}vec3 lit=texture2D(tL,vA).rgb*mx*tint;
${nt?`float fd=gl_FrontFacing?1.:-1.;vec3 ng=normalize(vNg)*fd;vec2 q_=vD*ns.x;vec3 e0=dFdx(vW),e1=dFdy(vW);vec2 s0=dFdx(q_),s1=dFdy(q_);vec3 p1=cross(e1,ng),p0=cross(ng,e0),Tg=p1*s0.x+p0*s1.x,Bg=p1*s0.y+p0*s1.y;float dm=max(dot(Tg,Tg),dot(Bg,Bg)),sc=dm==0.?0.:inversesqrt(dm);vec3 mp=texture2D(tN,q_).xyz*2.-1.;mp.xy*=ns.y;vec3 nw=normalize(Tg*(mp.x*sc*fd)+Bg*(mp.y*sc*fd)+ng*mp.z);
vec3 tl=nw-ng;tl-=ng*dot(tl,ng);vec3 q=vec3(tl.x,-tl.z,tl.y);vec3 dr=(texture2D(tD,vA).rgb-.5)/.35/.62;lit*=clamp(1.+dot(q,dr),.25,1.9);`:''}
float L0=dot(lit,vec3(.3,.55,.15));if(L0>RO.x)lit*=(RO.x+(1.-exp(-(L0-RO.x)*RO.y))/RO.y)/L0;vec3 em=alb*lit*LG;${far?'float l_=dot(em,vec3(.3,.59,.11));em*=l_>.9?(.9+(1.-exp(-(l_-.9)*.55))*1.1)/l_:1.;':''}gl_FragColor=vec4(em,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});return m}
// big meshes are cut into pieces a room corner in size, so that only those in sight are drawn
const PIECE=3
export function pieces(list){
  const out=[],v=new THREE.Vector3(),c=new THREE.Vector3();for(const [key,o] of list){const g=o.geometry,X=g.index,P=g.attributes.position;o.updateWorldMatrix(true,false);if(!X||X.count<9000){o.userData.key=key;out.push(o);continue}
    const W=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);W[i*3]=v.x;W[i*3+1]=v.y;W[i*3+2]=v.z}
    const M=new Map();for(let i=0;i<X.count;i+=3){const a=X.getX(i),b=X.getX(i+1),d=X.getX(i+2),k=[0,1,2].map(j=>Math.floor((W[a*3+j]+W[b*3+j]+W[d*3+j])/3/PIECE+.31)).join();let L=M.get(k);if(!L)M.set(k,L=[]);L.push(a,b,d)}
    for(const [k,L] of M){const q=new THREE.BufferGeometry();for(const n in g.attributes)q.setAttribute(n,g.attributes[n]);q.setIndex(new THREE.BufferAttribute(P.count>65535?new Uint32Array(L):new Uint16Array(L),1));const bx=new THREE.Box3();for(const i of L)bx.expandByPoint(v.fromBufferAttribute(P,i));q.boundingBox=bx;q.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());const m=new THREE.Mesh(q,o.material);m.renderOrder=o.renderOrder;m.userData.key=key+'|'+k;o.add(m);out.push(m)}
    o.geometry=new THREE.BufferGeometry();o.geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));o.geometry.setIndex([]);o.frustumCulled=false}
  return out}
// the scenery comes as many small shapes that share a picture: one shape per picture is quicker to draw
export function join(G){for(const g of G.children.filter(c=>c.isGroup)){g.updateMatrixWorld(true);const M=new Map();for(const o of g.children)if(o.isMesh&&!o.userData.grass&&o.geometry.index&&!o.geometry.attributes.uv&&Object.keys(o.geometry.attributes).length===1&&!o.isInstancedMesh){o.updateMatrix();const k=o.material.uuid+o.renderOrder;(M.get(k)||M.set(k,[]).get(k)).push(o)}
  for(const L of M.values()){if(L.length<2)continue;const P=[],I=[],v=new THREE.Vector3();for(const o of L){const n=P.length/3,p=o.geometry.attributes.position,x=o.geometry.index;for(let i=0;i<p.count;i++)P.push(...v.fromBufferAttribute(p,i).applyMatrix4(o.matrix).toArray());for(let i=0;i<x.count;i++)I.push(n+x.getX(i))}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);const m=new THREE.Mesh(q,L[0].material);m.renderOrder=L[0].renderOrder;m.frustumCulled=false;for(const o of L)g.remove(o);g.add(m)}}}
// which pieces can be seen from where: worked out beforehand for every half metre of floor (see.json)
export const cell=(x,y,up)=>(y>16?Math.round(x/2)*4+','+Math.round(y/2)*4:Math.round(x*2)+','+Math.round(y*2))+(up?'u':'')
export function sight(list,D){
  const ix=new Map(D.ids.map((k,i)=>[k,i])),L=list.map(o=>[o,ix.get(o.userData.key)??-1]),cells=new Map(Object.entries(D.cells).map(([k,b])=>[k,Uint8Array.from(atob(b),c=>c.charCodeAt(0))])),pts=[...cells.keys()].map(k=>{const u=k.endsWith('u'),[i,j]=k.replace('u','').split(',').map(Number);return[i/2,j/2,u,k]});let now=null
  const show=b=>{for(const [o,i] of L)o.visible=!b||i<0||!!(b[i>>3]&1<<(i&7))}
  return{all(){now=null;show(null)},at(x,y,up){let k=cell(x,y,up);if(k===now)return;if(!cells.has(k)){let d=9,n=null;for(const p of pts)if(p[2]===up){const q=(p[0]-x)**2+(p[1]-y)**2;if(q<d){d=q;n=p[3]}}if(!n)return this.all();if(n===now)return;k=n}now=k;show(cells.get(k))}}}

const LIST=[['Front yard',9],['Main room',0],['Front window',1],['Stairs and front door',2],['Dining room',3],['Kitchen',4],['Kitchen table',5],['Sunken living room',6],['Deck',7],['Balcony',8]]
// how bright the eye settles in each part of the house
const LIGHT={front:.72,deck:.95,dining:1.05,kitchen:1.0,sunken:.95,up:1.15,main:1.15}
const room=(x,y,g)=>y<-1.05||y<1.2&&x<1.95&&g<1.2?'front':y>11.55?'deck':g>2.4?'up':y>7.05?(x>4.3?'dining':x>-3.4?'kitchen':'sunken'):x<-3.4?'sunken':'main'
export function addVR(H){   // H: what main.js lends: R,S,cam,st,EX,SAM,okAt,floors,wallAt,jumps,side,zone,getG,setG,look
  const {R,S,cam,st,EX}=H,rig=new THREE.Group();rig.name='rig';S.add(rig);const B=(x,y,z)=>new THREE.Vector3(x,z,-y)
  const F=new THREE.Mesh(new THREE.SphereGeometry(.25,12,8),new THREE.MeshBasicMaterial({color:0,side:THREE.BackSide,transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false}));F.renderOrder=1000;F.frustumCulled=false
  let fade=0,then=null;const cut=f=>{if(!then)then=f}
  // the spot you point at
  const ring=new THREE.Mesh(new THREE.RingGeometry(.20,.28,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffe9c4,transparent:true,opacity:.9,depthTest:false,toneMapped:false}));ring.renderOrder=900
  const NA=48,arc=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(NA*3),3)),new THREE.LineBasicMaterial({color:0xffe9c4,transparent:true,opacity:.75,toneMapped:false}));arc.frustumCulled=false;ring.visible=arc.visible=false;S.add(ring,arc)
  // the list of rooms: a card that hangs in the air
  const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;const x2=cv.getContext('2d'),ct=new THREE.CanvasTexture(cv);ct.colorSpace=THREE.SRGBColorSpace;const card=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.1),new THREE.MeshBasicMaterial({map:ct,transparent:true,depthTest:false,toneMapped:false}));card.renderOrder=950;card.visible=false;S.add(card)
  const BT=[...LIST.map(([t,i],k)=>({t,x:40+(k%2)*480,y:330+Math.floor(k/2)*100,w:464,h:88,f:()=>go(i)})),{t:'Sit / stand',x:40,y:850,w:464,h:88,f:()=>{lift=lift?0:Math.max(.05,1.55-head);shut()}},{t:'Close',x:520,y:850,w:464,h:88,f:()=>shut()}];let hot=-1,drawn=null
  const paint=()=>{const k=hot+(hands?'h':'c')+(T.fps||'');if(k===drawn)return;drawn=k;x2.clearRect(0,0,1024,1024);x2.fillStyle='rgba(27,23,20,.94)';x2.beginPath();x2.roundRect(0,0,1024,980,44);x2.fill();x2.fillStyle='#f4ecdf';x2.textAlign='center';x2.font='64px Georgia,serif';x2.fillText('178 Beekman Lane',512,92);x2.font='33px Georgia,serif';x2.fillStyle='#d8cbb8'
    ;(hands?['Pinch with your right hand and hold, point at the floor,','let go to stand there. Pinch with your left for this list.','Or pick a place:']:['Left stick: walk.  Right stick: turn.  A or X: this list.','Hold the trigger, point at the floor, let go to stand there.','Or pick a place:']).forEach((t,i)=>x2.fillText(t,512,160+i*50))
    x2.font='38px Georgia,serif';BT.forEach((b,i)=>{x2.fillStyle=i===hot?'#a5532f':'rgba(244,236,223,.13)';x2.beginPath();x2.roundRect(b.x,b.y,b.w,b.h,22);x2.fill();x2.fillStyle='#f4ecdf';x2.fillText(b.t,b.x+b.w/2,b.y+57)});if(T.fps){x2.font='32px Georgia,serif';x2.fillStyle='#b5a793';x2.fillText('Smoothness '+T.fps+' of 72',512,966)}ct.needsUpdate=true}
  let hands=false,lift=0,head=1.6,yaw=0,gy=0,on=false,fresh=0,last=new THREE.Vector3(),safe=new THREE.Vector3(),turned=false,sess=null;const vel=new THREE.Vector3(),P=st.p,Y=new THREE.Vector3(0,1,0)
  const shut=()=>{card.visible=false;hot=-1},open=()=>{const f=new THREE.Vector3(0,0,-1).applyQuaternion(face);f.y=0;f.normalize();card.position.copy(P).addScaledVector(f,1.25);card.position.y=P.y-.08;card.lookAt(P.x,P.y-.08,P.z);card.visible=true;hot=-1;drawn=null;paint()}
  const face=new THREE.Quaternion(),go=i=>{shut();cut(()=>{const [a,b]=H.jumps[i],d=B(...b).sub(B(...a));P.copy(B(...a));H.setG(a[2]-1.6);gy=a[2]-1.6;const h=new THREE.Vector3(0,0,-1).applyQuaternion(lq);yaw=Math.atan2(-d.x,-d.z)-Math.atan2(-h.x,-h.z);vel.set(0,0,0);free();safe.copy(P)})}
  // never start in a spot you cannot walk out of: the nearest clear one instead
  const free=()=>{const g=H.getG();if(H.okAt(P.x,P.z,g))return;for(let r=.1;r<2;r+=.1)for(let k=0;k<16;k++){const a=k*Math.PI/8,x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r;if(H.okAt(x,z,g)){P.x=x;P.z=z;return}}}
  const lq=new THREE.Quaternion(),C=[0,1].map(i=>{const c=R.xr.getController(i);rig.add(c);const dot=new THREE.Mesh(new THREE.SphereGeometry(.012,12,8),new THREE.MeshBasicMaterial({color:0xffe9c4,toneMapped:false}));const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-1)]),new THREE.LineBasicMaterial({color:0xffe9c4,transparent:true,opacity:.5,toneMapped:false}));ray.scale.z=1.6;ray.visible=false;dot.visible=false;c.add(dot,ray)
    const q={c,dot,ray,src:null,aim:false,was:{}};c.addEventListener('connected',e=>{q.src=e.data;hands=!!e.data.hand;dot.visible=e.data.targetRayMode==='tracked-pointer';drawn=null});c.addEventListener('disconnected',()=>{q.src=null;q.aim=false;dot.visible=ray.visible=false})
    c.addEventListener('selectstart',()=>{if(card.visible){if(hot>=0)BT[hot].f();return}if(q.src?.hand&&q.src.handedness==='left'){open();return}q.aim=true});c.addEventListener('selectend',()=>{if(q.aim&&spot){const s=spot.clone();cut(()=>{P.x=s.x;P.z=s.z;H.setG(s.y);gy=s.y;safe.copy(P)})}q.aim=false;ring.visible=arc.visible=false;spot=null});return q})
  let spot=null;const o=new THREE.Vector3(),d=new THREE.Vector3(),p=new THREE.Vector3(),w=new THREE.Vector3(),rc=new THREE.Raycaster()
  const aim=q=>{q.c.getWorldPosition(p);q.c.getWorldDirection(d).negate().multiplyScalar(6.2);const A=arc.geometry.attributes.position;spot=null;let n=0,end=false;for(;n<NA&&!end;n++){A.setXYZ(n,p.x,p.y,p.z);const z0=p.y;p.addScaledVector(d,.035);d.y-=9.8*.035;const wall=H.wallAt(p.x,-p.z);if(wall&&p.y<2.3&&p.y>.5&&z0<2.4){end=true;break}for(const h of H.floors(p.x,-p.z))if(z0>=h&&p.y<h){end=true;if(H.okAt(p.x,p.z,h))spot=o.set(p.x,h,p.z).clone();break}}
    for(let i=n;i<NA;i++)A.setXYZ(i,p.x,Math.max(p.y,spot?spot.y:-9),p.z);A.needsUpdate=true;arc.visible=true;arc.material.color.set(spot?0xffe9c4:0xb0533a);ring.visible=!!spot;if(spot)ring.position.copy(spot).y+=.015}
  const T={n:0,t:0,lv:0,slow:0};let ex=.85,grown=null
  const api={get on(){return on},rig,T,open,go,step(now,frame,dt){
    const rs=R.xr.getReferenceSpace(),vp=frame&&rs&&frame.getViewerPose(rs);if(!vp){return}
    const q0=vp.transform.position,qo=vp.transform.orientation,h=w.set(q0.x,q0.y,q0.z).clone();lq.set(qo.x,qo.y,qo.z,qo.w)
    if(fresh){fresh--;if(!fresh){head=h.y;lift=head<1.35?1.55-head:0;const f=new THREE.Vector3(0,0,-1).applyQuaternion(lq);yaw=st.yaw-Math.atan2(-f.x,-f.z);gy=H.getG();last.copy(h);free();safe.copy(P);open()}else last.copy(h)}
    // your own steps in the room move you too
    const mv=h.clone().sub(last);mv.y=0;last.copy(h);mv.applyAxisAngle(Y,yaw);P.add(mv)
    let sx=0,sy=0,tx=0;for(const q of C){const g=q.src?.gamepad;if(!g||q.src.hand)continue;const a=g.axes,x=a[2]??a[0]??0,y=a[3]??a[1]??0;if(q.src.handedness==='right')tx=x;else{sx=x;sy=y}for(const k of[3,4,5]){const b=!!g.buttons[k]?.pressed;if(b&&!q.was[k])card.visible?shut():open();q.was[k]=b}}
    if(Math.abs(tx)>.65){if(!turned){turned=true;yaw-=Math.sign(tx)*Math.PI/6}}else if(Math.abs(tx)<.3)turned=false
    face.setFromAxisAngle(Y,yaw).multiply(lq);const f=new THREE.Vector3(0,0,-1).applyQuaternion(face);f.y=0;if(f.lengthSq()<.02)f.set(0,1,0).applyQuaternion(face).setY(0);f.normalize();const l=Math.hypot(sx,sy);w.set(0,0,0);if(l>.15){w.addScaledVector(f,-sy).addScaledVector(d.set(-f.z,0,f.x),sx).multiplyScalar(1.6*Math.min(1,l)/l)}vel.lerp(w,1-Math.exp(-dt*10))
    const here=H.okAt(P.x,P.z,H.getG());if(vel.lengthSq()>1e-4&&dt>0){if(here||!H.okAt(safe.x,safe.z,H.getG()))H.slide(P,vel,dt);else{const n=P.clone().addScaledVector(vel,dt);if(n.distanceTo(safe)<P.distanceTo(safe))P.copy(n)}}
    if(H.okAt(P.x,P.z,H.getG()))safe.copy(P);H.settle(P)
    // stepping somewhere else happens in a blink
    if(then){fade=Math.min(1,fade+dt*7);if(fade>=1){then();then=null}}else fade=Math.max(0,fade-dt*4);F.material.opacity=fade;F.visible=fade>0
    gy+=(H.getG()-gy)*(1-Math.exp(-dt*9));const hr=h.clone().applyAxisAngle(Y,yaw);rig.position.set(P.x-hr.x,gy+lift,P.z-hr.z);rig.rotation.y=yaw;rig.updateMatrixWorld(true);P.y=gy+lift+h.y;st.yaw=yaw+Math.atan2(-new THREE.Vector3(0,0,-1).applyQuaternion(lq).x,-new THREE.Vector3(0,0,-1).applyQuaternion(lq).z);st.pitch=0
    for(const q of C)if(q.aim&&!card.visible)aim(q)
    if(card.visible){let hit=-1;for(const q of C){q.ray.visible=!!q.src;q.c.getWorldPosition(o);q.c.getWorldDirection(d).negate();rc.set(o,d);const i=rc.intersectObject(card)[0];if(i){const x=i.uv.x*1024,y=(1-i.uv.y)*1024,k=BT.findIndex(b=>x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h);if(k>=0)hit=k;q.ray.scale.z=i.distance}else q.ray.scale.z=1.6}hot=hit;paint();if(P.distanceTo(card.position)>2.6)shut()}else for(const q of C)q.ray.visible=false
    H.side(H.zone(P.x,-P.z));H.see?.at(P.x,-P.z,H.getG()>1.2);const rm=room(P.x,-P.z,H.getG());ex+=(LIGHT[rm]-ex)*(1-Math.exp(-dt*1.6));R.toneMappingExposure=EX.base*ex
    if(H.SAM){const hide=rm==='kitchen'||rm==='sunken'||rm==='deck';H.SAM.step(now/1000,{position:P,fov:96},{domElement:{height:1700},vr:1});const to=o.set(7.6,.7,-1.7).sub(P);if(hide||to.length()>1.3&&to.normalize().dot(d.set(0,0,-1).applyQuaternion(face))<.45)H.SAM.root.visible=false}const gr=T.lv<2&&(rm==='front'||!SMALL&&(rm==='main'||rm==='deck'));if(gr!==grown)H.grass(grown=gr)
    R.render(S,cam)
    // too slow for this headset? sharpness at the edges goes first, then the grass; the picture itself is made a little smaller the next time
    T.n++;T.t+=dt;if(T.t>2){T.fps=Math.round(T.n/T.t);if(T.fps<64)T.slow++;else T.slow=0;if(T.slow>1&&T.lv<3){T.lv++;T.slow=0;if(T.lv===1)R.xr.setFoveation(1);if(T.lv===3)try{localStorage.setItem('vrs',Math.max(.6,scale-.15))}catch{}}T.n=T.t=0}
  }}
  let scale=SMALL?.85:1;const start=async()=>{if(sess)return;const s=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking','layers']});sess=s;try{scale=+localStorage.getItem('vrs')||(SMALL?.85:1)}catch{}
    R.xr.enabled=true;R.xr.setReferenceSpaceType('local-floor');R.xr.setFramebufferScaleFactor(scale);rig.add(cam);cam.add(F);cam.position.set(0,0,0);cam.rotation.set(0,0,0);s.addEventListener('end',()=>{on=false;sess=null;R.xr.enabled=false;S.add(cam);cam.remove(F);S.remove(cam);shut();ring.visible=arc.visible=false;rig.position.set(0,0,0);rig.rotation.set(0,0,0);H.see?.all();grown=null;H.grass(true);H.SAM&&H.SAM.vr?.(0);H.back()})
    H.SAM&&H.SAM.vr?.(1);await R.xr.setSession(s);R.xr.setFoveation(SMALL?1:.5);if(s.updateTargetFrameRate&&s.supportedFrameRates?.includes?.(72))s.updateTargetFrameRate(72).catch(()=>{});T.lv=T.slow=T.n=T.t=0;fresh=12;on=true}
  api.start=start;return api}

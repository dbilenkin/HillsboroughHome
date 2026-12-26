// Sam: a real coat of strands drawn live. every strand carries its own colour and the light of the room where it grows
import * as THREE from 'three'
const PTS=6
const MOVE=`uniform float T;uniform vec4 HQ;uniform vec3 PV;uniform vec3 BR;
vec3 rot(vec3 v,vec4 q){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 part(float w){vec4 q=vec4(HQ.xyz*w,1.);q.w=mix(1.,HQ.w,w);return normalize(q);}
// ribs and belly rise and fall; the neck and head ride along a little
vec3 breathe(vec3 p,float w){vec3 c=vec3(p.x,-.02,.20);float a=exp(-pow((p.x+.10)/.24,2.))*smoothstep(.0,.10,p.z),b=exp(-pow((p.x+.34)/.16,2.))*smoothstep(.0,.10,p.z);vec3 d=p-c;p+=d*(a*.030*BR.x+b*.034*BR.y);p.z+=.0035*BR.x*w;return p;}
vec3 pose(vec3 p,float w){p=breathe(p,w);return PV+rot(p-PV,part(w));}`
export async function addSam(S,url,PH,LG,envOf,VR=false){
  const get=async(f,k)=>{for(let i=1;;i++)try{const r=await fetch(url+f,{cache:'no-cache'});if(!r.ok)throw Error(f+' '+r.status);return await r[k]()}catch(e){if(i>3)throw e;await new Promise(r=>setTimeout(r,i*700))}}
  const [info,fur,skin]=await Promise.all([get('sam.json','json'),get(PH?'fur_p.bin':'fur.bin','arrayBuffer'),get('skin.bin','arrayBuffer')])
  const root=new THREE.Group();root.matrixAutoUpdate=false
  // Blender world = (7.75 - left, 1.85 + forward, .452 + up); three = (x, z, -y)
  root.matrix.set(0,-1,0,7.75, 0,0,1,.452, -1,0,0,-1.85, 0,0,0,1);root.updateMatrixWorld(true);S.add(root)
  const toL=root.matrixWorld.clone().invert(),U={T:{value:0},HQ:{value:new THREE.Vector4(0,0,0,1)},PV:{value:new THREE.Vector3(...info.head.pivot)},BR:{value:new THREE.Vector3()},LG,gm:{value:1},IM:{value:toL}}
  const N=PH?info.np:info.n,most=VR?26000/N:1,row=341,w=row*PTS,h=Math.ceil(N/row),D=new Uint16Array(w*h*4);D.set(new Uint16Array(fur,0,N*PTS*4));const tx=new THREE.DataTexture(D,w,h,THREE.RGBAIntegerFormat,THREE.UnsignedShortType);tx.internalFormat='RGBA16UI';tx.minFilter=tx.magFilter=THREE.NearestFilter;tx.needsUpdate=true
  const seg=VR?3:PH?4:PTS-1,pos=[],idx=[];for(let j=0;j<=seg;j++){const k=j*(PTS-1)/seg;pos.push(-1,k,0,1,k,0);if(j<seg){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.instanceCount=N
  const sun=new THREE.Vector3(...info.sun),sL=new THREE.Vector3(sun.y,-sun.x,sun.z).normalize()   // world -> his own axes
  Object.assign(U,{F:{value:tx},lo:{value:new THREE.Vector3(...info.lo)},hi:{value:new THREE.Vector3(...info.hi)},aM:{value:info.amax},sM:{value:info.smax},SD:{value:sL},WD:{value:new THREE.Vector3(-.80,.42,.55).normalize()},px:{value:.001},ST:{value:0},wd:{value:PH?.00075:.00046}})
  const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:`precision highp float;precision highp usampler2D;uniform usampler2D F;uniform vec3 lo,hi,SD,WD;uniform float aM,sM,px,wd,LG,ST;uniform mat4 IM;${MOVE}varying vec3 vC;
    vec2 un(uint v){return vec2(float(v>>8u),float(v&255u))/255.;}
    vec3 at(uvec4 a){return lo+vec3(a.xyz)/65535.*(hi-lo);}
    void main(){int i=gl_InstanceID,x=(i%${row})*${PTS},y=i/${row};uvec4 q[${PTS}];for(int k=0;k<${PTS};k++)q[k]=texelFetch(F,ivec2(x+k,y),0);
      vec2 a0=un(q[0].w),a1=un(q[1].w),a2=un(q[2].w),a3=un(q[3].w),a4=un(q[4].w),a5=un(q[5].w);vec3 col=vec3(a0,a1.x);col*=col;vec3 amb=vec3(a2,a3.x);amb*=amb*aM;float sv=a1.y*sM,w=a3.y;amb=mix(vec3(dot(amb,vec3(.3,.59,.11))),amb,.55);if(ST>0.){amb=vec3(ST);sv=0.;}
      vec2 e=a4*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);n=normalize(n);
      float f=position.y;int k=int(min(f,${PTS-2}.));float u=f-float(k);vec3 A=at(q[k]),Bq=at(q[k+1]),p=mix(A,Bq,u),A0=at(q[max(k-1,0)]),B2=at(q[min(k+2,${PTS-1})]);vec3 t=normalize(mix(Bq-A0,B2-A,u)+1e-6);float s=f/${PTS-1}.;
      vec4 hq=part(w);p=pose(p,w);t=rot(t,hq);n=rot(n,hq);
      vec3 V=normalize((IM*vec4(cameraPosition,1.)).xyz-p);vec3 sd=normalize(cross(t,V)+1e-6);float dist=length((modelMatrix*vec4(p,1.)).xyz-cameraPosition);
      float hw=max(wd*a5.x*2.,dist*px*.55)*(1.-.88*s*s);p+=sd*position.x*hw;
      // light: the room all round, the sun where it falls, a sheen along the hair
      vec3 nn=normalize(n+sd*position.x*.55);float th=dot(t,SD),dif=sqrt(max(0.,1.-th*th)),wr=clamp(dot(nn,SD)*.6+.4,0.,1.);
      float occ=mix(.42,1.12,smoothstep(.0,.75,s));vec3 E=amb*occ*(.86+.28*clamp(dot(nn,WD),-1.,1.))+sv*vec3(1.,.90,.74)*dif*(.35+.95*wr)*occ;
      vec3 H1=normalize(SD+V),H2=normalize(WD+V);float r=a5.y-.5;vec3 t1=normalize(t-n*(.10+r*.10)),t2=normalize(t+n*(.12+r*.14));
      #define KS(T_,H_,P_) pow(sqrt(max(0.,1.-pow(dot(T_,H_),2.))),P_)
      float up=smoothstep(.15,.6,s);vec3 sp=vec3(1.,.93,.80)*(sv*(vec3(.050)*KS(t1,H1,70.)+col*.55*KS(t2,H1,18.))*clamp(dot(n,SD)*1.4+.3,0.,1.)+amb*(vec3(.030)*KS(t1,H2,42.)+col*.34*KS(t2,H2,14.))*clamp(dot(n,WD)*.8+.5,0.,1.))*up;
      vC=(col*E*(.93+.22*a5.y)+sp)*LG;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})
  const coat=new THREE.Mesh(g,m);coat.frustumCulled=false;root.add(coat)
  const at=(r,k,n,T_=Float32Array)=>new T_(skin,r[k],n),geo=(r,big)=>{const q=new THREE.BufferGeometry(),A=at(r,'p',r.n*4,Uint16Array),X=new Float32Array(r.n*3);for(let i=0;i<r.n;i++)for(let k=0;k<3;k++)X[i*3+k]=r.lo[k]+A[i*4+k]/65535*(r.hi[k]-r.lo[k]);q.setAttribute('position',new THREE.BufferAttribute(X,3));q.setAttribute('normal',new THREE.BufferAttribute(at(r,'nn',r.n*4,Int8Array),4,true))
    const K=big?1.2:1.6,un=k=>{const B=at(r,k,r.n*4,Uint8Array),o=new Float32Array(r.n*3);for(let i=0;i<r.n;i++)for(let j=0;j<3;j++){const u=B[i*4+j]/255;o[i*3+j]=u*u*K}return o};q.setAttribute('tone',new THREE.BufferAttribute(un('c'),3));if(!big){q.setAttribute('lit',new THREE.BufferAttribute(un('l'),3));const B=at(r,'l',r.n*4,Uint8Array),h=new Float32Array(r.n);for(let i=0;i<r.n;i++)h[i]=B[i*4+3]/255;q.setAttribute('hw',new THREE.BufferAttribute(h,1))}q.setIndex(new THREE.BufferAttribute(at(r,'i',r.t*3,Uint32Array),1));return q}
  const P=info.parts,head=[],lids=[];for(const k in P){const q=geo(P[k],k==='floor'||k==='couch');let o
    if(k==='floor'||k==='couch'){o=new THREE.Mesh(q,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,toneMapped:false,uniforms:{gm:U.gm},vertexShader:'attribute vec3 tone;varying vec3 v;void main(){v=tone;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float gm;varying vec3 v;void main(){gl_FragColor=vec4(pow(max(v,vec3(0.)),vec3(gm)),1.);}'}));o.renderOrder=-1+2}
    else if(k==='nose'||k==='nail'||k==='eye'||k.startsWith('lid')){const wet=k==='eye',M_=new THREE.MeshStandardMaterial({color:0,side:THREE.DoubleSide,roughness:wet?.06:.50,envMap:envOf(),envMapIntensity:wet?.55:.13});M_.onBeforeCompile=s=>{s.uniforms.LG=LG;s.uniforms.ST=U.ST;s.vertexShader='attribute vec3 lit,tone;uniform float ST;varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=min(ST>0.?vec3(ST):lit,vec3(.6))*tone;');s.fragmentShader='uniform float LG;varying vec3 vL;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vL*LG;')};o=new THREE.Mesh(q,M_);if(k!=='nail')head.push(o);if(k.startsWith('lid'))lids.push([o,info.lids[+k[3]]])}
    else o=new THREE.Mesh(q,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:U,vertexShader:`attribute vec3 lit,tone;attribute float hw;uniform float LG,ST;${MOVE}varying vec3 v;void main(){v=(ST>0.?vec3(ST):lit)*tone*LG;vec3 p=pose(position,hw);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,fragmentShader:'varying vec3 v;void main(){gl_FragColor=vec4(v,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}))
    o.frustumCulled=false;o.name=k;root.add(o)}
  // ---- what he does: breathes, now and then turns his head, and looks at whoever stands near
  const st={yaw:0,pitch:0,ty:0,tp:0,next:3,bl:2},pv=U.PV.value,c0=new THREE.Vector3(...info.head.c),R0=info.head.R,fwd=new THREE.Vector3(R0[0][0],R0[1][0],R0[2][0]),y0=Math.atan2(fwd.y,fwd.x),v=new THREE.Vector3(),qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),Zx=new THREE.Vector3(0,0,1),la=new THREE.Vector3(),lb=new THREE.Vector3(),side=new THREE.Vector3(-Math.sin(y0),Math.cos(y0),0);let last=0
  return {root,info,U,st,vr(on){U.gm.value=on?.40:1;st.q=on?.85:1},step(t,cam,R){const dt=Math.min(.1,t-last);last=t;const far=v.copy(cam.position).applyMatrix4(toL).distanceTo(c0);root.visible=far<14;if(!root.visible)return
    U.px.value=2*Math.tan(cam.fov*Math.PI/360)/R.domElement.height;st.ms=(st.ms??16)*.97+Math.min(100,dt*1000)*.03;st.q=Math.max(.45,Math.min(1,(st.q??1)+(st.ms>(R.vr?16.5:27)?-.12:st.ms<(R.vr?14.6:19)?.05:0)*dt));const share=Math.max(.22,Math.min(1,1.9/far))*st.q*most;g.instanceCount=Math.round(N*share);U.wd.value=(PH?.00075:.00046)/Math.sqrt(share)
    const b=(x)=>{const p=x%1;return p<.38?.5-.5*Math.cos(Math.PI*p/.38):p<.86?.5+.5*Math.cos(Math.PI*(p-.38)/.48):0},k=t/3.7;U.BR.value.set(b(k)-.4,b(k-.05)-.4,0)
    if(t>st.next){const a=Math.atan2(v.y-c0.y,v.x-c0.x)-y0,e=Math.atan2(v.z-c0.z,Math.hypot(v.x-c0.x,v.y-c0.y)),w=Math.atan2(Math.sin(a),Math.cos(a));if(far<3.6&&Math.abs(w)<1.5&&Math.random()<.65){st.ty=Math.max(-.42,Math.min(.42,w*.8));st.tp=Math.max(-.10,Math.min(.22,e*.5))}else{st.ty=(Math.random()-.5)*.44;st.tp=(Math.random()-.6)*.16}st.next=t+4+Math.random()*7}
    const c=1-Math.exp(-dt*1.5);st.vy=(st.vy||0)+((st.ty-st.yaw)*2.6-(st.vy||0)*3.0)*dt;st.vp=(st.vp||0)+((st.tp-st.pitch)*2.6-(st.vp||0)*3.0)*dt;if(st.hold===undefined){st.yaw+=st.vy*dt;st.pitch+=st.vp*dt}
    qa.setFromAxisAngle(Zx,st.yaw);qb.setFromAxisAngle(side,-st.pitch);qa.multiply(qb);U.HQ.value.set(qa.x,qa.y,qa.z,qa.w);for(const o of head){o.quaternion.copy(qa);v.copy(pv).applyQuaternion(qa);o.position.copy(pv).sub(v);o.position.z+=.0035*U.BR.value.x}
    // eyes: a slow blink now and then, a little sleepy between
    if(t>st.bl){st.b0=t;st.bl=t+2.5+Math.random()*5.5}const u=(t-(st.b0??-9))/.34,cl=st.shut??Math.max(.20+.08*Math.sin(t*.21),u<1&&u>0?Math.sin(Math.PI*u)**.7:0);for(const [o,l] of lids){const c=la.set(...l.c),q=qb.setFromAxisAngle(lb.set(...l.a),(1-cl)*-2.2);o.quaternion.copy(qa).multiply(q);lb.copy(c).applyQuaternion(q).negate().add(c).sub(pv).applyQuaternion(qa).add(pv);o.position.x=lb.x;o.position.y=lb.y;o.position.z=lb.z+.0035*U.BR.value.x}
  }}
}

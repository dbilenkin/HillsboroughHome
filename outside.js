// The view through the windows: pictures of the yard and street (outside.py) thrown from their eye point onto simple shapes at the true distances, so near things slide against far ones as you walk
import * as THREE from 'three'
const B=(x,y,z)=>new THREE.Vector3(x,z,-y),rad=Math.PI/180
const V={front:{eye:[5.4,.4,2.05],face:180,hw:85,lo:-58,hi:30},side:{eye:[7.6,5.4,2.05],face:90,hw:80,lo:-50,hi:38},back:{eye:[-1.5,10.6,1.71],face:0,hw:88,lo:-42,hi:30},deck:{eye:[-4.8,14.8,1.9],face:0,hw:180,lo:-60,hi:90},street:{eye:[-.3,-7,1.35],face:180,hw:180,lo:-60,hi:90}}
// the houses near enough to need a solid shape: x from, x to, y front, y back, eaves, ridge (above the ground), 1 = roof sloping on all four sides
export const HS=[[17.3,28.6,1.5,12.2,5.9,8.45,1],[-32.7,-20.3,.4,9.0,5.78,8.28],[-38.3,-32.75,1.7,8.4,3.08,5.08],[-57.0,-45.0,.4,9.0,5.78,8.28],[-62.6,-57.05,1.7,8.4,3.08,5.08],[39.8,52.2,.4,9.0,5.78,8.28],[52.25,57.8,1.7,8.4,3.08,5.08]]
export const gain={value:3},soft={value:1}   // soft 0: true brightness, used when the rooms photograph their own reflections
function mat(v,t,near){const q=V[v];return new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:!!near,depthWrite:!near,uniforms:{t:{value:t},e:{value:B(...q.eye)},ba:{value:HS.map(h=>new THREE.Vector4(h[0]-.4,h[1]+.4,h[2]-.5,h[3]+.5))},bh:{value:HS.map(h=>h[5]+.5)},gn:{value:0},a:{value:new THREE.Vector4(q.face*rad,q.hw*rad,q.lo*rad,q.hi*rad)},g:gain,so:soft},
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D t;uniform vec3 e;uniform vec4 a;uniform float g,so,gn;uniform vec4 ba[${HS.length}];uniform float bh[${HS.length}];varying vec3 w;
    float hid(vec3 p){vec3 o=vec3(e.x,-e.z,e.y),d=vec3(p.x,-p.z,p.y)-o;float m=0.;for(int i=0;i<${HS.length};i++){vec3 a=(vec3(ba[i].x,ba[i].z,-1.)-o)/d,b=(vec3(ba[i].y,ba[i].w,bh[i])-o)/d,n=min(a,b),f=max(a,b);float t0=max(n.x,max(n.y,n.z)),t1=min(f.x,min(f.y,f.z));if(t0<t1&&t0>0.&&t1<.995)m=1.;}return m;}
    void main(){${v==='side'?'if(cameraPosition.x<9.3){float k_=(9.3-cameraPosition.x)/(w.x-cameraPosition.x);if(cameraPosition.z+(w.z-cameraPosition.z)*k_>.95)discard;}/* seen through the front window: the street picture has this part */':''}vec3 d=normalize(w-e);${v==='deck'||v==='street'?'if(gn>.5&&hid(w)>.5){if(gn<1.5){d=normalize(vec3(sin(w.x*.9+w.z*.31)*.10+(e.z<0.?.12:-.10),-.16,(e.z<0.?-1.:.9)));}else{float el=asin(d.y);vec2 q=normalize(d.xz);for(int i=0;i<22;i++){el+=.035;d=vec3(q.x*cos(el),sin(el),q.y*cos(el));if(hid(e+d*300.)<.5)break;}el+=.012;d=vec3(q.x*cos(el),sin(el),q.y*cos(el));}}/* the picture shows a house here, but the house stands in front: lawn, or sky */':''}float s=sin(a.x),c=cos(a.x);float x=d.x*c+d.z*s,y=d.x*s-d.z*c;/* x to the right, y ahead */
    vec2 u=vec2(atan(x,y)/a.y*.5+.5,(asin(d.y)-a.z)/(a.w-a.z));${v==='side'?'if(u.x<.002||u.x>.998)discard;':''}u=clamp(u,.0005,.9995);vec2 gx=dFdx(u),gy=dFdy(u);if(abs(gx.x)>.4)gx.x=0.;if(abs(gy.x)>.4)gy.x=0.;vec4 k=textureGrad(t,u,gx,gy);${near?'if(k.a<.02)discard;':''}
    vec3 q_=k.rgb*2.*g;float l_=dot(q_,vec3(.3,.59,.11));q_*=l_>.9&&so>.5?(.9+(1.-exp(-(l_-.9)*.55))*1.1)/l_:1.;gl_FragColor=vec4(q_,${near?'k.a':'1.'});#include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace('#include <tonemapping_fragment>','\n#include <tonemapping_fragment>')})}
const quad=(...p)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p.flatMap(q=>B(...q).toArray()),3));g.setIndex([0,1,2,0,2,3]);return g}
function ground(x0,x1,y0,y1,h,n=24){const p=[],ix=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*j/n;p.push(...B(x,y,h(x,y)).toArray())}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;ix.push(q,q+1,q+n+2,q,q+n+2,q+n+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g}
const H=(x,y)=>{const k=v=>Math.max(0,Math.min(1,v));return -.30*k((-y+.3)/.9)-.05*k((-y-2)/14)+.45*k((-y-31)/10)-.9*k((y-20)/60)+2.3*k((y-46)/34)}
// the lawn behind, as you walk on it
export const yardH=(x,y)=>H(x,y)-.29
const again=async(f,n=4)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(r=>setTimeout(r,i*800))}}
// standing blades of grass, each coloured like the spot of lawn it grows from; far away they sink into the picture
function blades(img,R,few){
  const w=920,h=Math.round(w*(R[3]-R[2])/(R[1]-R[0])),c=document.createElement('canvas');c.width=w;c.height=h;const x2=c.getContext('2d',{willReadFrequently:true});x2.drawImage(img,0,0,w,h);const px=x2.getImageData(0,0,w,h).data,n=few?26000:150000,back=R[2]>5,P=[],C=[],T=[];let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
  for(let i=0;i<n;i++){const y=back?15.6+(few?7:15)*rn():R[2]+.4+(R[3]-R[2]-1.2)*rn(),x=back?(few?-7+7*rn():-10.5+16*rn()):few?-2+7*rn():R[0]+(R[1]-R[0])*rn(),a=Math.min(w-1,Math.floor((x-R[0])/(R[1]-R[0])*w)),b=Math.min(h-1,Math.floor((R[3]-y)/(R[3]-R[2])*h)),k=(b*w+a)*4,r=px[k],g=px[k+1],l=px[k+2];if(!(g>r*1.05&&g>l*1.35&&g>14))continue
    const z=H(x,y)+.008-(back?.29:0),cr=lin(r),cg=lin(g),cb=lin(l);for(let j=0;j<2;j++){const an=rn()*6.283,L=.032+.045*rn(),wd=.0022+.002*rn(),bx=x+(rn()-.5)*.03,by=y+(rn()-.5)*.03,ln=(rn()-.3)*.03,s=.85+.5*rn(),ca=Math.cos(an),sa=Math.sin(an);P.push(bx-sa*wd,z,-(by+ca*wd),bx+sa*wd,z,-(by-ca*wd),bx+ca*ln,z+L,-(by+sa*ln));C.push(cr*.8,cg*.8,cb*.8,cr*.8,cg*.8,cb*.8,cr*1.35*s,cg*1.3*s,cb*1.1*s);T.push(0,0,L)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('col',new THREE.Float32BufferAttribute(C,3));g.setAttribute('up',new THREE.Float32BufferAttribute(T,1))
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{g:gain},vertexShader:'attribute vec3 col;attribute float up;varying vec3 c;void main(){vec3 p=position;float d=distance(p,cameraPosition);p.y-=up*smoothstep(5.,11.,d)+up*.0;c=col;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`uniform float g;varying vec3 c;void main(){gl_FragColor=vec4(c*2.*g,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.userData.grass=1;m.frustumCulled=false;return m}
// trees, tall grass and the fence stand by themselves: each its own picture, turned toward you, so nothing smears over the lawn
function cards(t,J){const P=[],U=[],C=[],W=[],I=[];const put=(c,x,y,s)=>{const [a,b,d,e]=c.u,n=P.length/3,z=H(x,y)+(y>11?-.02:0)+c.z;for(const [i,j] of[[-1,0],[1,0],[1,1],[-1,1]]){P.push(x,z+j*c.h,-y);U.push(i<0?a:d,j?e:b);C.push(i*c.w/2);W.push(s)}I.push(n,n+1,n+2,n,n+2,n+3)}
  for(const c of J){if(c.strip)for(let m=-4;m<5;m++)put({...c,w:c.w+.02,u:m&1?[c.u[2],c.u[1],c.u[0],c.u[3]]:c.u},c.x+m*c.w,c.y,1);else put(c,c.x,c.y,0)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('o',new THREE.Float32BufferAttribute(C,1));g.setAttribute('st',new THREE.Float32BufferAttribute(W,1));g.setIndex(I)
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,alphaToCoverage:true,uniforms:{t:{value:t},g:gain,so:soft},vertexShader:'attribute float o,st;varying vec2 v;varying float s_;void main(){v=uv;s_=st;vec3 p=position;vec2 d=p.xz-cameraPosition.xz;d=st>.5?vec2(0.,-1.):normalize(d);p.x+=-d.y*o;p.z+=d.x*o;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`uniform sampler2D t;uniform float g,so;varying vec2 v;varying float s_;void main(){vec4 k=texture2D(t,v);k.rgb*=mix(vec3(1.),vec3(.50,.45,.36),s_);float a=clamp((k.a-.42)/max(fwidth(k.a),.0001)+.5,0.,1.);if(a<.02)discard;vec3 q_=k.rgb*2.*g;float l_=dot(q_,vec3(.3,.59,.11));q_*=l_>.9&&so>.5?(.9+(1.-exp(-(l_-.9)*.55))*1.1)/l_:1.;gl_FragColor=vec4(q_,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.frustumCulled=false;m.renderOrder=-3;return m}
// the volleyball net: dark cord in ten-centimetre squares, a tape along the top, hanging a little
export const NET=[-2.2,21.0,30.2]
function net(){const [x,a,b]=NET,n=40,P=[],U=[],I=[];for(let i=0;i<=n;i++){const u=i/n,y=a+(b-a)*u,z=yardH(x,y),s=.10*4*u*(1-u);for(const j of[0,1]){P.push(x+.03*Math.sin(u*9)*(1-j),z+(j?2.40:1.42)-s*(j?.8:1.1),-y);U.push(u*(b-a),j*.98)}if(i<n){const k=i*2;I.push(k,k+2,k+3,k,k+3,k+1)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I)
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{g:gain},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float g;varying vec2 v;float ln(float c,float w){float p=.098,f=max(fwidth(c),1e-5),d=abs(fract(c/p+.5)-.5)*p;return mix(clamp((w*.5+f*.5-d)/f,0.,1.)*min(1.,w/f*1.2+.0),w/p,smoothstep(p*.3,p*.9,f));}void main(){float a=1.-(1.-ln(v.x,.0036))*(1.-ln(v.y,.0036));float f=fwidth(v.y);float tp=smoothstep(.935-f,.935+f,v.y),bt=1.-smoothstep(.012-f,.012+f,v.y);a=max(a,max(tp,bt*.8));vec3 c=mix(vec3(.016,.018,.022),vec3(.10,.10,.095),tp);gl_FragColor=vec4(c*g*.8,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.renderOrder=3;return m}
// a house as a plain solid with a gable roof (ridge along the street)
const solid=h=>{const [x0,x1,y0,y1,e,r,t]=h,z=-.7,b=.15,m=(y0+y1)/2,Q=quad;if(t){const c=(x0+x1)/2-.4,d=c+.8,o=.4,A=[x0-o,y0-o,e],B_=[x1+o,y0-o,e],C=[x1+o,y1+o,e],D=[x0-o,y1+o,e],P=[c,m,r],R=[d,m,r];return[Q([x0,y0,z],[x1,y0,z],[x1,y0,e],[x0,y0,e]),Q([x0,y0,z],[x0,y1,z],[x0,y1,e],[x0,y0,e]),Q([x1,y0,z],[x1,y1,z],[x1,y1,e],[x1,y0,e]),Q(A,B_,R,P),Q(C,D,P,R),Q(D,A,P,P),Q(B_,C,R,R),Q([x0,y1,z],[x1,y1,z],[x1,y1,e],[x0,y1,e])]}const q=[Q([x0,y0,z],[x1,y0,z],[x1,y0,e],[x0,y0,e]),Q([x0,y1,z],[x1,y1,z],[x1,y1,e],[x0,y1,e]),Q([x0-b,y0-.35,e-.2],[x1+b,y0-.35,e-.2],[x1+b,m,r],[x0-b,m,r]),Q([x0-b,y1+.35,e-.2],[x1+b,y1+.35,e-.2],[x1+b,m,r],[x0-b,m,r])];for(const x of[x0,x1])q.push(Q([x,y0,z],[x,y1,z],[x,y1,e],[x,y0,e]),Q([x,y0,e],[x,y1,e],[x,m,r],[x,m,r]));return q}
export async function addOutside(S,url,ani=8,few=false){
  const tl=new THREE.TextureLoader(),T=n=>again(()=>tl.loadAsync(url+n)).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ani;return t}),G=new THREE.Group();G.name='outside'
  const [f,yd,sr,sd,bk,dk,by,cd]=await Promise.all(['out_front.webp','out_yard.webp','out_street.webp','out_side.webp','out_back.webp','out_deck.webp','out_back_yard.webp','out_cards.webp'].map(T)),CJ=await again(()=>fetch(url+'cards.json').then(q=>{if(!q.ok)throw 0;return q.json()}));const add=(g,m,o=0)=>{const q=new THREE.Mesh(g,m);q.renderOrder=o;q.frustumCulled=false;(m.userData.deck?OUT:m.userData.street?FR:IN).add(q);return q}
  const IN=new THREE.Group(),OUT=new THREE.Group(),FR=new THREE.Group();G.add(IN,OUT,FR);G.userData.FR=FR;FR.visible=false;G.userData.IN=IN;G.userData.OUT=OUT;OUT.visible=false
  const F=mat('front',f),K=mat('back',bk),D=mat('side',sd)
  // front: lawn and street, a backdrop at the house fronts, our garage wall
  const far=-41;add(ground(-75,85,far,-1.15,H,40),F);add(quad([-75,far,-1],[85,far,-1],[85,far,45],[-75,far,45]),F);add(quad([-75,far,-1],[-75,-1.2,-1],[-75,-1.2,45],[-75,far,45]),F);add(quad([85,far,-1],[85,-1.2,-1],[85,-1.2,45],[85,far,45]),F)
  // the ground close to the house: a picture taken straight down, laid on the lawn, walk and drive; it melts into the wide view at its edges
  const lay=(tx,R,h,n,f)=>{const m=new THREE.Mesh(ground(...R,h,n),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:{t:{value:tx},r:{value:new THREE.Vector4(...R)},f:{value:new THREE.Vector4(...f)},g:gain,so:soft},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform sampler2D t;uniform vec4 r,f;uniform float g,so;varying vec3 w;void main(){vec2 u=vec2((w.x-r.x)/(r.y-r.x),(-w.z-r.z)/(r.w-r.z));vec3 q_=texture2D(t,u).rgb*2.*g;float l_=dot(q_,vec3(.3,.59,.11));q_*=l_>.9&&so>.5?(.9+(1.-exp(-(l_-.9)*.55))*1.1)/l_:1.;float a=min(min(smoothstep(0.,f.x,-w.z-r.z),smoothstep(0.,f.y,r.w+w.z)),min(smoothstep(0.,f.z,w.x-r.x),smoothstep(0.,f.w,r.y-w.x)));gl_FragColor=vec4(q_,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.renderOrder=-8;m.frustumCulled=false;return m}
  const YR=[-8.6,9.8,-15.4,1.2],near=lay(yd,YR,(x,y)=>H(x,y)+.012,110,[2.2,.001,.5,.8]);G.add(near);G.userData.near=near;const BL=blades(yd.image,YR,few);G.add(BL);G.userData.blades=BL
  const BR=[-16,14,15,41],nb=lay(by,BR,(x,y)=>yardH(x,y)+.012,60,[.3,3,2.5,2.5]);OUT.add(nb,blades(by.image,BR,few));G.add(cards(cd,CJ),net())
  // standing in front of the house: one picture all round, on the lawn and street, the house fronts across the street, the neighbour's wall and a far dome
  const P=mat('street',sr);P.userData.street=1;P.uniforms.gn.value=1;const PS=mat('street',sr);PS.userData.street=1;PS.uniforms.gn.value=2;PS.depthWrite=false;const PH_=mat('street',sr);PH_.userData.street=1;for(const h of HS)for(const q of solid(h))add(q,PH_);add(ground(-61,61,far,1,H,60),P);add(ground(-61,-8,1,60,H,16),P);add(ground(9,61,1,60,H,16),P);const sky=new THREE.SphereGeometry(64,96,48);sky.translate(-.3,1.35,7);{const a=sky.attributes.position;for(let i=0;i<a.count;i++)if(a.getZ(i)>-far)a.setZ(i,-far)}add(sky,PS,-9)
  // side: neighbour's wall eight metres off
  add(ground(9.45,17.25,-6,40,H,16),D);add(ground(17.25,60,13.6,40,H,8),D);add(quad([17.25,-14,-.2],[17.25,13.65,-.2],[17.25,13.65,9],[17.25,-14,9]),D);add(quad([9.4,40,-2],[62,40,-2],[62,40,40],[9.4,40,40]),D);add(quad([62,13,-2],[62,40,-2],[62,40,40],[62,13,40]),D);add(quad([9.4,-6,-1],[17.25,-6,-1],[17.25,-6,30],[9.4,-6,30]),D)
  // back: long lawn, the houses on the rise behind
  add(ground(-75,75,11.55,76,yardH,60),K);add(quad([-75,76,-2],[75,76,-2],[75,76,55],[-75,76,55]),K);add(quad([-75,11.6,-2],[-75,76,-2],[-75,76,55],[-75,11.6,55]),K);add(quad([75,11.6,-2],[75,76,-2],[75,76,55],[75,11.6,55]),K)
  // standing on the deck: one picture all round, on the lawn, the neighbour's walls and a far dome, so the sky has no seams
  const E=mat('deck',dk);E.userData.deck=1;E.uniforms.gn.value=1;const ES=mat('deck',dk);ES.userData.deck=1;ES.uniforms.gn.value=2;ES.depthWrite=false;const EH=mat('deck',dk);EH.userData.deck=1;const shade=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{g:gain},vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:`uniform float g;varying vec3 w;void main(){float f=fract(w.y/.115),d=fwidth(w.y/.115),k=mix(1.-.35*smoothstep(.86,.97,f),.95,smoothstep(.2,.6,d));gl_FragColor=vec4(vec3(.185,.18,.15)*k*g,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});shade.userData.deck=1;HS.forEach((h,i)=>solid(h).forEach((q,k)=>add(q,i===0&&k>6?shade:EH)));/* the neighbour's back wall lies in the shade and the picture was taken almost along it */const h2=(x,y)=>H(x,y)-.29;add(ground(-61,61,11.55,60,h2,48),E);add(ground(9.45,61,-45,11.55,h2,24),E);add(ground(-61,-9.9,-45,11.55,h2,24),E)
  const dome=new THREE.SphereGeometry(62,96,48);dome.translate(-4.8,1.9,-14.8);add(dome,ES,-9)
  S.add(G);return G
}

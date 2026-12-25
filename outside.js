// The view through the windows: pictures of the yard and street (outside.py) thrown from their eye point onto simple shapes at the true distances, so near things slide against far ones as you walk
import * as THREE from 'three'
const B=(x,y,z)=>new THREE.Vector3(x,z,-y),rad=Math.PI/180
const V={front:{eye:[5.4,.4,2.05],face:180,hw:85,lo:-58,hi:30},side:{eye:[7.6,5.4,2.05],face:90,hw:80,lo:-50,hi:38},back:{eye:[-1.5,10.6,2.0],face:0,hw:88,lo:-42,hi:30},deck:{eye:[-4.8,14.8,1.9],face:0,hw:180,lo:-60,hi:90},street:{eye:[-.3,-7,1.35],face:180,hw:180,lo:-60,hi:90}}
export const gain={value:3},soft={value:1}   // soft 0: true brightness, used when the rooms photograph their own reflections
function mat(v,t,near){const q=V[v];return new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:!!near,depthWrite:!near,uniforms:{t:{value:t},e:{value:B(...q.eye)},a:{value:new THREE.Vector4(q.face*rad,q.hw*rad,q.lo*rad,q.hi*rad)},g:gain,so:soft},
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`uniform sampler2D t;uniform vec3 e;uniform vec4 a;uniform float g,so;varying vec3 w;void main(){${v==='side'?'if(cameraPosition.x<9.3){float k_=(9.3-cameraPosition.x)/(w.x-cameraPosition.x);if(cameraPosition.z+(w.z-cameraPosition.z)*k_>.95)discard;}/* seen through the front window: the street picture has this part */':''}vec3 d=normalize(w-e);float s=sin(a.x),c=cos(a.x);float x=d.x*c+d.z*s,y=d.x*s-d.z*c;/* x to the right, y ahead */
    vec2 u=vec2(atan(x,y)/a.y*.5+.5,(asin(d.y)-a.z)/(a.w-a.z));${v==='side'?'if(u.x<.002||u.x>.998)discard;':''}u=clamp(u,.0005,.9995);vec2 gx=dFdx(u),gy=dFdy(u);if(abs(gx.x)>.4)gx.x=0.;if(abs(gy.x)>.4)gy.x=0.;vec4 k=textureGrad(t,u,gx,gy);${near?'if(k.a<.02)discard;':''}
    vec3 q_=k.rgb*2.*g;float l_=dot(q_,vec3(.3,.59,.11));q_*=l_>.9&&so>.5?(.9+(1.-exp(-(l_-.9)*.55))*1.1)/l_:1.;gl_FragColor=vec4(q_,${near?'k.a':'1.'});#include <tonemapping_fragment>
#include <colorspace_fragment>
}`.replace('#include <tonemapping_fragment>','\n#include <tonemapping_fragment>')})}
const quad=(...p)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p.flatMap(q=>B(...q).toArray()),3));g.setIndex([0,1,2,0,2,3]);return g}
function ground(x0,x1,y0,y1,h,n=24){const p=[],ix=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*j/n;p.push(...B(x,y,h(x,y)).toArray())}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*(n+1)+i;ix.push(q,q+1,q+n+2,q,q+n+2,q+n+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g}
const H=(x,y)=>{const k=v=>Math.max(0,Math.min(1,v));return -.30*k((-y+.3)/.9)-.05*k((-y-2)/14)+.45*k((-y-31)/10)-.9*k((y-20)/60)}
const again=async(f,n=4)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(r=>setTimeout(r,i*800))}}
// standing blades of grass, each coloured like the spot of lawn it grows from; far away they sink into the picture
function blades(img,R,few){
  const w=920,h=Math.round(w*(R[3]-R[2])/(R[1]-R[0])),c=document.createElement('canvas');c.width=w;c.height=h;const x2=c.getContext('2d',{willReadFrequently:true});x2.drawImage(img,0,0,w,h);const px=x2.getImageData(0,0,w,h).data,n=few?26000:150000,P=[],C=[],T=[];let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
  for(let i=0;i<n;i++){const y=R[2]+.4+(R[3]-R[2]-1.2)*rn(),x=few?-2+7*rn():R[0]+(R[1]-R[0])*rn(),a=Math.min(w-1,Math.floor((x-R[0])/(R[1]-R[0])*w)),b=Math.min(h-1,Math.floor((R[3]-y)/(R[3]-R[2])*h)),k=(b*w+a)*4,r=px[k],g=px[k+1],l=px[k+2];if(!(g>r*1.05&&g>l*1.35&&g>14))continue
    const z=H(x,y)+.008,cr=lin(r),cg=lin(g),cb=lin(l);for(let j=0;j<2;j++){const an=rn()*6.283,L=.032+.045*rn(),wd=.0022+.002*rn(),bx=x+(rn()-.5)*.03,by=y+(rn()-.5)*.03,ln=(rn()-.3)*.03,s=.85+.5*rn(),ca=Math.cos(an),sa=Math.sin(an);P.push(bx-sa*wd,z,-(by+ca*wd),bx+sa*wd,z,-(by-ca*wd),bx+ca*ln,z+L,-(by+sa*ln));C.push(cr*.8,cg*.8,cb*.8,cr*.8,cg*.8,cb*.8,cr*1.35*s,cg*1.3*s,cb*1.1*s);T.push(0,0,L)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('col',new THREE.Float32BufferAttribute(C,3));g.setAttribute('up',new THREE.Float32BufferAttribute(T,1))
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{g:gain},vertexShader:'attribute vec3 col;attribute float up;varying vec3 c;void main(){vec3 p=position;float d=distance(p,cameraPosition);p.y-=up*smoothstep(5.,11.,d)+up*.0;c=col;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:`uniform float g;varying vec3 c;void main(){gl_FragColor=vec4(c*2.*g,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));m.frustumCulled=false;return m}
export async function addOutside(S,url,ani=8,few=false){
  const tl=new THREE.TextureLoader(),T=n=>again(()=>tl.loadAsync(url+n)).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ani;return t}),G=new THREE.Group();G.name='outside'
  const [f,yd,sr,sd,bk,dk]=await Promise.all(['out_front.webp','out_yard.webp','out_street.webp','out_side.webp','out_back.webp','out_deck.webp'].map(T));const add=(g,m,o=0)=>{const q=new THREE.Mesh(g,m);q.renderOrder=o;q.frustumCulled=false;(m.userData.deck?OUT:m.userData.street?FR:IN).add(q);return q}
  const IN=new THREE.Group(),OUT=new THREE.Group(),FR=new THREE.Group();G.add(IN,OUT,FR);G.userData.FR=FR;FR.visible=false;G.userData.IN=IN;G.userData.OUT=OUT;OUT.visible=false
  const F=mat('front',f),K=mat('back',bk),D=mat('side',sd)
  // front: lawn and street, a backdrop at the house fronts, our garage wall
  const far=-41;add(ground(-75,85,far,-1.15,H,40),F);add(quad([-75,far,-1],[85,far,-1],[85,far,45],[-75,far,45]),F);add(quad([-75,far,-1],[-75,-1.2,-1],[-75,-1.2,45],[-75,far,45]),F);add(quad([85,far,-1],[85,-1.2,-1],[85,-1.2,45],[85,far,45]),F)
  // the ground close to the house: a picture taken straight down, laid on the lawn, walk and drive; it melts into the wide view at its edges
  const YR=[-8.6,9.8,-15.4,1.2],gr=ground(YR[0],YR[1],YR[2],YR[3],(x,y)=>H(x,y)+.012,110),nm=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:{t:{value:yd},r:{value:new THREE.Vector4(...YR)},g:gain,so:soft},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform sampler2D t;uniform vec4 r;uniform float g,so;varying vec3 w;void main(){vec2 u=vec2((w.x-r.x)/(r.y-r.x),(-w.z-r.z)/(r.w-r.z));vec3 q_=texture2D(t,u).rgb*2.*g;float l_=dot(q_,vec3(.3,.59,.11));q_*=l_>.9&&so>.5?(.9+(1.-exp(-(l_-.9)*.55))*1.1)/l_:1.;float a=min(smoothstep(0.,2.2,-w.z-r.z),min(smoothstep(0.,.5,w.x-r.x),smoothstep(0.,.8,r.y-w.x)));gl_FragColor=vec4(q_,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const near=new THREE.Mesh(gr,nm);near.renderOrder=-8;near.frustumCulled=false;G.add(near);G.userData.near=near;const BL=blades(yd.image,YR,few);G.add(BL);G.userData.blades=BL
  // standing in front of the house: one picture all round, on the lawn and street, the house fronts across the street, the neighbour's wall and a far dome
  const P=mat('street',sr);P.userData.street=1;add(ground(-61,61,far,1,H,60),P);add(ground(-61,-8,1,60,H,16),P);add(ground(9,61,1,60,H,16),P);add(quad([17.25,1.4,-.6],[17.25,13.7,-.6],[17.25,13.7,5.5],[17.25,1.4,5.5]),P);const sky=new THREE.SphereGeometry(64,96,48);sky.translate(-.3,1.35,7);{const a=sky.attributes.position;for(let i=0;i<a.count;i++)if(a.getZ(i)>-far)a.setZ(i,-far)}add(sky,P,-9)
  // side: neighbour's wall eight metres off
  add(ground(9.45,17.25,-6,40,H,16),D);add(ground(17.25,60,13.6,40,H,8),D);add(quad([17.25,-14,-.2],[17.25,13.65,-.2],[17.25,13.65,9],[17.25,-14,9]),D);add(quad([9.4,40,-2],[62,40,-2],[62,40,40],[9.4,40,40]),D);add(quad([62,13,-2],[62,40,-2],[62,40,40],[62,13,40]),D);add(quad([9.4,-6,-1],[17.25,-6,-1],[17.25,-6,30],[9.4,-6,30]),D)
  // back: long lawn, trees at forty-five metres
  add(ground(-62,60,11.55,46,(x,y)=>H(x,y)-.29,40),K);add(quad([-62,46,-2],[60,46,-2],[60,46,45],[-62,46,45]),K);add(quad([-62,11.6,-2],[-62,46,-2],[-62,46,45],[-62,11.6,45]),K);add(quad([60,11.6,-2],[60,46,-2],[60,46,45],[60,11.6,45]),K)
  // standing on the deck: one picture all round, on the lawn, the neighbour's walls and a far dome, so the sky has no seams
  const E=mat('deck',dk);E.userData.deck=1;const h2=(x,y)=>H(x,y)-.29;add(ground(-61,61,11.55,60,h2,48),E);add(ground(9.45,61,-45,11.55,h2,24),E);add(ground(-61,-9.9,-45,11.55,h2,24),E)
  add(quad([17.25,1.4,-.6],[17.25,13.7,-.6],[17.25,13.7,5.5],[17.25,1.4,5.5]),E);add(quad([17.25,13.7,-.6],[28,13.7,-.6],[28,13.7,5.5],[17.25,13.7,5.5]),E);const dome=new THREE.SphereGeometry(62,96,48);dome.translate(-4.8,1.9,-14.8);add(dome,E,-9)
  S.add(G);return G
}

import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { cabins } from './cabin-data.js';
import { makeBody } from './coach-bodies.js';

const std=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.54,...opts});
const physical=(color,opts={})=>new T.MeshPhysicalMaterial({color,...opts});
const P={
  rubber:std('#17191c',{roughness:.94}), rim:std('#9da7ab',{roughness:.32,metalness:.82}),
  alloy:std('#363d46',{roughness:.34,metalness:.65}), black:std('#181818',{roughness:.31,metalness:.2}),
  seals:std('#20222a',{roughness:.78}), floor:std('#302b35',{roughness:.92}),
  vinyl:std('#363636',{roughness:.84}), leather:physical('#665064',{roughness:.68,sheen:.52,sheenColor:new T.Color('#ab92a1')}),
  upholstery:physical('#514758',{roughness:.83,sheen:.8,sheenColor:new T.Color('#926faa')}),
  piping:std('#916b5e'), belt:std('#2a2826'), liner:std('#464544'),
  pearl:std('#d5b8a4',{roughness:.33,metalness:.6}), steel:std('#716f6b',{roughness:.36,metalness:.74}),
  mesh:std('#171821',{roughness:.89}),
  white:std('#dae6ff',{emissive:'#b5d2ff',emissiveIntensity:2.2}),
  amber:std('#e7b48b',{emissive:'#ff8525',emissiveIntensity:1.3}),
  red:std('#e6475a',{emissive:'#ff1c4e',emissiveIntensity:1.4}),
  lilac:std('#9b7cef',{emissive:'#8156ef',emissiveIntensity:2.3}),
  rose:std('#ed83c2',{emissive:'#f95cbd',emissiveIntensity:1.9}),
  warm:std('#e6d3c6',{emissive:'#feb982',emissiveIntensity:.42})
};
let trimmed=false;
function upholsteryDetail(){
  if(trimmed)return;trimmed=true;
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'), pixels=ctx.createImageData(128,128);
  let seed=14931;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const shade=188+(seed>>>28)*2+(x%3===y%3?13:0);
    const i=(y*128+x)*4;
    pixels.data.set([shade,shade,shade,255],i);
  }
  ctx.putImageData(pixels,0,0);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);
  P.upholstery.bumpMap=t;P.upholstery.bumpScale=.027;P.upholstery.roughnessMap=t;
  P.leather.bumpMap=t;P.leather.bumpScale=.012;
}
const geometry=new Map();
function box(group,mat,w,h,d,x=0,y=0,z=0,r=0){
  const key=[w,h,d,r].map(v=>Math.round(v*1000)).join('/');
  if(!geometry.has(key))geometry.set(key,r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w*.48,h*.48,d*.48)):new T.BoxGeometry(w,h,d));
  const mesh=new T.Mesh(geometry.get(key),mat);mesh.position.set(x,y,z);group.add(mesh);return mesh;
}
function panel(group,mat,u,v,sample){
  const xyz=[],index=[];
  for(let j=0;j<=v;j++)for(let i=0;i<=u;i++)xyz.push(...sample(i/u,j/v));
  for(let j=0;j<v;j++)for(let i=0;i<u;i++){
    const k=j*(u+1)+i;index.push(k,k+1,k+u+1,k+1,k+u+2,k+u+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(index);g.computeVertexNormals();
  const obj=new T.Mesh(g,mat);group.add(obj);return obj;
}
function cylinder(group,mat,r,depth,x,y,z,axis='x',segments=42){
  const key=[r,depth,segments].join('/');
  if(!geometry.has(key))geometry.set(key,new T.CylinderGeometry(r,r,depth,segments));
  const mesh=new T.Mesh(geometry.get(key),mat);mesh.position.set(x,y,z);
  if(axis==='x')mesh.rotation.z=Math.PI/2;
  if(axis==='z')mesh.rotation.x=Math.PI/2;
  group.add(mesh);return mesh;
}
const emblems=new Map();
function badge(explorer=false){
  if(emblems.has(explorer))return emblems.get(explorer);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle=explorer?'#fff2d8':'#d9bca8';ctx.font=explorer?'800 64px system-ui':'700 58px system-ui';ctx.fillText('TRAVELLER',10,67);
  ctx.fillStyle='#d7cfc4';ctx.font='600 24px system-ui';ctx.fillText('T A M I L   N A D U',13,110);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const emblem=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
  emblems.set(explorer,emblem);return emblem;
}
function trimShape(group,mat,points,x,sign){
  const shape=new T.Shape();
  points.forEach(([a,b],i)=>i?shape.lineTo(a,b):shape.moveTo(a,b));
  shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:2,steps:1});
  const o=new T.Mesh(g,mat);o.rotation.y=-sign*Math.PI/2;o.position.x=x;group.add(o);return o;
}
function makeSeat(parent,x,z,seatWidth,id,driver=false,finish=P,variant=12){
  const seat=new T.Group();seat.position.set(x,0,z);seat.userData.seat=id;parent.add(seat);
  const w=seatWidth, leather=driver?P.vinyl:finish.leather;
  const extra=driver?0:variant===17?.025:variant===26?.037:0;
  box(seat,P.alloy,w*.61,.28,.45,0,1.33,-.015,.046);
  box(seat,leather,w,.194+extra,.602+extra,0,1.53,.04,.095);
  box(seat,finish.upholstery,w*.80,.097,.49+extra,0,1.618+extra*.47,.065,.047);
  box(seat,leather,w*.83,.073,.147,0,1.61+extra*.40,.277+extra*.45,.036);
  box(seat,leather,w,.724,.204,0,1.965,-.234,.101).rotateX(.115);
  box(seat,finish.upholstery,w*.74,.517,.092,0,1.968,-.127,.045).rotateX(.115);
  box(seat,finish.upholstery,w*.70,.132,.098,0,1.731,-.091,.046).rotateX(.10);
  for(const sign of [-1,1]){
    box(seat,leather,w*.15,.43,.12,sign*w*.405,1.905,-.104,.04).rotateX(.10);
    box(seat,finish.piping,.008,.36,.01,sign*w*.348,1.925,-.061,.004).rotateX(.10);
    box(seat,P.alloy,.034,.125,.08,sign*w*.447,1.626,-.102,.014);
    box(seat,leather,.052,.071,.355,sign*w*.447,1.704,.015,.025);
  }
  box(seat,leather,w*(variant===17?.90:.86),.239,.221,0,2.353,-.261,.107);
  box(seat,finish.upholstery,w*.63,.147,.069,0,2.359,-.147,.034);
  for(const y of [1.874,2.038]){
    box(seat,finish.piping,w*.49,.006,.010,0,y,-.072,.002).rotateX(.115);
  }
  const strap=box(seat,P.belt,.025,.46,.014,w*.036,1.905,-.059,.006);strap.rotation.z=.44;
  box(seat,P.red,.027,.022,.035,w*.29,1.650,.006,.009);
  return seat;
}
export function buildCoach(count=12){
  upholsteryDetail();
  const d=cabins[count]||cabins[12], L=d.length,W=d.width,X=W/2,H=d.height, F=L/2, front=F-.13, D=count===12?F-.40:F;
  const finish={leather:P.leather.clone(),upholstery:P.upholstery.clone(),piping:P.piping.clone()};
  finish.leather.color.set(d.leather);finish.upholstery.color.set(d.inset);finish.piping.color.set(d.piping);
  finish.leather.sheenColor.set(d.piping);
  finish.upholstery.sheenColor.set(d.leather);
  const floorMat=P.floor.clone();floorMat.color.set(d.floor);
  const ledA=P.lilac.clone(), ledB=P.rose.clone();
  ledA.color.set(d.lamp);ledA.emissive.set(d.lamp);
  ledB.color.set(d.lamp2);ledB.emissive.set(d.lamp2);
  const roof=new T.Group(),coach=new T.Group(),door=new T.Group(),seats=new T.Group(),wheels=[],windowPanels=[],windowBands=[];
  coach.add(roof,door,seats);
  const body=physical(d.paint,{roughness:.31,metalness:.47,clearcoat:.51,clearcoatRoughness:.28,side:T.DoubleSide});
  const bumper=physical('#262835',{roughness:.3,metalness:.49,clearcoat:.22,side:T.DoubleSide});
  const darkGlass=physical(d.theme==='forest'?'#30423d':d.theme==='amber'?'#483e37':'#253b54',{roughness:.2,metalness:.29,opacity:.65,transparent:true,depthWrite:false,side:T.DoubleSide});
  const windGlass=physical(d.theme==='forest'?'#445953':d.theme==='amber'?'#5e5047':'#3d5269',{roughness:.13,metalness:.31,opacity:.72,transparent:true,depthWrite:false,side:T.DoubleSide});
  const axles=[F-(count===26?2.45:count===12?.77:2.23),-F+1.29];
  const wheelRadius=count===26?.555:count===17?.520:.495;
  const arch=wheelRadius+.105;
  box(coach,P.black,W-.27,.25,L-.58,0,.65,0,.095);
  box(coach,floorMat,W-.16,.112,L-.35,0,1.15,0,.03);
  box(coach,floorMat,.41,.016,L-1.21,(count===26?0:.19),1.215,-.17,.007);
  const shell=makeBody(d.shell,{coach,roof,L,W,X,H,F,P,body,bumper,windGlass,box,panel,trimShape,windowPanels});
  for(const side of [-1,1]){
    const z=count===12?F-1.02:front-.27;
    box(coach,P.black,.10,.17,.25,side*(X+.126),2.17,z,.028).rotateY(side*.14);
    box(coach,P.steel,.3,.047,.061,side*(X+.006),2.225,z-.05,.02);
    if(count===26) {
      box(coach,P.black,.29,.46,.07,side*(X-.234),1.43,-F-.012,.029);
      box(coach,P.red,.135,.37,.037,side*(X-.202),1.45,-F-.056,.025);
      box(coach,P.red,.100,.039,.036,side*(X-.303),1.595,-F-.054,.014);
    }else{
      box(coach,P.red,.13,count===17?.52:.285,.036,side*(X-.124),1.39,-F-.016,.027);
      box(coach,P.amber,.09,.032,.037,side*(X-.124),1.16,-F-.017,.016);
    }
  }
  box(coach,body,W-.14,H-.69,.115,0,(H+.55)/2,-F+.039,.05);
  windowPanels.push(box(coach,darkGlass,W-(count===12?.44:.30),count===17?.59:.78,.02,0,H-.71,-F-.032,.009));
  box(coach,bumper,W-.09,.22,.205,0,.65,-F+.024,.085);
  const clip=count===12?1.09:0;
  box(roof,P.liner,W-.16,.067,L-.42-clip,0,H-.22,-.02-clip*.5,.03);
  for(const side of [-1,1]){
    box(roof,side<0?ledB:ledA,.029,.027,L-.83-clip,side*W*.30,H-.26,-.05-clip*.5,.01);
    box(roof,P.liner,.32,.114,L-1.31-clip,side*(X-.18),H-.48,-.16-clip*.5,.043);
    box(roof,P.warm,.026,.021,L-1.4-clip,side*(X-.32),H-.535,-.16-clip*.5,.008);
    for(let i=0;i<5;i++)box(roof,P.vinyl,.32,.015,.284,0,H-.264,(i-2)*(L-1.4-clip)/6-clip*.5,.006);
  }
  const doorZ=count===12?F-1.28:F-.63, doorWidth=count===12?.91:count===26?1.15:1.08, doorEnd=doorZ-doorWidth;
  for(const side of [-1,1]){
    const x=side*(X-.045-shell.glassInset), riser=1.64;
    const from=-F+.081,to=F-.168;
    const silhouette=[[side*from,riser],...(count===12?[[side*(F-1.22),riser],[side*to,1.263]]:[[side*to,riser]]),[side*to,.65]];
    for(let i=0;i<=164;i++){
      const z=to+(from-to)*i/164;
      const w=Math.min(...axles.map(a=>Math.abs(z-a)));
      const base=count===17?.71:count===26?.58:.65;
      const bottom=w<arch?Math.max(base,wheelRadius+Math.sqrt(arch*arch-w*w)):base;
      silhouette.push([side*z,bottom]);
    }
    trimShape(coach,body,silhouette,x,side);
    for(const z of axles){
      const points=[];for(let i=0;i<=23;i++){const a=Math.PI*i/23;points.push(new T.Vector3(side*(X+.022),wheelRadius+arch*Math.sin(a),z+arch*Math.cos(a)));}
      const ring=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),26,.018,6,false),P.seals);coach.add(ring);
      const wheel=new T.Group();wheel.position.set(side*(X-.141),wheelRadius,z);wheels.push(wheel);coach.add(wheel);
      cylinder(wheel,P.rubber,wheelRadius,.277,0,0,0);
      const tirewall=new T.Mesh(new T.TorusGeometry(wheelRadius-.06,.044,11,42),P.rubber);tirewall.rotation.y=Math.PI/2;tirewall.position.x=side*.113;wheel.add(tirewall);
      cylinder(wheel,P.rim,wheelRadius*.68,.052,side*.134,0,0);
      cylinder(wheel,P.alloy,wheelRadius*.50,.066,side*.153,0,0);
      cylinder(wheel,P.rim,wheelRadius*.245,.084,side*.164,0,0);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,yy=Math.sin(a)*wheelRadius*.56,zz=Math.cos(a)*wheelRadius*.56;
        cylinder(wheel,P.black,.033,.014,side*.169,yy,zz,'x',12);
      }
    }
    if(count===12){const bonnetSide=[[side*(F-1.28),1.65],[side*(F-.13),1.264],[side*(F-.13),.67],[side*(F-1.28),.67]];
      trimShape(coach,body,bonnetSide,side*(X-.09),side);
      panel(coach,darkGlass,8,7,(u,v)=>{
        const bottom=F-1.32+.46*u;
        const top=F-1.42+.15*u;
        return [side*(X-.09-.127*v*u),1.82+v*(H-2.01),bottom+(top-bottom)*v];
      });
    }
    const glazingEnd=Math.min(to,shell.sideFront);
    const bands=side>0?[[from,Math.min(doorEnd-.025,glazingEnd)],[doorZ+.017,glazingEnd]]:[[from,glazingEnd]];
    for(const [a,b] of bands){
      const mid=(a+b)/2,len=b-a; if(len<.015)continue;
      const bandStart=coach.children.length;
      box(coach,body,.095,.228,len,x,1.72,mid,.023);
      box(coach,P.black,.083,.046,len,x,1.847,mid,.015);
      box(coach,P.pearl,.023,.032,len-.025,side*(X+.015),1.755,mid,.008);
      box(coach,P.black,.081,.08,len,x,H-.26,mid,.024);
      const n=Math.max(1,Math.round(len/shell.windowSpan)),step=len/n;
      for(let i=0;i<n;i++){
        const center=a+step*(i+.5);
        windowPanels.push(box(coach,darkGlass,.039,H-2.13,Math.max(.052,step-.045),x, (H+1.57)/2,center,.018));
        box(coach,P.black,.10,H-2.13,.045,x,(H+1.57)/2,a+step*i,.017);
        if(len>1){box(coach,P.vinyl,.082,.191,.20,x-side*.057,H-.414,a+step*i+.13,.02);}
      }
      windowBands.push(...coach.children.slice(bandStart));
    }
    if(count===17){
      for(const [z,len] of [[-F+.48,.76],[.03,2.26],[F-.35,.37]])box(coach,P.seals,.078,.142,len,side*(X+.012),.815,z,.030);
      trimShape(coach,P.seals,[[side*(-F+.39),1.51],[side*(-F+.39),1.32],[side*(-.1),1.28],[side*(F-.39),1.55]],side*(X+.026),side);
    }else if(count===26){
      trimShape(coach,P.seals,[[side*(-F+.21),1.35],[side*(-F+.21),1.04],[side*(-F+1.22),1.05],[side*(-F+1.71),1.30]],side*(X+.026),side);
      for(let i=0;i<6;i++)box(coach,P.steel,.043,.016,1.01,side*(X+.035),1.114+i*.033,-F+.81,.005);
    }else{
      box(coach,P.black,.037,.098,L-1.28,side*(X+.007),1.29,-.23,.018);
    }
    // The tapered brushed-metal lines follow the skirt without touching wheel travel.
    trimShape(coach,P.steel,[[side*(-F+.42),1.449],[side*(-F+.42),1.39],[side*(.73),1.224],[side*(F-.50),1.271],[side*(.77),1.262]],side*(X+.026),side);
    // Lower luggage doors, small reflectors and accent details.
    for(let i=0;i<3;i++){
      const z=(i-1)*.81-.24;
      box(coach,P.alloy,.018,.31,.76,side*(X+.012),1.04,z,.009);
      box(coach,body,.022,.278,.718,side*(X+.025),1.04,z,.011);
      box(coach,P.seals,.029,.034,.13,side*(X+.037),1.128,z,.012);
    }
    const explorer=count===17;
    const art=new T.Mesh(new T.PlaneGeometry(explorer?1.72:1.28,explorer?.39:.32),badge(explorer));
    // The Explorer's raised black guard sits proud of the body panel.
    art.rotation.y=side*Math.PI/2;
    art.position.set(side*(X+(explorer?.095:.04)),explorer?1.43:1.39,explorer?-1.58:-.7);
    art.userData.detail='Traveller wordmark';coach.add(art);
    for(const z of [-F+.50,-.26,F-.46])box(coach,P.amber,.021,.031,.10,side*(X+.022),.778,z,.008);
  }
  door.position.set(X+.006,0,doorZ);
  box(door,body,.071,.58,doorWidth,.03,1.515,-doorWidth/2,.022);
  box(door,P.black,.085,.050,doorWidth,.04,1.824,-doorWidth/2,.017);
  box(door,P.black,.069,.075,doorWidth,.032,H-.264,-doorWidth/2,.016);
  windowPanels.push(box(door,darkGlass,.039,H-2.13,doorWidth-.09,.03,(H+1.58)/2,-doorWidth/2,.015));
  for(const z of [-doorWidth+.021,-.021])box(door,P.black,.078,H-2.03,.062,.037,(H+1.60)/2,z,.016);
  box(door,P.pearl,.029,.031,doorWidth-.04,.067,1.756,-doorWidth/2,.008);
  box(door,P.steel,.049,.044,.217,.087,1.727,-doorWidth+.19,.015);
  const entry=new T.Group();coach.add(entry);
  const stairLight=ledB.clone();
  stairLight.emissiveIntensity=.06;
  // Staggered anti-slip entry treads, edge markers and grab rail.
  for(let i=0;i<3;i++){
    const sx=X+.008-i*.164, sy=.59+i*.203, sz=doorZ-doorWidth*.51;
    box(entry,P.alloy,.29,.063,.84,sx,sy,sz,.014);
    box(entry,P.rubber,.24,.013,.74,sx,sy+.036,sz,.005);
    for(let j=0;j<5;j++)box(entry,P.steel,.014,.012,.70,sx+(j-2)*.039,sy+.044,sz,.003);
    box(entry,stairLight,.014,.024,.75,sx+.143,sy+.013,sz,.005);
  }
  cylinder(entry,P.steel,.025,.80,X-.142,1.69,doorZ-.108,'y',16);
  // Steering wheel and binnacle are on the driver's right in this forward-facing model.
  const driveX=-X*.54;
  box(coach,P.black,W-.21,.238,.415,0,1.535,D-.38,.08);
  box(coach,P.vinyl,.64,.174,.31,driveX,1.673,D-.47,.065);
  const wheelGroup=new T.Group();
  wheelGroup.position.set(driveX,1.83,D-.63);wheelGroup.rotation.x=-.43;coach.add(wheelGroup);
  const steering=new T.Mesh(new T.TorusGeometry(.161,.023,12,36),P.rubber);wheelGroup.add(steering);
  box(wheelGroup,P.vinyl,.102,.087,.065,0,0,0,.021);
  for(let j=0;j<3;j++){
    const angle=(j*120+30)*Math.PI/180;
    box(wheelGroup,P.steel,.029,.132,.023,Math.sin(angle)*.084,Math.cos(angle)*.084,0,.006).rotation.z=-angle;
  }
  cylinder(coach,P.black,.041,.205,driveX,1.83,D-.512,'z',18).rotation.x=1.32;
  for(const dx of [-.119,.116]){
    cylinder(coach,P.black,.084,.02,driveX+dx,1.728,D-.417,'z',26);
    cylinder(coach,P.rim,.070,.018,driveX+dx,1.728,D-.435,'z',26);
    cylinder(coach,P.vinyl,.062,.016,driveX+dx,1.728,D-.449,'z',26);
    box(coach,P.amber,.051,.008,.006,driveX+dx,1.729,D-.463,.002).rotation.z=.55;
  }
  box(coach,P.black,.28,.146,.034,.15,1.599,D-.61,.013);
  box(coach,P.steel,.244,.103,.012,.15,1.615,D-.631,.009);
  for(let j=0;j<3;j++)box(coach,P.black,.025,.022,.01,.08+j*.068,1.584,D-.641,.006);
  for(const [dx,ww] of [[-.13,.066],[0,.065],[.122,.047]]) {
    const pedal=box(coach,P.rubber,ww,.099,.027,driveX+dx,1.286,D-.71,.009);pedal.rotation.x=-.36;
    box(coach,P.steel,.025,.108,.026,driveX+dx,1.339,D-.667,.005).rotation.x=-.46;
  }
  makeSeat(coach,driveX,D-1.04,.48,null,true);
  // An underbody spare with a retaining bracket, clear of the passenger aisle.
  const spare=cylinder(coach,P.rubber,wheelRadius*.875,.18,0,.481,-F+.74,'y',36);
  cylinder(coach,P.alloy,wheelRadius*.55,.19,0,.481,-F+.74,'y',28);
  box(coach,P.steel,.76,.032,.095,0,.373,-F+.74,.011);
  spare.userData.detail='spare tyre';
  // Music hardware is visual only. Lighting remains steady (no strobe).
  const accents=[];
  const glowMat=ledA.clone();
  glowMat.emissiveIntensity=.7;
  const glowAlt=ledB.clone();
  glowAlt.emissiveIntensity=.47;
  for(const side of [-1,1]){
    const x=side*(X-.18), z=F-1.33;
    box(roof,P.black,.298,.232,.43,x,H-.55,z,.067);
    for(const offset of [-.096,.096]){
      cylinder(roof,P.steel,.067,.017,x-side*.167,H-.557,z+offset,'x',20);
      cylinder(roof,P.mesh,.058,.026,x-side*.18,H-.557,z+offset,'x',20);
    }
    accents.push(box(roof,side===1?glowMat:glowAlt,.021,.03,L-1.60,side*(X-.28),H-.595,-.17,.009));
    accents.push(box(coach,side===1?glowAlt:glowMat,.018,.020,L-1.9,side*(X-.145),1.226,-.25,.006));
  }
  const dome=new T.Mesh(new T.SphereGeometry(.102,18,10,0,Math.PI*2,Math.PI/2,Math.PI/2),P.steel);
  dome.position.set(0,H-.287,-.40);roof.add(dome);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    const dot=new T.Mesh(new T.SphereGeometry(.018,8,6),i%2?glowMat:glowAlt);
    dot.position.set(Math.sin(a)*.075,H-.343,-.40+Math.cos(a)*.075);roof.add(dot);
  }
  function setCabinLights(mode){
    glowMat.emissiveIntensity=mode==='party'?3.9:mode==='ambient'?1.55:0;
    glowAlt.emissiveIntensity=mode==='party'?3.4:mode==='ambient'?1.15:0;
    ledA.emissiveIntensity=ledB.emissiveIntensity=mode==='party'?2.8:mode==='ambient'?1.2:0;
    stairLight.emissiveIntensity=mode==='off'?.06:1.45;
  }
  const cols=count===26?[-.91,-.421,.421,.91]:[-X+.25,-X+.727,X-.25];
  const start=doorEnd-.28,end=-F+.74;
  d.rows.forEach((n,row)=>cols.forEach((x,i)=>{
    if(i<n)makeSeat(seats,x,T.MathUtils.lerp(start,end,row/Math.max(1,d.rows.length-1)),count===26?.418:count===17?.439:.417,'Row '+(row+1)+' '+String.fromCharCode(65+i),false,finish,count);
  }));
  function revealSeats(show){
    windowBands.forEach(mesh=>{mesh.visible=!show;});
    door.visible=!show;
    if(show)entry.visible=false;
  }
  return {coach,roof,door,entry,revealSeats,seats,wheels,windowPanels,glass:[darkGlass,windGlass],wheelRadius,setCabinLights,driveX,profile:d,aisle:count===26?0:.22,zFront:F,driverFront:D,doorCenter:doorZ-doorWidth/2};
}

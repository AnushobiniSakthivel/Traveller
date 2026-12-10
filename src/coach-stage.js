import * as T from 'three';
import { buildCoach } from './night-coach.js';
import { buildRoad, setup, cabinLighting, disc, shiftSky } from './night-world.js';

const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const mix=(a,b,k)=>a+(b-a)*k;
const ease=t=>t*t*(3-2*t);
const ramp=(t,start,end)=>ease(clamp((t-start)/(end-start)));
const lane=1.82;
const beats=[
  // Scroll, camera relative to the coach, target, field of view, framing on desktop/mobile.
  [0,[10,3.40,10.6],[0,1.56,.15],35,[-.215,.04],[0,-.19]],
  [.135,[10,3.55,9.0],[0,1.47,.36],38,[-.13,.035],[0,-.13]],
  [.30,[11.2,3.7,-7.6],[0,1.31,1.15],39,[-.12,.01],[0,-.09]],
  [.407,[5.45,2.65,3.05],[.85,1.86,2.14],42,[-.065,0],[0,-.05]],
  [.475,[2.9,2.26,2.15],[.65,1.97,2.06],54,[0,.01],[0,0]],
  [.535,[1.39,2.19,2.21],[0,2.03,2.19],66,[0,0],[0,0]],
  [.577,[.22,2.20,2.21],[.20,1.98,-2.8],70,[0,0],[0,0]],
  [.671,[.20,2.16,1.22],[.20,1.89,-3.15],70,[0,0],[0,0]],
  [.752,[.55,6.1,1.23],[0,1.35,-.95],58,[.11,.02],[0,-.05]],
  [.84,[1.5,11.9,3.05],[0,1.30,0],44,[.17,0],[0,-.08]],
  [.925,[7.3,4.55,9.6],[0,1.43,.85],38,[-.16,.025],[0,-.125]],
  [1,[10,5.1,13.5],[0,1.42,1.45],39,[-.17,.025],[0,-.135]],
];
function shot(p) {
  const i=beats.findIndex(b=>b[0]>p);
  if(i<1) return beats.at(-1).slice(1);
  const [a,b]=[beats[i-1],beats[i]], t=ease((p-a[0])/(b[0]-a[0]));
  return a.slice(1).map((v,j)=>Array.isArray(v)?v.map((n,k)=>mix(n,b[j+1][k],t)):mix(v,b[j+1],t));
}
export default function start(section,initial=12) {
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let renderer, drawId=0, shown=-1, prevWidth=0,prevHeight=0;
  const stage=section.querySelector('.coach-stage');
  const canvas=section.querySelector('canvas');
  try {renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});}
  catch { section.dataset.renderer='fallback'; return; }
  const scene=new T.Scene();
  const lighting=setup(renderer,scene);
  const camera=new T.PerspectiveCamera(42,1,.045,140);
  const fill=cabinLighting(scene);
  const models=new Map(),road=buildRoad();
  scene.add(road);
  let rig;
  const shadow=disc([4.75,10.7],'0,0,5',.74);
  scene.add(shadow);
  const contact=Array.from({length:4},()=>{
    const m=shadow.clone();
    m.scale.set(.19,.06,1);
    scene.add(m);return m;
  });
  const headGlow=disc([4.5,11.6],'255,255,255',.30);
  const tailGlow=disc([4,5],'255,255,255',.21);
  scene.add(headGlow,tailGlow);
  function choose(value){
    if(![12,17,26].includes(value)||rig?.seats.children.length===value)return;
    if(rig)scene.remove(rig.coach);
    if(!models.has(value))models.set(value,buildCoach(value));
    rig=models.get(value);scene.add(rig.coach);
    const profile=rig.profile;
    road.userData.setFleet(profile);
    lighting.setFleet(profile);
    headGlow.material.color.set(profile.theme==='violet'?'#bdc7ff':profile.theme==='forest'?'#deeee5':'#ffe1bf');
    tailGlow.material.color.set(profile.theme==='violet'?'#e95c9c':'#e65342');
    stage.dataset.fleet=profile.theme;
    stage.dataset.vehicle=profile.vehicle;
    stage.dataset.body=profile.shell;
    schedule();
  }
  const chapters=[...section.querySelectorAll('.coach-copy')], links=[...section.querySelectorAll('.coach-dots a')];
  const counter=section.querySelector('.coach-current');
  const progress=section.querySelector('.coach-progress i');
  function show(i) {
    if(i===shown)return;
    shown=i;
    chapters.forEach((el,k)=>{el.toggleAttribute('inert',k!==i);el.classList.toggle('is-active',k===i);});
    links.forEach((el,k)=>{if(i===k)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
    stage.dataset.chapter=String(i+1);
    counter.textContent=String(i+1).padStart(2,'0');
  }
  function draw() {
    drawId=0;
    if(reduce.matches||!['pending','webgl'].includes(section.dataset.renderer))return;
    const rect=section.getBoundingClientRect(),stageHeight=stage.clientHeight,w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h||!stageHeight||rect.bottom<-10||rect.top>innerHeight)return;
    if(w!==prevWidth||h!==prevHeight){
      renderer.setPixelRatio(Math.min(devicePixelRatio,w<680?1.35:1.6));
      renderer.setSize(w,h,false);prevWidth=w;prevHeight=h;
    }
    const {coach,roof,door,entry,wheels,seats,wheelRadius,glass,profile}=rig;
    const p=clamp(-rect.top/Math.max(1,section.offsetHeight-stageHeight));
    const chapter=p<.12?0:p<.395?1:p<.55?2:p<.738?3:p<.891?4:5;
    show(chapter);progress.style.transform='scaleX('+p+')';
    const distance=30*(1-Math.pow(1-clamp(p/.404),1.62))+19*ramp(p,.875,1);
    coach.position.set(lane,0,distance);
    shadow.position.set(lane,.008,distance);
    const extend=(profile.length-6.8)/2;
    shadow.scale.y=1+extend*.15;
    headGlow.position.set(lane,.009,distance+6.8+extend);
    tailGlow.position.set(lane,.009,distance-3.8-extend);
    wheels.forEach((w,i)=>{
      w.rotation.x=distance/wheelRadius;
      contact[i].position.set(lane+w.position.x,.009,distance+w.position.z);
    });
    door.rotation.y=-1.67*ramp(p,.391,.503)*(1-ramp(p,.792,.879));
    entry.visible=door.rotation.y<-.29;
    const cut=ramp(p,.68,.755)*(1-ramp(p,.845,.903));
    roof.position.set(-5.8*cut,.75*cut,0);
    roof.visible=cut<.991;
    rig.revealSeats(cut>.90);
    stage.dataset.cutaway=String(cut>.90);
    const inside=ramp(p,.522,.615)*(1-ramp(p,.79,.90));
    rig.setCabinLights(inside>.24?'ambient':'off');
    fill.set(distance,.27+inside*.83,false,profile);
    glass[0].opacity=.64-inside*.38;
    glass[1].opacity=.74-inside*.31;
    shiftSky(scene,.18+ramp(p,.389,.515)*.14+ramp(p,.875,1)*.31,profile);
    const [eye,target,fov,desk]=shot(p);
    const mobile=w/stageHeight<=.94 || w<=620;
    const framing=mobile?[0,.075]:desk;
    const wideShot=(1-ramp(p,.29,.43))+ramp(p,.79,.91);
    const artAspect=w/h;
    // Keep the coach in frame even in very tall 320px phone viewports.
    const fit=mobile?1+clamp((1.12-artAspect)*.72,0,.69)*wideShot:1;
    camera.fov=fov+(mobile?8+clamp((1-artAspect)*12,0,6)*wideShot:0);
    const scale=mobile?fit*(1-.115*wideShot):fit;
    const aboard=ramp(p,.36,.46)*(1-ramp(p,.74,.88));
    const overview=ramp(p,.735,.82)*(1-ramp(p,.875,.96));
    const streetFraming=(1-ramp(p,.28,.43))+ramp(p,.86,1);
    camera.fov+=extend*(mobile?8.2:2.6)*streetFraming;
    const viewX=framing[0]-(mobile?.013*extend*streetFraming:0);
    const crossing=ramp(p,.54,.62)*(1-ramp(p,.742,.805));
    const entered=ramp(p,.52,.58)*(1-ramp(p,.75,.82));
    const ez=eye[2]*scale + (rig.doorCenter-2.23)*aboard*(1-ramp(p,.59,.745)) + extend*.55*streetFraming;
    const tz=target[2] + (rig.doorCenter-2.23)*aboard*(1-ramp(p,.535,.577)) - extend*.64*entered;
    const ey=eye[1]*scale+(profile.height-3.02)*(.32*aboard+overview*2.7)+extend*overview*.56;
    const ex=eye[0]*scale+extend*(.63*streetFraming+.14*aboard)*(1-crossing)+(rig.aisle-.22)*crossing;
    camera.position.set(lane+ex,ey,distance+ez);
    camera.lookAt(lane+target[0]+(rig.aisle-.22)*entered,target[1]+(profile.height-3.02)*.23,distance+tz);
    camera.setViewOffset(w,h,w*viewX,h*framing[1],w,h);
    renderer.render(scene,camera);
    if(section.dataset.renderer==='pending')section.dataset.renderer='webgl';
    // Expose simple progress/geometry signals for regression verification.
    stage.dataset.brandmarks=String(rig.coach.children.filter(mesh=>mesh.userData.detail==='Traveller wordmark').length);
    stage.dataset.motion=[p.toFixed(3),distance.toFixed(2),door.rotation.y.toFixed(2),cut>.9?0:1,seats.children.length,(camera.position.x).toFixed(2),camera.position.y.toFixed(2),coach.position.x.toFixed(2)].join(',');
  }
  function schedule(){if(!drawId)drawId=requestAnimationFrame(draw);}
  function updatePreference(){
    section.dataset.renderer=reduce.matches?'reduced':'pending';
    if(reduce.matches) chapters.forEach(el=>el.removeAttribute('inert'));
    else {shown=-1;schedule();}
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();section.dataset.renderer='fallback';chapters.forEach(el=>el.removeAttribute('inert'));});
  canvas.addEventListener('webglcontextrestored',updatePreference);
  reduce.addEventListener('change',updatePreference);
  document.addEventListener('traveller:cabin',e=>choose(Number(e.detail)));
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);
  choose(initial);
  section.dataset.sceneReady = 'true';
  updatePreference();
}

import * as T from 'three';
import { buildCoach } from './night-coach.js';
import { setup,cabinLighting,disc } from './night-world.js';

export default function mountExplorer(figure,initial){
  const canvas=figure.querySelector('canvas'), section=figure.closest('#cabins');
  const status=section.querySelector('#active-seat');
  const controls=[...figure.querySelectorAll('[data-angle]')];
  const partyButton=figure.querySelector('#party-lights');
  const hotspot=figure.querySelector('.cabin-hotspot');
  const popover=figure.querySelector('#cabin-light-popover');
  const options=[...popover.querySelectorAll('[data-light]')];
  const lightStatus=figure.querySelector('.cabin-light-status');
  let lightMode='off';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});}
  catch{figure.dataset.viewer='fallback';return;}
  const scene=new T.Scene();const studio=setup(renderer,scene,true);
  scene.background=new T.Color('#1c172b');
  const lighting=cabinLighting(scene);lighting.set(.15,1.06);
  const camera=new T.PerspectiveCamera(42,1,.04,80);
  const floor=disc([13,12],'255,255,255',.27);scene.add(floor);
  const ray=new T.Raycaster(), mouse=new T.Vector2();
  const models=new Map();
  let pixelRatio=0;
  let model,count,angle='plan',selected,seatMesh=null,raf=0,notInView=true,restoreFrame;
  const markerMat=new T.MeshStandardMaterial({color:'#ffcbac',emissive:'#ffa466',emissiveIntensity:2.1});
  const marker=new T.Mesh(new T.TorusGeometry(.125,.018,10,30),markerMat);marker.rotation.x=-Math.PI/2;
  const goalPos=new T.Vector3(),goalLook=new T.Vector3(),look=new T.Vector3(),projected=new T.Vector3();
  function render(){
    raf=0;
    if(notInView||figure.dataset.viewer!=='webgl')return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const density=Math.min(devicePixelRatio,1.55);
    if(density!==pixelRatio){renderer.setPixelRatio(density);pixelRatio=density;}
    const dims=renderer.getSize(new T.Vector2());
    if(w!==dims.x||h!==dims.y)renderer.setSize(w,h,false);
    camera.aspect=w/h;
    if(angle==='cockpit'){
      goalPos.set(model.aisle,2.23,model.doorCenter-.77);
      goalLook.set(model.driveX*.76,1.61,model.driverFront-.47);
      camera.fov=63;
    }else if(angle==='inside'){
      goalPos.set(model.aisle,2.27,model.doorCenter+.54);
      goalLook.set(model.aisle,1.63,-model.zFront+.36);
      camera.fov=w<460?72:65;
    }else if(angle==='exterior'){
      const f=w/h<1.28?1.3:1;
      goalPos.set(8.3*f,4.25*f,(model.zFront+6)*f);
      goalLook.set(0,1.54,0);camera.fov=35;
    }else{
      const f=w/h<1.20?1.20:1.10;
      goalPos.set(2.3*f,(model.zFront*1.73+3.9)*f,3.7*f);
      goalLook.set(0,1.18,-.20);camera.fov=47;
    }
    const k=reduce.matches||restoreFrame?1:.24;
    restoreFrame=false;
    camera.position.lerp(goalPos,k);look.lerp(goalLook,k);
    model.roof.visible=angle!=='plan';
    const active=angle==='exterior'||angle==='cockpit'?'off':lightMode;
    model.setCabinLights(active);
    lighting.set(.15,active==='party'?1.69:active==='ambient'?1.02:.12,active==='party',model.profile);
    model.door.rotation.y=angle==='inside'||angle==='cockpit'?-1.6:0;
    model.entry.visible=model.door.rotation.y<-.29;
    model.revealSeats(angle==='plan');
    model.glass[0].opacity=angle==='exterior'?.61:angle==='inside'?.27:.32;
    model.glass[1].opacity=angle==='exterior'?.70:.37;
    camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();
    if(angle==='inside'){
      projected.set(0,model.profile.height-.34,-.4).project(camera);
      hotspot.style.left=Math.max(21,Math.min(79,(projected.x+1)*50))+'%';
      hotspot.style.top=Math.max(12,Math.min(44,(1-projected.y)*50))+'%';
    }
    marker.visible=!!seatMesh&&angle!=='exterior';
    renderer.render(scene,camera);
    if(camera.position.distanceTo(goalPos)>.022||look.distanceTo(goalLook)>.022)queue();
  }
  function queue(){if(!raf)raf=requestAnimationFrame(render);}
  function mode(next){
    if(angle!==next)restoreFrame=true; // Avoid flying through an uncut solid wall between independent viewer modes.
    angle=next;figure.dataset.angle=next;
    hotspot.hidden=next!=='inside';
    if(next!=='inside')setPopover(false);
    controls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.angle===angle)));
    queue();
  }
  function focusSeat(id){
    marker.removeFromParent();
    seatMesh=model?.seats.children.find(s=>s.userData.seat===id)||null;
    if(seatMesh){marker.position.set(0,2.55,-.23);seatMesh.add(marker);}
    if(angle==='exterior'||angle==='cockpit')mode('plan');
    if(selected)selected.removeAttribute('aria-current');
    selected=[...section.querySelectorAll('[data-seat]')].find(b=>b.dataset.seat===id);
    selected?.setAttribute('aria-current','true');
    status.textContent=seatMesh?id+' highlighted. Preview only.':'Select any seat to highlight it. No individual seat booking.';
    figure.dataset.focus=seatMesh?.userData.seat||'';
    queue();
  }
  function choose(value){
    const next=Number(value);
    if(![12,17,26].includes(next)||next===count)return;
    marker.removeFromParent();
    if(model)scene.remove(model.coach);
    if(!models.has(next))models.set(next,buildCoach(next));
    count=next;model=models.get(next);
    studio.setFleet(model.profile);
    floor.material.color.set(model.profile.horizon);
    markerMat.color.set(model.profile.lamp2);
    markerMat.emissive.set(model.profile.lamp);
    figure.dataset.body=model.profile.shell;
    figure.dataset.fleet=model.profile.theme;
    scene.add(model.coach);
    figure.dataset.seats=String(model.seats.children.length);
    focusSeat(null);mode('plan');restoreFrame=true;queue();
  }
  controls.forEach(b=>b.addEventListener('click',()=>mode(b.dataset.angle)));
  function setPopover(open,restore=false){
    popover.hidden=!open;
    hotspot.setAttribute('aria-expanded',String(open));
    if(open){options.find(b=>b.dataset.light===lightMode)?.focus({preventScroll:true});}
    else if(restore&&!hotspot.hidden)hotspot.focus({preventScroll:true});
  }
  function setLight(mode){
    lightMode=mode;
    figure.dataset.lighting=mode==='off'?'regular':mode;
    figure.dataset.cabinLights=mode;
    options.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.light===mode)));
    partyButton.setAttribute('aria-pressed',String(mode==='party'));
    lightStatus.textContent={off:'Cabin lights off.',ambient:'Ambient cabin and step lights on.',party:'Steady party lights on.'}[mode];
    queue();
  }
  hotspot.addEventListener('click',()=>{
    if(!popover.hidden){setPopover(false,true);return;}
    if(lightMode==='off')setLight('ambient');
    setPopover(true);
  });
  options.forEach(b=>b.addEventListener('click',()=>setLight(b.dataset.light)));
  popover.querySelector('[data-close-lights]').addEventListener('click',()=>setPopover(false,true));
  figure.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!popover.hidden){e.preventDefault();setPopover(false,true);}
  });
  document.addEventListener('pointerdown',e=>{
    if(!popover.hidden&&!e.target.closest('.cabin-hotspot, .cabin-light-popover'))setPopover(false);
  });
  partyButton.addEventListener('click',()=>{
    mode('inside');
    setLight(lightMode==='party'?'off':'party');
    setPopover(true);
  });
  section.addEventListener('click',e=>{
    const b=e.target.closest('[data-seat]');if(b)focusSeat(b.dataset.seat);
  });
  document.addEventListener('traveller:cabin',e=>choose(e.detail));
  canvas.addEventListener('click',e=>{
    if(angle==='exterior'||angle==='cockpit'||!model)return;
    const r=canvas.getBoundingClientRect();
    mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(mouse,camera);
    const nearest=ray.intersectObjects(model.seats.children,true).find(h=>h.object!==marker);
    if(!nearest)return;
    let seat=nearest.object;while(seat&&!seat.userData.seat)seat=seat.parent;
    if(seat)focusSeat(seat.userData.seat);
  });
  const io=new IntersectionObserver(([entry])=>{
    notInView=!entry.isIntersecting;if(!notInView)queue();
  },{rootMargin:'80px'});
  io.observe(figure);
  new ResizeObserver(queue).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();figure.dataset.viewer='fallback';});
  canvas.addEventListener('webglcontextrestored',()=>{figure.dataset.viewer='webgl';queue();});
  figure.dataset.viewer='webgl';
  setLight('off');
  choose(initial);mode('plan');
}

import * as T from 'three';
const maps = new Map();
const PI=Math.PI;
const color=(hex)=>new T.Color(hex);
export function setup(renderer,scene,studio=false){
  const bg=new T.Color('#161324');
  scene.background=bg;
  if(!studio)scene.fog=new T.FogExp2('#181728',.018);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=studio?1.32:1.37;
  function reflections(isViolet){
    if(maps.has(isViolet)) return maps.get(isViolet);
    const c=document.createElement('canvas');c.width=512;c.height=256;
    const ctx=c.getContext('2d');
    const sky=ctx.createLinearGradient(0,0,0,256);
    const stops=isViolet?['#8e8fb0','#454b69','#222135','#28212b']:['#a3a3a3','#585858','#2b2b2b','#373737'];
    [0,.30,.59,1].forEach((pos,i)=>sky.addColorStop(pos,stops[i]));
    ctx.fillStyle=sky;ctx.fillRect(0,0,512,256);
    for(const[x,y,r,base]of [[105,93,81,'174,197,255'],[316,93,85,'199,151,207'],[440,153,42,'245,182,151']]){
      const tone=isViolet?base:'202,202,202';
      const g=ctx.createRadialGradient(x,y,1,x,y,r);
      g.addColorStop(0,'rgba('+tone+',1)');g.addColorStop(1,'rgba('+tone+',0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    ctx.fillStyle=isViolet?'#d8e3ff':'#dfdfdf';ctx.fillRect(67,40,142,8);ctx.fillStyle=isViolet?'#f9afcb':'#bdbdbd';ctx.fillRect(297,84,81,10);
    const map=new T.CanvasTexture(c);map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace;
    maps.set(isViolet,map);return map;
  }
  scene.environment=reflections(true);scene.environmentIntensity=studio?.94:.67;
  const hemi=new T.HemisphereLight('#dce5ff','#6b4972',studio?2.1:1.80);scene.add(hemi);
  function directional(c,i,xyz){
    const l=new T.DirectionalLight(c,i);l.position.set(...xyz);scene.add(l);return l;
  }
  const lead=directional('#e1e3ff',studio?3.45:3.05,[6,8,7]);
  const rim=directional('#b296ff',studio?2.8:2.55,[-6,4,-4]);
  const warm=directional('#ffb199',studio?1.35:1.25,[1,2,5]);
  return {setFleet(profile){
    const colors={
      violet:['#dce5ff','#6b4972','#e1e3ff','#b296ff','#ffb199'],
      forest:['#e2f5e8','#304a3b','#f3fbeb','#a4e3c8','#e3f6d4'],
      amber:['#fff0dc','#523628','#fff3e4','#ffb77c','#ffd1a2']
    }[profile.theme];
    scene.environment=reflections(profile.theme==='violet');
    [hemi.color,hemi.groundColor,lead.color,rim.color,warm.color].forEach((c,i)=>c.set(colors[i]));
    if(studio)scene.background.set(profile.sky);
  }};
}
export function cabinLighting(scene){
  const violet=new T.PointLight('#a990ff',6.7,9,1.55);
  const warm=new T.PointLight('#ffc0a1',3.22,9,1.48);
  scene.add(violet,warm);
  return {set(z,boost=1,party=false,profile){
    violet.color.set(profile?.lamp||(party?'#9c62ff':'#b5a3e4'));
    warm.color.set(party&&profile?.theme==='violet'?'#ff5eb0':profile?.lamp2||'#ffc0a1');
    violet.position.set(-.53,2.64,z-1.22);violet.intensity=6.7*boost;
    warm.position.set(.51,2.61,z+.5);warm.intensity=3.22*boost;
  }};
}
export function disc(c,tone,opacity=1){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'), g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba('+tone+',1)');g.addColorStop(.28,'rgba('+tone+',.5)');g.addColorStop(1,'rgba('+tone+',0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const m=new T.Mesh(new T.PlaneGeometry(...c),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity,polygonOffset:true,polygonOffsetFactor:-2}));
  m.rotation.x=-PI/2;m.position.y=.012;return m;
}
export function buildRoad(){
  const root=new T.Group(), shadowColor='#0d1019';
  function slab(c,w,h,d,x,y,z,rest={}){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.72,...rest}));
    m.position.set(x,y,z);root.add(m);return m;
  }
  const land=slab('#161524',370,.06,390,0,-.12,0);
  const asphalt=slab('#252633',8.4,.064,380,0,-.035,0,{roughness:.56,metalness:.11});
  const grain=document.createElement('canvas');grain.width=grain.height=128;
  const g=grain.getContext('2d'), bytes=g.createImageData(128,128);
  let seed=4564;
  for(let i=0;i<bytes.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const n=144+(seed>>>27)*2;bytes.data.set([n,n,n,255],i);
  }
  g.putImageData(bytes,0,0);
  const texture=new T.CanvasTexture(grain);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(9,290);
  asphalt.material.roughnessMap=texture;
  asphalt.material.bumpMap=texture;
  asphalt.material.bumpScale=.013;
  const edges=[],curbs=[];
  for(const x of [-3.93,3.93]){
    edges.push(slab('#90889c',.068,.007,370,x,.001,0));
    curbs.push(slab('#222137',.26,.042,370,x*1.10,-.022,0));
  }
  const dash=new T.InstancedMesh(new T.BoxGeometry(.087,.006,2.28),new T.MeshStandardMaterial({color:'#b2a8b7',roughness:.82}),56);
  const dummy=new T.Object3D(), matrix=new T.Matrix4();
  for(let i=0;i<56;i++){dummy.position.set(0,.001,(i-28)*6.4);dummy.updateMatrix();dash.setMatrixAt(i,dummy.matrix);}
  root.add(dash);
  // Repeated amber light pools and poles provide real foreground parallax.
  const polemat=new T.MeshStandardMaterial({color:'#2c293a',roughness:.47,metalness:.5});
  const bulbmat=new T.MeshStandardMaterial({color:'#e6b7a1',emissive:'#ffb774',emissiveIntensity:4});
  const posts=24, poles=new T.InstancedMesh(new T.CylinderGeometry(.038,.06,6.48,10),polemat,posts);
  const tops=new T.InstancedMesh(new T.BoxGeometry(.75,.062,.17),bulbmat,posts);
  const arms=new T.InstancedMesh(new T.BoxGeometry(1.4,.072,.079),polemat,posts);
  const glows=[];
  for(let i=0;i<posts;i++){
    const side=i%2&&i!==9?1:-1, x=side*5.88,z=i*14-121;
    poles.setMatrixAt(i,matrix.makeTranslation(x,3.24,z));
    arms.setMatrixAt(i,matrix.makeTranslation(x-side*.67,6.38,z));
    tops.setMatrixAt(i,matrix.makeTranslation(x-side*1.30,6.349,z));
    const glow=disc([9,7],'255,255,255',.23);glow.position.set(x-side*2.55,.011,z);root.add(glow);
    const halo=disc([2.25,1.35],'255,255,255',.31);halo.rotation.set(0,side*.63,0);halo.position.set(x-side*1.3,6.35,z-.026);root.add(halo);glows.push(glow,halo);
  }
  root.add(poles,arms,tops);
  root.userData.setFleet=(fleet)=>{
    asphalt.material.color.set(fleet.road);
    land.material.color.set(fleet.field);
    blockmat.color.set(fleet.sky).multiplyScalar(.55);
    curbs.forEach(mesh=>mesh.material.color.set(fleet.field));
    const stripe=fleet.theme==='forest'?'#9faea3':fleet.theme==='amber'?'#b6a08a':'#b2a8b7';
    [dash,...edges].forEach(mesh=>mesh.material.color.set(stripe));
    glows.forEach(mesh=>mesh.material.color.set(fleet.street));
    bulbmat.color.set(fleet.street);
    bulbmat.emissive.set(fleet.street);
    polemat.color.set(fleet.field);
  };
  // Distant dark buildings and palms suggest the Tamil Nadu outskirts without distracting from the coach.
  const blockmat=new T.MeshStandardMaterial({color:shadowColor,roughness:.92});
  const buildings=new T.InstancedMesh(new T.BoxGeometry(1,1,1),blockmat,62);
  for(let i=0;i<62;i++){
    const d=(Math.sin(i*55.71)*.5+.5),h=1.9+d*7.35;
    dummy.position.set((i%2===0?1:-1)*(13+d*39),h/2,i*6-141);
    dummy.scale.set(2.4+d*5,h,3+d*5);dummy.updateMatrix();buildings.setMatrixAt(i,dummy.matrix);
  }
  root.add(buildings);
  const palm=new T.InstancedMesh(new T.CylinderGeometry(.05,.12,1,7),blockmat,34);
  const leaves=new T.InstancedMesh(new T.ConeGeometry(.37,1.47,4),blockmat,34*5);
  for(let i=0;i<34;i++){
    const sign=i%2?1:-1, x=sign*(7.2+(i%4)*2.1), z=i*9-79,h=3.7+(i%5)*.34;
    dummy.position.set(x,h/2,z);dummy.rotation.set(0,0,.08*sign);dummy.scale.set(1,h,1);dummy.updateMatrix();palm.setMatrixAt(i,dummy.matrix);
    for(let j=0;j<5;j++){
      const a=j*PI*.4+i;dummy.position.set(x+Math.cos(a)*.55,h,z+Math.sin(a)*.55);
      dummy.rotation.set(Math.sin(a)*1.09,a,Math.cos(a)*1.09);dummy.scale.set(1,1,.57);dummy.updateMatrix();leaves.setMatrixAt(i*5+j,dummy.matrix);
    }
  }
  root.add(palm,leaves);
  return root;
}
export function shiftSky(scene,p,profile){
  scene.background.set(profile?.sky||'#191528').lerp(color(profile?.horizon||'#393047'),p);
  if(scene.fog)scene.fog.color.copy(scene.background);
}

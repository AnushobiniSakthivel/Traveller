import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const material = (color, opts = {}) => new T.MeshStandardMaterial({color, roughness:.62, ...opts});
const mats = {
  ivory:material('#ddd7c7',{roughness:.32,metalness:.19}), trim:material('#242b2a'),
  copper:material('#a74f32',{metalness:.22}), glass:material('#70a5a4',{transparent:true,opacity:.28,depthWrite:false,roughness:.18,side:T.DoubleSide}),
  cream:material('#d9cbb2'), upholstery:material('#a16a4b'), inset:material('#704935'),
  floor:material('#4c4842'), rubber:material('#252525'), hubs:material('#9c9a8e',{metalness:.52}),
  lamp:material('#fff0c6',{emissive:'#ffb96c',emissiveIntensity:.65}), brake:material('#963728',{emissive:'#b82c15',emissiveIntensity:.32}),
  led:material('#ffe7c3',{emissive:'#ffe2b6',emissiveIntensity:.8})
};
const boxes = new Map();
function box(group, mat, w,h,d,x,y,z,r=0) {
  const key=[w,h,d,r].join('/');
  if (!boxes.has(key)) boxes.set(key,r ? new RoundedBoxGeometry(w,h,d,2,r) : new T.BoxGeometry(w,h,d));
  const m=new T.Mesh(boxes.get(key),mat); m.position.set(x,y,z);group.add(m);return m;
}
function label() {
  const c=document.createElement('canvas'); c.width=512;c.height=96;
  const g=c.getContext('2d');g.fillStyle='#2b322e';g.font='600 51px Georgia';
  g.fillText('Traveller',13,55);g.font='600 18px system-ui';g.fillStyle='#98472f';g.fillText('T A M I L   N A D U',16,83);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});
}
export function buildCoach() {
  const coach=new T.Group(), roof=new T.Group(), wheels=[];
  coach.add(roof);
  box(coach,mats.trim,2.03,.2,5.9,0,.60,0,.09);
  box(coach,mats.ivory,2.28,.55,6.76,0,.99,0,.14);
  box(coach,mats.floor,2.12,.085,6.53,0,1.295,0,.025);
  box(coach,mats.cream,.43,.016,4.7,.20,1.346,-.72);
  box(roof,mats.ivory,2.28,.28,6.74,0,2.99,-.03,.13);
  box(roof,mats.cream,2.14,.065,6.49,0,2.84,-.02,.028);
  for(const x of [-.69,.69]) {
    box(roof,mats.led,.04,.025,4.85,x,2.795,-.46,.01);
    box(roof,mats.cream,.38,.10,4.15,x*1.29,2.57,-.51,.035);
  }
  box(roof,mats.ivory,1.24,.13,1.67,0,3.16,-.74,.06);
  const mark=label();
  for(const side of [-1,1]) {
    const x=side*1.113;
    for(const [z,d] of side===1 ? [[-.77,5.0],[3.03,.52]] : [[0,6.65]]) {
      box(coach,mats.ivory,.09,.61,d,x,1.535,z,.018);
      box(coach,mats.copper,.015,.125,d-.06,side*1.167,1.41,z,.006);
      box(coach,mats.trim,.067,.08,d,x,1.88,z,.02);
    }
    for(const z of [-3.24,-2.05,-.91,.23,1.32,3.25]) box(coach,mats.ivory,.085,1.035,.092,x,2.36,z,.022);
    if(side===-1) for(const z of [2.32]) box(coach,mats.ivory,.085,1.02,.092,x,2.36,z,.02);
    for(const [z,d] of [[-2.64,1.09],[-1.48,1.06],[-.34,1.06],[.775,.99],...(side===-1 ? [[1.82,.9],[2.78,.81]] : [[3.07,.29]])])
      box(coach,mats.glass,.025,.91,d,x,2.38,z,.011);
    for(const z of [-2.17,2.13]) {
      const pivot=new T.Group();pivot.position.set(side*1.08,.50,z);coach.add(pivot);wheels.push(pivot);
      const wheel=new T.Mesh(new T.CylinderGeometry(.50,.50,.25,32),mats.rubber);
      wheel.rotation.z=Math.PI/2;pivot.add(wheel);
      const hub=new T.Mesh(new T.CylinderGeometry(.285,.285,.04,24),mats.hubs);
      hub.rotation.z=Math.PI/2;hub.position.x=side*.135;pivot.add(hub);
      for(let i=0;i<6;i++) {
        const a=i*Math.PI/3;
        box(pivot,mats.trim,.023,.047,.047,side*.159,Math.cos(a)*.17,Math.sin(a)*.17,.005);
      }
      box(coach,mats.trim,.038,.17,.64,side*1.16,1.069,z,.016);
    }
    box(coach,mats.trim,.39,.08,.09,side*1.22,2.18,3.04,.025);
    box(coach,mats.trim,.15,.29,.15,side*1.42,2.15,3.03,.045);
    const brand=new T.Mesh(new T.PlaneGeometry(1.58,.30),mark);
    brand.rotation.y=side*Math.PI/2;brand.position.set(side*1.174,1.65,-1.1);coach.add(brand);
  }
  for(const z of [-3.3,3.30]) {
    box(coach,mats.ivory,2.19,.65,.10,0,1.59,z,.04);
    box(coach,mats.glass,2.04,.89,.045,0,2.37,z,.018);
    box(coach,mats.trim,2.19,.14,.15,0,.89,z,.06);
    for(const x of [-.8,.8]) box(coach,z>0?mats.lamp:mats.brake,.44,.155,.07,x,1.14,z+Math.sign(z)*.09,.027);
  }
  box(coach,mats.trim,1.40,.20,.035,0,1.15,3.444,.014);
  for(let i=0;i<4;i++) box(coach,mats.hubs,1.24,.013,.012,0,1.09+i*.034,3.473);
  for(const y of [.84,1.04]) box(coach,mats.hubs,.39,.045,.94,.94,y,2.01,.018);
  const door=new T.Group();door.position.set(1.154,0,2.78);coach.add(door);
  box(door,mats.ivory,.072,.59,1.41,0,1.54,-.72,.015);
  box(door,mats.copper,.085,.118,1.41,.013,1.41,-.72,.008);
  box(door,mats.glass,.036,.87,1.34,0,2.36,-.72,.012);
  for(const z of [-1.39,-.055]) box(door,mats.ivory,.077,1.02,.072,0,2.36,z,.016);
  box(door,mats.trim,.083,.09,1.41,0,1.88,-.72,.011);
  box(door,mats.trim,.07,.04,.204,.057,1.776,-1.15,.009);
  box(coach,mats.trim,2.08,.27,.35,0,1.54,3.03,.07);
  const steering=new T.Mesh(new T.TorusGeometry(.17,.028,8,24),mats.trim);
  steering.rotation.x=-.7;steering.position.set(-.58,1.86,2.81);coach.add(steering);
  const seats=new T.Group();coach.add(seats);
  function seat(parent,x,z,mat=mats.upholstery) {
    const s=new T.Group();s.position.set(x,0,z);parent.add(s);
    box(s,mats.trim,.255,.30,.34,0,1.485,0,.034);
    box(s,mat,.435,.17,.54,0,1.69,0,.077);
    box(s,mat,.423,.57,.14,0,2.005,-.22,.058).rotation.x=.09;
    box(s,mats.inset,.29,.36,.028,0,2.01,-.137,.013);
    box(s,mat,.28,.228,.17,0,2.36,-.24,.071);
    for(const x2 of [-.226,.226]) box(s,mats.trim,.049,.058,.36,x2,1.87,.025,.022);
    box(s,mats.copper,.047,.035,.07,.161,1.792,.067,.013);
  }
  seat(coach,-.59,2.45,mats.trim);
  for(let i=0;i<4;i++) for(const x of [-.83,-.36,.79]) seat(seats,x,1-i*1.03);
  return {coach,roof,door,wheels,seats};
}
export function buildRoad() {
  const road=new T.Group();
  const roadMat=material('#514f4a'), ground=material('#b0a28d'), stripe=material('#ebe2d0'), kerb=material('#a79277');
  box(road,ground,420,.11,440,0,-.166,0);
  box(road,roadMat,7.6,.08,400,0,-.055,0);
  for(const x of [-3.58,3.58]) {
    box(road,stripe,.064,.011,390,x,-.012,0);
    box(road,kerb,.28,.034,390,x*1.13,-.027,0);
  }
  const dash=new T.InstancedMesh(new T.BoxGeometry(.083,.012,2.1),stripe,56);
  const dummy=new T.Object3D();
  for(let i=0;i<56;i++) {dummy.position.set(0,-.011,(i-28)*6.4);dummy.updateMatrix();dash.setMatrixAt(i,dummy.matrix);}
  road.add(dash);
  const posts=new T.InstancedMesh(new T.BoxGeometry(.104,.38,.095),stripe,42);
  for(let i=0;i<42;i++) {dummy.position.set(i%2?4.45:-4.45,.18,(Math.floor(i/2)-10)*11);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix);}
  road.add(posts);
  return road;
}

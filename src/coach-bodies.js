import * as T from 'three';

// Separate vehicle shells share the interactive chassis, driver equipment and seat rig.
export function makeBody(shell, ctx){
  const {coach,roof,L,W,X,H,F,P,body,bumper,windGlass,box,panel,trimShape,windowPanels}=ctx;
  const edge=u=>Math.abs(u*2-1);
  const x=(u,inset=.045)=>(u-.5)*2*(X-inset);
  const buildWindow=(curve)=> {
    panel(coach,P.black,22,12,(u,t)=>curve(u,t));
    windowPanels.push(panel(coach,windGlass,22,12,(u,t)=>{
      const [a,b,c]=curve(.032+u*.936,.07+t*.882);return [a,b,c+.024];
    }));
  };
  const beam=(w,h,x,y,z,rot=0)=>{
    box(coach,P.black,w+.092,h+.039,.148,x,y,z-.025,.047).rotation.z=rot;
    box(coach,P.white,w,h,.030,x,y,z+.056,Math.min(h*.35,.019)).rotation.z=rot;
  };
  const roofCurve=(width,start,end,shape)=>panel(roof,body,14,26,(u,v)=>{
    const z=start+(end-start)*v;
    return [(u-.5)*width,shape(v)-.14*Math.pow(edge(u),2.8),z];
  });
  const plate=(y,z)=>box(coach,P.pearl,.36,.092,.033,0,y,z,.011);
  function weekender(){
    // Compact van: low forward bonnet, sloping windshield and raised passenger roof behind it.
    panel(coach,body,20,12,(u,t)=>[x(u,.08)*(1-.045*(1-t)),.65+t*.68,F+.05-.19*edge(u)**2-.026*t]);
    panel(coach,body,22,16,(u,t)=>[x(u,.08+t*.016),1.295+.48*t*t-.11*edge(u)**2,F+.04-.86*t-.14*edge(u)**2]);
    const windshield=(u,t)=>[x(u,.108+.075*t),1.74+(H-1.98)*t-.13*edge(u)**2,F-.83-.57*t-.14*edge(u)**2];
    buildWindow(windshield);
    box(coach,bumper,W-.094,.206,.42,0,.657,F-.07,.09);
    box(coach,P.black,1.08,.31,.105,0,1.10,F+.038,.044);
    for(let i=0;i<4;i++)box(coach,P.steel,.98,.020,.026,0,1.18-i*.054,F+.099,.005);
    for(const k of [-1,1]){
      beam(.355,.053,k*.806,1.281,F-.022,k*.14);
      box(coach,P.amber,.103,.022,.021,k*.908,1.203,F-.008,.006);
      panel(coach,body,6,9,(u,v)=>{
        const y=1.27+.39*v*u;
        const z=F-.15-.97*u;
        return [k*(X-.075-u*.014),y,z];
      });
      const a=windshield(k>0?.65:.29,.049);
      box(coach,P.black,.38,.021,.026,a[0],a[1]-.017,a[2]+.058,.005).rotateZ(k*.18);
      const rim=[];
      for(let i=0;i<=12;i++){
        const [xx,yy,zz]=windshield(k===1?1:0,i/12);
        rim.push(new T.Vector3(xx+k*.015,yy,zz+.009));
      }
      coach.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rim),20,.034,7,false),body));
    }
    plate(.76,F+.136);
    box(roof,body,W-.12,.18,L-1.39,0,H-.067,-.61,.085);
    roofCurve(W-.136,-F+.12,F-1.16,v=>H+.092-.10*(Math.max(0,v-.79)*4.7)**2);
    for(const k of [-1,1])box(roof,P.seals,.067,.080,L*.52,k*(X-.21),H+.075,-.57,.028);
    return {sideFront:F-1.30,windowSpan:1.05,glassInset:.028,roofFrom:-F+.12,roofTo:F-1.13};
  }
  function explorer(){
    // Expedition silhouette: square fender line, short nose, exposed protective bumper and carrying rails.
    const front=F-.02;
    panel(coach,body,22,11,(u,t)=>[x(u,.053),.74+.98*t-.058*edge(u),front+.082-.15*edge(u)**2-.19*t*t]);
    buildWindow((u,t)=>[x(u,.07+.099*t),1.74+(H-1.94)*t,front-.153-.38*t-.13*edge(u)**2]);
    box(coach,bumper,W+.063,.258,.43,0,.733,front-.06,.096);
    box(coach,P.alloy,W*.66,.088,.155,0,.737,front+.163,.027);
    box(coach,P.black,1.14,.32,.132,0,1.186,front+.072,.055);
    for(let i=0;i<7;i++)box(coach,P.steel,.028,.192,.027,(i-3)*.135,1.185,front+.158,.009);
    for(const k of [-1,1]){
      beam(.09,.137,k*.894,1.22,front+.10);
      beam(.24,.020,k*.844,1.329,front+.112);
      box(coach,P.amber,.086,.028,.024,k*.95,.861,front+.101,.009);
    }
    plate(.91,front+.166);
    box(roof,body,W-.076,.175,L-.38,0,H-.044,-.08,.079);
    roofCurve(W-.10,-F+.16,F-.41,v=>H+.15-.12*(Math.max(0,v-.74)*3.9)**2);
    for(const k of [-1,1]){
      box(roof,P.black,.066,.097,L*.53,k*(X-.24),H+.145,-.42,.018);
      for(let z=-1.70;z<1.22;z+=.48)box(roof,P.alloy,.07,.075,.086,k*(X-.24),H+.212,z,.029);
      box(roof,P.steel,.064,.065,L*.55,k*(X-.24),H+.252,-.44,.022);
    }
    for(let z=-1.64;z<1.15;z+=.55)box(roof,P.alloy,W-.48,.052,.064,0,H+.235,z,.019);
    box(roof,P.black,W*.48,.22,2.10,0,H+.36,-.67,.093);
    return {sideFront:F-.36,windowSpan:1.42,glassInset:.004,roofFrom:-F+.15,roofTo:F-.39};
  }
  function grand(){
    // Touring coach: tall wraparound glass, round sculpted nose and linked lower light band.
    const curve=(u,t)=>[x(u,.062+.053*t),1.49+t*(H-1.66)-.073*edge(u)**2,F+.061-.36*edge(u)**2-.42*t*t];
    buildWindow(curve);
    panel(coach,body,28,13,(u,t)=>[x(u,.048),.61+.963*t,F+.055-.34*edge(u)**2+.060*Math.sin(Math.PI*t)]);
    for(const k of [-1,1]){
      const z=F-.109;
      beam(.49,.044,k*.82,1.222,z,k*.26);
      beam(.23,.031,k*.865,1.143,z+.023,k*.22);
      box(coach,P.amber,.074,.025,.028,k*1.035,1.245,z-.04,.008);
      const wing=box(coach,body,.41,.251,.38,k*(X-.247),.792,F-.23,.103);wing.rotateY(k*.43);
    }
    box(coach,bumper,W*.62,.196,.151,0,.812,F+.094,.075);
    for(let i=0;i<4;i++)box(coach,P.steel,W*.49,.011,.022,0,.863-i*.040,F+.179,.004);
    plate(.99,F+.135);
    box(roof,body,W-.044,.164,L-.37,0,H-.048,-.08,.077);
    roofCurve(W-.064,-F+.15,F-.26,v=>H+.16-.142*(Math.abs(v-.48)*1.95)**3);
    box(roof,body,W*.66,.132,L*.33,0,H+.119,-.52,.061);
    for(let i=0;i<8;i++)box(roof,P.seals,W*.51,.012,.027,0,H+.189,-.52+(i-3.5)*.083,.005);
    return {sideFront:F-.22,windowSpan:1.94,glassInset:.014,roofFrom:-F+.13,roofTo:F-.26};
  }
  return shell==='weekender'?weekender():shell==='explorer'?explorer():grand();
}

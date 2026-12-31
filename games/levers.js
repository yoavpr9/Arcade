// Lever game: two corridors, six levers in each. Every lever has a hidden partner on the other side.
// Raising a lever drops its partner, unless somebody holds the partner up (or, for a lone player, a clamp does).
// Two partners that are up together lock, and the light of one more corridor segment comes on.
(window.ARCADE=window.ARCADE||{}).levers=X=>{
  const {THREE,V,std,add,tex,clamp,rnd,scr,unscr,FL,CY,beep,noise,sparks,hands,S}=X;
  const g=new THREE.Group(),L=.74,UP=1.12,GRAB=.75,CLAMP_MS=20000;
  // wall line of the right side (mirrored for the left)
  const A=[4.75,1.2],D=[-.393,-.92],wp=(s,u,y,o=0)=>V(s*(A[0]+D[0]*u-.92*o),y,A[1]+D[1]*u+.393*o),rot=s=>-s*(Math.PI/2-.404);
  const panel=tex(512,512,(x,w,h)=>{x.fillStyle='#8d97a5';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){x.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'20,30,45'},${Math.random()*.07})`;x.fillRect(rnd(0,w),rnd(0,h),rnd(2,60),rnd(1,3));}
    x.strokeStyle='#3b4452';x.lineWidth=5;x.strokeRect(0,0,w,h);x.strokeRect(0,h/2,w,h/2);x.fillStyle='#4a5362';[[22,22],[w-22,22],[22,h/2-22],[w-22,h/2-22],[22,h/2+22],[w-22,h/2+22],[22,h-22],[w-22,h-22]].forEach(p=>{x.beginPath();x.arc(...p,7,0,7);x.fill();});
    x.fillStyle='rgba(120,70,30,.22)';for(let i=0;i<7;i++)x.fillRect(rnd(0,w),rnd(0,h*.5),rnd(3,9),rnd(60,220));},true);
  const pm=std('#aeb8c6',{map:panel,metalness:.35,roughness:.55}),dm=std('#20252e',{metalness:.4,roughness:.6}),blk=std('#2a2e37',{metalness:.55,roughness:.4}),worn=std('#4b463f',{metalness:.75,roughness:.35});
  const strips=[];// one light frame per pair: three in each corridor
  [1,-1].forEach(s=>{
    const w=add(new THREE.PlaneGeometry(9.4,5.6),pm.clone(),0,0,0,g);w.material.map=panel.clone();w.material.map.repeat.set(3.4,1);w.position.copy(wp(s,2.6,.35));w.rotation.y=rot(s);w.receiveShadow=true;
    [.35,.6,.85].forEach((y,i)=>{const p=add(new THREE.CylinderGeometry(.07,.07,9.4,10),i%2?worn:dm,0,0,0,g);p.position.copy(wp(s,2.6,2.05+y,.12));p.rotation.set(Math.PI/2,0,0);p.quaternion.setFromUnitVectors(V(0,1,0),V(s*D[0],0,D[1]));});
    // the corridor goes on behind the wall
    for(let k=0;k<5;k++){const z=-5.2-k*2.1,x=s*1.95;[[-1,0],[1,0]].forEach(([q])=>add(new THREE.BoxGeometry(.16,5.4,.3),dm,x+q*.95,.3,z,g));add(new THREE.BoxGeometry(2.1,.16,.3),dm,x,2.9,z,g);}
    for(let k=0;k<3;k++){const m=new THREE.MeshBasicMaterial({color:'#0c1016',fog:false}),q=new THREE.Group();const z=[.3,-2.4,-5.05][k],xi=[1.55,1.4,1.1][k],xo=A[0]+D[0]*((A[1]-z)/.92)-.12;
      add(new THREE.BoxGeometry(xo-xi,.09,.16),m,s*(xo+xi)/2,2.72,z,q);add(new THREE.BoxGeometry(.07,.05,.05),m,s*xi,2.72,z,q);g.add(q);
      const l=new THREE.PointLight('#bfe6ff',0,7,1.3);l.position.set(s*(xo+xi)/2,2.2,z+.5);g.add(l);strips.push({m,l,v:0});}
  });
  const floor=tex(256,256,x=>{x.fillStyle='#4d5563';x.fillRect(0,0,256,256);x.strokeStyle='#2c323d';x.lineWidth=6;x.strokeRect(0,0,256,256);x.fillStyle='#616b7b';for(let j=0;j<8;j++)for(let i=0;i<8;i++){x.save();x.translate(16+i*32,16+j*32);x.rotate((i+j)%2?.8:-.8);x.fillRect(-9,-2,18,4);x.restore();}},true);floor.repeat.set(9,14);
  {const f=add(new THREE.PlaneGeometry(14,22),std('#ffffff',{map:floor,metalness:.3,roughness:.6}),0,FL,-5,g);f.rotation.x=-Math.PI/2;f.receiveShadow=true;}
  add(new THREE.BoxGeometry(1.5,5.6,.5),dm,0,.3,-4.2,g);// pillar behind the face
  // ---- levers (slide reference: half-round base with a D handle)
  function lever(s,k){
    const u=[.95,3.15,5.65][k%3],sc=[1,1.1,1.28][k%3],y=(k<3?1.42:-1.02)+CY*.2,q=new THREE.Group();q.position.copy(wp(s,u,y,.1));q.rotation.y=-s*.55;q.scale.setScalar(sc);g.add(q);
    const plate=add(new THREE.BoxGeometry(.5,1.02,.1),blk,0,0,.02,q);plate.castShadow=true;
    const d=add(new THREE.CylinderGeometry(.3,.3,.2,28,1,false,0,Math.PI),blk,0,0,.06,q);d.rotation.set(0,0,Math.PI/2);d.castShadow=true;
    const arm=new THREE.Group();arm.position.z=.12;q.add(arm);// points along +Z when level
    const hm=std('#c9b48a',{metalness:.45,roughness:.4,emissive:'#ffffff',emissiveIntensity:0});
    const bar=(x0,z0,x1,z1,r=.045)=>{const a=V(x0,0,z0),b=V(x1,0,z1),m=add(new THREE.CylinderGeometry(r,r,a.distanceTo(b),10),hm,0,0,0,arm);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());m.castShadow=true;};
    bar(0,.1,0,.42,.06);bar(0,.42,-.2,.66);bar(0,.42,.2,.66);bar(-.2,.66,-.2,.8);bar(.2,.66,.2,.8);bar(-.22,.8,.22,.8,.06);
    const lm=new THREE.MeshBasicMaterial({color:'#ff2a2a',fog:false});add(new THREE.SphereGeometry(.075,14,10),lm,0,.66,.08,q);
    const cl=new THREE.Group();add(new THREE.BoxGeometry(.42,.14,.2),std('#ff2f45',{emissive:'#ff2f45',emissiveIntensity:.4}),0,0,0,cl);[-1,1].forEach(e=>add(new THREE.BoxGeometry(.07,.3,.22),std('#d9dee8',{metalness:.7,roughness:.3}),e*.24,.08,0,cl));cl.visible=false;q.add(cl);
    return {s,k,q,sc,arm,hm,lm,cl,a:-UP,up:false,held:null,lock:false,mate:null,clampT:0,hint:0};
  }
  const levers=[1,-1].flatMap(s=>[0,1,2,3,4,5].map(k=>lever(s,k)));
  const v=V(0,0,0),tip=l=>{l.q.updateWorldMatrix(true,false);return v.set(0,Math.sin(l.a)*L,.12+Math.cos(l.a)*L).applyMatrix4(l.q.matrixWorld).clone();};
  let locked=0,fails=0;
  const G={id:'levers',group:g,fisheye:true,fog:[11,21],face:[1.72,-1.6,.11],xr:[[.35,4.9],[-4.9,-.35]],levers,
    build(){locked=0;fails=0;const r=levers.slice(0,6),l=levers.slice(6).sort(()=>Math.random()-.5);
      levers.forEach(q=>{q.held=null;q.lock=false;q.clampT=0;q.hint=0;});
      r.forEach((q,i)=>{q.mate=l[i];l[i].mate=q;q.up=Math.random()<.5;l[i].up=!q.up;[q,l[i]].forEach(e=>e.a=e.up?UP:-UP);});
      strips.forEach(q=>q.v=0);},
    clear(){},
    step(now,dt,inside){
      const solo=X.solo(now,inside);
      hands.forEach(H=>{
        const l=H.item;
        if(l){
          const p=l.q.position,f=scr(p);
          if(!H.grip||!H.in||l.lock||Math.abs(H.x-f.x)>1.5){H.item=null;l.held=null;if(l.up&&!l.lock&&solo&&X.$('clip').checked&&!levers.some(q=>q.clampT)){l.clampT=now+CLAMP_MS;beep(500,.06,0,'square',.08);beep(760,.08,.06,'square',.08);}return;}
          const wy=unscr(H.x,H.y,p.z+.4).y,want=Math.asin(clamp((wy-p.y)/(L*l.sc),-.9,.9));l.a+=(want-l.a)*(1-Math.exp(-dt*16));
          if(!l.up&&l.a>.72)raise(l,now);else if(l.up&&l.a<-.3){l.up=false;noise(.06,.1);}
          return;
        }
        if(!H.grip){H.used=false;return;}if(H.used||!H.in)return;H.used=true;
        let b=null,m=GRAB;levers.forEach(q=>{if(q.lock||q.held||q.s!==(H.i?-1:1))return;const t=scr(tip(q)),d=Math.hypot(t.x-H.x,t.y-H.y);if(d<m){m=d;b=q;}});
        if(b){H.item=b;b.held=H;b.clampT=0;beep(420,.05);}
      });
      if(fails>=4&&X.say('leverFail'))fails=0;
      if(locked===6)X.win();
    },
    draw(now,dt){
      levers.forEach(l=>{
        if(l.clampT&&now>l.clampT){l.clampT=0;l.up=false;beep(300,.12,0,'triangle');}
        if(!l.held){const t=l.up?UP:-UP,k=1-Math.exp(-dt*(t<l.a?13:9)),was=l.a;l.a+=(t-l.a)*k;if(was>-.9&&l.a<=-.9&&!l.up)noise(.09,.22);}
        l.arm.rotation.x=-l.a;const hot=hands.some(H=>H.in&&!H.item&&!l.lock&&S.mode==='play'&&l.s===(H.i?-1:1)&&Math.hypot(scr(tip(l)).x-H.x,scr(tip(l)).y-H.y)<GRAB),hin=l.hint>now;
        l.hm.emissive.set(l.lock?'#3ddc97':'#ffffff');l.hm.emissiveIntensity=l.lock?.45:l.held?.35:hot?.28:hin?.3+.3*Math.sin(now/110):0;
        l.lm.color.set(l.lock?'#3dff9a':hin&&Math.sin(now/110)>0?'#ffffff':l.up?'#ffb02e':'#ff2a2a');
        l.cl.visible=!!l.clampT;if(l.clampT){l.cl.position.set(0,Math.sin(UP)*.45,.12+Math.cos(UP)*.45);l.cl.rotation.x=-UP;l.cl.position.x=l.clampT-now<5000?Math.sin(now/30)*.03:0;}
      });
      strips.forEach((q,i)=>{const on=i<locked;q.v+=((on?1:0)-q.v)*(1-Math.exp(-dt*3));const f=on&&q.v<.8&&Math.random()<.25?.2:1;q.m.color.setRGB(.05+q.v*f*.9,.07+q.v*f*1.1,.1+q.v*f*1.3);q.l.intensity=q.v*f*16;});
    },
    // the hand sticks to the handle it holds
    grip(H){return H.item?tip(H.item):null;},
    lights(now){return [1.05+locked*.09,1.25+locked*.06];},
    onStop(){levers.forEach(l=>{l.held=null;});},
    hint(inside,now){const l=levers.find(q=>q.held&&q.up)||levers.find(q=>!q.lock);if(l)l.hint=l.mate.hint=now+7000;return inside.length===1?'leverAlone':'leverHold';}
  };
  function raise(l,now){
    l.up=true;const m=l.mate;beep(520,.07,0,'square',.07);noise(.05,.15);
    if(m.up&&(m.held||m.clampT)){const who=[l,m].map(q=>q.held).filter(Boolean);[l,m].forEach(q=>{q.lock=true;q.clampT=0;if(q.held){q.held.item=null;q.held.used=true;q.held=null;}sparks(tip(q),30,'#7dffc0',3);});locked++;fails=0;[392,523,659,784].forEach((f,i)=>beep(f,.13,i*.07));X.progress('leverLock',who);}
    else if(m.up){m.up=false;fails++;beep(180,.16,.08,'sawtooth',.09);X.react('leverDrop',.5);}
  }
  return G;
};

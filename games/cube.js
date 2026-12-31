// Shape cube: a 3x3x3 grid that fills the screen, nine solids (balls, cubes, pyramids) and a faded copy of each one in its own cell.
// A solid stays wherever it is put down. One of them is too heavy for a single hand.
(window.ARCADE=window.ARCADE||{}).cube=X=>{
  const {THREE,V,std,add,clamp,beep,sparks,hands,S}=X;
  const N=3,C=V(2.62,1.52,1.4),R=C.clone().multiplyScalar(N/2),GRAB=1.05,SIZE=1.5,AX=['x','y','z'],g=new THREE.Group();g.position.set(0,.36,-1.15);g.rotation.set(.2,-.2,0,'XYZ');
  const ctr=(i,j,k)=>V((i+.5)*C.x-R.x,(j+.5)*C.y-R.y,(k+.5)*C.z-R.z),cellOf=p=>AX.map(a=>clamp(Math.floor((p[a]+R[a])/C[a]),0,N-1)),key=c=>c.join();
  // grid on the floor, the back and the left wall; faint lines through the inside
  {const p=[],q=[],L=(o,a,b)=>o.push(...a,...b);
    for(let i=0;i<=N;i++){const x=i*C.x-R.x,y=i*C.y-R.y,z=i*C.z-R.z;L(p,[x,-R.y,-R.z],[x,-R.y,R.z]);L(p,[-R.x,-R.y,z],[R.x,-R.y,z]);L(p,[x,-R.y,-R.z],[x,R.y,-R.z]);L(p,[-R.x,y,-R.z],[R.x,y,-R.z]);L(p,[-R.x,y,-R.z],[-R.x,y,R.z]);L(p,[-R.x,-R.y,z],[-R.x,R.y,z]);
      for(let j=0;j<=N;j++){const y2=j*C.y-R.y,z2=j*C.z-R.z,x2=j*C.x-R.x;L(q,[x,y2,-R.z],[x,y2,R.z]);L(q,[x,-R.y,z2],[x,R.y,z2]);L(q,[-R.x,y,z2],[R.x,y,z2]);}}
    [[p,'#8fd8ff',.8],[q,'#5aa0d8',.17]].forEach(([a,c,o])=>{const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.add(new THREE.LineSegments(e,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:o,fog:false,depthWrite:false})));});}
  const pyr=new THREE.ConeGeometry(.36,.5,4);pyr.rotateY(Math.PI/4);
  const GEO={ball:new THREE.SphereGeometry(.27,32,24),box:new THREE.BoxGeometry(.44,.44,.44),pyramid:pyr};
  const KIND=[['ball','#ff2d3f'],['ball','#ffd21f'],['ball','#2f6bff'],['box','#22c55e'],['box','#ff8a1f'],['box','#f1f4ff'],['pyramid','#a94dff'],['pyramid','#1fe0e8'],['pyramid','#ff6fc8']];
  const cellG=new THREE.BoxGeometry(C.x*.96,C.y*.96,C.z*.96),cellE=new THREE.EdgesGeometry(cellG);
  const items=KIND.map(([kind,color])=>{
    const geo=GEO[kind],heavy=color==='#f1f4ff',p=new THREE.Group(),m=std(color,{roughness:.32,emissive:color,emissiveIntensity:.25,fog:false});add(geo,m,0,0,0,p).castShadow=true;
    if(heavy)[[1,X.PCOL[0]],[-1,X.PCOL[1]]].forEach(([s,c])=>{const h=add(new THREE.TorusGeometry(.13,.04,10,20,Math.PI),std(c,{emissive:c,emissiveIntensity:.5,fog:false}),s*.22,0,0,p);h.rotation.z=-s*Math.PI/2;});
    const t=new THREE.Group(),fm=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.1,depthWrite:false,fog:false}),gm=new THREE.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.35,transparent:true,opacity:.32,depthWrite:false,fog:false}),em=new THREE.LineBasicMaterial({color,transparent:true,opacity:.6,fog:false});
    add(cellG,fm,0,0,0,t);const gh=add(geo,gm,0,0,0,t);gh.scale.setScalar(SIZE);t.add(new THREE.LineSegments(cellE,em));g.add(p,t);
    return {name:kind,color,heavy,p,m,t,gh,fm,gm,em,cell:null,home:null,pos:V(0,0,0),by:[],done:false,hint:0};});
  // a colored box and its shadows on the walls show where each hand is
  const cur=hands.map(H=>{const c=X.PCOL[H.i],q=new THREE.Group(),b=new THREE.LineSegments(cellE,new THREE.LineBasicMaterial({color:c,fog:false})),pm=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false,fog:false});
    const w=[[C.x,C.z],[C.x,C.y],[C.z,C.y]].map(([a,d])=>add(new THREE.PlaneGeometry(a*.95,d*.95),pm,0,0,0,q));w[0].rotation.x=-Math.PI/2;w[2].rotation.y=Math.PI/2;q.add(b);g.add(q);return {q,b,w};});
  const free=(p,me)=>{let b=null,m=1e9;const used=new Set(items.filter(i=>i!==me&&!i.by.length).map(i=>key(i.cell)));for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++){if(used.has(i+','+j+','+k))continue;const c=ctr(i,j,k),d=AX.reduce((s,a)=>s+((c[a]-p[a])/C[a])**2,0);if(d<m){m=d;b=[i,j,k];}}return b;};
  function put(it){
    const who=it.by;
    it.by.forEach(H=>{H.item=null;H.used=true;});it.by=[];it.cell=free(it.pos,it);
    if(key(it.cell)===key(it.home)){it.done=true;sparks(g.localToWorld(ctr(...it.cell)),34,it.color,3);[659,784,1047].forEach((f,i)=>beep(f,.12,i*.08));X.progress('cubeGood',who);if(items.every(q=>q.done))X.win();}
    else if(items.some(q=>q!==it&&!q.done&&key(q.home)===key(it.cell))){X.buzz(who);X.react('cubeWrong',.7);}
    else beep(300,.07,0,'triangle');
  }
  const mix=a=>a.sort(()=>Math.random()-.5);
  const G={id:'cube',group:g,fog:[10.4,15.5],face:[1.0,-6.2,.24],world:true,handSize:.75,xr:[[-R.x,R.x],[-R.x,R.x]],yr:[-R.y,R.y],zr:[-R.z,R.z],items,put,ctr,
    toWorld:H=>g.localToWorld(V(H.x,H.y,H.z)),
    build(){// one target and one loose solid in each of the nine lines of sight, never in the same cell
      const col=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)col.push([i,j]);const a=mix(col.slice()),b=a.slice(1).concat([a[0]]),hk=a.map(()=>Math.floor(Math.random()*N));
      items.forEach((it,n)=>{it.home=[...a[n],hk[n]];const t=hk[(n+1)%a.length],o=[0,1,2].filter(k=>k!==t);it.cell=[...b[n],o[Math.floor(Math.random()*o.length)]];it.pos.copy(ctr(...it.cell));it.by=[];it.done=false;it.hint=0;it.t.position.copy(ctr(...it.home));});},
    clear(){},onStop(){items.forEach(i=>i.by=[]);},
    step(now,dt,inside){
      hands.forEach(H=>{
        const it=H.item;
        if(it){if(!H.grip||!H.in){if(it.heavy&&it.by.length===1&&!it.lifted){it.by=[];H.item=null;}else put(it);it.lifted=false;}return;}
        if(!H.grip){H.used=false;return;}if(H.used||!H.in)return;H.used=true;
        const h=V(H.x,H.y,H.z);let b=null,m=GRAB;items.forEach(q=>{if(q.done||(q.by.length&&!q.heavy))return;const d=q.pos.distanceTo(h);if(d<m){m=d;b=q;}});
        if(b){H.item=b;b.by.push(H);beep(620,.08);if(b.heavy&&b.by.length===1){beep(120,.2,.05,'sawtooth',.09);X.react('heavy',1);}if(b.by.length===2){b.lifted=true;[523,784].forEach((f,i)=>beep(f,.1,i*.07));}}
      });
      items.forEach(it=>{if(!it.by.length)return;const a=it.by.map(H=>V(H.x,H.y,H.z));
        if(it.heavy){if(it.by.length<2){if(a[0].distanceTo(it.pos)>2){it.by[0].item=null;it.by=[];}return;}if(a[0].distanceTo(a[1])>3){put(it);it.lifted=false;return;}it.pos.lerp(a[0].add(a[1]).multiplyScalar(.5),1-Math.exp(-dt*12));}
        else it.pos.lerp(a[0],1-Math.exp(-dt*18));});
    },
    draw(now,dt){
      items.forEach((it,n)=>{const held=it.by.length>0;if(!held)it.pos.lerp(ctr(...it.cell),1-Math.exp(-dt*12));it.p.position.copy(it.pos);
        if(it.heavy&&it.by.length===1)it.p.position.x+=Math.sin(now/28)*.03;
        const near=!held&&!it.done&&S.mode==='play'&&hands.some(H=>H.in&&!H.item&&it.pos.distanceTo(V(H.x,H.y,H.z))<GRAB),hin=it.hint>now?.5+.5*Math.sin(now/110):0;
        it.p.rotation.y=it.gh.rotation.y=.45;if(!it.done&&!held)it.p.rotation.y+=Math.sin(now/900+n)*.4;it.gh.visible=!it.done;
        it.p.scale.setScalar(SIZE*(near||held?1.15:1));it.m.emissiveIntensity=it.done?.4+.12*Math.sin(now/300):held?.55:near?.5:.25+hin*.6;
        it.fm.opacity=it.done?.2:held?.2+.12*Math.sin(now/130):.1+hin*.25;it.em.opacity=it.done?.9:held?1:.55+hin*.45;it.gm.opacity=held?.55:.32;});
      cur.forEach((c,i)=>{const H=hands[i];c.q.visible=H.in&&S.mode==='play';if(!c.q.visible)return;const p=ctr(...cellOf(H));c.b.position.copy(p);c.w[0].position.set(p.x,-R.y+.01,p.z);c.w[1].position.set(p.x,p.y,-R.z+.01);c.w[2].position.set(-R.x+.01,p.y,p.z);});
    },
    lights(){return [1.5,1.7];},
    hint(inside,now){const left=items.filter(q=>!q.done);if(left.length===1&&left[0].heavy){left[0].hint=now+7000;return 'heavy';}const it=left.find(q=>q.by.length)||left.find(q=>!q.heavy)||left[0];it.hint=now+7000;return 'cubeHint';}
  };
  return G;
};

'use client';

import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

const layouts = [
  { tables: [[-3.3,-1.7,0],[0,-1.7,0],[3.3,-1.7,0],[-3.3,1.5,0],[0,1.5,0],[3.3,1.5,0],[-4,4,0],[0,4,1]], count:8, chairs: 'round', stage: false },
  { tables: [[-3.4,-2.8,1],[-1.1,-2.8,1],[1.2,-2.8,1],[3.5,-2.8,1],[-3.4,0,1],[-1.1,0,1],[1.2,0,1],[3.5,0,1]], count:8, chairs: 'rows', stage: true },
  { tables: [[-4,-3.2,0],[4,-3.2,0],[-4,3.2,0],[4,3.2,0],[-4,0,0],[4,0,0],[-1.8,4,0],[1.8,4,0]], count:5, chairs: 'round', stage: false },
  { tables: [[-4,3.8,1],[4,3.8,1],[-3,4.7,1],[-1,4.7,1],[1,4.7,1],[3,4.7,1],[-1,3.8,1],[1,3.8,1]], count:2, chairs: 'crowd', stage: true },
  { tables: [[-3.5,3.4,1],[-1.2,3.4,1],[1.2,3.4,1],[3.5,3.4,1],[-3.5,4.3,1],[-1.2,4.3,1],[1.2,4.3,1],[3.5,4.3,1]], count:8, chairs: 'rows', stage: false },
];

const scenes = [
  { name:'Wedding', line:'Round tables, a clear aisle and a floral welcome.', type:'Wedding reception', background:'#14241b', light:'#ffd99a', accent:'#c9a96b' },
  { name:'Conference', line:'Rows face the stage, podium and presentation screen.', type:'Conference', background:'#182522', light:'#f3f6ee', accent:'#bfcbbd' },
  { name:'Party', line:'A dance floor takes centre stage, with a DJ booth ready.', type:'Birthday celebration', background:'#26192d', light:'#d99cff', accent:'#d86b91' },
  { name:'Concert', line:'A broad stage, speakers and open space for the crowd.', type:'Concert', background:'#17152a', light:'#80aaff', accent:'#8772e2' },
  { name:'Funeral reception', line:'Quiet rows and a simple memorial table leave room to gather.', type:'Funeral reception', background:'#202421', light:'#e1e6dc', accent:'#a8b1a2' },
];

const sceneLights = scenes.map(({ light }) => new THREE.Color(light));
const sceneBackgrounds = scenes.map(({ background }) => new THREE.Color(background));

function chairPointsFor(layout) {
  const points = [];
  const mode = layout.chairs;
  layout.tables.slice(0, layout.count).forEach(([x, z], ti) => {
    const seats = mode === 'round' ? (ti < 6 ? 6 : 4) : mode === 'crowd' ? (ti < 3 ? 3 : 0) : 5;
    for (let k = 0; k < seats; k++) {
      let angle, px, pz;
      if (mode === 'round') { angle = k * Math.PI * 2 / seats; px = x + Math.cos(angle) * 1.1; pz = z + Math.sin(angle) * .7; }
      else if (mode === 'rows') { angle = 0; px = x + (k - 2) * .34; pz = z + 1.15; }
      else { angle = (k % 3 - 1) * .42; px = x + (k % 3 - 1) * .38; pz = z + 1.2 + Math.floor(k / 3) * .4; }
      points.push([px, pz, angle]);
    }
  });
  while (points.length < 48) {
    const n = points.length;
    if (mode === 'crowd') points.push([n % 2 ? 5.15 : -5.15, -3.7 + Math.floor(n / 2) * .34, 0]);
    else points.push([-5.1 + (n % 12) * .92, 5.1 + Math.floor(n / 12) * .38, 0]);
  }
  return points.slice(0, 48);
}

function ChairInstances({ progressRef }) {
  const seats = useRef(); const backs = useRef(); const legs = useRef();
  const temp = useMemo(() => new THREE.Object3D(), []);
  const pointsByLayout = useMemo(() => layouts.map(chairPointsFor), []);
  useFrame((state, delta) => {
    const p = progressRef.current;
    const scene = Math.min(4, Math.floor(p)); const blend = p - scene;
    const next = Math.min(4, scene + 1);
    const a = pointsByLayout[scene], b = pointsByLayout[next];
    const put=(mesh, count, part)=> {
      if(!mesh.current) return;
      for(let i=0;i<count;i++) {
        const [ax,az,ar]=a[i], [bx,bz,br]=b[i];
        const lag=(i%8)*.018; const mix=THREE.MathUtils.clamp(blend-lag,0,1); const eased=mix*mix*(3-2*mix);
        const x=THREE.MathUtils.lerp(ax,bx,eased), z=THREE.MathUtils.lerp(az,bz,eased), r=THREE.MathUtils.lerp(ar,br,eased);
        const isCrowd=layouts[scene].chairs==='crowd' && i<12;
        temp.position.set(x, isCrowd ? .28 : part==='legs'?.22:part==='back'?1.05:.58, z);
        temp.rotation.set(0,r,0);
        temp.scale.set(part==='legs'?.08:part==='back'?.56:.58, part==='legs'?.44:part==='back'?.58:.12, part==='legs'?.08:part==='back'?.12:.5);
        temp.updateMatrix(); mesh.current.setMatrixAt(i,temp.matrix);
      }
      mesh.current.instanceMatrix.needsUpdate=true;
    };
    put(seats,48,'seat'); put(backs,48,'back'); put(legs,48,'legs');
  });
  return <>
    <instancedMesh ref={seats} args={[undefined,undefined,48]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#5b4332" roughness={.72}/></instancedMesh>
    <instancedMesh ref={backs} args={[undefined,undefined,48]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#654a37" roughness={.7}/></instancedMesh>
    <instancedMesh ref={legs} args={[undefined,undefined,48]}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#382f27" roughness={.65}/></instancedMesh>
  </>;
}

function Hall({ progressRef, mobile }) {
  const cameraTarget=useRef(); const tableRefs=useRef([]); const stage=useRef(); const light=useRef(); const candles=useRef(); const sceneProps=useRef([]); const balloons=useRef(); const spotlights=useRef([]); const damped=useRef(0); const crowd=useRef(); const heads=useRef();
  const temp=useMemo(()=>new THREE.Object3D(),[]);
  const cameraPosition=useMemo(()=>new THREE.Vector3(),[]);
  const colorTarget=useMemo(()=>new THREE.Color(),[]);
  const crowdMeshes=[crowd,heads];
  const boards=useMemo(()=>Array.from({length:24},(_,i)=>i-12),[]);
  useFrame((state,delta)=>{
    damped.current=THREE.MathUtils.damp(damped.current,progressRef.current,3.8,delta);
    const p=damped.current, scene=Math.min(4,Math.floor(p)), next=Math.min(4,scene+1), blend=p-scene;
    if(cameraTarget.current){
      const radius=12.3-1.15*Math.sin((p/4)*Math.PI);
      const angle=.26+Math.sin(p*Math.PI/4)*.16;
      cameraPosition.set(Math.sin(angle)*radius,6.5+Math.cos(p*.5)*.45,Math.cos(angle)*radius);
      cameraTarget.current.position.lerp(cameraPosition,1-Math.exp(-delta*1.5));
      cameraTarget.current.lookAt(0,.2,0);
    }
    tableRefs.current.forEach((group,i)=>{
      if(!group)return;
      const a=layouts[scene].tables[i], b=layouts[next].tables[i], lag=(i%4)*.035, q=THREE.MathUtils.clamp(blend-lag,0,1), e=q*q*(3-2*q);
      group.position.set(THREE.MathUtils.lerp(a[0],b[0],e),.78,THREE.MathUtils.lerp(a[1],b[1],e));
      const visible=THREE.MathUtils.lerp(i<layouts[scene].count?1:0,i<layouts[next].count?1:0,e);
      group.scale.set(1,THREE.MathUtils.damp(group.scale.y,visible,5,delta),1); group.rotation.y=THREE.MathUtils.lerp(scene*.07,next*.07,e);
      const shape=THREE.MathUtils.lerp(a[2],b[2],e); if(group.children[0]) group.children[0].material.opacity=1-shape; if(group.children[4]) group.children[4].material.opacity=shape;
    });
    if(stage.current){ const on=layouts[scene].stage?1:0, to=layouts[next].stage?1:0; stage.current.scale.y=THREE.MathUtils.damp(stage.current.scale.y,THREE.MathUtils.lerp(on,to,blend),5,delta); }
    sceneProps.current.forEach((group,i)=>{ if(group){const a=scene===i?1:0,b=next===i?1:0;group.scale.y=THREE.MathUtils.damp(group.scale.y,THREE.MathUtils.lerp(a,b,blend),5,delta);} });
    if(balloons.current) balloons.current.position.y=2.8+Math.sin(state.clock.elapsedTime*.7)*.12;
    spotlights.current.forEach((spot,i)=>{if(spot)spot.position.x=(i?3.5:-3.5)+Math.sin(state.clock.elapsedTime*.45+i)*.65;});
    for(let part=0;part<crowdMeshes.length;part++){const meshRef=crowdMeshes[part];if(!meshRef.current)continue;for(let i=0;i<36;i++){const col=i%9,row=Math.floor(i/9),x=(col-4)*.65,z=.2+row*.72;temp.position.set(x,part?.98:.42,z);temp.rotation.set(0,0,0);temp.scale.set(part?.26:.24,part?.28:.72,part?.26:.24);temp.updateMatrix();meshRef.current.setMatrixAt(i,temp.matrix);}meshRef.current.instanceMatrix.needsUpdate=true;}
    if(light.current){ colorTarget.copy(sceneLights[scene]).lerp(sceneLights[next],blend); light.current.color.lerp(colorTarget,1-Math.exp(-delta*2)); light.current.intensity=1.5+Math.sin(state.clock.elapsedTime*1.7)*.035; }
    if(candles.current) candles.current.intensity=1.1+Math.sin(state.clock.elapsedTime*5.4)*.12;
    if(state.scene.background?.isColor){ colorTarget.copy(sceneBackgrounds[scene]).lerp(sceneBackgrounds[next],blend); state.scene.background.lerp(colorTarget,1-Math.exp(-delta*1.8)); }
  });
  const plankTexture=useMemo(()=>{
    const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=512;
    const ctx=canvas.getContext('2d'); ctx.fillStyle='#8c7658'; ctx.fillRect(0,0,512,512);
    for(let y=0;y<512;y+=64){ctx.fillStyle=y%128?'#988263':'#897354';ctx.fillRect(0,y,512,63);ctx.strokeStyle='#78684f';ctx.lineWidth=2;ctx.strokeRect(0,y,512,64);for(let x=((y/64)%2)*70;x<512;x+=140){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+64);ctx.stroke();}}
    const tex=new THREE.CanvasTexture(canvas); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(2,2); return tex;
  },[]);
  return <>
    <perspectiveCamera ref={cameraTarget} makeDefault position={[0,6.5,12.3]} fov={38}/>
    <color attach="background" args={[scenes[0].background]}/><fog attach="fog" args={[scenes[0].background,16,28]}/>
    <ambientLight intensity={.52}/><directionalLight position={[-4,8,5]} intensity={2.1} castShadow shadow-mapSize={[1024,1024]} shadow-bias={-.0002}/>
    <pointLight ref={light} position={[0,5,0]} color={scenes[0].light} intensity={1.5} distance={14}/>
    <pointLight ref={candles} position={[0,2.5,0]} color="#ffc86a" distance={7}/>
    <mesh receiveShadow rotation={[-Math.PI/2,0,0]} position={[0,-.12,0]}><planeGeometry args={[14,14]}/><meshStandardMaterial map={plankTexture} roughness={.82}/></mesh>
    <mesh position={[0,3.5,-6.2]} receiveShadow><boxGeometry args={[12,.35,.32]}/><meshStandardMaterial color="#d6cfbf"/></mesh>
    <mesh position={[-6,2.1,0]} receiveShadow><boxGeometry args={[.28,4.2,12]}/><meshStandardMaterial color="#23372d" roughness={.9}/></mesh>
    <mesh position={[6,2.1,0]} receiveShadow><boxGeometry args={[.28,4.2,12]}/><meshStandardMaterial color="#23372d" roughness={.9}/></mesh>
    {boards.map((x)=><mesh key={x} position={[x*.48,2.7,-6.03]}><boxGeometry args={[.025,1.9,.05]}/><meshStandardMaterial color="#e1d8c5" emissive="#d0c4a8" emissiveIntensity={.18}/></mesh>)}
    {Array.from({length:8},(_,i)=><group key={i} ref={el=>tableRefs.current[i]=el} position={[0,.78,0]}>
      <mesh castShadow receiveShadow><cylinderGeometry args={[.83,.86,.1,32]}/><meshStandardMaterial color={i===7?'#eee7d8':'#e6decf'} roughness={.78} transparent/></mesh>
      <mesh position={[0,-.4,0]} castShadow><cylinderGeometry args={[.12,.22,.72,12]}/><meshStandardMaterial color="#42362b"/></mesh>
      <mesh position={[0,.07,0]}><cylinderGeometry args={[.17,.17,.05,20]}/><meshStandardMaterial color="#c9a96b" metalness={.3}/></mesh>
      <mesh position={[0,.25,0]}><sphereGeometry args={[.16,10,8]}/><meshStandardMaterial color="#e9d8b4"/></mesh>
      <mesh castShadow receiveShadow><boxGeometry args={[1.7,.16,.92]}/><meshStandardMaterial color="#e6decf" roughness={.78} transparent opacity={0}/></mesh>
    </group>)}
    <ChairInstances progressRef={damped}/>
    <group ref={stage} position={[0,.3,-4.8]} scale={[1,.001,1]}>
      <mesh castShadow receiveShadow position={[0,.24,0]}><boxGeometry args={[5.8,.48,1.35]}/><meshStandardMaterial color="#332b26"/></mesh>
      <mesh position={[0,1.65,-.52]}><boxGeometry args={[3.5,1.9,.08]}/><meshStandardMaterial color="#17191b" emissive="#657079" emissiveIntensity={.26}/></mesh>
      <mesh castShadow position={[1.6,.86,.25]}><boxGeometry args={[.34,.78,.3]}/><meshStandardMaterial color="#4a3325"/></mesh>
      <mesh position={[1.6,1.27,.28]}><cylinderGeometry args={[.035,.035,.6,10]}/><meshStandardMaterial color="#211c19"/></mesh>
      <mesh position={[1.6,1.56,.28]}><sphereGeometry args={[.07,12,8]}/><meshStandardMaterial color="#211c19"/></mesh>
      {[-1,1].map(side=><mesh key={side} castShadow position={[side*3.3,.9,0]}><boxGeometry args={[.45,1.8,.5]}/><meshStandardMaterial color="#171717"/></mesh>)}
    </group>
    <group position={[0,.05,-3.1]}><mesh position={[0,1.45,0]}><ringGeometry args={[.95,1.12,48]}/><meshStandardMaterial color="#d2b26c" emissive="#ba9250" emissiveIntensity={.2}/></mesh>
      {Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return <mesh key={i} position={[Math.cos(a)*1.04,1.45+Math.sin(a)*1.04,0]} castShadow><sphereGeometry args={[.16,10,8]}/><meshStandardMaterial color={i%2?'#f1eee4':'#c9a96b'}/></mesh>})}
    </group>
    <group ref={el=>sceneProps.current[2]=el} scale={[1,.001,1]}>
      <mesh position={[0,.055,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[3.4,2.4]}/><meshStandardMaterial color="#20252b" emissive="#53446d" emissiveIntensity={.25} roughness={.35}/></mesh>
      <mesh castShadow position={[-4.8,.7,-3.2]}><boxGeometry args={[.65,1.35,.55]}/><meshStandardMaterial color="#111318"/></mesh>
      <group ref={balloons} position={[0,0,0]}>{Array.from({length:5},(_,i)=><mesh key={i} position={[-1.7+i*.85,3.8,-1.1]}><sphereGeometry args={[.23,12,10]}/><meshStandardMaterial color={['#bd658d','#d5a2b5','#6c87b2','#d9c68d','#816d9e'][i]} roughness={.45}/></mesh>)}</group>
    </group>
    <group ref={el=>sceneProps.current[3]=el} scale={[1,.001,1]}>
      <mesh castShadow position={[-4.2,1.15,-4.95]}><boxGeometry args={[.55,2.3,.65]}/><meshStandardMaterial color="#111116"/></mesh>
      <mesh castShadow position={[4.2,1.15,-4.95]}><boxGeometry args={[.55,2.3,.65]}/><meshStandardMaterial color="#111116"/></mesh>
      <spotLight ref={el=>spotlights.current[0]=el} position={[-3.5,4,-4.3]} angle={.36} penumbra={.8} intensity={18} color="#9f8aff"/>
      <spotLight ref={el=>spotlights.current[1]=el} position={[3.5,4,-4.3]} angle={.36} penumbra={.8} intensity={18} color="#f0a5db"/>
      <instancedMesh ref={crowd} args={[undefined,undefined,36]}><cylinderGeometry args={[.14,.18,.72,8]}/><meshStandardMaterial color="#25333b" roughness={.82}/></instancedMesh>
      <instancedMesh ref={heads} args={[undefined,undefined,36]}><sphereGeometry args={[1,10,8]}/><meshStandardMaterial color="#91745d" roughness={.85}/></instancedMesh>
    </group>
    <group ref={el=>sceneProps.current[4]=el} scale={[1,.001,1]}>
      <mesh position={[0,3.8,-1]}><torusGeometry args={[4.2,.07,8,40,Math.PI]}/><meshStandardMaterial color="#e5e0d2" roughness={.9}/></mesh>
      <mesh position={[0,1.05,2.8]} castShadow><boxGeometry args={[2.1,.12,.8]}/><meshStandardMaterial color="#5b4a3b"/></mesh>
      <mesh position={[0,1.12,2.8]}><boxGeometry args={[1.8,.025,.58]}/><meshStandardMaterial color="#eee8dc"/></mesh>
      <mesh position={[0,1.3,2.8]}><boxGeometry args={[.42,.32,.28]}/><meshStandardMaterial color="#d5d1c6"/></mesh>
      <pointLight position={[0,1.8,2.5]} color="#e9dec7" intensity={.35} distance={3}/>
    </group>
    {!mobile && <ContactShadows position={[0,-.105,0]} opacity={.36} scale={13} blur={2} far={5}/>}
  </>;
}

class HallCanvasBoundary extends React.Component {
  state = { failed:false };
  static getDerivedStateFromError() { return { failed:true }; }
  render() {
    if(this.state.failed) return <div className="hall-still" style={{ backgroundImage:'linear-gradient(120deg,#14241b88,#14241b55),url(/hall-fallback.svg)' }} role="img" aria-label="Illustration of an event hall"><span>EVENT HALL · FLOOR VIEW</span></div>;
    return this.props.children;
  }
}

export default function Hall3D({ progressRef, mobile }) {
  const fallback=<div className="hall-still" style={{ backgroundImage:'linear-gradient(120deg,#14241b88,#14241b55),url(/hall-fallback.svg)' }} role="img" aria-label="Illustration of an event hall"><span>EVENT HALL · FLOOR VIEW</span></div>;
  return <HallCanvasBoundary><Canvas fallback={fallback} shadows={!mobile} dpr={mobile?1:[1,1.5]} gl={{ antialias:!mobile, powerPreference:'high-performance' }} camera={{position:[0,6.5,12.3],fov:38}}>
    <Hall progressRef={progressRef} mobile={mobile}/>
  </Canvas></HallCanvasBoundary>;
}

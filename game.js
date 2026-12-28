import * as THREE from 'three';

// A compact, coordinate-anchored Sri Lankan island playground.
const $ = (s) => document.querySelector(s);
const mapCanvas = $('#map-canvas');
const ctxMap = mapCanvas.getContext('2d');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc7bb);
scene.fog = new THREE.FogExp2(0x9bc7bb, 0.0085);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.1, 1800);
const renderer = new THREE.WebGLRenderer({ canvas: $('#world'), antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const hemi = new THREE.HemisphereLight(0xd8f3ec, 0x384335, 2.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffedc4, 3.2); sun.position.set(-55, 120, 45); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -100; sun.shadow.camera.right = 100; sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100; sun.shadow.bias = -0.00015; scene.add(sun);

const COLORS = { land:0x788f5a, jungle:0x315e45, tea:0x829e58, road:0x343e3b, roadLine:0xd9c89b, sand:0xd7bd83, water:0x3e9a98, darkWater:0x2a7879, leaf:0x3e784d, roof:0x806d56, white:0xe6dfc9, orange:0xe8874e };
const mat = (color, roughness=.85) => new THREE.MeshStandardMaterial({ color, roughness });
const materials = { land:mat(COLORS.land), grass:mat(0x6a824d), forest:mat(COLORS.jungle), tea:mat(COLORS.tea), road:mat(COLORS.road), line:mat(COLORS.roadLine), sand:mat(COLORS.sand), water:new THREE.MeshStandardMaterial({color:COLORS.water,roughness:.28,metalness:.1}), white:mat(COLORS.white), orange:mat(COLORS.orange), trunk:mat(0x654730), leaves:mat(COLORS.leaf), tile:mat(0x9f4f3e), blue:mat(0x47787b), cream:mat(0xd3c79c), gold:mat(0xcaa65e), dark:mat(0x243b36) };

// Geographic projection: longitude/latitude converted to kilometres around Sri Lanka.
const ORIGIN = { lon:80.25, lat:7.7 };
const WORLD_SCALE = .18; // world units per kilometre
function geo(lon,lat){ return new THREE.Vector3((lon-ORIGIN.lon)*110.7*Math.cos(ORIGIN.lat*Math.PI/180)*WORLD_SCALE,0,-(lat-ORIGIN.lat)*111.1*WORLD_SCALE); }
const places = [
  {name:'Colombo · Fort',short:'COLOMBO',lon:79.8612,lat:6.9271,kind:'city',region:'Western Province'},
  {name:'Fort Lighthouse',short:'FORT LIGHTHOUSE',lon:79.844,lat:6.934,kind:'landmark'},
  {name:'Port City',short:'PORT CITY',lon:79.844,lat:6.938,kind:'port'},
  {name:'Galle Face Green',short:'GALLE FACE',lon:79.845,lat:6.922,kind:'landmark'},
  {name:'Pettah Market',short:'PETTAH',lon:79.854,lat:6.936,kind:'market'},
  {name:'Bambalapitiya',short:'BAMBALAPITIYA',lon:79.856,lat:6.888,kind:'district'},
  {name:'Negombo',short:'NEGOMBO',lon:79.835,lat:7.209,kind:'city',region:'Western Province'},
  {name:'Kandy',short:'KANDY',lon:80.6337,lat:7.2906,kind:'city',region:'Central Province'},
  {name:'Temple of the Tooth',short:'SRI DALADA MALIGAWA',lon:80.6413,lat:7.2936,kind:'temple'},
  {name:'Galle Fort',short:'GALLE FORT',lon:80.217,lat:6.026,kind:'fort'},
  {name:'Batticaloa',short:'BATTICALOA',lon:81.6924,lat:7.7102,kind:'city',region:'Eastern Province'},
  {name:'Jaffna',short:'JAFFNA',lon:80.0255,lat:9.6615,kind:'city',region:'Northern Province'},
  {name:'Nallur Temple',short:'NALLUR KANDASWAMY',lon:80.037,lat:9.675,kind:'temple'},
  {name:'Trincomalee',short:'TRINCOMALEE',lon:81.233,lat:8.587,kind:'city',region:'Eastern Province'},
  {name:'Ella',short:'ELLA',lon:81.046,lat:6.866,kind:'hill',region:'Uva Province'},
  {name:'Nine Arches Bridge',short:'NINE ARCHES',lon:81.059,lat:6.876,kind:'bridge'},
  {name:'Anuradhapura',short:'ANURADHAPURA',lon:80.4037,lat:8.3114,kind:'city',region:'North Central Province'},
  {name:'Nuwara Eliya',short:'NUWARA ELIYA',lon:80.773,lat:6.9497,kind:'hill',region:'Central Province'}
];
const placePos = Object.fromEntries(places.map(p=>[p.name,geo(p.lon,p.lat)]));
const routes = [
  ['Negombo','Colombo · Fort','Kandy','Anuradhapura','Jaffna'],
  ['Colombo · Fort','Galle Fort','Ella','Nuwara Eliya','Kandy'],
  ['Kandy','Trincomalee','Batticaloa','Ella']
];
const islandOutline = [[79.67,9.82],[79.87,9.77],[80.12,9.84],[80.36,9.79],[80.59,9.72],[80.79,9.56],[81.00,9.34],[81.24,9.09],[81.43,8.82],[81.62,8.50],[81.77,8.19],[81.82,7.88],[81.79,7.56],[81.68,7.23],[81.57,6.94],[81.42,6.68],[81.23,6.43],[81.02,6.18],[80.80,5.97],[80.58,5.88],[80.34,5.90],[80.15,5.95],[79.96,6.00],[79.78,6.12],[79.68,6.29],[79.65,6.49],[79.68,6.67],[79.69,6.86],[79.68,7.05],[79.67,7.28],[79.66,7.53],[79.66,7.79],[79.67,8.05],[79.66,8.31],[79.65,8.56],[79.65,8.81],[79.65,9.05],[79.65,9.30],[79.65,9.54]];
let player, avatar, vehicle, activeRide='walk', driving=false, playerYaw=0, speed=0, money=18500;
let activeMission=0, selectedDestination=places.find(p=>p.name==='Fort Lighthouse')||places[0], foundPlaces=new Set(['Colombo · Fort']), campaignComplete=false;
let worldTime=.37, rainy=false, paused=true, started=false, audioOn=false, lastToast=0;
const keys={};
const clock = new THREE.Clock();
const tmp=new THREE.Vector3();

function groundY(x,z){
  const central=Math.exp(-((x-1.6)**2/95+(z+2)**2/78));
  const south=Math.exp(-((x-7)**2/60+(z-17)**2/35));
  const east=Math.exp(-((x-24)**2/70+(z+1)**2/90));
  return central*5.8+south*2.6+east*1.1;
}
function addMesh(geometry,material,parent=scene){const m=new THREE.Mesh(geometry,material);parent.add(m);return m;}
function box(parent,x,y,z,w,h,d,material){const m=addMesh(new THREE.BoxGeometry(w,h,d),material,parent);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m;}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=8){const m=addMesh(new THREE.CylinderGeometry(r1,r2,h,segments),material,parent);m.position.set(x,y,z);m.castShadow=true;return m;}
function makeRoad(points,width=1.1){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>p.clone().add(new THREE.Vector3(0,.045,0))));
  const mesh=addMesh(new THREE.TubeGeometry(curve,Math.max(20,points.length*10),width/2,6,false),materials.road);mesh.receiveShadow=true;
  const center=addMesh(new THREE.TubeGeometry(curve,Math.max(20,points.length*10),.018,4,false),materials.line);center.position.y=.008;return curve;
}
function buildTown(place,pos){
  const seed=place.name.split('').reduce((a,c)=>a+c.charCodeAt(0),0);let r=seed;
  const rand=()=>{r=(r*1664525+1013904223)>>>0;return r/4294967296};
  const isColombo=place.name.includes('Colombo')||place.name==='Pettah Market'||place.name==='Bambalapitiya';
  const count=isColombo?95:(place.kind==='market'?18:28);
  for(let i=0;i<count;i++){
    const a=rand()*Math.PI*2,d=Math.sqrt(rand())*(isColombo?4.7:2.4),x=pos.x+Math.cos(a)*d,z=pos.z+Math.sin(a)*d;
    if(Math.abs(x-pos.x)<.45 && Math.abs(z-pos.z)<.45)continue;
    const w=.28+rand()*(isColombo?.72:.55),depth=.3+rand()*.65,height=.35+rand()*(isColombo?4.8:1.55);
    const palette=[materials.cream,materials.white,materials.tile,materials.blue,materials.roof];
    const b=box(scene,x,height/2,z,w,height,depth,palette[Math.floor(rand()*palette.length)]);
    b.position.y=groundY(x,z)+height/2;
    if(height>1.3){
      const cap=box(scene,x,height+.02,z,w*1.04,.07,depth*1.04,rand()>.42?materials.roof:materials.white);cap.position.y=groundY(x,z)+height+.04;
      if(rand()>.58){const band=box(scene,x,0,z-depth/2-.012,w*.78,.075,.025,materials.dark);band.position.y=groundY(x,z)+height*.56;}
    }
    if(rand()>.82)makeTree(x+(rand()-.5)*.8,z+(rand()-.5)*.8,.5+rand()*.5);
  }
  if(place.name==='Colombo · Fort'){
    // Fort district landmark cluster with a clock tower and vertical business-district forms.
    for(let i=0;i<8;i++){const x=pos.x-3.1+i*.82,z=pos.z-1.6-(i%3)*.65,h=5+rand()*9;const b=box(scene,x,h/2,z,.48,h,.54,i%2?materials.blue:materials.white);b.position.y=groundY(x,z)+h/2;}
    buildClockTower(pos.x+.7,pos.z+.1);
  }
  if(place.name==='Pettah Market') buildMarket(pos);
  if(place.name==='Port City') buildPortCity(pos);
  if(place.name==='Negombo') buildFishingVillage(pos);
  if(place.name==='Batticaloa'||place.name==='Trincomalee') buildLagoonTown(pos);
  buildStreetLife(pos,isColombo?9:4,seed);
}
function makeTree(x,z,s=1){
  const y=groundY(x,z);const trunk=cylinder(scene,x,y+s*.55,z,.075*s,.11*s,s*1.1,materials.trunk,6);
  const top=addMesh(new THREE.ConeGeometry(s*.57,s*1.35,7),materials.leaves);top.position.set(x,y+s*1.65,z);top.castShadow=true;
  if(s>1.2){const crown=addMesh(new THREE.ConeGeometry(s*.4,s,7),materials.leaves);crown.position.set(x,y+s*2.15,z);}
  return trunk;
}
function buildLighthouse(x,z){
  const y=groundY(x,z);cylinder(scene,x,y+1.4,z,.28,.48,2.8,materials.white,10);cylinder(scene,x,y+2.85,z,.38,.38,.18,materials.orange,10);cylinder(scene,x,y+3.1,z,.23,.3,.38,materials.dark,10);
  const glow=new THREE.PointLight(0xffcc88,5,11);glow.position.set(x,y+3.2,z);scene.add(glow);
}
function buildClockTower(x,z){
  const y=groundY(x,z);box(scene,x,y+.8,z,.36,1.6,.36,materials.cream);const cap=addMesh(new THREE.ConeGeometry(.34,.48,4),materials.tile);cap.position.set(x,y+1.82,z);cap.rotation.y=Math.PI/4;
}
function buildMarket(pos){
  for(let i=0;i<9;i++){
    const x=pos.x-1.4+(i%3)*.48,z=pos.z-1.1+Math.floor(i/3)*.55,y=groundY(x,z);
    box(scene,x,y+.38,z,.37,.76,.38,i%2?materials.tile:materials.orange);
    const awning=box(scene,x,y+.78,z,.45,.08,.44,i%2?materials.white:materials.blue);
    const roof=addMesh(new THREE.ConeGeometry(.32,.23,4),materials.roof);roof.position.set(x,y+.91,z);roof.rotation.y=Math.PI/4;
  }
}
function buildPortCity(pos){
  const y=groundY(pos.x,pos.z);for(let i=0;i<8;i++){const x=pos.x-1+i*.57,h=3+Math.random()*5;box(scene,x,y+h/2,pos.z-1,.48,h,.65,i%2?materials.white:materials.blue);}
  // reclaimed waterfront arc and container stacks
  for(let i=0;i<5;i++){const c=box(scene,pos.x-1.5+i*.55,y+.15,pos.z+1.15,.5,.3,.35,i%2?materials.orange:materials.blue);}
}
function buildFishingVillage(pos){
  const y=groundY(pos.x,pos.z);for(let i=0;i<5;i++){const x=pos.x-1.3+i*.63,z=pos.z+1+(i%2)*.55;box(scene,x,y+.36,z,.54,.72,.52,materials.cream);const roof=addMesh(new THREE.ConeGeometry(.43,.34,4),materials.tile);roof.position.set(x,y+.9,z);roof.rotation.y=Math.PI/4;}
  // lagoon mirror
  const lagoon=addMesh(new THREE.CircleGeometry(1.7,30),materials.darkWater);lagoon.rotation.x=-Math.PI/2;lagoon.position.set(pos.x+2.2,-1.62,pos.z-1.3);
}
function buildLagoonTown(pos){
  const lagoon=addMesh(new THREE.EllipseCurve(0,0,1.8,.55,0,Math.PI*2).getPoints(48).length?new THREE.CircleGeometry(1.3,36):new THREE.CircleGeometry(1,16),materials.darkWater);
  lagoon.scale.set(1.6,.42,1);lagoon.rotation.x=-Math.PI/2;lagoon.position.set(pos.x+1,-1.61,pos.z+.4);
  for(let i=0;i<5;i++)makeTree(pos.x-1+i*.6,pos.z+1.1,.9);
}

function makeWorld(){
  const water=addMesh(new THREE.PlaneGeometry(1500,1500),materials.water);water.rotation.x=-Math.PI/2;water.position.y=-1.7;
  const outline=new THREE.Shape(); islandOutline.forEach(([lon,lat],i)=>{const p=geo(lon,lat);if(!i)outline.moveTo(p.x,-p.z);else outline.lineTo(p.x,-p.z)});outline.closePath();
  const terrain=addMesh(new THREE.ShapeGeometry(outline,24),materials.land);terrain.rotation.x=-Math.PI/2;terrain.position.y=-.12;terrain.receiveShadow=true;
  const shore=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(islandOutline.map(([lon,lat])=>{const p=geo(lon,lat);return new THREE.Vector3(p.x,.02,p.z)})),new THREE.LineBasicMaterial({color:0xd0c28e}));scene.add(shore);
  // Highlands and a cool green central massif
  const highland=addMesh(new THREE.SphereGeometry(1,28,18),materials.forest);highland.scale.set(10,2.4,8);highland.position.set(1,3.8,-1);highland.material=materials.forest;
  const ridge=addMesh(new THREE.ConeGeometry(8,8,7),materials.tea);ridge.position.set(1,4.6,-2);ridge.rotation.y=.3;
  const ridge2=addMesh(new THREE.ConeGeometry(6.5,6.3,7),materials.forest);ridge2.position.set(-4,3.5,0);ridge2.rotation.y=.6;
  // Geographic road spines built from real city coordinates, simplified between stops.
  for(const path of routes) makeRoad(path.map(n=>placePos[n]),path.length===5?.78:1.05);
  // Southern coastal road, the A2 corridor.
  makeRoad(['Colombo · Fort','Galle Fort','Ella'].map(n=>placePos[n]),.65);
  // Local urban streets in Colombo & Kandy.
  for(let i=0;i<5;i++){const x=-5+i*1.15,z=2.3;makeRoad([new THREE.Vector3(x,0,z),new THREE.Vector3(x+.2,0,z+4)],.13)}
  for(let i=0;i<4;i++){const z=-3+i*.9;makeRoad([new THREE.Vector3(-5,0,z),new THREE.Vector3(1,0,z+.1)],.12)}
  // Place clusters, urban skylines, and recognizable landmark silhouettes.
  for(const p of places){
    const pos=placePos[p.name];
    if(p.kind==='city'||p.kind==='district'||p.kind==='market'||p.kind==='port') buildTown(p,pos);
    if(p.name==='Fort Lighthouse') buildLighthouse(pos.x,pos.z);
    if(p.kind==='temple') buildTemple(pos,p.name.includes('Nallur'));
    if(p.kind==='fort') buildFort(pos);
    if(p.kind==='bridge') buildNineArches(pos);
    if(p.kind==='hill') buildHillTown(pos,p.name);
    if(p.name==='Galle Face Green') buildGreen(pos);
  }
  scatterTrees(); buildHarbour(); buildRailway(); buildFishBoats();
  buildLabels();
}

function buildTemple(pos, northern=false){
  const y=groundY(pos.x,pos.z);
  box(scene,pos.x,y+1.1,pos.z,2.1,2.2,1.8,northern?materials.cream:materials.tile);
  box(scene,pos.x,y+2.35,pos.z,1.5,.35,1.35,northern?materials.orange:materials.gold);
  for(let i=-2;i<=2;i+=2){const p=cylinder(scene,pos.x+i*.55,y+3.15,pos.z,.12,.12,1.25,northern?materials.gold:materials.white,8);p.rotation.z=i*.12}
  const roof=addMesh(new THREE.ConeGeometry(1.05,1.05,4),materials.gold);roof.position.set(pos.x,y+3.55,pos.z);roof.rotation.y=Math.PI/4;
}
function buildFort(pos){
  const y=groundY(pos.x,pos.z);
  const ring=addMesh(new THREE.TorusGeometry(1.55,.13,6,28),materials.cream);ring.rotation.x=Math.PI/2;ring.position.set(pos.x,y+.55,pos.z);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;box(scene,pos.x+Math.cos(a)*1.55,y+.45,pos.z+Math.sin(a)*1.55,.42,.9,.42,materials.cream)}
  cylinder(scene,pos.x,y+.8,pos.z,.34,.34,1.6,materials.cream,10);buildClockTower(pos.x+.1,pos.z+.1);
}
function buildNineArches(pos){
  const y=groundY(pos.x,pos.z);const group=new THREE.Group();scene.add(group);
  box(group,pos.x,y+.65,pos.z,4.2,1.3,.42,materials.cream);
  for(let i=-3;i<=3;i++){const a=cylinder(group,pos.x+i*.58,y+.48,pos.z,.22,.22,.85,materials.cream,12);a.rotation.z=Math.PI/2}
  box(group,pos.x,y+.05,pos.z,4.7,.1,.65,materials.road);
}
function buildHillTown(pos,name){
  const y=groundY(pos.x,pos.z);const tea=name.includes('Nuwara');
  for(let i=0;i<14;i++){const a=i*2.399,x=pos.x+Math.cos(a)*(.7+(.7*i%3)),z=pos.z+Math.sin(a)*(.6+(i%4)*.25);const h=.45+(i%3)*.22;box(scene,x,y+h/2,z,.48,h,.44,i%3?materials.cream:materials.white);}
  if(tea){for(let i=0;i<7;i++){const x=pos.x-3+i*.85,z=pos.z+1.4;const teaBush=addMesh(new THREE.SphereGeometry(.42,8,6),materials.tea);teaBush.scale.y=.35;teaBush.position.set(x,groundY(x,z)+.12,z)}}
}
function buildGreen(pos){
  const x=pos.x,z=pos.z;for(let i=-3;i<=3;i+=2){box(scene,x+i*.4,groundY(x+i*.4,z)+.05,z,1.8,.1,.22,materials.tea)}
}

const npcs=[];const vehicles=[];
function buildStreetLife(pos,count,seed){
  let r=seed;const rand=()=>{r=(r*1103515245+12345)>>>0;return r/4294967296};
  for(let i=0;i<count;i++){const a=rand()*Math.PI*2,d=.8+rand()*2.5;const x=pos.x+Math.cos(a)*d,z=pos.z+Math.sin(a)*d;npcs.push(makePerson(x,z,rand()>.5?0xe8874e:0x47787b,rand()*.8+.35));}
}
function makePerson(x,z,shirt=0xe8874e,s=.75){
  const g=new THREE.Group();const y=groundY(x,z);
  const skin=mat(0x9c6a49);const legs=box(g,0,s*.35,0,.16*s,.58*s,.16*s,materials.dark);legs.position.y=s*.29;
  const body=box(g,0,s*.95,0,.38*s,.62*s,.22*s,mat(typeof shirt==='number'?shirt:0xe8874e));body.position.y=s*.88;
  const head=addMesh(new THREE.SphereGeometry(.15*s,8,6),skin);head.position.y=s*1.38;g.position.set(x,y,z);g.castShadow=true;scene.add(g);
  g.userData={baseX:x,baseZ:z,phase:Math.random()*10,speed:.15+Math.random()*.25};return g;
}
function scatterTrees(){
  for(let i=0;i<210;i++){const lon=79.66+Math.random()*1.98,lat=5.95+Math.random()*3.55;if(i%2===0||lat>7.1){const p=geo(lon,lat);if(Math.abs(p.x)<34&&Math.abs(p.z)<34)makeTree(p.x,p.z,.45+Math.random()*.72)}}
}
function buildHarbour(){
  const p=placePos['Port City'];const y=groundY(p.x,p.z);
  for(let i=0;i<4;i++){const crane=cylinder(scene,p.x-3+i*1.1,y+1.2,p.z+1.1,.035,.035,2.4,materials.dark,5);crane.rotation.z=.18}
}
function buildRailway(){
  const pts=[geo(79.85,6.93),geo(80.63,7.29),geo(80.95,6.87),geo(80.217,6.026)];makeRoad(pts,.09);
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];const n=12;for(let j=0;j<n;j++){const t=j/n,p=a.clone().lerp(b,t);box(scene,p.x,.04,p.z,.55,.025,.035,materials.cream)}}
}
function buildFishBoats(){
  const neg=placePos.Negombo,galle=placePos['Galle Fort'];for(const p of [neg,galle]){for(let i=0;i<3;i++){const b=addMesh(new THREE.ConeGeometry(.22,.9,3),i%2?materials.cream:materials.orange);b.scale.z=1.8;b.rotation.z=Math.PI/2;b.position.set(p.x+(i-1)*.55, -.35,p.z+2.1+i*.12);b.castShadow=true}}}

function makeLabel(text,pos,color='#efe8cf'){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const c=canvas.getContext('2d');c.font='600 28px Manrope, sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(text,128,38);const texture=new THREE.CanvasTexture(canvas);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false}));sprite.position.set(pos.x,groundY(pos.x,pos.z)+3.2,pos.z);sprite.scale.set(3.8,.95,1);scene.add(sprite)}
function buildLabels(){for(const p of places){if(['city','fort','hill','temple','bridge','market'].includes(p.kind)||p.name==='Galle Face Green')makeLabel(p.short,placePos[p.name])}}

function makeVehicle(x,z,type='tuk'){const g=new THREE.Group();const y=groundY(x,z);const bodyColor=type==='tuk'?0x5a9d83:0x6d6a50;
  box(g,0,.32,0,type==='tuk'?.55:.95,.38,type==='tuk'?1.05:1.7,mat(bodyColor));
  if(type==='tuk'){box(g,0,.7,-.05,.48,.38,.7,mat(0x2e5955));for(let i=-1;i<=1;i+=2)cylinder(g,i*.24,.15,.38,.16,.16,.12,materials.dark,10).rotation.z=Math.PI/2;}
  else {box(g,0,.68,-.12,.75,.42,1.05,mat(0x8ca4a1));for(const ix of [-.42,.42])for(const iz of [-.58,.58])cylinder(g,ix,.22,iz,.18,.18,.12,materials.dark,10).rotation.z=Math.PI/2}
  g.position.set(x,y,z);scene.add(g);g.userData={type,baseX:x,baseZ:z,phase:Math.random()*6,occupied:false};vehicles.push(g);return g;
}
for(let i=0;i<7;i++){const p=placePos['Colombo · Fort'];makeVehicle(p.x+((i%3)-1)*1.2,p.z+2.2+(i%4)*.55,i%4===0?'car':'tuk')}

function makePlayer(){const g=new THREE.Group();const skin=mat(0x98684b);cylinder(g,0,.62,0,.16,.18,1.05,mat(0x284d42),8);box(g,0,.48,0,.42,.65,.25,mat(0xc9b68e));cylinder(g,0,1.38,0,.21,.21,.38,skin,10);cylinder(g,0,.32,-.18,.13,.13,.62,mat(0x1f302e),7);g.position.copy(placePos['Colombo · Fort']);g.position.y=groundY(g.position.x,g.position.z);scene.add(g);avatar=g;player=g}

const missions=[
 {title:'A CITY WAKES',copy:'Find the old lighthouse by the water.',target:'Fort Lighthouse',reward:2500},
 {title:'THE RED DUTCH LINES',copy:'Walk through Galle Fort’s lantern-lit lanes.',target:'Galle Fort',reward:4200},
 {title:'SACRED TEETH',copy:'Follow the hill road to Kandy.',target:'Temple of the Tooth',reward:6000},
 {title:'NINE STONES',copy:'Cross the green highland by Ella.',target:'Nine Arches Bridge',reward:5500},
 {title:'THE LONG NORTH ROAD',copy:'Reach the Nallur temple in Jaffna.',target:'Nallur Temple',reward:7500},
 {title:'THE ISLAND REMEMBERED',copy:'Climb to the quiet tea hills of Nuwara Eliya.',target:'Nuwara Eliya',reward:9000}
];

function showToast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(el._timer);el._timer=setTimeout(()=>el.classList.remove('show'),2600)}
function setRide(type){activeRide=type;$('#ride')?.remove?.();document.querySelectorAll('.ride-card').forEach(c=>c.classList.toggle('selected',c.dataset.ride===type));const label=type==='tuk'?'THREE-WHEELER':type==='car'?'ISLAND CRUISER':'ON FOOT';document.querySelector('.status-pill').textContent=label;if(type==='walk')driving=false;showToast(type==='walk'?'Exploring on foot':`${label} ready`)}
function updateMission(){const m=missions[activeMission];$('#mission-title').textContent=m.title;$('#mission-copy').textContent=m.copy;$('#mission-index').textContent=`${String(activeMission+1).padStart(2,'0')} / 06`;selectedDestination=places.find(p=>p.name===m.target)||places[0];$('#gps-label').textContent=selectedDestination.short}
function completeMission(){if(campaignComplete)return;const m=missions[activeMission];money+=m.reward;$('#wallet').textContent=`LKR ${money.toLocaleString()}`;showToast(`Mission complete · +LKR ${m.reward.toLocaleString()}`);if(activeMission===missions.length-1){campaignComplete=true;$('#mission-title').textContent='ISLAND STORIES COMPLETE';$('#mission-copy').textContent='You found your way across the island. Take the long way home.';$('#mission-index').textContent='06 / 06 · COMPLETE';$('#mission-progress').style.width='100%';return}activeMission++;updateMission();}

function drawMap(){
  const w=mapCanvas.width,h=mapCanvas.height;ctxMap.clearRect(0,0,w,h);ctxMap.fillStyle='#102827';ctxMap.fillRect(0,0,w,h);ctxMap.strokeStyle='#b8ca9a';ctxMap.lineWidth=1.5;ctxMap.beginPath();
  islandOutline.forEach(([lon,lat],i)=>{const x=(lon-79.62)/(81.85-79.62)*w;const y=(lat-5.86)/(9.86-5.86)*h;const sy=h-y;if(!i)ctxMap.moveTo(x,sy);else ctxMap.lineTo(x,sy)});ctxMap.closePath();ctxMap.fillStyle='#55735a';ctxMap.fill();ctxMap.stroke();
  ctxMap.strokeStyle='#d3b76d';ctxMap.lineWidth=2;ctxMap.setLineDash([4,5]);for(const path of routes){ctxMap.beginPath();path.forEach((name,i)=>{const p=placePos[name];const place=places.find(v=>v.name===name);const x=(place.lon-79.62)/(81.85-79.62)*w,y=h-(place.lat-5.86)/(9.86-5.86)*h;if(!i)ctxMap.moveTo(x,y);else ctxMap.lineTo(x,y)});ctxMap.stroke()}ctxMap.setLineDash([]);
  places.filter(p=>p.kind==='city'||p.kind==='fort'||p.kind==='hill').forEach(p=>{const x=(p.lon-79.62)/(81.85-79.62)*w,y=h-(p.lat-5.86)/(9.86-5.86)*h;ctxMap.beginPath();ctxMap.arc(x,y,3,0,Math.PI*2);ctxMap.fillStyle='#f3a36a';ctxMap.fill();ctxMap.fillStyle='#dce0c8';ctxMap.font='8px DM Mono';ctxMap.fillText(p.short,x+5,y-4)});
  if(player){const p=player.position;const place=places.reduce((best,q)=>{const d=qLon=>Math.abs(p.x-placePos[q.name].x)+Math.abs(p.z-placePos[q.name].z);return d(q.name)<d(best.name)?q:best},places[0]);const x=(place.lon-79.62)/(81.85-79.62)*w,y=h-(place.lat-5.86)/(9.86-5.86)*h;ctxMap.beginPath();ctxMap.arc(x,y,5,0,Math.PI*2);ctxMap.fillStyle='#baf08a';ctxMap.fill();ctxMap.strokeStyle='#071b1c';ctxMap.stroke()}
}

makeWorld();makePlayer();camera.position.set(placePos['Colombo · Fort'].x-8,7,placePos['Colombo · Fort'].z+9);camera.lookAt(placePos['Colombo · Fort']);updateMission();drawMap();

window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyM')togglePanel('map-panel');if(e.code==='KeyE')interact();if(e.code==='Escape')togglePause()});window.addEventListener('keyup',e=>keys[e.code]=false);

// Mobile game controls: a real touch joystick plus touch-sized action buttons.
const joystick=$('#joystick'), joystickKnob=$('#joystick-knob');
const touchMove={x:0,z:0,active:false};
function updateJoystick(e){
  const rect=joystick.getBoundingClientRect();
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  let dx=e.clientX-cx,dy=e.clientY-cy;
  const max=rect.width*.34,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max}
  joystickKnob.style.transform=`translate(${dx}px,${dy}px)`;
  touchMove.x=dx/max;touchMove.z=dy/max;
}
joystick?.addEventListener('pointerdown',e=>{touchMove.active=true;joystick.setPointerCapture(e.pointerId);updateJoystick(e)});
joystick?.addEventListener('pointermove',e=>{if(touchMove.active)updateJoystick(e)});
function resetJoystick(){touchMove.active=false;touchMove.x=0;touchMove.z=0;joystickKnob.style.transform='translate(0,0)'}
joystick?.addEventListener('pointerup',resetJoystick);joystick?.addEventListener('pointercancel',resetJoystick);
$('#mobile-interact')?.addEventListener('pointerdown',e=>{e.preventDefault();interact()});
$('#mobile-map')?.addEventListener('pointerdown',e=>{e.preventDefault();togglePanel('map-panel')});
$('#mobile-sprint')?.addEventListener('pointerdown',e=>{e.preventDefault();keys.ShiftLeft=true});
$('#mobile-sprint')?.addEventListener('pointerup',()=>{keys.ShiftLeft=false});
$('#mobile-sprint')?.addEventListener('pointercancel',()=>{keys.ShiftLeft=false});
function interact(){
  if(driving&&vehicle){vehicle.userData.occupied=false;driving=false;vehicle=null;setRide('walk');showToast('Returned to the streets');return}

  let nearest=null,dist=1.25;
  for(const v of vehicles){const d=v.position.distanceTo(player.position);if(d<dist){nearest=v;dist=d}}
  if(nearest){nearest.userData.occupied=true;driving=true;vehicle=nearest;setRide(nearest.userData.type);showToast(`${nearest.userData.type==='tuk'?'Three-wheeler':'Island cruiser'} entered`);return}

  for(const p of places){
    const d=placePos[p.name].distanceTo(player.position);
    if(d<1.2){
      const newlyFound=!foundPlaces.has(p.name);
      foundPlaces.add(p.name);
      $('#places-found').textContent=`${String(foundPlaces.size).padStart(2,'0')} / ${places.length}`;
      showToast(newlyFound?`Discovered · ${p.name}`:`Explored · ${p.name}`);
      if(!campaignComplete&&p.name===missions[activeMission].target)completeMission();
      break;
    }
  }
}
function togglePanel(id){document.querySelectorAll('.side-panel').forEach(p=>p.classList.toggle('hidden',p.id!==id));document.querySelectorAll('.rail-btn').forEach(b=>b.classList.toggle('active',b.dataset.panel===id))}
function togglePause(){paused=!paused;const modal=$('#modal');modal.classList.toggle('hidden',paused?false:false);if(!paused){modal.classList.add('hidden');return}modal.classList.remove('hidden');$('#modal-content').innerHTML=`<div class="panel-head"><div><small>FIELD PAUSE</small><h3>Island menu</h3></div><button id="close-modal">×</button></div><div class="menu-actions"><button id="resume-game">RESUME JOURNEY</button><button id="save-game">SAVE PROGRESS</button><button id="load-game">LOAD SAVE</button></div>`;$('#close-modal').onclick=$('#resume-game').onclick=()=>{modal.classList.add('hidden');paused=false};$('#save-game').onclick=()=>{localStorage.setItem('sri-lanka-save',JSON.stringify({x:player.position.x,z:player.position.z,mission:activeMission,money,found:[...foundPlaces],campaignComplete}));showToast('Journey saved')};$('#load-game').onclick=()=>{let s;try{s=JSON.parse(localStorage.getItem('sri-lanka-save')||'null')}catch{return showToast('Save data could not be read')}if(!s)return showToast('No saved journey');if(!Number.isFinite(s.x)||!Number.isFinite(s.z)||!Number.isInteger(s.mission)||s.mission<0||s.mission>=missions.length)return showToast('Save data is invalid');player.position.x=s.x;player.position.z=s.z;player.position.y=groundY(s.x,s.z);if(vehicle){vehicle.userData.occupied=false;vehicle=null}driving=false;activeRide='walk';campaignComplete=!!s.campaignComplete;activeMission=s.mission;money=Number.isFinite(s.money)?Math.max(0,s.money):18500;foundPlaces=new Set(Array.isArray(s.found)?s.found.filter(name=>places.some(place=>place.name===name)):[]);$('#wallet').textContent=`LKR ${money.toLocaleString()}`;$('#places-found').textContent=`${String(foundPlaces.size).padStart(2,'0')} / ${places.length}`;setRide('walk');updateMission();if(campaignComplete){$('#mission-title').textContent='ISLAND STORIES COMPLETE';$('#mission-copy').textContent='You found your way across the island. Take the long way home.';$('#mission-index').textContent='06 / 06 · COMPLETE';$('#mission-progress').style.width='100%'}showToast('Journey loaded')}}

$('#start-btn').addEventListener('click',()=>{$('#start-screen').classList.add('hidden');started=true;paused=false;showToast('Welcome to the island')});
$('#pause-btn').addEventListener('click',togglePause);$('#audio-btn').addEventListener('click',()=>{audioOn=!audioOn;showToast(audioOn?'Ambient sound on':'Ambient sound off')});
document.querySelectorAll('.rail-btn').forEach(b=>b.onclick=()=>togglePanel(b.dataset.panel));document.querySelectorAll('.close-panel').forEach(b=>b.onclick=()=>{b.closest('.side-panel').classList.add('hidden')});document.querySelectorAll('.ride-card').forEach(c=>c.onclick=()=>setRide(c.dataset.ride));
$('#destination-search').addEventListener('input',e=>{const q=e.target.value.toLowerCase();const box=$('#search-results');box.innerHTML='';places.filter(p=>p.name.toLowerCase().includes(q)||p.short.toLowerCase().includes(q)).slice(0,6).forEach(p=>{const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>{selectedDestination=p;$('#location-name').textContent=p.name.toUpperCase();$('#gps-label').textContent=p.short;box.innerHTML='';showToast(`Route set · ${p.name}`);drawMap()};box.appendChild(b)})});

camera.lookAt(player.position);
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);worldTime+=dt*.008;
  if(started&&!paused){
    let dx=(keys.KeyD?1:0)-(keys.KeyA?1:0)+touchMove.x,dz=(keys.KeyW?-1:0)+(keys.KeyS?1:0)+touchMove.z;const len=Math.hypot(dx,dz);if(len){dx/=len;dz/=len;const sprint=keys.ShiftLeft||keys.ShiftRight;const step=(driving?(sprint?2.1:1.25):(sprint?.9:.48))*dt;if(driving&&vehicle){vehicle.position.x+=dx*step;vehicle.position.z+=dz*step;vehicle.position.y=groundY(vehicle.position.x,vehicle.position.z);vehicle.rotation.y=Math.atan2(dx,dz);playerYaw=vehicle.rotation.y;player.position.copy(vehicle.position)}else{player.position.x+=dx*step;player.position.z+=dz*step;player.position.y=groundY(player.position.x,player.position.z);player.rotation.y=Math.atan2(dx,dz);playerYaw=player.rotation.y;player.children.forEach(c=>{if(c.geometry?.type==='CylinderGeometry')c.rotation.z=Math.sin(performance.now*.012)*.02})}}
  }
  npcs.forEach((n,i)=>{if(n.userData){n.position.x=n.userData.baseX+Math.sin(worldTime*3+n.userData.phase)*.12;n.position.z=n.userData.baseZ+Math.cos(worldTime*2+n.userData.phase)*.10;n.position.y=groundY(n.position.x,n.position.z)}});
  vehicles.forEach((v,i)=>{if(!v.userData.occupied){v.position.x=v.userData.baseX+Math.sin(worldTime*.5+i)*.035;v.rotation.y=Math.sin(worldTime*.25+i)*.25}});
  const target=player.position.clone();target.y+=1.1;const dist=driving?10:8;const yaw=playerYaw;const desired=new THREE.Vector3(target.x-Math.sin(yaw)*dist,target.y+3.8,target.z-Math.cos(yaw)*dist);camera.position.lerp(desired,.035);camera.lookAt(target);
  if(player){const nearest=places.reduce((a,p)=>placePos[p.name].distanceTo(player.position)<placePos[a.name].distanceTo(player.position)?p:a,places[0]);$('#location-name').textContent=nearest.name.toUpperCase();const goal=placePos[selectedDestination.name];const km=player.position.distanceTo(goal)*.18*5;$('#gps-distance').textContent=`${km<.1?'0.1':km.toFixed(1)} km`;$('#mission-distance').textContent=`${km.toFixed(1)} KM`;$('#mission-progress').style.width=`${Math.max(3,Math.min(100,(1-km/Math.max(.5,placePos[missions[activeMission].target].distanceTo(placePos['Colombo · Fort'])*.9))*100))}%`;}
  sun.position.x=-55+Math.sin(worldTime)*20;
  drawMap();renderer.render(scene,camera);
}
animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});


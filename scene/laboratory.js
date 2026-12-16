// Local coordinates are right handed. The display case floor is at y=0,
// the visitor looks towards -z. Batch the small parts by surface type.
import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry,
  IcosahedronGeometry, PlaneGeometry,
  Matrix4, Vector3, Euler, Quaternion } from 'three';
import { roots,filaments,watcher } from './specimens.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const pi=Math.PI, vec=p=>new Vector3(...p);
const chrome=[.62,.735,.856,.877],steel=[.33,.387,.491,.77],black=[.018,.023,.045,.045];
const metal=[.175,.228,.29,.62],glass=[1,1,1,.85,2],floor=[.125,.186,.267,.64,6];
const base=[.075,.114,.157,.708,8],led=[.12,.63,1.,.12,7];

function collection(length) {
  let transform=new Matrix4();
  const batches=Array.from({length},()=>({data:[],index:[]}));
  function group(p,r,build) {
    const prev=transform;
    transform=prev.clone().multiply(new Matrix4().makeRotationFromEuler(new Euler(...r)).setPosition(...p));
    build();
    transform=prev;
  }
  function part(geo,finish,p,r=[0,0,0],scale=[1,1,1],eventId=0) {
    const m=new Matrix4().compose(vec(p),r.isQuaternion?r:new Quaternion().setFromEuler(new Euler(...r)),vec(scale));
    geo.applyMatrix4(m.premultiply(transform));
    const {position,normal,uv}=geo.attributes;
    const [red,green,blue,shine,kind=0]=finish;
    const batch=batches[kind===2?2:kind===12 || kind===22?1:0], off=batch.data.length/14;
    for(let i=0;i<position.count;i++) {
      batch.data.push(position.getX(i),position.getY(i),position.getZ(i),
        normal.getX(i),normal.getY(i),normal.getZ(i),
        red,green,blue,shine,kind,eventId,uv.getX(i),uv.getY(i));
    }
    const list=geo.index?.array;
    for(let i=0;i<(list?.length ?? position.count);i++) batch.index.push(off+(list?list[i]:i));
  }
  function finish() {
    return batches.map(b=>({data:new Float32Array(b.data),index:new Uint32Array(b.index)}));
  }
  return {group,part,finish};
}

export function laboratory() {
  const {group,part,finish}=collection(3);
  let eventId=0;
  function box(f,p,d,b=0,r,segments=1) {
    part(b ? new RoundedBoxGeometry(...d,segments,b) : new BoxGeometry(...d),f,p,r,undefined,eventId);
  }
  function rod(f,a,b,rad,endRad=rad,steps=12) {
    const from=vec(a),to=vec(b),diff=to.clone().sub(from);
    const length=diff.length(),q=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),diff.normalize());
    part(new CylinderGeometry(endRad,rad,length,steps),f,from.lerp(to,.5).toArray(),q);
  }
  function ring(f,p,rad,w,r=[0,0,0]) {
    part(new TorusGeometry(rad,w,8,96),f,p,r);
  }
  function bolt(x,y,z,r=.042,rot=[0,0,0]){
    group([x,y,z],rot,()=>{
      rod(black,[0,0,0],[0,0,.012],r);
      rod(steel,[0,0,.013],[0,0,.02],r*.83,r*.7);
      rod(black,[0,0,.02],[0,0,.022],r*.38,r*.38,6);
    });
  }
  function shade(x,y,z,w,d,opacity=.8) {
    part(new PlaneGeometry(w,d),[0,0,0,opacity,12],[x,y,z],[-pi/2,0,0]);
  }
  const sides=[-1,1];
  const up=[-pi/2,0,0];

  // Display plinth. Layered edges catch the studio strip lights.
  box(black,[0,-.5,0],[5.99,.14,4.29],.07);
  box(chrome,[0,-.43,0],[6.1,.093,4.46],.045,undefined,3);
  box(base,[0,-.23,0],[6.16,.37,4.49],.112,undefined,3);
  box(black,[0,-.063,0],[6.11,.066,4.47],.031);
  box(chrome,[0,-.033,0],[6.09,.041,4.45],.018);
  box(floor,[0,-.016,0],[6.03,.036,4.39],.017);
  // One inset label for the simulated file. The matching light opposite it
  // shows which of the four specimens is selected.
  part(new PlaneGeometry(2.074,.239),[1,1,1,0,16],[-1.535,-.223,2.249]);
  for(let i=1;i<=4;i++){
    eventId=i;
    const x=1.538+.224*i;
    box(black,[x,-.221,2.249],[.154,.094,.022],.009);
    box(led,[x,-.221,2.263],[.106,.046,.011],.005);
  }
  eventId=0;
  for(const x of sides) for(const z of sides) {
    rod(metal,[x*2.62,-.658,z*1.83],[x*2.62,-.53,z*1.83],.193,.211,24);
    rod(black,[x*2.62,-.676,z*1.83],[x*2.62,-.647,z*1.83],.179,.189,24);
    bolt(x*2.77,.01,z*1.89,.061,up);
  }
  // One continuous bevelled glass envelope, retained by corner fittings.
  const roof=4.68;
  box(glass,[0,roof*.5,0],[6.02,roof,4.38],.142,undefined,6);
  for(const x of sides) {
    for(const z of sides) {
      box(glass,[x*2.928,roof*.5,z*2.1],[.105,roof-.04,.108],.048,undefined,3);
      for(const high of [0,1]) {
        const y=high?roof-.088:.073;
        box(chrome,[x*2.814,y,z*2.101],[.439,.237,.211],.076,undefined,3);
        box(chrome,[x*2.92,y,z*2.001],[.228,.237,.405],.074,undefined,3);
        box(chrome,[x*2.899,high?y-.084:y+.056,z*2.068],[.263,.368,.26],.083,undefined,3);
        bolt(x*2.73,y,z*2.208,.05,[0,z<0?pi:0,0]);
        bolt(x*3.035,y,z*1.92,.05,[0,x*pi/2,0]);
      }
    }
    box(glass,[0,roof-.051,x*2.128],[5.83,.089,.094],.043,undefined,3);
    box(glass,[x*2.949,roof-.047,0],[.089,.089,4.16],.042,undefined,3);
  }

  // The plinth is empty except for the glass, retaining ring and specimen.
  shade(0,.006,0,4.5,3.86,.376);
  ring(metal,[0,.008,0],1.73,.023,up);
  ring(black,[0,.01,0],1.65,.04,up);
  ring([1,.012,.05,0,17],[0,.041,0],1.65,.012,up);
  return finish();
}

// Keep the shared case and the selected specimen in separate draw calls.
// Lazily constructing the other specimens keeps the first frame inexpensive.
export function specimen(family) {
  const {part,finish}=collection(2);
  let seed=89653;
  function random() {
    seed=(1664525*seed+1013904223)>>>0;
    return seed/4294967296;
  }
  const pivot=[0,2.349,0];
  const sculpt={rat:spikes,ransomware:roots,infostealer:filaments,spyware:watcher}[family];
  sculpt(part,pivot,random);

  // Pinpoints suspended in the glass, with physical depth and parallax.
  for(let i=0;i<147;i++){
    const a=random()*pi*2, y=random()*2-1, d=Math.sqrt(1-y*y), r=1.39+random()*.75;
    const size=.005+Math.pow(random(),3)*.015;
    part(new IcosahedronGeometry(size,0),[1,.11,.09,0,14],
      [r*d*Math.cos(a),pivot[1]+r*y,r*d*Math.sin(a)]);
  }
  return finish();
}

function spikes(part,pivot,random) {
  const directions=[];
  for(let i=0;i<63;i++){
    const y=1-2*(i+.5)/63, side=Math.sqrt(1-y*y), a=2.399963*i+.117*(random()-.5);
    directions.push({
      x:side*Math.cos(a),y,z:side*Math.sin(a),
      size:.565+.535*random(), width:1.13+.96*random(),
      bend:.14+.43*random()
    });
  }
  const body=new SphereGeometry(1,300,166);
  const {position,uv}=body.attributes;
  for (let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    let best=-1, next=-1, dir;
    for(const d of directions){
      const v=x*d.x+y*d.y+z*d.z;
      if(v>best){ next=best; best=v; dir=d; }
      else if(v>next) next=v;
    }
    const distance=Math.sqrt(Math.max(0,2-2*best));
    const t=Math.max(0,1-distance*dir.width/.393);
    const height=Math.pow(t,2.9)*dir.size;
    const bend=height*height*dir.bend;
    const wave=Math.sin(9*x+3*y)*Math.sin(11*y-2*z)*Math.cos(8*z+x*4);
    const radius=1.193+height+.027*wave;
    position.setXYZ(i,x*radius+z*bend,y*radius+x*bend*.33,z*radius-x*bend);
    uv.setXY(i,height,best-next);
  }
  body.computeVertexNormals();
  part(body,[.62,.01,.024,.87,13],pivot);
}

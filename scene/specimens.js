import { BufferGeometry, BufferAttribute, SphereGeometry, Vector3 } from 'three';

const {cos,sin,PI}=Math, tau=PI*2;

// Sweep a closed ring along a profile. Join the normals across the UV seam
// so a moving specular highlight passes around the piece without a cut.
function loft(sides,rows,point) {
  const g=new BufferGeometry(), stride=sides+1, count=stride*(rows+1);
  const positions=new BufferAttribute(new Float32Array(count*3),3);
  const uv=new BufferAttribute(new Float32Array(count*2),2);
  const indices=[];
  for(let j=0;j<=rows;j++) for(let i=0;i<=sides;i++){
    const k=j*stride+i, u=i/sides, t=j/rows;
    const [x,y,z,s=u,v=t]=point(u,t,j);
    positions.setXYZ(k,x,y,z);
    uv.setXY(k,s,v);
    if(j<rows && i<sides) indices.push(k,k+1,k+stride,k+1,k+stride+1,k+stride);
  }
  g.setAttribute('position',positions);
  g.setAttribute('uv',uv);
  g.setIndex(indices);
  g.computeVertexNormals();
  const n=g.attributes.normal, a=new Vector3(), b=new Vector3();
  for(let j=0;j<=rows;j++){
    const k=j*stride;
    a.fromBufferAttribute(n,k).add(b.fromBufferAttribute(n,k+sides)).normalize();
    n.setXYZ(k,a.x,a.y,a.z);
    n.setXYZ(k+sides,a.x,a.y,a.z);
  }
  return g;
}

// Independent tubular strands with smoothly transported local axes.
function tube(path,thickness,sides,steps) {
  let axis=new Vector3(1,0,0), axisB=new Vector3(), center;
  const mesh=loft(sides,steps,(u,t)=>{
    if(u===0) {
      center=path(t);
      const normal=path(t+.0001).sub(path(t-.0001)).normalize();
      axis.projectOnPlane(normal).normalize();
      axisB.crossVectors(normal,axis);
    }
    const a=tau*u, rad=thickness(t);
    const p=center.clone().addScaledVector(axis,rad*cos(a)).addScaledVector(axisB,rad*sin(a));
    return [p.x,p.y,p.z];
  });
  return mesh;
}

// A fluted membrane wraps the nucleus. Long siphons taper independently
// while shorter frills follow the scalloped edge of the bell.
export function filaments(part,pivot,random){
  const turn=[-.08,.4,-.23];
  function bell(a,t){
    const q=t*1.74;
    const fold=cos(16*a+.48*sin(q*3.2));
    const hem=t**7;
    const radius=1.595*sin(q)*(.96+.055*cos(8*a+t*2)*t+.044*fold*t+.058*hem);
    const y=.515+1.34*cos(q)+hem*(.117*fold+.056*cos(8*a+t)+.038*cos(32*a));
    return [radius*cos(a),y,radius*sin(a)];
  }
  const membrane=loft(240,55,(u,t)=>bell(tau*u,.001+.999*t));
  part(membrane,[.1,.55,1,.86,22],pivot,turn);
  // A cluster of luminous lobes is visible through the translucent shell.
  const lobes=loft(136,55,(u,t)=>{
    const a=tau*u, v=.001+t*(PI-.002);
    const r=(.92+.086*cos(a*8+v)+.033*sin(v*14+a*5))*sin(v);
    return [r*cos(a),.69+.77*cos(v)+.082*sin(a*8)*sin(v),r*sin(a)];
  });
  part(lobes,[.36,.12,.97,.6,20],pivot,turn);

  function strand(path,thickness,phase,tint,sides,steps){
    part(tube(path,thickness,sides,steps),[phase,tint,0,.69,21],pivot,turn);
  }

  for(let i=0;i<58;i++) {
    const a=tau*(i+.24*random())/58, phase=random(), thick=i%5===0;
    const inner=i%2===0, steps=64;
    const radius=inner?.29+random()*.48:1.16+.275*random();
    const h=(inner?2.01:1.35)+.48*random();
    const width=thick?.064:inner?.021:.013;
    const curl=phase*6.28;
    const path=t=>{
      const w=a+t*(inner?2.81:1.12)+.31*sin(7.3*t+curl)*t;
      const r=radius*(1-(inner?.23:.31)*t)+.225*sin(t*7+curl)*t+.13*sin(11*t+a);
      return new Vector3(r*cos(w)+.39*t*t,.56-h*t+.105*sin(t*9+curl)*t,
                         r*sin(w)+.19*sin(t*6)*t);
    };
    strand(path,t=>width*(1.01-t**1.6)*(1+.30*cos(17*t+curl)),phase,inner?.9:.36,thick?10:6,steps);
  }
  for(let i=0;i<48;i++){
    const a=tau*(i+.25)/48, start=new Vector3(...bell(a,.978));
    const h=random()*.68+.21, w=random()*.22;
    const path=t=>{
      const b=a+.115*sin(6*t)*t, r=Math.hypot(start.x,start.z)+w*sin(5*t);
      return new Vector3(r*cos(b),start.y-t*h,r*sin(b));
    };
    strand(path,t=>.024*(1.05-t)+.022*t**15,random(),.09,6,22);
  }
}


// Irregular branching cords emerge from the folds of a purple nucleus.
// Child branches start on their parent's spline, even at oblique angles.
export function roots(part,pivot,random){
  const turn=[-.16,.73,.05,'YXZ'];
  const core=loft(136,76,(u,t)=>{
    const a=tau*u,q=.001+(PI-.002)*t;
    const r=.812+.094*sin(9*a+q*5)*sin(q)+.043*cos(q*17+sin(6*a)*3);
    return [r*sin(q)*cos(a),r*cos(q)*1.07,r*sin(q)*sin(a)];
  });
  part(core,[.42,.04,.85,1,27],pivot,turn);
  const node=(position,radius)=>{
    const bud=new SphereGeometry(radius,10,7).translate(...position.toArray());
    part(bud,[.8,.36,1,.85,29],pivot,turn);
  };
  function branch(origin,outward,length,radius,depth) {
    const side=outward.clone().cross(new Vector3(0,0,1)).normalize();
    const normal=side.clone().cross(outward).normalize();
    const twist=random()*tau, sway=.087+.091*random(), bend=(random()-.5)*.36;
    const path=t=>origin.clone().addScaledVector(outward,t*length)
      .addScaledVector(side,length*t*(sway*sin(t*6.5+twist)+bend*t))
      .addScaledVector(normal,length*t*.119*cos(7*t+twist));
    const width=t=>radius*(1.02-t)**1.18*(1+.109*sin(32*t+twist));
    part(tube(path,width,depth===2?12:6,depth===2?42:16),[twist,depth,.86,1,28],pivot,turn);
    if(depth>0) {
      for(let k=0;k<(depth===2?4:2);k++) {
        const t=.18+k*.172+.081*random(), dir=outward.clone().multiplyScalar(.44)
          .addScaledVector(side,(k%2?1:-1)*(.6+.3*random())).addScaledVector(normal,.77*(random()-.5)).normalize();
        branch(path(t),dir,length*(.24+.177*random()),width(t)*.58,depth-1);
        if(random()>.62) node(path(t),width(t)*.96);
      }
    } else if(random()>.54) node(path(.94),radius*.82+.009);
  }
  for(let i=0;i<22;i++){
    const a=tau*(i+.42*random())/22, z=sin(2.43*i)*.68;
    const axis=new Vector3(cos(a),sin(a),z).normalize();
    branch(axis.clone().multiplyScalar(.56),axis,1.18+.34*random(),.14+.12*random(),2);
  }
}

export function watcher(part,pivot,random){
  const turn=[-.232,.746,.089,'YXZ'];
  const add=(g,kind,v=0)=>part(g,[v,.09,.323,.87,kind],pivot,turn);
  const orb=(x,y,z,r,kind)=>add(new SphereGeometry(r,40,26).translate(x,y,z),kind);
  orb(0,0,-.09,1.173,30);

  // Each lens has its own gaze direction, glossy socket and moving pupil.
  function eye(x,y,z,size,angle,phase){
    const shift=g=>g.rotateY(angle).translate(x,y,z);
    orb(x,y,z,size*1.14,30);
    const lens=loft(68,28,(u,t)=>{
      const a=-tau*u,q=.001+t*1.26;
      return [size*sin(q)*cos(a),size*sin(q)*sin(a),size*(.32+1.034*cos(q))];
    });
    add(shift(lens),32,phase);
    const socket=loft(80,18,(u,t)=>{
      const a=tau*u,q=PI*1.52*t;
      const ring=size*(.98+.125*cos(q)+.036*sin(a*19));
      return [ring*cos(a),ring*sin(a),size*(.66+.295*sin(q)+.061*cos(9*a))];
    });
    add(shift(socket),30);
  }
  eye(0,.015,.858,.697,0,0);
  for(let i=0;i<9;i++) {
    const a=tau*i/9+.136;
    const r=1.062+.038*sin(16*a);
    const radius=.228+.115*random();
    eye(r*cos(a),r*sin(a),.47+.122*cos(i*6),radius,.27*cos(a),.42+i);
  }
  // Two uneven rows of needle teeth arch over the central eye.
  for(let i=0;i<44;i++) {
    const a=tau*(i+.27*random())/44;
    const length=(i%3===0?.29:.114)+random()*.157;
    const fang=t=>{
      const r=.824-.054*t-length*t*t, angle=a+.084*t;
      return new Vector3(r*cos(angle),.015+r*sin(angle),1.209+.57*t-.1*t*t);
    };
    add(tube(fang,t=>.058*(1.01-t)**1.22,8,18),33,random());
  }
  // Sweeping barbed tendrils cross at different depths behind the sockets.
  for(let i=0;i<38;i++) {
    const a=tau*(i+.16*random())/38;
    const twist=(i%2?-1:1)*(.311+random()*.49), phase=random()*6;
    const length=1.037+random()*.295;
    const path=t=>{
      const b=a+twist*t*t+.073*sin(t*8+phase);
      const r=.885+length*sin(t*1.983)+.078*cos(t*14+phase);
      return new Vector3(r*cos(b),r*sin(b),-.18+.416*sin(t*6+phase)-.67*t+.62*t**5);
    };
    const w=t=>(i%3===0?.19:.125)*(1.007-t)**1.48*(1+.087*sin(43*t));
    add(tube(path,w,10,40),31,phase);
    for(const start of [.32,.52,.67]){
      const origin=path(start);
      const barb=t=>origin.clone().lerp(path(start+.14*t),.63)
        .add(new Vector3(-.116*t*sin(a),.116*t*cos(a),.285*t*t));
      add(tube(barb,t=>w(start)*.75*(1.01-t),6,9),31,phase);
    }
  }
}

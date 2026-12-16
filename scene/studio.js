// Analytic studio lights use display-referred colours, so the WebGL result
// and the offline WebP renders share a palette without an external HDR map.
export const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 finish;
layout(location=3) in vec2 flags;
layout(location=4) in vec2 coord;
uniform mat4 rotation;
uniform int selected;
uniform float time;
out vec3 N, W, V, objectPoint;
flat out vec4 material;
flat out int kind, bay;
out vec2 uv;
void main(){
  vec3 p=position, n=normal;
  objectPoint=p-vec3(0.,2.349,0.);
  material=finish;
  kind=int(flags.x+.5);
  uv=coord;
  if(kind==13 || kind==14 || kind>=18){
    vec3 pivot=vec3(0.,2.349,0.);
    float a=.327+.21*sin(time);
    if(kind>=27 && kind<=29) a=.327+time*.16;
    if(selected==4) a=.327+.162*sin(time);
    if(kind==13 || (kind>=20 && kind<=22)) a=.327+time*.38;
    mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
    float breath=1.+.027*sin(2.4*time+3.2*p.y)*uv.x;
    if(kind>=18) breath=1.;
    if(selected==4 && kind>=30) breath=.885;
    if(kind>=20 && kind<=22) {
      breath=.943;
      float pulse=sin(time*2.1-1.9*objectPoint.y);
      float end=kind==21 ? uv.y : 0.;
      p.xz*=1.+.045*pulse*(1.-end);
      p.xz+=end*end*vec2(.196*sin(time*2.4+4.2*objectPoint.y),.119*cos(time*2.1+objectPoint.x*2.));
      p.y+=.06*pulse*end;
    } else if(kind>=27 && kind<=29) {
      breath=.971+.042*cos(3.*time+length(objectPoint)*4.);
      p.x+=.086*objectPoint.y*sin(time*2.);
    } else if(kind==31) {
      float tip=uv.y*uv.y;
      p.xy+=.116*tip*vec2(sin(time*2.+2.*p.y),cos(time*3.+p.x*3.));
      p.z+=.11*tip*sin(time*2.+material.x);
    }
    p=pivot+(p-pivot)*(.98*breath);
    p.xz=pivot.xz+spin*(p.xz-pivot.xz);
    n.xz=spin*n.xz;
    p.y+=sin(time*1.72)*.047-.074;
  }
  bay=int(flags.y);
  W=p;
  N=mat3(rotation)*n;
  V=mat3(rotation)*(p-vec3(0.,1.972,0.));
  float w=1.-V.z*.026;
  gl_Position=vec4(V.x/4.11,(V.y+.083)/3.89,-V.z*.142,w);
}`;

export const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 N,W,V,objectPoint;
flat in vec4 material;
flat in int kind, bay;
uniform int selected;
in vec2 uv;
out vec4 pixel;
uniform sampler2D plate;
uniform vec3 pigment;
uniform float time;
float hash3(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
float field(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(
    mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),
        mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
        mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float line(float d,float w){
  float t=d/w;
  return 1./(1.+t*t);
}
float noise(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z)-.5;
}

void main(){
  if(kind==12){
    float t=1.-smoothstep(.10,.5,length(uv-.5));
    pixel=vec4(0.,0.,0.,material.w*t);
    return;
  }
  if(kind==16){
    float text=texture(plate,uv).a;
    if(text<.1) discard;
    pixel=vec4(mix(vec3(.12,.15,.19),vec3(.87,.92,1.),text),1.);
    return;
  }
  vec3 n=normalize(N), eye=normalize(vec3(0.,0.,38.46)-V);
  vec3 r=reflect(-eye,n);
  vec3 key=normalize(vec3(-.51,.786,.37));
  float grain=noise(gl_FragCoord.xy);
  float rim=pow(1.-clamp(dot(eye,n),0.,1.),3.);
  float x=r.x-.119*V.x, y=r.y-.137*V.y;
  float left=line(x+.85-.20*y,.112);
  float strip=line(x-.682+.13*y,.045);
  float top=line(y-.701+.12*x,.107);
  float window=line(x+.238+.09*y,.27);
  float bottom=line(y+.81,.064);
  vec3 white=vec3(.906,.956,1.),blue=vec3(.124,.548,1.);
  vec3 t=material.xyz;
  if(kind==2){
    // Highlights along the polished edges of the case and broad, very faint
    // studio reflections on the flat panes. No background refraction pass.
    float spec=.62*left+.55*strip+.78*top+.44*bottom+.119*window;
    float glint=line(V.x+V.y*.22+2.5,.097)+line(V.x-V.y*.17-2.47,.058);
    vec3 face=vec3(3.01-abs(W.x),min(4.68-W.y,W.y),2.19-abs(W.z));
    float edge=min(min(max(face.x,face.z),max(face.x,face.y)),max(face.y,face.z));
    float density=1.-smoothstep(.038,.207,edge);
    float band=line(edge-.042,.009)+.67*line(edge-.118,.012)+.46*line(edge-.173,.005);
    float variation=.61+.33*cos(V.x*3.4+V.y*2.29+2.4*r.z)+.119*sin(3.*V.y-2.*V.x);
    float reflection=glint*1.29+spec+.46*variation;
    float a=.012+.04*spec+.053*glint+.092*rim+density*(.042+reflection*.19+.44*rim);
    a+=band*(.298+.48*variation+.4*glint);
    vec3 col=mix(vec3(.137,.255,.41),white,clamp(.58*reflection+.35*rim+.61*band,0.,1.));
    // The suspended specimen casts a faint reflection on the interior glass.
    float reflected=line(length(W-vec3(0.,2.349,0.))-2.19,.14);
    col+=pigment*.56*reflected;
    pixel=vec4(col,min(.94,a+.052*reflected));
    return;
  }
  float lambert=.18+.59*max(0.,dot(n,key))+.15*max(0.,n.y)+.085*max(0.,n.z);
  float metal=material.w;
  float ambient=.81+.19*smoothstep(.08,1.12,W.y);
  if(W.y<0.) ambient=1.;
  if(kind==6){
    metal=.265;
    t*=.76;
  }
  if(kind==8){
    float hatch=(sin((W.x+W.z+W.y)*296.)*sin((W.x+W.z-W.y)*296.));
    t*=1.+.111*hatch;
    t+=vec3(.026,.036,.057);
  }
  float reflection=.32*window+.8*left+.62*strip+.61*top+.4*bottom+.56*rim;
  float hot=pow(max(0.,dot(r,normalize(vec3(-.73,.57,.377)))),27.);
  float sweep=line(V.x+1.82+V.y*.215,.244)+.9*line(V.x-2.53-V.y*.094,.311);
  reflection+=.153*sweep+.46*hot;
  vec3 specTint=mix(white,normalize(t+.01)*1.44,.70);
  vec3 c=t*lambert*ambient+specTint*metal*(.54*reflection*reflection+.102*reflection);
  c+=vec3(.02,.026,.034)*grain;
  if(kind==6){
    float d=length(W.xz);
    c+=pigment*.44*line(d-1.65,.116);
    c+=pigment*.38*line(d,.83);
    c+=pigment*.26*line(d-.91,.415)*(.57+.43*sin(7.*atan(W.x,W.z)-time*1.8));
    c+=blue*.068*smoothstep(1.7,2.34,d);
  }
  if(kind==7){
    c=bay==selected ? pigment+vec3(.22,.23,.16) : vec3(.056,.094,.15)+pigment*.092;
  }
  vec3 toVirus=vec3(0.,2.349,0.)-W;
  float radiance=.918+.1*sin(time*2.);
  if(kind==13){
    // Light diffusing under the glass skin follows the folds of the surface.
    vec3 p=objectPoint;
    float veins=field(p*4.3+vec3(0.,time*.11,0.))+.36*field(p*12.)+.117*field(p*30.);
    float seam=uv.y+.011*(veins-.75);
    float fine=line(veins-.66,.015);
    float blood=line(seam,.006);
    float core=line(uv.x,.16);
    float light=radiance*core*(.052+1.36*blood+.39*fine+.43*line(veins-.66,.091));
    vec3 scarlet=vec3(1.,.014,.041);
    c=vec3(.028,.004,.017)+vec3(.231,.006,.019)*lambert*lambert;
    c+=scarlet*(light+.45*rim);
    c+=vec3(.73,.42,.31)*max(0.,light-.83);
    float env=pow(reflection,2.);
    c+=vec3(.237,.029,.04)*env;
    c+=vec3(.61,.78,1.)*(.16*rim+.74*pow(left,6.)*pow(top,2.)+.38*pow(strip,6.)*pow(bottom,2.));
    c+=vec3(.91,.78,.84)*.69*pow(max(0.,dot(r,normalize(vec3(-.28,.612,.724)))),67.);
    c+=vec3(.84,.51,.61)*(.63*hot+.59*pow(max(0.,dot(r,normalize(vec3(.56,.70,.42)))),27.));
    c+=vec3(.296,.245,.308)*(pow(left,4.)+.48*pow(strip,4.)+.52*pow(top,4.));
    c+=vec3(.12,.011,.032)*line(veins-.81,.013);
    c+=vec3(.24,.028,.023)*smoothstep(.54,1.,uv.x);
    c+=vec3(.02,.012,.011)*grain;
  } else if(kind==33){
    vec3 enamel=mix(vec3(.32,.19,.149),vec3(.96,.873,.674),uv.y);
    c=enamel*(.41+.724*lambert+.084*field(objectPoint*25.));
    c+=pigment*(.18*rim+.20*reflection+.25*pow(1.-uv.y,3.));
    c+=white*(.69*hot+.17*pow(strip,5.)+.117*pow(top,5.));
  } else if(kind==20){
    // Violet lobes shimmer beneath the semi-transparent blue membrane.
    float v=field(objectPoint*3.+vec3(0.,time*.16,0.))+.37*field(objectPoint*8.);
    float arc=line(v-.65,.033)+.27*line(v-.65,.13);
    c=vec3(.087,.02,.31)+vec3(.53,.09,.86)*(arc+.34*reflection);
    c+=vec3(.51,.61,1.)*(.48*rim+.58*line(v-.65,.01));
    c+=vec3(.31,.1,.63)*line(uv.y-.43,.21);
  } else if(kind==21){
    float tip=uv.y, signal=line(fract(tip+time*.29+material.x)-.5,.061);
    float wave=.52+.49*sin(tip*13.+time*1.94+material.x*19.);
    vec3 fibre=mix(vec3(.013,.61,.91),vec3(.434,.123,1.),material.y);
    c=fibre*(.32+.58*wave+.26*reflection+.17*rim);
    c+=vec3(.43,.91,1.)*(.8*signal+.33*rim+.22*pow(left,5.));
    c+=vec3(.24,.67,1.)*(pow(tip,21.)+.15*hot);
    c*=.72+.33*smoothstep(-1.6,1.0,V.z);
  } else if(kind==22){
    float a=uv.x*6.2831853, v=uv.y;
    float u=16.*a+.48*sin(v*5.568);
    float vein=line(sin(u*.5),.14)*smoothstep(.0,.39,v);
    float ridge=line(cos(u*.5),.39);
    float edge=line(v-.987,.015);
    float speck=field(objectPoint*27.);
    float flow=field(objectPoint*4.3+vec3(0.,-time*.074,0.))+.19*field(objectPoint*13.);
    float dots=line(sin(69.*v+u*.5),.23)*line(sin(u*.5-1.),.28);
    float glint=pow(strip,6.)+.86*pow(left,5.)+.73*pow(top,5.);
    float textureVein=line(flow-.57,.024);
    float pulse=.63+.37*sin(time*2.8+6.2*v);
    vec3 cyan=vec3(.056,.865,1.);
    c=vec3(.019,.113,.336)+vec3(.009,.32,.56)*lambert+.16*ridge*cyan;
    c+=vec3(.102,.368,.847)*(.62*reflection*reflection+.56*textureVein+.34*flow);
    c+=vec3(.78,.95,1.)*(.55*glint+.75*hot+.49*rim);
    c+=cyan*(edge+vein*(.51+.5*pulse)+.32*line(v-.91,.014));
    c+=vec3(.68,.91,1.)*(1.16*dots+.61*edge+.27*vein+smoothstep(.8,.96,speck));
    c+=vec3(.04,.13,.22)*grain;
    float opacity=.18+.34*rim+.49*vein+.18*ridge+.22*glint+.12*textureVein+.37*dots+.74*edge;
    pixel=vec4(c,min(.97,opacity)*(gl_FrontFacing?1.:.56));
    return;
  } else if(kind>=27 && kind<=29){
    vec3 orchid=vec3(.56,.139,.93);
    float threads=field(objectPoint*8.+vec3(0.,time*.054,0.))+.3*field(objectPoint*22.);
    float pulse=line(fract(length(objectPoint)*.63-time*.3183)-.5,.091);
    c=vec3(.041,.007,.088)+vec3(.207,.048,.36)*lambert;
    c+=vec3(.242,.065,.52)*reflection*reflection;
    c+=vec3(.614,.53,1.)*(.68*hot+.31*pow(left,5.)+.18*pow(strip,5.));
    c+=orchid*(.36*rim+.153*threads+.24*pulse);
    if(kind==27){
      c+=vec3(.856,.445,.934)*(line(threads-.65,.035)+.27*line(threads-.65,.147));
      c+=vec3(.41,.2,.78)*line(threads-.65,.011);
    } else if(kind==28) {
      c+=vec3(.486,.206,1.)*(.25*uv.y+.4*pulse+.13*line(sin(uv.x*9.42),.27));
    } else {
      c+=vec3(.611,.216,.594)*(.36+pulse);
      c+=vec3(.45,.4,1.)*rim;
    }
  } else if(kind==30 || kind==31){
    float v=field(objectPoint*6.)+.37*field(objectPoint*27.);
    vec3 rose=vec3(.978,.023,.222);
    c=vec3(.022,.003,.018)+vec3(.082,.009,.047)*lambert;
    c+=vec3(.243,.082,.169)*reflection*reflection;
    c+=vec3(.892,.719,.835)*(.69*hot+.24*pow(left,5.)+.21*pow(strip,5.)+.17*pow(top,5.));
    c+=rose*(.425*rim+.182*line(v-.68,.026));
    if(kind==31) c+=rose*(.39*line(uv.y-.72,.015)+.76*pow(uv.y,5.)+.049*cos(uv.y*103.));
  } else if(kind==32){
    float a=-uv.x*6.283185;
    vec2 pt=sin(uv.y*1.26)*vec2(cos(a),sin(a));
    float phase=material.x;
    vec2 gaze=vec2(tanh(3.*sin(2.*time+phase)),cos(time*3.+phase*2.));
    vec2 moved=pt-vec2(.112,.064)*gaze;
    float d=length(moved), angle=atan(moved.y,moved.x);
    float radial=field(vec3(39.*cos(angle),39.*sin(angle),d*5.))+.52*field(vec3(95.*cos(angle),95.*sin(angle),d*2.));
    float pupil=length(moved*vec2(1.61+.49*cos(2.*time+phase),1.));
    float vessels=field(objectPoint*6.)+.23*field(objectPoint*17.);
    float edge=smoothstep(.42,.96,length(pt));
    c=mix(vec3(.954,.812,.728),vec3(.423,.008,.063),edge);
    c*=.718+.366*lambert;
    c-=vec3(.24,.42,.32)*line(vessels-.625,.03)*edge;
    vec3 iris=vec3(.355,.006,.06)+vec3(.913,.056,.205)*radial;
    iris+=vec3(1.,.455,.26)*line(pupil-.418,.096);
    iris+=vec3(.284,.049,.06)*line(d-.632,.017);
    iris*=1.-.89*smoothstep(.502,.615,d);
    iris=mix(vec3(.009,.003,.01),iris,smoothstep(.338,.363,pupil));
    c=mix(iris,c,smoothstep(.612,.64,d));
    c*=1.-.95*smoothstep(.80,.948,length(pt));
    c+=vec3(.17,.103,.148)*reflection*reflection;
    c+=white*(.53*pow(left,6.)*top+.47*pow(strip,5.)*bottom+.081*top);
    c+=white*(1.44*line(length(pt-vec2(-.22,.307)),.063)+.97*line(length(pt-vec2(-.08,.331)),.026));
  } else if(kind==14){
    c=(pigment+vec3(.05,.087,.01))*(.64+.34*sin(3.55*time+24.*objectPoint.y))+white*rim*.42;
  } else if(kind==17){
    c=(pigment+vec3(.16,.123,.083))*radiance;
  } else if(kind!=7 && kind!=11){
    float bounce=max(0.,dot(n,normalize(toVirus)));
    float flux=radiance*.92/(.27+dot(toVirus,toVirus));
    c+=pigment*flux*(.18+.55*reflection+.47*bounce);
  }
  pixel=vec4(c,1.);
}`;

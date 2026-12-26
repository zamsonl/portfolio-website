// SMK Royal Cast Collection, Head of David, KAS2232 (public domain).
// https://modelsxi.com/head-of-david — simplified in Blender with baked ambient occlusion.
// A single pass through the cast and its orbit. Each face has its own
// centre so the surface can separate without stretching the triangles.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec4 normal;
layout(location=2) in vec3 centre;
uniform float angle, pitch, roll, phase, progress;
uniform int orbit;
out vec3 N, P;
out vec4 tint;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
float rnd(vec3 x){
 x = fract(x*vec3(115.81, 123.75, 107.2));
 x+=dot(x,x.yzx+19.19);
 return fract((x.x+x.y)*x.z);
}
void main(){
 vec3 p=point,n=normal.xyz;
 float regroup=smoothstep(.30,.78,progress);
 float lift=.25+.1*sin(phase)-progress*.98;
 float tilt=.215+.07*cos(phase*.77)+progress*2.8;
 float kind=0.,ao=normal.w;
 if(orbit==0){
   vec3 c=centre;
   mat2 horizontal=rotate(-angle), vertical=rotate(pitch), verticalZ=rotate(roll);
   p.xz=horizontal*p.xz; n.xz=horizontal*n.xz;c.xz=horizontal*c.xz;
   p.yz=vertical*p.yz;n.yz=vertical*n.yz;c.yz=vertical*c.yz;
   p.xy=verticalZ*p.xy;n.xy=verticalZ*n.xy;c.xy=verticalZ*c.xy;
   float dice=rnd(centre), r=rnd(centre.zyx+.173),s=rnd(centre.yzx-.173);
   // A field of fragments breaks from the neck first, then travels upwards.
   float boundary=-.81+.13*sin(6.*c.x+3.*c.z)-.16*c.x;
   float split=smoothstep(-.23,.18,boundary-c.y+(.35-r)*.32);
   float stray=step(.97,s)*smoothstep(.26,.56,-c.x)*.66;
   float force=max(stray,max(split,smoothstep(-.3,.45,progress*2.6-.12-c.y-.94+r*.55)));
   vec3 d=p-c;
   d.xy=rotate(dice*force*18.)*d.xy;
   d.yz=rotate(s*force*13.)*d.yz;
   d*=1.-force*(.3+.5*dice);
   d*=mix(1.,min(1.,.024/max(length(d),.0001)),smoothstep(.06,.52,force));
   p=c+d+vec3((r-.6)*(1.+progress)+sin(phase+dice*20.)*.055,
          (dice-.58)*.74+sin(phase+r*29.)*.075,(s-.5)*1.5)*force;
   if(force>.18 && dice>.91)kind=1.;
   // After the break, gather the fragments into two interlocking paths.
   float theta=dice*6.2831853+phase*.52+progress*4.5;
   float tube=s*6.2831853;
   float radius=.51 + .19*cos(3.*theta)+r*.16*cos(tube);
   vec3 path=vec3(radius*cos(theta*2.),radius*sin(theta*2.),.24*sin(3.*theta)+r*.16*sin(tube));
   path.yz=rotate(phase*.26+.36)*path.yz;
   path.xz=rotate(.65+.28*sin(phase))*path.xz;
   path.xy=rotate(.57+.55*sin(phase*.65))*path.xy;
   p=mix(p,path+d*1.85*min(1.,.018/max(length(d),.0001)),regroup);
   float slits=step(.0,sin(c.y*48.))*step(c.y,-.35)*step(-.67,c.y);
   p.x-=.046*slits*(1.-regroup);
   n.xz=rotate(force*dice*11.)*n.xz;
   vec3 light=p;
   light.xy=rotate(-tilt)*light.xy;
   light.yz=rotate(-lift)*light.yz;
   if(abs(light.y-.245)<.12)ao*=.8+.2*smoothstep(.0,.12,abs(light.y-.245));
 }else{
   p*=1.-.1*regroup; p.yz=rotate(lift)*p.yz; n.yz=rotate(lift)*n.yz;
   p.xy=rotate(tilt)*p.xy; n.xy=rotate(tilt)*n.xy;
   kind=2.;
 }
 tint=vec4(ao,kind,0.,1.);
 P=p; N=n;
 p.y+=.026*regroup; gl_Position=vec4(p.x*.65,p.y* .954,-p.z*.36,1.);
}`
const fragment = `#version 300 es
precision highp float;
in vec3 N,P;
in vec4 tint;
out vec4 col;
float grain(vec2 p){
 return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))))-.5;
}
void main(){
 vec3 n=normalize(N);
 float g=grain(gl_FragCoord.xy);
 float ao=pow(max(.0,tint.x),1.9);
 vec3 h=normalize(vec3(-.48,.68,.59));
 float l=max(0.,dot(h,n));
 float edge=pow(1.-max(.0,n.z),3.);
 float rim=pow(max(0.,dot(normalize(vec3(.88,.31,-.22)),n)),4.);
 float spec=pow(max(0.,dot(n,normalize(vec3(-.41,.56,.74)))),15.);
 float v=(.058+.31*l*l+.16*max(0.,dot(n,normalize(vec3(.69,.62,.35))))+spec*.27+rim*.84+.12*edge)*(.19+.81*ao)+.018;
 v+=g*(.059+.26*v);
 vec3 color=vec3(v*.97,v*.985,v);
 if(tint.y>.5){
   float f=clamp(dot(n,vec3(-.78,.3,.38)),0.,1.);
   color=mix(vec3(1.,.275,.035),vec3(1.,.45,.065),f);
   color+=g*.045;
   if(tint.y>1.5){
     color+=vec3(.33,.39,.3)*smoothstep(.66,.94,n.y);
     color*=.60+.40*smoothstep(-.96,-.22,n.y);
     color*=.63+.37*smoothstep(-.76,.12,P.z);
   }
 }
 col=vec4(color,1.);
}`

function surface(buffer) {
  const count = new Uint32Array(buffer, 0, 1)[0]
  const v = new DataView(buffer, 4),
    indices = new Uint16Array(buffer, 4 + count * 10)
  const result = new Float32Array(indices.length * 10)
  for (let i = 0; i < indices.length; i += 3) {
    let x = 0,
      y = 0,
      z = 0
    for (let k = i; k < i + 3; k++) {
      const j = indices[k] * 10,
        a = k * 10
      x += result[a] = v.getInt16(j, true) / 32767
      y += result[a + 1] = v.getInt16(j + 2, true) / 32767
      z += result[a + 2] = v.getInt16(j + 4, true) / 32767
      result[a + 3] = v.getInt8(j + 6) / 127
      result[a + 4] = v.getInt8(j + 7) / 127
      result[a + 5] = v.getInt8(j + 8) / 127
      result[a + 6] = v.getUint8(j + 9) / 255
    }
    for (let k = i; k < i + 3; k++) {
      result[k * 10 + 7] = x / 3
      result[k * 10 + 8] = y / 3
      result[k * 10 + 9] = z / 3
    }
  }
  return result
}

function ring() {
  const result = []
  function point(i, j) {
    const a = (i * Math.PI) / 160,
      b = (j * Math.PI) / 16,
      r = 0.935 + 0.037 * Math.cos(b)
    result.push(
      r * Math.cos(a),
      0.245 + 0.037 * Math.sin(b),
      r * Math.sin(a),
      Math.cos(b) * Math.cos(a),
      Math.sin(b),
      Math.cos(b) * Math.sin(a),
      1,
      0,
      0,
      0,
    )
  }
  for (let i = 0; i < 320; i++)
    for (let j = 0; j < 32; j++) {
      point(i, j)
      point(i + 1, j)
      point(i, j + 1)
      point(i, j + 1)
      point(i + 1, j)
      point(i + 1, j + 1)
    }
  return new Float32Array(result)
}

export async function createCast(holder, motion) {
  const canvas = holder.querySelector('canvas')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) return
  const file = await fetch(new URL('cast.bin', import.meta.url))
  if (!file.ok) return
  const program = gl.createProgram()
  for (const [type, code] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, code)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const names = ['angle', 'pitch', 'roll', 'phase', 'progress', 'orbit']
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)]))
  function geometry(data) {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    for (const [id, size, offset] of [
      [0, 3, 0],
      [1, 4, 12],
      [2, 3, 28],
    ]) {
      gl.enableVertexAttribArray(id)
      gl.vertexAttribPointer(id, size, gl.FLOAT, false, 40, offset)
    }
    return () => {
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 10)
    }
  }
  const head = geometry(surface(await file.arrayBuffer())),
    halo = geometry(ring())
  let spin = 0,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    drag = null,
    frame,
    time = 0,
    last = 0,
    visible = false
  function resize() {
    const scale = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.min(2592, Math.round(canvas.clientWidth * scale))
    canvas.height = Math.round(canvas.width / 1.5)
    gl.viewport(0, 0, canvas.width, canvas.height)
    render()
  }
  function render() {
    const p = motion.progress
    gl.uniform1f(u.phase, time)
    gl.uniform1f(u.angle, 1.57 + x + spin + Math.sin(time) * 0.066 + p * 3.05)
    gl.uniform1f(u.pitch, -0.165 + y + p * 0.28)
    gl.uniform1f(u.roll, -0.075 + p * 0.43)
    gl.uniform1f(u.progress, p)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform1i(u.orbit, 0)
    head()
    gl.uniform1i(u.orbit, 1)
    halo()
  }
  function tick(t) {
    frame = 0
    const dt = Math.min(0.06, (t - last) * 0.001)
    last = t
    time += dt * 0.71
    x += (tx - x) * dt * 6
    y += (ty - y) * dt * 6
    render()
    wake()
  }
  function wake() {
    if (
      visible &&
      !frame &&
      !document.hidden &&
      !motion.paused &&
      !document.querySelector('dialog[open]')
    )
      frame = requestAnimationFrame(tick)
  }
  const grip = holder.querySelector('.grip')
  grip.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    grip.setPointerCapture(e.pointerId)
    drag = e.clientX
  })
  window.addEventListener(
    'pointermove',
    (e) => {
      if (drag !== null) {
        spin += (e.clientX - drag) * 0.009
        drag = e.clientX
      } else if (e.pointerType === 'mouse') {
        tx = (e.clientX / innerWidth - 0.5) * 0.36
        ty = (e.clientY / innerHeight - 0.5) * 0.23
      }
    },
    { passive: true },
  )
  grip.addEventListener('lostpointercapture', () => {
    drag = null
  })
  grip.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      spin += e.key === 'ArrowRight' ? 0.32 : -0.32
    }
    if (e.key === 'Home') spin = 0
  })
  canvas.addEventListener('webglcontextlost', () => {
    holder.classList.remove('live')
    visible = false
    cancelAnimationFrame(frame)
  })
  resize()
  holder.classList.add('live')
  motion.wake = wake
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  }).observe(holder)
  document.addEventListener('visibilitychange', wake)
  document.querySelectorAll('dialog').forEach((el) => el.addEventListener('close', wake))
}

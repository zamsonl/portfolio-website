import { BoxGeometry, OrthographicCamera } from './three-core.js'

// A single instanced draw for the pins, boards, leads and pixels. All lengths
// in the Blender export are signed 16-bit fixed point with 12 fractional bits.
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 centre;
layout(location=2) in vec4 size;
layout(location=3) in vec2 data;
uniform mat4 projection, view;
uniform float spread, blue, events;
out vec3 normal, local;
flat out int surface;
void main() {
  int layer = int(data.y);
  surface = int(data.x);
  if ((layer==4 && blue>.5) || (layer==5 && blue<=.5)) {
    gl_Position=vec4(2.,0.,0.,1.); return;
  }
  vec3 halfSize = size.xyz / 8192.;
  float r = min(size.w / 4096.,min(halfSize.x,min(halfSize.y,halfSize.z))*.95);
  normal = normalize(sign(point)*step(vec3(.8),abs(point)));
  local=centre/4096.+sign(point)*(halfSize-r)+normal*r;
  // Lift the four wafers parallel to the base. Pixels remain attached.
  float lift=min(float(layer),3.)-1.5;
  vec3 position = local + vec3(0.,0.,lift*spread*1.18);
  if(layer==6) {
    if (spread<.08 || float(surface-12)>events) {
      gl_Position=vec4(2.,0.,0.,1.); return;
    }
    position.z=local.z*(spread*3.54+.6)+.199;
  } else if(layer>=4) surface=20;
  gl_Position=projection*view*vec4(position,1.);
}`

const fragment = `#version 300 es
precision highp float;
in vec3 normal,local;
flat in int surface;
uniform float blue,red,spread,events;
uniform vec3 eye;
uniform sampler2D legend;
out vec4 pixel;
float strip(float x, float width) {
  return 1.-smoothstep(0.,width,abs(x));
}
void main() {
  vec3 n=normalize(normal);
  vec3 ref=reflect(-eye,n);
  vec3 p=local;
  float u=p.x*.86-p.y*.27+p.z*.24;
  float v=p.y*.76+p.x*.44;
  vec3 violet=vec3(.48,.10,1.);
  vec3 base=mix(mix(violet,vec3(1.,.055,.14),red),vec3(.04,.43,1.),blue);
  vec3 hot=mix(mix(vec3(.92,.78,1.),vec3(1.,.43,.31),red),vec3(.29,.95,1.),blue);
  vec3 left=mix(vec3(1.,.06,.27),vec3(.01,.38,1.),blue);
  vec3 right=mix(vec3(.065,.3,1.),vec3(1.,.14,.04),red);
  vec3 rim=mix(left,right,smoothstep(-1.,1.,u));
  float facing=max(0.,dot(n,eye));
  float edge=pow(1.-facing,3.);
  // Analytic studio lights: long, narrow softboxes and two tinted rims.
  vec3 q=ref+p*.126;
  float key=strip(q.y+.15*q.x-.825,.17);
  float line=strip(q.y+.15*q.x-.84,.021);
  float streak=strip(q.x-.26*q.z+.22,.31);
  vec3 spec=vec3(.70,.74,1.)*(.13*streak+.57*key+.31*line);
  spec+=left*(strip(q.x+.67,.18)*.62+strip(q.x+.694,.034)*.41);
  spec+=right*(strip(q.x-.655,.21)*.69+strip(q.x-.65,.035)*.66);
  spec+=hot*.52*strip(q.z+.41,.15);
  float side=max(abs(n.x),abs(n.y));
  float level=.51+.37*n.z+.09*n.x+.1*sin(5.*v+2.*u);
  vec3 shine=spec+rim*edge*.73+base*.09+rim*(.07+.215*side);
  float grain=fract(sin(dot(floor(p.xy*481.),vec2(12.987,71.27)))*43107.);
  vec3 c=vec3(.054,.044,.109)*level+shine*.11;
  if(surface==1) c=vec3(.105,.09,.16)*level+shine*.39;
  if(surface==2) c=vec3(.19,.18,.29)*level+shine*.55;
  if(surface==3) c=vec3(.19,.19,.27)*level+shine*.96+edge*.16;
  if(surface==4) {
    float distanceToEdge=max(abs(p.x),abs(p.y));
    float halo=1.-smoothstep(1.,2.22,length(p.xy));
    c=vec3(.041,.025,.091)+base*(.09+.25*halo)+shine*.25
      +rim*pow(min(1.,abs(u)*.495),2.)*.28;
    c+=.03*grain+.09*streak;
    if(p.z>.54 && abs(p.y+1.79)<.205 && abs(p.x)<1.36) {
      vec2 uv=vec2(p.x/2.72+.5, .5-(p.y+1.79)/.41);
      uv.y=(uv.y+step(.5,blue))*.5;
      c+=texture(legend,uv).a*vec3(.69,.67,.76);
    }
    c+=.17*strip(distanceToEdge-2.079,.022);
  }
  if(surface==5 || surface==10) c=base*.51+shine*.56+hot*.16;
  if(surface==6) c=base*1.11+hot*.24+spec*.23;
  if(surface==7) c=base*.6+hot*.22+spec*.24;
  if(surface==8 || surface==9 || surface==11) c=hot+.23;
  if(surface>=13 && surface<=18) {
    float lit=step(float(surface-12),events);
    c=mix(vec3(.09,.072,.151)+spec*.25,hot+.44,lit);
  }
  if(surface==20) {
    float shade=.69+.19*n.z+.15*streak+.04*grain;
    c=hot*shade+.15*base+.13*spec;
  }
  // Self-shadow below the top die. The shadow opens up as the board splits.
  if(p.z<.5 && surface<6) c*=.93-.33*(1.-spread)*strip(max(abs(p.x),abs(p.y))-2.,.51);
  pixel=vec4(c,1.);
}`

function compile(gl, type, code) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, code)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
  return shader
}

function createScene(gl, instances) {
  const program = gl.createProgram()
  for (const [type, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = compile(gl, type, text)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const loc = Object.fromEntries(
    ['projection', 'view', 'spread', 'eye', 'blue', 'red', 'events'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  )
  const cam = new OrthographicCamera(-4.425, 4.425, 4.425, -4.425, 0.1, 60)
  cam.up.set(0, 0, 1)
  const cube = new BoxGeometry(2, 2, 2, 3, 3, 3)
  function upload(target, data) {
    gl.bindBuffer(target, gl.createBuffer())
    gl.bufferData(target, data, gl.STATIC_DRAW)
  }
  function attribute(i, size, type, stride, offset) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, type, false, stride, offset)
    if (i) gl.vertexAttribDivisor(i, 1)
  }
  upload(gl.ELEMENT_ARRAY_BUFFER, cube.index.array)
  upload(gl.ARRAY_BUFFER, cube.attributes.position.array)
  attribute(0, 3, gl.FLOAT, 0, 0)
  upload(gl.ARRAY_BUFFER, instances)
  attribute(1, 3, gl.SHORT, 16, 0)
  attribute(2, 4, gl.SHORT, 16, 6)
  attribute(3, 2, gl.UNSIGNED_BYTE, 16, 14)
  const stamp = document.createElement('canvas')
  stamp.width = 512
  stamp.height = 154
  const ink = stamp.getContext('2d')
  ink.font = 'bold 28px monospace'
  ink.textAlign = 'center'
  ink.fillText('M A L W A R E   L A B', 256, 47)
  ink.fillText('D E T E C T I O N', 256, 124)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, stamp)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.CULL_FACE)
  return ({ turn, tilt, spread, red, blue, events }) => {
    const angle = Math.atan2(5.7, 12) + turn
    const height = 0.803 + tilt - 0.396 * spread
    const r = Math.cos(height) * 19
    cam.position.set(Math.sin(angle) * r, -Math.cos(angle) * r, Math.sin(height) * 19)
    cam.lookAt(0, 0, -0.02)
    cam.zoom = 1 - spread * 0.065
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(loc.projection, false, cam.projectionMatrix.elements)
    gl.uniformMatrix4fv(loc.view, false, cam.matrixWorldInverse.elements)
    gl.uniform3fv(loc.eye, cam.position.clone().normalize().toArray())
    gl.uniform1f(loc.spread, spread)
    gl.uniform1f(loc.red, red)
    gl.uniform1f(loc.blue, blue)
    gl.uniform1f(loc.events, events)
    gl.drawElementsInstanced(gl.TRIANGLES, cube.index.count, gl.UNSIGNED_SHORT, 0, instances.byteLength / 16)
  }
}

function smooth(value) {
  const t = Math.max(0, Math.min(value, 1))
  return t * t * (3 - 2 * t)
}
export async function processor(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) return
  const response = await fetch(new URL('./processor.bin', import.meta.url))
  if (!response.ok) throw new Error('Processor asset unavailable')
  const data = await response.arrayBuffer()
  if (!data.byteLength || data.byteLength % 16) throw new Error('Invalid processor geometry')
  let render = createScene(gl, data)
  const board = canvas.closest('.board')
  const state = { red: 0, blue: 0, turn: 0, tilt: 0, spread: 0, events: 0 }
  let progress = 0,
    held,
    active = false,
    visible = false,
    frame,
    last = 0
  let yaw = 0,
    pitch = 0,
    team = 'purple',
    dirty = true
  function wake() {
    if (
      !frame &&
      active &&
      visible &&
      !document.hidden &&
      !gl.isContextLost() &&
      !document.querySelector('dialog[open]')
    )
      frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    frame = 0
    if (!active || !visible) return
    const dt = Math.min(65, now - last)
    last = now
    const unfold = smooth((progress - 0.035) / 0.37)
    const spread = unfold * (1 - smooth((progress - 0.73) / 0.17))
    const turn = -0.73 * spread + 0.095 * Math.sin(unfold * Math.PI) + yaw * (1 - unfold)
    const next = {
      red: +(team === 'red'),
      blue: +(team === 'blue'),
      turn,
      tilt: pitch * (1 - unfold),
      spread,
      events: state.events,
    }
    let moving = false
    for (const key of ['red', 'blue', 'turn', 'tilt']) {
      const d = next[key] - state[key]
      if (Math.abs(d) < 0.001) continue
      state[key] += d * (1 - Math.exp(-dt / (held ? 38 : 92)))
      moving = true
    }
    if (moving || dirty || state.spread !== spread) {
      state.spread = spread
      render(state)
      dirty = false
      if (!board.classList.contains('live')) board.classList.add('live')
    }
    if (moving) wake()
  }
  const invalidate = () => {
    dirty = true
    wake()
  }
  new ResizeObserver(() => {
    const size = Math.min(
      1800,
      Math.round(canvas.offsetWidth * Math.min(2.5, Math.max(1.55, devicePixelRatio))),
    )
    if (size && canvas.width !== size) {
      canvas.width = canvas.height = size
      invalidate()
    }
  }).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    invalidate()
  }).observe(canvas)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    board.classList.remove('live')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    render = createScene(gl, data)
    invalidate()
  })
  document.addEventListener('visibilitychange', wake)
  document.querySelectorAll('dialog').forEach((d) => d.addEventListener('close', wake))
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !active || progress > 0.03) return
    held = { x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!active || progress > 0.03 || (!held && e.pointerType !== 'mouse')) return
    const rect = canvas.getBoundingClientRect()
    yaw = held ? ((held.x - e.clientX) * 4) / rect.width : (0.5 - (e.clientX - rect.x) / rect.width) * 0.18
    pitch = held
      ? Math.max(-0.43, Math.min(0.39, (e.clientY - held.y) / rect.height))
      : ((e.clientY - rect.y) / rect.height - 0.5) * 0.16
    wake()
  })
  function release() {
    held = null
    pitch = yaw = 0
    wake()
  }
  for (const e of ['pointerleave', 'lostpointercapture', 'pointercancel']) canvas.addEventListener(e, release)
  return (p, events, name, paused) => {
    if (!active || events !== state.events) dirty = true
    active = !paused
    progress = p
    team = name
    state.events = events
    if (paused) board.classList.remove('live')
    if (p > 0.03 || paused) release()
    else wake()
  }
}

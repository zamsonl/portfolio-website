import { Matrix4 } from 'three';
import { laboratory,specimen } from './laboratory.js';
import { vertex, fragment } from './studio.js';

export function createRenderer(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true, antialias:true, powerPreference:'low-power'});
  if(!gl) return;
  const program=gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  function upload({data,index}){
    if(!index.length) return null;
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    for (const [type,content] of [[gl.ARRAY_BUFFER,data],[gl.ELEMENT_ARRAY_BUFFER,index]]){
      gl.bindBuffer(type,gl.createBuffer());
      gl.bufferData(type,content,gl.STATIC_DRAW);
    }
    let offset=0;
    [3,3,4,2,2].forEach((dim,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,dim,gl.FLOAT,false,56,offset*4);
      offset+=dim;
    });
    const size=index.length;
    return ()=>{gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_INT,0);};
  }
  const batches=laboratory().map(upload), specimens=new Map();
  const loc=name=>gl.getUniformLocation(program,name);
  const selected=loc('selected'),rotation=loc('rotation'),time=loc('time');
  function texture(name,slot,w,h) {
    const source=document.createElement('canvas');
    source.width=w;source.height=h;
    const ctx=source.getContext('2d'), tex=gl.createTexture();
    gl.uniform1i(loc(name),slot);
    return fn=>{
      fn(ctx);
      gl.activeTexture(gl.TEXTURE0+slot);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.generateMipmap(gl.TEXTURE_2D);
    };
  }
  const plate=texture('plate',0,1104,128), pigment=loc('pigment');
  const colours={rat:[1,.035,.102],ransomware:[.555,.19,1],infostealer:[.07,.747,1],
    spyware:[1,.114,.469]};
  let current,solid,shell;
  function mount(family) {
    const {id,label}=family;
    if(!specimens.has(id)) specimens.set(id,specimen(id).map(upload));
    [solid,shell]=specimens.get(id);
    gl.uniform3fv(pigment,colours[id]);
    gl.uniform1i(selected,family.number);
    plate(g=>{
      g.clearRect(0,0,1104,128);
      g.fillStyle='#ffffff';
      g.font='600 110px monospace';
      g.fillText(label,17,94);
    });
    current=id;
  }
  const view=new Matrix4(),turn=new Matrix4();
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  return (yaw,pitch,elapsed,family)=>{
    if(current!==family.id) mount(family);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(rotation,false,view.makeRotationX(pitch).multiply(turn.makeRotationY(yaw)).elements);
    gl.uniform1f(time,elapsed);
    batches[0]();
    solid();
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    batches[1]();
    if(shell) {
      gl.cullFace(gl.FRONT);
      shell();
      gl.cullFace(gl.BACK);
      shell();
    }
    batches[2]();
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  };
}

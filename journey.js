const canvas = document.querySelector('canvas')
const gl = canvas.getContext('webgl2',{antialias:!!(window.branchVertex||window.sceneVertex),alpha:false})
if (!gl) {
  document.body.textContent='This scene requires WebGL 2. Try a browser with hardware acceleration enabled.'
  throw Error('WebGL 2 unavailable')
}
const scene=document.querySelector('#scene').textContent
const common=`#version 300 es
precision highp float;
uniform float time;
uniform vec3 music;
uniform vec2 resolution,view;
uniform vec4 contacts[3];
uniform float touchScale;
mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec2 steer(){
  vec2 offset=.24*tanh(view);
  for(int i=0;i<3;i++){
    vec4 tap=contacts[i];
    offset+=.14*tap.z*(tap.xy-.5*resolution)*touchScale;
  }
  return offset;
}
`
const customVertex=window.sceneVertex||window.branchVertex
const vertex=customVertex ? common+customVertex : `#version 300 es
void main(){
  gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
}`
const fragment=common+`
out vec4 color;
float contact(){
  float strength=0.;
  for(int i=0;i<3;i++){
    vec4 tap=contacts[i];
    vec2 d=(gl_FragCoord.xy-tap.xy)*touchScale;
    strength+=tap.z*exp(-19.*dot(d,d));
  }
  return strength;
}
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
`+scene
function compile(vertex,fragment){
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  return program
}
const program=compile(vertex,fragment)
gl.useProgram(program)
const uniform=name=>gl.getUniformLocation(program,name)
let time=0, panX=0, panY=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  const scale=2.5/Math.min(innerWidth,innerHeight)
  panX=Math.max(-1.6,Math.min(1.6,panX-e.movementX*scale))
  panY=Math.max(-1.6,Math.min(1.6,panY+e.movementY*scale))
  if(!playing)draw()
}
const setup=window.buildScene||window.buildBranches
const render=setup ? setup() : ()=>gl.drawArrays(gl.TRIANGLES,0,3)
function draw(){
  canvas.tune?.()
  canvas.react?.()
  gl.uniform1f(uniform('time'),canvas.motionTime??time)
  gl.uniform2f(uniform('view'),panX,panY)
  gl.uniform2f(uniform('resolution'),canvas.width,canvas.height)
  gl.viewport(0,0,canvas.width,canvas.height)
  render()
}
onresize=()=>{
  const dpr=Math.min(devicePixelRatio,1280/Math.max(innerWidth,innerHeight))
  canvas.width=Math.round(innerWidth*dpr)
  canvas.height=Math.round(innerHeight*dpr)
  draw()
}
onresize()
let last=performance.now(), animation
function frame(now){
  if(!playing)return
  time+=Math.min(.1,(now-last)/1000)
  last=now
  draw()
  animation=requestAnimationFrame(frame)
}
if(playing)animation=requestAnimationFrame(frame)
onkeydown=e=>{
  if(e.repeat)return
  if(e.code==='Space'){
    playing=!playing
    if(playing){last=performance.now();animation=requestAnimationFrame(frame)}
    else cancelAnimationFrame(animation)
  }
  if(e.code==='KeyF')document.fullscreenElement?document.exitFullscreen():(canvas.dataset.score?document.documentElement:canvas).requestFullscreen?.()
}

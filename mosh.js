// Carry blocks of the last rendered frame forward with the new scene's motion.
const moshSource=document.querySelector('#scene')
moshSource.textContent='float repair=1.;\n'+moshSource.textContent+`
uniform sampler2D history;
uniform float elapsed,seconds;
void main(){
  float size=min(resolution.x,resolution.y);
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 p=(gl_FragCoord.xy-.5*resolution)/size;
  vec2 grid=floor(gl_FragCoord.xy/max(6.,floor(size/56.)));
  vec2 block=floor(grid/2.);
  float id=hash(block);
  float phase=time*.67+hash(floor(block/3.))*6.28;
  float damage=smoothstep(-.55,.75,sin(phase)+.8*(id-.5));
  vec2 push=vec2(0.);
  float pressure=0.;
  for(int i=0;i<3;i++){
    vec4 tap=contacts[i];
    vec2 d=(gl_FragCoord.xy-tap.xy)/size;
    float weight=tap.z*exp(-9.*dot(d,d));
    pressure+=weight;
    push+=weight*d;
  }
  pressure=min(1.,pressure);
  vec2 velocity;
  vec3 fresh=source(p+.29*tanh(view),grid,id,damage,pressure,push,velocity);
  if(elapsed<0.){color=vec4(fresh,1.);return;}
  float stepTime=mix(elapsed,seconds,pressure);
  vec2 offset=velocity*stepTime*size/resolution;
  vec2 back=uv-offset;
  vec3 old=texture(history,back).rgb;
  old.r=texture(history,back-.09*offset).r;
  old.b=texture(history,back+.12*offset).b;
  float renew=repair*(.43+4.6*pow(1.-damage,3.))*(1.-.83*pressure);
  float edge=min(min(back.x,1.-back.x)*resolution.x,min(back.y,1.-back.y)*resolution.y);
  float keep=exp(-stepTime*renew)*smoothstep(-1.,3.,edge);
  color=vec4(mix(fresh,old,keep),1.);
}`
window.buildScene=function(){
  const history=gl.createTexture(),elapsed=uniform('elapsed'),seconds=uniform('seconds')
  gl.bindTexture(gl.TEXTURE_2D,history)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
  let width,height,last,stamp,x,y
  return ()=>{
    const now=canvas.motionTime??time
    const resize=canvas.width!==width||canvas.height!==height
    if(resize){
      width=canvas.width
      height=canvas.height
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,width,height,0,gl.RGB,gl.UNSIGNED_BYTE,null)
    }
    const dt=now-last
    const reset=resize||dt<0||dt>.3||(!playing&&(x!==panX||y!==panY))
    gl.uniform1f(elapsed,reset?-1:dt)
    gl.uniform1f(seconds,reset?0:time-stamp)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(reset||dt>=1/60||(canvas.contact&&time-stamp>=1/60)){
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,width,height)
      stamp=time
      last=now
      x=panX
      y=panY
    }
  }
}

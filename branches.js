// Each colony wraps as a unit, beyond the visible depth of the water.
window.branchVertex=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 colony;
out vec3 N;
out float depth,phase,hue,bud;
uniform bool background,reef;
void main(){
  if(background){
    gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,.9999,1.);
    depth=20.;
    return;
  }
  vec3 p=position;
  p.z+=mod(colony.x-time*.36,24.)-4.;
  if(reef)p.xy*=1.+.065*sin(time*.55+colony.z*35.)*colony.y;
  p.xy+=.095*vec2(sin(time*.57+p.z*.7+p.y),cos(time*.39+p.x+p.z*.63));
  depth=p.z;
  phase=colony.y;
  hue=colony.z;
  bud=colony.w;
  N=normal;
  vec2 aim=steer()+.09*vec2(sin(time*.18),cos(time*.24));
  vec2 xy=(p.xy*.84-p.z*aim)*2.*min(resolution.x,resolution.y)/resolution;
  gl_Position=vec4(xy,p.z*1.008-.16,p.z);
}`
window.buildBranches=function(){
  const reef=canvas.dataset.reef!==undefined
  gl.uniform1i(uniform('reef'),reef)
  const vertices=[],indices=[],tips=[]
  let seed=123
  function rand(){
    seed=(1664525*seed+1013904223)>>>0
    return seed/4294967296
  }
  const add=(a,b,s=1)=>a.map((v,i)=>v+s*b[i])
  const unit=a=>a.map(v=>v/Math.hypot(...a))
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
  const sides=8
  for(let j=0;j<32;j++){
    const z=j*.75,hue=rand(),angle=j*2.4
    const dir=[Math.cos(angle),Math.sin(angle),0]
    const origin=dir.map(v=>v*(reef?3.4:1.55))
    function branch(start,axis,len,radius,level,phase,ball=false){
      // Retain one terminal per colony for the score. No geometry readback.
      if(ball&&!level&&phase>0&&!tips[j])tips[j]={start,phase,hue,z}
      const x=unit(cross(axis,Math.abs(axis[2])>.95?[1,0,0]:[0,0,1])),y=cross(axis,x)
      const end=add(start,axis,len)
      const bend=(rand()-.5)*len*.36
      const steps=ball?6:3
      for(let i=0;i<=steps;i++){
        const u=i/steps,a=Math.PI*u
        const center=ball?start:add(add(start,axis,len*u),x,bend*Math.sin(a))
        const base=vertices.length/10
        for(let k=0;k<sides;k++){
          const theta=k*2*Math.PI/sides
          const radial=x.map((v,m)=>v*Math.cos(theta)+y[m]*Math.sin(theta))
          const n=ball?radial.map((v,m)=>v*Math.sin(a)+axis[m]*Math.cos(a)):radial
          const p=add(center,n,ball?radius:radius*(1-.29*u))
          vertices.push(...p,...n,z,phase+(ball?0:len*u),hue,+(ball&&!level))
          if(i){
            const b=base+k,c=base+(k+1)%sides
            indices.push(b-sides,c-sides,b,b,c-sides,c)
          }
        }
      }
      if(ball)return
      branch(end,axis,0,radius*(level ? .74 : reef ? 1.7 : 2.1),level,phase+len,true)
      if(!level)return
      for(let k of [-1,1]){
        const tilt=k*(.24+rand()*.67)
        const next=unit(add(add(axis,x,tilt),y,rand()-.5))
        branch(end,next,len*(.65+rand()*.2),radius*.71,level-1,phase+len)
      }
    }
    if(reef){
      branch(origin,unit([-dir[0],-dir[1],rand()-.5]),.84,.127,5,0)
    }else{
      branch(origin,dir,0,.17,0,0,true)
      for(let k=0;k<8;k++){
        const a=k*Math.PI*.25
        branch(origin,unit([Math.cos(a),Math.sin(a),rand()*2-1]),.73,.029,2,0)
      }
    }
  }
  canvas.livingData=()=>{
    const t=canvas.motionTime??time,size=Math.min(canvas.width,canvas.height)
    const aim=.24*Math.tanh(panX)+.09*Math.sin(.18*t)
    const lift=.24*Math.tanh(panY)+.09*Math.cos(.24*t)
    const visible=[]
    for(let i=0;i<tips.length;i++){
      const {start,phase,hue,z}=tips[i]
      const depth=start[2]+((z-t*.36)%24+24)%24-4
      if(depth<3||depth>12)continue
      const scale=reef?1+.065*Math.sin(t*.55+hue*35)*phase:1
      const x=start[0]*scale+.095*Math.sin(t*.57+depth*.7+start[1]*scale)
      const y=start[1]*scale+.095*Math.cos(t*.39+start[0]*scale+depth*.63)
      const pan=(.84*x/depth-aim)*2*size/canvas.width
      if(Math.abs(pan)<1&&Math.abs(.84*y/depth-lift)<canvas.height/(2*size))
        visible.push([i,phase,hue,pan,depth])
    }
    return {tips:visible}
  }
  function buffer(target,data){
    gl.bindBuffer(target,gl.createBuffer())
    gl.bufferData(target,data,gl.STATIC_DRAW)
  }
  buffer(gl.ARRAY_BUFFER,new Float32Array(vertices))
  buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices))
  for(const [i,offset] of [0,12,24].entries()){
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,offset)
  }
  gl.enable(gl.DEPTH_TEST)
  const background=uniform('background')
  return ()=>{
    gl.clear(gl.DEPTH_BUFFER_BIT)
    gl.uniform1i(background,1)
    gl.drawArrays(gl.TRIANGLES,0,3)
    gl.uniform1i(background,0)
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_INT,0)
  }
}

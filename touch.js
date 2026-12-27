{
  let tap, render
  const waves=[]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  canvas.addEventListener('pointerdown',e=>{
    tap=e.pointerType==='touch' && e.isPrimary && playing && !reduced.matches ? e : null
  })
  function checkMovement(e){
    if(tap && (tap.pointerId!==e.pointerId || Math.hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)>9))tap=null
  }
  canvas.addEventListener('pointermove',checkMovement)
  canvas.addEventListener('pointercancel',()=>{tap=null})
  canvas.addEventListener('pointerup',e=>{
    checkMovement(e)
    if(tap && e.timeStamp-tap.timeStamp<350 && playing){
      waves.push([e.clientX/innerWidth,1-e.clientY/innerHeight,time])
      if(waves.length>3)waves.shift()
      canvas.ripple=paint
    }
    tap=null
  })

  function paint(){
    while(waves.length && time-waves[0][2]>=1.8)waves.shift()
    if(!waves.length || reduced.matches){
      waves.length=0
      canvas.ripple=null
      return
    }
    render??=createRipple()
    render()
  }

  function createRipple(){
    const effect=compile(`#version 300 es
    void main(){
      gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
    }`,`#version 300 es
    precision highp float;
    uniform sampler2D scene;
    uniform vec3 wave[3];
    uniform int count;
    out vec4 color;
    void main(){
      vec2 size=vec2(textureSize(scene,0));
      float scale=min(size.x,size.y);
      vec2 uv=gl_FragCoord.xy/size,offset=vec2(0.);
      float shimmer=0.;
      for(int i=0;i<count;i++){
        vec2 delta=(uv-wave[i].xy)*size/scale;
        float r=length(delta),age=wave[i].z;
        float d=r-.34*age;
        float envelope=exp(-170.*d*d)*smoothstep(0.,.09,age)*(1.-smoothstep(.18,1.8,age));
        offset+=delta/max(r,.025)*sin(80.*d)*envelope*.014;
        shimmer+=envelope*(.5+.5*cos(80.*d));
      }
      vec3 c=texture(scene,uv+offset*scale/size).rgb;
      color=vec4(c+vec3(.055,.09,.11)*shimmer,1.);
    }`)
    // The scenes finish on texture unit zero. Keep their textures and draw state intact.
    const previous=gl.getParameter(gl.CURRENT_PROGRAM)
    const depth=gl.isEnabled(gl.DEPTH_TEST),blend=gl.isEnabled(gl.BLEND)
    const texture=gl.createTexture()
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.useProgram(effect)
    gl.uniform1i(gl.getUniformLocation(effect,'scene'),1)
    const count=gl.getUniformLocation(effect,'count')
    const locations=[0,1,2].map(i=>gl.getUniformLocation(effect,'wave['+i+']'))
    let width,height
    return ()=>{
      gl.activeTexture(gl.TEXTURE1)
      if(width!==canvas.width || height!==canvas.height){
        width=canvas.width
        height=canvas.height
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,width,height,0,gl.RGB,gl.UNSIGNED_BYTE,null)
      }
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,width,height)
      gl.activeTexture(gl.TEXTURE0)
      gl.useProgram(effect)
      gl.uniform1i(count,waves.length)
      waves.forEach(([x,y,start],i)=>gl.uniform3f(locations[i],x,y,time-start))
      if(depth)gl.disable(gl.DEPTH_TEST)
      if(blend)gl.disable(gl.BLEND)
      gl.drawArrays(gl.TRIANGLES,0,3)
      if(depth)gl.enable(gl.DEPTH_TEST)
      if(blend)gl.enable(gl.BLEND)
      gl.useProgram(previous)
    }
  }
}

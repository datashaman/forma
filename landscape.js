// Shared sky and terrain noise for the landscape shaders.
const landscape=document.querySelector('#scene')
landscape.textContent=`
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float terrain(vec2 p){
  float sum=0.;
  for(int i=0;i<5;i++){
    sum+=exp2(-float(i)-1.)*noise(p);
    p=mat2(1.6,1.2,-1.2,1.6)*p+3.2;
  }
  return sum;
}
vec2 frame(){
  return (gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y)+vec2(.31,.16)*tanh(view);
}
float disc(float d,float r){
  float pixel=1.2/min(resolution.x,resolution.y);
  return 1.-smoothstep(r-pixel,r+pixel,d);
}
`+landscape.textContent

// Shared by the simulation pass and point renderer so moving targets
// respond where they appear, even during rotation and scroll scrubbing.
export const pose = `
uniform vec2 brainRotation;
uniform float splitAmount,sourceId,targetId,uProgress,uTime;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 posed(vec3 p,float id,float tag){
 if(id==2.||id==3.){
  float scan=sin(uTime*.84)*.72;
  if(id==2.&&tag==5.)p.x=scan;
  if(id==3.&&tag>0.)p+=vec3(scan,.48,cos(uTime*.84)*.34);
  p.xz=rot(.51)*p.xz;p.yz=rot(.59)*p.yz;
 }
 if(id==5.){
   p.y+=sign(p.y)*splitAmount*.12;
   p.x+=sign(p.x)*smoothstep(.31,.47,abs(p.x))*splitAmount*.085;
 }
 if(id==6.){
   p.xz=rot(-brainRotation.x)*p.xz;
   p.yz=rot(brainRotation.y)*p.yz;
 }
 if(id==14.)p.xz=rot(.23*sin(uTime*.68))*p.xz;
 if(id==7.)p.xz=rot(.14*sin(uTime*.32))*p.xz;
 return p;
}
float progress(float seed){return smoothstep(seed*.19,.8+seed*.19,uProgress);}
`;

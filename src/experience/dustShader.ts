import { pose } from "./pose";
// One texel per point. Position is stored relative to the immutable sample,
// so a change to the camera or viewport cannot drag the resting face.
export const evolve = `
${pose}
uniform mat3 orientation;
uniform vec2 center;
uniform sampler2D startMap,endMap,seeds, previousOffset, previousVelocity;
uniform float seconds, clockTime;
uniform bool resetState, hovering;
uniform vec2 hoverPosition;
uniform vec4 segments[8]; // swept paths in portrait-local coordinates
uniform vec2 intensity[8]; // filtered speed and acceleration
uniform int segmentCount;
uniform float perspective;
layout(location=0) out vec4 nextOffset;
layout(location=1) out vec4 nextVelocity;
#ifdef PACK_STATE
uniform sampler2D offsetLow, velocityLow;
layout(location=2) out vec4 nextOffsetLow;
layout(location=3) out vec4 nextVelocityLow;
vec3 unpackSigned(vec3 hi,vec3 lo,float range){
 return ((hi*65280.+lo*255.)-32768.)*(range/32767.);
}
void packSigned(vec3 v,float range,out vec4 hi,out vec4 lo){
 vec3 bits=floor(clamp(v/range,-1.,1.)*32767.+32768.5);
 hi=vec4(floor(bits/256.)/255.,1.);
 lo=vec4(mod(bits,256.)/255.,1.);
}
#endif
vec3 random3(vec3 p) {
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
// Analytic curl of a smooth vector potential with two incommensurate bands.
vec3 flow(vec3 q) {
 vec3 u=cos(q.yzx+vec3(1.71,1.37,1.93)*q.zxy);
 vec3 v=sin(q.zxy-vec3(1.19,1.61,1.43)*q.yzx);
 return (u+v+.51*(cos(q.zxy*1.67)-sin(q.yzx*1.37)))*.46;
}
void main(){
 ivec2 id=ivec2(gl_FragCoord.xy);
 vec4 prev=texelFetch(startMap,id,0),next=texelFetch(endMap,id,0);
 float s=progress(texelFetch(seeds,id,0).x);
 vec4 home=vec4(mix(posed(prev.xyz,sourceId,prev.w),posed(next.xyz,targetId,next.w),s),
 mix(sourceId==0.?prev.w:0.,targetId==0.?next.w:0.,s));
 vec3 a=random3(vec3(id,13.)), b=random3(vec3(id,51.)), c=random3(vec3(id,92.));
 vec3 x=vec3(0.),v=vec3(0.);
 if(!resetState){
 x=texelFetch(previousOffset,id,0).xyz;
 v=texelFetch(previousVelocity,id,0).xyz;
 #ifdef PACK_STATE
 x=unpackSigned(x,texelFetch(offsetLow,id,0).xyz,.5);
 v=unpackSigned(v,texelFetch(velocityLow,id,0).xyz,4.);
 #endif
 }
 float mass=.76+.52*a.y;
 float spring=(12.+10.*b.y)/mass;
 float damping=4.35+2.15*c.x;
 float responsiveness=(.22+1.35*a.z)/mass;
 vec3 phase=6.283185*b+home.xyz*8.+clockTime*(.26+.53*a.x)*vec3(1.,-.74,.56);
 vec3 air=flow(phase+3.*x);
 float loose=home.w;
 float amplitude=.0026+.0022*c.y+loose*(.022+.049*a.z);
 vec3 ambient=air*amplitude*spring*vec3(1.,1.,2.);
 vec3 p=orientation*(home.xyz+x);
 vec2 samplePoint=(p.xy+center)/max(.5,1.-p.z*perspective)-center;
 float width=.78+.46*c.z;
 vec3 scatter=normalize((c-.5)*2.+.38*air+vec3(.001));
 vec3 kick=vec3(0.);
 for(int i=0;i<8;i++){
 if(i>=segmentCount)break;
 vec2 start=segments[i].xy,travel=segments[i].zw-start;
 float len=length(travel);
 vec2 dir=travel/max(.00001,len);
 vec2 diff=samplePoint-start-dir*clamp(dot(samplePoint-start,dir),0.,len);
 float speed=intensity[i].x;
 float radius=(.138+.098*speed)*width;
 float d=length(diff+.021*air.xy)/radius;
 if(d>2.4)continue;
 float weight=exp(-1.65*d*d)+.095*exp(-.56*d*d);
 vec2 radial=diff/max(length(diff),.018);
 vec2 tangent=vec2(-dir.y,dir.x);
 vec2 transport=.42*radial+dir*(.09+.32*b.z)+tangent*(a.x-.5)*.78;
 vec3 force=vec3(transport,(b.x-.5)*1.2)+.91*scatter+.48*air;
 float swept=min(len/radius,1.18);
 kick+=force*weight*swept*(.075+speed*.72+.105*intensity[i].y);
 }
 v+=transpose(orientation)*kick*responsiveness;
 v/=max(1.,length(v)/2.02);
 // Sustained hover excites a bounded swirl, without ejecting the center.
 if(hovering){
 vec2 delta=samplePoint-hoverPosition;
 float g=exp(-dot(delta,delta)/(.014*width*width));
 ambient+=g*responsiveness*(.29*air+.13*scatter+.34*vec3(-delta.y,delta.x,0.));
 }
 int steps=clamp(int(ceil(seconds*120.)),1,10);
 float dt=seconds/float(steps);
 for(int i=0;i<10;i++){
 if(i>=steps)break;
 float r=length(x);
 vec3 force=ambient-spring*x+flow(phase*1.31+8.*x)*min(1.,r*6.)*.68;
 // A soft limit catches repeated strokes without snapping positions.
 force-=x*max(0.,r-.182)*920.;
 v=(v+dt*force)*exp(-damping*dt);
 x+=dt*v;
 }
 #ifdef PACK_STATE
 packSigned(x,.5,nextOffset,nextOffsetLow);
 packSigned(v,4.,nextVelocity,nextVelocityLow);
 #else
 nextOffset=vec4(x,1.);nextVelocity=vec4(v,1.);
 #endif
}
`;

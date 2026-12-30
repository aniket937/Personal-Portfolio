import { pose } from "./pose";
export const vertex = `
attribute vec3 target;
attribute vec4 startData,endData,seed;
${pose}
uniform float uPixelRatio,uScrollProgress,uNoiseStrength,region,pointScale;
uniform vec2 uResolution;
uniform vec3 regionColor;
uniform sampler2D offsets,lowBits;
uniform bool simActive,usePacked;
varying vec4 pigment;
varying float dotRadius,faceWeight;
float hash(vec3 v){v=fract(v*vec3(.103,.097,.113));v+=dot(v,v.yzx+31.32);return fract((v.x+v.y)*v.z);}
// Divergence-free curl of a trigonometric potential
vec3 curl(vec3 v){return vec3(cos(v.y)-sin(v.z),cos(v.z)-sin(v.x),cos(v.x)-sin(v.y));}
vec3 form(vec3 p,vec4 d,float id,out vec4 ink){
 float t=uTime;
 vec3 accent=vec3(.48,.88,.61);
 vec3 amber=vec3(.99,.71,.37);
 vec3 color=vec3(.96);
 float alpha=d.x;
 if(id==0.){
 float shade=d.z;
 float rim=float(d.w<0.);
 float coverage=clamp(.24+1.53*shade+.24*rim+.18*d.y,0.,1.);
 float threshold=hash(seed.xyz+1.27);
 float light=.71+.20*shade+.09*seed.z;
 alpha*=smoothstep(threshold-.085,threshold+.085,coverage)
        *clamp(.24+shade*1.04+.23*rim+.12*d.y,.15,.95);
 color=vec3(light);
 if(d.w!=0.){
   // Keep the sampled hue attached to each dot through scattering and morphs.
   float rgb=abs(d.w)-1.;
   vec3 photo=mod(floor(rgb/vec3(65536.,256.,1.)),256.)/255.;
   float lum=dot(photo,vec3(.299,.587,.114));
   vec3 chroma=photo-lum;
   vec3 dark=vec3(.37+.71*lum)+1.55*chroma;
   color=clamp(dark*(.96+.08*seed.z),0.,1.);
 }
 }
 if(id==2.||id==3.){
 float scan=sin(t*.84)*.72;
 if(id==2.){
 if(d.y==5.){color=accent;}else if(d.y>0.){alpha*=smoothstep(-.04,.04,scan-p.x);color=d.y<3.?accent:amber;}
 if(d.y!=5.&&abs(p.x-scan)<.016){color=accent;alpha=1.;}
 }else{

 if(d.y>0.){if(d.y>1.)color=accent;}
 else color=mix(color,d.z<-.45?amber:accent,smoothstep(-.04,.04,scan-p.x));
 }

 }
 if(id==4.||id==5.){
   if(d.y==1.)color=accent;
   if(d.y==5.){color=accent;alpha=.16+.84*(1.-smoothstep(.0,.16,abs(d.z-fract(t*.43))));}
   // Travel from each participant to the placement record, or along the commit history.
   float lane = id==4. ? 1.-length(p.xy)*1.32 : .5+p.y;
   float pulse = 1.-smoothstep(.0,.11,abs(fract(lane-t*.35+.5)-.5));
   alpha*=.62+.35*pulse;
   if(d.y>0.)color=mix(color,vec3(.92,1.,.96),pulse);
 }
 if(id==6.){
   float facing=posed(p,id,d.y).z;
   if(d.y<=6.)alpha*=.09+.91*smoothstep(-.14,.09,facing);
   if(region>0.){if(d.y==region){color=regionColor;alpha=min(1.,alpha*1.6+.09);}else alpha*=.21;}
 }
 if(id==7.&&d.y==0.){
   float runner=1.-smoothstep(0.,.055,abs(d.z-fract(t*.16)));
   alpha+=runner*.42;
   color=mix(color,accent,runner);
 }
 if(id==7.&&d.y>0.){color=accent;if(d.y==2.)color=amber;else alpha*=.8+.2*cos(t*3.-d.z*5.);}
 if(id==10.){float light=.5+.5*cos(atan(p.z,p.x)*3.+sin(t*.62)*.55);color=mix(vec3(.48,.72,.98),vec3(1.,.985,.9),light*.65+.28*d.y);alpha*=mix(.48,1.,smoothstep(-.2,.18,p.z))*(.77+.23*light);}
 if(id==14.){
   float sweep=1.-smoothstep(.0,.065,abs(p.y-.81*sin(t*1.35)));
   color=mix(vec3(.49,.72,.96),vec3(.9,.97,1.),d.y);
   color=mix(color,vec3(.26,1.,.85),sweep);
   alpha*=1.+sweep*.85;
 }
 if(id>=20.)alpha*=.64;
 ink=vec4(color,alpha);return posed(p,id,d.y);
}
void main(){
 float s=progress(seed.x);
 float drift=sin(s*3.14159265)*mix(1.,.66,uScrollProgress);
 if(sourceId==7.&&targetId==7.)drift*=.045;
 vec4 a,b;
 vec3 start=form(position,startData,sourceId,a);
 vec3 end=form(target,endData,targetId,b);
 vec3 p=mix(start,end,s);
 if(targetId==-1.||targetId==1.||targetId==9.)b.a*=step(seed.z,.38);
 if(sourceId==-1.||sourceId==1.||sourceId==9.)a.a*=step(seed.z,.38);

 float portrait=mix(float(sourceId==0.),float(targetId==0.),s);
 vec3 offset=vec3(0.);
 if(simActive){
   ivec2 dim=textureSize(offsets,0);
   ivec2 id=ivec2(gl_VertexID%dim.x,gl_VertexID/dim.x);
   offset=texelFetch(offsets,id,0).xyz;
   if(usePacked)offset=((offset*65280.+texelFetch(lowBits,id,0).xyz*255.)-32768.)*(.5/32767.);
   p+=offset;
 }
 p+=curl(p*3.+seed.xyz*5.+uTime*.63)*((1.-portrait)*.0016*uNoiseStrength+drift*.19);
 p+=drift*(seed.xyz-.5)*vec3(.95,.85,1.15);
 if(sourceId!=-1.&&targetId!=-1.)p+=.03*(end-start)*sin(s*15.)*drift;
 vec4 view=modelViewMatrix*vec4(p,1.);
 vec4 clip=projectionMatrix*view;
 gl_Position=clip;
 float size=(.88+seed.w*.65)*pointScale;
 float tone=mix(startData.z,endData.z,s);
 float value=tone;
 float diameter=clamp(uResolution.y*.00235,1.77,2.0)*(.47+.58*value);
 size=mix(size,diameter*(.91+.18*seed.w),portrait);
 size*=1.+.36*mix(float(sourceId==7.&&startData.y==2.),float(targetId==7.&&endData.y==2.),s);
 size*=1.+.20*mix(float(sourceId==6.),float(targetId==6.),s);
 size*=1.+.38*mix(float(sourceId==14.),float(targetId==14.),s);
 float pointPixels=max(1.,uPixelRatio*size*clamp(2.75/-view.z,.5,2.));
 // Pad the point sprite for fractional coverage on single-DPR screens.
 faceWeight=portrait;
 gl_PointSize=pointPixels+portrait;
 dotRadius=.5*pointPixels;
 pigment=mix(a,b,s);
 pigment.a*=mix(.99,.45,drift)*(.78+.32*seed.y);
 if(portrait>0.)pigment.a=min(.95,pigment.a*(1.+offset.z*.65));
}`;
export const fragment = `
varying vec4 pigment;
varying float dotRadius,faceWeight;
void main(){
 float d=length(gl_PointCoord-.5);
 if(d>.5)discard;
 float disk=1.-smoothstep(dotRadius-.48,dotRadius+.48,d*(2.*dotRadius+1.));
 float mask=mix(1.-smoothstep(.32,.5,d),disk,faceWeight);
 gl_FragColor=vec4(pigment.rgb,pigment.a*mask);
}`;

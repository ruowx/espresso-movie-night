// The artwork uses an on-axis projection. Work in units of one image height.
// Unproject the two arched leaves, threshold and portal surround into world
// space. Only the leaves and their reveals rotate around the stone jambs.
const vertex = `#version 300 es
in vec3 position;
in vec2 uv;
uniform vec2 view;
uniform vec2 pan;
uniform float camera, angle, pivot, ratio;
out vec2 tex;
void main(){
  vec3 p=position;
  float x=p.x-pivot;
  p.x=pivot+cos(angle)*x+sin(angle)*p.z;
  p.z=cos(angle)*p.z-sin(angle)*x;
  float depth=camera-p.z;
  const float near=.012;
  gl_Position=vec4((p.xy-pan)*view,depth*1.002-2.*near,depth);
  tex=uv;
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 tex;
uniform sampler2D art;
uniform float light, swing, clock;
uniform int part;
uniform vec2 lamp;
out vec4 pixel;
void main(){
  vec3 paint=texture(art,tex).rgb;
  vec2 at=vec2(abs(tex.x-.5),tex.y);
  vec2 d=(at-lamp)*vec2(1.,.78);
  float flicker=.095+.055*sin(clock*7.)+.025*sin(17.*clock+tex.x);
  float glow=max(0.,1.-dot(d,d)*100.);
  if(part==1){
    float gilt=smoothstep(.08,.34,paint.r-paint.b)*smoothstep(.22,.58,paint.r);
    float rune=1.-smoothstep(0.,.2,abs(tex.y-1.1*light));
    paint*=1.-swing*.35;
    paint+=vec3(1.,.61,.14)*(gilt*rune*light*3.+light*.23*exp(-at.x*45.));
  }else if(part==2){
    paint=mix(paint*vec3(.65,.48,.35),vec3(1.,.61,.2),.24*light);
  }else{
    paint+=vec3(1.,.41,.06)*flicker*glow*glow;
  }
  pixel=vec4(paint,1.);
}`;
const profile = tall => tall
  ? {edge:.269, foot:.705, curve:[[0,.304],[.07,.319],[.136,.34],[.186,.36],[.223,.387],[.25,.415],[.265,.439],[.269,.461]]}
  : {edge:.136, foot:.777, curve:[[0,.093],[.034,.122],[.068,.164],[.095,.21],[.115,.254],[.129,.303],[.135,.348],[.136,.378]]};

function meshes(tall,ratio){
  const {edge,foot,curve}=profile(tall);
  const groups=[];
  function vertex(x,y,z=0,u=x,v=y){return [x*ratio,.5-y,z,u+.5,v]}
  function quad(data,a,b,c,d){data.push(...a,...b,...c,...a,...c,...d)}
  for(const side of [-1,1]){
    const wall=[],wood=[],reveal=[];
    const hinge=side*edge;
    const a=(x,y,z=0)=>vertex(side*x,y,z);
    // Floor recedes naturally away from the camera. Projected UVs at the
    // rest pose coincide with the architectural plate.
    const corner=x=>vertex(side*x*.77,.885,.23,side*x,1);
    for(let i=0;i<curve.length-1;i++){
      const [x,y]=curve[i],[u,v]=curve[i+1];
      quad(wall,a(x,0),a(u,0),a(u,v),a(x,y));
      quad(wood,a(x,y),a(u,v),a(u,foot),a(x,foot));
      quad(reveal,a(x,y),a(u,v),a(u,v,-.022),a(x,y,-.022));
    }
    quad(wall,a(edge,0),a(.5,0),a(.5,foot),a(edge,foot));
    quad(wall,a(0,foot),a(.5,foot),corner(.5),corner(0));
    quad(reveal,a(0,curve[0][1]),a(0,foot),vertex(0,foot,-.022,.008*side,foot),vertex(0,curve[0][1],-.022,.008*side,curve[0][1]));
    groups.push([wall,0,0,0],[wood,1,hinge*ratio,-side],[reveal,2,hinge*ratio,-side]);
  }
  return groups;
}
function context(host,art,tall){
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true});
  if(!gl) return null;
  const program=gl.createProgram(), ratio=art.naturalWidth/art.naturalHeight;
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return null}
  gl.useProgram(program);
  const u=Object.fromEntries(['view','pan','camera','angle','pivot','light','swing','clock','part','lamp'].map(k=>[k,gl.getUniformLocation(program,k)]));
  gl.uniform2f(u.lamp,tall?.402:.25,tall?.477:.408);
  const groups=meshes(tall,ratio).map(([data,part,pivot,sign])=>{
    const vao=gl.createVertexArray(), buffer=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(const [key,n,start] of [['position',3,0],['uv',2,12]]){
      const loc=gl.getAttribLocation(program,key);
      gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,20,start);
    }
    return {vao,buffer,count:data.length/5,part,pivot,sign};
  });
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  host.replaceChildren(canvas);
  let w,h,viewX,viewY,quality=1,previous=0,slow=0;
  return {
    canvas,
    resize(){
      w=host.clientWidth;h=host.clientHeight;
      const scale=quality*Math.min(devicePixelRatio||1,Math.sqrt(2250000/(w*h)),tall?2:1.5);
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      gl.viewport(0,0,canvas.width,canvas.height);
      let f=Math.max(1,w/h/ratio);
      // Keep the arch readable in very wide or intermediate tablet layouts.
      viewY=2*Math.min(f,tall?1.42:1.22);viewX=2*Math.max(h/w,1/ratio);
      gl.uniform2f(u.view,viewX,viewY);
    },
    draw({time,x,y,swing,dolly,glow}){
      // Back off the fill rate only after sustained slow frames, never on the
      // first shader compile or while crossing the threshold.
      if(!swing&&time-previous>.044&&time>.4&&quality>.62){
        if(++slow===10){quality*=.78;slow=0;this.resize()}
      }else slow=0;
      previous=time;
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(u.pan,x*ratio*.006,y*.006);
      gl.uniform1f(u.camera,.989-.024*Math.min(1,time/15)-dolly*1.04);
      gl.uniform1f(u.light,glow);gl.uniform1f(u.swing,swing);gl.uniform1f(u.clock,time);
      for(const {vao,count,part,pivot,sign} of groups){
        gl.bindVertexArray(vao);
        gl.uniform1f(u.angle,swing*sign*1.64);
        gl.uniform1f(u.pivot,pivot);
        gl.uniform1i(u.part,part);
        gl.drawArrays(gl.TRIANGLES,0,count);
      }
    },
    dispose(){
      for(const {vao,buffer} of groups){gl.deleteVertexArray(vao);gl.deleteBuffer(buffer)}
      gl.deleteTexture(texture);gl.deleteProgram(program);canvas.remove();
    }
  };
}

// A CSS perspective fallback shares the exact hinge positions and timing.
function lightweight(host,art,tall){
  const stage=document.createElement('div'), frame=document.createElement('div');
  stage.className='flat-stage'; frame.className='flat-frame';stage.append(frame);
  const {edge,foot,curve}=profile(tall);
  const pc=x=>(x*100)+'%';
  const path=curve.map(([x,y])=>pc(.5-x)+' '+pc(y)).reverse().concat(curve.slice(1).map(([x,y])=>pc(.5+x)+' '+pc(y)));
  const hole=[pc(.5-edge)+' '+pc(foot),...path,pc(.5+edge)+' '+pc(foot),pc(.5-edge)+' '+pc(foot)];
  frame.style.clipPath='polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0,'+hole.join(',')+',0 0)';
  const leaves=[-1,1].map(sign=>{
    const div=document.createElement('div');
    div.style.clipPath='polygon('+[...curve.map(([x,y])=>pc(.5+sign*x)+' '+pc(y)),pc(.5+sign*edge)+' '+pc(foot),'50% '+pc(foot)].join(',')+')';
    div.style.transformOrigin=pc(.5+sign*edge)+' center';stage.append(div);return div;
  });
  stage.style.setProperty('--entrance','url("'+art.src+'")');
  host.replaceChildren(stage);
  return {resize(){
    const ratio=art.naturalWidth/art.naturalHeight;
    const h=Math.max(host.clientHeight,host.clientWidth/ratio);
    stage.style.width=h*ratio+'px';stage.style.height=Math.min(h,host.clientHeight*(tall?1.42:1.22))+'px';
    stage.style.perspective=h+'px';
  }, draw({x,y,dolly,swing}){
    stage.style.transform='translate3d('+(-50-x*.5)+'%,'+(-50+y*.5)+'%,0) scale('+(1.02/Math.max(.045,1-dolly))+')';
    stage.style.opacity=String(Math.min(1,10*(1-dolly)));
    leaves.forEach((leaf,i)=>leaf.style.transform='rotateY('+((i?-1:1)*swing*92)+'deg)');
  },dispose(){stage.remove()}};
}
export function buildPortal(host,art,tall,low){
  let renderer;
  if(!low)try{renderer=context(host,art,tall)}catch{}
  let disposed=false;
  function fallback(){
    if(disposed)return;
    renderer?.dispose();renderer=lightweight(host,art,tall);renderer.resize();host.dataset.renderer='css';
  }
  if(!renderer) fallback();
  else {
    host.dataset.renderer='webgl2';
    renderer.canvas.addEventListener('webglcontextlost',fallback,{once:true});
    renderer.resize();
  }
  return {draw:data=>renderer.draw(data),resize:()=>renderer.resize(),dispose:()=>{disposed=true;renderer.dispose()}};
}

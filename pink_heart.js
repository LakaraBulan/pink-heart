/* Pink Heart Particles */
const settings = {
  particles: 500,   // jumlah partikel
  duration: 2,      // hayat (saat) setiap partikel
  velocity: 100,    // kelajuan mula
  effect: -0.75,    // acceleration factor (negatif = slow down)
  size: 30,         // saiz sprite
  color: "#ff69b4", // warna partikel
};

// requestAnimationFrame polyfill
(() => {
  let last = 0;
  const vendors = ["ms","moz","webkit","o"];
  for (let i=0;i<vendors.length && !window.requestAnimationFrame;++i){
    window.requestAnimationFrame = window[vendors[i]+"RequestAnimationFrame"];
    window.cancelAnimationFrame =
      window[vendors[i]+"CancelAnimationFrame"] ||
      window[vendors[i]+"CancelRequestAnimationFrame"];
  }
  if (!window.requestAnimationFrame) {
    window.requestAnimationFrame = cb => {
      const now = Date.now(); const next = Math.max(0,16-(now-last));
      const id = setTimeout(() => cb(now+next), next); last = now+next; return id;
    };
  }
  if (!window.cancelAnimationFrame) window.cancelAnimationFrame = id => clearTimeout(id);
})();

class Point {
  constructor(x=0,y=0){ this.x=x; this.y=y; }
  clone(){ return new Point(this.x,this.y); }
  length(v){ if(v===undefined) return Math.hypot(this.x,this.y);
    this.normalize(); this.x*=v; this.y*=v; return this; }
  normalize(){ const l=this.length()||1; this.x/=l; this.y/=l; return this; }
}
class Particle {
  constructor(){ this.position=new Point(); this.velocity=new Point(); this.acceleration=new Point(); this.age=0; }
  init(x,y,dx,dy){ this.position.x=x; this.position.y=y; this.velocity.x=dx; this.velocity.y=dy;
    this.acceleration.x=dx*settings.effect; this.acceleration.y=dy*settings.effect; this.age=0; }
  update(dt){ this.position.x+=this.velocity.x*dt; this.position.y+=this.velocity.y*dt;
    this.velocity.x+=this.acceleration.x*dt; this.velocity.y+=this.acceleration.y*dt; this.age+=dt; }
  draw(ctx,sprite){ const t=this.age/settings.duration;
    const size=sprite.width*(1- (t-1)*(t-1)*(t-1)); // ease-out cubic
    ctx.globalAlpha=1-t; ctx.drawImage(sprite,this.position.x-size/2,this.position.y-size/2,size,size); }
}
class ParticlePool {
  constructor(n){ this.particles=Array.from({length:n},()=>new Particle());
    this.firstActive=0; this.firstFree=0; this.duration=settings.duration; }
  add(x,y,dx,dy){ this.particles[this.firstFree].init(x,y,dx,dy);
    this.firstFree=(this.firstFree+1)%this.particles.length;
    if(this.firstActive===this.firstFree) this.firstActive=(this.firstActive+1)%this.particles.length; }
  update(dt){ const p=this.particles, d=this.duration; let i;
    if(this.firstActive<this.firstFree){ for(i=this.firstActive;i<this.firstFree;i++) p[i].update(dt); }
    else{ for(i=this.firstActive;i<p.length;i++) p[i].update(dt); for(i=0;i<this.firstFree;i++) p[i].update(dt); }
    while(this.firstActive!==this.firstFree && p[this.firstActive].age>=d){
      this.firstActive=(this.firstActive+1)%p.length; } }
  draw(ctx,s){ let i, p=this.particles;
    if(this.firstActive<this.firstFree){ for(i=this.firstActive;i<this.firstFree;i++) p[i].draw(ctx,s); }
    else{ for(i=this.firstActive;i<p.length;i++) p[i].draw(ctx,s); for(i=0;i<this.firstFree;i++) p[i].draw(ctx,s); } }
}
// Heart curve
function pointOnHeart(t){
  const x = 160*Math.pow(Math.sin(t),3);
  const y = 130*Math.cos(t) - 50*Math.cos(2*t) - 20*Math.cos(3*t) - 10*Math.cos(4*t) + 25;
  return new Point(x,y);
}
// Create tiny heart sprite
function createSprite(){
  const size=settings.size, cvs=document.createElement("canvas"); cvs.width=size; cvs.height=size;
  const ctx=cvs.getContext("2d");
  function map(t){ const p=pointOnHeart(t);
    return new Point(size/2 + p.x*size/350, size/2 - p.y*size/350); }
  ctx.beginPath(); let t=-Math.PI, p=map(t); ctx.moveTo(p.x,p.y);
  while(t<Math.PI){ t+=0.01; p=map(t); ctx.lineTo(p.x,p.y); }
  ctx.closePath(); ctx.fillStyle=settings.color; ctx.fill();
  const img=new Image(); img.src=cvs.toDataURL(); return img;
}
(function start(canvas){
  const ctx=canvas.getContext("2d");
  const pool=new ParticlePool(settings.particles);
  const rate=settings.particles/settings.duration;
  const sprite=createSprite();
  function resize(){ canvas.width=window.innerWidth; canvas.height=window.innerHeight; }
  window.addEventListener("resize", resize); resize();
  let last;
  function frame(){
    requestAnimationFrame(frame);
    const now=Date.now()/1000, dt=now-(last||now); last=now;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    const amount=rate*dt;
    for(let i=0;i<amount;i++){
      const pos=pointOnHeart(Math.PI - 2*Math.PI*Math.random());
      const dir=pos.clone().normalize().length(settings.velocity);
      pool.add(canvas.width/2 + pos.x, canvas.height/2 - pos.y, dir.x, -dir.y);
    }
    pool.update(dt);
    pool.draw(ctx, sprite);
  }
  frame();
})(document.getElementById("pinkboard"));
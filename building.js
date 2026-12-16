// Lake House. Model dimensions in metres. Each assembly lifts as one unit.
export function buildHouse() {
  let seed=2415;
  const rand=()=> ((seed=seed*16807%2147483647)-1)/2147483646;
  const faces=[];
  const stone=0xece4d1, cream=0xfff5e2, trim=0x263d41, oak=0xbd8048, wood=0x74462c,
    core=0xd5c6aa, glass=0x4d8590, moss=0x6a8762, gray=0x9daca1;
  let floor=0;
  function face(pts,col,mat=0,layer=floor) {
    const a=pts[0],b=pts[1],c=pts[2],u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-b[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const len=Math.hypot(...n);
    if(len<1e-7) return;
    const rgb=[col>>16,(col>>8)&255,col&255];
    faces.push({pts,rgb,mat,layer,n:n.map(e=>e/len)});
  }
  // bottom centre, then width / height / depth
  function block(x,y,z,w,h,d,col,mat=0) {
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2,t=y+h;
    const p=[[l,y,f],[r,y,f],[r,t,f],[l,t,f],[l,y,b],[r,y,b],[r,t,b],[l,t,b]];
    for(const indices of [[0,1,2,3],[5,4,7,6],[1,5,6,2],[4,0,3,7],[3,2,6,7],[4,5,1,0]])
      face(indices.map(i=>p[i]),col,mat);
  }
  function panels(x,z,dx,dz,count,y,h) {
    const side=dx===0;
    for(let i=0;i<count;i++) {
      block(x+dx*(i+.5)/count,y,z+dz*(i+.5)/count,side?.044:dx/count,h,side?dz/count:.044,glass,1);
    }
    for(let i=0;i<=count;i++) block(x+dx*i/count,y,z+dz*i/count,side?.15:.062,h,side?.062:.15,trim);
    for(let level of [y,y+h-.09])block(x+dx*.5,level,z+dz*.5,side?.14:dx,.09,side?dz:.14,trim);
  }
  function battens(x,y,z,count,h,across=true) {
    for(let i=0;i<count;i++)
      block(x+(across?i*.188:0),y,z+(across?0:i*.188),across?.082:.25,h,across?.25:.082,i%3?oak:0xd3995d,2);
  }
  function rail(x,y,z,length,across=true){
    const n=Math.ceil(length/1.65);
    block(x+(across?length/2:0),y+.91,z+(across?0:length/2),across?length:.048,.045,across?.048:length,trim);
    for(let i=0;i<=n;i++)
      block(x+(across?length*i/n:0),y,z+(across?0:length*i/n),.035,.91,.035,trim);
  }
  // Low-poly planting with faceted crowns and a reproducible silhouette
  function crown(x,y,z,w,h,d,c){
    const rings=[];
    for(let i=0;i<3;i++){
      const ring=[];
      for(let j=0;j<7;j++){
        let a=(j+.38*i)*Math.PI*2/7,r=(i===1?1:.67)*(.87+rand()*.23);
        ring.push([x+w*r*Math.cos(a),y+h*((i-1)*.66+rand()*.22),z+d*r*Math.sin(a)]);
      }
      rings.push(ring);
    }
    for(let i=0;i<7;i++){
      let j=(i+1)%7;
      for(let k=0;k<2;k++){
        let a=rings[k],b=rings[k+1];
        face([a[i],b[i],a[j]],c,3);
        face([b[i],b[j],a[j]],c,3);
      }
      face([rings[2][i],[x,y+h,z],rings[2][j]],c,3);
      face([rings[0][j],[x,y-h,z],rings[0][i]],c,3);
    }
  }
  function tree(x,y,z,s){
    block(x,y,z,s*.12,2.65*s,.14*s,wood,3);
    for(let i=0;i<6;i++) {
      let a=i*2.4,r=i>0?.84:0;
      crown(x+s*r*Math.cos(a),y+s*(i===0?3.65:2.22+rand()*.96),z+s*r*Math.sin(a),
        s*(.68+rand()*.44),s*(.6+rand()*.4),s*(.66+rand()*.4),[0x9aae77,0x557753,0x728e5f,0x7c9861,0x5e7959,0x95a96f][i]);
    }
  }
  function chair(x,y,z,w,d){
    block(x,y,z,w-.28,.2,d-.15,wood);
    block(x,y+.2,z,w,.22,d,cream);
    block(x,y+.41,z-d/2+.125,w,.38,.25,stone);
    for(let side of [-1,1])block(x+side*(w/2-.08),y+.4,z,.16,.24,d,stone);
  }
  // Plinth, water garden, cantilevered stone steps
  block(0,-.46,.75,22,.46,15,0xa5b6a6);
  block(0,0,.75,22,.11,15,0xa5bb91);
  block(-.25,.11,.1,18.7,.33,11.3,gray);
  block(-.25,.44,.1,19.1,.31,11.7,stone);
  block(0,.11,7.12,22,.045,2.26,0x6cbab8,4);
  for(let i=0;i<4;i++)block(-1.75,.15+.15*i,6.95-i*.4,8.6,.15,.9,cream);
  for(let i=0;i<7;i++)block(5.6+i*.67,.155,6.8,.52,.085,.92,stone);
  for(let x of [-8.65,7.85]){
    block(x,.75,4.9,1.7,.38,1.6,core);
    block(x,1.13,4.9,1.6,.2,1.5,moss);
  }
  for(let p of [[-8.6,1.3,4.85,.62],[7.8,1.3,4.9,.6],[10.3,.1,-1.25,1.57],[-10.5,.1,-3.75,1.16],[9.85,.1,-4.55,.84]])tree(...p);
  for(let i=0;i<11;i++){
    let x=i<4?-7-i*.88:3.25+(i-4)*1.12;
    crown(x,.31,6.02,.55+rand()*.5,.4+rand()*.35,.62,i%2?moss:0x95a879);
  }
  // Project contact shadows onto the terraces. Thin planes are coplanar
  // in the assembly view and disappear entirely in drafting mode.
  function shadow(x,z,w,d,elevation,color=0xa1a99a,skew=.3){
    const y=elevation+.007;
    face([[x,y,z],[x+w,y,z],[x+w+skew,y,z-d],[x+skew,y,z-d]],color,5);
  }
  shadow(-7.18,3.18,15.96,8.09,.75,0xb4b6a7,.42);
  shadow(-5.76,4.34,3.04,1.14,.75,0x8b9187,.5);
  shadow(-.58,4.34,1.4,1.14,.75,0x8b9187,.5);
  shadow(-3.55,5.14,1.9,.69,.75,0xadb3a7,.26);
  shadow(2.04,3.97,2.15,1.28,.75,0x92998c,.6);
  shadow(-9.45,5.68,1.79,1.76,.75,0xacafa0,.45);
  shadow(7.08,5.68,1.78,1.7,.75,0xa6ac9a,.22);
  // Ground level
  floor=1;
  panels(-7.2,2.75,14.4,0,10,.75,3.28);
  panels(-7.2,-4.25,0,7,5,.75,3.28);
  panels(7.2,-4.25,0,7,5,.75,3.28);
  panels(-7.2,-4.25,14.4,0,10,.75,3.28);
  block(2.85,.75,2.95,1.74,3.28,2,core);
  block(-3.6,.75,-4.25,4.5,3.28,.42,stone);
  block(.3,.75,-.4,.24,3.28,5,stone);
  block(2.3,.75,-1.7,4,3.28,.18,wood);
  battens(4.2,.75,3.03,18,3.28);
  battens(-7.41,.75,-3.88,14,3.28,false);
  chair(-4.25,.75,3.72,3.05,1.06);
  chair(.12,.75,3.72,1.4,1.06);
  block(-2.7,.75,4.81,1.65,.33,.56,wood);
  block(-2.7,1.08,4.81,1.8,.09,.7,cream);
  for(let i=0;i<=12;i++) block(5.8,.75+i*.25,-3.5+i*.32,1.55,.16,.33,stone);
  // First slab, terrace, overhangs
  floor=2;
  block(-.35,4.03,.15,17.9,.41,10,cream);
  block(-.35,3.982,.15,17.55,.048,9.7,wood);
  block(-.35,4.44,.15,17.55,.036,9.73,stone);
  rail(-9.15,4.476,4.99,11.03);
  rail(3.82,4.476,4.99,4.64);
  rail(-9.15,4.476,-4.74,9.73,false);
  rail(8.46,4.476,-4.74,9.73,false);
  block(2.85,4.03,2.95,1.74,.446,2,core);
  block(-6,4.476,4.08,3.35,.5,1.08,core);
  block(-6,4.976,4.08,3.2,.18,.94,moss);
  tree(-6.45,5.09,4,.43);
  shadow(-7.98,2.95,15.9,7.35,4.476,0xafb3aa,.3);
  shadow(-2.29,3.84,3.01,1.28,4.476,0x979c90,.68);
  shadow(-7.7,4.61,3.5,1.14,4.476,0x989f90,.5);
  shadow(2.04,3.97,2.15,1.28,4.476,0x92998c,.6);
  floor=3;
  panels(-7.8,2.38,15.6,0,11,4.476,3.2);
  panels(-7.8,-4.24,0,6.62,5,4.476,3.2);
  panels(7.8,-4.24,0,6.62,5,4.476,3.2);
  panels(-7.8,-4.24,15.6,0,11,4.476,3.2);
  block(2.85,4.476,2.95,1.74,3.2,2,core);
  block(-2,4.476,-1,.23,3.2,6.5,stone);
  block(2.85,4.476,-1.2,.23,3.2,5.94,stone);
  block(-4,4.476,-4.2,3.8,3.2,.22,core);
  battens(-4.36,4.476,2.65,11,3.2);
  battens(4.04,4.476,2.65,20,3.2);
  battens(8.04,4.476,-1.06,17,3.2,false);
  chair(-.84,4.476,3.26,2.9,1.12);
  // Flat roof and recessed skylight
  floor=4;
  block(-.51,7.676,.12,18.9,.09,10.08,oak);
  block(-.51,7.766,.12,19.2,.46,10.45,cream);
  block(-.51,8.226,.12,18.77,.04,10.03,core);
  block(2.85,7.676,2.95,1.74,1.58,2,core);
  block(-1,8.266,-1,4,.18,2.5,trim);
  block(-1,8.446,-1,3.84,.025,2.34,glass,1);
  for(let i=0;i<5;i++)block(-2.92+i*.96,8.471,-1,.04,.022,2.34,trim);
  for(let side of [-1,1]){
    block(-.51,8.266,.12+side*4.91,18.74,.18,.16,stone);
    block(-.51+side*9.28,8.266,.12,.16,.18,9.68,stone);
  }
  shadow(-3.01,.25,4.15,2.6,8.266,0xb4ac98,.2);
  shadow(1.99,3.94,1.84,2.64,8.266,0xa5a18f,.83);
  return faces;
}

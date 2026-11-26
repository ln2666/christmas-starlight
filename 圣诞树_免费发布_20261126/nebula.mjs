// Gaussian falloff: dense core, sparse halo.
export function sampleNebula(random=Math.random){
 const r=Math.sqrt(-2*Math.log(Math.max(1e-7,random()))),a=random()*Math.PI*2;
 const z=Math.sqrt(-2*Math.log(Math.max(1e-7,random())))*Math.cos(random()*Math.PI*2)*1.7;
 const p=[Math.cos(a)*r*1.95,Math.sin(a)*r*1.35,z],length=Math.hypot(...p);
 if(length>7)for(let i=0;i<3;i++)p[i]*=7/length;
 return p;
}

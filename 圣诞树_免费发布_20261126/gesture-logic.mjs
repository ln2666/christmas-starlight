// Relative hand-size classification adapted from Timo8848's MIT project.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function measureHand(lm){
  if(!Array.isArray(lm)||lm.length!==21||lm.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
  const size=dist(lm[0],lm[9]);if(size<.025)return null;
  const extension=[8,12,16,20].reduce((sum,i)=>sum+dist(lm[0],lm[i]),0)/4/size;
  const gap=dist(lm[4],lm[8])/size;
  const middleGap=dist(lm[4],lm[12])/size;
  // Require the middle fingertip to be clearly nearer, so an index pinch stays an index pinch.
  const middlePinching=middleGap<.35&&dist(lm[0],lm[12])/size>.95&&middleGap+.08<gap;
  const pinching=gap<.35&&dist(lm[0],lm[8])/size>.95;
  const mode=middlePinching?'middle-pinch':pinching?'pinch':extension<1.5?'fist':extension>1.7?'open':'neutral';
  return {mode,palm:{x:1-lm[9].x,y:lm[9].y},cursor:{x:clamp((1-lm[8].x-.08)/.84,0,1),y:clamp((lm[8].y-.08)/.84,0,1)}};
}
export class GestureEngine{
  constructor(){this.reset();}
  reset(){this.candidate='';this.since=0;this.lastTree='';this.pinchUsed=false;this.palm=null;}
  update(landmarks,now,{photoOpen=false,scattered=false}={}){
    const hand=(landmarks||[]).map(measureHand).find(Boolean);
    if(!hand){this.reset();return {detected:false};}
    const out={detected:true,mode:hand.mode,cursor:hand.cursor};
    if(hand.mode!==this.candidate){this.candidate=hand.mode;this.since=now;this.palm=null;}
    if(hand.mode!=='pinch')this.pinchUsed=false;
    const stable=now-this.since>=280;
    if(photoOpen){
      this.palm=null;
      if(hand.mode==='middle-pinch'&&stable){out.close=true;out.scatter=true;this.lastTree='open';}
      if(hand.mode==='fist'&&stable){out.close=true;out.scatter=false;this.lastTree='fist';}
      return out;
    }
    if(stable&&(hand.mode==='fist'||hand.mode==='open')&&this.lastTree!==hand.mode){out.scatter=hand.mode==='open';this.lastTree=hand.mode;}
    if(hand.mode==='open'&&stable){
      if(this.palm){
        const next={x:this.palm.x+(hand.palm.x-this.palm.x)*.42,y:this.palm.y+(hand.palm.y-this.palm.y)*.42};
        const dx=next.x-this.palm.x,dy=next.y-this.palm.y;
        if(Math.hypot(dx,dy)>.0015)out.orbit={x:clamp(dx,-.12,.12),y:clamp(dy,-.12,.12)};
        this.palm=next;
      }else this.palm={...hand.palm};
    }else this.palm=null;
    if(stable&&scattered&&hand.mode==='pinch'&&!this.pinchUsed){out.select=true;this.pinchUsed=true;}
    return out;
  }
}

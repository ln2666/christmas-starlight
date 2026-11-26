import {GestureEngine} from './gesture-logic.mjs?v=6';
const $=id=>document.getElementById(id);
const labels={open:'张掌挥动 · 改变视角',fist:'握拳 · 收起照片并聚合',pinch:'拇指食指捏合 · 查看照片','middle-pinch':'拇指中指捏合 · 退出照片，星光保持散开',neutral:'移动手指，将光点对准照片'};
export function createHandControl(actions){
  const engine=new GestureEngine(),video=$('handVideo'),overlay=$('handOverlay'),ctx=overlay.getContext('2d'),cursor=$('handCursor');
  let model=null,modelPromise=null,stream=null,active=false,generation=0,frame=0,lastTime=-1,lastInference=0,errors=0;
  function status(text){$('handStatus').textContent=text;}
  async function prepare(){
    if(model)return model;
    if(!modelPromise){
      status('正在准备手势识别…');$('handStart').disabled=true;
      modelPromise=(async()=>{
        const {FilesetResolver,HandLandmarker}=await import('./assets/hand/vision_bundle.mjs');
        const files=await FilesetResolver.forVisionTasks(new URL('./assets/hand/wasm',import.meta.url).href);
        model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./assets/hand/hand_landmarker.task',import.meta.url).href,delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55});
        return model;
      })().catch(error=>{modelPromise=null;throw error;});
    }
    return modelPromise;
  }
  function stop(message='摄像头已关闭'){
    generation++;active=false;cancelAnimationFrame(frame);stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;engine.reset();lastTime=-1;errors=0;cursor.hidden=true;ctx.clearRect(0,0,overlay.width,overlay.height);actions.aim(null);actions.active(false);$('handStart').textContent='开启摄像头';$('handStart').disabled=!model;status(message);
  }
  async function start(){
    if(active){stop();return;}
    if(!navigator.mediaDevices?.getUserMedia){status('当前浏览器不支持摄像头，请用系统浏览器打开链接');return;}
    const ticket=++generation;$('handStart').disabled=true;status('请允许摄像头访问');
    let acquired=null;
    try{
      acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}},audio:false});
      if(ticket!==generation){acquired.getTracks().forEach(t=>t.stop());return;}
      stream=acquired;video.srcObject=stream;await video.play();
      if(ticket!==generation){acquired.getTracks().forEach(t=>t.stop());return;}
      active=true;actions.active(true);$('handStart').textContent='关闭摄像头';$('handStart').disabled=false;status('伸出手掌，停留片刻试试');
      for(const track of stream.getVideoTracks())track.onended=()=>stop('摄像头已断开');
      loop(performance.now());
    }catch(error){acquired?.getTracks().forEach(t=>t.stop());if(ticket!==generation)return;stop(error.name==='NotAllowedError'?'未获得摄像头权限，请在浏览器设置中允许':error.name==='NotFoundError'?'没有找到摄像头':error.name==='NotReadableError'?'摄像头正被其他程序占用':'摄像头启动失败，请重试');}
  }
  function draw(hands){
    ctx.clearRect(0,0,overlay.width,overlay.height);ctx.strokeStyle='#ffcf7a';ctx.fillStyle='#ffb7ca';ctx.lineWidth=3;
    for(const lm of hands){for(const finger of [[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20],[5,9,13,17]]){ctx.beginPath();finger.forEach((i,n)=>{const p=lm[i];n?ctx.lineTo(p.x*overlay.width,p.y*overlay.height):ctx.moveTo(p.x*overlay.width,p.y*overlay.height);});ctx.stroke();}for(const p of lm){ctx.beginPath();ctx.arc(p.x*overlay.width,p.y*overlay.height,4,0,Math.PI*2);ctx.fill();}}
  }
  function loop(now){
    if(!active)return;frame=requestAnimationFrame(loop);
    const photo=actions.photoOpen();
    if(document.hidden||video.readyState<2||video.currentTime===lastTime||now-lastInference<80)return;
    lastTime=video.currentTime;lastInference=now;
    try{
      const result=model.detectForVideo(video,now);errors=0;draw(result.landmarks);
      const state=engine.update(result.landmarks,now,{photoOpen:photo,scattered:actions.isScattered()});
      if(!state.detected){cursor.hidden=true;actions.aim(null);status('未检测到手 · 请让整只手进入画面');return;}
      status(labels[state.mode]||'手势识别中');
      const point={x:state.cursor.x*innerWidth,y:state.cursor.y*innerHeight};
      cursor.hidden=photo;cursor.style.left=point.x+'px';cursor.style.top=point.y+'px';cursor.dataset.pinch=String(state.mode==='pinch');
      if(!photo)cursor.dataset.target=String(actions.aim(point));
      if(state.scatter!==undefined)actions.scatter(state.scatter);
      if(state.orbit)actions.orbit(state.orbit);
      if(state.select)actions.select(point);
      if(state.close)actions.close();

    }catch(error){if(++errors>=15){console.warn('手势识别暂停',error);stop('手势识别出错，鼠标仍可操作；可以重新开启');}}
  }
  $('gestures').onclick=async()=>{
    const panel=$('handPanel');panel.hidden=!panel.hidden;$('gestures').setAttribute('aria-expanded',String(!panel.hidden));
    if(panel.hidden){stop();return;}
    try{await prepare();if(!panel.hidden){status('识别模型就绪 · 点击开启摄像头');$('handStart').disabled=false;}}catch(error){console.warn('手势模型不可用',error);status('模型加载失败，可关闭面板后重试；鼠标仍可操作');$('handStart').disabled=true;}
  };
  $('handStart').onclick=start;$('handClose').onclick=()=>{stop();$('handPanel').hidden=true;$('gestures').setAttribute('aria-expanded','false');};
  window.addEventListener('pagehide',()=>stop());
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream)stop('已切换到后台，摄像头自动关闭');});
  return {isActive:()=>active,stop};
}

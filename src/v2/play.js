const reducedPlayMotion = matchMedia('(prefers-reduced-motion: reduce)');

function drawPlayScene(canvas, mode, force = 0) {
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / 480, 0, 0, canvas.height / 255, 0, 0);
  ctx.clearRect(0, 0, 480, 255);
  const {path, oval, gradient} = createPen(ctx, 2.4);
  const press = mode === 'press';
  const backdrop = press ? '#edc293' : '#c1d1a0';
  const floor = press ? '#d89b69' : '#9fb781';
  const accents = press ? '#9c4930' : '#406347';

  path('M0 0H480V255H0Z', gradient(0,0,410,255,[0,backdrop],[1,press?'#f0d2a5':'#dfe5b9']), null);
  oval(248,108,104,103,press?'#f5d9ae':'#dfe8be');
  oval(248,108,91,90,press?'#f6dfbc':'#e7eccb');
  path('M0 193Q93 180 167 193T307 193 480 185V255H0Z', floor, null);
  oval(229,201,83,11,press?'#90503949':'#4a6a464d');
  path('M126 67v28m-14-14h28 M365 104v20m-10-10h20', null, accents, 2);
  path('M94 134l6 6-6 6-6-6z M336 54l7 7-7 7-7-7z', '#fff3cf', accents, 1.5);
  for (let i=0; i<3; i++) {
    const y = 154+i*7;
    path(press ? 'M148 '+y+'l-17 -5 M299 '+y+'l17 -5' : 'M149 '+y+'q-12 3-17 12 M308 '+y+'q12 3 17 12',
      null,accents,1.7);
  }

  const compression = press ? force : 0;
  ctx.save();
  ctx.translate(226,197);
  if (!press) ctx.rotate(force);
  ctx.scale(1+compression*.19,1-compression*.31);
  const body = gradient(-57,-104,76,0,[0,'#de9f6c'],[.4,'#b77049'],[1,'#855037']);
  path('M-70-45C-73-84-43-112-7-109Q7-109 15-104C40-112 77-93 78-58 83-14 52 2 10 2-36 4-70-6-70-45Z',body,outline,3.1);
  path('M15-104Q30-95 16-84 2-77 8-65 13-77 31-82 42-90 31-107Z','#744330',outline,2);
  path('M-56-68Q-44-93-23-95',null,'#f2be91',4);
  oval(-44,-39,12,5,'#cf8168');
  oval(51,-39,12,5,'#cf8168');
  if (press) {
    path('M-46-51q7 8 14 0 M40-51q7 8 14 0 M-8-41q12 11 24 0',null,outline,3);
  } else {
    oval(-39,-51,4,5,outline);
    oval(46,-51,4,5,outline);
    path('M-5-42q9 9 18 0',null,outline,3);
  }
  ctx.restore();

  ctx.save();
  const skin = gradient(226,12,287,145,[0,'#fce3c3'],[1,'#ebad85']);
  if (press) {
    ctx.translate(0,compression*29);
    path('M259 0H310L291 29Q288 41 276 47Q259 61 232 62Q224 64 217 69L185 73Q173 74 175 66L188 58 159 62Q148 62 155 54L190 45 158 51Q145 52 151 43L185 34 166 37Q153 40 159 31L198 18Q227 9 246 13Z',skin,outline);
    path('M191 57l31-7 M193 44l23-6 M186 33l20-5',null,'#b97356',1.6);
    path('M245 12l12-12h54l-17 24q-25 2-49-12z','#a54d39',outline);
    path('M254 8q16 7 40 9',null,'#f1b185',1.8);
    path('M131 33l-5 12 M117 31l-9 7 M127 23l-7-1',null,accents,2);
  } else {
    const push = Math.min(9,Math.max(0,-force*80));
    ctx.translate(-push,0);
    path('M480 91 407 89Q392 75 374 81L314 107Q303 112 309 121Q313 126 324 124L360 115Q350 127 354 136Q359 144 372 140Q380 148 392 141Q411 141 423 125L480 130Z',skin,outline);
    path('M362 115q12-7 23-5 M370 140l10-8 M391 141l7-7',null,'#b97356',1.7);
    path('M431 86 480 89V133L428 131Q424 104 431 86Z','#4b715e',outline);
    path('M440 89q-4 20 0 40',null,'#aec49e',2);
    path('M300 104l-10-8 M302 114l-11 2 M299 124l-8 8',null,accents,2);
  }
  ctx.restore();
}

function setUpPlayScenes() {
  const press = $('press-bean');
  const push = $('push-bean');
  const pressArt = press.querySelector('canvas');
  const pushArt = push.querySelector('canvas');
  let pressed = false;
  let compression = 0;
  let pressFrame = 0;
  let pushFrame = 0;

  function animatePress() {
    const target = Number(pressed);
    compression += (target-compression)*.13;
    const moving = Math.abs(target-compression)>.006;
    drawPlayScene(pressArt,'press',moving ? compression : target);
    pressFrame = moving ? requestAnimationFrame(animatePress) : 0;
  }
  function setPress(value) {
    pressed = value;
    press.dataset.playing = String(value);
    if (reducedPlayMotion.matches) drawPlayScene(pressArt,'press',Number(value));
    else if (!pressFrame) pressFrame = requestAnimationFrame(animatePress);
  }

  drawPlayScene(pressArt,'press');
  drawPlayScene(pushArt,'push');
  press.addEventListener('pointerdown',event=>{
    if (event.button!==0 || !event.isPrimary) return;
    press.setPointerCapture(event.pointerId);
    setPress(true);
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture','blur']) {
    press.addEventListener(name,()=>setPress(false));
  }
  press.addEventListener('keydown',event=>{
    if (event.key!==' ' && event.key!=='Enter') return;
    event.preventDefault();
    if (!event.repeat) setPress(true);
  });
  press.addEventListener('keyup',event=>{
    if (event.key!==' ' && event.key!=='Enter') return;
    event.preventDefault();
    setPress(false);
  });
  press.addEventListener('click',event=>{
    if (event.detail!==0 || pressed) return;
    setPress(true);
    setTimeout(()=>setPress(false),250);
  });

  push.addEventListener('click',()=>{
    cancelAnimationFrame(pushFrame);
    if (reducedPlayMotion.matches) {
      drawPlayScene(pushArt,'push',-.09);
      pushFrame = requestAnimationFrame(()=>drawPlayScene(pushArt,'push'));
      return;
    }
    const start = performance.now();
    push.dataset.playing = 'true';
    function wobble(now) {
      const seconds = (now-start)/1000;
      if (seconds>=2.8) {
        drawPlayScene(pushArt,'push');
        push.dataset.playing = 'false';
        return;
      }
      drawPlayScene(pushArt,'push',-.28*Math.sin(seconds*10)*Math.exp(-1.45*seconds));
      pushFrame = requestAnimationFrame(wobble);
    }
    pushFrame = requestAnimationFrame(wobble);
  });
}

/* ===== データ ===== */
const VEHICLES = [
  { emoji:'🚗', name:'くるま',        dot:'🔵' },
  { emoji:'🚕', name:'タクシー',       dot:'🟡' },
  { emoji:'🚌', name:'バス',           dot:'🟠' },
  { emoji:'🚑', name:'きゅうきゅうしゃ',dot:'🔴' },
  { emoji:'🚒', name:'しょうぼうしゃ', dot:'🔴' },
  { emoji:'🚓', name:'パトカー',       dot:'🔵' },
  { emoji:'🚚', name:'トラック',       dot:'⚫' },
  { emoji:'🏎️', name:'レーシングカー', dot:'🔴' },
  { emoji:'🚂', name:'きかんしゃ',     dot:'⚫' },
  { emoji:'🚄', name:'しんかんせん',   dot:'🔵' },
  { emoji:'✈️', name:'ひこうき',       dot:'⚪' },
  { emoji:'🚁', name:'ヘリコプター',   dot:'🟡' },
  { emoji:'🚀', name:'ロケット',       dot:'🟣' },
  { emoji:'⛵', name:'ヨット',         dot:'⚪' },
  { emoji:'🚢', name:'ふね',           dot:'🔵' },
  { emoji:'🛸', name:'UFO',            dot:'🟢' },
];

const ROAD_CARS  = ['🚗','🚕','🚌','🚑','🚒','🚓','🏎️'];
const OK_MSGS    = ['すごい！🎉','やったね！🌟','せいかい！🚀','かんぺき！✨','さすが！👏','えらい！🏆','ナイス！🎊'];
const NG_MSGS    = ['もう いちど！','おしい！','がんばれ！','ドンマイ！'];
const PARTICLES  = ['⭐','🌟','✨','💥','🎉','🎊','🚗','🚀','✈️','🚂'];

/* ===== 状態 ===== */
let score=0, correct=0, streak=0, qNum=0;
const TOTAL=15;
let currentAnswer=0, answering=true, currentVehicle=null;
let hintShown=false, currentA=0, currentB=0, currentOp='＋';
let currentInput='';

/* ===== ベストスコア ===== */
function loadBest(){ return parseInt(localStorage.getItem('aoi_sansu_best')||'0'); }
function saveBest(s){ if(s>loadBest()) localStorage.setItem('aoi_sansu_best', s); }

/* ===== スタート ===== */
function startGame(){
  document.getElementById('introScreen').classList.add('hide');
  if(!audioCtx){
    audioCtx=new(window.AudioContext||window.webkitAudioContext)();
    if(musicOn) scheduleMusicBatch();
  }
  restartGame();
}

/* ===== れんぞくバナー ===== */
function showStreakMilestone(n){
  const data={
    3: {e:'🔥', t:`れんぞく ${n}かい！\nあおいくん すごい！`},
    5: {e:'⚡', t:`${n}れんぞく！\nあおいくん さいこう！`},
    7: {e:'🌟', t:`${n}れんぞく！！\nあおいくん むてき！！`},
   10: {e:'👑', t:`かんぺき！！\nあおいくん チャンピオン！`},
  };
  const d=data[n]||{e:'🔥',t:`${n}れんぞく！！`};
  document.getElementById('streakEmoji').textContent=d.e;
  document.getElementById('streakText').textContent=d.t;
  const b=document.getElementById('streakBanner');
  b.classList.add('show');
  setTimeout(()=>b.classList.remove('show'),1600);
}

/* ===== 段階難易度（15問・なめらか） ===== */
const DIFF_STAGES = [
  { max:5,   label:'🌱 1〜5',    step:1 },  // Q1
  { max:7,   label:'🌱 1〜7',    step:1 },  // Q2
  { max:10,  label:'🚗 1〜10',   step:2 },  // Q3
  { max:12,  label:'🚗 1〜12',   step:2 },  // Q4
  { max:15,  label:'🚗 1〜15',   step:2 },  // Q5
  { max:18,  label:'🚌 1〜18',   step:3 },  // Q6
  { max:20,  label:'🚌 1〜20',   step:3 },  // Q7
  { max:25,  label:'🚌 1〜25',   step:3 },  // Q8
  { max:30,  label:'🚀 1〜30',   step:4 },  // Q9
  { max:40,  label:'🚀 1〜40',   step:4 },  // Q10
  { max:50,  label:'🚀 1〜50',   step:4 },  // Q11
  { max:60,  label:'🏆 1〜60',   step:5 },  // Q12
  { max:70,  label:'🏆 1〜70',   step:5 },  // Q13
  { max:80,  label:'🏆 1〜80',   step:5 },  // Q14
  { max:100, label:'🏆 1〜100',  step:5 },  // Q15
];
function currentStage(){ return DIFF_STAGES[Math.min(qNum-1, DIFF_STAGES.length-1)]; }
function maxNum(){ return currentStage().max; }

function updateDiffUI(){
  const s = currentStage();
  document.getElementById('diffLabel').textContent = s.label;
  for(let i=1;i<=5;i++){
    document.getElementById('ds'+i).classList.toggle('on', i <= s.step);
  }
}

/* ===== ゲーム ===== */
function restartGame(){
  score=0; correct=0; streak=0; qNum=0;
  updateScoreUI();
  document.getElementById('resultScreen').classList.remove('show');
  document.getElementById('questionCard').style.display='';
  document.getElementById('numpadGrid').style.display='';
  document.querySelector('.road-car').textContent = ROAD_CARS[Math.floor(Math.random()*ROAD_CARS.length)];
  nextQuestion();
}

function nextQuestion(){
  if(qNum>=TOTAL){ showResult(); return; }
  qNum++;
  answering=true;

  const pct = ((qNum-1)/TOTAL)*100;
  document.getElementById('progressBar').style.width = pct+'%';
  document.getElementById('progressCar').style.left = `calc(${pct}% - 10px)`;
  document.getElementById('progressText').textContent = `もんだい ${qNum} / ${TOTAL}`;
  updateDiffUI();

  // ヒントをリセット
  hintShown = false;
  document.getElementById('hintPanel').style.display = 'none';
  const hb = document.getElementById('hintBtn');
  hb.textContent = '💡 ヒント をみる';
  hb.classList.remove('open');

  currentVehicle = VEHICLES[Math.floor(Math.random()*VEHICLES.length)];
  document.getElementById('vehicleEmoji').textContent = currentVehicle.emoji;
  document.getElementById('vehicleName').textContent  = currentVehicle.name;

  const mx=maxNum();
  let a,b,op;
  const doCarry=mx>=12&&Math.random()<0.5;

  if(Math.random()<0.55){
    if(doCarry){
      const maxAns=Math.min(mx,18);
      const ans=rand(10,maxAns);
      a=rand(Math.max(1,ans-9),Math.min(9,ans-1));
      b=ans-a;
    } else {
      a=rand(1,mx-1); b=rand(1,mx-a);
    }
    op='＋'; currentAnswer=a+b;
  } else {
    if(doCarry){
      const maxA=Math.min(mx,19);
      if(maxA>=11){
        a=rand(11,maxA);
        const aU=a%10;
        const maxB=Math.min(9,a-1);
        b=(aU+1<=maxB)?rand(aU+1,maxB):(()=>{a=rand(2,mx);return rand(1,a);})();
      } else {
        a=rand(2,mx); b=rand(1,a);
      }
    } else {
      a=rand(2,mx); b=rand(1,a);
    }
    op='－'; currentAnswer=a-b;
  }

  document.getElementById('num1').textContent=a;
  document.getElementById('opSign').textContent=op;
  document.getElementById('num2').textContent=b;
  document.getElementById('answerBlank').textContent='？';
  const qt=document.getElementById('questionText');
  qt.classList.toggle('big', Math.max(a,b,currentAnswer)>=10);

  currentInput='';
  document.getElementById('confirmBtn').disabled=true;

  buildHints(a,b,op);
}

function makeDots(emoji, count, startDelay){
  let s='';
  for(let i=0;i<count;i++)
    s+=`<span class="hint-dot" style="animation-delay:${startDelay+i*28}ms">${emoji}</span>`;
  return s;
}

function buildHints(a,b,op){
  currentA=a; currentB=b; currentOp=op;
  const dotEl=document.getElementById('hintDots');
  const textEl=document.getElementById('hintText');
  dotEl.innerHTML=''; textEl.innerHTML='';
  const dot=currentVehicle.dot;

  if(op==='＋'){
    const isCarry = a<=9 && b<=9 && a+b>10;
    if(isCarry){
      // 🍒 さくらんぼ算：くり上がり
      dotEl.style.display='none'; textEl.style.display='block';
      const x=10-a;
      const y=b-x;
      textEl.innerHTML=
        `<div class="ht-title">🍒 さくらんぼ に わけよう！</div>` +
        `<div class="ht-row">${b} を <strong>${x}</strong> と <strong>${y}</strong> に わける</div>` +
        `<div class="ht-row">${a} ＋ ${x} ＝ <strong>10</strong></div>` +
        `<div class="ht-row">10 ＋ ${y} ＝ <strong style="color:#E53935">${a+b}</strong></div>`;
    } else if(a<=10&&b<=10){
      dotEl.style.display='flex'; textEl.style.display='none';
      dotEl.innerHTML=
        `<div class="hint-group">
           <div class="hint-row">${makeDots(dot,a,0)}</div>
           <div class="hint-cnt">${a}こ</div>
         </div>
         <span class="hint-opsym">＋</span>
         <div class="hint-group">
           <div class="hint-row">${makeDots('🟡',b,a*28)}</div>
           <div class="hint-cnt">${b}こ</div>
         </div>`;
    } else {
      dotEl.style.display='none'; textEl.style.display='block';
      const aT=Math.floor(a/10)*10, aU=a%10;
      const bT=Math.floor(b/10)*10, bU=b%10;
      const sumT=aT+bT, sumU=aU+bU;
      let h='<div class="ht-title">くらいを わけよう！</div>';
      if(aT>0||bT>0) h+=`<div class="ht-row">${aT} ＋ ${bT} ＝ ${sumT}</div>`;
      if(aU>0||bU>0) h+=`<div class="ht-row">${aU} ＋ ${bU} ＝ ${sumU}</div>`;
      h+=`<div class="ht-ans">だから <span>${a+b}</span>！</div>`;
      textEl.innerHTML=h;
    }
  } else {
    const isBorrow = a>=11 && a<=19 && (a%10)<b && b<=9;
    if(isBorrow){
      // 🍒 さくらんぼ算：くり下がり
      dotEl.style.display='none'; textEl.style.display='block';
      const aU=a%10;
      const y=b-aU;
      textEl.innerHTML=
        `<div class="ht-title">🍒 さくらんぼ に わけよう！</div>` +
        `<div class="ht-row">${b} を <strong>${aU}</strong> と <strong>${y}</strong> に わける</div>` +
        `<div class="ht-row">${a} － ${aU} ＝ <strong>10</strong></div>` +
        `<div class="ht-row">10 － ${y} ＝ <strong style="color:#E53935">${a-b}</strong></div>`;
    } else if(a<=15){
      dotEl.style.display='flex'; textEl.style.display='none';
      const remain=a-b;
      dotEl.innerHTML=
        `<div class="hint-group">
           <div class="hint-row">
             ${makeDots(dot,remain,0)}
             ${makeDots('❌',b,remain*28)}
           </div>
           <div class="hint-cnt">${a}こ から ${b}こ とる</div>
           <div class="hint-remain">のこり <strong>${remain}</strong>こ</div>
         </div>`;
    } else {
      dotEl.style.display='none'; textEl.style.display='block';
      const aT=Math.floor(a/10)*10, aU=a%10;
      const bT=Math.floor(b/10)*10, bU=b%10;
      let h='';
      if(bU<=aU){
        h='<div class="ht-title">くらいを わけよう！</div>';
        if(bT>0) h+=`<div class="ht-row">${aT} － ${bT} ＝ ${aT-bT}</div>`;
        if(bU>0) h+=`<div class="ht-row">${aU} － ${bU} ＝ ${aU-bU}</div>`;
        h+=`<div class="ht-ans">だから <span>${a-b}</span>！</div>`;
      } else {
        h='<div class="ht-title">すこしずつ ひこう！</div>';
        if(bT>0){
          const s1=a-bT;
          h+=`<div class="ht-row">${a} から ${bT} とる → ${s1}</div>`;
          h+=`<div class="ht-row">${s1} から ${bU} とる → <span style="color:#E53935;font-weight:900">${a-b}</span></div>`;
        } else {
          h+=`<div class="ht-ans">${a} から ${b} とる → <span>${a-b}</span></div>`;
        }
      }
      textEl.innerHTML=h;
    }
  }
}

function toggleHint(){
  hintShown=!hintShown;
  const panel=document.getElementById('hintPanel');
  const btn=document.getElementById('hintBtn');
  panel.style.display=hintShown?'block':'none';
  if(hintShown){
    btn.textContent='✖ とじる';
    btn.classList.add('open');
  } else {
    btn.textContent='💡 ヒント をみる';
    btn.classList.remove('open');
  }
}

/* 数字パッド入力 */
function numpadPress(key){
  if(!answering) return;
  if(key==='←'){
    currentInput=currentInput.slice(0,-1);
  } else if(key==='✓'){
    if(!currentInput) return;
    checkAnswer(parseInt(currentInput));
    return;
  } else {
    if(currentInput.length>=3) return;
    currentInput+=key;
  }
  document.getElementById('answerBlank').textContent=currentInput||'？';
  document.getElementById('confirmBtn').disabled=!currentInput;
}

function checkAnswer(val){
  if(!answering) return;
  answering=false;
  currentInput='';
  document.getElementById('confirmBtn').disabled=true;
  playBoing();

  if(val===currentAnswer){
    const bonus=streak>=4?30:streak>=2?20:10;
    score+=bonus; correct++; streak++;
    updateScoreUI();
    if(streak===3||streak===5||streak===7||streak===10) showStreakMilestone(streak);
    const cb=document.getElementById('confirmBtn');
    cb.classList.add('correct-flash');
    setTimeout(()=>cb.classList.remove('correct-flash'),450);
    document.getElementById('answerBlank').textContent=currentAnswer;
    setTimeout(()=>playCorrect(), 80);
    showFeedback(true, OK_MSGS[Math.floor(Math.random()*OK_MSGS.length)]);
    spawnParticlesCenter();
    setTimeout(nextQuestion,1100);
  } else {
    streak=0; updateScoreUI();
    document.getElementById('answerBlank').textContent='？';
    document.getElementById('questionCard').classList.add('shake');
    setTimeout(()=>document.getElementById('questionCard').classList.remove('shake'),400);
    setTimeout(()=>playWrong(), 40);
    showFeedback(false, NG_MSGS[Math.floor(Math.random()*NG_MSGS.length)]);
    setTimeout(()=>{ answering=true; },800);
  }
}

function showFeedback(ok,msg){
  const b=document.getElementById('feedbackBanner');
  document.getElementById('feedbackEmoji').textContent=ok?'⭕':'❌';
  document.getElementById('feedbackText').textContent=msg;
  document.getElementById('feedbackText').className='feedback-text '+(ok?'ok':'ng');
  b.classList.add('show');
  setTimeout(()=>b.classList.remove('show'),900);
}

function spawnParticlesCenter(){
  const cx=window.innerWidth/2, cy=window.innerHeight*0.62;
  spawnParticlesAt(cx,cy);
}
function spawnParticlesAt(cx,cy){
  for(let i=0;i<12;i++){
    const p=document.createElement('div');
    p.className='particle';
    p.textContent=PARTICLES[Math.floor(Math.random()*PARTICLES.length)];
    p.style.left=cx+'px'; p.style.top=cy+'px';
    const angle=(Math.PI*2/12)*i+Math.random()*0.4;
    const dist=70+Math.random()*90;
    p.style.setProperty('--dx',Math.cos(angle)*dist+'px');
    p.style.setProperty('--dy',Math.sin(angle)*dist+'px');
    p.style.setProperty('--dr',(Math.random()*360-180)+'deg');
    p.style.animationDuration=(0.55+Math.random()*0.4)+'s';
    document.body.appendChild(p);
    setTimeout(()=>p.remove(),1100);
  }
}

function showResult(){
  document.getElementById('questionCard').style.display='none';
  document.getElementById('numpadGrid').style.display='none';
  document.getElementById('hintPanel').style.display='none';
  document.getElementById('hintBtn').style.display='none';
  const pct=correct/TOTAL;
  let emoji,title,rank;
  if(pct===1.0){
    emoji='🏆'; title='ぜんもんせいかい！\nあおいくんは さいきょう！';
    rank='🥇 チャンピオン認定！\n🚀 のりものはかせ！';
  } else if(pct>=0.8){
    emoji='🌟'; title='すばらしい！\nあおいくんえらい！';
    rank='🥈 とても じょうず！\n✈️ もうすこしで かんぺき！';
  } else if(pct>=0.6){
    emoji='👍'; title='よくがんばった！\nあおいくん！';
    rank='🥉 がんばりました！\n🚂 もういちど チャレンジ！';
  } else {
    emoji='🚗'; title='もう いちど！\nあおいくん！';
    rank='💪 れんしゅうで つよくなろう！\n🌱 あおいくんなら できる！';
  }
  const prev=loadBest();
  saveBest(score);
  const isNew=score>prev;
  document.getElementById('resultBest').textContent = isNew
    ? `🎉 しんきろく ${score}てん！！`
    : `🏆 これまでのきろく ${prev}てん`;
  if(isNew) document.getElementById('resultBest').classList.add('result-new');
  else document.getElementById('resultBest').classList.remove('result-new');
  document.getElementById('resultEmoji').textContent=emoji;
  document.getElementById('resultTitle').textContent=title;
  document.getElementById('resultScore').textContent=`⭐ ${score}てん　✅ ${correct} / ${TOTAL}もん`;
  document.getElementById('resultRank').textContent=rank;
  document.getElementById('resultScreen').classList.add('show');
  if(pct>=0.6){
    for(let i=0;i<25;i++) setTimeout(()=>{
      spawnParticlesAt(Math.random()*window.innerWidth, Math.random()*window.innerHeight*0.75);
    },i*90);
  }
}

function restartGameFromResult(){
  document.getElementById('hintBtn').style.display='';
  restartGame();
}

function updateScoreUI(){
  document.getElementById('scoreDisplay').textContent=score;
  document.getElementById('correctDisplay').textContent=correct;
  document.getElementById('streakDisplay').textContent=streak;
}
function rand(mn,mx){ return Math.floor(Math.random()*(mx-mn+1))+mn; }

/* ===== 音声 ===== */
let audioCtx=null;
let musicOn=true;
let musicTimer=null;
let musicIdx=0;

function getCtx(){
  if(!audioCtx) audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended') audioCtx.resume();
  return audioCtx;
}

function playBoing(){
  if(!audioCtx && !musicOn) return;
  try{
    const ctx=getCtx();
    const osc=ctx.createOscillator();
    const gain=ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type='sine';
    osc.frequency.setValueAtTime(900,ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(350,ctx.currentTime+0.06);
    osc.frequency.exponentialRampToValueAtTime(560,ctx.currentTime+0.12);
    osc.frequency.exponentialRampToValueAtTime(480,ctx.currentTime+0.18);
    gain.gain.setValueAtTime(0.25,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.22);
    osc.start(); osc.stop(ctx.currentTime+0.22);
  }catch(e){}
}

function playCorrect(){
  try{
    const ctx=getCtx();
    [523,659,784,1047].forEach((f,i)=>{
      const osc=ctx.createOscillator(), gain=ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type='triangle'; osc.frequency.value=f;
      const t=ctx.currentTime+i*0.09;
      gain.gain.setValueAtTime(0.18,t);
      gain.gain.exponentialRampToValueAtTime(0.001,t+0.25);
      osc.start(t); osc.stop(t+0.25);
    });
  }catch(e){}
}

function playWrong(){
  try{
    const ctx=getCtx();
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type='sawtooth';
    osc.frequency.setValueAtTime(220,ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(100,ctx.currentTime+0.28);
    gain.gain.setValueAtTime(0.18,ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+0.3);
    osc.start(); osc.stop(ctx.currentTime+0.3);
  }catch(e){}
}

/* BGM - のりものアドベンチャーテーマ */
const N={
  C4:262,D4:294,E4:330,F4:349,G4:392,A4:440,B4:494,
  C5:523,D5:587,E5:659,F5:698,G5:784,A5:880,B5:988,C6:1047,
  R:0
};
const BT=0.18;
const BGM_NOTES=[
  [N.C5,BT],[N.E5,BT],[N.G5,BT],[N.A5,BT],
  [N.G5,BT],[N.E5,BT],[N.D5,BT],[N.C5,BT],
  [N.F5,BT],[N.A5,BT],[N.G5,BT],[N.F5,BT],
  [N.E5,BT],[N.D5,BT],[N.C5,BT*2],[N.R,BT*0.5],
  [N.G4,BT],[N.A4,BT],[N.C5,BT],[N.E5,BT],
  [N.D5,BT],[N.C5,BT],[N.A4,BT],[N.G4,BT],
  [N.C5,BT],[N.E5,BT],[N.G5,BT],[N.C6,BT],
  [N.A5,BT],[N.G5,BT],[N.C5,BT*2],[N.R,BT*0.5],
  [N.E5,BT],[N.G5,BT],[N.A5,BT],[N.G5,BT],
  [N.E5,BT],[N.D5,BT],[N.C5,BT],[N.D5,BT],
  [N.E5,BT],[N.F5,BT],[N.G5,BT],[N.A5,BT],
  [N.G5,BT*2],[N.R,BT],[N.R,BT],
  [N.F5,BT],[N.E5,BT],[N.D5,BT],[N.C5,BT],
  [N.G4,BT],[N.A4,BT],[N.G4,BT],[N.E4,BT],
  [N.C5,BT],[N.E5,BT],[N.G5,BT],[N.E5,BT],
  [N.C5,BT*2],[N.R,BT],[N.R,BT],
];

function scheduleMusicBatch(){
  if(!musicOn) return;
  try{
    const ctx=getCtx();
    let t=ctx.currentTime+0.05;
    const BATCH=10;
    let batchDur=0;
    for(let i=0;i<BATCH;i++){
      const [f,d]=BGM_NOTES[(musicIdx+i)%BGM_NOTES.length];
      if(f>0){
        const osc=ctx.createOscillator(), gain=ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.type='triangle'; osc.frequency.value=f;
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(0.07,t+0.015);
        gain.gain.setValueAtTime(0.07,t+d*0.65);
        gain.gain.linearRampToValueAtTime(0,t+d*0.92);
        osc.start(t); osc.stop(t+d);
      }
      t+=d; batchDur+=d;
    }
    musicIdx=(musicIdx+BATCH)%BGM_NOTES.length;
    musicTimer=setTimeout(scheduleMusicBatch,(batchDur-0.15)*1000);
  }catch(e){}
}

function toggleMusic(){
  musicOn=!musicOn;
  document.getElementById('musicBtn').textContent=musicOn?'🔊':'🔇';
  if(musicOn){
    clearTimeout(musicTimer);
    scheduleMusicBatch();
  } else {
    clearTimeout(musicTimer);
  }
}

/* ===== 起動 ===== */
(function init(){
  const best=loadBest();
  if(best>0){
    document.getElementById('introBest').textContent=`🏆 これまでのきろく ${best}てん`;
  }
})();

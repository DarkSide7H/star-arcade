import {arithmetic,balanceRound,bridgeRound,patternRound,placeStone,limits,list} from "./rules.js";
import {button,completion,feedback,modes,record,stats,tone} from "./ui.js";

function handle(root,callback) {
  root.onclick=event=>{
    const action=event.target.closest("button[data-action]")?.dataset.action;
    if(action) callback(action);
  };
}

export function mountMath({game,stage,tools,confirm,paused,best}) {
  const timed=game.id==="multiplication", train=game.id==="train";
  let difficulty=0, running=!timed, done=false, score=0, number=1, misses=0, streak=0, time=60;
  let round,picked,good,delay=0,hint=false,clock,progress;
  function newRound() {
    round=timed?arithmetic(difficulty):train?patternRound(difficulty,round?.kind):balanceRound(difficulty);
    delay=0;picked=undefined;hint=false;
  }
  const total=()=>limits[game.id]?.[difficulty];
  function starCount() {
    if(timed) return score>=20?3:score>=10?2:score>0?1:0;
    return score>=Math.ceil(total()*.8)?3:score>=Math.floor(total()/2)?2:score>0?1:0;
  }
  function finish() {
    running=false;done=true;record(game.id,difficulty,score,starCount());render();
  }
  function reset(run=!timed) {
    running=run;done=false;score=0;number=1;misses=0;streak=0;time=60;round=undefined;newRound();render();
  }
  function active() {return !done&&(timed?running:number>1||picked!==undefined)}
  function render() {
    const tally=timed?[["得分",score],["连对",streak],["答错",misses]]:
      [["进度",`${number} / ${total()}`],["得分",score],["最佳",best()]];
    tools.innerHTML=`<div class="tool-panel">${modes(difficulty,undefined,timed&&running)}
    ${stats(...tally)}
    ${timed?`<p class="clock-label">剩余 <strong id="clock">${Math.ceil(time)}</strong> 秒</p>
      <progress class="game-progress" aria-label="剩余时间" max="60" value="${time}"></progress>
      <p class="small">${["1～5 以内乘法","1～9 以内乘法","12 以内乘法与除法"][difficulty]}</p>`:
      `<progress class="game-progress" aria-label="本轮进度" max="${total()}" value="${done?total():number-1}"></progress>`}
    ${train&&running?`${button("hint",hint?"收起提示":"查看提示","quiet")}${hint?feedback(round.hint):""}`:""}</div>`;
    clock=tools.querySelector("#clock");
    progress=tools.querySelector("progress");
    if(done) {
      stage.innerHTML=completion(timed?`答对 ${score} 题，答错 ${misses} 题。`:`完成 ${total()} 题，答对 ${score} 题。`,starCount());
      return;
    }
    if(!running) {
      stage.innerHTML=`<div class="end-card"><strong class="big-icon">× ÷</strong><h2>乘除法挑战</h2><p>60 秒内尽量多答对。</p>${button("start","开始计时","primary")}</div>`;return;
    }
    const scene=timed?`<p class="question-label">算一算</p><h2 class="math-question">${round.text}</h2><p class="small">${round.explanation}</p>`:
      train?`<p class="question-label">${round.name}</p><div class="train">${[...round.sequence,picked!==undefined&&good?round.answer:"?"].map((value,i)=>`<span class="wagon wagon-${i}">${value}</span>`).join("")}</div><p class="small">观察前五节，把下一节接上。</p>`:
      `<p class="question-label">左右两边一样重</p><div class="scale${good&&picked!==undefined?" balanced":""}" aria-label="天平左盘 ${round.a} 与 ${round.b}，右盘 ${round.known} 与 ${picked??"未知砝码"}"><div class="scale-pans">
        <span><b>${round.a}</b><b>${round.b}</b></span><span><b>${round.known}</b><b class="unknown">${picked??"?"}</b></span></div><div class="scale-beam"></div><div class="scale-base"></div></div><p class="small">${round.a} + ${round.b} = ${round.known} + ?</p>`;
    stage.innerHTML=`<div class="quiz-body">${scene}<div class="answers">${round.options.map((value,index)=>{
      const mark=picked===undefined?"":value===round.answer?" correct":value===picked?" incorrect":"";
      return button("pick:"+index,value,"answer"+mark,picked!==undefined);
    }).join("")}</div>
    ${picked!==undefined?feedback(good?"答对啦！":`正确答案是 ${round.answer}。`,good):""}</div>`;
  }
  function action(value) {
    if(paused()) return;
    const [type,arg]=value.split(":");
    if(type==="restart"||type==="start") reset(type==="start");
    if(type==="hint") {hint=!hint;render()}
    if(type==="mode" && Number(arg)!==difficulty && !(timed&&running)) {
      const change=()=>{difficulty=Number(arg);reset()};
      if(active()) confirm("切换难度会清空本轮成绩。",change); else change();
    }
    if(type==="pick"&&running&&!done&&picked===undefined) {
      picked=round.options[Number(arg)];
      good=picked===round.answer;
      if(good) {score++;streak++} else {misses++;streak=0}
      tone(good);delay=good?.8:1.5;render();
    }
  }
  handle(stage,action);handle(tools,action);reset();
  return {active,tick(delta) {
    if(!running||done) return;
    if(timed) {
      const shown=Math.ceil(time);
      time=Math.max(0,time-delta);
      if(time<=0){finish();return}
      if(Math.ceil(time)!==shown&&clock) {clock.textContent=Math.ceil(time);progress.value=time}
    }
    if(delay<=0) return;
    delay-=delta;
    if(delay>0) return;
    if(!timed&&number>=total()) finish();
    else {number++;newRound();render()}
  }};
}

function dots(value) {
  return `<span class="plank-dots" aria-hidden="true">${"<i></i>".repeat(value)}</span>`;
}

export function mountBridge({game,stage,tools,confirm,paused,best}) {
  let difficulty=0, number=1, score=0, round, selection=[], success=null, done=false, crossing=0;
  let drag,ghost,suppressedStone=-1,ignoreClickUntil=0;
  const settleSeconds=2.4, travelSeconds=1.4;
  const crossPosition=()=>Math.min(1,(settleSeconds-crossing)/travelSeconds);
  const total=()=>limits.bridge[difficulty];
  const sum=()=>selection.reduce((value,index)=>value+round.stones[index],0);
  const active=()=>!done&&(number>1||selection.length>0||success!==null);
  function resetRound() {round=bridgeRound(difficulty);selection=[];success=null;crossing=0}
  function reset() {number=1;score=0;done=false;resetRound();render()}
  function render() {
    const current=sum();
    const difference=round.target-current;
    tools.innerHTML=`<div class="tool-panel">${modes(difficulty)}${stats(["进度",`${number} / ${total()}`],["已搭好",score],["最佳",best()])}<progress class="game-progress" aria-label="过桥进度" max="${total()}" value="${score}"></progress></div>
      ${!done?`<div class="tool-panel"><h2>挑选桥板</h2><div class="plank-list">${round.stones.map((n,i)=>
        `<button type="button" data-action="stone:${i}" data-stone="${i}" class="plank" aria-pressed="${selection.includes(i)}"${success===true?" disabled":""}><strong>${n}</strong>${dots(n)}</button>`).join("")}</div></div>`:""}`;
    if(done) {stage.innerHTML=completion(`小狐狸顺利过了 ${score} 座桥。`,3);return}
    stage.innerHTML=`<div class="bridge-world">
      <div class="target-flag"><span>目标</span><strong>${round.target}</strong></div>
      <div class="river"></div><div class="bank left-bank"></div><div class="bank right-bank"></div>
      <div class="bridge-trees" aria-hidden="true">🌲</div><div class="bridge-camp" aria-hidden="true">⛺</div>
      <div class="bridge-deck" aria-label="木桥">${list(round.count,i=>{
        const value=round.stones[selection[i]];
        return `<button type="button" class="bridge-slot${value?" filled":""}" data-action="remove:${i}" data-slot="${i}" aria-label="${value?`取回数字 ${value} 的桥板`:`桥板空位 ${i+1}`}"${success===true?" disabled":""}>${value??"＋"}</button>`;
      }).join("")}</div><span class="bridge-fox" aria-hidden="true" style="--cross:${success===true?crossPosition():0}">🦊</span></div>
      <div class="bridge-brief">${feedback(success===true?(crossing>0?"桥搭好啦，小狐狸正在过河。":"小狐狸已经到了对岸。"):
        `当前合计 ${current} · ${difference>0?`还差 ${difference}`:difference<0?`多了 ${-difference}`:"正好等于目标"}`,success)}
      ${button("send",success===true?(number===total()?"完成本轮":"下一座桥"):"送狐狸过河","primary",crossing>0||selection.length!==round.count)}</div>`;
  }
  function place(index,slot) {
    if(success===true||done||paused()) return;
    selection=placeStone(round,selection,index,slot);success=null;render();
  }
  function action(value) {
    if(paused()) return;
    const [type,arg]=value.split(":");
    if(type==="restart") reset();
    if(type==="stone"&&success!==true&&(Number(arg)!==suppressedStone||performance.now()>=ignoreClickUntil)) {
      const index=Number(arg), slot=selection.indexOf(index);
      if(slot>=0) {selection.splice(slot,1);success=null;render()} else place(index);
    }
    if(type==="remove"&&success!==true&&selection[Number(arg)]!==undefined) {
      selection.splice(Number(arg),1);success=null;render();
    }
    if(type==="mode"&&Number(arg)!==difficulty) {
      const change=()=>{difficulty=Number(arg);reset()};
      if(active()) confirm("切换难度会清空当前过桥进度。",change);else change();
    }
    if(type!=="send"||crossing>0||selection.length!==round.count) return;
    if(success===true) {
      if(number===total()) {done=true;record(game.id,difficulty,score,3)}
      else {number++;resetRound()}
    } else {
      success=sum()===round.target;tone(success);
      if(success){score++;crossing=settleSeconds}
    }
    render();
  }
  handle(stage,action);handle(tools,action);
  function moveGhost(event) {
    if(!drag||drag.pointer!==event.pointerId)return;
    if(!ghost&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>12) {
      ghost=document.createElement("div");ghost.className="drag-plank";ghost.textContent=round.stones[drag.index];
      document.body.append(ghost);
    }
    if(ghost) {ghost.style.left=event.clientX+"px";ghost.style.top=event.clientY+"px"}
  }
  function clearDrag() {ghost?.remove();ghost=null;drag=null}
  tools.onpointerdown=event=>{
    const source=event.target.closest("[data-stone]");
    if(!source||source.disabled||source.getAttribute("aria-pressed")==="true"||event.button!==0||paused())return;
    drag={pointer:event.pointerId,index:Number(source.dataset.stone),x:event.clientX,y:event.clientY};
    source.setPointerCapture(event.pointerId);
  };
  tools.onpointermove=moveGhost;
  tools.onpointercancel=clearDrag;
  tools.onpointerup=event=>{
    if(!drag||drag.pointer!==event.pointerId)return;
    if(ghost) {
      suppressedStone=drag.index;ignoreClickUntil=performance.now()+280;
      const deck=stage.querySelector(".bridge-deck");
      const world=stage.querySelector(".bridge-world").getBoundingClientRect();
      const rect=deck.getBoundingClientRect();
      const y=rect.top+rect.height/2;
      const inside=event.clientX>=world.left+world.width*.12-12&&event.clientX<=world.right-world.width*.12+12&&
        Math.abs(event.clientY-y)<=Math.max(38,world.height*.24)+12;
      if(inside) {
        const targets=[...deck.querySelectorAll("[data-slot]")];
        const nearest=targets.reduce((best,slot)=>{
          const center=slot.getBoundingClientRect();
          const distance=Math.abs(event.clientX-(center.left+center.width/2));
          return distance<best.distance?{slot,distance}:best;
        },{distance:Infinity});
        if(nearest.slot) place(drag.index,Number(nearest.slot.dataset.slot));
      }
    }
    clearDrag();
  };
  reset();
  return {active,dispose:clearDrag,suspend:clearDrag,tick(delta){
    if(crossing<=0)return;
    crossing=Math.max(0,crossing-delta);
    stage.querySelector(".bridge-fox")?.style.setProperty("--cross",crossPosition());
    if(crossing===0)render();
  }};
}

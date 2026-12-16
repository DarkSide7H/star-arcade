import {difficultyNames,fireflySequence,list,memoryDeck,memoryModes,pi,piLengths} from "./rules.js";
import {button,completion,feedback,modes,record,stats,tone} from "./ui.js";

function bind(stage,tools,paused,handler) {
  const click=event=>{
    const action=event.target.closest("button[data-action]")?.dataset.action;
    if(action&&!paused()) handler(...action.split(":"));
  };
  stage.onclick=tools.onclick=click;
}

export function mountMemory({game,stage,tools,confirm,paused}) {
  let mode=0, cards, open, moves, pairs, clock, lock, elapsed, done, started, note, good;
  const target=()=>mode%2?8:6;
  const active=()=>started&&!done;
  const stars=()=>moves<=target()*2?3:moves<=target()*3?2:1;
  function reset() {
    cards=memoryDeck(mode);open=[];moves=0;pairs=0;lock=0;elapsed=0;done=false;started=false;
    note=mode<2?"找出一对相同的动物。":"把算式和它的答案配成一对。";good=null;render();
  }
  function render() {
    tools.innerHTML=`<div class="tool-panel"><h2>翻牌模式</h2>${modes(mode,memoryModes)}
      ${stats(["配对",`${pairs} / ${target()}`],["尝试",moves],["用时",`<span id="memory-time">${Math.floor(elapsed)}</span> 秒`])}
      ${button("restart","重新洗牌","quiet")}</div>${feedback(note,good)}`;
    clock=tools.querySelector("#memory-time");
    if(done) {stage.innerHTML=completion(`用 ${moves} 次尝试找齐 ${pairs} 对，用时 ${Math.floor(elapsed)} 秒。`,stars());return}
    stage.innerHTML=`<div class="memory-board">${cards.map((card,i)=>{
      const revealed=card.matched||open.includes(i);
      return `<button type="button" data-action="flip:${i}" class="memory-card${revealed?" turned":""}${card.matched?" matched":""}"
        aria-label="${revealed?card.label:`第 ${i+1} 张卡片`}"${card.matched||lock>0?" disabled":""}>${revealed?card.label:"✦"}</button>`;
    }).join("")}</div>`;
  }
  bind(stage,tools,paused,(type,arg)=>{
    if(type==="mode"&&Number(arg)===mode)return;
    if(type==="mode"||type==="restart") {
      const change=()=>{if(type==="mode")mode=Number(arg);reset()};
      if(active())confirm(type==="mode"?"切换模式会清空本轮进度。":"重新洗牌会清空本轮进度。",change);else change();
      return;
    }
    const i=Number(arg);
    if(type!=="flip"||done||lock>0||open.includes(i)||cards[i].matched)return;
    started=true;open.push(i);
    if(open.length===2) {
      moves++;
      const [a,b]=open.map(index=>cards[index]);
      good=a.pair===b.pair;tone(good);lock=good?.35:1;
      if(good) {a.matched=b.matched=true;pairs++}
      note=good?"找到一对啦！":"记住位置，再翻两张试试。";
      if(pairs===target()) {done=true;record(game.id,mode,Math.max(1,target()*20-moves),stars())}
    }
    render();
  });
  reset();
  return {active,tick(delta) {
    if(!active())return;
    const previous=Math.floor(elapsed);
    elapsed+=delta;if(Math.floor(elapsed)!==previous)clock.textContent=Math.floor(elapsed);
    if(lock>0) {
      lock=Math.max(0,lock-delta);
      if(lock===0) {open=[];render()}
    }
  }};
}

export function mountPi({game,stage,tools,confirm,paused}) {
  let difficulty=0, phase="preview", digits="", correct=false;
  const length=()=>piLengths[difficulty], target=()=>pi.slice(0,length());
  const active=()=>phase==="input"&&digits.length>0;
  function reset(){phase="preview";digits="";correct=false;render()}
  function render() {
    tools.innerHTML=`<div class="tool-panel"><h2>记忆位数</h2>
      ${modes(difficulty,difficultyNames.map((_,i)=>`${piLengths[i]} 位`))}
      ${stats(["目标",length()],["已填写",digits.length])}
      ${phase!=="preview"?button("restart","重新记忆","quiet"):""}</div>`;
    const shown=phase==="preview"?target():digits.padEnd(length(),"·");
    const cells=`<div class="pi-digits" aria-label="${phase==="preview"?"待记忆数字":"填写的数字"}">${[...shown].map((n,i)=>`<span class="${phase==="input"&&i===digits.length?" next-digit":phase!=="checked"?"":n===target()[i]?" correct":" incorrect"}">${n}</span>`).join("")}</div>`;
    const controls=phase==="preview"?button("hide","记好了，开始填写","primary"):
      phase==="input"?`<div class="keypad">${[1,2,3,4,5,6,7,8,9,"退格",0,"清空"].map(n=>
        button(n==="退格"?"delete":n==="清空"?"clear":"digit:"+n,n,"key",typeof n==="number"&&digits.length>=length())).join("")}</div>
        ${button("check","检查答案","primary",digits.length!==length())}`:
      `${feedback(correct?"全部记对啦！":`正确序列是 3.${target()}，再试一次吧。`,correct)}${button("restart","再练一次","primary")}`;
    stage.innerHTML=`<div class="pi-area"><p class="question-label">${phase==="preview"?"先把这些数字记在心里":phase==="input"?"填写圆周率的小数位":"核对你记住的数字"}</p><h2 class="pi-prefix">π = 3.</h2>${cells}${controls}</div>`;
  }
  function action(type,arg) {
    if(type==="mode"&&Number(arg)!==difficulty) {
      const change=()=>{difficulty=Number(arg);reset()};
      if(active())confirm("切换位数会清空本轮输入。",change);else change();
      return;
    }
    if(type==="restart") {
      if(active()&&digits.length)confirm("重新记忆会清空本轮输入。",reset);else reset();
      return;
    }
    if(type==="hide"&&phase==="preview") {phase="input";render();return}
    if(phase!=="input")return;
    if(type==="digit"&&digits.length<length())digits+=arg;
    if(type==="delete")digits=digits.slice(0,-1);
    if(type==="clear")digits="";
    if(type==="check"&&digits.length===length()) {
      phase="checked";correct=digits===target();tone(correct);
      record(game.id,difficulty,[...digits].filter((n,i)=>n===target()[i]).length,correct?3:1);
    }
    render();
  }
  bind(stage,tools,paused,action);
  const keys=event=>{
    if(paused()||phase!=="input"||event.altKey||event.metaKey||event.ctrlKey)return;
    if(/^\d$/.test(event.key)){event.preventDefault();action("digit",event.key)}
    if(event.key==="Backspace"){event.preventDefault();action("delete")}
  };
  document.addEventListener("keydown",keys);reset();
  return {active,dispose:()=>document.removeEventListener("keydown",keys)};
}

export function mountFirefly({game,stage,tools,confirm,paused}) {
  let difficulty=0, level=1, sequence, phase, seconds, showIndex, inputIndex, lit, good, glow=0;
  const pace=()=>[.9,.72,.58][difficulty];
  const active=()=>phase!=="ready"&&!(phase==="result"&&good);
  const watching=()=>phase==="countdown"||phase==="watch";
  function resetLevel() {
    sequence=fireflySequence(difficulty,level);phase="ready";lit=null;good=null;render();
  }
  function playback() {phase="countdown";seconds=3;lit=null;showIndex=0;inputIndex=0;glow=0;render()}
  function render() {
    const message=phase==="ready"?"准备点亮小森林":phase==="countdown"?"记住顺序":
      phase==="watch"?"仔细看光点的顺序":phase==="input"?"轮到你了，按顺序点":good?
      (level===15?"这一档的 15 关都完成了！":"顺序全部记对啦！"):"差一点点，再看一次。";
    tools.innerHTML=`<div class="tool-panel">${modes(difficulty,undefined,watching())}
      ${stats(["关卡",`${level} / 15`],["光点",sequence.length],["进度",phase==="input"?`${inputIndex} / ${sequence.length}`:phase==="watch"?`观看 ${showIndex+1} / ${sequence.length}`:"—"])}
      ${phase==="ready"?button("play","开始播放","primary"):phase==="result"&&good?
        button(level===15?"again":"next",level===15?"从第一关再练":"下一关","primary"):""}
      ${phase==="input"?button("play","重播本关","quiet"):phase==="result"&&!good?button("play","再看一次","primary"):""}</div>`;
    stage.innerHTML=`<div class="firefly-world">
      <p class="firefly-message" role="status">${message}</p>
      <div class="firefly-grid">${list(9,i=>`<button type="button" class="firefly${lit===i?" lit":""}" data-action="light:${i}" aria-label="光点 ${i+1}"${phase==="input"?"":" disabled"}>✧</button>`).join("")}</div>
      ${phase==="countdown"?`<strong class="firefly-count" id="firefly-count">${Math.ceil(seconds)}</strong>`:""}
    </div>`;
  }
  bind(stage,tools,paused,(type,arg)=>{
    if(type==="mode"&&Number(arg)!==difficulty&&!watching()) {
      const change=()=>{difficulty=Number(arg);level=1;resetLevel()};
      if(phase==="input"||level>1)confirm("切换难度会回到第一关。",change);else change();
    }
    if(type==="play"&&!watching())playback();
    if((type==="next"||type==="again")&&phase==="result"&&good) {
      level=level===15?1:level+1;
      sequence=fireflySequence(difficulty,level);
      playback();
    }
    if(type!=="light"||phase!=="input")return;
    const index=Number(arg);
    if(index!==sequence[inputIndex]) {good=false;phase="result";lit=null;tone(false);render();return}
    lit=index;glow=.25;inputIndex++;
    if(inputIndex===sequence.length) {
      good=true;phase="result";tone(true);
      record(game.id,difficulty,level,level>=11?3:level>=6?2:1);
    }
    render();
  });
  resetLevel();
  return {active,tick(delta) {
    if(glow>0) {
      glow=Math.max(0,glow-delta);
      if(glow===0){lit=null;render()}
    }
    if(phase!=="countdown"&&phase!=="watch")return;
    const previous=Math.ceil(seconds);seconds-=delta;
    if(seconds>0) {
      if(phase==="countdown"&&previous!==Math.ceil(seconds))stage.querySelector("#firefly-count").textContent=Math.ceil(seconds);
      return;
    }
    if(phase==="countdown"){phase="watch";lit=sequence[0];seconds=pace()}
    else if(lit!==null){lit=null;seconds=.22}
    else if(++showIndex===sequence.length) {phase="input";inputIndex=0}
    else {lit=sequence[showIndex];seconds=pace()}
    render();
  }};
}

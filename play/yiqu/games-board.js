import {between,equal,inside,makeMaze,move,routeLevel,routePath,snakeState,snakeStep,snakeTurn,swipe} from "./rules.js";
import {arrows,button,feedback,modes,record,stats,tone} from "./ui.js";

const SIZE=620;
const SNAKE_STEP_SECONDS=[.72,.38,.28];
const SNAKE_OPENING_SECONDS=[1.10,.38,.28];
const KEY_DIRECTIONS={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"};
function createBoard(stage,label) {
  stage.innerHTML=`<div class="board-panel"><p id="board-question" class="board-question" hidden></p><div class="board-wrap">
    <canvas id="board" width="${SIZE}" height="${SIZE}" tabindex="0" role="img" aria-label="${label}"></canvas>
    <div class="board-overlay" id="board-overlay" hidden></div></div></div>`;
  return {canvas:stage.querySelector("canvas"), description:stage.querySelector("#board-question"),
    overlay:stage.querySelector("#board-overlay")};
}
function clickActions(stage,tools,paused,callback) {
  const handler=event=>{
    const action=event.target.closest("button[data-action]")?.dataset.action;
    if(action&&!paused())callback(...action.split(":"));
  };
  stage.onclick=tools.onclick=handler;
}
function toolContent(tools,content) {
  const opened=tools.querySelector(".directions")?.open;
  tools.innerHTML=content;
  if(opened&&tools.querySelector(".directions"))tools.querySelector(".directions").open=true;
}
function bindKeyboard(canvas,canMove,direction) {
  canvas.addEventListener("keydown",event=>{
    const moveDirection=KEY_DIRECTIONS[event.key];
    if(canMove()&&moveDirection) {event.preventDefault();direction(moveDirection)}
  });
}
function touchBoard(canvas,canMove,callbacks) {
  let id, origin, active=false;
  const point=event=>{
    const rect=canvas.getBoundingClientRect();
    return [(event.clientX-rect.left)/rect.width,(event.clientY-rect.top)/rect.height];
  };
  canvas.onpointerdown=event=>{
    if(id!==undefined||event.button!==0||!canMove())return;
    id=event.pointerId;origin=[event.clientX,event.clientY];active=false;
    canvas.setPointerCapture(id);callbacks.start?.(point(event));
  };
  function movePointer(event) {
    if(event.pointerId!==id||!canMove())return;
    callbacks.trace?.(point(event));
    const direction=swipe(event.clientX-origin[0],event.clientY-origin[1]);
    if(direction&&callbacks.swipe) {
      origin=[event.clientX,event.clientY];active=true;callbacks.swipe(direction);
    }
  }
  function end(event,cancelled=false) {
    if(event.pointerId!==id)return;
    if(!cancelled)movePointer(event);
    if(!cancelled&&!active&&canMove()&&Math.max(Math.abs(event.clientX-origin[0]),Math.abs(event.clientY-origin[1]))<12) callbacks.tap?.(point(event));
    callbacks.end?.();id=undefined;
  }
  canvas.onpointermove=movePointer;
  canvas.onpointerup=event=>end(event);
  canvas.onpointercancel=event=>end(event,true);
  canvas.onlostpointercapture=event=>end(event,true);
  return ()=>{
    if(id!==undefined&&canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    callbacks.end?.();id=undefined;
  };
}
function cellBox(ctx,size,[x,y],color,inset=0,radius=0) {
  const width=SIZE/size;
  ctx.fillStyle=color;
  ctx.beginPath();ctx.roundRect(x*width+inset,y*width+inset,width-2*inset,width-2*inset,radius);ctx.fill();
}
function cellText(ctx,size,[x,y],text,color="#264d42",scale=.54) {
  const width=SIZE/size;
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=color;
  ctx.font=`800 ${width*scale}px system-ui, sans-serif`;
  ctx.fillText(text,(x+.5)*width,(y+.51)*width);
}
function cellPath(ctx,size,path,color,scale=.22) {
  if(!path.length)return;
  const width=SIZE/size;
  ctx.strokeStyle=color;ctx.lineWidth=width*scale;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();
  for(const [i,[x,y]] of path.entries()) {
    if(i)ctx.lineTo((x+.5)*width,(y+.5)*width);
    else ctx.moveTo((x+.5)*width,(y+.5)*width);
  }
  ctx.stroke();
}

export function mountSnake({game,stage,tools,paused,best}) {
  const {canvas,description,overlay}=createBoard(stage,"贪吃蛇棋盘，滑动或使用方向键");
  const ctx=canvas.getContext("2d");
  let difficulty=0, state, running=false, elapsed=0, firstStep=true, good=null;
  const active=()=>running&&!state.over;
  const canMove=()=>active()&&!paused();
  const turn=direction=>{if(canMove()&&direction in KEY_LOOKUP)snakeTurn(state,direction)};
  function reset(start=false) {state=snakeState(difficulty);running=start;elapsed=0;firstStep=true;good=null;render()}
  function drawBoard() {
    const [x,y]=state.body[0];
    const names={up:"向上",left:"向左",down:"向下",right:"向右"};
    canvas.setAttribute("aria-label",`贪吃蛇棋盘。蛇头在第 ${y+1} 行第 ${x+1} 列，朝${names[state.direction]}。`);
    const grid=SIZE/10;
    ctx.fillStyle="#e3eccc";
    ctx.fillRect(0,0,SIZE,SIZE);
    ctx.strokeStyle="#3e855133";
    ctx.lineWidth=1;
    for(let i=1;i<10;i++) {
      ctx.beginPath();ctx.moveTo(i*grid,0);ctx.lineTo(i*grid,SIZE);
      ctx.moveTo(0,i*grid);ctx.lineTo(SIZE,i*grid);ctx.stroke();
    }
    for(const food of state.foods) {
      cellBox(ctx,10,food.cell,"#f0c86e",5,26);cellText(ctx,10,food.cell,food.value,"#503e24",.50);
    }
    for(let i=state.body.length-1;i>=0;i--) {
      const part=state.body[i];
      cellBox(ctx,10,part,i===0?"#2f8062":i%2?"#679968":"#80ab72",3,14);
      if(i===0) {
        const [px,py]=part, [dx,dy]=move([0,0],state.direction);
        for(const offset of [-.16,.16]) {
          ctx.fillStyle="#fffdf1";ctx.beginPath();
          ctx.arc((px+.5+dx*.18+Math.abs(dy)*offset)*grid,(py+.5+dy*.18+Math.abs(dx)*offset)*grid,grid*.056,0,Math.PI*2);
          ctx.fill();
        }
      }
    }
  }
  function render() {
    description.hidden=false;description.textContent=state.question.text;
    drawBoard();
    overlay.hidden=active();
    overlay.innerHTML=active()?"":`<div><span aria-hidden="true" class="big-icon">🐍</span><h2>${state.over?"小蛇休息一下":"手指一划，小蛇出发"}</h2>
      <p>${state.over?`本轮吃到 ${state.score} 个正确答案。`:"在棋盘上滑动，吃到正确的答案。"} </p>
      ${button("start",state.over?"再玩一次":"开始游戏","primary")}</div>`;
    toolContent(tools,`<div class="tool-panel">${modes(difficulty,undefined,active())}
      ${stats(["得分",state.score],["最佳",Math.max(best(),state.score)],["连对",state.streak])}
      <p class="hearts" aria-label="剩余 ${state.hearts} 颗爱心">${"♥".repeat(state.hearts)}${"♡".repeat(3-state.hearts)}</p>
      <p class="small">${["10 以内 · 慢速","20 以内 · 标准","100 以内 · 快速"][difficulty]}<br>连对 10 题恢复一颗爱心</p>
      ${arrows()}</div>${feedback(state.message,good)}`);
  }
  clickActions(stage,tools,paused,(type,value)=>{
    if(type==="start"){reset(true);canvas.focus({preventScroll:true})}
    if(type==="mode"&&!active()) {difficulty=Number(value);reset()}
    if(type==="move")turn(value);
  });
  bindKeyboard(canvas,canMove,turn);
  const cancelGesture=touchBoard(canvas,canMove,{swipe:turn});
  reset();
  return {active,suspend(){elapsed=0;cancelGesture()},tick(delta) {
    if(!active())return;
    const interval=(firstStep?SNAKE_OPENING_SECONDS:SNAKE_STEP_SECONDS)[difficulty];
    elapsed+=delta;
    if(elapsed<interval)return;
    elapsed-=interval;firstStep=false;
    const ate=snakeStep(state);
    if(ate!==null){good=ate;tone(ate)}
    if(state.over)record(game.id,difficulty,state.score,state.score>=10?3:state.score>=5?2:state.score>0?1:0);
    if(ate!==null||state.over) render(); else drawBoard();
  }};
}
const KEY_LOOKUP={up:true,left:true,down:true,right:true};

export function mountMaze({game,stage,tools,confirm,paused}) {
  const {canvas}=createBoard(stage,"迷宫棋盘，滑动或点相邻通道格");
  const ctx=canvas.getContext("2d");
  let difficulty=0, level=1, maze, player, trail, done, note;
  const active=()=>!done&&trail.length>1, canMove=()=>!done&&!paused();
  const newBoard=()=>{
    maze=makeMaze([11,15,19][difficulty]);player=maze.start;trail=[player];done=false;
    note="滑动棋盘，或点相邻的通道格。";render();
  };
  function advance(direction) {
    if(!canMove()||!KEY_LOOKUP[direction])return;
    const next=move(player,direction);
    if(!maze.open(next)) {note="这里是树篱，试试其他方向。";tone(false);render();return}
    player=next;trail.push(player);note="沿着金色小路，寻找终点。";
    if(equal(player,maze.goal)) {
      done=true;tone(true);
      const extra=trail.length-1-maze.shortest;
      record(game.id,difficulty,Math.max(1,100-extra),extra===0?3:extra<=10?2:1);
      note=extra===0?"你找到了最短路线！":`成功到达，比最短路线多走 ${extra} 步。`;
    }
    render();
  }
  function render() {
    const size=maze.size;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)cellBox(ctx,size,[x,y],
      maze.cells[y][x]?"#f4f0d9":(x+y)%2?"#315b4b":"#396951");
    cellPath(ctx,size,trail,"#d5a54c");
    cellText(ctx,size,maze.goal,"🏁");
    cellText(ctx,size,player,"🦊","#4b3128",.77);
    canvas.setAttribute("aria-label",`迷宫棋盘。第 ${player[1]+1} 行第 ${player[0]+1} 列，已走 ${trail.length-1} 步。`);
    toolContent(tools,`<div class="tool-panel">${modes(difficulty)}
      ${stats(["关卡",level],["已走",trail.length-1],["最短",maze.shortest])}
      ${done?button("next","下一关","primary"):arrows()+button("origin","回到起点","quiet")}
      ${button("restart","换一张迷宫","quiet")}</div>${feedback(note,done?true:null)}`);
  }
  clickActions(stage,tools,paused,(type,value)=>{
    if(type==="mode"&&Number(value)!==difficulty) {
      const change=()=>{difficulty=Number(value);level=1;newBoard()};
      if(active())confirm("切换难度会重置当前迷宫。",change);else change();
    }
    if(type==="next"&&done){level++;newBoard()}
    if(type==="origin"&&canMove()){player=maze.start;trail=[player];note="换个思路，再出发！";render()}
    if(type==="restart"){if(active())confirm("更换地图会清空本关路线。",newBoard);else newBoard()}
    if(type==="move")advance(value);
  });
  bindKeyboard(canvas,canMove,advance);
  const cancelGesture=touchBoard(canvas,canMove,{swipe:advance,tap:point=>{
    const tile=point.map(n=>Math.floor(n*maze.size));
    const direction=between(player,tile);
    if(direction)advance(direction);
  }});
  newBoard();
  return {active,suspend:cancelGesture};
}

export function mountRoute({game,stage,tools,confirm,paused}) {
  const {canvas}=createBoard(stage,"狸狸寻路棋盘，从狐狸或路线末尾划线");
  const ctx=canvas.getContext("2d");
  let difficulty=0, level=0, world, commands, fox, collected, executing, done, index, timer, note, drawing=false;
  const active=()=>!done&&(commands.length>0||executing);
  const canDraw=()=>!paused()&&!done&&!executing;
  const points=()=>routePath(world.start,commands);
  function resetPosition() {fox=world.start;collected=new Set();index=0;done=false}
  function reset() {
    world=routeLevel(difficulty,level);commands=[];executing=false;timer=0;drawing=false;
    resetPosition();note="从狐狸或路线末尾开始画。";render();
  }
  function extend(to) {
    if(!canDraw()||!inside(to,6))return;
    let end=points().at(-1);
    if(end[0]!==to[0]&&end[1]!==to[1])return;
    let count=0;
    while(!equal(end,to)&&commands.length<18) {
      const direction=swipe((to[0]-end[0])*16,(to[1]-end[1])*16);
      const next=move(end,direction);
      if(!world.open(next))break;
      commands.push(direction);end=next;count++;
    }
    if(count) {resetPosition();note="路线编排中，可以撤销或执行。";render()}
  }
  function append(direction) {
    if(!canDraw()||!KEY_LOOKUP[direction])return;
    const tile=move(points().at(-1),direction);
    if(commands.length===18||!world.open(tile)) {
      note=commands.length===18?"最多编排 18 步。":"前面有树篱或边界。";render();return;
    }
    extend(tile);
  }
  function render() {
    for(let y=0;y<6;y++)for(let x=0;x<6;x++) {
      cellBox(ctx,6,[x,y],(x+y)%2?"#dce9be":"#eef1db",2,12);
    }
    for(const tile of world.obstacles) {cellBox(ctx,6,tile,"#397351",2,12);cellText(ctx,6,tile,"🌲")}
    const path=points();
    const unit=SIZE/6;
    ctx.setLineDash([8,10]);
    cellPath(ctx,6,path,executing?"#c5a95e":"#daae50",.07);
    ctx.setLineDash([]);
    if(!executing&&!done&&commands.length) {
      const [x,y]=path.at(-1);
      ctx.strokeStyle="#bf8150";ctx.lineWidth=4;
      ctx.beginPath();ctx.arc((x+.5)*unit,(y+.5)*unit,unit*.30,0,Math.PI*2);ctx.stroke();
    }
    canvas.setAttribute("aria-label",`狸狸寻路棋盘，已画 ${commands.length} 步。狐狸在第 ${fox[1]+1} 行第 ${fox[0]+1} 列。`);
    for(const tile of world.nuts)if(!collected.has(String(tile)))cellText(ctx,6,tile,"🌰");
    cellText(ctx,6,world.goal,"⛺");
    cellText(ctx,6,fox,"🦊","#4b3128",.68);
    toolContent(tools,`<div class="tool-panel">${modes(difficulty,undefined,executing)}
      ${stats(["地图",`${level+1} / 4`],["路线",`${commands.length} / 18`],["松果",`${collected.size} / ${world.nuts.length}`])}
      ${done?button("next",level===3?"从第一张再练":"下一张地图","primary"):
        `<div class="actions">${button("run","执行路线","primary",!commands.length||executing)}${button("undo","撤销","quiet",!commands.length||executing)}${button("clear","清空","quiet",!commands.length||executing)}</div>${arrows()}`}
      </div>${feedback(note,done?true:null)}`);
  }
  clickActions(stage,tools,paused,(type,value)=>{
    if(type==="mode"&&Number(value)!==difficulty&&!executing) {
      const change=()=>{difficulty=Number(value);level=0;reset()};
      if(active())confirm("切换难度会清空当前路线。",change);else change();
    }
    if(type==="move")append(value);
    if(type==="run"&&commands.length&&canDraw()) {resetPosition();executing=true;timer=.3;note="小狐狸正在按你的指令出发。";render()}
    if(type==="undo"&&canDraw()){commands.pop();resetPosition();render()}
    if(type==="clear"&&canDraw()){commands=[];resetPosition();note="可以重新画路线。";render()}
    if(type==="next"&&done){level=(level+1)%4;reset()}
  });
  bindKeyboard(canvas,canDraw,append);
  const cancelGesture=touchBoard(canvas,canDraw,{start:point=>{
    const tile=point.map(n=>Math.floor(n*6));
    if(equal(tile,world.start)) {commands=[];resetPosition();render();drawing=true}
    else if(equal(tile,points().at(-1)))drawing=true;
    else if(between(points().at(-1),tile))extend(tile);
  },trace:point=>{if(drawing)extend(point.map(n=>Math.floor(n*6)))},end:()=>{drawing=false}});
  reset();
  return {active,suspend:cancelGesture,tick(delta){
    if(!executing)return;
    timer-=delta;if(timer>0)return;
    timer=.3;
    fox=move(fox,commands[index++]);
    if(world.nuts.some(tile=>equal(tile,fox)))collected.add(String(fox));
    if(index===commands.length) {
      executing=false;done=equal(fox,world.goal)&&collected.size===world.nuts.length;
      tone(done);
      if(done){note="路线成功，所有松果都带回了营地！";record(game.id,difficulty,Math.max(1,30-commands.length),3)}
      else note="还没收齐松果或到达营地，调整路线再执行。";
    }
    render();
  }};
}

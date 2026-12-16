export const difficultyNames = ["入门", "进阶", "挑战"];
export const limits = {bridge:[8,10,12], balance:[8,10,12], train:[10,12,15]};
export const directions = {up:[0,-1], left:[-1,0], down:[0,1], right:[1,0]};
export const opposites = {up:"down", down:"up", left:"right", right:"left"};
export const rand = (low, high) => low + Math.floor(Math.random() * (high-low+1));
export const list = (count, fn) => Array.from({length:count}, (_, index) => fn(index));
export const move = (point, direction, steps=1) => point.map((value,index) => value+directions[direction][index]*steps);
export const equal = (a,b) => a[0]===b[0] && a[1]===b[1];
export const inside = (p,size) => p.every(v=>v>=0 && v<size);
export const between = (a,b) => Object.keys(directions).find(direction=>equal(move(a,direction),b));
export const swipe = (dx,dy) => Math.max(Math.abs(dx),Math.abs(dy))<16 ? null :
  Math.abs(dx)>Math.abs(dy) ? (dx>0?"right":"left") : (dy>0?"down":"up");

export function shuffle(items) {
  const result=[...items];
  for(let i=result.length-1;i>0;i--) {
    const j=rand(0,i);
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

function options(answer,spread,minimum=1) {
  const pool=new Set([answer]);
  for(let i=0;i<100 && pool.size<4;i++) pool.add(Math.max(minimum,answer+rand(-spread,spread)));
  for(let fallback=Math.max(minimum,answer+1);pool.size<4;fallback++) pool.add(fallback);
  return shuffle(pool);
}

export function arithmetic(difficulty, snake=false) {
  const max=(snake?[10,20,100]:[5,9,12])[difficulty];
  if(snake) {
    const left=rand(1,max-1), subtract=Boolean(rand(0,1)), right=rand(1,subtract?left:max-left);
    const answer=subtract?left-right:left+right;
    return {text:`${left} ${subtract?"−":"+"} ${right} = ?`,answer,options:options(answer,5,0)};
  }
  const a=rand(1,max), b=rand(1,max), divide=difficulty===2 && rand(0,99)<45;
  const answer=divide?a:a*b;
  const left=divide?a*b:a;
  return {text:`${left} ${divide?"÷":"×"} ${b} = ?`,
    explanation:divide?`${left} 平均分成 ${b} 份`:`${a} 组，每组 ${b} 个`,answer,options:options(answer,max)};
}

export function bridgeRound(difficulty) {
  const count=difficulty===2?3:2;
  const deal=shuffle(list(difficulty===0?9:15,i=>i+1)).slice(0,6);
  return {stones:shuffle(deal), target:deal.slice(0,count).reduce((sum,n)=>sum+n,0), count};
}

export function placeStone(round, selected, index, slot) {
  if (!Number.isInteger(index) || !round.stones[index] || selected.includes(index)) return selected;
  const next=[...selected];
  if (Number.isInteger(slot) && slot>=0 && slot<next.length) next[slot]=index;
  else if (next.length<round.count) next.push(index);
  else next[next.length-1]=index;
  return next;
}

export function balanceRound(difficulty) {
  const max=[10,20,100][difficulty];
  const a=rand(2,max/2), b=rand(1,max/2), known=rand(1,a+b-1), answer=a+b-known;
  return {a,b,known,answer,options:options(answer,3)};
}

const shapes=["●","▲","■","◆","★"];
const arrows=["↑","→","↓","←"];
const patterns=[
  [
    (a,b)=>[list(6,i=>a+i*b),"等差加法",`每一节加 ${b}`],
    (a,b)=>[list(6,i=>a+(5-i)*b),"等差减法",`每一节减 ${b}`],
    (a,b)=>[list(6,i=>a+(i%2)*b),"数字节拍","两个数字轮流出现"],
    ()=>shapePattern(rand(2,3)),
  ],
  [
    (a)=>{const r=rand(2,3);return [list(6,i=>a*r**i),"等比列车",`每一节乘 ${r}`]},
    (a)=>[list(6,i=>(a+i)*(a+i+1)/2),"三角数列车","相邻的间隔每次多 1"],
    (a)=>[list(6,i=>(a+i)**2),"平方数列车",`${a}×${a}、${a+1}×${a+1}……`],
    accelerating,
    ()=>{const o=rand(0,3);return [list(6,i=>arrows[(o+i)%4]),"转向列车","每一节转四分之一圈"]},
  ],
  [
    (a,b)=>[grow([a,a+b],(p,i)=>p[i]+p[i-1]),"相邻相加","后一个数是前两个数的和"],
    accelerating,
    (a,b)=>[[a,b,a+3,b+4,a+6,b+8],"双轨列车","第 1、3、5 节一组，第 2、4、6 节一组"],
    (a,b)=>[grow([a],(p,i)=>p[i]*2+b),"奥数列车",`每次先乘 2，再加 ${b}`],
    (a,b)=>[grow([a],(p,i)=>i%2?p[i]*2:p[i]+b),"交替运算",`轮流加 ${b}、乘 2`],
    ()=>shapePattern(4),
  ],
];

function grow(seed,next) {
  while(seed.length<6) seed.push(next(seed,seed.length-1));
  return seed;
}
function accelerating(a,b) {
  return [grow([a],(p,i)=>p[i]+b+2*i),"加速列车","相邻的间隔每次多 2"];
}
function shapePattern(length) {
  const pool=shuffle(shapes);
  return [list(6,i=>pool[i%length]),"图形列车",`${length} 个图形循环出现`];
}
export function patternRound(difficulty,exclude=-1) {
  const kind=shuffle(list(patterns[difficulty].length,i=>i).filter(i=>i!==exclude))[0];
  const [values,name,hint]=patterns[difficulty][kind](rand(1,5),rand(1,4));
  const answer=values[5];
  const pool=typeof answer==="number" ? options(answer,Math.max(4,Math.floor(answer/5)),0) :
    shuffle([answer,...shuffle((arrows.includes(answer)?arrows:shapes).filter(item=>item!==answer)).slice(0,3)]);
  return {sequence:values.slice(0,5),answer,options:pool,name,hint,kind};
}

export const pi="14159265358979323846264338327950288419716939937510";
export const piLengths=[10,20,30];
export const memoryModes=["动物入门","动物挑战","算式入门","算式挑战"];
const animals=["🐼","🦊","🐸","🐯","🐰","🐵","🐨","🦁"];
const memoryMath=[
  [["2+1","3"],["5−1","4"],["3+2","5"],["8−2","6"],["4+3","7"],["10−2","8"]],
  [["5+4","9"],["12−2","10"],["6+5","11"],["15−3","12"],["7+6","13"],["18−4","14"],["8+7","15"],["20−4","16"]],
];
export function memoryDeck(mode) {
  const pairs=mode%2?8:6;
  return shuffle(list(pairs,pair=>list(2,copy=>({
    pair,label:mode<2?animals[pair]:memoryMath[mode-2][pair][copy],matched:false,
  }))).flat());
}
export function fireflySequence(difficulty,level) {
  const group=Math.min(2,Math.floor((Math.max(1,level)-1)/5));
  const length=[[3,4,5],[5,6,7],[7,8,9]][difficulty][group];
  const result=[];
  for(let i=0;i<length;i++) {
    let next=rand(0,8);
    if (next===result.at(-1)) next=(next+rand(1,8))%9;
    result.push(next);
  }
  return result;
}

export function makeMaze(size) {
  const cells=list(size,()=>list(size,()=>false));
  const start=[1,1], goal=[size-2,size-2], pending=[start];
  cells[1][1]=true;
  const inner=([x,y])=>x>0&&y>0&&x<size-1&&y<size-1;
  const open=([x,y])=>Boolean(cells[y]?.[x]);
  while(pending.length) {
    const origin=pending.at(-1);
    const next=shuffle(Object.keys(directions)).map(d=>move(origin,d,2)).find(p=>inner(p)&&!open(p));
    if(!next) {pending.pop();continue}
    cells[(origin[1]+next[1])/2][(origin[0]+next[0])/2]=true;
    cells[next[1]][next[0]]=true;
    pending.push(next);
  }
  const connections=[];
  for(let y=1;y<size-1;y++) for(let x=1;x<size-1;x++) {
    if(!cells[y][x] && ((cells[y][x-1]&&cells[y][x+1])||(cells[y-1][x]&&cells[y+1][x]))) connections.push([x,y]);
  }
  for(const [x,y] of shuffle(connections).slice(0,Math.floor(size*.8))) cells[y][x]=true;
  const queue=[start], parents=new Map([[String(start),null]]);
  for(let i=0;i<queue.length;i++) {
    const current=queue[i];
    if(equal(current,goal)) break;
    for(const d of Object.keys(directions)) {
      const next=move(current,d);
      if(open(next)&&!parents.has(String(next))) {parents.set(String(next),current);queue.push(next)}
    }
  }
  let shortest=0;
  for(let parent=parents.get(String(goal));parent;parent=parents.get(String(parent))) shortest++;
  return {cells,start,goal,shortest,size,open};
}

const routeBases=[
  {start:[0,5],goal:[5,0],nuts:[[2,5]],obstacles:[[1,3],[2,3],[4,2]]},
  {start:[0,0],goal:[5,5],nuts:[[3,0],[3,4]],obstacles:[[1,1],[2,1],[4,2],[2,4]]},
  {start:[5,5],goal:[0,0],nuts:[[5,2],[2,2],[0,3]],obstacles:[[4,4],[3,3],[1,4],[1,1],[3,1]]},
];
export function routeLevel(difficulty,variant) {
  const base=routeBases[difficulty];
  const transform=([x,y])=>[variant&1?5-x:x,variant&2?5-y:y];
  const obstacles=base.obstacles.map(transform);
  return {start:transform(base.start),goal:transform(base.goal),nuts:base.nuts.map(transform),obstacles,
    open:point=>inside(point,6)&&!obstacles.some(other=>equal(point,other))};
}
export function routePath(start,commands) {
  const path=[start];
  for(const direction of commands) path.push(move(path.at(-1),direction));
  return path;
}

export function snakeState(difficulty) {
  const state={body:[[3,5],[2,5],[1,5]],direction:"right",queue:[],difficulty,score:0,hearts:3,streak:0,over:false,
    message:"滑动棋盘，吃到正确答案"};
  replenish(state);
  return state;
}
function replenish(state) {
  state.question=arithmetic(state.difficulty,true);
  const free=list(100,i=>[i%10,Math.floor(i/10)]).filter(p=>!state.body.some(part=>equal(p,part)));
  state.foods=shuffle(free).slice(0,4).map((cell,index)=>({cell,value:state.question.options[index]}));
}
export function snakeTurn(state,direction) {
  const previous=state.queue.at(-1)??state.direction;
  if(!state.over&&state.queue.length<2&&previous!==direction&&opposites[direction]!==previous) state.queue.push(direction);
}
export function snakeStep(state) {
  if(state.over) return null;
  state.direction=state.queue.shift()??state.direction;
  const next=move(state.body[0],state.direction), food=state.foods.find(f=>equal(f.cell,next));
  const correct=food?.value===state.question.answer;
  const occupied=correct?state.body:state.body.slice(0,-1);
  if(!inside(next,10)||occupied.some(p=>equal(p,next))) {
    state.over=true; state.message="碰到边界或尾巴了，再来一次吧。"; return null;
  }
  state.body.unshift(next);
  if(!correct) state.body.pop();
  if(!food) return null;
  if(correct) {
    state.score++;state.streak++;state.message="答对啦！继续找下一个答案。";
    if(state.streak%10===0) {state.hearts=Math.min(3,state.hearts+1);state.message="连对 10 题，恢复一颗爱心！"}
  } else {
    state.hearts--;state.streak=0;state.message="再算一算，换一道新题试试。";
    if(!state.hearts) {state.over=true;state.message="爱心用完了，再来一次吧。"}
  }
  if(state.body.length>96) {state.over=true;state.message="小蛇长满棋盘啦！"}
  if(!state.over) replenish(state);
  return correct;
}

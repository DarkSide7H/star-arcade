import {games,categories} from "./catalog.js";
import {entries,best,toggleSound,soundEnabled} from "./ui.js";
import {mountMath,mountBridge} from "./games-math.js";
import {mountMemory,mountPi,mountFirefly} from "./games-memory.js";
import {mountSnake,mountMaze,mountRoute} from "./games-board.js";

const app=document.getElementById("app"), dialog=document.getElementById("modal");
const mount={snake:mountSnake,multiplication:mountMath,bridge:mountBridge,balance:mountMath,
  memory:mountMemory,pi:mountPi,firefly:mountFirefly,maze:mountMaze,"fox-route":mountRoute,train:mountMath};
let session, category="all", raf=0, last=0;
const linkFor=id=>"#game="+id;
const currentHash=()=>location.hash.slice(6);
const paused=()=>dialog.open||document.hidden;

function confirmDialog(title,copy,actions) {
  document.getElementById("modal-title").textContent=title;
  document.getElementById("modal-copy").textContent=copy;
  document.getElementById("modal-actions").replaceChildren(...actions.map(([label,action,kind])=>{
    const btn=document.createElement("button");btn.type="button";btn.textContent=label;btn.className=kind??"quiet";
    btn.onclick=()=>{dialog.close();action?.()};return btn;
  }));
  if(!dialog.open) {
    session?.suspend?.();
    last=0;
    dialog.showModal();
  }
}
dialog.addEventListener("close",()=>{last=0});
document.getElementById("install-help").onclick=()=>confirmDialog("安装到 iPad 主屏幕",
  "在 Safari 点「分享 → 添加到主屏幕」。从图标联网打开一次，看到「整套已下载 · 可离线游玩」后即可断网。", [["知道了",null,"primary"]]);

function showLobby() {
  const stats=entries();
  const cards=games.filter(g=>category==="all"||g.group===category);
  app.innerHTML=`<div class="lobby">
    <div class="lobby-intro"><div><h1>游戏大厅</h1><p>选一款游戏，动动脑筋。</p></div>
    <div class="lobby-progress"><span><b>${games.length}</b> 款游戏</span><span><b>${stats.reduce((n,r)=>n+r.stars,0)}</b> 颗星</span><button type="button" class="quiet" id="sound-toggle" aria-pressed="${soundEnabled()}">声音 ${soundEnabled()?"开":"关"}</button></div></div>
    <nav class="filters" aria-label="按玩法筛选">${categories.map(([id,label])=>`<button type="button" data-category="${id}" aria-pressed="${category===id}">${label}</button>`).join("")}</nav>
    <section class="card-grid" aria-label="可玩游戏">${cards.map(g=>`<a class="game-card" href="${linkFor(g.id)}" style="--card-tone:${g.color}">
      <div class="card-illustration" aria-hidden="true"><span>${g.icon}</span><i></i></div>
      <div class="card-copy"><h2>${g.title}</h2><p>${g.summary}</p><small>${g.tag}</small></div>
    </a>`).join("")}</section></div>`;
  app.querySelectorAll("[data-category]").forEach(btn=>btn.onclick=()=>{category=btn.dataset.category;showLobby();app.querySelector('[data-category="'+category+'"]').focus()});
  app.querySelector("#sound-toggle").onclick=()=>{toggleSound();showLobby();app.querySelector("#sound-toggle").focus()};
}

function showGame(game) {
  app.innerHTML=`<section class="play" style="--card-tone:${game.color}"><header class="play-head">
    <div><a id="back" class="quiet" href="#lobby">游戏大厅</a><span class="play-tag">${game.tag}</span><h1>${game.title}</h1></div>
    <div class="play-actions"><button class="quiet" id="rules">玩法</button><button class="quiet" id="pause">暂停</button></div>
    </header><div class="game-layout"><section class="game-main" id="game-main" aria-label="游戏区"></section>
    <aside id="game-tools" class="game-tools" aria-label="游戏操作"></aside></div></section>`;
  const stage=app.querySelector("#game-main"), tools=app.querySelector("#game-tools");
  const context={game,stage,tools,paused,best:()=>best(game.id),
    confirm:(message,action)=>confirmDialog("重新开始？",message,[["继续本局"],["重新开始",action,"primary"]])};
  const gameSession=mount[game.id](context);
  session={...gameSession,id:game.id};
  app.querySelector("#back").onclick=event=>{
    if(!gameSession.active?.())return;
    event.preventDefault();
    confirmLeave();
  };
  app.querySelector("#rules").onclick=()=>confirmDialog("玩法",game.rules,[["继续",null,"primary"]]);
  app.querySelector("#pause").onclick=()=>confirmDialog("已暂停","准备好后继续当前游戏。",[["继续",null,"primary"]]);
  app.querySelector(".play h1").setAttribute("tabindex","-1");app.querySelector(".play h1").focus({preventScroll:true});
  scrollTo(0,0);
}

function confirmLeave() {
  confirmDialog("回游戏大厅？","本局还在进行，返回后会结束本局。",[
    ["继续本局"],["返回大厅",()=>{stopGame();location.hash="lobby"},"primary"],
  ]);
}
function stopGame() {
  session?.dispose?.();
  session=undefined;
  last=0;
}
function route() {
  const game=location.hash.startsWith("#game=")?games.find(g=>g.id===currentHash()&&mount[g.id]):null;
  if(session && session.id===game?.id)return;
  if(session?.active?.()) {
    history.replaceState(null,"","#game="+session.id);
    confirmLeave();return;
  }
  stopGame();
  if(game) showGame(game); else showLobby();
}
function advance(now) {
  raf=requestAnimationFrame(advance);
  const delta=last?Math.min(.2,(now-last)/1000):0;
  last=now;
  if(delta>0&&!paused()) session?.tick?.(delta);
}
addEventListener("hashchange",route);
document.addEventListener("visibilitychange",()=>{
  last=0;
  if(document.hidden&&session?.active?.()&&!dialog.open) confirmDialog("已暂停","继续当前游戏。",[["继续",null,"primary"]]);
});
addEventListener("pagehide",()=>cancelAnimationFrame(raf));
addEventListener("pageshow",()=>{cancelAnimationFrame(raf);last=0;raf=requestAnimationFrame(advance)});
showLobby();
route();
raf=requestAnimationFrame(advance);

import {difficultyNames} from "./rules.js";

const safeRead=(key,fallback)=>{
  try { return JSON.parse(localStorage.getItem(key))??fallback } catch { return fallback }
};
const safeWrite=(key,value)=>{try {localStorage.setItem(key,JSON.stringify(value))}catch{}};
const results=safeRead("yiqu.web.progress.v1",{});
let sound=safeRead("yiqu.web.sound",true);
let audioContext;
export const entries=()=>Object.keys(results).filter(key=>!key.startsWith("shanhai:")).map(key=>results[key]);
export function record(id,mode,score,stars) {
  const key=id+":"+mode, old=results[key]??{plays:0,best:0,stars:0};
  results[key]={plays:old.plays+1,best:Math.max(score,old.best),stars:Math.max(stars,old.stars),last:Date.now()};
  safeWrite("yiqu.web.progress.v1",results);
}
export function best(id) {
  return Math.max(0,...Object.entries(results).filter(([key])=>key.startsWith(id+":")).map(([,r])=>r.best));
}
export const soundEnabled=()=>sound;
export function toggleSound() {sound=!sound;safeWrite("yiqu.web.sound",sound);if(sound) tone(true);return sound}
export function tone(good) {
  if(!sound) return;
  try {
    audioContext??=new (window.AudioContext??window.webkitAudioContext)();
    if(audioContext.state==="suspended") audioContext.resume().catch(()=>{});
    const osc=audioContext.createOscillator(), gain=audioContext.createGain(), now=audioContext.currentTime;
    osc.type="sine";osc.frequency.setValueAtTime(good?525:280,now);
    osc.frequency.exponentialRampToValueAtTime(good?784:195,now+.15);
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.10,now+.025);
    gain.gain.exponentialRampToValueAtTime(.001,now+.22);
    osc.connect(gain).connect(audioContext.destination);osc.start(now);osc.stop(now+.23);
  }catch{}
}

export const button=(action,text,classes="",disabled=false)=>`<button type="button" class="${classes}" data-action="${action}"${disabled?" disabled":""}>${text}</button>`;
export const stats=(...values)=>`<div class="stats">${values.map(([name,value])=>`<div><span>${name}</span><strong>${value}</strong></div>`).join("")}</div>`;
export const feedback=(message,good=null)=>`<p class="feedback${good===null?"":good?" good":" wrong"}" role="status">${message}</p>`;
export const completion=(message,stars)=>`<div class="end-card"><div class="stars" aria-label="${stars} 颗星">${"★".repeat(stars)}${"☆".repeat(3-stars)}</div><h2>本轮完成</h2><p>${message}</p>${button("restart","再玩一次","primary")}</div>`;
export const modes=(selected,labels=difficultyNames,locked=false)=>`<div class="modes" aria-label="选择难度或模式">${labels.map((label,i)=>`<button type="button" data-action="mode:${i}" aria-pressed="${i===selected}"${locked?" disabled":""}>${label}</button>`).join("")}</div>`;
export const arrows=()=>`<details class="directions"><summary>方向按钮</summary><div class="dpad">${[["up","↑","向上"],["left","←","向左"],["down","↓","向下"],["right","→","向右"]].map(([id,symbol,name])=>`<button type="button" data-action="move:${id}" aria-label="${name}">${symbol}</button>`).join("")}</div></details>`;

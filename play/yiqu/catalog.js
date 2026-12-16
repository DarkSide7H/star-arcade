export const categories = [
  ["all","全部游戏"],["calculation","计算与反应"],["memory","记忆与专注"],["logic","逻辑与规划"],
];
export const games = [
  {id:"snake",title:"数字贪吃蛇",tag:"计算 · 反应",group:"calculation",color:"#e1edc8",icon:"🐍",summary:"滑动转向，吃掉正确答案。",rules:"在棋盘上滑动转向，吃到正确答案。不能直接掉头，碰到边界或尾巴会结束。答错少一颗爱心，连对 10 题恢复一颗。"},
  {id:"multiplication",title:"乘除法挑战",tag:"乘除 · 速度",group:"calculation",color:"#fae6b7",icon:"× ÷",summary:"60 秒，看看能答对多少题。",rules:"点选正确答案。入门练 1～5，进阶练 1～9，挑战练 12 以内乘除法。答错后会显示正确答案。"},
  {id:"bridge",title:"数字搭桥",tag:"心算 · 组合",group:"calculation",color:"#d5e8f2",icon:"🌉",summary:"挑选数字桥板，帮小狐狸过河。",rules:"把数字桥板拖到桥上，也可以轻点选择。让选中的数字相加等于目标，送小狐狸过河。到岸后，可以点下一座桥。"},
  {id:"balance",title:"森林天平",tag:"等式 · 推理",group:"calculation",color:"#e9e0f1",icon:"⚖️",summary:"找到缺少的砝码，让两边一样重。",rules:"让左盘总数等于右盘总数。选择缺少的砝码填进右盘的问号。"},
  {id:"memory",title:"记忆翻翻乐",tag:"记忆 · 配对",group:"memory",color:"#f5dcd2",icon:"🃏",summary:"翻开卡片，找到它的小伙伴。",rules:"每次翻两张，找到同一对。算式模式需要把算式和它的答案配成一对。"},
  {id:"pi",title:"π 记忆填写",tag:"记忆 · 专注",group:"memory",color:"#d4eade",icon:"π",summary:"慢慢记住，再还原圆周率。",rules:"自由记忆圆周率小数部分的前 10、20 或 30 位。准备好再隐藏数字，用键盘填写后提交检查。"},
  {id:"firefly",title:"萤火虫记忆",tag:"顺序 · 专注",group:"memory",color:"#f1e7b1",icon:"✨",summary:"记住光的顺序，点亮森林。",rules:"先看萤火虫亮起的顺序，等「轮到你了」后按顺序点亮。需要时可以重播这一关。"},
  {id:"maze",title:"逻辑小迷宫",tag:"逻辑 · 规划",group:"logic",color:"#e0edcc",icon:"🏁",summary:"划一划，帮小狐狸走出迷宫。",rules:"在棋盘上滑动，或点相邻的通道格。金色小路记录走过的路线，旗帜就是终点。"},
  {id:"fox-route",title:"狸狸寻路",tag:"编程 · 规划",group:"logic",color:"#f2e3d0",icon:"🦊",summary:"画出路线，收集松果回营地。",rules:"从狐狸或路线末尾划线编排，也可点相邻格。最多 18 步，先收齐松果，再到营地。"},
  {id:"train",title:"规律列车",tag:"规律 · 观察",group:"logic",color:"#d8e9f2",icon:"🚂",summary:"发现小规律，接上下一节车厢。",rules:"观察前五节车厢，选出下一节。可以查看提示，了解数字、图形和复合规律。"},
];

// Authored encounters. One symbol is one arrival. Spaces mark a breathing gap.
const NightBook=(()=>{
 const friends={
  sloth:['瞌睡树懒',85,181,528,4.8,18,'摇篮催眠','打一个哈欠，让一片梦团睡 2 秒。对首领只有短暂效果。','我没睡，我在示范。','眠云','定身时再睡 0.6 秒'],
  hamster:['爆米花仓鼠',90,148,606,2.85,89,'定时爆破','把玉米埋在前方，等一秒炸开。配合减速伙伴更准。','左边咸的，右边焦糖的。','焦糖','留下二次爆米花'],
  penguin:['雨伞企鹅',75,334,290,1.6,23,'伞盾反击','张伞挡住身边的反弹和织网，每次格挡都会磨损伞面。','别笑。这边下的是纽扣。','伞面','替企鹅补 15 点体力'],
  dog:['磁扣小狗',75,178,610,1.74,21,'吸扣卸甲','优先吸走枕套或反弹镜。也能解除磁铁团的干扰。','嘴里只有一颗。口袋里还有八颗。','磁扣','额外剥掉附近一件护甲'],
  spider:['绒球蜘蛛',80,162,393,1.53,14,'放射织网','与最近三位伙伴拉网。过网减速，蜘蛛吐丝绊住最近的一团。','八只手，一团乱麻。','蛛网','附近梦团一同停步'],
  rooster:['闹钟公鸡',80,154,318,5.4,0,'叫醒加速','清除周围伙伴的缠网，接下来 3 秒攻击加速。','我的五点，是每五秒。','晨鸣','周围伙伴获得短暂加速'],
  hippo:['棉被河马',110,422,205,5.9,120,'吞咽拦截','吞下一只普通梦团。大型敌人只会被咬伤，消化期间无法进食。','牙医说，睡前不能吃枕头。','饱腹','消化时间减少 1 秒'],
  fox:['纸飞机狐',105,142,1150,1.84,56,'远程狙击','纸飞机飞越遮挡，优先追击被标记的目标、鼓手和搬运团。','这一封，寄给最后排。','折纸','命中最远的梦团'],
  otter:['鼓点水獭',95,176,441,2.25,35,'震地击退','鼓点让附近梦团后退，能把钻被团震出被面。','我只敲第一拍，其他都是回声。','鼓浪','把目标震退一小段'],
  bat:['听风蝠',75,138,584,1.12,24,'声波探测','声波能越过积木，揭开钻被团的伪装，击落气球。','听，袜子在说悄悄话。','回声','让目标附近的气球降落'],
  deer:['提灯鹿',85,174,380,3.3,0,'照明引路','灯光让附近伙伴看穿积木和暗影，每次点灯还会治疗伙伴。','请认准发光的那只角。','灯芯','附近伙伴恢复体力'],
  seal:['浮圈海豹',85,245,585,1.25,27,'定锚水弹','可以放进水里，稳定附近伙伴免受水流推动，水弹能打气球。','不会游泳？抱紧我的甜甜圈。','水花','使目标减速三秒']
 };
 const enemies={
  dig:['钻被团',114,114,21,1,'潜入被面，靠近后排才钻出。用鼓声、声波或后排守卫截住它。','钻进去才发现，被子没有出口。','声波探测或后排拦截'],
  balloon:['气球团',77,125,18,1,'离地时越过毛线和近战。远程能打到，声波或水弹让它落地。','许愿长高，结果脚没着地。','水弹落地或远程击落'],
  magnet:['磁铁团',144,82,23,1.1,'吸走附近的纽扣，短暂封住毛线。小狗或集中火力都能阻止。','冰箱门上还有它的照片。','磁扣小狗或集火'],
  weaver:['织网团',115,92,19,1.2,'吐出一团丝，缠住守卫。企鹅挡网，公鸡和浣熊能解开。','织完一件毛衣，多出六个袖子。','举伞挡网或唤醒'],
  split:['分裂团',126,88,21,1,'散开后变成两只小瞌睡团，吞下它可以避免分裂。','独处是它练得最差的本领。','吞下或范围攻击'],
  drum:['鼓手团',136,76,19,1.3,'鼓点使周围的梦团加速。点它集中攻击，或让整队睡过去。','连逃跑都要对拍子。','点名集火或催眠'],
  porter:['搬运团',162,94,30,1.3,'蓄力把后排伙伴装袋。打断或击退它救出伙伴，漏掉会带走伙伴。','箱子上明明写着轻拿轻放。','打断或击退救人'],
  mirror:['反弹团',151,86,23,1.2,'镜面反弹正面直射，三次后碎裂。投掷、近战或磁扣能拆镜。','今天也被自己的眼神迷倒。','抛投越镜或卸甲'],
  tailor:['剪刀裁缝',1100,70,51,1.35,'裁剪整网。半血后放出剪线团，并换一把大剪刀。','总把线头当成开幕彩带。','打断裁剪，带浣熊修线','裁剪整网'],
  whale:['泡沫鲸王',1230,65,54,1.5,'喷水改变流向，半血后呼叫气球团，再掀起一道浪。','打嗝时请远离洗衣房。','定锚或打断巨浪','翻涌巨浪'],
  rook:['发条车王',1320,68,54,1.23,'冲撞前排，半血后分裂团掩护它重新上弦。','从来不问路，只会倒车。','留技能打断冲撞','发条冲撞'],
  luna:['月蚀女王',1690,62,62,1.35,'月蚀令守卫沉睡。半血召唤鼓手，四分之一体力时再次施法。','她想把夜晚缝成一个口袋。','唤醒守卫或打断月蚀','月蚀沉睡']
 };
 const symbols={d:'dig',a:'balloon',m:'magnet',e:'weaver',s:'split',g:'drum',r:'porter',h:'mirror',T:'tailor',W:'whale',R:'rook',L:'luna'};
 const chapters=['温暖卧室','月光缝纫间','漂浮洗衣房','阁楼玩具箱','午夜梦境'];
 const scenes=['bed','sewing','laundry','attic','midnight'];
 const unlock={bunny:0,chick:0,bear:1,kitty:2,sheep:3,elephant:4,raccoon:5,hedgehog:6,spider:7,hamster:8,dog:9,seal:12,penguin:13,otter:14,bat:15,fox:18,hippo:19,deer:20,rooster:24,sloth:25};
 const pool=stage=>Object.keys(unlock).filter(k=>unlock[k]<=stage);
 const counter={puff:'远程星弹',wing:'拉线或吸引',tank:'两类攻击破甲',snip:'改牵或及时弹线',thief:'先花星或击退追回',boss:'留技能打断扯被角'};
 const captains=['boss','tailor','whale','rook','luna'];
 const ex={random:'盲袋守夜',rescue:'限时救援',reverse:'梦团出击',sewing:'缝纫间',mini:'星星派对',puzzle:'一笔牵梦',survival:'生存挑战',endless:'无尽守夜'};
 const rows=[
 // title, tactical note, opening stars, rhythm, scripted enemy groups, approach pattern
 ['被角大作战','上侧急行，下侧藏着枕头团。留一次弹线打断噩梦团。',160,1.65,'ppwpwpwppp|wwptwpwwtppwt|twpptwwptpwtwt|pwtvpbwpwttwpwwtw','fork'],
 ['一针两端','薄荷喵点「围线」再选一位，圈成减速三角。本章每波首次围线命中赚 12 星。',205,1.84,'ppwpwwppwp|ppcwtpwppwwp|wpwctwwtpwptww','top'],
 ['纽扣三角','两根线连到同一位伙伴，触线时电光会沿线传递。',205,1.76,'wpptppwpwp|twcwpwtppctw|wpctwttppwcptwp','bottom'],
 ['爆米花之夜','分裂团会一分为二。在毛线旁引爆玉米，别放过小团。',200,1.68,'pppspwpwps|pwtswppwtsw|tswppwscwptpsw','cluster'],
 ['磁力失灵','磁铁让附近的线暂时失效。用小狗吸扣，或点它集火。',215,1.65,'ppmpwtppww|tmwpwtpwwpmw|tmwcptwwmtpwptw','fork'],
 ['四角小窝','薄荷喵再围入第三位伙伴，小窝会治疗圈内守卫。',220,1.56,'ptwtppspwp|pvswpcwmwtww|ttvwmwcwpwstpttw','cross'],
 ['最后一剪','先守两侧再迎裁缝。若整网将断，可先收线引爆。',230,1.58,'pwstpwmpww|twpwscwvtwwt|wsmpctwpptwtws|pwtcptTwmvwtwpww','fork'],
 ['转动的滚筒','水流每隔一段时间推动布偶，海豹身边的伙伴不漂移。',205,1.84,'pwptpwppwp|twppwwpwctwp|wwstwptpwtvwwp','bottom'],
 ['云朵浮标','气球会飞过毛线。用海豹打落它们，或提前备好远程。',205,1.77,'papwppawpp|wapapwptaww|atpwawtwwpaapw','top'],
 ['被底隧道','钻被团靠近枕边才现身。水獭鼓声能把它提前震出来。',210,1.7,'ppdppwtppd|ptdwppdwwtwp|tdpwadtwppwtdp','cross'],
 ['泡泡雷达','蝙蝠能听见潜行的梦团。别让探测伙伴漂出防线。',215,1.66,'paadwpwtpp|twadwptdwpaw|pwtwdapstwdaawwp','fork'],
 ['漂移急救','织网团会封住前排。带伞挡网，或用浣熊救急。',215,1.53,'peptwpwepp|twpewwtwpewa|steapdwpwdewtspw','cluster'],
 ['鲸落回声','巨浪会把布偶推离位置。及时定锚，留个打断。',235,1.57,'ppdawewpww|tewawwptdpwt|wdsapwwaettwsp|vpatwWwpdwpawwtp','cross'],
 ['积木回廊','积木遮挡直射。纸飞机能越过积木，留意上下方入口。',215,1.68,'ppwtwppwpw|twgpwppwttww|wpgwpwwtpwwgwtw','top'],
 ['拆箱时间','首批从下方绕来。河马可以吞掉一整只分裂团。',215,1.63,'ppspwppswp|tspwwsptpwps|twspswwtpgwstww','bottom'],
 ['小鹿点灯','把伙伴放到灯光里，就能看穿挡路积木。',215,1.61,'ptawpwatwp|ttgwatwwpwtw|gtwpawtpwwgwstww','cross'],
 ['玩具搬运队','搬运团蓄力时用弹线打断，或点名拦截救回搭档。',220,1.58,'prpwptpwwp|wrptpgpwrwwt|prwtwtrpwsagtwpt','fork'],
 ['镜子迷宫','镜面会反弹直射。试试让投手和近战轮流出手。',220,1.52,'phppwhwtwp|twphgtpwhpw|whtrwpwhtwwgwphw','cross'],
 ['发条尽头','先破甲，再打断车王冲锋。鼓手靠近时优先点名。',235,1.52,'pgptwhwpwp|wtsrwwpeptwt|htwggwpwrtwtwhw|tgwpwtRwtwspghwpt','fork'],
 ['倒着走的月亮','暗影每隔 12 秒换边，笼罩区的伙伴射程缩短。公鸡能解网。',215,1.64,'eptwpwpwwp|tawepwwgppte|ttwptewhwpwgewpw','cross'],
 ['哈欠波纹','趁梦团聚拢时催眠，把星星雨留给下一拨。',210,1.54,'wgpswppgwp|tsgwpwwstwpt|sptwsgpwwpgtwspw','cluster'],
 ['失光的针脚','影子会翻转，磁铁也来捣乱。带提灯鹿保护侧翼。',220,1.5,'wmptwpwmpw|twemwpwamtpw|mtwapwcwthgwmwpt','fork'],
 ['半夜的口袋','偷星团先到，搬运团紧随其后。预算多留 20 星。',215,1.49,'vpwtwrppwp|pvrwagpwwtvr|vrwttwrwpwvhwgrw','bottom'],
 ['织梦倒计时','两侧轮流突袭。观察入口，收线后要撑过 12 秒。',225,1.44,'dwtawepwpw|tawctwgtpwwt|mwhtwtswprwptwa|whtwcwpwragwtvwt','cross'],
 ['天亮以前','女王会发动三次月蚀，留意鼓手和翻转的暗影。',250,1.51,'pgpawwtewp|twmswepwtswt|rwptvgpwhwtwpte|pwtavwLptwghwptmww','fork']
 ];
 const waves=(gap,line)=>line.split('|').map((s,i)=>[+(gap*Math.pow(.868,i)).toFixed(3),s]);
 function extend(kit,bots,levels,suits,threads){
  const colors=['#9f89ce','#ff934d','#52b6da','#d18466','#a17be3','#f56369','#9d93ed','#ef895b','#cb8958','#927fd4','#efa33e','#64b6df'];
  let i=0;
  for(const [k,[title,cost,hp,r,period,power,role,desc,quote,line,effect]] of Object.entries(friends)){
   kit[k]={title,cost,hp,r,period,power,role,desc,quote};threads[k]=[line,effect,colors[i++]]
  }
  for(const [k,[title,hp,speed,hit,period,desc,quote,solve,cast]] of Object.entries(enemies)){
   bots[k]={title,hp,speed,hit,period,desc,quote,cast};counter[k]=solve
  }
  Object.assign(suits,symbols);
  for(const [title,tip,energy,gap,line,pattern] of rows)levels.push({title,tip,energy,waves:waves(gap,line),pattern});
  levels[3].pattern='cross';levels[4].pattern='fork';
 }
 function preferred(stage){
  const group=stage<6?['bunny','bear','kitty','chick','sheep']:
   stage<8?['bunny','bear','kitty','chick','hedgehog']:
   stage<12?['bunny','bear','kitty','chick',stage===8?'hamster':'dog']:
   stage<18?['seal','bear','kitty','chick',stage<14?'elephant':stage===14?'otter':stage===16?'penguin':'bat']:
   stage<24?['fox','bear','kitty','chick',stage===19?'hippo':stage===20?'deer':'elephant']:
   ['fox','bear','kitty','chick',stage===24?'rooster':stage===25?'sloth':stage===28?'otter':'seal'];
  return group
 }
 const invasions={puff:25,wing:40,tank:80,split:70,balloon:55};
 function roll(seed){
  const all=Object.keys(unlock);
  for(let i=all.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const j=seed%(i+1);[all[i],all[j]]=[all[j],all[i]]
  }
  const main=all.filter(k=>['bunny','seal','elephant','hedgehog','fox','hamster'].includes(k)).slice(0,2);
  return [...new Set([...main,...all])].slice(0,5)
 }
 return {friends,enemies,chapters,scenes,unlock,pool,preferred,extend,counter,captains,ex,waves,roll,invasions};
})();
if(typeof module!=='undefined')module.exports=NightBook;

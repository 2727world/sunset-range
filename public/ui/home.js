import {clock,dateOf,styles} from '../core/catalog.js';
import {ico,button as b,iconBtn as ib,esc,kv,field,tip,row,dialog,brandMark,tabs,title,money} from './kit.js';
export function home(save,prefs,account) {
 const start=save?'继续经营':'开始经营';
 return `<section class="front">
  <nav class="utility">${b('account','<span id="accountName">'+esc(account)+'</span>','UserRound','account')}${ib('sound',prefs.sound?'Volume2':'VolumeX',prefs.sound?'关闭音效':'打开音效')}${ib('full',document.fullscreenElement?'Minimize':'Maximize','全屏切换','screen')}</nav>
  <div class="intro">
   <div class="mast" aria-label="Sunset Range 暮野牧场">
    <div class="brand"><i></i>✦ ${brandMark} ✦<i></i></div>
    <h1><span>SUNSET</span><span>RANGE</span></h1>
    <div class="hanzi"><i></i>暮野牧场<i></i></div>
   </div>
   <div class="choices">
    ${b('start','<span>'+start+'</span>'+ico('ArrowRight',23),'','cta new')}
    ${b('coop','多人协作','Users','cta two')}
   </div>
   <div class="subnav">${b('guide','经营手册','BookOpen','clear')}<em></em>${b('settings','游戏设置','Settings2','clear')}</div>
  </div>
  <div class="signature">${save?'<span>第 '+save.day+' 天　'+clock(save.minute)+'　'+({open:'夜间营业',ranch:'日间牧场',tasting:'厨房试煎',report:'打烊结算'}[save.state])+'</span>':''}</div>
 </section>`;
}
export function loading(msg='正在驶入牧场',progress=0){
 return `<div class="loading"><section>${brandMark}<h2>SUNSET RANGE</h2><div><i style="width:${progress}%"></i></div><p>${esc(msg)}</p></section></div>`;
}
export function pause(s){
 return dialog('暂歇片刻','SUNSET RANGE · PAUSED',
 '<div class="column">'+b('back','继续游戏','Play','prime')+b('guide','经营手册','BookOpen')+b('settings','游戏设置','Settings2')+
 b('account','存档与账号','Save')+b('main','保存并返回主菜单','Home')+'</div>',{cls:'small',foot:'第 '+s.day+' 天 · '+clock(s.minute)+' ﹒ 当前时间已暂停'});
}
export function settings(prefs){
 return dialog('游戏设置','SETTINGS',
  title('画质','可随时调整')+tabs({low:'省电',medium:'均衡',high:'精细'},prefs.quality,'quality')+
  tip(({low:'降低渲染分辨率，关闭实时阴影和泛光，适合低功耗设备。',medium:'保留太阳光阴影，降低分辨率，关闭全屏泛光。',high:'开启动态阴影、接触阴影、色调映射和高光泛光。'})[prefs.quality],'Camera')+
  row('环境与操作音效','牧场风雨、脚步、引擎、煎肉和餐铃',b('sound',prefs.sound?'已开启':'已关闭',prefs.sound?'Volume2':'VolumeX',prefs.sound?'selected':''))+
  row('界面动效','关闭后缩短相机过渡',b('motion',prefs.motion?'标准':'减少','',''))+
  row('移动控制','摇杆左右转身，镜头跟随人物',b('control',prefs.touch==='auto'?'自动':prefs.touch==='on'?'常显':'隐藏','Joystick'))+
  field('视角灵敏度　<span id="senseNum">'+prefs.sensitivity.toFixed(1)+'</span> ×','<input type="range" aria-label="视角灵敏度" id="sensitivity" min="0.4" max="2" step="0.1" value="'+prefs.sensitivity+'">')+
  row('画面显示','浏览器授权后可切换全屏',b('full','切换全屏','Maximize')),{cls:'medium',foot:b('back','完成','Check','prime full')});
}
const guides={
 start:()=>`
  <h3>天亮巡栏，日落开店</h3>
  <p>你接手了一座有四头牛的牧场，以及公路边的老餐厅。餐厅傍晚五点开门，晚上十一点停止接新客。开局的 15.6 kg 都来自牧场以往的出栏牛，其中 2 kg 已绞好。第一晚可以直接开门。</p>
  ${row('01　围场照料','打开围场，先巡栏。带牛去草场吃草、溪边饮水，回到木门清点。留栏的牛需要补饲补水。','','Wheat')}
  ${row('白天下地','点「农场」，开小拖拉机割一垄草，给留栏的牛亲手喂食。去菜园拔番茄，再把牛舍清出的堆肥给下一茬土豆。','','Tractor')}
  ${row('多人协作','发房间码给伙伴，选分工，2 至 4 人全部准备后出发。共享牧场、库存和收入，个人存档单独保留。点伙伴图标即可打招呼、换岗或离开。房主决定开店、换桌和换日。','','Users')}
  ${row('看懂库存','点牧场底部「牛肉账」，按耳标或采购单查余量。开局 15,600 克里已有 2,000 克绞肉，分两包能直接煎 13 块经典手拍。选做法后可以按块数取肉。','','Beef')}
  ${row('02　自己制饼','取肉上砧板，沿刀线切条、切丁。把肉拖进料斗，顺时针摇柄，每勺一圈。也可按空格逐刀、逐格操作，E 投料。点秤分份，下拉压模，上滑托盘入柜。绞好的肉只保鲜两天。','','Beef')}
  ${row('03　准备营业','打开餐厅，选择主推肉馅、价格和接待上限。想挑战熟客口味，先点「食客来信」给自己的汉堡起名、选料。预订占首桌，也可直接开门。','','Store')}
  ${row('04　交付与结算','按小票选食材，自己掌握火候。打烊看盈余和现金变动。下锅时记成本，采购时才付钱。连续两晚用尽周转金仍欠费会破产。','','Receipt')}
  ${tip('手头紧时，去油泵装车，驶向公路交叉口再循箭头送货。进入收货圈后制动停车。','Truck')}`,
 trail:()=>`
  <h3>牵牛放牧</h3>
  <p>在围场巡检后点「牵牛放牧」。每头牛都有名字，记得留意幼犊。未满三个月、身体虚弱和当天刚就诊的牛留栏休息。</p>
  ${row('1　选一块草场','点西坡苜蓿或东坡牧草，也可以直接点地面。东坡吃得快，西坡更添风味。停在草地上，等牛低头吃饱。点牛身或名字让它留下，再点让它跟上。草不够可分批换场，吹短哨把留下的牛一起叫回来。','','Leaf')}
  ${row('2　溪边饮水','把牛带到浅滩，等「饮足」数追上总数。水少时进食慢，热天也可先去喝水。','','Droplets')}
  ${row('3　收拢牛群','按住 Shift 跑得太快，小牛可能掉队。短哨召回自己带的牛，停队让它们原地等候。协作时点「集群」接手全群，点「分队」重新分给在场的伙伴。','','Volume2')}
  ${row('4　木门归栏','把牛带回木门，等入栏数齐了再清点。全群吃饱喝足，信任和心情都会改善。提前收队会少拿奖励，当天不能重来。','','Fence')}
  ${tip('方向键或摇杆带队。1 / 2 选草场，3 去溪边，4 回木门，空格吹哨，Q 停队，E 清点，V 切换全景或跟随。','Joystick')}`,
 ranch:()=>`
  <h3>牛肉风味从围场开始</h3>
  <p>每头牛都有自己的血统、月龄、油花潜力和健康记录。小牛需要时间长大。母牛怀孕会占用一个空栏，开局的黑莓即将产犊。</p>
  ${row('亲手喂食','选好日粮，向上拖料盆或按住空格，等牛低头吃一口再松开。连喂三口能增进信任和心情。不到三个月的幼犊用奶瓶。第一口领整份日粮，中途离开会留给牛吃，队友也可接着喂。')}
  ${row('东坡收割','农场里开拖拉机。点 1–4 号垄对正车头，按空格放下割台，W 前进。每垄八段，割完会打捆。草长到七成就能割，等到全熟收得更多。喂干草或草谷混饲会优先用自收干草。')}
  ${row('餐厅菜园','选菜畦播种，先给牛留足饮水，再给土地浇水。浇透后过夜生长一天，阵雨天不用浇。牛舍垫料堆肥让一茬多收两份。自种的土豆送到炸炉，其他作物可夹进汉堡。')}
  ${row('换料要循序渐进','草饲增加牧草风味，谷物有助增重与油花。从干草直接切到高谷物日粮会增加应激。')}
  ${row('照顾饮水和清洁','天气会改变草量、饮水和患病风险。轮换围场，定期清扫牛舍。')}
  ${row('四头牛够开店吗','开局雪线达标，黑莓留养待产，胡桃在育肥，奶糖还是幼犊。冷库的「供需推算」会算出自养肉能接上几晚，留养标记可在出栏合同页调整。')}
  ${row('自养优先','成牛满 17 月龄、440 kg、健康 65，且未孕、当天未就诊，才可签约。可全留，也可留两成或 8%，余量由加工场分销。外采适合应急和尝试特殊品种。')}
  ${row('冷链分包','签约后两天交货，首包最多 4.2 kg，余量在代冻仓保管 224 天，按实际需要取肉。取货和解冻要预留 100 分钟。合并同源鲜肉时保留最早的到期日。')}
  ${row('按批查账','「牛肉账」里的在手重量包括代冻和加工中，先不算在途。点耳标或外采批次，看还剩几克、能直接煎几块、售出多少。鲜肉加工后的块数按保留油花估算。点「用完」回看近期记录。')}
  ${row('配肉和压模','选做法再选块数，秤会把修整损耗也算进取肉量。去筋更嫩，复绞会升温。抓住木柄画圈，近看不同孔径的出料。成型后做法和重量固定，散绞可以现点现做。')}
  ${row('给车队备餐','在餐厅选团餐，按份数备齐同批经典或薄脆肉饼。开店预付协作费，先做领队试餐。配齐小票、用对托盘、单层且评分至少 75 才能收款。余量由协作厨房按样品制作。')}
  ${row('熟客招牌单','第二天由你决定班尼的汉堡。放入夹层与酱料，做出让他满意的搭配。以后可在账房或餐厅重做肉馅。再遇到这张单，用同品种、同部位比例和同绞盘的肉馅可获得额外餐费。')}
  ${row('熟成与损耗','开启熟成会提升早期风味，并减少重量。留意保鲜天数，暴雨可能造成停电。用不完的整批部位可转售。')}
  ${tip('生长、妊娠和烹饪时间经过压缩，游戏数值仅用于模拟，不作为现实养殖和食品安全指导。')}`,
 grill:()=>`
  <h3>一张小票，一份汉堡</h3>
  <p>先看肉馅批次、做法和层数。面包可直接放底，也可先放上烘架，再取回装配盘。双层要做两块肉饼。顾客要的芝士可以铺在肉上，也能冷放到盘中。</p>
  ${row('芝士随肉装盘','点小票上的芝士，肉饼上会铺一片。煎台和装盘分别计数。双层堡记得给两块都铺上，夹心里的切达另算。翻面、换炉和回锅都能保留。按 Q 看芝士受热软化，V 近看汉堡。')}
  ${row('食客来信','每天有两封来信，也可以把以前的招牌挂回黑板。照自己定的小票做，满足客人的口味和评分才盖章。自种配菜另奖 $3。集齐 4 枚、8 枚有奖金。团餐和来信只能选一种预订。')}
  ${row('铁板与炭烤','点烤位或按 1 / 2 / 3 切换。左右铁板共用火力，炭烤独立。旋钮有余热，关火不会立即降温。')}
  ${row('直接操铲','在全景中按住肉饼压煎，向上划翻面，拖到空烤位换炉或拖到装配盘上。Shift ＋ 1 / 2 / 3 也能移到空烤位。炭烤纹会留在接触过烤网的那一面。')}
  ${row('观察与测量','观察边缘、蒸汽和焦色，听油脂声。翻面才能看到贴锅那面。使用探针读取中心温度，温度计只短时显示读数。')}
  ${row('炸炉','先看小票上的切法和盐量。选好油温再装篮，按空格或上下拖动下锅和提篮，左右抖散。观察气泡和颜色，提起沥油后还可复炸。调味后装盒。')}
  ${row('饮料机','选杯型、口味和冰量。空杯可以左右滑动换口味。按住手柄或空格出饮，松开停流。等泡沫消退，按住「慢速补杯」或 Shift ＋ 空格补到红线，再封杯装盘。换工位不会停止铁板和油锅加热。')}
  ${row('配料与交付','下肉后可以同时摆盘或做配餐。把肉移到面包上，按小票加菜、挤酱、盖面包再出餐。撤回一层可把肉移回空烤位。')}
  ${tip('模拟绞肉以中心达到 71.1 °C 为最低食安条件。游戏没有自动翻面、熟度条和出锅提醒。试煎也会消耗原料。试吃后可以转动切开的肉饼。出餐后点「看切面」可逐块回看。','Thermometer')}
  ${title('肉饼工艺')}${Object.values(styles).map(v=>row(v.name+' · '+v.g+' g',v.info)).join('')}`,
 keys:()=>`
  ${title('牧场')}
  ${[['前后走 / 转身跟拍','W S / A D 或方向键'],['步行时横移','Q / R'],['抬头 / 低头 / 回正','PgUp / PgDn / Home'],['奔跑 / 驾车制动','Shift / 空格'],['交互 / 上下车','E'],['第一 / 第三人称','V'],['地图 / 手册','M / H'],['步行或驾驶脱困','U，或地图内点脱困'],['退出面板 / 暂停','Esc']].map(([a,k])=>kv(a,k)).join('')}
  ${title('厨房')}
  ${[['切换烤位','1 · 2 · 3'],['下肉 / 翻面','F'],['压肉 / 加盖','P / L'],['探针 / 装盘','T / R'],['加盐 / 黑胡椒','S / B'],['检查当前烤位 / 汉堡','Q / V'],['撤回一层 / 盖面包','Z / C'],['交付','Enter'],['炸篮升降 / 按住出饮','空格'],['慢速补杯','Shift ＋ 空格'],['伙伴与分工','G']].map(([a,k])=>kv(a,k)).join('')}
  ${tip('摇杆上下走、左右转，镜头会跟随，拖动可微调。放牧全景按地图方向走，按 V 切到近景跟拍。多人协作中打开菜单仍会计时。','Joystick')}`
};
export function guide(key='start'){
 return dialog('经营手册','RANGE HANDBOOK',tabs({start:'第一天',trail:'放牧',ranch:'养牛',grill:'厨房',keys:'操作'},key,'manual')+'<div class="prose">'+guides[key]()+'</div>',{cls:'medium',icon:'BookOpen',foot:b('back','合上手册','Check','prime full')});
}
export function accountBox(platform,save,status){
 const a=platform.info;
 const user=a.user;
 const name=esc(user?.name||a.label);
 const net=a.ready;
 const local=a.kind==='node';
 const linked=net&&!!user&&!user.isGuest;
 const label=local?'服务器存档':'云存档';
 const peer=local?'本机演示服务器':user?.isGuest?'游客身份':'VibeHub 账号';
 const record=save?'第 '+save.day+' 天 · '+clock(save.minute)+' · '+money(save.money):'没有本机进度';
 return dialog('存档与账号','RANGE RECORDS',
  row(name,net?peer:a.error?'连接不可用':'正在连接…',!net?b('retry','重连','RefreshCcw'):local?'':linked?b('logout','退出','LogOut'):b('login','登录','LogIn','prime'),'UserRound')+
  title('此浏览器')+row(record,status||'自动保留最近一次经营进度',b('export','导出','Download','',!save),'HardDrive')+
  '<div class="bar">'+b('import','从文件恢复','Upload')+b('restart','新建牧场','RotateCcw','danger',!save)+'</div>'+
  title(label)+tip(local?'同一浏览器使用独立存档密钥。清除站点数据前，请导出备份。':linked?'登录后可以手动上传或恢复云端的经营进度。':'游客可以联机协作，进度仅保留在此浏览器。登录 VibeHub 可使用云存档。','Cloud')+
  '<div class="bar">'+b('sendSave','上传进度','Upload','',!save||!linked)+b('loadSave','读取'+label,'Download','',!linked)+'</div>'+
  '<input id="saveFile" type="file" accept=".json,application/json" hidden>',{cls:'medium'});
}

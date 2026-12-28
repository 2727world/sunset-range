import {clock,dateOf,styles} from '../core/catalog.js';
import {pregnancyNights,serviceFee} from '../core/herd.js';
import {routeLength,trip} from '../core/highway.js';
import {fuelNeeded} from '../core/route.js';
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
  tip(({low:'降低分辨率和远景植被密度，关闭实时阴影和泛光，适合低功耗设备。',medium:'保留太阳光阴影，降低分辨率，关闭全屏泛光。',high:'开启动态阴影、接触阴影、色调映射和高光泛光。'})[prefs.quality],'Camera')+
  row('环境与操作音效','牧场风雨、脚步、引擎、煎肉和餐铃',b('sound',prefs.sound?'已开启':'已关闭',prefs.sound?'Volume2':'VolumeX',prefs.sound?'selected':''))+
  row('界面动效','关闭后缩短相机过渡',b('motion',prefs.motion?'标准':'减少','',''))+
  row('移动控制','摇杆左右转身，镜头跟随人物',b('control',prefs.touch==='auto'?'自动':prefs.touch==='on'?'常显':'隐藏','Joystick'))+
  field('视角灵敏度　<span id="senseNum">'+prefs.sensitivity.toFixed(1)+'</span> ×','<input type="range" aria-label="视角灵敏度" id="sensitivity" min="0.4" max="2" step="0.1" value="'+prefs.sensitivity+'">')+
  row('画面显示','浏览器授权后可切换全屏',b('full','切换全屏','Maximize')),{cls:'medium',foot:b('back','完成','Check','prime full')});
}
const routeCard=e=>{
 const line=trip(e);
 return row(line.name+' · '+routeLength(e)+' m',line.stops.map(a=>a[1]).join(' → ')+'。油量至少 '+fuelNeeded(e)+' L，基础运费 '+money(line.base)+'，准时目标 '+line.limit+' 秒。','','Truck');
};
const hotkeys=(name,keys)=>'<section><h3>'+name+'</h3>'+keys.map(([a,k])=>'<div><span>'+a+'</span><kbd>'+k+'</kbd></div>').join('')+'</section>';
const guides={
 start:()=>`
  <h3>天亮巡栏，日落开店</h3>
  <p>你接手了四头牛和一家公路餐厅。每天 17:00 开门，23:00 停止接新客。开局已有 2 kg 绞肉，可以直接做第一晚的生意。</p>
  ${row('早上 · 去围场','打开木门，跟着牛到草坡和溪边。未断奶的小牛要留栏喂奶。开局黑莓已怀孕，第 3 天会生下第一头小牛。',b('manual/trail','怎么放牧','','slim'),'HandHeart')}
  ${row('白天 · 下地或送货','到农场收草、种菜，或从地图进车库，开皮卡送两站干草赚运费。',b('manual/haul','怎么送货','','slim'),'Truck')}
  ${row('下午 · 准备肉饼','打开牛肉账查看余量。想亲手制饼，去制饼台取肉、切丁、手摇绞肉，再称重压模。',b('manual/prep','制饼流程','','slim'),'Beef')}
  ${row('晚上 · 接单营业','打开餐厅，选主推肉馅、价格和接待上限。也可以先回复一封食客来信，挑战熟客口味。',b('manual/grill','进厨房','','slim'),'Store')}
  ${row('打烊 · 看账单','下锅时记成本，采购时才付钱。打烊看盈余和现金变动，连续两晚用尽周转金仍欠费会破产。','','Receipt')}
  ${row('多人一起经营','用房间码邀请伙伴，2 至 4 人全部准备后出发。共用牧场、库存和收入，个人存档单独保留。房主决定开店、换桌和换日。','','Users')}`,
 breed:()=>`
  <h3>第一头小牛怎么来</h3>
  <p>点「围场 → 牛群繁育」。新牧场里的黑莓已经配好种，照料她并过两晚，第 3 天早上就能见到小牛。</p>
  ${row('1　选母牛','名字下面标着「可配种」的母牛能预约。已怀孕的看预产日，未成年的要继续养。可以等黑莓产后再配，也可以在「集市 → 买牛」选择适龄母牛。','','HandHeart')}
  ${row('2　把条件补齐','需要满 17 月龄、体重 410 kg、健康 72、心情 50，另有 1 个空栏和 '+money(serviceFee)+'。橙色项目还未达标。生病请兽医，心情差可以刷毛、散步。','','ClipboardCheck')}
  ${row('3　选种源，确认预约','种公牛由服务站提供，自家可以不养。切换品种会显示小牛的油花潜力范围。确认扣款后，为小牛预留一个栏位。','','Beef')}
  ${row('4　等产犊','新预约经过 '+pregnancyNights+' 个游戏夜产犊。喂食补水、清洁、照常营业，每过一晚倒计时减少 1。旧预约以画面上的预产日为准。','','Sunrise')}
  ${row('5　喂第一瓶奶','点母牛名下的「喂奶」。按住空格或把奶瓶往上推，等小牛喝一口再松开，喂三口。未满 3 月龄时每天喂 1 份代乳料。','','Milk')}
  ${tip('新买的适龄母牛默认留养，价格不含配种费。买牛本身也占一栏，买前最好有两个空栏。','Fence')}`,
 haul:()=>`
  <h3>把 8 捆干草送到两站</h3>
  <p>在单人牧场点「地图 → 车库」选线。每天一单，21:00 后停止接单。也可选择帮邻场装车，两种委托每天只能接一种。联机时可以一起装车。</p>
  ${row('帮邻场装车','把 6 组货物装满 4×4 货斗，向右拉紧两根绑带，收入 $58。可以拖放，R 旋转，方向键移动，空格放下。H 看装车图。点已放的货物可搬回。','','Boxes')}
  ${row('自己加油','拖油枪到加油口，按住扳机、松开结账。键盘可以按住空格接枪，松开再按住加油。每升 $0.30，满箱自动停。','','Fuel')}
  ${routeCard(true)}${routeCard(false)}
  ${row('1　装货出发','按 E 或点「装车」，等货物固定。先直行，到路口后白松湖线向左转，红岩谷线向右转。','','Package')}
  ${row('2　沿公路行驶','W 加速，S 倒车，A / D 转向，空格制动。触屏用摇杆和制动按钮。小地图的亮点是车，空心圆是货站。','','Route')}
  ${row('3　两站签收','提前减速，贴右侧驶入黄色收货框。停稳后按 E 或点「卸货」。每站卸 4 捆，第二站签收后自动回牧场。','','PackageCheck')}
  ${row('4　结算运费','按时送完奖 $18。平稳奖最高 $18，每次严重碰撞扣 $6。超时也能继续交货，基础运费不变。','','Receipt')}
  ${tip('开过站可以倒车。卡住时按 U 或点「脱困」把车扶正。中途退单不会结算运费，已经用掉的油和时间会保留。','Truck')}`,
 trail:()=>`
  <h3>第一次放牛，先让它们自己走</h3>
  <p>围场选「开门放牧」，按 E 打开木门。刚出门默认自由放养，牛会挑草坡和溪水。可以慢慢跟着，也可以直接点下方地点带队。</p>
  ${row('1　选吃草的路','西坡苜蓿风味好，东坡吃得快。每头成牛吃 6.2 份草，不足 6 月龄吃 3.3 份。当天吃过日粮的牛只散步和喝水。','','Leaf')}
  ${row('2　跟它们走一段','点地面、用摇杆或 WASD 移动。在牛身边慢走 11 秒，归栏后增加信任。近距离同行也会巡检。单独散步不占放牧机会。',b('manual/ramble','和牛玩','','slim'),'Footprints')}
  ${row('3　到白石溪饮水','点溪边，等牛沿河排开。看到饮足数齐了再走，溪水不扣水罐。热天可以顺道去山脊歇脚。','','Droplets')}
  ${row('4　找回掉队牛','点名字让牛停留，再点让它跟上。按空格吹短哨集合，R 派麦粒接回最远的牛，F 切换带队和自由放养。联机可以分队或集群。','','Dog')}
  ${row('5　一起回家','点木门归栏，入栏数齐了再按 E 清点。提前收队会保留吃掉的草和拍到的照片，没吃饱的牛回去补日粮。','','Fence')}
  ${tip('放牧省下料仓存粮。幼犊未满 3 个月、当天就诊或健康低于 45 的牛留在围场照料。','HandHeart')}`,
 ramble:()=>`
  <h3>散步路上可以做什么</h3>
  <p>这些互动都可以略过。长按、拖动和点地点在手机上同样可用。</p>
  ${row('叫一头牛来','下马后，长按牛或牛名，或按 C 叫最近的一头。留意它把哪里凑到手边，在头上滑动或按住绒顶、额头、鼻梁（1 / 2 / 3）。空格也能轻抚。三次里摸到偏好位置，就记作一次默契。','','HandHeart')}
  ${row('结绳与牛铃','同一天只记一次，不必连续。第 1 天得到结绳，第 3 天系上铜铃，受过训练的小牛跟队快跑也不掉队。第 7 天多一枚四叶扣。个体档案会记住它的习惯。','','Leaf')}
  ${row('给麦粒抛飞盘','门外步行时按住 T 或飞盘键，横拖瞄准，松开抛出。留意风偏，距离太远时麦粒只能落地捡。当天接住 3 次后接牛更快。','','Disc3')}
  ${row('骑马巡牧','按 X 唤马，等马靠近后自动上鞍。Shift 快跑，靠近幼牛时慢一点。再按 X 下马，马在原地等你。','','Footprints')}
  ${row('分牛进花甸','骑马出门，靠近自己带领的牛按 B，绕到蓝色蹄印处，从侧后方缓慢靠近。进入黄旗圈后退开等它站稳。再按 B 随时结束。','','Fence')}
  ${row('野餐与茶歇','点松林山脊，下马停稳按 E 坐下。空格喝茶恢复体力，F 吃木屋打包的便当，E 起身。队友共享每日收益。没带便当也能喝茶。','','Coffee')}
  ${row('小镇报社约拍','P 举起相机，A / D 换牛，W / S 变焦，拖动画面选角度，空格或回车按快门。每天可赚一次 $12–22。相册在本机保留最近 6 张。',b('photos','相册','','slim'),'Camera')}`,
 shed:()=>`
  <h3>进牛舍，铲旧料再换干草</h3>
  <p>从牛舍或水井走进作业区。用 WASD、摇杆、点击标记走近，或按 E 走到下一处。按住工具或空格完成一次动作，松开再继续。</p>
  ${row('铲起、运走','从旧垫料向上拖动草叉，装入手推车。推到左侧绿色堆肥箱翻斗。可以分几趟倒，全部运完最多得 2 袋堆肥。','','Shovel')}
  ${row('抱草、横扫铺平','倒完旧垫料，在干草堆取草，回到空位逐处铺好。中途离开保留当天进度，已做的清洁会生效。','','Wheat')}
  ${row('汲水、开阀','按 1 到井泵，每次最多打 4 份，水罐上限 24 份。按 2 到水槽，每次最多供 4 头牛饮水，只扣实际用量。','','Droplets')}
  ${row('送到菜园','到农场选菜畦。沿两行拖动，逐株播种、浇水、撒肥或采收。也可按 1–6 选位、空格动手。完整一畦只结算一次。','','Sprout')}
  ${row('清洗与保养','到洗消台，用海绵擦掉每个油点，按住冲净归架。保养时向下刮焦垢，再顺时针拧紧两颗螺栓。完成后才付 $12。','','Hammer')}`,
 ranch:()=>`
  <h3>牛肉风味从围场开始</h3>
  <p>每头牛都有自己的血统、月龄、油花潜力和健康记录。小牛需要时间长大。母牛怀孕会占用一个空栏，开局的黑莓即将产犊。</p>
  ${row('先选日粮或放牧','今天想吃鲜草，就先出门放牧。舍饲用收来的干草和料仓日粮。自动饲喂机只在收工时给还没进食的断奶牛补干草，可在牛舍关闭。',b('manual/trail','去放牧','','slim'),'Leaf')}
  ${row('亲手喂食','选好日粮，向上拖料盆或按住空格，等牛低头吃一口再松开。连喂三口能增进信任和心情。不到三个月的幼犊用奶瓶。第一口领整份日粮，中途离开会留给牛吃，队友也可接着喂。')}
  ${row('东坡收割','农场里开拖拉机。点 1–4 号垄对正车头，按空格放下割台，W 前进。每垄八段，割完会打捆。草长到七成就能割，等到全熟收得更多。喂干草或草谷混饲会优先用自收干草。')}
  ${row('餐厅菜园','选菜畦播种，先给牛留足饮水，再给土地浇水。浇透后过夜生长一天，阵雨天不用浇。牛舍垫料堆肥让一茬多收两份。自种的土豆送到炸炉，其他作物可夹进汉堡。')}
  ${row('换料要循序渐进','草饲增加牧草风味，谷物有助增重与油花。从干草直接切到高谷物日粮会增加应激。')}
  ${row('照顾饮水和清洁','天气会改变草量、饮水和患病风险。轮换围场，定期清扫牛舍。',b('manual/shed','牛舍操作','','slim'))}
  ${row('四头牛够开店吗','开局雪线达标，黑莓留养待产，胡桃在育肥，奶糖还是幼犊。冷库的「供需推算」会算出自养肉能接上几晚，留养标记可在出栏合同页调整。')}
  ${row('自养优先','成牛满 17 月龄、440 kg、健康 65，且未孕、当天未就诊，才可签约。可全留，也可留两成或 8%，余量由加工场分销。外采适合应急和尝试特殊品种。')}
  ${tip('生长、妊娠和烹饪时间经过压缩，数值仅供游戏使用。')}`,
 prep:()=>`
  <h3>从一头牛到一盘肉饼</h3>
  <p>开局 15,600 克来自以往的出栏牛。其中 2,000 克已绞好，分两包可煎 13 块经典手拍。牛肉够用时可以跳过外采。</p>
  ${row('冷链分包','签约后两天交货，首包最多 4.2 kg，余量在代冻仓保管 224 天，按实际需要取肉。取货和解冻要预留 100 分钟。合并同源鲜肉时保留最早的到期日。')}
  ${row('按批查账','「牛肉账」里的在手重量包括代冻和加工中，先不算在途。点耳标或外采批次，看还剩几克、能直接煎几块、售出多少。鲜肉加工后的块数按保留油花估算。点「用完」回看近期记录。')}
  ${row('1　取肉和分切','选做法再选块数，秤会算进修整损耗。上砧板后沿刀线切条、切丁，也能按空格逐刀切。')}
  ${row('2　手摇绞肉','把肉拖进料斗或按 E 投料，抓住木柄顺时针转圈，每勺一圈。也能按空格逐格操作。去筋更嫩，复绞会升温。')}
  ${row('3　称重压模','点秤分份，下拉压模，上滑托盘入柜。成型后做法和重量固定，散绞可以现点现做。绞好的肉只保鲜两天。')}
  ${row('给车队备餐','在餐厅选团餐，按份数备齐同批经典或薄脆肉饼。开店预付协作费，先做领队试餐。配齐小票、用对托盘、单层且评分至少 75 才能收款。余量由协作厨房按样品制作。')}
  ${row('熟客招牌单','第二天由你决定班尼的汉堡。放入夹层与酱料，做出让他满意的搭配。以后可在账房或餐厅重做肉馅。再遇到这张单，用同品种、同部位比例和同绞盘的肉馅可获得额外餐费。')}
  ${row('熟成与损耗','开启熟成会提升早期风味，并减少重量。留意保鲜天数，暴雨可能造成停电。用不完的整批部位可转售。')}
  ${tip('生长、妊娠和烹饪时间经过压缩，游戏数值仅用于模拟，不作为现实养殖和食品安全指导。')}`,
 grill:()=>`
  <h3>一张小票，一份汉堡</h3>
  <p>先看肉馅批次、做法和层数。面包可直接放底，也可先放上烘架，再取回装配盘。双层要做两块肉饼。顾客要的芝士可以铺在肉上，也能冷放到盘中。</p>
  ${row('小票就是操作单','点肉饼选择批次和做法，点配料直接添加。橙色表示在做，绿色对勾表示已装盘。点「核对」查缺项和多加的食材。要加量请用自选配料。')}
  ${row('芝士随肉装盘','点小票上的芝士，肉饼上会铺一片。煎台和装盘分别计数。双层堡记得给两块都铺上，夹心里的切达另算。翻面、换炉和回锅都能保留。按 Q 看芝士受热软化，V 近看汉堡。')}
  ${row('食客来信','每天有两封来信，也可以把以前的招牌挂回黑板。照自己定的小票做，满足客人的口味和评分才盖章。自种配菜另奖 $3。集齐 4 枚、8 枚有奖金。团餐和来信只能选一种预订。')}
  ${row('铁板与炭烤','点烤位或按 1 / 2 / 3 切换。左右铁板共用火力，炭烤独立。旋钮有余热，关火不会立即降温。')}
  ${row('直接操铲','在全景中按住肉饼压煎，向上划翻面，拖到空烤位换炉或拖到装配盘上。Shift ＋ 1 / 2 / 3 也能移到空烤位。炭烤纹会留在接触过烤网的那一面。')}
  ${row('观察与测量','观察边缘、蒸汽和焦色，听油脂声。铁板上会冒油泡，炭烤时油滴落在炉网下。翻面才能看到贴锅那面。使用探针读取中心温度，温度计只短时显示读数。')}
  ${row('炸炉','先看小票上的切法和盐量。选好油温再装篮，按空格或上下拖动下锅和提篮，左右抖散。观察气泡和颜色，提起沥油后还可复炸。调味后装盒。')}
  ${row('饮料机','选杯型、口味和冰量。空杯可以左右滑动换口味。按住手柄或空格出饮，松开停流。等泡沫消退，按住「慢速补杯」或 Shift ＋ 空格补到红线，再封杯装盘。换工位不会停止铁板和油锅加热。')}
  ${row('配料与交付','下肉后可以同时摆盘或做配餐。把肉移到面包上，按小票加菜、挤酱、盖面包再出餐。撤回一层可把肉移回空烤位。')}
  ${tip('模拟绞肉以中心达到 71.1 °C 为最低食安条件。游戏没有自动翻面、熟度条和出锅提醒。试煎也会消耗原料。试吃后可以转动切开的肉饼。出餐后点「看切面」可逐块回看。','Thermometer')}
  ${title('肉饼工艺')}${Object.values(styles).map(v=>row(v.name+' · '+v.g+' g',v.info)).join('')}`,
 keys:()=>`
  <div class="guide-keys">
  ${hotkeys('走路与视角',[['前后走 / 转向','W S / A D'],['横移','Q / R'],['跑步','Shift'],['抬头 / 低头','PgUp / PgDn'],['镜头回正','Home'],['切换视角','V']])}
  ${hotkeys('常用操作',[['交互 / 上下车','E'],['地图','M'],['脱困','U'],['手册','H'],['分工与伙伴','G'],['返回 / 暂停','Esc']])}
  ${hotkeys('公路送货',[['前进 / 倒车','W / S'],['左转 / 右转','A / D'],['制动','空格'],['装车 / 卸货','E']])}
  ${hotkeys('牧场带队',[['开门 / 清点','E'],['草坡 / 溪边','1 · 2 / 3'],['归栏 / 山脊','4 / 5'],['吹哨 / 停队','空格 / Q'],['自由放养 / 牧犬接牛','F / R'],['全景 / 跟随','V']])}
  ${hotkeys('散步互动',[['骑马 / 分牛','X / B'],['呼唤 / 摸头','C / 空格'],['飞盘 / 相机','T / P'],['坐下 / 起身','E'],['喝茶 / 吃饭','空格 / F']])}
  ${hotkeys('牛舍与车库',[['下一处 / 动手','E / 空格'],['井泵 / 水槽','1 / 2'],['查看全舍','V'],['旋转 / 放货','R / 空格'],['装车图','H']])}
  ${hotkeys('煎台',[['换烤位','1 / 2 / 3'],['下肉 / 翻面','F'],['压肉 / 锅盖','P / L'],['测温 / 装盘','T / R'],['盐 / 黑胡椒','S / B'],['近看肉饼 / 汉堡','Q / V']])}
  ${hotkeys('配餐与交付',[['升降炸篮','空格'],['按住接饮料','空格'],['慢速补杯','Shift + 空格'],['撤回一层','Z'],['盖面包','C'],['出餐','Enter']])}</div>
  ${tip('触屏用摇杆前后走、左右转。镜头跟随转身，拖动可微调。多人协作中打开菜单仍会计时。','Joystick')}`
};
export function guide(key='start'){
 const chapters={start:'入门',ranch:'养牛',breed:'繁育',trail:'放牧',ramble:'散步',shed:'日常',haul:'车库',prep:'制饼',grill:'厨房',keys:'按键'};
 return dialog('经营手册','RANGE HANDBOOK',tabs(chapters,key,'manual')+'<div class="prose">'+guides[key]()+'</div>',{cls:'medium manual-guide',icon:'BookOpen',foot:b('back','合上手册','Check','prime full')});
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

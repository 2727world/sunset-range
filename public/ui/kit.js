import {
 ArrowRight,ArrowLeft,ArrowUpRight,ChevronDown,ChevronRight,Check,CheckCheck,Clock,BookOpen,Settings2,UserRound,Users,Cloud,Volume2,VolumeX,
 Radio,CassetteTape,AudioLines,RadioTower,Headphones,Mic,Square,SkipBack,SkipForward,PhoneCall,Map,MapPin,Truck,Car,Camera,Focus,Sunrise,Sunset,Sun,Wind,CloudRain,SunDim,Snowflake,Beef,Milk,Wheat,Droplets,HandHeart,Brush,HeartPulse,
 X,Maximize,Minimize,Menu,Play,Pause,RotateCcw,RotateCw,Download,Upload,Save,ClipboardList,Coins,Store,Trophy,ShoppingBasket,
 Wallet,Star,ChartNoAxesCombined,Receipt,NotebookPen,Utensils,Flame,ChefHat,Beaker,Layers3,Plus,Minus,CheckCircle2,XCircle,
 AlertTriangle,CircleHelp,Info,MousePointer2,Joystick,Keyboard,Eye,DoorOpen,BedDouble,Home,Coffee,Fuel,ShowerHead,
 Leaf,Footprints,Tractor,Fence,Factory,Boxes,Warehouse,Package,PackageCheck,Hammer,Scale,SlidersHorizontal,Calculator,
 CookingPot,HandPlatter,Trash2,Undo2,Timer,AlarmClock,RefreshCcw,LoaderCircle,Copy,Link,LogOut,LogIn,History,HardDrive,
 Thermometer,FlipVertical2,Sandwich,Drumstick,Diamond,Salad,CupSoda,CircleDot,ArrowDownToLine,ArrowUpFromLine,
 BadgeDollarSign,ShoppingCart,Route,Send,Search,ZoomIn,ZoomOut,Music2,Dot,Lock,Rotate3d,Move,Hand,PanelTopOpen,ClipboardCheck,Carrot,MapPinned,Dog,PawPrint,Disc3,Recycle,Shovel,Sprout,Sparkles,MoveVertical,Pickaxe,Construction,Waves,FlaskConical,Shirt
} from 'lucide';
const icons={ArrowRight,ArrowLeft,ArrowUpRight,ChevronDown,ChevronRight,Check,CheckCheck,Clock,BookOpen,Settings2,UserRound,Users,Cloud,Volume2,VolumeX,
 Radio,CassetteTape,AudioLines,RadioTower,Headphones,Mic,Square,SkipBack,SkipForward,PhoneCall,Map,MapPin,Truck,Car,Camera,Focus,Sunrise,Sunset,Sun,Wind,CloudRain,SunDim,Snowflake,Beef,Milk,Wheat,Droplets,HandHeart,Brush,HeartPulse,
 X,Maximize,Minimize,Menu,Play,Pause,RotateCcw,RotateCw,Download,Upload,Save,ClipboardList,Coins,Store,Trophy,ShoppingBasket,
 Wallet,Star,ChartNoAxesCombined,Receipt,NotebookPen,Utensils,Flame,ChefHat,Beaker,Layers3,Plus,Minus,CheckCircle2,XCircle,
 AlertTriangle,CircleHelp,Info,MousePointer2,Joystick,Keyboard,Eye,DoorOpen,BedDouble,Home,Coffee,Fuel,ShowerHead,
 Leaf,Footprints,Tractor,Fence,Factory,Boxes,Warehouse,Package,PackageCheck,Hammer,Scale,SlidersHorizontal,Calculator,
 CookingPot,HandPlatter,Trash2,Undo2,Timer,AlarmClock,RefreshCcw,LoaderCircle,Copy,Link,LogOut,LogIn,History,HardDrive,
 Thermometer,FlipVertical2,Sandwich,Drumstick,Diamond,Salad,CupSoda,CircleDot,ArrowDownToLine,ArrowUpFromLine,
 BadgeDollarSign,ShoppingCart,Route,Send,Search,ZoomIn,ZoomOut,Music2,Dot,Lock,Rotate3d,Move,Hand,PanelTopOpen,ClipboardCheck,Carrot,MapPinned,Dog,PawPrint,Disc3,Recycle,Shovel,Sprout,Sparkles,MoveVertical,Pickaxe,Construction,Waves,FlaskConical,Shirt};
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const markup={};
export function ico(name,size=20,cls=''){
 if(!name)return '';
 const path=markup[name]??=(icons[name]||icons.CircleDot).map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('');
 return '<svg class="ic '+cls+'" viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
}
export const button=(action,label,icon,cls='',disabled=false,hint='')=>`<button type="button" data-c="${esc(action)}" class="btn ${cls}" ${disabled?'disabled':''}${hint?' title="'+esc(hint)+'" aria-label="'+esc(hint)+'"':''}>${ico(icon)}${label}</button>`;
export const iconBtn=(cmd,icon,hint,cls='')=>button(cmd,'',icon,'solo '+cls,false,hint);
export const set=(id,s)=>{const e=document.getElementById(id);if(e&&e.textContent!==String(s))e.textContent=String(s)};
const dollars=new Intl.NumberFormat('en-US'),change=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
export const money=n=>{
 const pennies=Math.round(n*100);
 return (pennies<0?'−':'')+'$'+(pennies%100?change:dollars).format(Math.abs(pennies)/100);
};
export const starRow=n=>'<span class="stars">'+Array.from({length:5},(_,i)=>ico('Star',19,i<n?'filled':'empty')).join('')+'</span>';
export const metric=(title,v,foot='')=>`<div class="metric"><small>${title}</small><b>${v}</b>${foot?'<small>'+foot+'</small>':''}</div>`;
export const stat=(title,v,bad=25)=>`<div class="stat ${v<bad?'warning':''}"><div><span>${title}</span><b>${Math.round(v)}</b></div><i><s style="width:${Math.max(0,Math.min(v,100))}%"></s></i></div>`;
export const kv=(k,v,cls='')=>`<div class="kv ${cls}"><span>${k}</span><b>${v}</b></div>`;
export const row=(label,body,cta,icon='')=>`<div class="row">${ico(icon,21)}<div class="flex"><b>${label}</b><small>${body}</small></div>${cta||''}</div>`;
export const tabs=(labels,key,cmd)=>'<div class="tabs">'+Object.entries(labels).map(([id,name])=>button(cmd+'/'+id,name,'',id===key?'on':'')).join('')+'</div>';
export const tip=(body,icon='Info')=>`<div class="tip">${ico(icon,18)}<span>${body}</span></div>`;
export const title=(txt,aside='')=>`<div class="section"><strong>${txt}</strong><small>${aside}</small></div>`;
export const opt=(k,v,selected)=>`<option value="${esc(k)}" ${selected===k?'selected':''}>${esc(v)}</option>`;
export const field=(name,input)=>'<label class="field"><span>'+name+'</span>'+input+'</label>';
export function dialog(title,sub,body,{cls='',dismiss='back',foot='',side='',icon='',outside=''}={}){
 const close=dismiss?iconBtn(dismiss,'X','关闭','clear'):'';
 return `<section class="scrim ${cls}" role="presentation">${outside}<article class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
  <header>${ico(icon,30)}<div class="flex"><small class="overline">${sub}</small><h2>${title}</h2></div>${side}${close}</header>
  <div class="sheet-body">${body}</div>${foot?'<footer>'+foot+'</footer>':''}</article></section>`;
}
export const duration=(n)=>Math.floor(Math.max(n,0)/60)+':'+String(Math.floor(Math.max(0,n))%60).padStart(2,'0');
export const groupNames={bun:'面包',cheese:'芝士',veg:'夹层',sauce:'酱料',side:'配餐'};
export const groupIcons={bun:'Sandwich',cheese:'Layers3',veg:'Salad',sauce:'Beaker',side:'CupSoda'};
export const weatherIcons={clear:'Sun',wind:'Wind',rain:'CloudRain',heat:'SunDim',frost:'Snowflake'};
export const brandMark=`<svg viewBox="0 0 168 70" fill="currentColor" aria-hidden="true">
 <path d="M1 3Q11 25 55 20Q63 13 72 17L84 14L96 17Q105 13 113 20Q157 25 167 3Q165 27 126 30L109 32L118 35L108 40L102 37L100 44L96 53Q100 64 90 65L84 68L78 65Q68 64 72 53L68 44L66 37L60 40L50 35L59 32L42 30Q3 27 1 3ZM64 29L74 37L77 43L71 40ZM104 29L94 37L91 43L97 40ZM76 54L84 52L92 54L90 60L84 58L78 60Z" fill-rule="evenodd"/>
 </svg>`;

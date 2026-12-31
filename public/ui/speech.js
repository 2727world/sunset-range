import {esc,button as b,ico} from './kit.js';
import {script,quote} from '../core/script.js';
import {people} from '../core/catalog.js';
import {applicants} from '../core/staff.js';
import {lostNotice} from '../core/stray.js';
import {crowd} from '../core/community.js';
import {durationOf} from '../voice.js';

// The quoted sentence always matches its audio. Variable addresses, prices
// and instructions are printed separately and never sent to a speech API.
export function spoken(id,key,channel='room',bed=''){
 const line=quote(id,key);
 if(!line)return '';
 return '<span lang="zh-CN" data-speaker="'+esc(id)+'" data-cue="'+esc(key)+'" data-channel="'+esc(channel)+'" data-bed="'+esc(bed)+'">'+esc(line)+'</span>';
}
export function greetingKey(s,id,atHome=false){
 if(s.today.invited===id)return 'ready';
 const done=crowd(s).find(q=>q.id===id);
 if(done){
  if(done.reason==='calf'&&quote(id,'found'))return 'found';
  if(id!=='ben'||done.reason==='wind')return 'thanks';
 }
 return atHome?'street':'hello';
}
export function askKey(s,v,topic){
 const {id,task}=v;
 if(topic==='dinner'&&(s.today.invited===id||v.field&&s.today.porch===v.field))return 'ready';
 if(topic==='hello')return greetingKey(s,id,v.atStreet||v.here);
 if(topic==='work'&&task){
  const key=task.key;
  if(key==='letter')return task.done?'ready':'dinner';
  if(task.done)return key==='calf'&&quote(id,'found')?'found':greetingKey(s,id,true);
  if(id==='tom'&&key==='calf'&&lostNotice(s).name==='榛子'&&task.field==='willow')return 'hazel';
  if(quote(id,key))return key;
 }
 return quote(id,topic)?topic:'hello';
}
export function castPreview(active,prefs){
 const name=people[active]||applicants[active],key=people[active]?'call':'hello';
 const blocked=!prefs.sound||!prefs.voice;
 const choices=Object.keys(script).map(id=>b('audition/'+id,(people[id]||applicants[id]).name,'',id===active?'slim selected':'slim')).join('');
 const title=blocked?'开启音效和人物语音即可试听':name.job+' · '+Math.ceil(durationOf(active,key))+' 秒';
 return '<section class="cast-audition"><div>'+choices+'</div><b>'+ico('AudioLines',17)+title+'</b><p>'+
  (blocked?esc(quote(active,key)):spoken(active,key))+'</p>'+b('repeatVoice','再听一次','Volume2','slim',blocked)+'</section>';
}

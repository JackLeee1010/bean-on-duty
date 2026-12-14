const offline = location.protocol === 'file:';
const role = document.body.dataset.role;
const databaseKey = 'bean-on-duty:market:v2';
const sessionKey = databaseKey + ':session:' + role;
let credentials;
try { credentials = JSON.parse(sessionStorage.getItem(sessionKey)); } catch {}
function remember(value) {
  credentials = value;
  try { sessionStorage.setItem(sessionKey,JSON.stringify(value)); } catch {}
}
const channel = offline && 'BroadcastChannel' in window ? new BroadcastChannel(databaseKey) : null;
function offlineAction(action,args) {
  if (action==='login') return BeanEngine.login(role,args.username,args.password);
  const actor = credentials && BeanEngine.login(role,credentials.username,credentials.password);
  const db = JSON.parse(localStorage.getItem(databaseKey) || 'null') || BeanEngine.initial();
  if (action==='view') return BeanEngine.view(db,actor);
  const result = BeanEngine.command(db,actor,action,args);
  try { localStorage.setItem(databaseKey,JSON.stringify(db)); }
  catch { throw new Error('浏览器存储已满，请使用联网演示或选择更小的图片。'); }
  channel?.postMessage('updated');
  return result;
}
async function api(action,args={}) {
  if (offline) {
    if (action==='view' || action==='login' || !navigator.locks) return offlineAction(action,args);
    return navigator.locks.request(databaseKey,()=>offlineAction(action,args));
  }
  const response = await fetch('/api',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({role,credentials,action,args}),cache:'no-store'
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '操作失败，请重试。');
  return data;
}
function onUpdate(refresh) {
  if (offline) {
    channel?.addEventListener('message',refresh);
    window.addEventListener('storage',event=>{ if (event.key===databaseKey) refresh(); });
  }
  window.addEventListener('focus',refresh);
  window.setInterval(refresh,offline ? 3000 : 2000);
}
const esc = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const fmt = time => new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'}).format(time);
const clockTime = new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'});
const money = value => '¥'+value;
const formatCode = (type,state) => type+'-'+proposal.details['编号'][state][0];
const designName = (type,state) => proposal.people[type][0]+' · '+proposal.details['编号'][state][1];

function orderProgress(order) {
  const breakable = {'正在组装':'正在<wbr>组装','骑手已取件':'骑手<wbr>已取件'};
  return '<ol class="order-arrow" aria-label="制作与交付进度">' + BeanEngine.steps[order.mode].map((label,index)=>{
    const status = index===order.step ? 'current' : index<order.step ? 'complete' : '';
    return '<li class="'+status+'"'+(status==='current'?' aria-current="step"':'')+'><strong>'+ (breakable[label] || label) +'</strong>'+
      (order.timestamps[index]?'<time title="'+fmt(order.timestamps[index])+'" datetime="'+new Date(order.timestamps[index]).toISOString()+'">'+clockTime.format(order.timestamps[index])+'</time>':'')+'</li>';
  }).join('')+'</ol>';
}
function orderEstimate(order) {
  if (order.step===BeanEngine.steps[order.mode].length-1) return '交付完成 · '+fmt(order.timestamps[order.step]);
  if (order.arrivalAt===null) return '最新送达时间待重新确认';
  if (order.mode==='pickup') {
    if (order.issue) return '预计 '+fmt(order.step<2 ? order.assembleAt : order.arrivalAt)+(order.step<2?' 装好':' 可自取');
    return order.step>=3 ? '现在可前往取餐台领取' : '预计 '+fmt(order.assembleAt)+' 装好';
  }
  const minutesLeft = Math.ceil((order.arrivalAt-Date.now())/60000);
  const remaining = order.step >= 3 ? (minutesLeft>0 ? ' · 约剩 '+minutesLeft+' 分钟' : ' · 已到预估时间，请关注进度') : '';
  return '预计 '+fmt(order.arrivalAt)+' 送达'+remaining;
}
function issueMarkup(order,customer=false) {
  if (!order.issue) return '';
  return '<div class="issue-box"><strong>'+BeanEngine.issues[order.issue.kind].label+' · '+esc(order.issue.reason)+'</strong>'+
    '<p>'+orderEstimate(order)+'</p>'+
    (customer && order.issue.kind==='failed' ? '<p>可等待门店重新安排，或改为到店自取并退回模拟运费。</p><button type="button" class="secondary" data-act="convert" data-value="'+esc(order.id)+'">改为到店自取</button>' :
    customer ? '<p>门店可处理后继续推进订单。</p><button class="secondary" type="button" data-act="check-order">刷新进度</button>' : '')+'</div>';
}
function loginForm(staff=false) {
  return '<form class="workflow-form" data-form="login"><label>账号<input name="username" required autocomplete="username"></label>'+
    '<label>密码<input name="password" type="password" required autocomplete="current-password"></label>'+
    '<p class="dialog-note">演示账号 <b>'+(staff?'shop':'demo')+'</b>　密码 <b>'+(staff?'shop59':'bean59')+'</b></p>'+
    '<button class="button" type="submit">登录'+(staff?'商家端':'客户端')+'</button></form>';
}
function loginData(form) {
  return {username:form.elements.username.value.trim(),password:form.elements.password.value};
}

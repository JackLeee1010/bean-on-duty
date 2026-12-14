const staffList = document.getElementById('staff-list');
const staffContent = document.getElementById('staff-content');
const staffAuth = document.getElementById('staff-auth');
const logout = document.getElementById('staff-logout');
const notice = document.getElementById('staff-notice');
let staffData = {orders:[],posts:[]};
let staffVersion = '';
let staffTab = 'orders';

function staffTicket(order) {
  const pickup = order.mode==='pickup';
  const mood = proposal.details['编号'][order.state];
  const complete = order.step===BeanEngine.steps[order.mode].length-1;
  const issueChoices = Object.entries(BeanEngine.issues).filter(([key])=>key!=='failed'||(!pickup&&order.step>=3));
  const reasonOptions = issueChoices.map(([key,issue])=>'<optgroup label="'+issue.label+'">'+issue.reasons.map(reason=>'<option value="'+key+'|'+esc(reason)+'">'+reason+'</option>').join('')+'</optgroup>').join('');
  const advance = complete ? '' : (order.issue?
    '<button class="button" type="button" data-staff="resume" data-id="'+order.id+'">恢复'+(pickup?'自取流程':'配送流程')+'</button>':
    '<form class="work-actions" data-job="advance" data-id="'+order.id+'">'+(pickup&&order.step===3?'<label>顾客取件码<input name="pickupCode" inputmode="numeric" placeholder="输入取件码" maxlength="5" required></label>':'')+
    '<button type="submit" class="button">'+BeanEngine.next[order.mode][order.step]+'</button></form>');
  return '<article class="ticket merchant-ticket"><div class="ticket-top"><b>'+designName(order.type,order.state)+' × '+order.quantity+'</b>'+
    '<span class="status-pill">'+(pickup?'到店自取':'模拟闪送')+'</span></div>'+
    '<p>'+formatCode(order.type,order.state)+' · 实付 '+money(order.paid)+(order.card?' · 卡券兑换':'')+'</p>'+
    orderProgress(order)+'<div class="details-grid"><div><b>配件清单 · 每套</b><p>角色主体 × 1（'+proposal.people[order.type][1]+'）</p>'+
    '<p>杯碟 × 1 · 表情面片 × 1（'+mood[3]+'）</p><p>'+mood[2]+'状态棒 × 1 · 双面工牌 × 1 · 外带盒 × 1</p></div>'+
    '<div><b>交付与备注</b><p>'+esc(order.point)+'</p><p>'+(pickup?'店员需核对顾客取件码':'联系电话 '+esc(order.phone))+'</p>'+
    '<p>备注 · '+esc(order.remark || '无')+'</p><p>'+orderEstimate(order)+'</p></div></div>'+
    issueMarkup(order)+advance+(complete?'':'<form class="work-actions issue-form" data-job="issue" data-id="'+order.id+'"><label>登记等待或异常<select name="reason" required><option value="">请选择原因</option>'+
    reasonOptions+'</select></label><button type="submit" class="secondary">更新异常</button></form>')+'</article>';
}

function renderStaff() {
  for (const button of document.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed',String(button.dataset.tab===staffTab));
  if (staffTab==='orders') {
    staffList.innerHTML=staffData.orders.length?staffData.orders.map(staffTicket).join(''):'<p class="empty-wall">暂无订单。客户端下单后会自动出现在这里。</p>';
  } else if (staffTab==='posts') {
    staffList.innerHTML=staffData.posts.length ? '<div class="review-grid">'+staffData.posts.map(post=>
      '<article class="wall-card review-card"><img src="'+post.image+'" loading="lazy" alt="待查看的晒图">'+
      '<div class="wall-copy"><div class="ticket-top"><strong>'+esc(post.name)+'</strong><small>'+fmt(post.time)+'</small></div>'+
      '<p>'+esc(post.text)+'</p>'+
      (post.featured?'<span class="status-pill">已精选</span>':'<button type="button" class="secondary" data-staff="feature-post" data-id="'+post.id+'">设为精选晒图</button>')+
      '</div></article>'
    ).join('')+'</div>' : '<p class="empty-wall">暂无晒图。顾客发布后，可以在这里设为精选。</p>';
  } else {
    const comments=staffData.posts.flatMap(post=>post.comments.map(comment=>
      '<article class="ticket"><div class="ticket-top"><strong>'+esc(comment.name)+'</strong><small>'+fmt(comment.time)+'</small></div>'+
      '<p>'+esc(comment.text)+'</p><p>来自 '+esc(post.name)+' 的晒图</p>'+
      (comment.featured?'<span class="status-pill">已精选</span>':'<button type="button" class="secondary" data-staff="feature" data-id="'+comment.id+'" data-post="'+post.id+'">设为精选</button>')+'</article>'));
    staffList.innerHTML=comments.length?comments.join(''):'<p class="empty-wall">暂无留言。精选留言可给顾客发放一次免费抽取机会。</p>';
  }
}

async function refreshStaff(force=false) {
  staffAuth.hidden=Boolean(credentials);
  logout.hidden=staffContent.hidden=!credentials;
  if (!credentials) {
    if (!staffAuth.hasChildNodes()) staffAuth.innerHTML='<h2>商家登录</h2>'+loginForm(true);
    return;
  }
  const incoming=await api('view');
  const version=JSON.stringify(incoming);
  if (force || version!==staffVersion) {
    if (!force && staffList.contains(document.activeElement) && document.activeElement?.matches('input,select')) return;
    staffData=incoming;
    staffVersion=version;
    renderStaff();
  }
}

async function staffAction(action,id,args={}) {
  const order=staffData.orders.find(item=>item.id===id);
  return api(action,{id,revision:order?.revision,...args});
}

document.addEventListener('submit',async event=>{
  const form=event.target;
  if (!form.matches('[data-form="login"],[data-job]')) return;
  event.preventDefault();
  if (form.dataset.busy) return;
  form.dataset.busy='true';
  try {
    if (form.dataset.form==='login') {
      const account=loginData(form);
      await api('login',account);
      remember(account);
      form.reset();
      await refreshStaff(true);
      return;
    }
    const action=form.dataset.job;
    const args=action==='issue' ? (()=>{const [kind,reason]=form.elements.reason.value.split('|'); return {kind,reason};})() :
      {pickupCode:form.elements.pickupCode?.value};
    await staffAction(action,form.dataset.id,args);
    notice.textContent=action==='issue'?'异常已同步给顾客。':'订单进度已同步给顾客。';
    await refreshStaff(true);
  } catch (error) {
    notice.textContent=error.message;
  } finally {
    delete form.dataset.busy;
  }
});
document.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if (!button) return;
  try {
    if (button===logout) {
      remember(null);
      staffData={orders:[],posts:[]};
      staffVersion='';
      staffList.replaceChildren();
      notice.textContent='模拟支付与模拟闪送';
      await refreshStaff(true);
    }
    if (button.dataset.tab) {
      staffTab=button.dataset.tab;
      renderStaff();
    }
    if (button.dataset.staff) {
      const result=await staffAction(button.dataset.staff,button.dataset.id,{post:button.dataset.post});
      const isFeature = ['feature','feature-post'].includes(button.dataset.staff);
      notice.textContent=isFeature?(result.awarded?'已精选，免费抽取机会已发放。':'已精选，该顾客今日已领过此类精选奖励。'):'已恢复订单并更新预计时间。';
      await refreshStaff(true);
    }
  } catch (error) { notice.textContent=error.message; }
});
refreshStaff(true).catch(error=>{notice.textContent=error.message;});
onUpdate(()=>{ if (!document.hidden) refreshStaff().catch(error=>{notice.textContent=error.message;}); });

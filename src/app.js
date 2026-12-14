const $ = id => document.getElementById(id);
const families = [
  { code: 'NT', name: '冷萃组', types: ['INTJ','INTP','ENTJ','ENTP'], tint: '#e9e4ed', ink: '#544758', drink: '冷萃黑咖啡' },
  { code: 'NF', name: '花香拿铁组', types: ['INFJ','INFP','ENFJ','ENFP'], tint: '#e9ebdf', ink: '#475b48', drink: '桂花燕麦拿铁' },
  { code: 'SJ', name: '经典美式组', types: ['ISTJ','ISFJ','ESTJ','ESFJ'], tint: '#f1e2d3', ink: '#794e38', drink: '经典热美式' },
  { code: 'SP', name: '气泡特调组', types: ['ISTP','ISFP','ESTP','ESFP'], tint: '#f3e6d6', ink: '#865137', drink: '西柚气泡美式' }
];
const featured = [['ENTJ',0],['INFP',7],['ISTJ',1],['ESFP',4]];
const states = proposal.details['编号'];
const price = 59;
const packageItems = '角色主体、杯碟底座、状态套件（表情面片和状态棒）、双面工牌、外带盒';
const steps = ['已下单','组装中','待自取','已领取'];
const nextActions = ['开始组装','装好并打包','核对取件码并核销'];
const orderKey = 'bean-on-duty:orders:v1';
const familyOf = type => families.find(family => family.types.includes(type));
const codeFor = (type, state) => type + '-' + states[state][0];
const quoteFor = (type, state) => proposal.quotes[type][state];
const html = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const dialog = $('dialog');
let type = 'ENTJ';
let state = 0;
let family = familyOf(type);
let lastType = {NT:'ENTJ', NF:'INFP', SJ:'ISTJ', SP:'ESFP'};
let view = '';
let focusOrder = '';
let draft = null;
let memory = [];
let storageOK = true;

function tint(element, group) {
  element.style.setProperty('--tint', group.tint);
  element.style.setProperty('--tint-ink', group.ink);
}

function addButton(parent, className, action, value, markup) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.dataset.act = action;
  button.dataset.value = value;
  button.innerHTML = markup;
  parent.append(button);
  return button;
}

function setup() {
  for (const [index, combo] of featured.entries()) {
    const [person, mood] = combo;
    const card = addButton($('featured-cards'), 'feature', 'preset', index,
      '<canvas width="220" height="176" aria-hidden="true"></canvas><span><small>' + person + ' · ' + states[mood][1] +
      '</small><b>' + proposal.people[person][0] + '</b></span><span aria-hidden="true">↗</span>');
    tint(card, familyOf(person));
    drawBean(card.querySelector('canvas'), person, mood);
  }
  for (const group of families) {
    const button = addButton($('families'), 'family', 'family', group.code, '<b>' + group.code + '</b>' + group.name);
    tint(button, group);
  }
  states.forEach((mood, index) => {
    const button = addButton($('states'), 'pick state', 'state', index, '<canvas width="56" height="52" aria-hidden="true"></canvas><b>' + mood[1] + '</b>');
    stateIcon(button.querySelector('canvas').getContext('2d'), index, 28, 26, .96);
  });
  renderPeople();
  render();
}

function renderPeople() {
  $('people').replaceChildren();
  for (const person of family.types) {
    addButton($('people'), 'pick', 'type', person, '<small>' + person + '</small><b>' + proposal.people[person][0] + '</b>');
  }
}

function render() {
  const person = proposal.people[type];
  for (const [id, current] of [['families',family.code],['people',type],['states',state]]) {
    for (const button of $(id).children) button.setAttribute('aria-pressed', String(button.dataset.value === String(current)));
  }
  $('character-detail').textContent = person[1];
  $('preview-name').textContent = person[0];
  $('preview-family').textContent = family.name;
  $('preview-code').textContent = codeFor(type, state);
  $('preview-status').textContent = states[state][1];
  $('preview-quote').textContent = '“' + quoteFor(type, state) + '”';
  $('pairing-name').textContent = family.drink;
  tint($('preview-stage'), family);
  $('preview-canvas').setAttribute('aria-label', person[0] + '手办示意图，' + states[state][3] + '，搭配' + states[state][2] + '状态棒');
  drawBean($('preview-canvas'), type, state);
}

function choose(person, mood = state) {
  const nextFamily = familyOf(person);
  const groupChanged = nextFamily !== family;
  type = person;
  state = mood;
  family = nextFamily;
  lastType[family.code] = type;
  if (groupChanged) renderPeople();
  render();
}

function getOrders() {
  if (!storageOK) return memory;
  try {
    return JSON.parse(localStorage.getItem(orderKey) || '[]');
  } catch {
    storageOK = false;
    return memory;
  }
}

function saveOrders(orders) {
  memory = orders;
  if (storageOK) {
    try {
      localStorage.setItem(orderKey, JSON.stringify(orders));
    } catch {
      storageOK = false;
    }
  }
}

function openView(next) {
  view = next;
  renderDialog();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function showCheckout() {
  draft = {type, state, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 9)};
  openView('checkout');
}

function submitOrder() {
  if (!draft || view !== 'checkout') return;
  const orders = getOrders();
  if (!orders.some(order => order.id === draft.id)) {
    let pickupCode;
    do {
      pickupCode = 'B' + String(Math.floor(Math.random() * 10000)).padStart(4,'0');
    } while (orders.some(order => order.pickupCode === pickupCode && order.step < 3));
    orders.unshift({...draft, step:0, pickupCode, timestamps:[Date.now()]});
    saveOrders(orders);
  }
  focusOrder = draft.id;
  draft = null;
  openView('orders');
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat('zh-CN', {hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).format(timestamp);
}

function ticket(order, staff) {
  const [name, accessories] = proposal.people[order.type];
  const mood = states[order.state];
  const action = staff && order.step < 3 ? '<button type="button" class="button staff-next" data-act="advance" data-value="' + html(order.id) + '">' + nextActions[order.step] + '</button>' : '';
  const assemble = staff ? '<p>角色配件 · ' + html(accessories) + '</p><p>状态套件 · ' + html(mood[3] + '、' + mood[2] + '状态棒') + '</p><p>配齐杯碟、工牌与外带盒。</p>' : '';
  const progress = steps.map((step,index) => '<span class="' + (index===order.step ? 'current' : index<order.step ? 'done' : '') +
    '"' + (index===order.step ? ' aria-current="step"' : '') + '>' + step + '</span>').join('');
  return '<article class="ticket"><div class="ticket-top"><b>' + name + ' · ' + mood[1] +
    '</b><span class="tag-code">' + codeFor(order.type, order.state) +
    '</span></div><p>门店取餐区 · ￥' + price + '</p><strong class="pickup">' + html(order.pickupCode) +
    '</strong>' + assemble + '<div class="progress" aria-label="订单进度">' + progress + '</div><p>' +
    steps[order.step] + ' · ' + formatTime(order.timestamps[order.step]) + '</p>' + action + '</article>';
}

function renderDialog() {
  const close = '<button type="button" class="close" aria-label="关闭" data-act="close">×</button>';
  if (view === 'checkout') {
    const name = proposal.people[draft.type][0];
    dialog.innerHTML = close + '<h2>确认入职礼包</h2><p class="dialog-note">模拟支付 · 门店取餐区自取</p><div class="basket"><b>' +
      name + ' · ' + states[draft.state][1] + '</b><p>' + codeFor(draft.type, draft.state) + '</p><p>' +
      packageItems + '。饮品另点。</p></div><div class="total"><b>应付金额</b><strong class="price">¥' +
      price + '</strong></div><button type="button" class="button" data-act="pay">模拟支付 ¥' + price + '</button>';
    return;
  }
  if (view === 'card') {
    const src = badgeImage();
    const name = '代班豆-' + codeFor(type, state) + '.png';
    dialog.innerHTML = close + '<h2>今日工牌</h2><p class="dialog-note">可下载图片，手机也可长按图片保存。</p><img class="saved-card" src="' +
      src + '" alt="' + proposal.people[type][0] + ' · ' + states[state][1] + ' 工牌"><a class="button" href="' +
      src + '" download="' + name + '">下载工牌图片 ↓</a>';
    return;
  }
  const staff = view === 'staff';
  const orders = getOrders();
  const success = !staff && focusOrder && orders.some(order => order.id === focusOrder);
  const heading = staff ? '店员工作台' : success ? '下单成功' : '我的取货单';
  const note = staff ? '按工牌编号取件、组装，核对取件码后交给顾客。演示订单保存在当前浏览器。'
    : orders.length ? '模拟订单 · 到门店取餐区出示取件码。' : '暂无取货单。挑一颗豆，完成模拟支付后就能取号。';
  dialog.innerHTML = close + '<h2>' + heading + '</h2><p class="dialog-note">' + note + '</p>' +
    orders.map(order => ticket(order, staff)).join('') +
    (staff && !orders.length ? '<div class="basket">暂无订单</div>' : '') +
    (!storageOK ? '<p class="dialog-note">当前浏览器临时保存订单，关闭页面后会清除。</p>' : '');
}

function advanceOrder(id) {
  const orders = getOrders();
  const order = orders.find(item => item.id === id);
  if (!order || order.step >= 3) return;
  order.step += 1;
  order.timestamps[order.step] = Date.now();
  saveOrders(orders);
  renderDialog();
  const next = [...dialog.querySelectorAll('.staff-next')].find(button => button.dataset.value === id);
  (next || dialog.querySelector('.close')).focus({preventScroll:true});
}

function badgeImage() {
  const card = document.createElement('canvas');
  card.width = 720;
  card.height = 790;
  const ctx = card.getContext('2d');
  const color = ctx.createLinearGradient(0,0,720,790);
  color.addColorStop(0,'#faf2dd');
  color.addColorStop(.75,family.tint);
  card.getContext('2d').fillStyle = color;
  ctx.fillRect(0,0,720,790);
  ctx.strokeStyle = family.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(25,25,670,740);
  ctx.fillStyle = family.ink;
  ctx.font = '700 22px Arial';
  ctx.fillText('BEAN ON DUTY', 55, 77);
  ctx.textAlign = 'right';
  ctx.fillText(codeFor(type, state),665,77);
  ctx.strokeStyle = '#70605150';
  ctx.beginPath();
  ctx.arc(360,315,208,0,Math.PI*2);
  ctx.stroke();
  ctx.drawImage($('preview-canvas'),33,63,655,562);
  ctx.fillStyle = '#39291e';
  ctx.textAlign = 'left';
  const sans = '"Microsoft YaHei", "PingFang SC", sans-serif';
  ctx.font = '700 53px ' + sans;
  ctx.fillText(proposal.people[type][0],55,620);
  ctx.fillStyle = family.ink;
  ctx.font = '700 28px ' + sans;
  ctx.fillText('今日 · ' + states[state][1],56,669);
  ctx.fillStyle = '#39291e';
  ctx.font = '26px ' + sans;
  ctx.fillText('“' + quoteFor(type,state) + '”',55,724,604);
  return card.toDataURL('image/png');
}

document.addEventListener('click', event => {
  const button = event.target.closest('[data-act]');
  if (!button) return;
  const {act, value} = button.dataset;
  switch (act) {
    case 'preset':
      choose(...featured[Number(value)]);
      $('shop').scrollIntoView();
      break;
    case 'family': choose(lastType[value]); break;
    case 'type': choose(value); break;
    case 'state': choose(type, Number(value)); break;
    case 'preview': $('preview-stage').scrollIntoView(); break;
    case 'checkout': showCheckout(); break;
    case 'pay': submitOrder(); break;
    case 'orders': focusOrder = ''; openView('orders'); break;
    case 'staff': openView('staff'); break;
    case 'advance': if (view === 'staff') advanceOrder(value); break;
    case 'save': openView('card'); break;
    case 'close': dialog.close(); break;
  }
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
dialog.addEventListener('close', () => { view = ''; draft = null; });
window.addEventListener('storage', event => {
  if (event.key === orderKey && dialog.open && ['orders','staff'].includes(view)) renderDialog();
});
setup();

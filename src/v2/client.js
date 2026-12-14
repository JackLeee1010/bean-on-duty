let customerData = {orders:[],posts:[]};
let selectedOrder = '';
let checkout;
let returnTo = 'orders';
let dataVersion = '';
let drawing = false;
let helpReturn = '';
let lastDraw = '';
let postToDelete;

dialog.addEventListener('close',()=>{
  catalogObserver?.disconnect();
  view = '';
});

function openPanel(next) {
  view = next;
  renderPanel();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function signedPanel(next) {
  if (credentials) return openPanel(next);
  returnTo = next;
  openPanel('login');
}

function renderPanel() {
  catalogObserver?.disconnect();
  dialog.classList.toggle('catalog-dialog',view==='catalog');
  if (view==='delete-post') {
    dialog.setAttribute('aria-labelledby','delete-post-title');
    dialog.setAttribute('aria-describedby','delete-post-note');
  } else {
    dialog.removeAttribute('aria-labelledby');
    dialog.removeAttribute('aria-describedby');
  }
  const close = '<button type="button" class="close" aria-label="关闭" data-act="close">×</button>';
  const panel = {
    login:()=>'<h2>登录代班豆</h2>'+loginForm(),
    account:()=>'<h2>我的账号</h2><div class="basket">已登录 · '+esc(BeanEngine.accounts[credentials.username].name)+'</div>'+
      '<button type="button" class="secondary" data-act="logout">退出登录</button>',
    help:()=>'<p class="dialog-note help-intro">“<span lang="en">your terroir</span>”意为“你的风土”。</p>'+
      '<h2>怎样获得免费抽取机会？</h2><ul class="help-list">'+
      '<li>每天首次有效晒图被商家精选，获得 1 次免费抽取。</li><li>每天首次留言被商家精选，另获 1 次。</li>'+
      '<li>每次随机获得 1 件材料。咖啡树种子、移栽铲子、肥料与水源各收集 1 件，就能在「咖啡树」合成兑换卡。</li></ul>'+
      (helpReturn?'<button class="secondary" type="button" data-act="tree">返回咖啡树</button>':''),
    checkout:checkoutPanel,
    orders:ordersPanel,
    tree:coffeeTreePanel,
    catalog:()=>catalogPanel(close),
    'delete-post':()=>'<h2 id="delete-post-title">删除这条晒图？</h2><p class="dialog-note" id="delete-post-note">照片、配文、点赞和留言会一起从晒图墙移除。</p>'+
      '<form class="wall-delete-form" data-form="delete-post" data-id="'+esc(postToDelete)+'">'+
      '<p class="form-error" role="alert" hidden></p><div>'+
      '<button class="secondary" type="button" data-act="close" autofocus>取消</button>'+
      '<button class="secondary danger" type="submit">确认删除</button></div></form>',
    card:()=>'<h2>今日工牌</h2><p class="dialog-note">可下载图片，手机也可长按图片保存。</p>'+badgeMarkup()
  }[view];
  if (panel) dialog.innerHTML = (view==='catalog'?'':close)+panel();
  if (view==='checkout') updateCheckout();
  if (view==='tree') {
    paintTreeMaterials();
    const result = $('draw-result');
    if (result && lastDraw) {
      result.hidden = false;
      result.textContent = lastDraw;
    }
  }
  if (view==='catalog') observeCatalog();
}

function badgeMarkup() {
  const src = badgeImage();
  return '<img class="saved-card" src="'+src+'" alt="今日工牌"><a class="button" href="'+src+'" download="代班豆-'+codeFor(type,state)+'.png">下载工牌图片 ↓</a>';
}

function startCheckout(card) {
  const request = Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
  checkout = {type:card?.type || type,state:card?.state ?? state,card:card?.id || '',mode:'pickup',spot:'',quantity:1,phone:'',remark:'',request};
  signedPanel('checkout');
}

function checkoutPanel() {
  const config = checkout;
  const options = BeanEngine.spots.map(spot=>'<option value="'+spot.id+'"'+(spot.id===config.spot?' selected':'')+'>'+spot.label+' · '+money(spot.fee)+'</option>').join('');
  return '<h2>'+(config.card?'兑换代班豆':'确认入职礼包')+'</h2><p class="dialog-note">模拟支付 · 模拟闪送 · 饮品另点</p>'+
    '<div class="basket"><b>'+designName(config.type,config.state)+'</b><p>'+formatCode(config.type,config.state)+' · '+packageItems+'</p></div>'+
    '<form class="workflow-form" data-form="checkout"><fieldset><legend>交付方式</legend><div class="mode-options">'+
    ['pickup','express'].map(mode=>'<label><input type="radio" name="mode" value="'+mode+'"'+(mode===config.mode?' checked':'')+'><span>'+
      (mode==='pickup'?'到店自取 <small>免配送费</small>':'闪送到指定点 <small>可选 3 个交接点</small>')+'</span></label>').join('')+
    '</div></fieldset><div id="express-fields" '+(config.mode==='pickup'?'hidden':'')+'><label>可达交接点<select name="spot"><option value="">请选择交接点</option>'+options+'</select></label>'+
    '<label>联系电话<input name="phone" inputmode="numeric" maxlength="11" placeholder="演示可填 13800000000" value="'+esc(config.phone)+'"></label></div>'+
    '<label>数量<select name="quantity" '+(config.card?'disabled':'')+' aria-describedby="daily-quota">'+[1,2].map(n=>'<option '+(n===config.quantity?'selected ':'')+'value="'+n+'">'+n+' 只</option>').join('')+'</select></label>'+
    '<p id="daily-quota" class="dialog-note" role="status"></p>'+
    '<label>给店员的备注（选填）<input name="remark" maxlength="100" value="'+esc(config.remark)+'"></label>'+
    '<div id="quote">'+quoteMarkup()+'</div><p class="form-error" role="alert" hidden></p>'+
    '<button class="button" type="submit" id="pay-button">'+payLabel()+'</button></form>';
}

function updateCheckout() {
  const quantityField = dialog.querySelector('[name="quantity"]');
  if (!quantityField) return;
  const remaining = customerData.dailyRemaining ?? BeanEngine.dailyLimit;
  for (const option of quantityField.options) option.disabled = Number(option.value)>remaining;
  $('daily-quota').textContent = remaining
    ? '每个账号每日最多 2 只（含兑换）。今天还可下单 '+remaining+' 只。'
    : '今天的 2 只已下单。明天 00:00 恢复额度。';
  $('quote').innerHTML = quoteMarkup();
  $('pay-button').textContent = checkout.quantity<=remaining ? payLabel() : '今日剩余额度不足';
  $('pay-button').disabled = checkout.quantity>remaining;
}

function payLabel() {
  try {
    const {goods,fee} = BeanEngine.totals(checkout,Date.now());
    if (checkout.card && !fee) return '确认免费兑换';
    return '模拟支付 '+money((checkout.card?0:goods)+fee);
  } catch {
    return '请选择可达交接点';
  }
}

function quoteMarkup() {
  try {
    const quote = BeanEngine.totals(checkout,Date.now());
    return '<div class="eta-panel"><p><strong>'+quote.point+'</strong></p><p>预计装好 <b>'+fmt(quote.assembleAt)+'</b>'+
      (checkout.mode==='express'?'　预计送达 <b>'+fmt(quote.arrivalAt)+'</b>':'')+'</p></div>'+
      '<dl class="costs"><div><dt>商品价</dt><dd>'+money(quote.goods)+'</dd></div>'+
      (checkout.card?'<div><dt>兑换卡抵扣</dt><dd>−'+money(quote.goods)+'</dd></div>':'')+
      '<div><dt>配送费</dt><dd>'+money(quote.fee)+'</dd></div>'+
      '<div class="amount"><dt>实付</dt><dd>'+money((checkout.card?0:quote.goods)+quote.fee)+'</dd></div></dl>';
  } catch (error) {
    return '<p class="eta-panel">'+esc(error.message)+'</p>';
  }
}

function ordersPanel() {
  const list = customerData.orders || [];
  const orders = selectedOrder ? [...list].sort((a,b)=>Number(b.id===selectedOrder)-Number(a.id===selectedOrder)) : list;
  return '<h2>我的订单</h2><p class="dialog-note">制作与交付进度自动更新 · 演示订单</p>'+
    (orders.length?orders.map(customerOrder).join(''):'<div class="basket">还没有订单。选好一颗豆就可以下单。</div>');
}

function customerOrder(order) {
  const pickup = order.mode==='pickup';
  return '<article class="ticket"><div class="ticket-top"><b>'+designName(order.type,order.state)+' × '+order.quantity+'</b><span class="status-pill">'+
    (pickup?'到店自取':'模拟闪送')+'</span></div><p>'+formatCode(order.type,order.state)+' · 实付 '+money(order.paid)+(order.refund?' · 已模拟退运费 '+money(order.refund):'')+'</p>'+
    orderProgress(order)+'<div class="eta-panel"><p><b>'+orderEstimate(order)+'</b></p><p>'+esc(order.point)+'</p>'+
    (pickup?'<p>取件码 <strong class="pickup">'+esc(order.pickupCode)+'</strong></p>':'<p>联系电话 '+esc(order.phone)+'</p>')+
    '</div>'+issueMarkup(order,true)+'</article>';
}

function rewardCard(card) {
  const [fact, line] = BeanEngine.facts[card.fact];
  return '<article class="reward-card"><div class="ticket-top"><strong>'+designName(card.type,card.state)+'</strong><span class="tag-code">'+formatCode(card.type,card.state)+'</span></div>'+
    '<p><b>咖啡小知识</b>　'+fact+'</p><p><b>工位上的人生</b>　'+line+'</p>'+
    (card.order?'<span class="status-pill">已兑换</span>':'<button class="button" type="button" data-act="redeem" data-value="'+card.id+'">兑换实体 · 自取免费</button>')+'</article>';
}

function renderWall() {
  const list = $('wall-posts');
  if (list.contains(document.activeElement) && document.activeElement?.matches('input,textarea')) return;
  list.innerHTML = customerData.posts.length ? customerData.posts.map(post=>{
    const thread = post.comments.map(comment=>'<li><b>'+esc(comment.name)+'</b> '+esc(comment.text)+(comment.featured?' <span class="status-pill">精选</span>':'')+'</li>').join('');
    return '<article class="wall-card" id="post-'+post.id+'"><img src="'+post.image+'" alt="公开晒图 · '+esc(post.text || '代班豆')+'"><div class="wall-copy">'+
      '<div class="ticket-top"><strong>'+esc(post.name)+'</strong><small>'+fmt(post.time)+'</small></div>'+
      (post.featured?'<span class="status-pill">精选晒图</span>':'')+
      '<p>'+esc(post.text)+'</p><div class="wall-actions"><button class="secondary like" type="button" aria-pressed="'+post.liked+'" data-act="like" data-value="'+post.id+'">♡ 点赞 '+post.likes+'</button>'+
      '<button class="text-button share-post" type="button" data-act="share" data-value="'+post.id+'">分享晒图 ↗</button>'+
      (post.canDelete?'<button type="button" class="text-button wall-delete" data-act="delete-post" data-value="'+post.id+'">删除晒图</button>':'')+'</div>'+
      (thread?'<ul class="comments">'+thread+'</ul>':'')+
      '<form class="wall-comment" data-form="comment" data-id="'+post.id+'"><input name="text" maxlength="140" minlength="2" placeholder="写句留言" aria-label="留言内容" required><button type="submit" class="secondary">发送</button><p class="form-error" role="alert" hidden></p></form>'+
      '</div></article>';
  }).join('') : '<p class="empty-wall">还没有晒图。来晒一张你的代班豆吧。</p>';
}

async function refreshCustomer(force=false) {
  const result = await api('view');
  const version = JSON.stringify(result);
  if (force || version!==dataVersion) {
    const treeChanged = JSON.stringify([customerData.collection,customerData.orders])!==JSON.stringify([result.collection,result.orders]);
    const catalogChanged = JSON.stringify(customerData.orders)!==JSON.stringify(result.orders);
    customerData = result;
    dataVersion = version;
    renderWall();
    $('account-name').title = credentials ? '已登录 · '+BeanEngine.accounts[credentials.username].name : '登录';
    const editingTree = dialog.querySelector('.craft-form')?.contains(document.activeElement);
    if (dialog.open && (view==='orders' || (view==='tree' && treeChanged && !editingTree && !drawing) || (view==='catalog' && catalogChanged))) renderPanel();
    if (dialog.open && view==='checkout') updateCheckout();
  }
  if (view==='orders' && dialog.open) {
    const quotes = dialog.querySelectorAll('.eta-panel b');
    const orders = selectedOrder ? [...customerData.orders].sort((a,b)=>Number(b.id===selectedOrder)-Number(a.id===selectedOrder)) : customerData.orders;
    quotes.forEach((node,index)=>{ if (orders?.[index]) node.textContent=orderEstimate(orders[index]); });
  }
}

function formError(form,text) {
  const error = form.querySelector('.form-error') || form.appendChild(document.createElement('p'));
  error.className = 'form-error';
  error.setAttribute('role','alert');
  error.textContent = text;
  error.hidden = false;
}

function wallNotice(text) {
  $('wall-note').textContent = text;
}

async function imageFromFile(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('请选择一张图片。');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1,720/Math.max(image.width,image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width*scale);
    canvas.height = Math.round(image.height*scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.73);
  } catch {
    throw new Error('无法读取照片，请试试 JPG 或 PNG。');
  } finally {
    URL.revokeObjectURL(url);
  }
}

document.addEventListener('input',event=>{
  const form = event.target.closest('[data-form="checkout"]');
  if (!form) return;
  const field = event.target;
  checkout[field.name] = field.name==='quantity' ? Number(field.value) : field.value;
  if (field.name==='mode') {
    $('express-fields').hidden = checkout.mode==='pickup';
    form.elements.spot.required = checkout.mode==='express';
    form.elements.phone.required = checkout.mode==='express';
  }
  updateCheckout();
});

document.addEventListener('submit',async event=>{
  const form = event.target.closest('[data-form]');
  if (!form) return;
  event.preventDefault();
  if (form.dataset.busy) return;
  const action = form.dataset.form;
  if (!credentials && action!=='login') {
    returnTo = action==='checkout'?'checkout':'wall';
    openPanel('login');
    return;
  }
  form.dataset.busy = 'true';
  try {
    if (action==='login') {
      const account = loginData(form);
      await api('login',account);
      remember(account);
      await refreshCustomer(true);
      if (returnTo==='wall') dialog.close();
      else openPanel(returnTo);
    }
    if (action==='checkout') {
      const result = await api('order',checkout);
      selectedOrder = result.id;
      await refreshCustomer();
      openPanel('orders');
    }
    if (action==='post') {
      const text = form.elements.text.value;
      await api('post',{image:await imageFromFile(form.elements.image.files[0]),text});
      form.reset();
      wallNotice('晒图已发布。被商家精选后可获得免费抽取机会。');
      await refreshCustomer();
    }
    if (action==='delete-post') {
      const confirmButton = form.querySelector('[type="submit"]');
      confirmButton.disabled = true;
      try {
        await api('delete-post',{id:form.dataset.id});
      } catch (error) {
        confirmButton.disabled = false;
        throw error;
      }
      if (view==='delete-post' && dialog.open) {
        dialog.close();
        $('wall-note').focus();
      }
      customerData.posts = customerData.posts.filter(post=>post.id!==form.dataset.id);
      renderWall();
      wallNotice('晒图已删除。');
      await refreshCustomer(true).catch(()=>{});
    }
    if (action==='comment') {
      await api('comment',{id:form.dataset.id,text:form.elements.text.value});
      form.elements.text.blur();
      await refreshCustomer();
      wallNotice('留言已发出。被商家精选后可获得抽取机会。');
    }
    if (action==='craft') {
      const [person,mood] = form.elements.design.value.split('-S');
      await api('craft',{type:person,state:Number(mood)-1});
      await refreshCustomer();
      if (view==='tree') {
        lastDraw = '';
        renderPanel();
        dialog.querySelector('.reward-card')?.scrollIntoView({block:'nearest'});
      }
    }
  } catch (error) {
    formError(form,error.message);
  } finally {
    delete form.dataset.busy;
  }
});

document.addEventListener('click',async event=>{
  const button = event.target.closest('[data-act]');
  if (!button) return;
  const {act,value} = button.dataset;
  try {
    switch (act) {
      case 'preset': choose(...featured[Number(value)]); $('shop').scrollIntoView(); break;
      case 'type': choose(value); break;
      case 'state': choose(type,Number(value)); break;
      case 'preview': $('preview-stage').scrollIntoView(); break;
      case 'checkout': startCheckout(); break;
      case 'save': openPanel('card'); break;
      case 'close': dialog.close(); break;
      case 'orders': selectedOrder=''; signedPanel('orders'); break;
      case 'tree': signedPanel('tree'); break;
      case 'catalog': openPanel('catalog'); break;
      case 'catalog-preview': {
        const design = catalogDesigns.find(item=>item.code===value);
        if (design) {
          dialog.close();
          choose(design.person,design.state);
          $('shop').scrollIntoView();
        }
        break;
      }
      case 'help': helpReturn=button.dataset.from || ''; openPanel('help'); break;
      case 'account':
        if (credentials) { openPanel('account'); break; }
        returnTo = 'orders';
        openPanel('login');
        break;
      case 'logout':
        remember(null);
        lastDraw = '';
        await refreshCustomer(true);
        dialog.close();
        break;
      case 'like':
        if (!credentials) { returnTo='wall'; openPanel('login'); break; }
        await api('like',{id:value});
        await refreshCustomer();
        break;
      case 'delete-post':
        if (customerData.posts.some(post=>post.id===value && post.canDelete)) {
          postToDelete = value;
          openPanel('delete-post');
        }
        break;
      case 'share': {
        const post = customerData.posts.find(item=>item.id===value);
        if (!post) break;
        const shareUrl = new URL(location.href);
        shareUrl.hash = 'post-'+post.id;
        if (offline) {
          const link = document.createElement('a');
          link.href = post.image;
          link.download = '代班豆晒图.jpg';
          link.click();
          wallNotice('已打开图片下载。');
        } else {
          try {
            if (navigator.share) await navigator.share({title:'代班豆 · Your Terroir',url:shareUrl.href});
            else {
              await navigator.clipboard.writeText(shareUrl.href);
              wallNotice('已复制公开晒图链接。');
            }
          } catch (error) {
            if (error.name!=='AbortError') window.prompt('复制公开晒图链接',shareUrl.href);
          }
        }
        break;
      }
      case 'draw': {
        if (drawing) break;
        drawing = true;
        try {
          const {material} = await api('draw');
          await refreshCustomer();
          lastDraw = '抽到 1 件 '+BeanEngine.materials.find(item=>item.key===material).name;
          if (view==='tree') renderPanel();
        } finally { drawing=false; }
        break;
      }
      case 'redeem': {
        const card = customerData.collection?.cards.find(item=>item.id===value && !item.order);
        if (card) startCheckout(card);
        break;
      }
      case 'convert':
        await api('pickup',{id:value});
        await refreshCustomer();
        break;
      case 'check-order': await refreshCustomer(true); break;
    }
  } catch (error) {
    if (dialog.open) formError(dialog,error.message);
    else wallNotice(error.message);
  }
});

setup();
setUpPlayScenes();
refreshCustomer().then(()=>{
  if (location.hash.startsWith('#post-')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}).catch(error=>wallNotice(error.message));
onUpdate(()=>{ if (!document.hidden) refreshCustomer().catch(()=>{}); });

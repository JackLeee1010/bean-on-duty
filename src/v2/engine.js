const BeanEngine = (() => {
  const price = 59;
  const dailyLimit = 2;
  const shop = '代班豆合作咖啡店 · 一楼取餐台（演示门店）';
  const spots = [
    {id:'office', label:'写字楼 A 座 · 一楼前台', fee:8, minutes:15},
    {id:'park', label:'园区东门 · 门岗交接点', fee:10, minutes:22},
    {id:'metro', label:'地铁站 B 口 · 地面出口', fee:12, minutes:28}
  ];
  const steps = {
    pickup:['已下单','正在组装','已装好','待自取','已领取'],
    express:['已下单','正在组装','已装好','骑手已取件','配送中','已送达']
  };
  const next = {
    pickup:['开始组装','装好并打包','通知顾客自取','确认已领取'],
    express:['开始组装','装好并打包','确认骑手取件','模拟开始配送','模拟确认送达']
  };
  const issues = {
    wait:{label:'等待', reasons:['门店正在处理前序订单','骑手正在前往门店','等待顾客到交接点']},
    late:{label:'延迟', reasons:['门店组装排队','路况拥堵','交接点临时改道']},
    failed:{label:'配送失败', reasons:['交接点暂时关闭','骑手未能完成交接','交接点联系不上顾客']}
  };
  const materials = [
    {key:'seed', name:'咖啡树种子'},
    {key:'trowel', name:'移栽铲子'},
    {key:'supplies', name:'肥料与水源'}
  ];
  const legacyMaterialKeys = ['seed','trowel','seed','trowel','supplies'];
  const facts = [
    ['咖啡豆其实是咖啡果实里的种子。','原来豆也能换个名字上班，那我今天就叫「暂时离线」。'],
    ['一份意式浓缩的咖啡因总量通常低于一大杯滴滤咖啡。','小杯看着狠，大杯才是真的加班。'],
    ['咖啡豆在烘焙初期会发生像爆米花一样的「一爆」。','连咖啡豆都有情绪出口，我决定先去接杯水。'],
    ['冷萃常用冷水长时间浸泡研磨后的咖啡粉。','有些事急也没用。比如冷萃，比如等下班。'],
    ['常见的阿拉比卡与罗布斯塔是不同的咖啡物种。','同样上班，同事们的提神方式可以完全不同。']
  ];
  const accounts = {
    demo:{role:'client', name:'午休豆友', password:'bean59'},
    friend:{role:'client', name:'隔壁工位', password:'bean59'},
    shop:{role:'staff', name:'代班豆店员', password:'shop59'}
  };
  const letters = ['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP'];
  const minute = 60000;
  const id = () => globalThis.crypto.randomUUID();
  const dates = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
  const day = now => dates.format(now);
  const clean = (value, max) => String(value ?? '').trim().slice(0,max);
  function requireThat(condition, message, status = 400) {
    if (!condition) throw Object.assign(new Error(message),{status});
  }
  function initial() {
    return {orders:[], posts:[], users:{
      demo:{materials:{seed:1,trowel:1,supplies:0}, chances:0, rewards:{}, cards:[]},
      friend:{materials:{seed:0,trowel:0,supplies:0}, chances:0, rewards:{}, cards:[]}
    }};
  }
  function migrateCollections(db) {
    db.orders ||= [];
    db.posts ||= [];
    db.users ||= {};
    for (const collection of Object.values(db.users)) {
      if (!collection.materials) {
        collection.materials = {seed:0,trowel:0,supplies:0};
        for (const piece of collection.pieces || []) {
          const key = legacyMaterialKeys[piece];
          if (key) collection.materials[key]++;
        }
        delete collection.pieces;
      }
      collection.materials = Object.fromEntries(materials.map(item=>[item.key,
        Math.max(0,Number(collection.materials[item.key]) || 0)]));
      collection.chances = Math.max(0,Number(collection.chances) || 0);
      collection.cards ||= [];
      collection.rewards ||= {};
    }
    for (const post of db.posts) {
      post.likes ||= [];
      post.comments ||= [];
      post.featured = Boolean(post.featured);
    }
    return db;
  }
  function login(role, username, password) {
    const account = Object.hasOwn(accounts,username) && accounts[username];
    requireThat(account && role===account.role && account.password===password,'账号或密码不正确。',401);
    return {username, role, name:account.name};
  }
  function totals(args, now) {
    const spot = args.mode==='express' ? spots.find(item=>item.id===args.spot) : null;
    requireThat(args.mode==='pickup' || spot,'此地点超出模拟闪送范围，请换交接点或到店自取。');
    const quantity = Number(args.quantity);
    requireThat(Number.isInteger(quantity) && quantity>=1 && quantity<=dailyLimit,'请选择 1 至 2 只。');
    const assembleAt = now+(6+quantity*2)*minute;
    return {quantity, goods:price*quantity, fee:spot?.fee || 0, point:spot?.label || shop,
      assembleAt, arrivalAt:spot ? assembleAt+spot.minutes*minute : assembleAt};
  }
  function validateDesign(type,state) {
    requireThat(letters.includes(type) && Number.isInteger(state) && state>=0 && state<10,'请选择有效款式。');
  }
  function owned(db, user, type, state) {
    return db.orders.some(order=>order.owner===user && order.type===type && order.state===state && order.step===steps[order.mode].length-1);
  }
  function remainingToday(db, user, now) {
    const today = day(now);
    const used = db.orders.reduce((sum, order) => {
      if (order.owner !== user || day(order.createdAt) !== today) return sum;
      return sum + order.quantity;
    }, 0);
    return Math.max(0, dailyLimit - used);
  }
  function award(db,user,kind,now) {
    const collection = db.users[user];
    const date = day(now);
    if (collection.rewards[kind]===date) return false;
    collection.rewards[kind] = date;
    collection.chances++;
    return true;
  }
  function view(db, actor, now = Date.now()) {
    migrateCollections(db);
    const posts = db.posts.map(post=>({
      id:post.id, author:post.author, name:accounts[post.author].name, image:post.image, text:post.text, time:post.time,
      featured:Boolean(post.featured), canDelete:actor?.role==='client' && actor.username===post.author,
      likes:post.likes.length, liked:post.likes.includes(actor?.username),
      comments:post.comments.map(comment=>({id:comment.id,name:accounts[comment.author].name,text:comment.text,featured:Boolean(comment.featured),time:comment.time}))
    }));
    if (!actor) return {posts};
    if (actor.role==='staff') return {orders:db.orders, posts};
    return {
      posts,
      collection:db.users[actor.username],
      orders:db.orders.filter(order=>order.owner===actor.username),
      dailyRemaining:remainingToday(db, actor.username, now)
    };
  }
  function command(db, actor, action, args, now = Date.now()) {
    requireThat(actor,'请先登录。',401);
    migrateCollections(db);
    const user = actor.username;
    if (['advance','issue','resume','feature','feature-post'].includes(action)) {
      requireThat(actor.role==='staff','请使用商家账号。',403);
      if (action==='feature-post') {
        const post = db.posts.find(item=>item.id===args.id);
        requireThat(post,'这条晒图已不存在。',404);
        if (post.featured) return {awarded:false};
        post.featured = true;
        return {awarded:award(db,post.author,'featuredPost',now)};
      }
      if (action==='feature') {
        const comment = db.posts.find(post=>post.id===args.post)?.comments.find(item=>item.id===args.id);
        requireThat(comment,'留言不存在。',404);
        if (comment.featured) return {};
        comment.featured = true;
        return {awarded:award(db,comment.author,'comment',now)};
      }
      const order = db.orders.find(item=>item.id===args.id);
      requireThat(order,'订单不存在。',404);
      requireThat(order.step<steps[order.mode].length-1,'订单已交付。',409);
      requireThat(order.revision===args.revision,'订单已更新，请刷新后再操作。',409);
      if (action==='advance') {
        requireThat(!order.issue,'请先恢复订单。',409);
        if (order.mode==='pickup' && order.step===3) {
          requireThat(clean(args.pickupCode,10).toUpperCase()===order.pickupCode,'取件码不匹配。');
        }
        order.step++;
        order.timestamps.push(now);
        if (order.step===1) order.assembleAt = Math.max(order.assembleAt,now+5*minute);
        if (order.step===2) {
          order.assembleAt = now;
          order.arrivalAt = order.mode==='express' ? now+(spots.find(spot=>spot.id===order.spot).minutes+5)*minute : now;
        }
        if (order.mode==='express' && order.step===3) order.arrivalAt = now+spots.find(spot=>spot.id===order.spot).minutes*minute;
        if (order.mode==='express' && order.step===4) order.arrivalAt = now+Math.max(6,spots.find(spot=>spot.id===order.spot).minutes-4)*minute;
        if (order.step===steps[order.mode].length-1) order.arrivalAt=now;
      }
      if (action==='issue') {
        const issue = Object.hasOwn(issues,args.kind) && issues[args.kind];
        requireThat(issue && issue.reasons.includes(args.reason),'请选择异常原因。');
        const riderStage = order.mode==='express' && order.step>=3;
        requireThat(args.kind!=='failed' || riderStage,'骑手取件后才能标记配送失败。');
        order.issue = {kind:args.kind,reason:args.reason,at:now};
        if (order.step<2) order.assembleAt = Math.max(order.assembleAt,now)+10*minute;
        order.arrivalAt = args.kind==='failed' ? null :
          Math.max(order.arrivalAt || now, order.assembleAt, now+(riderStage ? 8 : 0)*minute)+12*minute;
      }
      if (action==='resume') {
        requireThat(order.issue,'当前没有异常。');
        order.issue = null;
        const spot = spots.find(item=>item.id===order.spot);
        order.arrivalAt = order.mode==='express' ? Math.max(now,order.assembleAt)+(order.step>=3 ? 12 : spot.minutes)*minute : Math.max(now,order.assembleAt);
      }
      order.revision++;
      return {id:order.id};
    }
    requireThat(actor.role==='client','请使用客户端账号。',403);
    const collection = db.users[user];
    if (action==='order') {
      const duplicate = db.orders.find(order=>order.owner===user && order.request===args.request);
      if (duplicate) return {id:duplicate.id};
      requireThat(/^[\w-]{16,80}$/.test(args.request || ''),'下单信息已过期，请重新结算。');
      validateDesign(args.type,args.state);
      const quote = totals(args,now);
      const card = args.card ? collection.cards.find(item=>item.id===args.card) : null;
      if (args.card) {
        requireThat(card && !card.order && card.type===args.type && card.state===args.state && quote.quantity===1,'此卡已兑换或款式不匹配。',409);
        requireThat(!db.orders.some(order=>order.owner===user && order.type===args.type && order.state===args.state),'已订购这个款式，请选择其他款式。',409);
      }
      const remaining = remainingToday(db, user, now);
      requireThat(quote.quantity <= remaining, remaining
        ? '每个账号每天限购 2 只，今天还可下单 '+remaining+' 只。'
        : '今天的 2 只已下单，请明天再来。', 409);
      const phone = clean(args.phone,20);
      if (args.mode==='express') requireThat(/^1\d{10}$/.test(phone),'请输入 11 位手机号，可用演示号码 13800000000。');
      const order = {...quote, id:id(), owner:user, request:args.request, type:args.type, state:args.state,
        mode:args.mode, spot:args.mode==='express' ? args.spot : '', phone:args.mode==='express' ? phone : '',
        remark:clean(args.remark,100), pickupCode:String(10000+db.orders.length).slice(-5), step:0,
        paid:quote.goods+quote.fee-(card ? quote.goods : 0), discount:card ? quote.goods : 0, revision:0,
        issue:null, timestamps:[now], createdAt:now, card:card?.id || ''};
      db.orders.unshift(order);
      if (card) card.order = order.id;
      return {id:order.id};
    }
    if (action==='pickup') {
      const order = db.orders.find(item=>item.id===args.id && item.owner===user);
      requireThat(order && order.mode==='express' && order.issue?.kind==='failed','配送异常已更新，请刷新订单。',409);
      order.mode = 'pickup';
      order.refund = order.fee;
      order.fee = 0;
      order.paid -= order.refund;
      order.point = shop;
      order.spot = order.phone = '';
      order.step = 3;
      order.timestamps = [...order.timestamps.slice(0,3),now];
      order.arrivalAt = now;
      order.issue = null;
      order.revision++;
      return {};
    }
    if (action==='post') {
      requireThat(/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(args.image || '') && args.image.length<=280000,'请选择一张可读取的照片。');
      requireThat(db.posts.length<100,'演示晒图墙已满。');
      const post = {id:id(),author:user,image:args.image,text:clean(args.text,140),time:now,likes:[],comments:[]};
      db.posts.unshift(post);
      return {};
    }
    if (action==='delete-post') {
      const index = db.posts.findIndex(post=>post.id===args.id);
      requireThat(index>=0,'这条晒图已不存在。',404);
      requireThat(db.posts[index].author===user,'只能删除自己发布的晒图。',403);
      db.posts.splice(index,1);
      return {};
    }
    if (action==='like' || action==='comment') {
      const post = db.posts.find(item=>item.id===args.id);
      requireThat(post,'这条晒图已不存在。',404);
      if (action==='like') {
        const index = post.likes.indexOf(user);
        if (index<0) post.likes.push(user);
        else post.likes.splice(index,1);
      } else {
        const text = clean(args.text,140);
        requireThat(text.length>=2,'留言至少写两个字。');
        requireThat(post.comments.length<100,'这条晒图的演示留言已满。');
        post.comments.push({id:id(),author:user,text,time:now});
      }
      return {};
    }
    if (action==='draw') {
      requireThat(collection.chances>0,'暂无免费抽取机会。',409);
      const material = materials[Math.floor(Math.random()*materials.length)];
      collection.chances--;
      collection.materials[material.key]++;
      return {material:material.key};
    }
    if (action==='craft') {
      validateDesign(args.type,args.state);
      requireThat(materials.every(item=>collection.materials[item.key]>0),'三种材料各集齐 1 件后才能合成。',409);
      requireThat(!owned(db,user,args.type,args.state) &&
        !db.orders.some(order=>order.owner===user && order.type===args.type && order.state===args.state) &&
        !collection.cards.some(card=>card.type===args.type && card.state===args.state),
        '你已有此款、已经下单，或持有该款兑换卡。请选择其他款式。',409);
      const card = {id:id(),type:args.type,state:args.state,fact:Math.floor(Math.random()*facts.length),order:''};
      for (const item of materials) collection.materials[item.key]--;
      collection.cards.unshift(card);
      return {id:card.id};
    }
    requireThat(false,'未知操作。',404);
  }
  return {price, dailyLimit, shop, spots, steps, next, issues, materials, facts, accounts, initial, migrateCollections, login, totals, view, command};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BeanEngine;

(() => {
  const STARTING_CASH = 100000;
  const STORAGE_KEY = "sutton-markets-v1";
  const assets = {
    AAPL:{name:"Apple",price:242.80,vol:.0018}, MSFT:{name:"Microsoft",price:487.20,vol:.0016},
    NVDA:{name:"NVIDIA",price:184.60,vol:.0032}, TSLA:{name:"Tesla",price:452.10,vol:.0042},
    AMZN:{name:"Amazon",price:229.40,vol:.0022}, GOOGL:{name:"Alphabet",price:316.70,vol:.0020},
    META:{name:"Meta Platforms",price:668.30,vol:.0025,market:"stocks"}, JPM:{name:"JPMorgan Chase",price:312.50,vol:.0015,market:"stocks"},
    BTC:{name:"Bitcoin",price:88450,vol:.0028,market:"crypto"}, ETH:{name:"Ethereum",price:2980,vol:.0038,market:"crypto"}, SOL:{name:"Solana",price:128.40,vol:.006,market:"crypto"}, XRP:{name:"XRP",price:1.92,vol:.0055,market:"crypto"}, DOGE:{name:"Dogecoin",price:.142,vol:.009,market:"crypto"}, SHIB:{name:"Shiba Inu",price:.0000084,vol:.012,market:"crypto"}, PEPE:{name:"Pepe",price:.0000068,vol:.018,market:"crypto",meme:true}, BONK:{name:"Bonk",price:.0000125,vol:.02,market:"crypto",meme:true}, WIF:{name:"dogwifhat",price:.72,vol:.022,market:"crypto",meme:true}, FLOKI:{name:"Floki",price:.000071,vol:.019,market:"crypto",meme:true}
  };
  let marketMode="stocks";
  const $ = id => document.getElementById(id);
  const activeSymbols=()=>Object.keys(assets).filter(s=>(assets[s].market||"stocks")===marketMode);
  const moneyFor=(n,s)=>(assets[s]?.market==="crypto"||marketMode==="crypto")&&n<1?"$"+n.toFixed(n<.0001?8:n<.01?6:4):money(n);
  function nthWeekday(y,m,w,n){return 1+((7+w-new Date(Date.UTC(y,m,1)).getUTCDay())%7)+(n-1)*7;}
  function lastWeekday(y,m,w){const d=new Date(Date.UTC(y,m+1,0));return d.getUTCDate()-((7+d.getUTCDay()-w)%7);}
  function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;return new Date(Date.UTC(y,mo-1,day));}
  function stockHoliday(y,m,d){const fixed=[[0,1],[5,19],[6,4],[11,25]],key=x=>x.toISOString().slice(0,10),observed=(mo,da)=>{const x=new Date(Date.UTC(y,mo,da));if(x.getUTCDay()===6)x.setUTCDate(x.getUTCDate()-1);if(x.getUTCDay()===0)x.setUTCDate(x.getUTCDate()+1);return key(x);};const dates=fixed.map(x=>observed(x[0],x[1]));dates.push(y+"-01-"+String(nthWeekday(y,0,1,3)).padStart(2,"0"),y+"-02-"+String(nthWeekday(y,1,1,3)).padStart(2,"0"),y+"-05-"+String(lastWeekday(y,4,1)).padStart(2,"0"),y+"-09-"+String(nthWeekday(y,8,1,1)).padStart(2,"0"),y+"-11-"+String(nthWeekday(y,10,4,4)).padStart(2,"0"));const goodFriday=easter(y);goodFriday.setUTCDate(goodFriday.getUTCDate()-2);dates.push(key(goodFriday));return dates.includes(y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0"));}
  function stockOpen(){const p=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",weekday:"short",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date());const v=Object.fromEntries(p.map(x=>[x.type,x.value]));const day=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(v.weekday),mins=Number(v.hour)*60+Number(v.minute);const dateParts=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),d=Object.fromEntries(dateParts.map(x=>[x.type,x.value]));return day>=1&&day<=5&&!stockHoliday(Number(d.year),Number(d.month),Number(d.day))&&mins>=570&&mins<960;}
  function refreshSession(){const open=stockOpen(),el=$("sessionState");el.textContent=marketMode==="crypto"?"Crypto open 24/7":open?"Stocks open · 9:30 AM-4:00 PM ET":"Stocks closed · 9:30 AM-4:00 PM ET";el.className=open||marketMode==="crypto"?"positive":"negative";$("marketStatus").textContent=marketMode==="crypto"?"Crypto · open 24/7 · simulated prices":open?"Stock session · simulated prices":"Stock market closed · prices paused";$("submitOrder").disabled=marketMode==="stocks"&&!open;}
  const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n);
  const signed = n => (n >= 0 ? "+" : "−") + money(Math.abs(n));
  const pct = n => (n >= 0 ? "+" : "") + n.toFixed(2) + "%";
  const initialPrices = Object.fromEntries(Object.entries(assets).map(([s,a])=>[s,a.price]));
  let state = loadState();
  let selected = "AAPL", side = "buy", range = "1D";
  let history = Object.fromEntries(Object.keys(assets).map(s=>[s,Array.from({length:48},(_,i)=>initialPrices[s]*(1+Math.sin(i/5)*.003+(Math.random()-.5)*.002))]));
  function loadState(){
    const fresh=()=>({cash:STARTING_CASH,positions:Object.create(null),trades:[],pendingOrders:[],priceAlerts:[],startValue:STARTING_CASH,dayStartValue:STARTING_CASH});
    const finitePositive=value=>Number.isFinite(value)&&value>0&&value<=1e12;
    try {
      const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));
      if(!saved||typeof saved!=="object"||Array.isArray(saved)||!Number.isFinite(saved.cash)||saved.cash<0||saved.cash>1e15||!saved.positions||typeof saved.positions!=="object"||Array.isArray(saved.positions)||!Array.isArray(saved.trades))return fresh();
      const clean=fresh();
      clean.cash=saved.cash;
      for(const [symbol,position] of Object.entries(saved.positions)){
        if(!Object.hasOwn(assets,symbol)||!position||typeof position!=="object")continue;
        const shares=Number(position.shares),avgCost=Number(position.avgCost);
        if(finitePositive(shares)&&finitePositive(avgCost))clean.positions[symbol]={shares,avgCost};
      }
      clean.trades=saved.trades.slice(0,500).flatMap(trade=>{
        if(!trade||typeof trade!=="object"||!Object.hasOwn(assets,trade.symbol))return [];
        const side=String(trade.side||"").toUpperCase(),shares=Number(trade.shares),price=Number(trade.price),time=new Date(trade.time);
        if(!["BUY","SELL"].includes(side)||!finitePositive(shares)||!finitePositive(price)||!Number.isFinite(time.getTime()))return [];
        return [{symbol:trade.symbol,side,shares,price,time:time.toISOString(),orderType:trade.orderType==="LIMIT"?"LIMIT":"MARKET"}];
      });
      let reservedBuy=0;
      const reservedSell=Object.create(null);
      clean.pendingOrders=(Array.isArray(saved.pendingOrders)?saved.pendingOrders:[]).slice(0,100).flatMap(order=>{
        if(!order||typeof order!=="object"||!Object.hasOwn(assets,order.symbol))return [];
        const side=String(order.side||"").toLowerCase(),shares=Number(order.shares),limitPrice=Number(order.limitPrice),createdAt=new Date(order.createdAt);
        if(!["buy","sell"].includes(side)||!finitePositive(shares)||!finitePositive(limitPrice)||!Number.isFinite(createdAt.getTime()))return [];
        if(side==="buy"&&reservedBuy+shares*limitPrice>clean.cash)return [];
        if(side==="sell"&&(reservedSell[order.symbol]||0)+shares>(clean.positions[order.symbol]?.shares||0))return [];
        if(side==="buy")reservedBuy+=shares*limitPrice;
        else reservedSell[order.symbol]=(reservedSell[order.symbol]||0)+shares;
        const id=typeof order.id==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(order.id)?order.id:String(Date.now())+"-"+clean.pendingOrders.length;
        return [{id,symbol:order.symbol,side,shares,limitPrice,createdAt:createdAt.toISOString()}];
      });
      clean.priceAlerts=(Array.isArray(saved.priceAlerts)?saved.priceAlerts:[]).slice(0,30).flatMap(alert=>{
        if(!alert||typeof alert!=="object"||!Object.hasOwn(assets,alert.symbol))return [];
        const direction=alert.direction,targetPrice=Number(alert.targetPrice);
        if(!["above","below"].includes(direction)||!finitePositive(targetPrice))return [];
        const id=typeof alert.id==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(alert.id)?alert.id:"alert-"+clean.priceAlerts.length;
        const createdAt=new Date(alert.createdAt);
        if(!Number.isFinite(createdAt.getTime()))return [];
        const triggeredAt=alert.triggeredAt?new Date(alert.triggeredAt):null;
        return [{id,symbol:alert.symbol,direction,targetPrice,createdAt:createdAt.toISOString(),triggeredAt:triggeredAt&&Number.isFinite(triggeredAt.getTime())?triggeredAt.toISOString():null}];
      });
      clean.startValue=finitePositive(saved.startValue)?saved.startValue:STARTING_CASH;
      clean.dayStartValue=finitePositive(saved.dayStartValue)?saved.dayStartValue:STARTING_CASH;
      return clean;
    } catch(e) { return fresh(); }
  }
  function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}catch(e){$("orderMessage").textContent="Could not save locally. Check browser storage settings.";}}
  function reservedCash(){return state.pendingOrders.filter(o=>o.side==="buy").reduce((sum,o)=>sum+o.shares*o.limitPrice,0);}
  function reservedShares(symbol){return state.pendingOrders.filter(o=>o.side==="sell"&&o.symbol===symbol).reduce((sum,o)=>sum+o.shares,0);}
  function availableCash(){return Math.max(0,state.cash-reservedCash());}
  function availableShares(symbol){return Math.max(0,(state.positions[symbol]?.shares||0)-reservedShares(symbol));}
  function positionValue(){return Object.entries(state.positions).reduce((sum,[s,p])=>sum+p.shares*assets[s].price,0);}
  function portfolio(){return state.cash+positionValue();}
  function setTone(el,value){el.classList.toggle("positive",value>=0);el.classList.toggle("negative",value<0);}
  function renderStats(){
    const value=portfolio(), total=value-state.startValue, daily=value-state.dayStartValue;
    $("portfolioValue").textContent=money(value);$("buyingPower").textContent=money(availableCash());$("cashAvailable").textContent=money(availableCash());$("accountCash").textContent=money(state.cash);
    $("dailyReturn").textContent=signed(daily);setTone($("dailyReturn"),daily);$("dailyPercent").textContent=pct(daily/state.dayStartValue*100)+" today";
    $("totalReturn").textContent=signed(total);setTone($("totalReturn"),total);$("totalPercent").textContent=pct(total/state.startValue*100)+" since start";
  }
  function renderWatchlist(){
    const query=String($("watchlistSearch").value||"").trim().toLowerCase();
    const symbols=activeSymbols().filter(s=>!query||s.toLowerCase().includes(query)||assets[s].name.toLowerCase().includes(query));const regular=symbols.filter(s=>!assets[s].meme),memes=symbols.filter(s=>assets[s].meme);const row=s=>{const a=assets[s],change=(a.price-initialPrices[s])/initialPrices[s]*100;return '<button class="stock '+(s===selected?"selected":"") +'" data-symbol="'+s+'"><span><span class="stock-name">'+s+'</span><br><span class="stock-company">'+a.name+(a.meme?" · MEME":"") +'</span></span><span class="stock-price">'+moneyFor(a.price,s)+'</span><span class="stock-change '+(change>=0?"positive":"negative") +'">'+pct(change)+'</span></button>';};$("watchlist").innerHTML=symbols.length?(marketMode==="crypto"?regular.map(row).join("")+(memes.length?'<div class="asset-group">Meme coin practice</div>'+memes.map(row).join(""):""):symbols.map(row).join("")):'<div class="empty">No assets match this search.</div>';
  }
  function renderPositions(){
    const rows=Object.entries(state.positions).filter(([,p])=>p.shares>0);
    $("positionCount").textContent=rows.length+" holding"+(rows.length===1?"":"s");
    $("positions").innerHTML=rows.length?rows.map(([s,p])=>{const price=assets[s].price,val=price*p.shares,pl=(price-p.avgCost)*p.shares;return '<tr><td><strong>'+s+'</strong><br><span class="tiny">'+assets[s].name+'</span></td><td>'+p.shares+'</td><td>'+moneyFor(p.avgCost,s)+'</td><td>'+moneyFor(price,s)+'</td><td>'+moneyFor(val,s)+'</td><td class="'+(pl>=0?'positive':'negative')+'">'+signed(pl)+'</td></tr>';}).join(""):'<tr><td colspan="6" class="empty">No positions yet. Place your first trade to get started.</td></tr>';
  }
  function renderActivity(){
    const grouped=Object.create(null);
    state.trades.forEach(t=>{
      const date=new Date(t.time);
      if(!Number.isFinite(date.getTime()))return;
      const key=date.toLocaleDateString("en-CA");
      if(!grouped[key])grouped[key]=[];
      grouped[key].push(t);
    });
    const today=new Date(),yesterday=new Date(today);
    yesterday.setDate(today.getDate()-1);
    const todayKey=today.toLocaleDateString("en-CA"),yesterdayKey=yesterday.toLocaleDateString("en-CA");
    const keys=Object.keys(grouped).sort().reverse().slice(0,7);
    const html=keys.map(key=>{
      const label=key===todayKey?"Today":key===yesterdayKey?"Yesterday":new Date(key+"T12:00:00").toLocaleDateString(undefined,{month:"long",day:"numeric",year:"numeric"});
      const rows=grouped[key].map(t=>{
        const symbol=Object.hasOwn(assets,t.symbol)?t.symbol:"Unknown";
        const side=t.side==="BUY"?"BUY":"SELL";
        const shares=Number.isFinite(Number(t.shares))?Math.max(0,Number(t.shares)):0;
        const price=Number.isFinite(Number(t.price))?Math.max(0,Number(t.price)):0;
        const time=new Date(t.time).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});
        return '<div class="activity-row"><div><div class="activity-title '+(side==="BUY"?"positive":"negative")+'">'+side+' '+shares+' '+symbol+'</div><div class="activity-meta">'+time+' · '+moneyFor(price,symbol)+' per unit · '+(t.orderType==="LIMIT"?"LIMIT":"MARKET")+'</div></div><strong>'+money(shares*price)+'</strong></div>';
      }).join("");
      return '<section class="activity-day"><div class="activity-day-label">'+label+'</div>'+rows+'</section>';
    }).join("");
    $("activity").innerHTML=html||'<div class="empty">Your completed trades will appear here.</div>';
  }
  function exportTrades(){
    const headers=["Date","Time","Symbol","Side","Shares","Price","Total","Order Type"];
    const rows=state.trades.map(t=>[new Date(t.time).toLocaleDateString("en-US"),new Date(t.time).toLocaleTimeString("en-US"),t.symbol,t.side,t.shares,Number(t.price).toFixed(2),(Number(t.shares)*Number(t.price)).toFixed(2),t.orderType||"MARKET"]);
    const quote=value=>'"'+String(value??"").replace(/"/g,'""')+'"';
    const csv=[headers,...rows].map(row=>row.map(quote).join(",")).join("\r\n");
    const blob=new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="sutton-markets-trade-history.csv";
    document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function indicativeQuote(price, crypto){
    const decimals=crypto?(price<.0001?8:price<.01?6:price<1?4:2):2;
    const scale=10**decimals, mid=price*scale;
    const halfSpread=Math.max(0.5,mid*(crypto?.0004:.0002)/2);
    const bid=Math.max(0,Math.floor(mid-halfSpread));
    const ask=Math.max(bid+1,Math.ceil(mid+halfSpread));
    const format=ticks=>"$"+(ticks/scale).toFixed(decimals);
    return {bid:format(bid),ask:format(ask),spread:format(ask-bid)};
  }
  function renderSelected(){
    const a=assets[selected],change=(a.price-initialPrices[selected])/initialPrices[selected]*100;
    const quote=indicativeQuote(a.price,a.market==="crypto");
    $("selectedName").textContent=a.name;$("selectedSymbol").textContent=selected;$("selectedPrice").textContent=moneyFor(a.price,selected);
    $("selectedChange").textContent=pct(change)+" from simulation start";setTone($("selectedChange"),change);
    $("quoteBid").textContent=quote.bid;$("quoteAsk").textContent=quote.ask;$("quoteSpread").textContent=quote.spread;
    $("orderSymbol").textContent=selected;renderOrder();drawChart();
  }
  function renderOrder(){
    const qty=Math.max(0,Number($("shares").value)||0);$("quantityLabel").textContent=marketMode==="crypto"?"Quantity (fractional coins supported)":"Quantity (whole shares)";$("shares").step=marketMode==="crypto"?"0.00000001":"1";$("shares").min=marketMode==="crypto"?"0.00000001":"1";
    const isLimit=$("orderType").value==="limit",limit=Number($("limitPrice").value);$("limitPriceField").hidden=!isLimit;
    $("orderEstimate").textContent=moneyFor(qty*(isLimit&&Number.isFinite(limit)&&limit>0?limit:assets[selected].price),selected);
    $("submitOrder").textContent=(side==="buy"?"Buy ":"Sell ")+selected;
    $("submitOrder").classList.toggle("sell-action",side==="sell");
    $("buyTab").classList.toggle("active",side==="buy");$("buyTab").classList.toggle("buy",side==="buy");
    $("sellTab").classList.toggle("active",side==="sell");$("sellTab").classList.toggle("sell",side==="sell");
    $("buyTab").setAttribute("aria-pressed",String(side==="buy"));$("sellTab").setAttribute("aria-pressed",String(side==="sell"));
  }
  function drawChart(){
    const canvas=$("priceChart"),rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    if(!rect.width)return;
    canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
    const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
    const w=rect.width,h=rect.height,left=58,right=12,top=12,bottom=28;
    const data=history[selected].slice(range==="1D"?-48:range==="1W"?-72:-100);
    const min=Math.min(...data),max=Math.max(...data),span=max-min||1;
    const plotH=h-top-bottom,plotW=w-left-right;
    const y=v=>top+plotH-((v-min)/span)*plotH,x=i=>left+i/(data.length-1)*plotW;
    ctx.font="11px ui-sans-serif,system-ui,sans-serif";ctx.fillStyle="#8b9b8f";ctx.textAlign="right";ctx.textBaseline="middle";
    for(let i=0;i<4;i++){
      const value=max-(span*i/3),yy=top+i*plotH/3;
      ctx.strokeStyle="#26352b";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(w-right,yy);ctx.stroke();
      ctx.fillText(moneyFor(value,selected),left-9,yy);
    }
    ctx.textAlign="left";ctx.textBaseline="top";ctx.fillText(range==="1D"?"Earlier":"Start",left,h-bottom+8);
    ctx.textAlign="right";ctx.fillText("Latest",w-right,h-bottom+8);
    const up=data[data.length-1]>=data[0],stroke=up?"#8ee0a5":"#ff8585";
    ctx.beginPath();data.forEach((v,i)=>i?ctx.lineTo(x(i),y(v)):ctx.moveTo(x(i),y(v)));
    ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();
    ctx.lineTo(x(data.length-1),top+plotH);ctx.lineTo(x(0),top+plotH);ctx.closePath();
    const grad=ctx.createLinearGradient(0,top,0,top+plotH);
    grad.addColorStop(0,up?"rgba(142,224,165,.14)":"rgba(255,133,133,.12)");grad.addColorStop(1,"rgba(10,16,12,0)");
    ctx.fillStyle=grad;ctx.fill();
    $("chartHighLow").textContent="High "+moneyFor(max,selected)+" · Low "+moneyFor(min,selected);
  }
  function renderPendingOrders(){const orders=state.pendingOrders;$("pendingCount").textContent=orders.length+" pending";$("pendingOrders").innerHTML=orders.length?orders.map(o=>'<div class="pending-order"><div><strong>'+o.side.toUpperCase()+' '+o.shares+' '+o.symbol+'</strong><div class="activity-meta">Limit '+moneyFor(o.limitPrice,o.symbol)+' · '+new Date(o.createdAt).toLocaleString()+'</div></div><button class="cancel-order" data-cancel-order="'+o.id+'" type="button">Cancel</button></div>').join(""):'<div class="empty">No pending orders.</div>';}
  function renderTicker(){$("tickerStrip").innerHTML=activeSymbols().map(s=>{const a=assets[s],c=(a.price-initialPrices[s])/initialPrices[s]*100;return '<span class="ticker-item"><strong>'+s+'</strong><span class="'+(c>=0?"positive":"negative") +'">'+moneyFor(a.price,s)+' '+pct(c)+'</span></span>';}).join("");}
  function renderPriceAlerts(){
    const alerts=state.priceAlerts;
    $("alertCount").textContent=alerts.length+" alert"+(alerts.length===1?"":"s");
    $("priceAlerts").innerHTML=alerts.length?alerts.map(alert=>{
      const stateLabel=alert.triggeredAt?"Triggered "+new Date(alert.triggeredAt).toLocaleString():"Watching";
      return '<div class="pending-order"><div><strong>'+alert.symbol+' '+(alert.direction==="above"?"at or above":"at or below")+' '+moneyFor(alert.targetPrice,alert.symbol)+'</strong><div class="activity-meta">'+stateLabel+'</div></div><button class="cancel-order" data-remove-alert="'+alert.id+'" type="button" aria-label="Remove '+alert.symbol+' price alert">Remove</button></div>';
    }).join(""):'<div class="empty">No price alerts yet.</div>';
  }
  function addPriceAlert(){
    const symbol=selected,direction=$("alertDirection").value,targetPrice=Number($("alertPrice").value),message=$("alertMessage");
    message.className="message";message.textContent="";
    if(!["above","below"].includes(direction)||!Number.isFinite(targetPrice)||targetPrice<=0||targetPrice>1e12){
      message.textContent="Enter a valid target price greater than zero.";message.classList.add("error");return;
    }
    if(state.priceAlerts.length>=30){message.textContent="You can keep up to 30 price alerts. Remove one before adding another.";message.classList.add("error");return;}
    state.priceAlerts.unshift({id:"alert-"+Date.now()+"-"+Math.random().toString(36).slice(2,8),symbol,direction,targetPrice:Math.round(targetPrice*1e8)/1e8,createdAt:new Date().toISOString(),triggeredAt:null});
    save();renderPriceAlerts();message.textContent="Price alert saved for "+symbol+".";message.classList.add("success");$("alertPrice").value="";
  }
  function processPriceAlerts(){
    let changed=false;
    for(const alert of state.priceAlerts){
      if(alert.triggeredAt)continue;
      const price=assets[alert.symbol]?.price;
      if(!Number.isFinite(price))continue;
      const reached=alert.direction==="above"?price>=alert.targetPrice:price<=alert.targetPrice;
      if(reached){alert.triggeredAt=new Date().toISOString();changed=true;}
    }
    if(changed){save();renderPriceAlerts();}
  }
  function render(){renderStats();renderWatchlist();renderPositions();renderActivity();renderPendingOrders();renderPriceAlerts();renderSelected();renderTicker();refreshSession();}
  function trade(){
    const qty=Number($("shares").value),price=assets[selected].price,msg=$("orderMessage"),type=$("orderType").value;
    msg.className="message";msg.textContent="";if(marketMode==="stocks"&&!stockOpen()){msg.textContent="Stock trading is closed. Regular trading hours are 9:30 AM to 4:00 PM Eastern on market days.";msg.classList.add("error");return;}
    if(qty<=0||(marketMode==="stocks"&&!Number.isInteger(qty))||(marketMode==="crypto"&&Number(qty.toFixed(8))!==qty)){msg.textContent=marketMode==="crypto"?"Enter a crypto quantity greater than zero, up to 8 decimal places.":"Enter a whole-share quantity greater than zero.";msg.classList.add("error");return;}
    if(type==="limit"){
      const limit=Number($("limitPrice").value);
      if(!Number.isFinite(limit)||limit<=0){msg.textContent="Enter a valid limit price above zero.";msg.classList.add("error");return;}
      if(side==="buy"&&qty*limit>availableCash()){msg.textContent="Not enough unreserved virtual cash for this limit order.";msg.classList.add("error");return;}
      if(side==="sell"&&qty>availableShares(selected)){msg.textContent="You do not have enough unreserved shares for this limit order.";msg.classList.add("error");return;}
      state.pendingOrders.unshift({id:String(Date.now())+"-"+Math.random().toString(36).slice(2,7),symbol:selected,side,shares:qty,limitPrice:Math.round(limit*100)/100,createdAt:new Date().toISOString()});
      save();render();msg.textContent="Limit order placed. It will fill only if the simulated price reaches your limit.";msg.classList.add("success");return;
    }
    const total=qty*price,p=state.positions[selected]||{shares:0,avgCost:0};
    if(side==="buy"){
      if(total>availableCash()){msg.textContent="Not enough unreserved virtual cash for this order.";msg.classList.add("error");return;}
      p.avgCost=(p.avgCost*p.shares+total)/(p.shares+qty);p.shares+=qty;state.positions[selected]=p;state.cash-=total;
    }else{
      if(qty>availableShares(selected)){msg.textContent="You do not own enough unreserved shares to sell.";msg.classList.add("error");return;}
      p.shares-=qty;state.cash+=total;if(p.shares===0)delete state.positions[selected];else state.positions[selected]=p;
    }
    state.trades.unshift({symbol:selected,side:side.toUpperCase(),shares:qty,price,time:new Date().toISOString(),orderType:"MARKET"});
    save();render();msg.textContent=side==="buy"?"Market buy filled in simulation.":"Market sell filled in simulation.";msg.classList.add("success");
  }
  function processLimitOrders(){
    let changed=false;
    state.pendingOrders=state.pendingOrders.filter(order=>{
      const price=assets[order.symbol]?.price;if(!Number.isFinite(price))return true;if(assets[order.symbol].market!=="crypto"&&!stockOpen())return true;
      const fills=order.side==="buy"?price<=order.limitPrice:price>=order.limitPrice;
      if(!fills)return true;
      const total=order.shares*price,p=state.positions[order.symbol]||{shares:0,avgCost:0};
      if(order.side==="buy"){
        p.avgCost=(p.avgCost*p.shares+total)/(p.shares+order.shares);p.shares+=order.shares;state.positions[order.symbol]=p;state.cash-=total;
      }else{
        if(order.shares>p.shares)return true;
        p.shares-=order.shares;state.cash+=total;if(p.shares===0)delete state.positions[order.symbol];else state.positions[order.symbol]=p;
      }
      state.trades.unshift({symbol:order.symbol,side:order.side.toUpperCase(),shares:order.shares,price,time:new Date().toISOString(),orderType:"LIMIT"});
      changed=true;return false;
    });
    if(changed)save();
  }
  $("stocksMode").addEventListener("click",()=>{marketMode="stocks";selected="AAPL";$("stocksMode").classList.add("active");$("cryptoMode").classList.remove("active");$("stocksMode").setAttribute("aria-pressed","true");$("cryptoMode").setAttribute("aria-pressed","false");render();});
  $("cryptoMode").addEventListener("click",()=>{marketMode="crypto";selected="BTC";$("cryptoMode").classList.add("active");$("stocksMode").classList.remove("active");$("stocksMode").setAttribute("aria-pressed","false");$("cryptoMode").setAttribute("aria-pressed","true");render();});
  $("watchlistSearch").addEventListener("input",renderWatchlist);
  $("watchlist").addEventListener("click",e=>{const b=e.target.closest("[data-symbol]");if(!b)return;selected=b.dataset.symbol;render();});
  $("addPriceAlert").addEventListener("click",addPriceAlert);
  $("priceAlerts").addEventListener("click",e=>{const b=e.target.closest("[data-remove-alert]");if(!b)return;state.priceAlerts=state.priceAlerts.filter(alert=>alert.id!==b.dataset.removeAlert);save();renderPriceAlerts();});
  $("shares").addEventListener("input",renderOrder);
  $("orderType").addEventListener("change",renderOrder);$("limitPrice").addEventListener("input",renderOrder);
  $("pendingOrders").addEventListener("click",e=>{const b=e.target.closest("[data-cancel-order]");if(!b)return;state.pendingOrders=state.pendingOrders.filter(o=>o.id!==b.dataset.cancelOrder);save();render();});
  $("buyTab").addEventListener("click",()=>{side="buy";renderOrder();});
  $("sellTab").addEventListener("click",()=>{side="sell";renderOrder();});
  $("submitOrder").addEventListener("click",trade);
  $("exportTrades").addEventListener("click",exportTrades);
  document.querySelectorAll("[data-range]").forEach(b=>b.addEventListener("click",()=>{range=b.dataset.range;document.querySelectorAll("[data-range]").forEach(x=>{x.classList.toggle("active",x===b);x.setAttribute("aria-pressed",String(x===b))});drawChart();}));
  $("resetAccount").addEventListener("click",()=>{if(!confirm("Reset your virtual account to $100,000 and erase all trade history?"))return;state={cash:STARTING_CASH,positions:{},trades:[],pendingOrders:[],startValue:STARTING_CASH,dayStartValue:STARTING_CASH};save();render();$("orderMessage").textContent="Virtual account reset.";});
  window.addEventListener("resize",drawChart);
  setInterval(()=>{if(document.hidden)return;const open=stockOpen();for(const [s,a] of Object.entries(assets)){if((a.market||"stocks")==="stocks"&&!open)continue;const move=(Math.random()-.495)*a.vol*2;a.price=Math.max(a.market==="crypto"?.00000001:.5,a.price*(1+move));history[s].push(a.price);if(history[s].length>100)history[s].shift();}processLimitOrders();processPriceAlerts();renderStats();renderWatchlist();renderPositions();renderPendingOrders();renderSelected();renderTicker();refreshSession();},900);
  render();
})();

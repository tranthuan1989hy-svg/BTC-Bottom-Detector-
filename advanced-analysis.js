/* BTC Săn Đáy — free public-data analysis layer.
   Sources: OKX public market endpoints + Alternative.me Fear & Greed (best effort).
   Only closed candles are used for candle-pattern and 20-candle volume comparisons.
*/
(()=>{"use strict";
const $=id=>document.getElementById(id), API="https://www.okx.com";
const TF=[["5m","5m"],["15m","15m"],["1H","1H"],["4H","4H"],["1D","1D"],["1W","1W"]];
const state={lastAlertKey:"",permission:false};
const nfmt=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:2});
const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const set=(id,v)=>{const e=$(id);if(e)e.textContent=v};
const cls=(id,c)=>{const e=$(id);if(e)e.className=c};
async function json(url){const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(j.code!==undefined&&j.code!=="0")throw Error(j.msg||"OKX error");return j.data??j;}
async function candles(bar){const a=await json(API+"/api/v5/market/candles?instId=BTC-USDT&bar="+bar+"&limit=120");return a.filter(x=>x[8]==="1").map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]})).sort((x,y)=>x.t-y.t);}
function rsi(values,p=14){if(values.length<=p)return null;let g=0,l=0;for(let i=1;i<=p;i++){let d=values[i]-values[i-1];g+=Math.max(d,0);l+=Math.max(-d,0)}g/=p;l/=p;for(let i=p+1;i<values.length;i++){let d=values[i]-values[i-1];g=(g*(p-1)+Math.max(d,0))/p;l=(l*(p-1)+Math.max(-d,0))/p}return l===0?100:100-100/(1+g/l);}
function pivots(a,key,span=2){const out=[];for(let i=span;i<a.length-span;i++){let v=a[i][key],ok=true;for(let j=1;j<=span;j++)if(key==="l"?(a[i-j].l<v||a[i+j].l<v):(a[i-j].h>v||a[i+j].h>v)){ok=false;break}if(ok)out.push({i,v})}return out;}
function analyze(a,label){
 if(a.length<30)return {label,error:"Thiếu nến đã đóng"};
 const x=a.at(-1),p=a.at(-2),cl=a.map(z=>z.c),rv=rsi(cl),volBase=avg(a.slice(-21,-1).map(z=>z.v)),volRatio=volBase?x.v/volBase:null;
 const range=Math.max(x.h-x.l,1e-9),body=Math.abs(x.c-x.o),lower=Math.min(x.o,x.c)-x.l,upper=x.h-Math.max(x.o,x.c);
 const pinBull=lower/range>=.55&&body/range<=.38&&x.c>=x.l+range*.58;
 const pinBear=upper/range>=.55&&body/range<=.38&&x.c<=x.l+range*.42;
 const bullEngulf=x.c>x.o&&p.c<p.o&&x.o<=p.c&&x.c>=p.o;
 const bearEngulf=x.c<x.o&&p.c>p.o&&x.o>=p.c&&x.c<=p.o;
 const lows=pivots(a,"l"), highs=pivots(a,"h");
 const higherLow=lows.length>=2&&lows.at(-1).v>lows.at(-2).v;
 const lowerHigh=highs.length>=2&&highs.at(-1).v<highs.at(-2).v;
 let bullDiv=false,bearDiv=false;
 if(lows.length>=2){const u=lows.at(-2),v=lows.at(-1);const rr=rsi(cl.slice(0,v.i+1));const r1=rsi(cl.slice(0,u.i+1));bullDiv=v.v<u.v&&rr!==null&&r1!==null&&rr>r1+2}
 if(highs.length>=2){const u=highs.at(-2),v=highs.at(-1);const rr=rsi(cl.slice(0,v.i+1));const r1=rsi(cl.slice(0,u.i+1));bearDiv=v.v>u.v&&rr!==null&&r1!==null&&rr<r1-2}
 const support=Math.min(...a.slice(-25,-1).map(z=>z.l)),resistance=Math.max(...a.slice(-25,-1).map(z=>z.h));
 const supportReaction=x.l<=support*1.003&&x.c>support;
 const resistanceReaction=x.h>=resistance*.997&&x.c<resistance;
 const breakoutUp=x.c>resistance&&volRatio!==null&&volRatio>=1.35;
 const breakoutDown=x.c<support&&volRatio!==null&&volRatio>=1.35;
 const sellPressure=x.c<x.o&&volRatio!==null&&volRatio>=1.35;
 const buyConfirm=x.c>x.o&&volRatio!==null&&volRatio>=1.35&&x.c>x.l+range*.7;
 const sellWeakening=volRatio!==null&&volRatio<.8&&x.c>=p.c;
 const bull=[supportReaction,pinBull,bullEngulf,bullDiv,higherLow,breakoutUp,buyConfirm,sellWeakening].filter(Boolean).length;
 const bear=[resistanceReaction,pinBear,bearEngulf,bearDiv,lowerHigh,breakoutDown,sellPressure].filter(Boolean).length;
 const trend=cl.at(-1)>avg(cl.slice(-20))?"Trên SMA20":"Dưới SMA20";
 return {label,last:x,price:x.c,rsi:rv,volRatio,support,resistance,pinBull,pinBear,bullEngulf,bearEngulf,bullDiv,bearDiv,higherLow,lowerHigh,supportReaction,resistanceReaction,breakoutUp,breakoutDown,sellPressure,buyConfirm,sellWeakening,bull,bear,trend};
}
function renderTimeframes(items){
 const body=$("tfBody");if(!body)return;
 body.innerHTML=items.map(a=>{if(a.error)return '<div class="row"><span>'+a.label+'</span><b>Thiếu dữ liệu</b></div>';
 const v=a.volRatio===null?"Không tính được":a.volRatio.toFixed(2)+"× MA20";
 const s=a.bull>=4?"TÍN HIỆU TĂNG MẠNH":a.bear>=4?"TÍN HIỆU GIẢM MẠNH":a.bull>a.bear?"Nghiêng tăng":a.bear>a.bull?"Nghiêng giảm":"Trung tính";
 return '<div class="metric"><div class="headrow"><b>'+a.label+'</b><b>'+s+'</b></div><div class="note">RSI(14): '+(a.rsi===null?"--":a.rsi.toFixed(1))+' · Volume: '+v+'</div><div class="note">Tăng '+a.bull+'/8 · Giảm '+a.bear+'/7 · '+a.trend+'</div><div class="note">Hỗ trợ tham chiếu '+nfmt(a.support)+' · Kháng cự '+nfmt(a.resistance)+'</div><div class="note">Rút chân '+(a.pinBull?"Có":"Không")+' · Engulfing tăng '+(a.bullEngulf?"Có":"Không")+' · RSI phân kỳ '+(a.bullDiv?"Có":"Không")+' · Higher-low '+(a.higherLow?"Có":"Không")+' · Phá đỉnh '+(a.breakoutUp?"Có":"Không")+'</div></div>'}).join("");
}
async function orderflow(){
 const [tr,book]=await Promise.all([json(API+"/api/v5/market/trades?instId=BTC-USDT&limit=100"),json(API+"/api/v5/market/books?instId=BTC-USDT&sz=20")]);
 let buy=0,sell=0;tr.forEach(t=>{const q=+t.sz;if(t.side==="buy")buy+=q;else sell+=q});
 const bids=book[0].bids.reduce((s,x)=>s+(+x[0])*(+x[1]),0),asks=book[0].asks.reduce((s,x)=>s+(+x[0])*(+x[1]),0);
 return {buy,sell,ratio:buy+sell?buy/(buy+sell):null,bidValue:bids,askValue:asks,imbalance:bids+asks?(bids-asks)/(bids+asks):null};
}
function alerts(items,flow){
 const a=items.filter(x=>!x.error),bull=a.filter(x=>x.bull>=4),bear=a.filter(x=>x.bear>=4);
 const msgs=[];
 if(bull.length)msgs.push("Đồng thuận tăng >=4 yếu tố: "+bull.map(x=>x.label).join(", "));
 if(bear.length)msgs.push("Đồng thuận giảm >=4 yếu tố: "+bear.map(x=>x.label).join(", "));
 if(flow.imbalance!==null&&Math.abs(flow.imbalance)>.18)msgs.push("Order book lệch "+(flow.imbalance>0?"mua":"bán")+" đáng chú ý ("+(flow.imbalance*100).toFixed(1)+"%).");
 if(flow.ratio!==null&&(flow.ratio>.62||flow.ratio<.38))msgs.push("Giao dịch chủ động 100 lệnh gần nhất nghiêng "+(flow.ratio>.62?"mua":"bán")+".");
 if(!msgs.length)msgs.push("Chưa có tín hiệu đồng thuận mạnh; vẫn theo dõi mọi thay đổi dữ liệu.");
 const key=msgs.join("|");
 set("advancedAlerts",msgs.join(" "));
 if(key!==state.lastAlertKey){state.lastAlertKey=key;if(state.permission&&"Notification"in window&&Notification.permission==="granted")new Notification("BTC Săn Đáy — cập nhật",{body:msgs.join(" ").slice(0,220)});}
}
async function refresh(){
 set("advancedStatus","Đang cập nhật dữ liệu miễn phí…");
 try{
  const results=await Promise.all(TF.map(async ([label,bar])=>{try{return analyze(await candles(bar),label)}catch(e){return {label,error:e.message}}}));
  renderTimeframes(results);
  const flow=await orderflow();
  set("tradeBuy",flow.buy.toFixed(4)+" BTC");set("tradeSell",flow.sell.toFixed(4)+" BTC");
  set("tradeRatio",flow.ratio===null?"--":(flow.ratio*100).toFixed(1)+"% mua chủ động");
  set("bookImbalance",flow.imbalance===null?"--":(flow.imbalance*100).toFixed(1)+"% "+(flow.imbalance>=0?"nghiêng bid":"nghiêng ask"));
  const good=results.filter(x=>!x.error).length;
  const b=results.filter(x=>!x.error).reduce((s,x)=>s+x.bull,0),d=results.filter(x=>!x.error).reduce((s,x)=>s+x.bear,0);
  const confirmed=results.filter(x=>!x.error&&x.bull>=4), bearish=results.filter(x=>!x.error&&x.bear>=4);
  set("advancedStatus","OKX: "+good+"/6 khung · cập nhật "+new Date().toLocaleString("vi-VN"));
  set("multiConfirm",confirmed.length?"TÍN HIỆU TĂNG ĐỦ 4 YẾU TỐ: "+confirmed.map(x=>x.label).join(", "):"CHƯA XÁC NHẬN ĐÁY — chưa có khung nào đủ 4 yếu tố tăng.");
  set("multiConfirmDetail","Đồng thuận thô: tăng "+b+" · giảm "+d+". Khung giảm đủ 4 yếu tố: "+(bearish.length?bearish.map(x=>x.label).join(", "):"chưa có")+". Cần kiểm tra chất lượng và tính độc lập của bằng chứng trước quyết định.");

  alerts(results,flow);
 }catch(e){set("advancedStatus","Không lấy được dữ liệu nâng cao: "+e.message);set("advancedAlerts","Dữ liệu không truy xuất được; không suy diễn tín hiệu.");}
}
async function sentiment(){
 try{const a=await json("https://api.alternative.me/fng/?limit=1");const v=a.data?.[0];if(v){set("fearGreed",v.value+"/100 · "+v.value_classification);set("fearGreedDate",new Date(Number(v.timestamp)*1000).toLocaleString("vi-VN"));}}catch(e){set("fearGreed","Không truy xuất được nguồn miễn phí");set("fearGreedDate","Không có dữ liệu");}
}
document.addEventListener("DOMContentLoaded",()=>{
 const b=$("advancedRefresh");if(b)b.addEventListener("click",refresh);
 const n=$("advancedNotify");if(n)n.addEventListener("click",async()=>{if(!("Notification"in window)){set("advancedNotifyState","Trình duyệt không hỗ trợ thông báo.");return}const p=await Notification.requestPermission();state.permission=p==="granted";set("advancedNotifyState",state.permission?"Đã bật thông báo khi ứng dụng đang mở.":"Chưa được cấp quyền thông báo.");});
 refresh();sentiment();setInterval(refresh,60000);setInterval(sentiment,900000);
});
})();
/* BTC Bottom Detector — Reversal Engine V2
 * Rule-based evidence dashboard. Not an investment signal or a trained AI model.
 * Public OKX candles only; missing inputs are excluded rather than treated as bullish.
 */
(()=>{
"use strict";
const $=id=>document.getElementById(id);
const box=$("bottomEngine"); if(!box)return;
const state={last:null,timer:null,lastAlert:"",prevOi:null};
const fmt=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:2});
const pct=n=>(n*100).toFixed(1)+"%";
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function candles(bar){
 const u="https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar="+bar+"&limit=100";
 const r=await fetch(u,{cache:"no-store"}); if(!r.ok)throw Error("OKX "+r.status);
 const j=await r.json(); if(j.code!=="0"||!Array.isArray(j.data)||j.data.length<30)throw Error("Thiếu dữ liệu nến "+bar);
 return j.data.slice().reverse().map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5],closed:x[8]==="1"})).filter(x=>x.closed&&[x.o,x.h,x.l,x.c,x.v].every(Number.isFinite));
}
function analyze(a,label){
 if(a.length<25)throw Error("Không đủ nến "+label);
 const x=a[a.length-1],prev=a[a.length-2],recent=a.slice(-20),volBase=recent.slice(0,-1).reduce((s,c)=>s+c.v,0)/19;
 const body=Math.abs(x.c-x.o),range=Math.max(x.h-x.l,1e-9),lower=Math.min(x.o,x.c)-x.l,upper=x.h-Math.max(x.o,x.c);
 const bodyRatio=body/range,lowerRatio=lower/range,upperRatio=upper/range,volRatio=volBase?x.v/volBase:0;
 const support=Math.min(...a.slice(-21,-1).map(c=>c.l)),resistance=Math.max(...a.slice(-21,-1).map(c=>c.h));
 const nearSupport=x.c>0?Math.max(0,1-Math.abs(x.c-support)/x.c/0.012):0;
 const red=a.slice(-5).filter(c=>c.c<c.o),last3=a.slice(-3),bodyAvg=last3.reduce((s,c)=>s+Math.abs(c.c-c.o)/Math.max(c.h-c.l,1e-9),0)/3;
 const falling=a.slice(-6,-1).filter((c,i,z)=>i>0&&c.c<z[i-1].c).length;
 const shrinking=bodyRatio<Math.max(0.28,bodyAvg*0.85);
 const rejection=lowerRatio>=0.42&&bodyRatio<=0.48&&x.c>=x.l+range*0.55;
 const sellExhaustion=shrinking&&falling>=2&&volRatio<1.25;
 const absorption=lowerRatio>=0.35&&volRatio>=1.15&&x.c>x.l+range*0.5;
 const supportHold=x.l<=support*1.003&&x.c>support;
 const breakout=x.c>resistance&&x.c>prev.h&&volRatio>=1.2;
 const breakdown=x.c<support&&x.c<x.o&&volRatio>=1.3;
 const rsi=(()=>{let up=0,dn=0;for(let i=a.length-14;i<a.length;i++){const d=a[i].c-a[i-1].c;if(d>0)up+=d;else dn-=d}return dn===0?100:100-100/(1+(up/14)/(dn/14||1e-9))})();
 const features={shrinking,rejection,sellExhaustion,absorption,supportHold,breakout,breakdown,nearSupport:nearSupport>0.5,lowRsi:rsi<35,volRatio};
 let score=0,available=0;
 const add=(ok,weight)=>{available+=weight;if(ok)score+=weight};
 add(shrinking,15);add(rejection,15);add(sellExhaustion,15);add(absorption,15);add(supportHold,15);add(nearSupport>0.5,10);add(rsi<35,5);add(volRatio>=1.2&&x.c>x.o,5);add(breakout,5);
 if(breakdown)score=Math.max(0,score-25);
 return {label,price:x.c,support,resistance,rsi,volRatio,bodyRatio,lowerRatio,upperRatio,score,available,features,breakdown,breakout,barTime:x.t};
}
function render(items,d){
 const all=items.filter(Boolean);let score=all.length?Math.round(all.reduce((s,x)=>s+x.score,0)/all.length):0;
 const f=all.map(x=>x.features);
 const oiSupport=!!(d&&d.oiChangePct!==null&&d.oiChangePct>0.1&&all.some(x=>x.features.supportHold||x.features.rejection||x.features.absorption));
 const fundingCrowded=!!(d&&d.fundingRate>0.0005);
 if(oiSupport)score=Math.min(100,score+5);
 const has=(k)=>f.some(z=>z[k]),both=(k)=>f.length===all.length&&f.every(z=>z[k]);
 const by=Object.fromEntries(all.map(x=>[x.label,x]));
 const confirm=["1H","4H"].every(k=>by[k]?.breakout&&by[k]?.features.supportHold)&&["1D","1W"].every(k=>by[k]&&!by[k].breakdown&&(by[k].features.supportHold||by[k].features.absorption||by[k].features.rejection));
 const forming=score>=60&&has("supportHold")&&(has("absorption")||has("rejection"))&&has("sellExhaustion")&&!all.some(x=>x.breakdown);
 const watch=score>=30||has("shrinking")||has("rejection");
 const label=confirm?"ĐÃ XÁC NHẬN ĐẢO CHIỀU":forming?"CÓ DẤU HIỆU TẠO ĐÁY":watch?"ĐANG DÒ ĐÁY":"CHƯA CÓ TÍN HIỆU ĐÁY";
 const color=confirm?"#4bd4a2":forming?"#4bd4a2":watch?"#f3c66b":"#8da5bd";
 const conditions=[
 ["Thân nến co hẹp",has("shrinking")],
 ["Rút chân / từ chối giá thấp",has("rejection")],
 ["Lực bán suy yếu",has("sellExhaustion")],
 ["Hấp thụ lực bán",has("absorption")],
 ["Giữ được vùng hỗ trợ",has("supportHold")],
 ["Đóng nến vượt kháng cự ở 1H/4H",["1H","4H"].every(k=>by[k]?.breakout)],["OI tăng cùng phản ứng tại hỗ trợ",oiSupport],["Funding dương cao · cảnh giác Long đông",fundingCrowded]
 ];
 const rows=all.map(x=>'<div class="metric"><small>Khung '+x.label+'</small><b>'+fmt(x.price)+' USDT</b><small>Điểm '+x.score+'/100 · RSI '+x.rsi.toFixed(1)+' · Volume '+x.volRatio.toFixed(2)+'× TB19</small><small>Hỗ trợ gần: '+fmt(x.support)+' · Kháng cự: '+fmt(x.resistance)+'</small><small>Râu dưới '+pct(x.lowerRatio)+' · Thân nến '+pct(x.bodyRatio)+'</small></div>').join("");
 const list=conditions.map(([t,ok])=>'<div class="watchrow"><span>'+t+'</span><b style="color:'+(ok?"#4bd4a2":"#8da5bd")+'">'+(ok?"ĐẠT":"CHƯA ĐẠT")+'</b></div>').join("");
 const derivLine=d?(" | OI "+fmt(d.oiUsd/1e9)+"B USD · biến động snapshot "+(d.oiChangePct===null?"chưa đủ mẫu":d.oiChangePct.toFixed(3)+"%")+" · Funding "+(d.fundingRate*100).toFixed(4)+"%"):" | OI/Funding chưa khả dụng";
 const warnings=all.some(x=>x.breakdown)?"CẢNH BÁO: Có khung thời gian đóng dưới đáy 20 nến kèm volume cao. Tạm khóa kết luận tạo đáy.":confirm?"Khung 1H và 4H vượt kháng cự với volume xác nhận, trong khi 1D và 1W không phủ định; đây là xác nhận kỹ thuật theo quy tắc, không bảo đảm giá tiếp tục tăng.":forming?"Nhiều dấu hiệu tạo đáy đồng thuận, nhưng cần theo dõi nến tiếp theo và tránh coi đây là đáy chắc chắn.":"Chưa đủ bằng chứng đồng thuận. Theo dõi phản ứng giá tại hỗ trợ; không suy diễn điểm số thành xác suất tăng.";
 box.innerHTML='<div class="journal"><div class="journal-head"><b>AI REVERSAL ENGINE V3 · ĐÁNH GIÁ ĐA TÍN HIỆU</b><span class="badge" id="bottomUpdated">VỪA CẬP NHẬT</span></div><div style="margin:12px 0;padding:15px;border:1px solid '+color+'55;border-radius:13px;background:#0a1928"><small class="hint">TRẠNG THÁI HIỆN TẠI</small><div style="font-size:22px;font-weight:850;color:'+color+'">'+label+'</div><div style="font-size:30px;font-weight:850">'+score+'<small style="font-size:12px;color:#8da5bd"> / 100 · điểm quy tắc, không phải xác suất</small></div></div><div class="grid">'+rows+'</div><div style="margin-top:12px"><b>Kiểm tra điều kiện đảo chiều</b>'+list+'</div><p class="hint" style="margin-top:12px">'+esc(warnings)+'</p><p class="hint">Cập nhật: '+new Date().toLocaleString("vi-VN")+'. Nến chưa đóng bị loại. Dữ liệu gồm OHLCV và OI/Funding công khai OKX nếu khả dụng.'+esc(derivLine)+'. OI tăng không tự chứng minh hấp thụ hay phe mua; chỉ cộng điểm nhỏ khi đồng thời có phản ứng tại hỗ trợ. Chưa có xác nhận ETF hoặc ví cá voi gắn nhãn.</p><div class="voice-actions"><button id="bottomRefresh" class="voice-main">↻ Cập nhật ngay</button><button id="bottomNotify" class="secondary">🔔 Cho phép cảnh báo</button></div><div class="voice-status" id="bottomMsg">Tự kiểm tra mỗi 60 giây khi trang ứng dụng đang mở.</div></div>';
 $("bottomRefresh")?.addEventListener("click",run);
 $("bottomNotify")?.addEventListener("click",async()=>{if(!("Notification"in window)){$("bottomMsg").textContent="Trình duyệt không hỗ trợ thông báo.";return}const p=await Notification.requestPermission();$("bottomMsg").textContent=p==="granted"?"Đã bật thông báo khi trang còn hoạt động.":"Chưa cấp quyền thông báo.";});
 const key=label+":"+Math.floor(score/10);
 if((confirm||forming)&&key!==state.lastAlert&&"Notification"in window&&Notification.permission==="granted"){try{new Notification("BTC Bottom Detector · "+label,{body:"Điểm quy tắc "+score+"/100. Mở ứng dụng để xem các điều kiện và rủi ro."})}catch{}state.lastAlert=key;}
 state.last={items:all,score,label};
}
async function getDerivatives(){
 try{
  const [oj,fj]=await Promise.all([
   fetch("https://www.okx.com/api/v5/public/open-interest?instType=SWAP&instId=BTC-USDT-SWAP",{cache:"no-store"}).then(r=>r.json()),
   fetch("https://www.okx.com/api/v5/public/funding-rate?instId=BTC-USDT-SWAP",{cache:"no-store"}).then(r=>r.json())
  ]);
  if(oj.code!=="0"||fj.code!=="0"||!oj.data?.[0]||!fj.data?.[0])throw Error("Thiếu OI/Funding");
  const oi=+(oj.data[0].oiUsd||0),funding=+(fj.data[0].fundingRate||0);
  const change=state.prevOi?((oi-state.prevOi)/state.prevOi)*100:null;state.prevOi=oi;
  return {oiUsd:oi,oiChangePct:change,fundingRate:funding};
 }catch(e){return null}
}
async function run(){
 const msg=$("bottomMsg");if(msg)msg.textContent="Đang lấy nến 5m/15m/1H/4H/1D/1W và dữ liệu phái sinh OKX…";
 try{
  const [m5,m15,h1,h4,d1,w1,d]=await Promise.all([candles("5m"),candles("15m"),candles("1H"),candles("4H"),candles("1D"),candles("1W"),getDerivatives()]);
  render([analyze(m5,"5m"),analyze(m15,"15m"),analyze(h1,"1H"),analyze(h4,"4H"),analyze(d1,"1D"),analyze(w1,"1W")],d);
  if(msg)msg.textContent="Đã cập nhật OKX · "+new Date().toLocaleTimeString("vi-VN")+(d?" · Có OI/Funding":" · Thiếu OI/Funding, không cộng điểm phái sinh");
 }catch(e){if(msg)msg.textContent="Không lấy được dữ liệu: "+e.message+". Giữ nguyên kết quả trước đó và thử lại.";}
};
run();state.timer=setInterval(()=>{if(!document.hidden)run()},60000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)run()});
})();

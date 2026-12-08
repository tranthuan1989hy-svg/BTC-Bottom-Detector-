/* BTC Bottom Detector — sentiment and liquidation data layer
 * Fear & Greed: Alternative.me public API (daily snapshot).
 * Liquidation heatmap: requires a trusted backend endpoint; never fabricate clusters.
 */
(()=>{"use strict";
const $=id=>document.getElementById(id);const root=$("sentimentLiquidation");if(!root)return;
const fmt=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:1});
function mood(n){if(n<=20)return"Rất sợ hãi";if(n<=40)return"Sợ hãi";if(n<=60)return"Trung lập";if(n<=80)return"Tham lam";return"Rất tham lam"}
async function loadFear(){const status=$("sentimentStatus"),msg=$("sentimentMessage");try{
 const r=await fetch("https://api.alternative.me/fng/?limit=7&format=json",{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);
 const j=await r.json();if(!j.data||!j.data.length)throw Error("Nguồn không trả dữ liệu");
 const d=j.data[0],n=Number(d.value),hist=j.data.slice(1,4).map(x=>Number(x.value));
 if(!Number.isFinite(n))throw Error("Giá trị không hợp lệ");
 const prior=hist.length?hist.reduce((a,b)=>a+b,0)/hist.length:null;
 $("sentimentMetrics").innerHTML='<div class="metric"><small>Fear & Greed</small><b>'+n+'/100</b></div><div class="metric"><small>Tâm lý hiện tại</small><b>'+mood(n)+'</b></div><div class="metric"><small>Trung bình 3 snapshot trước</small><b>'+(prior===null?"—":prior.toFixed(0)+"/100")+'</b></div><div class="metric"><small>Thời điểm snapshot</small><b>'+new Date(Number(d.timestamp)*1000).toLocaleDateString("vi-VN")+'</b></div>';
 status.textContent="ĐÃ CẬP NHẬT";msg.textContent="Nguồn Alternative.me · dữ liệu tâm lý theo snapshot ngày. Chỉ số thấp thể hiện sợ hãi, không tự động xác nhận đáy.";
 }catch(e){status.textContent="THIẾU DỮ LIỆU";msg.textContent="Không lấy được Fear & Greed: "+e.message+". Không thay bằng số liệu ước tính."}}
async function loadLiq(){const out=$("liqMap"),stamp=$("liqUpdated");out.textContent="Đang kiểm tra API heatmap…";try{
 const r=await fetch("./api/btc-liquidation-map",{cache:"no-store"});if(!r.ok)throw Error("API chưa được triển khai (HTTP "+r.status+")");
 const j=await r.json();if(!j||!Array.isArray(j.upside_top_points)||!Array.isArray(j.downside_top_points)||!j.reference_price||!j.as_of)throw Error("Thiếu cấu trúc / dấu thời gian dữ liệu");
 const row=(p,side)=>p.slice(0,4).map(x=>'<div class="watchrow"><span>'+side+' · $'+fmt(x.price)+'</span><b>'+((x.distance_pct>0?"+":"")+Number(x.distance_pct).toFixed(2))+'%</b></div>').join("");
 out.innerHTML='<div class="grid"><div class="metric"><small>Giá tham chiếu</small><b>$'+fmt(j.reference_price)+'</b></div><div class="metric"><small>Khung heatmap</small><b>'+String(j.range||"—")+'</b></div></div><div style="margin-top:8px"><b>Áp lực phía trên</b>'+row(j.upside_top_points,"SHORT")+'<b>Áp lực phía dưới</b>'+row(j.downside_top_points,"LONG")+'</div>';
 stamp.textContent="As of "+new Date(j.as_of).toLocaleString("vi-VN");
 }catch(e){out.innerHTML='<div class="empty">Chưa có heatmap live được xác minh.</div>';stamp.textContent="Chưa kết nối";}}
$("sentimentRefresh")?.addEventListener("click",loadFear);$("liqRefresh")?.addEventListener("click",loadLiq);
loadFear();loadLiq();document.addEventListener("visibilitychange",()=>{if(!document.hidden){loadFear();loadLiq()}});
})();
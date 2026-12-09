/* Trading Range Detector — OKX confirmed candles only. Heuristic analysis, no fabricated OHLCV. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const API = "https://www.okx.com";
  const fmt = n => Number(n).toLocaleString("en-US",{maximumFractionDigits:2});
  const pct = n => (n*100).toFixed(2)+"%";
  const stateText = (id, value) => { const el=$(id); if(el) el.textContent=value; };
  const avg = a => a.length ? a.reduce((s,x)=>s+x,0)/a.length : 0;
  const candleRange = x => Math.max(x.h-x.l,1e-9);
  const body = x => Math.abs(x.c-x.o);
  const isUp = x => x.c>x.o;
  const isDown = x => x.c<x.o;

  async function candles(bar, limit=100) {
    const url=API+"/api/v5/market/candles?instId=BTC-USDT&bar="+bar+"&limit="+limit;
    const res=await fetch(url,{cache:"no-store"});
    if(!res.ok) throw new Error("OKX HTTP "+res.status);
    const json=await res.json();
    if(json.code!=="0") throw new Error(json.msg||"OKX API error");
    return (json.data||[])
      .filter(x=>x[8]==="1")
      .map(x=>({ts:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}))
      .sort((a,b)=>a.ts-b.ts);
  }

  function analyze(data, label, windowSize) {
    if(data.length<45) return {label,error:"Chưa đủ 45 nến đã đóng."};
    const end=data.length, zone=data.slice(-windowSize), before=data.slice(-windowSize-20,-windowSize);
    const last=zone[zone.length-1], rangeCandles=zone.slice(0,-1);
    const high=Math.max(...rangeCandles.map(x=>x.h)), low=Math.min(...rangeCandles.map(x=>x.l));
    const height=high-low, mid=(high+low)/2;
    const atr=avg(data.slice(-15).map(candleRange));
    const tol=Math.max(height*.16,atr*.22);
    const topTouches=rangeCandles.filter(x=>high-x.h<=tol).length;
    const bottomTouches=rangeCandles.filter(x=>x.l-low<=tol).length;
    const rangePct=height/Math.max(last.c,1);
    const prevHeight=before.length?Math.max(...before.map(x=>x.h))-Math.min(...before.map(x=>x.l)):0;
    const compressed=prevHeight>0&&height<prevHeight*.88;
    const enoughTouches=topTouches>=2&&bottomTouches>=2;
    const compact=height<=atr*6.5;
    const valid=enoughTouches&&compact&&rangePct<.055;
    const baseVol=avg(before.map(x=>x.v));
    const zoneVol=avg(zone.map(x=>x.v));
    const volumeRatio=baseVol?zoneVol/baseVol:null;
    const drying=volumeRatio!==null&&volumeRatio<.82;
    const highVolRed=zone.filter(x=>isDown(x)&&baseVol>0&&x.v>baseVol*1.15);
    const highVolGreen=zone.filter(x=>isUp(x)&&baseVol>0&&x.v>baseVol*1.15);
    const redEffort=avg(highVolRed.map(x=>body(x)/candleRange(x)));
    const greenEffort=avg(highVolGreen.map(x=>body(x)/candleRange(x)));
    const supportHeld=last.c>low+height*.28;
    const resistanceHeld=last.c<high-height*.28;
    const sellAbsorb=highVolRed.length>=2&&redEffort<.48&&bottomTouches>=2&&supportHeld;
    const buyAbsorb=highVolGreen.length>=2&&greenEffort<.48&&topTouches>=2&&resistanceHeld;
    const nearTop=last.c>=low+height*.72, nearBottom=last.c<=low+height*.28;
    const upVol=avg(zone.filter(isUp).map(x=>x.v));
    const downVol=avg(zone.filter(isDown).map(x=>x.v));
    const directionalRatio=downVol?upVol/downVol:(upVol?9:1);
    const closeOutsideUp=last.c>high;
    const closeOutsideDown=last.c<low;
    const lastBody=body(last)/candleRange(last);
    const breakoutUp=closeOutsideUp&&last.v>baseVol*1.35&&lastBody>.45;
    const breakoutDown=closeOutsideDown&&last.v>baseVol*1.35&&lastBody>.45;
    const priorTrend=data.slice(-windowSize-8,-windowSize);
    const trendMove=priorTrend.length?(last.c-priorTrend[0].c)/priorTrend[0].c:0;
    const position=Math.max(0,Math.min(100,(last.c-low)/Math.max(height,1e-9)*100));
    let bias="CÂN BẰNG — CHƯA RÕ HƯỚNG", biasClass="warn", reasons=[];
    let upScore=0,downScore=0;
    if(sellAbsorb){upScore+=3;reasons.push("Nhiều nến đỏ volume cao nhưng hiệu quả giảm giá thấp; vùng đáy đang được giữ.")}
    if(buyAbsorb){downScore+=3;reasons.push("Nhiều nến xanh volume cao nhưng hiệu quả tăng giá thấp; vùng đỉnh đang bị hấp thụ.")}
    if(directionalRatio>1.25){upScore++;reasons.push("Volume trung bình nến tăng trội hơn nến giảm.")}
    if(directionalRatio<.8){downScore++;reasons.push("Volume trung bình nến giảm trội hơn nến tăng.")}
    if(drying){reasons.push("Volume trong vùng thấp hơn nền 20 nến trước: lực giao dịch đang co lại.")}
    if(compressed){reasons.push("Biên độ vùng mới co hẹp so với vùng liền trước.")}
    if(nearBottom&&sellAbsorb){upScore++;reasons.push("Giá ở nửa dưới vùng nhưng lực bán không đẩy giá đi xa.")}
    if(nearTop&&buyAbsorb){downScore++;reasons.push("Giá ở nửa trên vùng nhưng lực mua không đẩy giá đi xa.")}
    if(breakoutUp){bias="PHÁ VỠ LÊN — CÓ XÁC NHẬN BAN ĐẦU";biasClass="good";upScore+=4;reasons.push("Nến đã đóng trên cạnh trên, volume >1,35 lần nền và thân nến đủ lớn. Chờ retest để xác nhận bền vững.")}
    else if(breakoutDown){bias="PHÁ VỠ XUỐNG — CÓ XÁC NHẬN BAN ĐẦU";biasClass="bad";downScore+=4;reasons.push("Nến đã đóng dưới cạnh dưới, volume >1,35 lần nền và thân nến đủ lớn.")}
    else if(upScore>=3&&upScore>downScore){bias="NGHIÊNG TĂNG — CÓ DẤU HIỆU HẤP THỤ BÁN";biasClass="good"}
    else if(downScore>=3&&downScore>upScore){bias="NGHIÊNG GIẢM — CÓ DẤU HIỆU HẤP THỤ MUA";biasClass="bad"}
    else if(drying&&compressed){bias="CO HẸP — CHỜ PHÁ VỠ";biasClass="warn"}
    if(!reasons.length)reasons.push("Chưa có bằng chứng volume và phản ứng giá đủ rõ để nghiêng về bên mua hoặc bên bán.");
    const boxLabel=valid?"ĐÃ PHÁT HIỆN VÙNG DAO ĐỘNG":"CHƯA ĐỦ ĐIỀU KIỆN TẠO KHUNG";
    return {label,valid,boxLabel,high,low,mid,height,rangePct,topTouches,bottomTouches,position,volumeRatio,drying,compressed,sellAbsorb,buyAbsorb,upScore,downScore,bias,biasClass,reasons,trendMove,last,baseVol,windowSize,breakoutUp,breakoutDown,chartData:data.slice(-42)};
  }

  function renderChart(a, prefix) {
    const el=$(prefix+"Chart");
    if(!el||!a.chartData||!a.chartData.length)return;
    const data=a.chartData, W=640, H=220, top=12, bottom=166, volTop=178, volBottom=210;
    const lo=Math.min(...data.map(x=>x.l)), hi=Math.max(...data.map(x=>x.h)), span=Math.max(hi-lo,1e-9);
    const maxV=Math.max(...data.map(x=>x.v),1), step=W/data.length, candleW=Math.max(3,step*.56);
    const y=v=>top+(hi-v)/span*(bottom-top);
    const zoneStart=Math.max(0,data.length-a.windowSize);
    let s='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Biểu đồ nến và khung dao động '+a.label+'" xmlns="http://www.w3.org/2000/svg">';
    [0,.25,.5,.75,1].forEach(t=>{const yy=top+t*(bottom-top);s+='<line x1="0" y1="'+yy+'" x2="'+W+'" y2="'+yy+'" stroke="#31445b" stroke-width="1" opacity=".55"/>';});
    data.forEach((x,i)=>{
      const cx=(i+.5)*step, up=x.c>=x.o, color=up?"#20c997":"#ff6577", y1=y(Math.max(x.o,x.c)), y2=y(Math.min(x.o,x.c)), bh=Math.max(1.5,y2-y1);
      s+='<line x1="'+cx+'" y1="'+y(x.h)+'" x2="'+cx+'" y2="'+y(x.l)+'" stroke="'+color+'" stroke-width="1.4"/>';
      s+='<rect x="'+(cx-candleW/2)+'" y="'+y1+'" width="'+candleW+'" height="'+bh+'" rx="1" fill="'+color+'"/>';
      const vh=(x.v/maxV)*(volBottom-volTop);
      s+='<rect x="'+(cx-candleW/2)+'" y="'+(volBottom-vh)+'" width="'+candleW+'" height="'+vh+'" fill="'+color+'" opacity=".48"/>';
    });
    if(a.valid){
      const zx=zoneStart*step, zw=(data.length-zoneStart)*step;
      s+='<rect x="'+zx+'" y="'+y(a.high)+'" width="'+zw+'" height="'+Math.max(1,y(a.low)-y(a.high))+'" fill="#65a8ff" fill-opacity=".10" stroke="#65a8ff" stroke-width="2" stroke-dasharray="5 3"/>';
      s+='<line x1="'+zx+'" y1="'+y(a.mid)+'" x2="'+W+'" y2="'+y(a.mid)+'" stroke="#f5c451" stroke-width="1" stroke-dasharray="4 4"/>';
      s+='<text x="'+(zx+6)+'" y="'+Math.max(10,y(a.high)-5)+'" fill="#9bc5ff" font-size="10">VÙNG DAO ĐỘNG</text>';
    }
    s+='</svg>';el.innerHTML=s;
  }

  function render(a) {
    const prefix=({ "5M":"r5m", "15M":"r15m", "1H":"r1h", "4H":"r4h", "1D":"r1d", "1W":"r1w" })[a.label];
    renderChart(a,prefix);
    stateText(prefix+"Status",a.error||a.boxLabel);
    const status=$(prefix+"Status");
    if(status) status.className="signal "+(a.valid?"good":"warn");
    if(a.error){["High","Low","Mid","Width","Pos","Vol","Touches","Bias","Reasons"].forEach(k=>stateText(prefix+k,"--"));return;}
    stateText(prefix+"High",a.valid?fmt(a.high):"--");
    stateText(prefix+"Low",a.valid?fmt(a.low):"--");
    stateText(prefix+"Mid",a.valid?fmt(a.mid):"--");
    stateText(prefix+"Width",a.valid?pct(a.rangePct):"--");
    stateText(prefix+"Pos",a.valid?Math.round(a.position)+"%":"--");
    stateText(prefix+"Vol",a.volumeRatio===null?"Thiếu nền":a.volumeRatio.toFixed(2)+"×");
    stateText(prefix+"Touches",a.topTouches+" đỉnh / "+a.bottomTouches+" đáy");
    stateText(prefix+"Bias",a.bias);
    const bias=$(prefix+"Bias"); if(bias) bias.className=a.biasClass;
    const bar=$(prefix+"RangeBar");
    if(bar){bar.style.setProperty("--pos",a.valid?a.position+"%":"50%");bar.style.opacity=a.valid?"1":".25";}
    stateText(prefix+"Reasons",a.reasons.join(" "));
  }

  function renderAlignment(items) {
    const by = Object.fromEntries(items.map(x=>[x.label,x]));
    const shortUp=by["5M"]?.biasClass==="good"&&by["15M"]?.biasClass==="good";
    const shortDown=by["5M"]?.biasClass==="bad"&&by["15M"]?.biasClass==="bad";
    const hour=by["1H"]?.biasClass, four=by["4H"]?.biasClass, day=by["1D"]?.biasClass, week=by["1W"]?.biasClass;
    let title="CHƯA CÓ ĐỒNG THUẬN ĐA KHUNG", detail="Đợi nến đóng và phản ứng giá rõ hơn; không suy diễn xu hướng khi dữ liệu chưa đủ.", cls="warn";
    if(day==="good"&&week==="good"){title="XU HƯỚNG CHÍNH NGHIÊNG TĂNG";detail="1D và 1W cùng nghiêng tăng. Dùng 15m/5m để quan sát điểm điều chỉnh và phản ứng giá; vẫn cần xác nhận phá vỡ/retest.";cls="good";}
    else if(day==="bad"&&week==="bad"){title="XU HƯỚNG CHÍNH NGHIÊNG GIẢM";detail="1D và 1W cùng nghiêng giảm. Nhịp tăng ở 5m/15m có thể chỉ là hồi kỹ thuật cho tới khi khung lớn đổi trạng thái.";cls="bad";}
    else if(day==="good"&&week==="bad"){title="1D HỒI TĂNG, 1W VẪN YẾU";detail="Khung ngày đang hồi nhưng tuần chưa xác nhận đảo chiều. Ưu tiên thận trọng, không xem nhịp tăng ngắn hạn là đổi xu hướng lớn.";}
    else if(day==="bad"&&week==="good"){title="1D ĐIỀU CHỈNH, 1W CÒN TÍCH CỰC";detail="Khung ngày đang yếu trong khi tuần vẫn nghiêng tăng. Theo dõi vùng hỗ trợ ngày và phản ứng 15m/5m.";}
    else if(hour==="good"&&four==="good"){title="1H + 4H ĐANG XÁC NHẬN NHỊP HỒI";detail="Hai khung trung gian cùng nghiêng tăng. Kiểm tra 1D/1W để biết đây là đảo chiều lớn hay chỉ là nhịp hồi.";}else if(hour==="bad"&&four==="bad"){title="1H + 4H ĐANG ĐỒNG THUẬN GIẢM";detail="Hai khung trung gian cùng yếu. Nhịp hồi ở 5m/15m có thể chỉ là hồi kỹ thuật.";}else if(shortUp){title="5M + 15M ĐANG HỒI TĂNG";detail="Hai khung ngắn hạn cùng nghiêng tăng. Đối chiếu với 1H/4H/1D/1W trước khi kết luận xu hướng chính.";}
    else if(shortDown){title="5M + 15M ĐANG YẾU";detail="Hai khung ngắn hạn cùng nghiêng giảm. Kiểm tra xem 1D/1W có xác nhận hay đây chỉ là nhịp điều chỉnh.";}
    stateText("rangeAlignmentTitle",title);stateText("rangeAlignmentDetail",detail);
    const el=$("rangeAlignmentTitle");if(el)el.className="signal "+cls;
    stateText("rangeAlignmentVotes","5m: "+(by["5M"]?.bias||"chưa rõ")+" · 15m: "+(by["15M"]?.bias||"chưa rõ")+" · 1H: "+(by["1H"]?.bias||"chưa rõ")+" · 4H: "+(by["4H"]?.bias||"chưa rõ")+" · 1D: "+(by["1D"]?.bias||"chưa rõ")+" · 1W: "+(by["1W"]?.bias||"chưa rõ"));
  }

  async function refreshRange() {
    const status=$("rangeUpdated");
    if(status) status.textContent="Đang lấy nến đã đóng từ OKX…";
    try {
      const [five,fifteen,hour,four,day,week]=await Promise.all([
        candles("5m",120), candles("15m",120), candles("1H",120), candles("4H",120), candles("1D",120), candles("1W",120)
      ]);
      const analyses=[
        analyze(five,"5M",24), analyze(fifteen,"15M",16), analyze(hour,"1H",20), analyze(four,"4H",16),
        analyze(day,"1D",20), analyze(week,"1W",12)
      ];
      analyses.forEach(render);
      renderAlignment(analyses.filter(x=>!x.error));
      if(status) status.textContent="Cập nhật "+new Date().toLocaleString("vi-VN")+" · Chỉ dùng nến đã đóng · OKX";
    } catch(e) {
      if(status) status.textContent="Không lấy được dữ liệu Trading Range: "+e.message;
      console.error("Trading Range Detector",e);
    }
  }

  document.addEventListener("DOMContentLoaded",()=>{
    const btn=$("rangeRefresh");
    if(btn) btn.addEventListener("click",refreshRange);
    refreshRange();
    setInterval(refreshRange,60000);
  });
})();
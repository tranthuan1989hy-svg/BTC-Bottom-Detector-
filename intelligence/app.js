const $=id=>document.getElementById(id);
const store={get(k,d){try{return JSON.parse(localStorage.getItem("aih_"+k))??d}catch{return d}},set(k,v){localStorage.setItem("aih_"+k,JSON.stringify(v))}};
let currentQuery="";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function classify(q){const s=q.toLowerCase();if(/btc|bitcoin|eth|ethereum|solana|crypto|coin|usdt|xrp|bnb/.test(s))return"Tiền mã hóa";if(/\b[A-Z]{2,5}\b/.test(q)&&/ceo|dig|ssi|hpg|vnm|fpt|nvda|tsla|aapl|msft/i.test(q))return"Chứng khoán / mã tài sản";if(/vàng|gold|bạc|dầu|oil|hàng hóa/.test(s))return"Hàng hóa";if(/fed|lãi suất|cpi|lạm phát|kinh tế|usd|tỷ giá|gdp/.test(s))return"Kinh tế vĩ mô";if(/ai|trí tuệ nhân tạo|chip|robot|công nghệ|nvidia|chatgpt/.test(s))return"Công nghệ";if(/chiến tranh|bầu cử|chính trị|địa chính trị|quốc hội|luật/.test(s))return"Chính sách / thời sự";if(/công ty|doanh nghiệp|tập đoàn|cổ phiếu|mã\s/.test(s))return"Doanh nghiệp";return"Chủ đề tổng hợp"}
function setState(t){$("state").textContent=t}
function renderFacts(q,cat,n){$("facts").innerHTML=[["Chủ đề",cat],["Truy vấn",q],["Bài tin tìm được",n],["Thời điểm",new Date().toLocaleString("vi-VN")]].map(([a,b])=>'<div class="metric"><small>'+esc(a)+'</small><b>'+esc(b)+'</b></div>').join("")}
function addHistory(q){let a=store.get("history",[]).filter(x=>x!==q);a.unshift(q);store.set("history",a.slice(0,30));renderHistory()}
function renderHistory(){const a=store.get("history",[]);$("historyList").innerHTML=a.length?a.map(q=>'<div class="watchrow"><button class="secondary" data-search="'+esc(q)+'">'+esc(q)+'</button><span class="tiny">Tra cứu lại</span></div>').join(""):'<div class="empty">Chưa có lịch sử.</div>'}
function renderWatch(){const a=store.get("watch",[]);$("watchList").innerHTML=a.length?a.map(q=>'<div class="watchrow"><button class="secondary" data-search="'+esc(q)+'">'+esc(q)+'</button><button class="secondary" data-remove="'+esc(q)+'">Bỏ</button></div>').join(""):'<div class="empty">Chưa có mục theo dõi.</div>'}
function sourceTrust(url){try{const h=new URL(url).hostname.replace(/^www\./,"");if(/reuters|apnews|bloomberg|ft\.com|wsj|bbc|cnbc|nytimes|theguardian/.test(h))return"Cơ quan báo chí lớn";if(/gov|\.gov\.|europa\.eu|federalreserve|sec\.gov|imf\.org|worldbank/.test(h))return"Nguồn chính thức";return"Cần đối chiếu"}catch{return"Chưa phân loại"}}
async function gdelt(q){const u="https://api.gdeltproject.org/api/v2/doc/doc?query="+encodeURIComponent(q)+"&mode=ArtList&format=json&maxrecords=18&sort=HybridRel&timespan=7d";const r=await fetch(u);if(!r.ok)throw Error("GDELT "+r.status);const j=await r.json();return j.articles||[]}
async function wiki(q){const u="https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch="+encodeURIComponent(q)+"&format=json&origin=*&srlimit=4";const r=await fetch(u);if(!r.ok)throw Error("Wikipedia "+r.status);const j=await r.json();return j.query?.search||[]}
async function crypto(q){const m=q.toUpperCase().match(/\b(BTC|ETH|SOL|XRP|BNB|DOGE|ADA|AVAX|LINK|DOT|LTC|TRX)\b/);if(!m)return null;const sym=m[1];const r=await fetch("https://www.okx.com/api/v5/market/ticker?instId="+sym+"-USDT");if(!r.ok)throw Error("OKX "+r.status);const j=await r.json();if(j.code!=="0"||!j.data?.length)return null;const x=j.data[0];return{symbol:sym,last:Number(x.last),open:Number(x.open24h),high:Number(x.high24h),low:Number(x.low24h),vol:Number(x.vol24h)}}
function summarize(q,articles,wikis,market){let lines=[];if(articles.length)lines.push("Tìm thấy "+articles.length+" bài tin liên quan trong cửa sổ 7 ngày từ GDELT. Hãy mở từng bài để kiểm tra nội dung và thời điểm.");else lines.push("Chưa tìm thấy bài tin phù hợp trong kết quả GDELT; điều này không chứng minh rằng không có tin.");if(wikis.length)lines.push("Có "+wikis.length+" mục tham khảo nền từ Wikipedia.");if(market)lines.push("Đã lấy được ticker "+market.symbol+"-USDT từ OKX.");lines.push("Đây là tổng hợp tự động theo nguồn truy xuất được, chưa phải kết luận AI chuyên gia hoặc xác minh độc lập.");$("summary").textContent=lines.join(" ")}
async function search(q){q=q.trim();if(!q)return;currentQuery=q;$("query").value=q;const cat=classify(q);$("detected").textContent=cat;setState("Đang truy vấn nhiều nguồn…");$("news").innerHTML='<div class="empty">Đang tìm kiếm tin tức…</div>';$("wiki").innerHTML='<div class="empty">Đang tìm thông tin nền…</div>';$("market").innerHTML='<div class="empty">Đang kiểm tra dữ liệu thị trường…</div>';$("go").disabled=true;
addHistory(q);renderFacts(q,cat,0);
const [a,w,m]=await Promise.allSettled([gdelt(q),wiki(q),crypto(q)]);
const articles=a.status==="fulfilled"?a.value:[];const wikis=w.status==="fulfilled"?w.value:[];const market=m.status==="fulfilled"?m.value:null;
$("count").textContent=articles.length+" bài tin";$("news").innerHTML=articles.length?articles.map(x=>{const url=x.url||"#";return '<article class="result"><span class="badge">'+esc(sourceTrust(url))+'</span><span class="meta">'+esc(x.domain||"Nguồn báo chí")+" · "+esc(x.seendate||"")+'</span><h3><a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(x.title||"Bài viết")+'</a></h3><div class="meta">'+esc(x.sourcecountry||"")+' · '+esc(x.language||"")+'</div><div class="tiny"><a href="'+esc(url)+'" target="_blank" rel="noopener">Mở bài gốc ↗</a></div></article>'}).join(""):'<div class="empty">Không có bài tin hoặc nguồn tin tức tạm thời không truy cập được.</div>';
$("wiki").innerHTML=wikis.length?wikis.map(x=>'<article class="result"><b>'+esc(x.title)+'</b><p>'+x.snippet+'</p><a href="https://en.wikipedia.org/?curid='+esc(x.pageid)+'" target="_blank" rel="noopener">Mở tài liệu ↗</a></article>').join(""):'<div class="empty">Không lấy được tài liệu nền.</div>';
if(market){const ch=(market.last/market.open-1)*100;$("market").innerHTML='<div class="grid"><div class="metric"><small>'+market.symbol+' / USDT</small><b>'+market.last.toLocaleString("en-US")+'</b></div><div class="metric"><small>Biến động 24h</small><b>'+((ch>=0?"+":"")+ch.toFixed(2))+'%</b></div><div class="metric"><small>Cao 24h</small><b>'+market.high.toLocaleString("en-US")+'</b></div><div class="metric"><small>Thấp 24h</small><b>'+market.low.toLocaleString("en-US")+'</b></div></div><p class="hint">Nguồn: OKX public market API · Không phải khuyến nghị giao dịch.</p>'}else $("market").innerHTML='<div class="empty">Không nhận diện được mã crypto được hỗ trợ hoặc API không có dữ liệu. Chứng khoán Việt Nam/quốc tế chưa được kết nối dữ liệu giá ở bản đầu.</div>';
summarize(q,articles,wikis,market);if(/\bbtc\b|bitcoin/i.test(q))renderBtcAnalysis();else if($("btcAnalysis"))$("btcAnalysis").innerHTML="Tra cứu BTC để phân tích nến và volume.";renderFacts(q,cat,articles.length);setState("Hoàn tất · "+new Date().toLocaleTimeString("vi-VN"));$("go").disabled=false}
$("go").addEventListener("click",()=>search($("query").value));$("query").addEventListener("keydown",e=>{if(e.key==="Enter")search($("query").value)});$("suggestions").addEventListener("click",e=>{const b=e.target.closest("[data-q]");if(b)search(b.dataset.q)});
document.querySelector(".tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));["results","watch","history","about"].forEach(k=>$(k+"View").hidden=k!==b.dataset.tab);renderWatch();renderHistory()});
document.addEventListener("click",e=>{const s=e.target.closest("[data-search]");if(s){document.querySelector('[data-tab="results"]').click();search(s.dataset.search)}const r=e.target.closest("[data-remove]");if(r){store.set("watch",store.get("watch",[]).filter(x=>x!==r.dataset.remove));renderWatch()}});
$("detected").addEventListener("click",()=>{});$("clearHistory").addEventListener("click",()=>{store.set("history",[]);renderHistory()});
const watchBtn=document.createElement("button");watchBtn.className="secondary";watchBtn.textContent="☆ Theo dõi chủ đề hiện tại";watchBtn.style.marginTop="10px";watchBtn.addEventListener("click",()=>{if(!currentQuery)return;let a=store.get("watch",[]);if(!a.includes(currentQuery))a.unshift(currentQuery);store.set("watch",a.slice(0,50));renderWatch();watchBtn.textContent="✓ Đã lưu theo dõi"});$("summary").after(watchBtn);
renderWatch();renderHistory();

/* Vietnamese text-to-speech: uses the device/browser speech engine; no audio is sent to a server. */
let speechQueue=[],speechIndex=0,isSpeaking=false;
function speechSupported(){return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window}
function getSpeechText(){const parts=[];const q=currentQuery;if(q)parts.push("Chủ đề tra cứu: "+q+".");const summary=$("summary").innerText.trim();if(summary)parts.push("Tóm tắt: "+summary);const headlines=[...document.querySelectorAll("#news .result")].slice(0,10).map((el,i)=>{const h=el.querySelector("h3")?.innerText||"";const meta=el.querySelector(".meta")?.innerText||"";return "Tin thứ "+(i+1)+": "+h+". "+meta+"."});if(headlines.length)parts.push("Tin tức đáng chú ý. "+headlines.join(" "));const wikiItems=[...document.querySelectorAll("#wiki .result")].slice(0,3).map(el=>el.innerText.replace(/Mở tài liệu.*/,""));if(wikiItems.length)parts.push("Thông tin nền. "+wikiItems.join(". "));const market=$("market").innerText.trim();if(market&&!market.includes("Chưa có")&&!market.includes("Không nhận diện"))parts.push("Dữ liệu thị trường. "+market);const btc=$("btcAnalysis")?.innerText.trim();if(btc&&btc.length>20)parts.push("Phân tích kỹ thuật Bitcoin. "+btc);if(!q&&!summary)parts.push("Chưa có nội dung để đọc. Vui lòng tra cứu một chủ đề trước.");return parts.join("\n\n")}
function splitSpeech(text,max=850){const sentences=text.match(/[^.!?\n]+[.!?]?/g)||[text];const chunks=[];let part="";for(const sentence of sentences){if((part+" "+sentence).length>max&&part){chunks.push(part.trim());part=sentence}else part+=" "+sentence}if(part.trim())chunks.push(part.trim());return chunks}
function setVoiceStatus(s){$("voiceStatus").textContent=s}
function chooseVietnameseVoice(){const voices=window.speechSynthesis.getVoices();return voices.find(v=>/^vi(-|_)/i.test(v.lang))||voices.find(v=>/vietnam/i.test(v.name))||null}
function speakNext(){if(speechIndex>=speechQueue.length){isSpeaking=false;setVoiceStatus("Đã đọc xong nội dung.");return}const u=new SpeechSynthesisUtterance(speechQueue[speechIndex]);u.lang="vi-VN";u.rate=Number($("voiceRate").value);const voice=chooseVietnameseVoice();if(voice)u.voice=voice;u.onstart=()=>{isSpeaking=true;setVoiceStatus("Đang đọc phần "+(speechIndex+1)+" / "+speechQueue.length+".")};u.onend=()=>{speechIndex++;speakNext()};u.onerror=e=>{isSpeaking=false;setVoiceStatus("Không thể phát giọng đọc ("+e.error+"). Hãy thử mở bằng Chrome hoặc kiểm tra cài đặt chuyển văn bản thành giọng nói trên Samsung.")};window.speechSynthesis.speak(u)}
$("speakBtn").addEventListener("click",()=>{if(!speechSupported()){setVoiceStatus("Trình duyệt này chưa hỗ trợ đọc văn bản. Hãy mở ứng dụng bằng Chrome trên Android.");return}window.speechSynthesis.cancel();speechQueue=splitSpeech(getSpeechText());speechIndex=0;if(!speechQueue.length){setVoiceStatus("Chưa có nội dung để đọc.");return}setVoiceStatus("Chuẩn bị phát giọng đọc…");speakNext()});
$("pauseBtn").addEventListener("click",()=>{if(speechSupported()&&window.speechSynthesis.speaking){window.speechSynthesis.pause();setVoiceStatus("Đã tạm dừng.")}});
$("resumeBtn").addEventListener("click",()=>{if(speechSupported()&&window.speechSynthesis.paused){window.speechSynthesis.resume();setVoiceStatus("Đang tiếp tục đọc.")}});
$("stopBtn").addEventListener("click",()=>{if(speechSupported())window.speechSynthesis.cancel();isSpeaking=false;speechQueue=[];speechIndex=0;setVoiceStatus("Đã dừng đọc.")});
$("voiceRate").addEventListener("input",()=>{$("voiceRateText").textContent=Number($("voiceRate").value).toFixed(2).replace(/0$/,"")+"×"});
if(speechSupported()){window.speechSynthesis.onvoiceschanged=()=>{};window.speechSynthesis.getVoices()}

/* Optional voice commands: user-initiated microphone only; no background wake-word listening. */
let voiceRecognition=null,voiceListening=false;
function commandStatus(s){setVoiceStatus(s)}
function stopVoiceRecognition(){if(voiceRecognition){try{voiceRecognition.stop()}catch(e){}}voiceListening=false;$("listenBtn").textContent="🎙 Lệnh giọng nói"}
function handleVoiceCommand(raw){
 stopVoiceRecognition();
 const t=raw.toLowerCase().normalize("NFC").trim();
 commandStatus('Đã nghe: "'+raw+'"');
 if(/tạm dừng|dừng đọc một chút|pause/.test(t)){if(speechSupported())window.speechSynthesis.pause();commandStatus("Đã tạm dừng đọc.");return}
 if(/tiếp tục|đọc tiếp|resume/.test(t)){if(speechSupported()&&window.speechSynthesis.paused)window.speechSynthesis.resume();else if(speechIndex<speechQueue.length)speakNext();commandStatus("Đang tiếp tục.");return}
 if(/^dừng$|dừng đọc|ngừng đọc|stop/.test(t)){if(speechSupported())window.speechSynthesis.cancel();speechQueue=[];speechIndex=0;commandStatus("Đã dừng đọc.");return}
 if(/đọc tin|đọc nội dung|bắt đầu đọc|đọc kết quả/.test(t)){ $("speakBtn").click();return}
 if(/tìm kiếm|tra cứu|tìm thông tin|tìm về/.test(t)){
  const q=raw.replace(/^(hãy\s*)?(tìm kiếm|tra cứu|tìm thông tin|tìm về)\s*/i,"").trim();
  if(q){search(q).then(()=>{setTimeout(()=>$("speakBtn").click(),350)});return}
 }
 if(/đọc chậm/.test(t)){$("voiceRate").value=Math.max(.75,Number($("voiceRate").value)-.15);$("voiceRate").dispatchEvent(new Event("input"));commandStatus("Đã giảm tốc độ đọc.");return}
 if(/đọc nhanh/.test(t)){$("voiceRate").value=Math.min(1.35,Number($("voiceRate").value)+.15);$("voiceRate").dispatchEvent(new Event("input"));commandStatus("Đã tăng tốc độ đọc.");return}
 commandStatus("Chưa hiểu lệnh. Hãy nói: đọc tin, tạm dừng, tiếp tục, dừng hoặc tra cứu BTC.");
}
$("listenBtn").addEventListener("click",()=>{
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){commandStatus("Thiết bị/trình duyệt chưa hỗ trợ nhận dạng giọng nói. Hãy thử Chrome Android và cấp quyền micro.");return}
 if(voiceListening){stopVoiceRecognition();commandStatus("Đã tắt micro.");return}
 voiceRecognition=new SR();voiceRecognition.lang="vi-VN";voiceRecognition.continuous=true;voiceRecognition.interimResults=false;
 voiceRecognition.onstart=()=>{voiceListening=true;$("listenBtn").textContent="🔴 Tắt micro";commandStatus("Đang nghe lệnh tiếng Việt. Nói một lệnh ngắn.")};
 voiceRecognition.onresult=e=>{const result=e.results[e.results.length-1];if(result.isFinal&&result[0]?.transcript)handleVoiceCommand(result[0].transcript)};
 voiceRecognition.onerror=e=>{commandStatus("Lỗi micro/nhận dạng: "+e.error+". Kiểm tra quyền micro và kết nối mạng.");stopVoiceRecognition()};
 voiceRecognition.onend=()=>{voiceListening=false;$("listenBtn").textContent="🎙 Lệnh giọng nói"};
 try{voiceRecognition.start()}catch(e){commandStatus("Không thể bật micro: "+e.message)}
});
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}


/* BTC reaction analysis from confirmed OKX candles. Heuristic only, not a trading signal. */
async function fetchBtcCandles(bar){
 const u="https://www.okx.com/api/v5/market/candles?instId=BTC-USDT&bar="+bar+"&limit=60";
 const r=await fetch(u);if(!r.ok)throw Error("OKX candles "+r.status);
 const j=await r.json();if(j.code!=="0")throw Error(j.msg||"OKX candles error");
 return (j.data||[]).map(x=>({ts:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5],confirmed:x[8]==="1"})).filter(x=>x.confirmed).reverse();
}
function calcRsi(closes,period=14){
 if(closes.length<=period)return null;
 let gains=0,losses=0;
 for(let i=1;i<=period;i++){const d=closes[i]-closes[i-1];if(d>0)gains+=d;else losses+=-d}
 let ag=gains/period,al=losses/period;
 for(let i=period+1;i<closes.length;i++){const d=closes[i]-closes[i-1];ag=(ag*(period-1)+Math.max(d,0))/period;al=(al*(period-1)+Math.max(-d,0))/period}
 return al===0?100:100-100/(1+ag/al);
}
function findPivotLows(a){
 const p=[];for(let i=2;i<a.length-2;i++)if(a[i].l<a[i-1].l&&a[i].l<a[i-2].l&&a[i].l<=a[i+1].l&&a[i].l<=a[i+2].l)p.push(i);return p;
}
function analyzeBtcCandles(a,label){
 if(a.length<30)return {label,error:"Chưa đủ nến đã đóng để phân tích."};
 const last=a[a.length-1],prev=a.slice(-21,-1),avgVol=prev.reduce((s,x)=>s+x.v,0)/prev.length;
 const volRatio=avgVol?last.v/avgVol:0,closes=a.map(x=>x.c);
 const body=x=>Math.abs(x.c-x.o),range=x=>Math.max(x.h-x.l,1e-9);
 const upper=x=>x.h-Math.max(x.o,x.c),lower=x=>Math.min(x.o,x.c)-x.l;
 const recent=a.slice(-4,-1),prior=a.slice(-7,-4);
 const bodyShrink=recent.reduce((s,x)=>s+body(x),0)/3<prior.reduce((s,x)=>s+body(x),0)/3*.78;
 const lowerWick=lower(last)/range(last)>.38&&last.c>last.l+range(last)*.55;
 const upperWick=upper(last)/range(last)>.38&&last.c<last.h-range(last)*.55;
 const red=a.slice(-5).filter(x=>x.c<x.o).length;
 const sellWeak=red>=2&&volRatio<.9&&bodyShrink;
 const support=Math.min(...a.slice(-20).map(x=>x.l));
 const nearSupport=last.c>0&&(last.c-support)/last.c<.012;

 const zone=a.slice(-12),zoneHigh=Math.max(...zone.map(x=>x.h)),zoneLow=Math.min(...zone.map(x=>x.l));
 const zoneRangePct=(zoneHigh-zoneLow)/Math.max(last.c,1)*100;
 const rangeEarlier=a.slice(-24,-12),earlierPct=(Math.max(...rangeEarlier.map(x=>x.h))-Math.min(...rangeEarlier.map(x=>x.l)))/Math.max(last.c,1)*100;
 const rangeContract=zoneRangePct<earlierPct*.78;
 const zoneAvgVol=zone.reduce((s,x)=>s+x.v,0)/zone.length;
 const priorAvgVol=rangeEarlier.reduce((s,x)=>s+x.v,0)/rangeEarlier.length;
 const volumeDrying=zoneAvgVol<priorAvgVol*.82;
 const rejectionCount=zone.filter(x=>(Math.min(x.o,x.c)-x.l)/Math.max(x.h-x.l,1e-9)>.32).length;
 const redHighVol=zone.filter(x=>x.c<x.o&&x.v>zoneAvgVol*1.15);
 const redProgress=redHighVol.length?redHighVol.reduce((s,x)=>s+(x.o-x.c)/Math.max(x.h-x.l,1e-9),0)/redHighVol.length:0;
 const downsideAbsorption=redHighVol.length>=2&&redProgress<.48&&zone[zone.length-1].c>zoneLow+(zoneHigh-zoneLow)*.35;
 const retests=zone.filter(x=>x.l<=zoneLow+(zoneHigh-zoneLow)*.12).length;
 const accumulation=rangeContract&&volumeDrying&&rejectionCount>=2&&last.c>zoneLow+(zoneHigh-zoneLow)*.3;
 const absorption=downsideAbsorption&&retests>=2;

 const rsi=calcRsi(closes.slice(-40));
 const pivots=findPivotLows(a.slice(-40));
 let bullishDiv=false;
 if(pivots.length>=2){
  const p1=pivots[pivots.length-2],p2=pivots[pivots.length-1];
  const r1=calcRsi(closes.slice(-40,p1+1)),r2=calcRsi(closes.slice(-40,p2+1));
  bullishDiv=a.slice(-40)[p2].l<a.slice(-40)[p1].l&&r1!==null&&r2!==null&&r2>r1+2;
 }
 const ema=(arr,n)=>{const k=2/(n+1);return arr.slice(0,n).reduce((x,y)=>x+y,0)/n;};
 const emaSeries=(arr,n)=>{let v=arr.slice(0,n).reduce((x,y)=>x+y,0)/n;for(let i=n;i<arr.length;i++)v=arr[i]*2/(n+1)+v*(1-2/(n+1));return v};
 const e9=emaSeries(closes.slice(-35),9),e21=emaSeries(closes.slice(-35),21);
 const trend=e9>e21&&last.c>e9?"Xu hướng ngắn hạn nghiêng tăng":e9<e21&&last.c<e9?"Xu hướng ngắn hạn nghiêng giảm":"Xu hướng ngắn hạn đi ngang/chuyển tiếp";
 let score=0,reasons=[];
 if(bodyShrink){score++;reasons.push("Thân nến co hẹp: đà biến động đang chậm lại")}
 if(lowerWick){score++;reasons.push("Rút râu dưới rõ: có lực mua đỡ trong cây nến đã đóng")}
 if(sellWeak){score++;reasons.push("Lực bán có dấu hiệu suy yếu: nến đỏ nhưng volume và thân nến giảm")}
 if(nearSupport){score++;reasons.push("Giá gần đáy thấp nhất của 20 nến")}
 if(volRatio>1.5&&last.c>last.o){score++;reasons.push("Nến tăng có volume cao hơn 1,5 lần trung bình 20 nến")}
 if(bullishDiv){score+=2;reasons.push("Có dấu hiệu phân kỳ RSI tăng tại hai đáy cục bộ: giá tạo đáy thấp hơn nhưng RSI cao hơn")}
 if(accumulation){score+=2;reasons.push("Vùng 12 nến có biên độ co hẹp, volume giảm và nhiều lần rút râu dưới: có đặc điểm tích lũy tiềm năng")}
 if(absorption){score+=2;reasons.push("Có dấu hiệu hấp thụ lực bán: nhiều lần kiểm tra vùng đáy, nến đỏ có volume nhưng giá không giảm tương xứng")}
 else if(downsideAbsorption)reasons.push("Có dấu hiệu nến bán mất hiệu quả, nhưng số lần kiểm tra vùng đáy chưa đủ để xác nhận hấp thụ");

 if(rsi!==null&&rsi<30)reasons.push("RSI dưới 30: trạng thái quá bán, chưa tự xác nhận đảo chiều");
 if(rsi!==null&&rsi>70)reasons.push("RSI trên 70: trạng thái quá mua, cần cảnh giác nhịp điều chỉnh");
 if(upperWick)reasons.push("Râu trên dài: có lực bán/chốt lời khi giá hồi lên");
 if(volRatio>1.8&&last.c<last.o)reasons.push("Volume bán tăng mạnh: chưa thể kết luận lực bán đã cạn");
 reasons.push(trend);
 const priorResistance=Math.max(...a.slice(-21,-1).map(x=>x.h));
 const closePos=(last.c-last.l)/range(last);
 const last3=a.slice(-3),prev3=a.slice(-6,-3);
 const redLast3=last3.filter(x=>x.c<x.o);
 const redVol=redLast3.length?redLast3.reduce((z,x)=>z+x.v,0)/redLast3.length:0;
 const prevRed=prev3.filter(x=>x.c<x.o);
 const prevRedVol=prevRed.length?prevRed.reduce((z,x)=>z+x.v,0)/prevRed.length:0;
 const sellingPressureRising=redLast3.length>=2&&redVol>Math.max(prevRedVol,avgVol)*1.12&&closePos<.32&&Math.abs(last.c-last.o)/range(last)>.52;
 const sellEfficiency=redLast3.length?redLast3.reduce((z,x)=>z+(x.o-x.c)/Math.max(x.v,1),0)/redLast3.length:0;
 const priorSell=prevRed.length?prevRed.reduce((z,x)=>z+(x.o-x.c)/Math.max(x.v,1),0)/prevRed.length:0;
 const sellEfficiencyFalling=prevRed.length>0&&redLast3.length>0&&sellEfficiency<priorSell*.72;
 const priorFloor=Math.min(...a.slice(-14,-3).map(x=>x.l));
 const failedBreakdown=last.l<priorFloor&&last.c>priorFloor&&closePos>.58;
 const capitulation=last.c<last.o&&volRatio>1.8&&lower(last)/range(last)>.38&&closePos>.55;
 const breakoutBody=body(last)/range(last)>.48;
 const breakout=last.c>priorResistance&&last.c>last.o&&volRatio>=1.35&&e9>e21&&breakoutBody&&closePos>.72&&!upperWick;
 const weakClues=[bodyShrink,lowerWick,sellWeak,volumeDrying,bullishDiv,nearSupport,sellEfficiencyFalling,failedBreakdown,capitulation].filter(Boolean).length;
 const fallingKnife=sellingPressureRising&&red>=3&&!failedBreakdown&&!capitulation;
 const warningLevel=breakout?3:(!fallingKnife&&accumulation&&absorption)?2:(!fallingKnife&&weakClues>=3)?1:0;
 const warningTitle=warningLevel===3?"XÁC NHẬN SƠ BỘ":warningLevel===2?"CẢNH BÁO TÍCH LŨY":warningLevel===1?"THEO DÕI":"CHƯA CÓ CẢNH BÁO";
 const warningText=warningLevel===3?"Nến đóng phá kháng cự, thân nến đủ lớn, đóng gần đỉnh, volume ≥1,35× TB20 và EMA9 > EMA21.":warningLevel===2?"Đồng thời có đặc điểm tích lũy và hấp thụ lực bán, không có bộ lọc lực bán tăng mạnh.":warningLevel===1?"Có "+weakClues+" dấu hiệu chững đà/suy yếu lực bán; vẫn cần chờ xác nhận giá.":fallingKnife?"Lực bán vẫn tăng: tạm khóa cảnh báo bắt đáy dù có vài dấu hiệu rút chân/chững nến.":"Chưa đủ cụm dấu hiệu đáng tin cậy để phát cảnh báo.";
 if(warningLevel>0)reasons.unshift("Cấp cảnh báo "+warningLevel+"/3 – "+warningTitle+": "+warningText);
 if(sellingPressureRising)reasons.unshift("CẢNH BÁO RỦI RO: lực bán đang tăng, nến đỏ có thân lớn và đóng gần đáy.");
 if(sellEfficiencyFalling)reasons.push("Hiệu quả bán giảm: khối lượng bán tạo ra mức giảm giá thấp hơn giai đoạn trước.");
 if(failedBreakdown)reasons.push("Có phá đáy giả: giá xuyên đáy tham chiếu trong phiên nhưng đóng cửa lấy lại vùng hỗ trợ.");
 if(capitulation)reasons.push("Có đặc điểm bán tháo kèm rút chân và hồi khỏi đáy nến; cần chờ nến sau xác nhận.");
 if(breakout)reasons.push("Giá đóng cửa vượt kháng cự tham chiếu "+priorResistance.toLocaleString("en-US")+" với thân nến/volume xác nhận.");
 const labelSignal=score>=5?"Cụm dấu hiệu đảo chiều đáng chú ý":score>=3?"Có dấu hiệu chững/đỡ giá":"Chưa thấy cụm dấu hiệu tạo đáy rõ";
 return {label,score,labelSignal,reasons,price:last.c,candleTs:last.ts,volRatio,support,rsi,trend,bullishDiv,bodyShrink,lowerWick,upperWick,sellWeak,nearSupport,accumulation,absorption,rangeContract,volumeDrying,rejectionCount,retests,zoneRangePct,priorResistance,breakout,warningLevel,warningTitle,warningText,weakClues,sellingPressureRising,sellEfficiencyFalling,failedBreakdown,capitulation,fallingKnife,closePos};
}

function saveAndEvaluateSignals(items,marketPrice){
 const key="btcSignalJournal";let log=store.get(key,[]);const now=Date.now();
 for(const item of items){if(!item||item.error||item.warningLevel<1)continue;
  const sigId=item.label+"-"+item.candleTs+"-"+item.warningLevel;
  if(!log.some(x=>x.id===sigId))log.unshift({id:sigId,tf:item.label,level:item.warningLevel,title:item.warningTitle,at:now,candleTs:item.candleTs,price:item.price,checks:{}});
 }
 if(Number.isFinite(marketPrice)&&marketPrice>0){
  for(const entry of log){const age=(now-entry.at)/3600000;
   for(const h of [3,6,12,24])if(age>=h&&!entry.checks[h]){
    const change=(marketPrice/entry.price-1)*100;
    entry.checks[h]={price:marketPrice,change,at:now,result:change>=.5?"Thuận lợi":change<=-.5?"Bất lợi":"Đi ngang"};
   }
  }
 }
 log=log.slice(0,60);store.set(key,log);return log;
}
function renderSignalJournal(log){
 const done=log.flatMap(x=>Object.entries(x.checks||{}).map(([h,v])=>({h:+h,...v})));
 const favorable=done.filter(x=>x.result==="Thuận lợi").length,adverse=done.filter(x=>x.result==="Bất lợi").length;
 const rows=log.slice(0,8).map(x=>'<div class="journal-row"><div><b>'+esc(x.tf)+' · Mức '+x.level+'</b><small>'+new Date(x.at).toLocaleString("vi-VN")+' · '+x.price.toLocaleString("en-US")+'</small></div><div class="journal-checks">'+[3,6,12,24].map(h=>x.checks[h]?'<span class="journal-chip">'+h+'h '+(x.checks[h].change>0?"+":"")+x.checks[h].change.toFixed(2)+'%</span>':'<span class="journal-chip pending">'+h+'h · chờ</span>').join("")+'</div></div>').join("");
 return '<section class="journal"><div class="journal-head"><b>Kiểm chứng cảnh báo</b><span class="tiny">'+done.length+' mốc đã đo</span></div><div class="journal-stats"><div><b>'+favorable+'</b><small>Thuận lợi</small></div><div><b>'+adverse+'</b><small>Bất lợi</small></div><div><b>'+Math.max(0,done.length-favorable-adverse)+'</b><small>Đi ngang</small></div></div>'+(rows||'<p class="hint">Chưa có cảnh báo được lưu. Khi xuất hiện tín hiệu, ứng dụng sẽ lưu giá tham chiếu.</p>')+'<p class="hint">Tự đối chiếu sau 3/6/12/24 giờ khi bạn mở lại ứng dụng và có dữ liệu mới. Đây là theo dõi biến động giá, chưa phải kiểm định lợi nhuận.</p></section>';
}


/* BTC press intelligence: headline-level evidence, deduplicated by normalized title/domain.
   This is a transparent keyword classifier, not an LLM or a verified causal model. */
async function fetchBtcNewsSignals(){
 const qs=["(bitcoin OR BTC) AND (ETF OR institutional OR inflow OR outflow)","(bitcoin OR BTC) AND (regulation OR SEC OR government OR policy OR lawsuit)","(bitcoin OR BTC) AND (hack OR exploit OR security OR quantum OR exchange)","(bitcoin OR BTC) AND (Fed OR inflation OR interest rates OR dollar OR macro)"];
 const batches=await Promise.allSettled(qs.map(q=>gdelt(q)));
 const map=new Map();
 for(const b of batches){if(b.status!=="fulfilled")continue;for(const a of b.value){
  const title=String(a.title||"").trim();if(!title)continue;
  const key=title.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  if(!map.has(key))map.set(key,a);
 }}
 const articles=[...map.values()].sort((a,b)=>String(b.seendate||"").localeCompare(String(a.seendate||""))).slice(0,30);
 const groups={positive:[],negative:[],mixed:[],neutral:[]};
 const pos=/inflow|inflows|accumulat|adoption|approve|approval|launch|integration|buying|bullish|record demand|institutional demand|reserve|support|cut rates|rate cut|dovish|tích lũy|chấp thuận|phê duyệt|dòng tiền vào|mua ròng|hạ lãi suất/i;
 const neg=/outflow|outflows|liquidat|hack|exploit|breach|lawsuit|ban |ban$|crackdown|selloff|sell-off|bearish|fraud|insolv|bankrupt|quantum|security risk|rate hike|hawkish|war |sanction|dòng tiền rút|rút vốn|thanh lý|tấn công|lỗ hổng|siết chặt|bán tháo|tăng lãi suất/i;
 const high=/hack|exploit|breach|ban |crackdown|insolv|bankrupt|quantum|war |sanction|phê duyệt|approve|approval|ETF|outflow|inflow/i;
 for(const a of articles){
  const t=String(a.title||"");const p=pos.test(t),n=neg.test(t);
  const g=p&&n?"mixed":p?"positive":n?"negative":"neutral";groups[g].push(a);
 }
 const domains=new Set(articles.map(a=>String(a.domain||"").toLowerCase()).filter(Boolean));
 const impact=articles.filter(a=>high.test(String(a.title||""))).length;
 const net=groups.positive.length-groups.negative.length;
 const stance=articles.length<3?"CHƯA ĐỦ TIN":net>=3?"TIN TỨC NGHIÊNG TÍCH CỰC":net<=-3?"TIN TỨC NGHIÊNG TIÊU CỰC":"TIN TỨC HỖN HỢP";
 const quality=articles.length>=8&&domains.size>=5?"Khá đa dạng":articles.length>=3&&domains.size>=2?"Trung bình":"Thấp";
 return {articles,groups,domains:domains.size,impact,stance,quality,net};
}
function renderBtcNewsAssessment(n){
 if(!n||!n.articles.length)return '<section class="journal"><b>📰 Phân tích báo chí BTC</b><p class="hint">Chưa lấy được đủ tin BTC trong 7 ngày gần nhất. Không coi việc thiếu tin là tín hiệu tích cực hay tiêu cực.</p></section>';
 const headlines=[...n.groups.negative.slice(0,3),...n.groups.positive.slice(0,2),...n.groups.mixed.slice(0,2)].slice(0,6);
 const rows=headlines.map(a=>{const t=String(a.title||"");const p=/inflow|accumulat|adoption|approve|approval|launch|bullish|dovish|tích lũy|chấp thuận|dòng tiền vào/i.test(t),neg=/outflow|liquidat|hack|exploit|breach|lawsuit|ban |crackdown|selloff|bearish|fraud|quantum|hawkish|war |sanction|thanh lý|tấn công|bán tháo|dòng tiền rút/i.test(t);const tag=p&&neg?"HỖN HỢP":neg?"RỦI RO":p?"HỖ TRỢ":"TRUNG TÍNH";return '<div class="result"><span class="badge">'+tag+'</span><span class="meta">'+esc(a.domain||"Nguồn chưa rõ")+' · '+esc(a.seendate||"")+'</span><p><a target="_blank" rel="noopener" href="'+esc(a.url||"#")+'">'+esc(t)+'</a></p></div>'}).join("");
 return '<section class="journal"><div class="journal-head"><b>📰 Phân tích báo chí BTC · 7 ngày</b><span class="tiny">'+n.articles.length+' tin · '+n.domains+' nguồn</span></div><div class="grid"><div class="metric"><small>Xu hướng tin</small><b>'+esc(n.stance)+'</b></div><div class="metric"><small>Độ đa dạng nguồn</small><b>'+esc(n.quality)+'</b></div><div class="metric"><small>Tin tích cực / tiêu cực</small><b>'+n.groups.positive.length+' / '+n.groups.negative.length+'</b></div><div class="metric"><small>Tin có từ khóa tác động lớn</small><b>'+n.impact+'</b></div></div><p class="hint">Nhận định sơ bộ từ tiêu đề: '+(n.stance==="TIN TỨC NGHIÊNG TIÊU CỰC"?"luồng tin tiêu cực đang nhiều hơn; cần kiểm tra liệu tin đã phản ánh vào giá hay chưa.":n.stance==="TIN TỨC NGHIÊNG TÍCH CỰC"?"luồng tin tích cực đang nhiều hơn; cần xem dòng tiền và nến có xác nhận hay không.":n.stance==="TIN TỨC HỖN HỢP"?"tin trái chiều; chưa có ưu thế rõ ràng cho bên mua hoặc bán.":"số tin/độ chênh chưa đủ để nghiêng nhận định.")+'</p>'+rows+'<p class="hint">Cách đọc: phân loại từ khóa trên tiêu đề, khử trùng lặp theo tiêu đề, đếm số domain. Chưa đọc toàn văn, chưa xác minh độc lập, không đánh giá độ đúng của bài báo và không đo quan hệ nhân quả. Một tin quan trọng có thể bị bỏ sót hoặc phân loại sai.</p></section>';
}

async function renderBtcAnalysis(){
 const el=$("btcAnalysis");if(!el)return;
 el.innerHTML='<div class="empty">Đang tải nến BTC 1H và 4H từ OKX…</div>';
 const [h1,h4,ticker,press]=await Promise.allSettled([fetchBtcCandles("1H"),fetchBtcCandles("4H"),fetch("https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT").then(r=>r.json()),fetchBtcNewsSignals()]);
 const items=[h1.status==="fulfilled"?analyzeBtcCandles(h1.value,"1H"):null,h4.status==="fulfilled"?analyzeBtcCandles(h4.value,"4H"):null];
 const cards=items.map((x,i)=>{if(!x)return '<div class="metric"><b>'+(i?"4H":"1H")+'</b><small>Không tải được dữ liệu nến.</small></div>';if(x.error)return '<div class="metric"><b>'+x.label+'</b><small>'+esc(x.error)+'</small></div>';return '<div class="metric"><small>Khung '+x.label+'</small><b>'+esc(x.labelSignal)+'</b><small>Điểm dấu hiệu: '+x.score+' · RSI: '+(x.rsi===null?"N/A":x.rsi.toFixed(1))+' · Volume: '+x.volRatio.toFixed(2)+'× TB20</small><small>Giá đóng: '+x.price.toLocaleString("en-US")+' · Đáy 20 nến: '+x.support.toLocaleString("en-US")+'<br>'+esc(x.trend)+(x.bullishDiv?" · Phân kỳ RSI tăng":"")+(x.accumulation?" · Có đặc điểm tích lũy":"")+(x.absorption?" · Có dấu hiệu hấp thụ bán":"")+(x.sellingPressureRising?" · Lực bán tăng": "")+(x.failedBreakdown?" · Phá đáy giả":"")+'</small></div>'}).join("");
 const valid=items.filter(x=>x&&!x.error);
 const livePrice=ticker.status==="fulfilled"&&ticker.value.code==="0"&&ticker.value.data?.[0]?Number(ticker.value.data[0].last):null;
 const journal=saveAndEvaluateSignals(valid,livePrice);
 const bothStrong=valid.length===2&&valid.every(x=>x.warningLevel>=2);
 const crossText=bothStrong?"1H và 4H cùng có cảnh báo mức 2 trở lên: tín hiệu đa khung đang đồng thuận.":valid.some(x=>x.warningLevel>=2)?"Có cảnh báo ở ít nhất một khung; cần chờ khung còn lại đồng thuận.":valid.some(x=>x.warningLevel===1)?"Mới có dấu hiệu theo dõi; chưa có xác nhận tích lũy/hấp thụ.":"Chưa có cảnh báo đáng kể trên hai khung.";
 const cross='<div class="result"><b>Đánh giá đồng thuận 1H – 4H</b><p>'+esc(crossText)+'</p></div>';
 const details=items.filter(x=>x&&!x.error).map(x=>'<div class="result"><b>'+x.label+' · Cấp '+x.warningLevel+'/3: '+esc(x.warningTitle)+'</b><p>'+esc(x.warningText)+'</p><p class="meta">Kháng cự 20 nến: '+x.priorResistance.toLocaleString("en-US")+' · '+(x.breakout?"Đã phá cản theo điều kiện bộ lọc":"Chưa phá cản xác nhận")+'</p><ul>'+((x.reasons.length?x.reasons:["Chưa phát hiện dấu hiệu nổi bật."]).map(t=>'<li>'+esc(t)+'</li>').join(""))+'</ul></div>').join("");
 const pressPanel=press.status==="fulfilled"?renderBtcNewsAssessment(press.value):renderBtcNewsAssessment(null);\n el.innerHTML='<div class="grid">'+cards+'</div>'+cross+details+renderSignalJournal(journal)+pressPanel+'<section class="journal"><b>🧠 Nhận định tổng hợp của hệ thống</b><p class="hint">Đọc đồng thời ba lớp bằng chứng: (1) kỹ thuật 1H/4H và phản ứng nến; (2) tin báo chí, chính sách và sự kiện; (3) giao dịch lớn on-chain nếu có dữ liệu xác minh. Nếu tin tiêu cực nhưng giá không tạo đáy thấp mới, thân nến co lại và lực bán suy yếu, ghi nhận khả năng hấp thụ — chưa kết luận đảo chiều. Nếu tin tiêu cực đi cùng nến đỏ thân lớn, volume bán tăng và phá hỗ trợ, ưu tiên đánh giá rủi ro giảm. Nếu tin tích cực nhưng giá không vượt kháng cự hoặc volume yếu, coi là tin chưa được giá xác nhận.</p><p class="hint">Bản hiện tại mới ghép bộ quy tắc minh bạch, chưa phải mô hình AI đọc toàn văn hay học từ dữ liệu lịch sử. Không đưa ra xác suất phần trăm khi chưa có kiểm định ngoài mẫu.</p></section><p class="hint">Bộ lọc bổ sung: phát hiện lực bán tăng để khóa cảnh báo bắt đáy, đo hiệu quả giảm giá trên mỗi đơn vị volume, nhận diện phá đáy giả và bán tháo rút chân. Ba cấp cảnh báo là bộ lọc quy tắc: (1) tối thiểu hai dấu hiệu suy yếu lực bán; (2) đồng thời có đặc điểm tích lũy và hấp thụ; (3) nến đóng phá kháng cự kèm volume và EMA xác nhận. Đây không phải xác suất đảo chiều hay xác nhận chắc chắn đáy. Nến chưa đóng bị loại; dữ liệu OHLCV không cho thấy trực tiếp lệnh chờ hoặc dòng tiền tổ chức. Cảnh báo hiện chỉ hiển thị khi mở/tra cứu BTC trong ứng dụng, chưa gửi thông báo nền khi ứng dụng đóng.</p>';
}


/* BTC Whale Radar MVP: public unconfirmed mempool feed only.
   It detects unusually large unconfirmed transactions, NOT wallet identity or whale intent. */
(()=>{
 const state={timer:null,seen:new Set(),rows:[],running:false,thresholdBtc:100};
 const status=()=>document.getElementById("whaleStatus");
 const message=()=>document.getElementById("whaleMessage");
 const feed=()=>document.getElementById("whaleFeed");
 const fmt=n=>Number(n).toLocaleString("en-US",{maximumFractionDigits:2});
 function render(){
  const el=feed();if(!el)return;
  if(!state.rows.length){el.innerHTML='<div class="empty">Chưa phát hiện giao dịch mempool đạt ngưỡng 100 BTC trong phiên này. Điều này không có nghĩa là không có hoạt động cá voi trên toàn mạng.</div>';return}
  el.innerHTML=state.rows.slice(0,15).map(x=>'<div class="result"><span class="badge">CHƯA XÁC NHẬN</span><span class="meta">'+new Date(x.seenAt).toLocaleString("vi-VN")+'</span><h3>'+fmt(x.btc)+' BTC · khoảng '+fmt(x.usd)+' USD</h3><p class="hint">Giao dịch đang chờ xác nhận · Chưa xác định được chủ ví, tuổi ví hoặc chiều nạp/rút sàn.</p><p class="tiny">TXID: <a target="_blank" rel="noopener" href="https://mempool.space/tx/'+encodeURIComponent(x.txid)+'">'+esc(x.txid)+'</a></p><p class="tiny">Đánh giá: quy mô lớn cần kiểm tra thêm; không tự suy diễn là bán tháo hay tích lũy.</p></div>').join("");
 }
 async function poll(){
  try{
   const [mr,tr]=await Promise.all([
    fetch("https://mempool.space/api/mempool/recent",{cache:"no-store"}),
    fetch("https://mempool.space/api/v1/prices",{cache:"no-store"})
   ]);
   if(!mr.ok||!tr.ok)throw Error("Nguồn mempool.space tạm thời không phản hồi");
   const txs=await mr.json(),prices=await tr.json(),usd=Number(prices.USD)||0;
   let fresh=0;
   for(const tx of txs){
    const btc=Number(tx.value)/1e8;
    if(!tx.txid||!Number.isFinite(btc)||btc<state.thresholdBtc||state.seen.has(tx.txid))continue;
    state.seen.add(tx.txid);state.rows.unshift({txid:tx.txid,btc,usd:btc*usd,seenAt:Date.now()});fresh++;
    if("Notification" in window&&Notification.permission==="granted"){
     try{new Notification("BTC Whale Radar · Giao dịch lớn",{body:fmt(btc)+" BTC (~"+fmt(btc*usd)+" USD) đang chờ xác nhận. Chưa rõ chủ ví/ý nghĩa."})}catch{}
    }
   }
   state.rows=state.rows.slice(0,40);render();
   if(status())status().textContent="ĐANG THEO DÕI";
   if(message())message().textContent="Cập nhật "+new Date().toLocaleTimeString("vi-VN")+" · "+txs.length+" giao dịch mempool gần nhất · "+fresh+" giao dịch mới đạt ngưỡng trong lượt này. Không bao phủ toàn bộ giao dịch đã xác nhận.";
  }catch(e){if(status())status().textContent="LỖI NGUỒN";if(message())message().textContent=e.message+" · Thử bật lại sau."; }
 }
 function start(){if(state.running)return;state.running=true;poll();state.timer=setInterval(poll,60000);if(status())status().textContent="ĐANG THEO DÕI";}
 function stop(){state.running=false;if(state.timer)clearInterval(state.timer);state.timer=null;if(status())status().textContent="ĐÃ TẠM DỪNG";if(message())message().textContent="Radar đã tạm dừng. Khi ứng dụng đóng hoặc chạy nền, không có bảo đảm kiểm tra/cảnh báo."}
 document.addEventListener("DOMContentLoaded",()=>{
  document.getElementById("whaleStart")?.addEventListener("click",start);
  document.getElementById("whaleStop")?.addEventListener("click",stop);
  document.getElementById("whaleNotify")?.addEventListener("click",async()=>{
   if(!("Notification" in window)){if(message())message().textContent="Trình duyệt này không hỗ trợ thông báo web.";return}
   const p=await Notification.requestPermission();
   if(message())message().textContent=p==="granted"?"Đã cho phép thông báo khi trang đang mở và trình duyệt còn hoạt động.":"Chưa cấp quyền thông báo.";
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)return;if(state.running)poll()});
 });
})();

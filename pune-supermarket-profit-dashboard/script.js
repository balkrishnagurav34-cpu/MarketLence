const DATA = window.SUPERMARKET_DATA || [];
const $ = s => document.querySelector(s);
const fmt = n => "₹" + Math.round(Number(n)||0).toLocaleString("en-IN");
const fmt2 = n => "₹" + (Number(n)||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const sum = (rows,key) => rows.reduce((a,r)=>a+(Number(r[key])||0),0);
const unique = arr => [...new Set(arr.filter(Boolean))];
const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
let filtered = [...DATA];

function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove("show"),2400)}
function groupSum(rows,key,value){const out={};rows.forEach(r=>{const k=r[key]||"Unknown";out[k]=(out[k]||0)+(Number(r[value])||0)});return out}
function populateFilters(){
  unique(DATA.map(x=>x.Branch)).sort().forEach(v=>$("#branchFilter").add(new Option(v,v)));
  months.filter(m=>DATA.some(x=>x.Month===m)).forEach(v=>$("#monthFilter").add(new Option(v,v)));
}
function applyFilters(){
  const b=$("#branchFilter").value,m=$("#monthFilter").value;
  filtered=DATA.filter(r=>(b==="All"||r.Branch===b)&&(m==="All"||r.Month===m));
  renderAll();
}
function setText(id,value){$(id).textContent=value}
function renderKpis(rows){
  const revenue=sum(rows,"Revenue"),net=sum(rows,"Net Sales"),profit=sum(rows,"Profit");
  const orders= new Set(rows.map(r=>r["Order ID"])).size;
  setText("#revenueKpi",fmt(revenue));setText("#netKpi",fmt(net));setText("#profitKpi",fmt(profit));
  setText("#marginKpi",(net?profit/net*100:0).toFixed(2)+"%");setText("#aovKpi",fmt2(orders?net/orders:0));
  $("#profitKpi").style.color=profit<0?"var(--red)":"var(--green)";
  setText("#profitSub",`${orders.toLocaleString("en-IN")} unique orders`);
}
function drawBarChart(canvasId,labels,seriesA,seriesB){
  const c=$(canvasId),box=c.getBoundingClientRect(),dpr=devicePixelRatio||1;
  c.width=Math.max(1,box.width*dpr);c.height=Math.max(1,box.height*dpr);
  const ctx=c.getContext("2d");ctx.scale(dpr,dpr);
  const w=box.width,h=box.height,cs=getComputedStyle(document.body),muted=cs.getPropertyValue("--muted").trim(),line=cs.getPropertyValue("--line").trim();
  const left=35,right=w-8,top=12,bottom=h-30;let max=Math.max(1,...seriesA,...seriesB)*1.15;
  ctx.font="10px DM Sans";ctx.textAlign="right";ctx.fillStyle=muted;ctx.strokeStyle=line;
  for(let i=0;i<4;i++){let y=top+(bottom-top)*i/3;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();ctx.fillText((max*(1-i/3)/1000).toFixed(0)+"k",left-7,y+3)}
  const groupW=(right-left)/Math.max(1,labels.length),barW=Math.min(22,groupW*.27);
  labels.forEach((label,i)=>{const x=left+groupW*i+groupW/2;const vals=[seriesA[i]||0,seriesB[i]||0];vals.forEach((v,j)=>{let bh=Math.max(1,(v/max)*(bottom-top));ctx.fillStyle=j?"#14b8a6":"#1d4ed8";ctx.beginPath();ctx.roundRect(x+(j?2:-barW-2),bottom-bh,barW,bh,3);ctx.fill()});ctx.fillStyle=muted;ctx.textAlign="center";ctx.fillText(label.length>8?label.slice(0,3):label,x,bottom+16)});
}
function renderBranches(rows){
  const agg=groupSum(rows,"Branch","Revenue"),profits=groupSum(rows,"Branch","Profit"),names=Object.keys(agg).sort((a,b)=>agg[b]-agg[a]);
  drawBarChart("#branchChart",names,names.map(n=>agg[n]),names.map(n=>profits[n]));
  $("#branchRanking").innerHTML=names.map((n,i)=>`<div class="rank-item"><b>${i+1}. ${n}</b><span>Profit ${fmt(profits[n])}</span></div>`).join("");
}
function renderMonths(rows){
  const rev=groupSum(rows,"Month","Revenue"),prof=groupSum(rows,"Month","Profit");
  const names=months.filter(m=>rev[m]!==undefined);
  drawBarChart("#monthChart",names.map(m=>m.slice(0,3)),names.map(m=>rev[m]),names.map(m=>prof[m]));
  const peak=names.sort((a,b)=>rev[b]-rev[a])[0];
  $("#seasonInsight").textContent=peak?`${peak} generated the highest revenue (${fmt(rev[peak])}) in the selected view. Compare profit as well as sales before increasing promotions.`:"No monthly data available.";
}
function renderLossProducts(rows){
  const profits=groupSum(rows,"Product","Profit");
  const list=Object.entries(profits).sort((a,b)=>a[1]-b[1]).slice(0,7);
  const max=Math.max(1,...list.map(x=>Math.abs(x[1])));
  $("#lossProducts").innerHTML=list.map(([name,value])=>`<div class="bar-row"><span class="bar-name" title="${name}">${name}</span><div class="bar-track"><div class="bar-fill ${value<0?"loss":""}" style="width:${Math.abs(value)/max*100}%"></div></div><span class="bar-value ${value<0?"loss":""}">${fmt(value)}</span></div>`).join("");
}
function renderCategories(rows){
  const sales=groupSum(rows,"Category","Net Sales"),profit=groupSum(rows,"Category","Profit");
  const list=Object.keys(sales).map(name=>({name,margin:sales[name]?profit[name]/sales[name]*100:0})).sort((a,b)=>b.margin-a.margin);
  const max=Math.max(1,...list.map(x=>Math.abs(x.margin)));
  $("#categoryMargins").innerHTML=list.map(x=>`<div class="bar-row"><span class="bar-name">${x.name}</span><div class="bar-track"><div class="bar-fill ${x.margin<0?"loss":""}" style="width:${Math.abs(x.margin)/max*100}%"></div></div><span class="bar-value ${x.margin<0?"loss":""}">${x.margin.toFixed(1)}%</span></div>`).join("");
}
function renderPayments(rows){
  const counts=groupSum(rows,"Payment Mode","Quantity");
  // Use transaction counts, not item quantity, to represent payment preference.
  const tx={};rows.forEach(r=>tx[r["Payment Mode"]]=(tx[r["Payment Mode"]]||0)+1);
  const entries=Object.entries(tx).sort((a,b)=>b[1]-a[1]),total=rows.length,colors=["#1d4ed8","#14b8a6","#f59e0b","#8b5cf6","#94a3b8"];
  let start=0;const segments=entries.map((e,i)=>{const pct=total?e[1]/total*100:0;const s=`${colors[i%colors.length]} ${start}% ${start+pct}%`;start+=pct;return s}).join(",");
  $("#paymentDonut").style.background=`conic-gradient(${segments||"#ddd 0 100%"})`;
  setText("#paymentTopPct",total?Math.round(entries[0][1]/total*100)+"%":"0%");
  setText("#paymentTopName",entries[0]?.[0]||"No data");
  $("#paymentLegend").innerHTML=entries.map(([name,count],i)=>`<div class="legend-row"><span><i style="background:${colors[i%colors.length]}"></i>${name}</span><b>${total?(count/total*100).toFixed(1):0}%</b></div>`).join("");
}
function renderCustomers(rows){
  const counts={};rows.forEach(r=>counts[r["Customer Name"]]=(counts[r["Customer Name"]]||0)+1);
  const repeat=Object.entries(counts).filter(([,n])=>n>5).sort((a,b)=>b[1]-a[1]);
  setText("#repeatCount",repeat.length.toLocaleString("en-IN"));
  $("#repeatLeaders").innerHTML=repeat.slice(0,5).map(([n,c])=>`<div class="leader"><span>${n}</span><span>${c} orders</span></div>`).join("")||"<small>No customers above 5 orders in this filter.</small>";
}
function renderDiscount(rows){
  const bands=["Low","Medium","High","Very High"];
  $("#discountImpact").innerHTML=bands.map(b=>{const list=rows.filter(r=>r["Discount Category"]===b);const p=sum(list,"Profit");return `<div class="discount-row"><span>${b}</span><span>${list.length} records</span><b style="color:${p<0?"var(--red)":"var(--green)"}">${fmt(p)}</b></div>`}).join("");
}
function renderActions(rows){
  const branchProfit=groupSum(rows,"Branch","Profit"),weakBranch=Object.entries(branchProfit).sort((a,b)=>a[1]-b[1])[0];
  const productProfit=groupSum(rows,"Product","Profit"),worst=Object.entries(productProfit).sort((a,b)=>a[1]-b[1])[0];
  const bandProfit=groupSum(rows,"Discount Category","Profit");
  const highLoss=(bandProfit["High"]||0)+(bandProfit["Very High"]||0);
  const cards=[
    ["01 · PRICING","Review loss-making products",`${worst?worst[0]:"Products"} has the lowest profit (${fmt(worst?.[1]||0)}). Recheck supplier costs, shelf price and discount rules before continuing promotions.`],
    ["02 · BRANCH OPS","Investigate the weakest branch",`${weakBranch?weakBranch[0]:"Selected branch"} has the lowest total profit (${fmt(weakBranch?.[1]||0)}). Compare stock mix, operating costs, shrinkage and local demand.`],
    ["03 · DISCOUNT CONTROL","Set margin-based discount limits",`High and very-high discount bands contribute ${fmt(highLoss)} profit in this filtered data. Add minimum-margin approval rules and measure campaign lift.`]
  ];
  $("#actions").innerHTML=cards.map(c=>`<div class="action-card"><span class="action-no">${c[0]}</span><b>${c[1]}</b><p>${c[2]}</p></div>`).join("");
}
function renderTable(rows){
  const q=$("#searchInput").value.toLowerCase(),mode=$("#statusLikeFilter").value;
  const list=rows.filter(r=>{
    const match=[r["Order ID"],r["Customer Name"],r.Product,r.Branch].some(v=>String(v).toLowerCase().includes(q));
    const p=Number(r.Profit);return match&&(mode==="All"||(mode==="Loss"?p<0:p>=0));
  });
  $("#dataRows").innerHTML=list.slice(0,100).map(r=>`<tr><td>${r["Order ID"]}</td><td>${r["Order Date"]}</td><td>${r["Customer Name"]}</td><td>${r.Branch}</td><td>${r.Product}</td><td>${fmt2(r["Net Sales"])}</td><td class="${r.Profit<0?"profit-loss":"profit-positive"}">${fmt2(r.Profit)}</td><td>${r.Discount}%</td></tr>`).join("");
  setText("#rowCount",`${rows.length.toLocaleString("en-IN")} RECORDS`);
  setText("#tableStatus",`Showing ${Math.min(list.length,100)} of ${list.length} matching rows (maximum 100 displayed)`);
}
function renderAll(){
  renderKpis(filtered);renderBranches(filtered);renderMonths(filtered);renderLossProducts(filtered);renderCategories(filtered);
  renderPayments(filtered);renderCustomers(filtered);renderDiscount(filtered);renderActions(filtered);renderTable(filtered);
}
function exportCSV(){
  const headers=Object.keys(DATA[0]||{}),csv=[headers,...filtered.map(r=>headers.map(h=>r[h]))].map(row=>row.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(",")).join("\n");
  const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="pune-supermarket-filtered-report.csv";a.click();URL.revokeObjectURL(url);toast("Filtered report exported as CSV");
}
$("#branchFilter").addEventListener("change",applyFilters);$("#monthFilter").addEventListener("change",applyFilters);
$("#searchInput").addEventListener("input",()=>renderTable(filtered));$("#statusLikeFilter").addEventListener("change",()=>renderTable(filtered));
$("#resetBtn").addEventListener("click",()=>{$("#branchFilter").value="All";$("#monthFilter").value="All";$("#searchInput").value="";$("#statusLikeFilter").value="All";applyFilters()});
$("#exportBtn").addEventListener("click",exportCSV);
$("#themeBtn").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("marketlens-theme",document.body.classList.contains("dark")?"dark":"light");renderAll();toast("Theme updated")});
$("#menuBtn").addEventListener("click",()=>$("#sidebar").classList.toggle("open"));
document.querySelectorAll(".nav").forEach(a=>a.addEventListener("click",()=>$("#sidebar").classList.remove("open")));
/* ---------- Click sound ---------- */
let soundOn=localStorage.getItem("marketlens-sound")!=="off",audioCtx;
function playClick(freq=620){
  if(!soundOn)return;
  try{
    audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();
    const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type="sine";o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*.55,t+.07);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+.09);
    o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.1);
  }catch(e){}
}
function syncSoundBtn(){const b=$("#soundBtn");b.textContent=soundOn?"🔊":"🔇";b.classList.toggle("sound-on",soundOn)}
$("#soundBtn").addEventListener("click",()=>{soundOn=!soundOn;localStorage.setItem("marketlens-sound",soundOn?"on":"off");syncSoundBtn();playClick(800);toast(soundOn?"Click sound on":"Click sound off")});
document.addEventListener("click",e=>{
  if(e.target.closest("#soundBtn"))return;
  if(e.target.closest("button,.nav,select,.kpi,.action-card,.rank-item,a"))playClick(e.target.closest(".nav")?720:560);
});
syncSoundBtn();

/* ---------- KPI count-up ---------- */
function countUp(el){
  const txt=el.textContent,m=txt.match(/^(-?)([^\d-]*)([\d,]+(?:\.\d+)?)(.*)$/);
  if(!m)return;
  const sign=m[1],pre=m[2],num=parseFloat(m[3].replace(/,/g,"")),suf=m[4],dec=(m[3].split(".")[1]||"").length,t0=performance.now(),dur=900;
  (function step(now){
    const k=Math.min(1,(now-t0)/dur),v=num*(1-Math.pow(1-k,3));
    el.textContent=sign+pre+v.toLocaleString("en-IN",{minimumFractionDigits:dec,maximumFractionDigits:dec})+suf;
    if(k<1)requestAnimationFrame(step);else el.textContent=txt;
  })(t0);
}
const _renderKpis=renderKpis;
renderKpis=function(rows){_renderKpis(rows);["#revenueKpi","#netKpi","#profitKpi","#marginKpi","#aovKpi"].forEach(id=>countUp($(id)))};

if(localStorage.getItem("marketlens-theme")==="dark")document.body.classList.add("dark");
populateFilters();renderAll();window.addEventListener("resize",renderAll);

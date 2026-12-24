(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const rows=CHURN_CSV.trim().split('\n').slice(1).map(l=>{const c=l.split(',');return{id:c[0],tenure:+c[1],contract:c[2],internet:c[3],pay:c[4],tech:c[5],monthly:+c[6],tickets:+c[7],late:+c[8],logins:+c[9],paperless:c[10],churn:+c[11]}});
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0),avg=(a,f)=>a.length?sum(a,f)/a.length:0,rate=a=>a.length?sum(a,r=>r.churn)/a.length:0;
const P=x=>(x*100).toFixed(1)+'%',N=x=>Math.round(x).toLocaleString('en-US'),D=x=>'$'+Math.round(x).toLocaleString('en-US');
const tb=t=>t<=6?'0-6 months':t<=12?'7-12 months':t<=24?'13-24 months':t<=48?'25-48 months':'49-72 months';
const TB=['0-6 months','7-12 months','13-24 months','25-48 months','49-72 months'],tk=t=>t===0?'0 tickets':t<=2?'1-2 tickets':'3+ tickets';
/* ---------- model: logistic regression (gradient descent) ---------- */
const NUM=['tenure','monthly','tickets','late','logins'],mu={},sd={};
NUM.forEach(k=>{mu[k]=avg(rows,r=>r[k]);sd[k]=Math.sqrt(avg(rows,r=>(r[k]-mu[k])**2))||1});
const LB={tenure:'Tenure (months)',monthly:'Monthly charges',tickets:'Support tickets',late:'Late payments',logins:'App logins'};
const FEAT=[...NUM.map(k=>({k,label:LB[k]})),{k:'contract',v:'One year',label:'Contract: one year'},{k:'contract',v:'Two year',label:'Contract: two year'},{k:'internet',v:'Fiber optic',label:'Internet: fiber'},{k:'internet',v:'No internet',label:'Internet: none'},{k:'pay',v:'Credit card',label:'Pay: credit card'},{k:'pay',v:'Bank transfer',label:'Pay: bank transfer'},{k:'pay',v:'Mailed check',label:'Pay: mailed check'},{k:'tech',v:'Yes',label:'Has tech support'},{k:'paperless',v:'Yes',label:'Paperless billing'}];
const vec=r=>FEAT.map(f=>f.v?(r[f.k]===f.v?1:0):(r[f.k]-mu[f.k])/sd[f.k]),sig=z=>1/(1+Math.exp(-z));
const X=rows.map(vec),Y=rows.map(r=>r.churn),isTest=rows.map((_,i)=>i%4===0),tr=[...rows.keys()].filter(i=>!isTest[i]);
let w=new Array(FEAT.length).fill(0),b0=0;
for(let e=0;e<600;e++){const g=new Array(w.length).fill(0);let gb=0;for(const i of tr){let z=b0;for(let j=0;j<w.length;j++)z+=w[j]*X[i][j];const er=sig(z)-Y[i];gb+=er;for(let j=0;j<w.length;j++)g[j]+=er*X[i][j]}const n=tr.length;b0-=.5*gb/n;for(let j=0;j<w.length;j++)w[j]-=.5*(g[j]/n+.001*w[j])}
const score=x=>sig(b0+x.reduce((s,v,j)=>s+v*w[j],0));rows.forEach((r,i)=>r.p=score(X[i]));
const T=rows.filter((_,i)=>isTest[i]),THR=.4;let tp=0,fp=0,fn=0,tn=0;T.forEach(r=>{const pr=r.p>=THR;if(pr&&r.churn)tp++;else if(pr)fp++;else if(r.churn)fn++;else tn++});
const srt=[...T].sort((a,c)=>a.p-c.p),nP=sum(T,r=>r.churn),nN=T.length-nP;let rk=0;srt.forEach((r,i)=>{if(r.churn)rk+=i+1});const AUC=(rk-nP*(nP+1)/2)/(nP*nN);
const roc=[[0,0]];{let a=0,c=0;[...T].sort((x,y)=>y.p-x.p).forEach(r=>{r.churn?a++:c++;roc.push([c/nN,a/nP])})}
/* ---------- state + filters ---------- */
let cur=rows;const opt=(id,arr)=>{$(id).innerHTML=['All',...arr].map(o=>`<option>${o}</option>`).join('')};
opt('#f1',['Month-to-month','One year','Two year']);opt('#f2',['Fiber optic','DSL','No internet']);opt('#f3',TB);
const view=()=>rows.filter(r=>($('#f1').value==='All'||r.contract===$('#f1').value)&&($('#f2').value==='All'||r.internet===$('#f2').value)&&($('#f3').value==='All'||tb(r.tenure)===$('#f3').value));
const count=(el,to,fmt)=>{if(reduce){el.textContent=fmt(to);return}const t0=performance.now();(function f(t){const k=Math.min((t-t0)/900,1);el.textContent=fmt(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})(t0)};
const kcard=(l,v,fmt,cls='')=>`<div class="k ${cls}"><b data-v="${v}" data-f="${fmt}">0</b><span>${l}</span></div>`;
const FM={N,D,P:x=>P(x)};
function fillK(){$$('.k b').forEach(e=>count(e,+e.dataset.v,FM[e.dataset.f]))}
function overview(){const ch=cur.filter(r=>r.churn),act=cur.filter(r=>!r.churn),risk=act.filter(r=>r.p>=.5);
 $('#kpis').innerHTML=kcard('Customers',cur.length,'N')+kcard('Churned',ch.length,'N','r')+kcard('Churn rate',rate(cur),'P','r')+kcard('Monthly revenue lost',sum(ch,r=>r.monthly),'D','r')+kcard('Monthly revenue at risk',sum(risk,r=>r.monthly),'D')+kcard('Avg tenure: churned',avg(ch,r=>r.tenure),'N')+kcard('Avg tenure: stayed',avg(act,r=>r.tenure),'N');
 const c=rate(cur)*100;$('#donut').innerHTML=`<div class="ring" style="background:conic-gradient(var(--r) 0 ${c}%,var(--g) 0)"><div>${c.toFixed(1)}%<small>churn rate</small></div></div><ul><li><i style="background:var(--r)"></i>Churned: ${N(ch.length)}</li><li><i style="background:var(--g)"></i>Retained: ${N(act.length)}</li></ul>`;
 fillK()}
function insights(){const g=(f)=>cur.filter(f),R=a=>rate(a),m=g(r=>r.contract==='Month-to-month'),t2=g(r=>r.contract==='Two year'),e=g(r=>r.tenure<=6),tk3=g(r=>r.tickets>=3),tk0=g(r=>r.tickets===0),ts=g(r=>r.tech==='Yes'),nts=g(r=>r.tech==='No'&&r.internet!=='No internet'),ec=g(r=>r.pay==='Electronic check'),oth=g(r=>r.pay!=='Electronic check');
 const x=(a,b)=>b?(a/b).toFixed(1)+'x':'-',L=[];
 if(m.length&&t2.length)L.push(`<b>Contract is the biggest signal.</b> Month-to-month customers churn at ${P(R(m))} vs ${P(R(t2))} on two-year plans (${x(R(m),R(t2))} higher).`);
 if(e.length)L.push(`<b>The first 6 months are critical.</b> Customers in their first 6 months churn at ${P(R(e))}, against ${P(R(cur))} overall.`);
 if(tk3.length&&tk0.length)L.push(`<b>Support problems predict exits.</b> Customers with 3+ tickets churn at ${P(R(tk3))} vs ${P(R(tk0))} with none.`);
 if(ts.length&&nts.length)L.push(`<b>Tech support helps.</b> Internet users with tech support churn at ${P(R(ts))} vs ${P(R(nts))} without it.`);
 if(ec.length&&oth.length)L.push(`<b>Payment method matters.</b> Electronic-check payers churn at ${P(R(ec))} vs ${P(R(oth))} for others.`);
 $('#insights').innerHTML=L.map(t=>`<li>${t}</li>`).join('')||'<li>Not enough customers in this filter.</li>'}
/* ---------- segments ---------- */
const SEG=[['Contract type',r=>r.contract,['Month-to-month','One year','Two year']],['Internet service',r=>r.internet,['Fiber optic','DSL','No internet']],['Payment method',r=>r.pay,['Electronic check','Credit card','Bank transfer','Mailed check']],['Customer tenure',r=>tb(r.tenure),TB],['Support tickets (6 months)',r=>tk(r.tickets),['0 tickets','1-2 tickets','3+ tickets']],['Tech support',r=>r.tech==='Yes'?'Has tech support':'No tech support',['Has tech support','No tech support']]];
function segments(){const base=rate(cur),M=.7;$('#segGrid').innerHTML=SEG.map(([t,f,o])=>`<div class="card"><h3>${t}</h3>${o.map(v=>{const g=cur.filter(r=>f(r)===v);return g.length?`<div class="br"><span>${v}</span><div class="bt"><i class="${rate(g)>base*1.15?'hi':''}" style="width:${Math.min(100,rate(g)/M*100)}%"></i><s style="left:${base/M*100}%"></s></div><em>${P(rate(g))} <small>${N(g.length)}</small></em></div>`:''}).join('')}</div>`).join('')}
/* ---------- retention curve (Kaplan-Meier) ---------- */
const CC={'Month-to-month':'#fb7185','One year':'#fbbf24','Two year':'#34d399'};
function km(sub){let S=1;const p=[[0,1]];for(let t=1;t<=72;t++){const rk=sub.filter(r=>r.tenure>=t).length;if(!rk)break;const ev=sub.filter(r=>r.churn&&r.tenure===t).length;S*=1-ev/rk;p.push([t,S])}return p}
function survival(){const X0=54,W=620,H=280,sx=t=>X0+t/72*W,sy=s=>14+(1-s)*H;let g='';[0,.25,.5,.75,1].forEach(v=>g+=`<line x1="${X0}" x2="${X0+W}" y1="${sy(v)}" y2="${sy(v)}" stroke="#2b1d52"/><text x="${X0-8}" y="${sy(v)+4}" text-anchor="end">${v*100}%</text>`);
 [0,12,24,36,48,60,72].forEach(t=>g+=`<text x="${sx(t)}" y="${H+34}" text-anchor="middle">${t}m</text>`);
 const used=Object.keys(CC).filter(c=>cur.some(r=>r.contract===c));
 used.forEach(c=>{const p=km(cur.filter(r=>r.contract===c));g+=`<polyline fill="none" stroke="${CC[c]}" stroke-width="3" stroke-linejoin="round" points="${p.map(q=>sx(q[0])+','+sy(q[1])).join(' ')}"/>`});
 $('#km').innerHTML=`<svg viewBox="0 0 ${X0+W+20} ${H+48}" width="100%" role="img" aria-label="Retention curves by contract">${g}</svg>`;
 $('#kmLegend').innerHTML=used.map(c=>{const p=km(cur.filter(r=>r.contract===c)),at=t=>{const q=p.filter(z=>z[0]<=t).pop();return q?P(q[1]):'-'};return`<span><i style="background:${CC[c]}"></i>${c}: ${at(12)} stay after 12 months, ${at(36)} after 36</span>`}).join('')}
/* ---------- model section ---------- */
function modelView(){const pr=tp/(tp+fp||1),rc=tp/(tp+fn||1);
 $('#mkpis').innerHTML=kcard('ROC-AUC (test)',AUC,'A')+kcard('Accuracy',(tp+tn)/T.length,'P')+kcard('Precision',pr,'P')+kcard('Recall',rc,'P')+kcard('Test customers',T.length,'N');FM.A=x=>x.toFixed(2);
 const mx=Math.max(...w.map(Math.abs));$('#coef').innerHTML=FEAT.map((f,j)=>({l:f.label,c:w[j]})).sort((a,c)=>c.c-a.c).map(o=>{const wd=Math.abs(o.c)/mx*50;return`<div class="cf"><span>${o.l}</span><div class="cb"><i style="${o.c>0?`left:50%;background:var(--r)`:`right:50%;background:var(--g)`};width:${wd}%;transform-origin:${o.c>0?'left':'right'}"></i></div></div>`}).join('');
 const S=240,pts=roc.map(q=>(30+q[0]*S)+','+(10+(1-q[1])*S)).join(' ');
 $('#roc').innerHTML=`<svg viewBox="0 0 290 280" width="100%" role="img" aria-label="ROC curve"><line x1="30" y1="250" x2="270" y2="10" stroke="#2b1d52" stroke-dasharray="4"/><polyline fill="none" stroke="#22d3ee" stroke-width="3" points="${pts}"/><text x="150" y="272" text-anchor="middle">False positive rate</text><text x="8" y="130" transform="rotate(-90 8 130)" text-anchor="middle">True positive rate</text><text x="200" y="200">AUC ${AUC.toFixed(2)}</text></svg>`;
 $('#cm').innerHTML=`<div class="cmx"><div><b>${tp}</b><span>Churners caught</span></div><div><b>${fn}</b><span>Churners missed</span></div><div><b>${fp}</b><span>False alarms</span></div><div><b>${tn}</b><span>Correctly safe</span></div></div><p class="note">Flag threshold: ${THR*100}% churn probability.</p>`;fillK()}
/* ---------- at-risk table ---------- */
const act=r=>r.contract==='Month-to-month'&&r.p>.6?'Offer a 12-month plan discount':r.tickets>=3?'Priority call from support':r.tech==='No'&&r.internet!=='No internet'?'Free tech-support trial':r.pay==='Electronic check'?'Move to auto-pay with a small credit':'Send a loyalty check-in';
function risk(){const s=$('#search').value.trim().toLowerCase();const a=cur.filter(r=>!r.churn&&(!s||(r.id+r.contract+r.internet).toLowerCase().includes(s))).sort((x,y)=>y.p-x.p).slice(0,15);
 $('#tbl').innerHTML=`<tr><th>Customer</th><th>Tenure</th><th>Contract</th><th>Monthly</th><th>Tickets</th><th>Churn risk</th><th>Suggested action</th></tr>`+(a.map(r=>`<tr><td>${r.id}</td><td>${r.tenure} m</td><td>${r.contract}</td><td>${D(r.monthly)}</td><td>${r.tickets}</td><td><span class="pb"><i style="width:${r.p*100}%"></i></span>${P(r.p)}</td><td>${act(r)}</td></tr>`).join('')||'<tr><td colspan="7">No customers match.</td></tr>')}
/* ---------- simulator ---------- */
const GR={'Month-to-month customers':r=>r.contract==='Month-to-month','Fiber optic customers':r=>r.internet==='Fiber optic','Customers with 3+ tickets':r=>r.tickets>=3,'All customers':()=>true};
$('#sg').innerHTML=Object.keys(GR).map(k=>`<option>${k}</option>`).join('');
function sim(){const f=GR[$('#sg').value],g=rows.filter(f),ch=g.filter(r=>r.churn),a=g.filter(r=>!r.churn),red=+$('#s1').value/100,dis=+$('#s2').value/100,cc=+$('#s3').value;
 $('#v1').textContent=Math.round(red*100)+'%';$('#v2').textContent=Math.round(dis*100)+'%';$('#v3').textContent='$'+cc;
 const saved=ch.length*red,rev=sum(ch,r=>r.monthly)*red*12,cost=saved*avg(g,r=>r.monthly)*dis*12+a.length*cc,net=rev-cost;
 $('#simOut').innerHTML=`<p class="note">${N(ch.length)} of ${N(g.length)} customers in this group churned (${P(rate(g))}).</p><p>Customers saved<br><span class="big">${N(saved)}</span></p><p>Revenue kept per year<br><span class="big">${D(rev)}</span></p><p>Cost of discount + campaign<br><span class="big neg">${D(cost)}</span></p><p>Net benefit per year<br><span class="big ${net<0?'neg':''}">${D(net)}</span></p><p class="note">${net>=0?`Return: $${cost?(rev/cost).toFixed(1):'-'} kept for every $1 spent.`:'This offer costs more than it saves. Try a smaller discount or a narrower group.'} Estimate only: it assumes the offer cuts churn exactly as set.</p>`}
/* ---------- predict one customer ---------- */
const PF=[['tenure','Tenure (months)','range',1,72,8],['monthly','Monthly charges ($)','range',18,120,85],['tickets','Support tickets (6m)','range',0,8,3],['late','Late payments (12m)','range',0,4,1],['logins','App logins (30d)','range',0,40,6],['contract','Contract','sel',['Month-to-month','One year','Two year']],['internet','Internet','sel',['Fiber optic','DSL','No internet']],['pay','Payment','sel',['Electronic check','Credit card','Bank transfer','Mailed check']],['tech','Tech support','sel',['No','Yes']],['paperless','Paperless billing','sel',['Yes','No']]];
$('#pf').innerHTML=PF.map(f=>f[2]==='range'?`<label>${f[1]} <b id="pv-${f[0]}">${f[5]}</b><input id="p-${f[0]}" type="range" min="${f[3]}" max="${f[4]}" value="${f[5]}"></label>`:`<label>${f[1]}<select id="p-${f[0]}">${f[3].map(o=>`<option>${o}</option>`).join('')}</select></label>`).join('');
function pred(){const r={};PF.forEach(f=>{const v=$('#p-'+f[0]).value;r[f[0]]=f[2]==='range'?+v:v;if(f[2]==='range')$('#pv-'+f[0]).textContent=v});
 const x=vec(r),p=score(x),c=FEAT.map((f,j)=>({l:f.label,v:w[j]*x[j]})).sort((a,b)=>b.v-a.v),col=p>=.5?'#fb7185':p>=.3?'#fbbf24':'#34d399',lv=p>=.5?'High risk':p>=.3?'Medium risk':'Low risk';
 $('#pOut').innerHTML=`<svg class="gauge" viewBox="0 0 180 110"><path class="tr" d="M10 95 A80 80 0 0 1 170 95" pathLength="100"/><path class="pv" d="M10 95 A80 80 0 0 1 170 95" pathLength="100" stroke="${col}" stroke-dasharray="${p*100} 100"/><text x="90" y="82" text-anchor="middle" style="font:800 28px Bricolage Grotesque,sans-serif;fill:#f3ecff">${(p*100).toFixed(0)}%</text><text x="90" y="102" text-anchor="middle">${lv}</text></svg><h3>Pushing the risk up</h3><ul class="rs">${c.slice(0,3).filter(o=>o.v>.02).map(o=>`<li>${o.l}</li>`).join('')||'<li>Nothing stands out</li>'}</ul><h3>Keeping this customer safe</h3><ul class="rs">${c.slice(-3).reverse().filter(o=>o.v<-.02).map(o=>`<li>${o.l}</li>`).join('')||'<li>Nothing stands out</li>'}</ul><p class="note">Suggested action: <b>${act({...r,p})}</b></p>`}
/* ---------- wiring ---------- */
function render(){cur=view();overview();insights();segments();survival();risk()}
['#f1','#f2','#f3'].forEach(s=>$(s).onchange=render);$('#reset').onclick=()=>{['#f1','#f2','#f3'].forEach(s=>$(s).value='All');render()};
$('#search').oninput=risk;['#sg','#s1','#s2','#s3'].forEach(s=>$(s).oninput=sim);$$('#pf input,#pf select').forEach(e=>e.oninput=pred);
render();modelView();sim();pred();
$$('section>h2,.card,.k').forEach(e=>e.classList.add('rv'));
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});$$('.rv').forEach(e=>io.observe(e));
const secs=$$('main section'),ln=$$('#links a'),so=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)ln.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-45% 0px -50% 0px'});secs.forEach(s=>so.observe(s));
addEventListener('scroll',()=>{$('#bar').style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')'},{passive:true});
window.__churn={AUC,tp,fp,fn,tn,rate:rate(rows)};
})();

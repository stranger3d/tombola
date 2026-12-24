// Due telefoni giocano una partita. Uso: BASE=url [BROKERS=ws://...] node test/partita.cjs
const {chromium,devices}=require('playwright');
const BASE=process.env.BASE,BROKERS=process.env.BROKERS?.split(',');
const assert=(c,m)=>{if(!c)throw new Error('FALLITO: '+m);console.log('ok:',m)};
(async()=>{
  const b=await chromium.launch(),errors=[];
  const phone=async n=>{
    const c=await b.newContext(devices[n==='B'?'iPhone 13':'Pixel 7']);
    if(BROKERS)await c.addInitScript(x=>{window.TOMBOLA_BROKERS=x},BROKERS);
    const p=await c.newPage();p.on('pageerror',e=>errors.push(n+': '+e.message));p.on('dialog',d=>d.accept());return p;
  };
  const text=(p,s)=>p.locator(s).innerText();
  const until=(p,f,a,m)=>p.waitForFunction(f,a,{timeout:30000}).then(()=>console.log('ok:',m),e=>{throw new Error('FALLITO: '+m)});
  const enter=async(p,n)=>{await until(p,()=>document.getElementById('net').className==='on',null,n+' collegato');await p.fill('#name',n);await p.click('#join button')};
  const turn=(p,m)=>until(p,()=>!document.getElementById('go').disabled,null,m);
  const drawn=(p,n)=>until(p,n=>S.drawn.length===n,n,n+' numeri visibili');
  const A=await phone('A'),B=await phone('B');
  await A.goto(BASE);await A.click('#create');await A.waitForFunction(()=>location.hash.length===8&&document.getElementById('net').className==='on',null,{timeout:30000});
  const url=A.url();
  console.log('server collegati:',await A.waitForTimeout(6000).then(()=>A.evaluate(()=>JSON.stringify(BROKERS.map((u,i)=>[u,links[i].ok])))));
  await enter(A,'Luca');await turn(A,'Luca comincia');await A.click('#go');await drawn(A,1);
  await B.goto(url);await drawn(B,1);await enter(B,'Nonna');
  await until(A,()=>P.length===2,null,'Luca vede Nonna');
  // il turno era tornato a Luca, che giocava solo
  await turn(A,'turno a Luca');assert(await B.locator('#go').isDisabled(),'Nonna aspetta');
  await A.click('#go');await drawn(B,2);await turn(B,'turno a Nonna');assert(await A.locator('#go').isDisabled(),'Luca aspetta');
  await B.click('#go');await drawn(A,3);
  await turn(A,'turno di nuovo a Luca');await B.click('#skip');await turn(B,'Nonna salta il turno di Luca');
  await B.check('#auto');await A.check('#auto');
  for(let i=4;i<=40;i++){const p=i%2?A:B;await turn(p,'turno '+i);await p.click('#go');await drawn(p===A?B:A,i)}
  await until(A,()=>P.every(p=>p.wins.length)&&P.some(p=>p.name==='Nonna'),null,'vincite viste da Luca');
  const wins=p=>p.evaluate(()=>JSON.stringify(P.map(x=>[x.name,[...x.wins].sort()])));
  await A.waitForTimeout(2000);assert(await wins(A)===await wins(B),'stesse vincite su entrambi '+await wins(A));
  if(process.env.SHOT){await A.evaluate(()=>scrollTo(0,0));await A.screenshot({path:process.env.SHOT,fullPage:true})}
  await B.reload();await drawn(B,40);await until(B,()=>P.length===2&&joined(),null,'Nonna ricarica e resta in partita');
  const C=await phone('C');await C.goto(BASE+'#ALTRA'+Math.floor(Math.random()*1e5));await C.waitForTimeout(6000);
  assert(await C.evaluate(()=>S.drawn.length===0&&P.length===0),'un altro codice non vede la partita');
  await A.click('#reset');await A.click('#reset');await drawn(B,0);
  await until(B,()=>P.every(p=>!p.wins.length)&&S.marks.every(m=>!m.length),null,'nuova partita azzera tutto');
  // numero non estratto: niente vincita
  await A.uncheck('#auto');await A.evaluate(()=>S.cards[0][0].filter(Boolean).forEach(n=>mark(0,n)));
  assert(await A.evaluate(()=>!Object.keys(S.won[0]).length),'i numeri non estratti non fanno vincere');
  await B.click('#leave');await until(A,()=>P.length===1,null,'Nonna esce');
  await B.goto(BASE);await B.click('#back');await until(B,u=>location.href===u,url,'si torna all\'ultima partita');
  const s=await A.context().newCDPSession(A);
  const e=(await s.send('Page.getInstallabilityErrors')).installabilityErrors.map(x=>x.errorId).filter(x=>x!=='in-incognito');
  const m=await s.send('Page.getAppManifest');
  assert(m.url&&!m.errors.length&&!e.length,'app installabile '+e);
  assert(await B.locator('link[rel=manifest]').count()===0,'su iPhone resta il link della partita');
  assert(!errors.length,'nessun errore '+errors.join('; '));
  await b.close();
})().catch(e=>{console.error(e.message);process.exit(1)});

"use strict";
const $ = id => document.getElementById(id);
const esc = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const prompts = [
  ["alibi","Alibi","Where were you at the time?"],
  ["kit","Equipment","Which badge and glove did you wear?"],
  ["conflict","Dispute","What was your dispute with the victim?"]
];
let game, who=0, busy=false, cloud=false, notice, listening;
const pop=$("popup");
function say(t){
  clearTimeout(notice);
  $("status").textContent=t;
  notice=setTimeout(()=>{$("status").textContent="";},3500);
}
function modal(title,body){
  pop.innerHTML='<div class="bar"><h2 id="heading">'+esc(title)+'</h2><button id="cancel" aria-label="Close">×</button></div>'+body;
  $("cancel").onclick=()=>pop.close();
  pop.showModal();
}
function face(i){
  const hair=["M14 71Q5 54 13 25Q15 4 37 6Q63 4 65 39L64 78L54 73L47 31Q34 35 23 23L21 65Z",
    "M16 44L10 24L15 21L11 16L22 14L25 6L35 8L53 4L51 10Q69 12 55 41L49 23L23 28Z",
    "M9 74Q0 9 35 9Q65 2 65 75L56 73L51 33L38 23L22 34L21 68Z"][i];
  return '<svg class="face" aria-hidden="true" viewBox="0 0 72 82"><rect width="72" height="82" fill="'+["#d99566","#85a89e","#a6a1bd"][i]+'"/>'+
  '<circle cx="36" cy="36" r="29" fill="#fff" opacity=".2"/><path fill="#172430" d="'+hair+'"/>'+
  '<path fill="#bb7554" d="M28 43H44V68H28Z"/><path fill="'+["#254758","#752e27","#24433c"][i]+'" d="M2 82Q6 64 27 59L36 66L45 59Q66 62 70 82"/>'+
  '<path fill="'+["#e6a379","#c4855c","#efbc92"][i]+'" d="M18 28L34 19L54 27L52 45Q37 72 20 45Z"/>'+
  '<path fill="#172430" d="'+hair+'"/><path d="M23 34l8-1m9 0 8 1m-22 4h3m13 0h3m-14 11q5 2 10 0" fill="none" stroke="#432d25" stroke-width="2"/>'+
  (i===1?'<path fill="#352826" d="M19 40L29 51H43L53 40Q51 59 36 60Q20 59 19 40"/>':'')+
  (i===2?'<g stroke="#162c34" stroke-width="2" fill="none"><circle cx="27" cy="38" r="7"/><circle cx="45" cy="38" r="7"/><path d="M34 38h4"/></g>':'')+'</svg>';
}
function noteKey(){return "alibi-"+game.seed;}
function report(){
  const f=game.final;
  const lines=["ALIBI LAB / CASE "+game.seed,game.title,game.intro,game.time+" • "+game.room,
    "Accused: "+f.accused,"Verdict: "+(f.correct?"Correct":"Incorrect"),"Score: "+f.score+"/100",
    f.reason,"","PINNED EXHIBITS",...game.pins.map(id=>game.evidence[id].body),"","INTERVIEWS"];
  for(const p of game.people){
    lines.push(p.name);
    for(const t of p.turns) lines.push("Q: "+t.question,t.source+": "+t.lead,"Statement: "+t.fact);
  }
  lines.push("","NOTES",$("notes").value);
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/plain"}));
  a.download="alibi-"+game.seed+".txt"; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function act(op,extra={}){
  if(busy)return;
  busy=true;
  const send=$("send");
  if(send){send.disabled=true;send.textContent="…";}
  try{
    const r=await fetch("/act",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({op,who,cloud,...extra})});
    const data=await r.json();
    if(!r.ok)throw Error(data.error);
    const count=game.evidence.filter(e=>e.open).length;
    game=data;
    if(op==="new"){who=0;localStorage.removeItem(noteKey());$("status").textContent="";}
    render();
    if(game.evidence.filter(e=>e.open).length>count)say("New evidence available on the board.");
    if(["new","close"].includes(op))window.scrollTo(0,0);
  }catch(err){say(err.message);}
  finally{busy=false;if(send){send.disabled=false;send.textContent="Ask";}}
}
function viewFile(i){
  const e=game.evidence[i], pinned=game.pins.includes(i);
  modal(e.title,'<span class="k">Exhibit 0'+(i+1)+' / '+e.kind+'</span><p>'+esc(e.body||e.hint)+'</p>'+
   (e.open&&!game.final?'<button id="pin" class="dark full">'+(pinned?'Unpin exhibit':'Pin exhibit')+'</button>':''));
  if($("pin"))$("pin").onclick=()=>{pop.close();act("pin",{cards:i});};
}
function review(){
  const ok=game.pins.length===2&&game.evidence[0].open&&game.evidence[1].open;
  const rows=game.people.map(p=>'<tr><td>'+p.name+'</td><td>'+(p.color||"—")+'</td><td>'+(p.shape||"—")+'</td></tr>').join("");
  modal("Compare evidence",'<table><thead><tr><th>Suspect</th><th>Badge</th><th>Glove</th></tr></thead><tbody>'+rows+
    '</tbody></table><p class="k">Pinned exhibits</p>'+game.pins.map(i=>'<p>'+esc(game.evidence[i].body)+'</p>').join("")+
    (!ok?'<p>Collect two alibis, ask everyone about equipment and pin two exhibits before filing.</p>':
    '<label>Who entered the room?<select id="choice"><option value="">Choose a suspect</option>'+
    game.people.map((p,i)=>'<option value="'+i+'">'+p.name+'</option>').join("")+
    '</select></label><p class="desc">Filing closes this case. For full marks, investigate all disputes and challenge the false alibi first.</p><button class="primary full" disabled id="submit">File final accusation</button>'));
  if(ok){
    $("choice").onchange=()=>{$("submit").disabled=$("choice").value==="";};
    $("submit").onclick=()=>{const id=Number($("choice").value);pop.close();act("close",{who:id});};
  }
}
const recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
function dictate(){
  if(!recognition)return;
  if(listening){listening.stop();return;}
  const mic=new recognition(), input=$("query");
  mic.lang="en-IN";listening=mic;$("mic").textContent="Stop";
  mic.onresult=e=>{input.value=e.results[0][0].transcript.slice(0,300);input.focus();};
  mic.onerror=()=>say("Dictation unavailable. Type a question instead.");
  mic.onend=()=>{listening=null;if($("mic"))$("mic").textContent="Mic";};
  mic.start();
}
function render(){
  const g=game, p=g.people[who], f=g.final, last=p.turns.at(-1);
  const opened=g.evidence.filter(e=>e.open).length;
  $("mode").textContent=cloud?"● Gemini":"● Local model";
  $("desk").innerHTML=
  '<section class="hero"><div class="k">Case '+g.seed+' &nbsp; / &nbsp; '+(f?"Closed":"Investigation open")+'</div><h1>'+g.title+'</h1><p>'+g.intro+
  '</p><div class="row"><strong class="gold">'+g.time+'</strong><span>'+g.room+'</span><span>Victim · '+g.victim+'</span></div></section>'+
  (f?'<section class="panel summary"><div class="bar"><h2>'+(f.correct?"Case solved":"Wrong suspect")+' · '+f.answer+'</h2><div class="score">'+f.score+'/100</div></div><p>You accused '+f.accused+'. '+f.reason+'</p><p class="k">Verdict '+f.points[0]+'/50 · Exhibits '+f.points[1]+'/30 · Disputes '+f.points[2]+'/10 · Challenge '+f.points[3]+'/10</p><button id="export" class="dark">Download case report</button></section>':'')+
  '<div class="grid"><aside class="panel"><div class="k">01 &nbsp; / &nbsp; Suspects</div><div class="people first">'+
  g.people.map((s,i)=>'<button data-who="'+i+'" aria-pressed="'+(i===who)+'" class="person '+(i===who?"active":"")+'">'+face(i)+'<span><b>'+s.name+'</b><small>'+s.role+'</small></span></button>').join("")+
  '</div><div class="notes first"><label for="notes" class="k">Field notes</label><textarea id="notes" placeholder="Record a lead…" maxlength="4000"></textarea></div></aside>'+
  '<section class="panel"><div class="bar"><div class="k">02 &nbsp; / &nbsp; Interview</div><span class="tag">'+p.turns.length+' replies</span></div><h2 class="first">'+p.name+'</h2>'+
  '<div id="chat" class="chat" role="log" aria-label="Interview history">'+
  (p.turns.length?p.turns.map((t,i)=>'<p class="question">'+esc(t.question)+'</p><span class="stamp">'+esc(t.label)+' / '+esc(t.source)+'</span>'+
  ('speechSynthesis' in window?'<button class="listen" data-speak="'+i+'">Listen</button>':'')+
  '<p class="answer"><em>'+esc(t.lead)+'</em> '+esc(t.fact)+'</p>').join(""):
  '<div class="empty">'+face(who)+'<p>“'+["I keep a precise record. Ask away.","Can we make this quick?","I have a shift to finish."][who]+'”</p><span class="muted">Start with an alibi, then check the equipment.</span></div>')+'</div>'+
  (f?"":'<div class="chips">'+prompts.map(([key,name],i)=>'<button data-ask="'+i+'" class="'+(p.topics.includes(key)?"selected":"")+'">'+(p.topics.includes(key)?"✓ ":"")+name+'</button>').join("")+
  (last?.followup?'<button id="follow">'+esc(last.followup)+'</button>':'')+'</div>'+
  '<form id="ask" class="row"><input maxlength="300" required id="query" aria-label="Question" placeholder="Ask '+p.name.split(" ")[0]+' a question…">'+(recognition?'<button type="button" id="mic" title="Your browser may process speech online">Mic</button>':'')+
  '<button class="dark" id="send">Ask</button></form><button class="full" id="challenge">Challenge alibi with pinned exhibits</button>')+'</section>'+
  '<aside class="panel board"><div class="bar"><div class="k">03 &nbsp; / &nbsp; Evidence</div><span class="tag">'+opened+'/5 open</span></div><p class="desc">Read the records. Pin two exhibits to support your accusation.</p>'+
  g.evidence.map(e=>'<button data-file="'+e.id+'" class="file '+(g.pins.includes(e.id)?"pinned":e.open?"":"lock")+'"><span class="row"><span class="stamp">0'+(e.id+1)+'</span><b>'+e.title+'</b><span class="tag">'+(g.pins.includes(e.id)?"Pinned":e.open?"Open":"Locked")+'</span></span>'+
  (!e.open?'<small>'+e.hint+'</small>':'')+'</button>').join("")+
  (f?"":'<button id="review" class="primary full">Review &amp; accuse &nbsp; · &nbsp; '+g.pins.length+'/2</button>')+'</aside></div>';
  $("notes").value=localStorage.getItem(noteKey())||"";
  $("notes").oninput=()=>localStorage.setItem(noteKey(),$("notes").value);
  $("chat").scrollTop=$("chat").scrollHeight;
  document.querySelectorAll("[data-who]").forEach(b=>b.onclick=()=>{if(!busy){who=Number(b.dataset.who);render();}});
  document.querySelectorAll("[data-file]").forEach(b=>b.onclick=()=>viewFile(Number(b.dataset.file)));
  document.querySelectorAll("[data-speak]").forEach(b=>b.onclick=()=>{
    const t=p.turns[b.dataset.speak];speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(t.lead+" "+t.fact));
  });
  if(f){$("export").onclick=report;return;}
  const ask=q=>act("ask",{question:q});
  document.querySelectorAll("[data-ask]").forEach(b=>b.onclick=()=>ask(prompts[b.dataset.ask][2]));
  if($("follow"))$("follow").onclick=()=>ask(last.followup);
  $("ask").onsubmit=e=>{e.preventDefault();ask($("query").value);};
  if($("mic"))$("mic").onclick=()=>modalMic();
  $("review").onclick=review;
  $("challenge").onclick=()=>act("challenge");
}
function modalMic(){
  if(listening||sessionStorage.getItem("micInfo"))return dictate();
  modal("Dictate a question","<p>Your browser may send audio to a speech service. You can edit the transcript before asking.</p><button class='dark' id='record'>Start dictation</button>");
  $("record").onclick=()=>{sessionStorage.setItem("micInfo","yes");pop.close();dictate();};
}
$("mode").onclick=()=>{
  if(!game||busy)return;
  modal("Dialogue engine",'<p>Local mode samples a word trigram model from the bundled dialogue. Each reply ends with a fixed case statement.</p><p>'+
  (game.cloud?'Gemini sends your question, the prior topic, fictional voice and statement to Google for a reaction and a follow-up. The local model handles failures.':'Set GEMINI_API_KEY before starting the server to enable optional cloud dialogue.')+'</p>'+
  (game.cloud?'<button id="switch" class="dark">Use '+(cloud?"local model":"Gemini")+'</button>':''));
  if($("switch"))$("switch").onclick=()=>{cloud=!cloud;pop.close();render();};
};
$("new").onclick=()=>{
  if(!game||busy)return;
  modal("Start a new case",'<form id="start"><p>This resets the current investigation. Enter a case number to replay it or leave blank for a random mystery.</p><label>Case number<input id="seed" type="number" min="1000" max="9999" placeholder="1000 – 9999"></label><button class="primary full">Start investigation</button></form>');
  $("start").onsubmit=e=>{e.preventDefault();const n=$("seed").value;pop.close();act("new",{seed:n?Number(n):null});};
};
fetch("/state").then(r=>r.json()).then(data=>{game=data;render();}).catch(()=>say("Unable to load. Check the local Python server and refresh."));

const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
let todayQuestion = null;
const participantKey = "otazka-dne-participant";
let participantId = localStorage.getItem(participantKey);
if (!participantId) { participantId = crypto.randomUUID(); localStorage.setItem(participantKey, participantId); }
const dateFmt = value => new Date(value+"T12:00:00").toLocaleDateString("cs-CZ",{day:"numeric",month:"long",year:"numeric"});
function message(text){$("message").textContent=text;}
function showAnswers(rows){
  $("answer-list").innerHTML="";
  if(!rows.length){$("answer-list").innerHTML='<p class="muted">Zatím tu nikdo další neodpověděl. Buď první, kdo někoho inspiruje! ♡</p>';return;}
  rows.forEach(row=>{const el=document.createElement("article");el.className="answer-item";const name=document.createElement("strong");name.textContent=row.nickname;const p=document.createElement("p");p.textContent=row.answer;el.append(name,p);$("answer-list").append(el);});
}
async function loadToday(){
  const {data,error}=await client.rpc("get_current_question");
  if(error){$("question-text").textContent="Web ještě není propojený s databází.";message("Je potřeba dokončit nastavení podle návodu v README.");return;}
  todayQuestion=data?.[0];
  if(!todayQuestion){$("question-text").textContent="Dnešní otázka se teprve chystá. ♡";$("answer-area").classList.add("hidden");return;}
  $("question-text").textContent=todayQuestion.question;
  $("question-date").textContent=dateFmt(todayQuestion.question_date).toUpperCase();
  const {data:own,error:ownError}=await client.rpc("my_answer_status",{p_question_id:todayQuestion.id,p_participant_id:participantId});
  if(ownError){message("Nepodařilo se ověřit tvoji odpověď.");return;}
  if(own?.length){$("answer-area").classList.add("hidden");$("results").classList.remove("hidden");showAnswers(own[0].answers||[]);}
}
$("submit").addEventListener("click",async()=>{
  const nickname=$("nickname").value.trim(), answer=$("answer").value.trim();
  if(!nickname||!answer){message("Vyplň prosím přezdívku i odpověď. ♡");return;}
  $("submit").disabled=true;message("Odesílám…");
  const {error}=await client.rpc("submit_daily_answer",{p_question_id:todayQuestion.id,p_participant_id:participantId,p_nickname:nickname,p_answer:answer});
  $("submit").disabled=false;
  if(error){message(error.message.includes("duplicate")?"Na dnešní otázku už máš odpovězeno.":"Odpověď se nepodařilo uložit. Zkus to prosím znovu.");return;}
  $("answer-area").classList.add("hidden");$("results").classList.remove("hidden");message("");
  const {data}=await client.rpc("my_answer_status",{p_question_id:todayQuestion.id,p_participant_id:participantId});showAnswers(data?.[0]?.answers||[]);
});
async function loadArchive(){
  const {data,error}=await client.rpc("get_question_archive");
  const root=$("archive-list");root.innerHTML="";
  if(error){root.innerHTML='<p class="muted">Archiv se nepodařilo načíst.</p>';return;}
  if(!data?.length){root.innerHTML='<p class="muted">Zatím tu nejsou žádné starší otázky. Brzy přibudou! ♡</p>';return;}
  data.forEach(item=>{const row=document.createElement("div");row.className="archive-row";const date=document.createElement("span");date.className="archive-date";date.textContent=dateFmt(item.question_date);const q=document.createElement("span");q.className="archive-question";q.textContent=item.question;const count=document.createElement("span");count.className="archive-count";count.textContent=item.answer_count+" odpovědí";row.append(date,q,count);row.style.cursor="pointer";const detail=document.createElement("div");detail.className="archive-detail hidden";(item.answers||[]).forEach(a=>{const line=document.createElement("p");line.innerHTML="";const who=document.createElement("strong");who.textContent=a.nickname+": ";line.append(who,document.createTextNode(a.answer));detail.append(line);});row.addEventListener("click",()=>detail.classList.toggle("hidden"));root.append(row,detail);});
}
if(window.SUPABASE_URL && window.SUPABASE_ANON_KEY && !window.SUPABASE_URL.includes("TVUJ-PROJEKT")){loadToday();loadArchive();}else{ $("question-text").textContent="Tvoje každodenní otázka začíná tady. ♡";message("Nejdřív doplň připojení k Supabase podle README.");$("archive-list").innerHTML='<p class="muted">Po propojení databáze se tu objeví archiv.</p>'; }
"use strict";
const $ = id => document.getElementById(id);
const digits = n => String(n).replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[d]);
const blank = () => ({page:0,earned:[],read:[],started:false});
let state = blank();
try { const s=JSON.parse(localStorage.getItem("zineb-story-v1")); if(s&&Number.isInteger(s.page)&&s.page>=0&&s.page<STORY.length&&Array.isArray(s.earned)&&Array.isArray(s.read)) state={...blank(),...s,earned:[...new Set(s.earned.filter(n=>Number.isInteger(n)&&n>=0&&n<STORY.length))],read:[...new Set(s.read.filter(n=>Number.isInteger(n)&&n>=0&&n<STORY.length))]}; } catch {}
let wordMode=false, bigFont=false, speechToken=0, activeView="home";
const supportsSpeech = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
function save(){try{localStorage.setItem("zineb-story-v1",JSON.stringify(state))}catch{}}
function stopSpeech(){speechToken++;if(supportsSpeech) window.speechSynthesis.cancel();$("listenBtn").classList.remove("playing");$("listenBtn").textContent="🔊 اِسْتَمِعِي";}
function speechStatus(text){$("audioStatus").textContent=text;}
function speak(text,whole=false){
  stopSpeech();speechStatus("");
  if(!supportsSpeech){speechStatus("الصَّوْتُ غَيْرُ مُتَاحٍ هُنَا. اِقْرَئِي مَعَ أُمِّكِ.");return;}
  const voices=window.speechSynthesis.getVoices();
  const voice=voices.find(v=>v.lang.toLowerCase()==="ar-tn")||voices.find(v=>v.lang.toLowerCase().startsWith("ar"));
  if(!voice){speechStatus("لَا يُوجَدُ صَوْتٌ عَرَبِيٌّ مُتَاحٌ. اِقْرَئِي مَعَ أُمِّكِ.");return;}
  const token=++speechToken;
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang=voice.lang;utterance.voice=voice;utterance.rate=Number($("speed").value);
  if(whole){$("listenBtn").textContent="⏹ أَوْقِفِي الصَّوْتَ";$("listenBtn").classList.add("playing");}
  utterance.onend=()=>{if(token===speechToken)stopSpeech();};
  utterance.onerror=e=>{if(token===speechToken){stopSpeech();if(e.error!=="interrupted"&&e.error!=="canceled")speechStatus("تَعَذَّرَ تَشْغِيلُ الصَّوْتِ. حَاوِلِي مَرَّةً أُخْرَى.");}};
  window.speechSynthesis.speak(utterance);
}
function refreshProgress(){
  const n=state.earned.length;$("stars").textContent="⭐ "+digits(n)+" / "+digits(STORY.length);
  $("bar").style.width=(n/STORY.length*100)+"%";$("bar").parentElement.setAttribute("aria-valuenow",n);
  $("chapters").replaceChildren();
  STORY.forEach((s,i)=>{const b=document.createElement("button");b.type="button";b.className="chapter"+(i===state.page?" active":"")+(state.earned.includes(i)?" earned":"");b.textContent=state.earned.includes(i)?"★":digits(i+1);b.setAttribute("aria-label",digits(i+1)+" — "+s.title);if(i===state.page)b.setAttribute("aria-current","step");b.onclick=()=>openPage(i);$("chapters").append(b);});
}
function renderText(){
  $("text").replaceChildren();
  STORY[state.page].lines.forEach(line=>{let p=document.createElement("p");if(wordMode){line.split(/\s+/).forEach((word,i)=>{if(i)p.append(" ");const b=document.createElement("button");b.type="button";b.className="word";b.textContent=word;b.onclick=()=>{document.querySelectorAll(".word.selected").forEach(n=>n.classList.remove("selected"));b.classList.add("selected");speak(word);};p.append(b);});}else{p.textContent=line;} $("text").append(p);});
  $("text").classList.toggle("large",bigFont);
  $("wordMode").setAttribute("aria-pressed",wordMode);$("fontBtn").setAttribute("aria-pressed",bigFont);
}
function setView(view){
  activeView=view;["home","reader","finish"].forEach(id=>$(id).classList.toggle("hidden",id!==view));$("restartBtn").classList.toggle("hidden",view==="home");
  $("homeBtn").classList.toggle("hidden",view==="home");stopSpeech();speechStatus("");
}
function openPage(i,scroll=true){
  if(i<0||i>=STORY.length)return;
  state.page=i;state.started=true;save();setView("reader");
  const s=STORY[i];$("pageLabel").textContent="الْمَشْهَدُ "+digits(i+1)+" مِنْ "+digits(STORY.length);$("sceneTitle").textContent=s.title;
  $("sceneArt").style.backgroundImage="url('assets/scene-"+(i+1)+".webp')";$("sceneArt").setAttribute("aria-label",s.caption);$("artCaption").textContent=s.caption;
  renderText();refreshProgress();
  const read=state.read.includes(i);$("readDone").classList.toggle("done",read);$("readDone").textContent=read?"✓ أَحْسَنْتِ! قَرَأْتِ الْمَشْهَدَ":"✓ قَرَأْتُ بِصَوْتٍ عَالٍ";
  $("wordList").replaceChildren();s.words.forEach(w=>{const b=document.createElement("button");b.type="button";b.textContent=w;b.onclick=()=>speak(w);$("wordList").append(b);});
  $("question").textContent=s.question;$("answers").replaceChildren();$("feedback").textContent="";$("feedback").className="feedback";
  s.answers.forEach((a,j)=>{const b=document.createElement("button");b.type="button";b.textContent=a;if(state.earned.includes(i)){b.disabled=true;if(j===s.correct)b.classList.add("correct");}b.onclick=()=>answer(i,j,b);$("answers").append(b);});
  if(state.earned.includes(i)){ $("feedback").textContent="رَائِعٌ! حَصَلْتِ عَلَى نَجْمَةٍ. ⭐";$("feedback").classList.add("good"); }
  $("prevBtn").disabled=i===0;$("nextBtn").textContent=i===STORY.length-1?"شَهَادَتِي 🏆":"التَّالِي ←";
  if(scroll){window.scrollTo({top:0,behavior:"instant"});$("sceneTitle").focus({preventScroll:true});}
}
function answer(i,j,b){
  if(i!==state.page||state.earned.includes(i))return;
  $("answers").querySelectorAll("button").forEach(x=>x.classList.remove("wrong"));
  if(j===STORY[i].correct){state.earned.push(i);save();b.classList.add("correct");$("answers").querySelectorAll("button").forEach(x=>x.disabled=true);$("feedback").textContent="أَحْسَنْتِ يَا زَيْنَبُ! نَجْمَةٌ جَدِيدَةٌ ⭐";$("feedback").className="feedback good";refreshProgress();}
  else{b.classList.add("wrong");$("feedback").textContent="حَاوِلِي مَرَّةً أُخْرَى، أَنْتِ تَسْتَطِيعِينَ! 🌷";$("feedback").className="feedback retry";}
}
function home(){setView("home");$("resumeBtn").classList.toggle("hidden",!state.started);window.scrollTo(0,0);}
function finish(){setView("finish");$("finalStars").textContent="★".repeat(state.earned.length)+"☆".repeat(STORY.length-state.earned.length);$("finalStars").style.color="#c78924";$("finalMessage").textContent="جَمَعْتِ "+digits(state.earned.length)+" مِنْ "+digits(STORY.length)+" نُجُومٍ، وَقَرَأْتِ "+digits(state.read.length)+" مِنْ "+digits(STORY.length)+" مَشَاهِدَ. "+(state.earned.length===8?"أَنْتِ بَطَلَةُ الْقِرَاءَةِ!":"وَاصِلِي التَّدَرُّبَ يَا بَطَلَتِي!");window.scrollTo(0,0);}
function askReset(){if(typeof $("confirmDialog").showModal==="function")$("confirmDialog").showModal();else if(confirm("هَلْ نَبْدَأُ مِنْ جَدِيدٍ؟"))reset();}
function reset(){state=blank();save();openPage(0);}
$("startBtn").onclick=()=>state.started?askReset():openPage(0);
$("resumeBtn").onclick=()=>openPage(state.page);
$("homeBtn").onclick=home;$("restartBtn").onclick=askReset;
$("cancelReset").onclick=()=>$("confirmDialog").close();
$("confirmReset").onclick=()=>{$("confirmDialog").close();reset();};
$("prevBtn").onclick=()=>openPage(state.page-1);$("nextBtn").onclick=()=>state.page===STORY.length-1?finish():openPage(state.page+1);
$("listenBtn").onclick=()=>{$("listenBtn").classList.contains("playing")?stopSpeech():speak(STORY[state.page].lines.join(" "),true);};
$("wordMode").onclick=()=>{wordMode=!wordMode;stopSpeech();renderText();};$("fontBtn").onclick=()=>{bigFont=!bigFont;renderText();};
$("readDone").onclick=()=>{if(!state.read.includes(state.page)){state.read.push(state.page);save();}$("readDone").classList.add("done");$("readDone").textContent="✓ أَحْسَنْتِ! قَرَأْتِ الْمَشْهَدَ";};
$("printBtn").onclick=()=>window.print();$("reviewBtn").onclick=()=>openPage(0);$("againBtn").onclick=askReset;
window.addEventListener("pagehide",stopSpeech);
if(supportsSpeech)window.speechSynthesis.getVoices();
home();

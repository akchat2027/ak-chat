const chat=document.querySelector('#chat'),form=document.querySelector('#composer'),input=document.querySelector('#message'),file=document.querySelector('#image'),preview=document.querySelector('#preview');
function add(text,who='assistant'){const row=document.createElement('div');row.className='msg '+who;if(who==='assistant'){const av=document.createElement('div');av.className='avatar';av.textContent='AK';row.append(av)}const b=document.createElement('div');b.className='bubble';b.textContent=text;row.append(b);chat.append(row);row.scrollIntoView({behavior:'smooth',block:'end'});save()}
function save(){localStorage.setItem('akchat-history',chat.innerHTML)}
function load(){const h=localStorage.getItem('akchat-history');if(h)chat.innerHTML=h}
load();
form.addEventListener('submit',async e=>{e.preventDefault();const q=input.value.trim();if(!q)return;const welcome=chat.querySelector('.welcome');if(welcome)welcome.remove();add(q,'user');input.value='';add('This starter app is ready for AI connection. To enable real ChatGPT-style answers, connect a secure backend at /api/chat. Never put an AI API key inside this app.','assistant')});
document.querySelectorAll('.chips button').forEach(b=>b.onclick=()=>{input.value=b.textContent;input.focus()});
document.querySelector('#clear').onclick=()=>{localStorage.removeItem('akchat-history');chat.innerHTML='<section class="welcome"><div class="orb">AK</div><h1>Hey! I\'m AK Chat.</h1><p>Ask me anything. Let\'s figure it out together.</p></section>'});
file.onchange=()=>{preview.innerHTML='';const f=file.files[0];if(f){const img=document.createElement('img');img.src=URL.createObjectURL(f);preview.append(img)}};
document.querySelector('#mic').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){alert('Voice input is not supported in this browser. Try Chrome.');return}const r=new SR();r.lang='ta-IN';r.onresult=e=>{input.value=e.results[0][0].transcript};r.start()};
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js'));

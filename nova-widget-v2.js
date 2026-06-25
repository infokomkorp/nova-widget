(function(){
'use strict';
const scriptTag=document.currentScript;
const PROXY_URL=scriptTag&&scriptTag.dataset&&scriptTag.dataset.proxy?scriptTag.dataset.proxy:'/nova-proxy.php';
const WELCOME_MSG='Pozdrav! Ja sam NOVA, vasa AI asistentica za programe KORP, Obrt, Kasa, Place i ostale Infokomove programe.\n\nKako vam mogu pomoci danas?';
let chatHistory=[];
let isThinking=false;
let isFullscreen=false;

function mdToHTML(t){
return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
.replace(/\*(.+?)\*/g,'<em>$1</em>')
.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
.replace(/(^|[\s])(https?:\/\/[^\s<]+)/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>')
.replace(/^#{1,3} (.+)$/gm,'<strong>$1</strong>')
.replace(/^- (.+)$/gm,'<li>$1</li>')
.replace(/^\d+\. (.+)$/gm,'<li>$1</li>')
.replace(/\n\n/g,'</p><p>')
.replace(/\n/g,'<br>');
}

function scrollBottom(){var el=document.getElementById('nova-messages');if(el)el.scrollTop=el.scrollHeight;}

function renderMsg(role,text){
var wrap=document.getElementById('nova-messages');
var d=document.createElement('div');
d.className='nova-msg nova-'+(role==='user'?'user':'bot');
var b=document.createElement('div');
b.className='nova-msg-bubble';
if(role==='user'){b.textContent=text;}
else{b.innerHTML='<p>'+mdToHTML(text)+'</p>';}
d.appendChild(b);wrap.appendChild(d);scrollBottom();
}

function showTyping(){
var wrap=document.getElementById('nova-messages');
var d=document.createElement('div');
d.className='nova-msg nova-bot';d.id='nova-ti';
d.innerHTML='<div class="nova-typing"><span></span><span></span><span></span></div>';
wrap.appendChild(d);scrollBottom();
}

function hideTyping(){var el=document.getElementById('nova-ti');if(el)el.parentNode.removeChild(el);}

function sendMessage(){
if(isThinking)return;
var input=document.getElementById('nova-input');
var btn=document.getElementById('nova-send');
var text=input.value.trim();
if(!text)return;
renderMsg('user',text);
input.value='';input.style.height='auto';
btn.disabled=true;isThinking=true;
chatHistory.push({role:'user',content:text});
showTyping();
fetch(PROXY_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:chatHistory})})
.then(function(r){return r.json();})
.then(function(data){
hideTyping();
if(data.error){renderMsg('assistant','Greska: '+data.error);}
else{renderMsg('assistant',data.reply);chatHistory.push({role:'assistant',content:data.reply});}
isThinking=false;btn.disabled=!input.value.trim();input.focus();
})
.catch(function(){
hideTyping();
renderMsg('assistant','Greska pri spajanju. Provjerite internet vezu i pokusajte ponovo.');
isThinking=false;btn.disabled=false;input.focus();
});
}

function toggleFullscreen(){
isFullscreen=!isFullscreen;
var win=document.getElementById('nova-window');
var btn=document.getElementById('nova-fs-btn');
if(isFullscreen){
win.className=win.className+' nova-fullscreen';
btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z"/></svg>';
btn.title='Smanji';
}else{
win.className=win.className.replace(' nova-fullscreen','');
btn.innerHTML='<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>';
btn.title='Cijeli ekran';
}
scrollBottom();
}

function toggleChat(){
var bubble=document.getElementById('nova-bubble');
var win=document.getElementById('nova-window');
var isOpen=win.className.indexOf('nova-visible')!==-1;
if(isOpen){
win.className=win.className.replace(' nova-visible','').replace(' nova-fullscreen','');
bubble.className=bubble.className.replace(' nova-open','');
bubble.setAttribute('aria-expanded','false');
isFullscreen=false;
}else{
win.className+=' nova-visible';
bubble.className+=' nova-open';
bubble.setAttribute('aria-expanded','true');
var dot=bubble.querySelector('.nova-dot');
if(dot)dot.parentNode.removeChild(dot);
setTimeout(function(){var inp=document.getElementById('nova-input');if(inp)inp.focus();},250);
}
}

function init(){
var link=document.createElement('link');
link.rel='stylesheet';
var src=scriptTag?scriptTag.src:'';
link.href=src?src.replace('.js','.css'):'nova-widget.css';
document.head.appendChild(link);

var wrapper=document.createElement('div');
wrapper.id='nova-widget';
wrapper.innerHTML=
'<div id="nova-window" role="dialog" aria-modal="true">'+
'<div id="nova-header">'+
'<div id="nova-avatar">&#129302;</div>'+
'<div id="nova-header-text"><h3>NOVA</h3><p>AI asistentica &middot; Infokom</p></div>'+
'<div id="nova-header-actions">'+
'<button id="nova-fs-btn" title="Cijeli ekran" aria-label="Cijeli ekran">'+
'<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>'+
'</button>'+
'<div id="nova-status-dot" title="Online"></div>'+
'</div>'+
'</div>'+
'<div id="nova-messages" role="log" aria-live="polite"></div>'+
'<div id="nova-input-area">'+
'<textarea id="nova-input" placeholder="Postavite pitanje o programu..." rows="1" maxlength="1000"></textarea>'+
'<button id="nova-send" disabled>'+
'<svg viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>'+
'</button>'+
'</div>'+
'<div id="nova-footer">Pokrece Anthropic Claude &middot; <a href="https://www.korp.hr" target="_blank">korp.hr</a></div>'+
'</div>'+
'<button id="nova-bubble" aria-label="Otvori NOVA chat" aria-expanded="false">'+
'<svg class="nova-icon-chat" viewBox="0 0 24 24"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>'+
'<svg class="nova-icon-close" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'+
'<span class="nova-dot"></span>'+
'</button>';
document.body.appendChild(wrapper);

renderMsg('assistant',WELCOME_MSG);
document.getElementById('nova-bubble').addEventListener('click',toggleChat);
document.getElementById('nova-fs-btn').addEventListener('click',toggleFullscreen);

var input=document.getElementById('nova-input');
var btn=document.getElementById('nova-send');
input.addEventListener('input',function(){this.style.height='auto';this.style.height=Math.min(this.scrollHeight,110)+'px';btn.disabled=!this.value.trim()||isThinking;});
input.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();if(!btn.disabled)sendMessage();}});
btn.addEventListener('click',sendMessage);
document.addEventListener('keydown',function(e){if(e.key==='Escape'){var w=document.getElementById('nova-window');if(w&&w.className.indexOf('nova-visible')!==-1)toggleChat();}});
}

if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init);}else{init();}
})();

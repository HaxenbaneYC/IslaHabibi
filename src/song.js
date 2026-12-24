// ---- our song ----
// The two files in docs/intro/song-*.bin are locked (AES-GCM). The key is never in this project: it comes with the gift link (?gift=…) and stays on the phone.
// 1 opens the film, 2 is the same tune without the voice, for inside the app.
var Song=(function(){
  var APP=.2,LOOP=[.15,160.92];                     // how loud inside the app · where the tune loops: its ends overlap, so nobody hears the join
  var C=null,out=null,cur=null,raw={},want=0,level=1,off=LS.mute===true;
  var key=(function(){var m=/[?&]gift=([\w-]{43})/.exec(location.search),k=m?m[1]:window.__gift||LS.gift||'';if(k&&LS.gift!==k){LS.gift=k;lsSave()}return k})();
  function bytes(s){var b=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
  // opens any file of ours that is locked with the gift key: the songs and Youssef's video
  function unlock(u){return Promise.all([fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}),crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['decrypt'])])
    .then(function(a){return crypto.subtle.decrypt({name:'AES-GCM',iv:a[0].slice(0,12)},a[1],a[0].slice(12))})}
  function load(n){return raw[n]||(raw[n]=unlock('intro/song-'+n+'.bin').catch(function(e){delete raw[n];throw e}))}
  function able(){return !!(key&&window.crypto&&crypto.subtle&&(window.AudioContext||window.webkitAudioContext))}
  function ready(){                                    // only from a tap: that is when an iPhone allows sound
    if(!C){C=new (window.AudioContext||window.webkitAudioContext)();out=C.createGain();out.connect(C.destination)}
    if(C.state!=='running'&&C.resume)C.resume().catch(function(){});
  }
  function session(t){try{navigator.audioSession.type=t}catch(e){}}
  function fade(g,v,s){var t=C.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(v,t+s)}
  function drop(s){if(!cur)return;var c=cur;cur=null;fade(c.g,0,s);try{c.s.stop(C.currentTime+s+.05)}catch(e){}}
  function play(n,loud,s){want=n;level=1;return load(n).then(function(b){return new Promise(function(y,x){C.decodeAudioData(b.slice(0),y,x)})}).then(function(b){
      if(want!==n)return;drop(s||.05);var g=C.createGain(),q=C.createBufferSource();g.gain.value=0;q.buffer=b;q.connect(g);g.connect(out);
      if(n===2){q.loop=true;q.loopStart=LOOP[0];q.loopEnd=LOOP[0]+LOOP[1];q.start(0,LOOP[0])}else{q.start();q.onended=function(){if(cur&&cur.s===q){cur=null;app()}}}
      cur={n:n,s:q,g:g,loud:loud};fade(g,loud*level,s||.05)}).catch(function(){})}
  function opening(){if(!able())return;ready();session('playback');play(1,.9)}
  function app(){if(!able()||!C)return;session('ambient');if(off){want=0;drop(1.5)}else if(!cur||cur.n!==2)play(2,APP,1.5)}
  function duck(v){level=v;if(cur)fade(cur.g,cur.loud*v,.35)}
  // later openings have no film: the tune starts with the first touch
  function first(e){if(!able()||Intro.open())return;ready();if(!off&&!cur&&want!==2)app();if(C.state==='running'||off)['pointerup','click'].forEach(function(t){document.removeEventListener(t,first,true)})}
  function wire(){
    ['pointerup','click'].forEach(function(t){document.addEventListener(t,first,true)});
    document.addEventListener('visibilitychange',function(){if(C)C[document.hidden?'suspend':'resume']().catch(function(){})});
    var b=document.getElementById('music'),l=document.getElementById('giftlink');if(!key){b.closest('label').hidden=true;l.hidden=true;return}
    b.checked=!off;b.addEventListener('change',function(){haptic();off=!b.checked;LS.mute=off;lsSave();ready();app()});
    // her link carries everything: the song, her pink side and the sync. It is only made once sync really works, so she never has to paste anything
    l.addEventListener('click',function(){var s=Sync.share();if(!s.token){toast('🔄 First switch on sync: '+s.why);document.getElementById('synccard').scrollIntoView({block:'center',behavior:'smooth'});return}
      var u=location.origin+location.pathname+'?gift='+key+'&me=b&sync='+s.token;if(navigator.share)navigator.share({url:u}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){toast('🎁 Link copied')},function(){})});
    // on the Home Screen the app must open with the key too: without a manifest an iPhone keeps this very address
    var m=document.querySelector('link[rel=manifest]');if(m&&/[?&]gift=/.test(location.search))m.remove();
  }
  window.__song=function(){return {n:cur?cur.n:0,gain:cur?cur.g.gain.value:0,on:!!C&&C.state==='running',key:!!key}};       // read-only, for tests
  return {unlock:unlock,opening:opening,app:app,duck:duck,wire:wire,has:function(){return able()},load:function(n){if(able())load(n).catch(function(){})}};
})();

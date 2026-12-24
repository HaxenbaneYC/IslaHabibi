// ---- our song ----
// docs/intro/song-*.bin are locked (AES-GCM). The key is never in this project: it comes with the gift link (?gift=…) and stays on the phone.
//   1 opens the film · soft: the same, quieter, for while the film speaks · app: the tune without the voice, inside the app
// Everything here is a plain <audio>, no Web Audio and no navigator.audioSession: with those Youssef's iPhone stayed silent (24 Dec 2026), plain media played.
// Two iPhone rules behind the rest: a page cannot set the loudness (so the levels are baked into the files), and a VIDEO that starts to speak pauses every <audio>
// (WebKit: VideoAudio is ConcurrentPlaybackNotPermitted). So with the song on, the films stay muted and their sound comes from the two .m4a files.
var Song=(function(){
  var FILE={1:'intro/song-1.bin',soft:'intro/song-soft.bin',app:'intro/song-app.bin',flight:'intro/dubai-flight.m4a',landing:'intro/landing.m4a'};
  var SILENCE='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQgAAAAAAAAAAAAAAA==';
  var els={},got={},url={},want='',open=false,off=LS.mute===true,slept=[];
  var key=(function(){var m=/[?&]gift=([\w-]{43})/.exec(location.search),k=m?m[1]:window.__gift||LS.gift||'';if(k&&LS.gift!==k){LS.gift=k;lsSave()}return k})();
  function bytes(s){var b=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
  function able(){return !!(key&&window.crypto&&crypto.subtle)}
  // opens any file of ours that is locked with the gift key: the songs and Youssef's video
  function unlock(u){return Promise.all([fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}),crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['decrypt'])])
    .then(function(a){return crypto.subtle.decrypt({name:'AES-GCM',iv:a[0].slice(0,12)},a[1],a[0].slice(12))})}
  function load(n){return got[n]||(got[n]=(/bin$/.test(FILE[n])?unlock(FILE[n]):fetch(FILE[n]).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}))
    .then(function(b){return url[n]=URL.createObjectURL(new Blob([b],{type:/bin$/.test(FILE[n])?'audio/mpeg':'audio/mp4'}))}).catch(function(e){delete got[n];throw e}))}
  function el(n){var a=els[n];if(!a){a=els[n]=new Audio();a.preload='auto';a.loop=n==='app';if(n==='1')a.addEventListener('ended',function(){if(want==='1'&&a._n)app()});}return a}      // _n: the real song, not only the silent clip
  function run(a){var p=a.play();if(p&&p.catch)p.catch(function(){})}      // refused or cut off: the next touch tries again (touch)
  function put(n){var a=el(n);if(a._n!==url[n]){a._n=url[n];a.src=url[n]}return a}
  function still(n){var a=els[n];if(a&&!a.paused)a.pause()}
  // Only from a tap: every player is started once and stopped at once, from then on an iPhone lets it play by itself
  function free(){if(open)return;open=true;Object.keys(FILE).forEach(function(n){if(n===want)return;var a=el(n);if(url[n])put(n);else a.src=SILENCE;run(a);a.pause()})}
  function start(n){want=n;if(url[n]){var a=put(n);a.muted=false;if(n==='1'){try{a.currentTime=0}catch(e){}}run(a);return}
    var a=el(n);if(!a.src){a.src=SILENCE;run(a)}      // still loading: this tap counts all the same
    load(n).then(function(){if(want===n&&!document.hidden)start(n)}).catch(function(){})}
  function opening(){if(!able())return;still('app');start('1');free()}
  function app(){if(!able())return;['1','soft','flight','landing'].forEach(still);if(off){want='';still('app')}else if(want!=='app'||el('app').paused)start('app')}
  // while the film speaks the quiet copy takes over at the same spot
  function duck(on){if(want!=='1')return;var a=el('1'),s=el('soft');
    if(!on){a.muted=false;still('soft');return}
    if(!url.soft||a.paused)return;put('soft');try{s.currentTime=a.currentTime}catch(e){}var p=s.play();if(p&&p.then)p.then(function(){if(!s.paused&&want==='1')a.muted=true},function(){})}
  // the sound that belongs to a film, in step with its picture
  function film(n,v){if(!able())return;v.muted=true;function go(){var a=put(n);function here(){try{if(Math.abs(a.currentTime-v.currentTime)>.12)a.currentTime=v.currentTime}catch(e){}}
      if(v.paused&&v.ended)return;here();run(a);a.addEventListener('playing',here,{once:true});v.addEventListener('pause',function(){still(n)},{once:true})}
    if(url[n])go();else load(n).then(function(){if(!v.paused&&v.src)go()}).catch(function(){})}
  // every touch: start the tune in the app, or bring back what a call, the lock screen or a refusal stopped
  function touch(){if(!able()||document.hidden)return;if(want){var a=el(want);if(a.paused&&url[want]&&!a.ended)start2(a)}else if(!Intro.open()&&!off){app();free()}}
  function start2(a){if(a._n===url[want])run(a);else start(want);free()}
  function wire(){
    document.addEventListener('click',touch,true);                 // only the click itself surely counts as a tap for sound, not the finger going up
    document.addEventListener('visibilitychange',function(){if(document.hidden){slept=Object.keys(els).filter(function(n){return !els[n].paused});slept.forEach(still)}else{slept.forEach(function(n){if(n===want||n==='soft'&&want==='1')run(els[n])});slept=[]}});
    if(key)try{navigator.mediaSession.metadata=new MediaMetadata({title:'Isla Habibi',artist:nm('a')+' + '+nm('b'),artwork:[{src:'icons/icon-512.png',sizes:'512x512',type:'image/png'}]})}catch(e){}
    var b=document.getElementById('music'),l=document.getElementById('giftlink');if(!key){b.closest('label').hidden=true;l.hidden=true;return}
    b.checked=!off;b.addEventListener('change',function(){haptic();off=!b.checked;LS.mute=off;lsSave();app()});
    // her link carries everything: the song, her pink side and the sync. It is only made once sync really works, so she never has to paste anything
    l.addEventListener('click',function(){var s=Sync.share();if(!s.token){toast('🔄 First switch on sync: '+s.why);document.getElementById('synccard').scrollIntoView({block:'center',behavior:'smooth'});return}
      var u=location.origin+location.pathname+'?gift='+key+'&me=b&sync='+s.token;if(navigator.share)navigator.share({url:u}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){toast('🎁 Link copied')},function(){})});
    // on the Home Screen the app must open with the key too: without a manifest an iPhone keeps this very address
    var m=document.querySelector('link[rel=manifest]');if(m&&/[?&]gift=/.test(location.search))m.remove();
  }
  window.__song=function(){var o={want:want,key:!!key};Object.keys(FILE).forEach(function(n){var a=els[n];o['_'+n]=a&&!a.paused&&a._n&&!a.muted?a.currentTime+.001:0});return o};       // read-only, for tests: what is heard right now
  return {unlock:unlock,opening:opening,app:app,duck:duck,film:film,wire:wire,has:able,files:function(){return Object.keys(FILE).map(function(n){return FILE[n]})},load:function(){if(able())['1','soft','flight','landing','app'].reduce(function(p,n){return p.then(function(){return load(n)}).catch(function(){})},Promise.resolve())}};
})();

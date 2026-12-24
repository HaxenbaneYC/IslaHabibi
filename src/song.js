// ---- our song ----
// docs/intro/tune-*.bin are locked (AES-GCM). The key is never in this project: it comes with the gift link (?gift=…) and stays on the phone.
//   open: with the voice, for the opening · soft: the same, quieter, for while the film speaks · app: the tune without the voice, inside the app
// Youssef's iPhone stayed silent twice (24 Dec 2026): first with Web Audio, then with <audio> players that were all "unlocked" in the same tap that started the song.
// His own video did speak: one <video> in the page, an mp4 that is fully loaded, and a tap that does nothing but play it. So the song now does exactly that (main).
// The other players are prepared a moment later. Two more iPhone rules: a page cannot set the loudness (the levels are baked into the files), and a VIDEO that
// starts to speak pauses every other sound (WebKit: VideoAudio is ConcurrentPlaybackNotPermitted), so with the song on the films stay muted and speak through the .m4a files.
var Song=(function(){
  var FILE={open:'intro/tune-open.bin',app:'intro/tune-app.bin',soft:'intro/tune-soft.bin',flight:'intro/dubai-flight.m4a',landing:'intro/landing.m4a'},SIDE=['soft','flight','landing'];
  var SILENCE='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQgAAAAAAAAAAAAAAA==';
  var els={},got={},url={},want='',primed=false,off=LS.mute===true,slept=[],last='';
  var key=(function(){var m=/[?&]gift=([\w-]{43})/.exec(location.search),k=m?m[1]:window.__gift||LS.gift||'';if(k&&LS.gift!==k){LS.gift=k;lsSave()}return k})();
  function bytes(s){var b=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
  function able(){return !!(key&&window.crypto&&crypto.subtle)}
  // opens any file of ours that is locked with the gift key: the songs and Youssef's video
  function unlock(u){return Promise.all([fetch(u).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}),crypto.subtle.importKey('raw',bytes(key),'AES-GCM',false,['decrypt'])])
    .then(function(a){return crypto.subtle.decrypt({name:'AES-GCM',iv:a[0].slice(0,12)},a[1],a[0].slice(12))})}
  function load(n){return got[n]||(got[n]=(/bin$/.test(FILE[n])?unlock(FILE[n]):fetch(FILE[n]).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}))
    .then(function(b){url[n]=URL.createObjectURL(new Blob([b],{type:n==='open'||n==='app'?'video/mp4':'audio/mp4'}));if(n==='open'&&!want)put(n).load();return url[n]}).catch(function(e){delete got[n];last='load '+n+' '+(e&&e.name||e);throw e}))}
  // main plays the opening and then the tune in the app; the side players are for the film's part
  function el(n){var k=SIDE.indexOf(n)<0?'main':n,a=els[k];if(!a){a=els[k]=document.createElement(k==='main'?'video':'audio');a.preload='auto';['playsinline','webkit-playsinline','disablepictureinpicture'].forEach(function(x){a.setAttribute(x,'')});a.tabIndex=-1;
      var box=document.getElementById('players');if(!box){box=document.createElement('div');box.id='players';box.setAttribute('aria-hidden','true');document.body.appendChild(box)}box.appendChild(a);
      if(k==='main'){a.addEventListener('ended',function(){if(want==='open')app()});a.addEventListener('error',function(){if(a.error)last='media '+a.error.code});a.addEventListener('playing',function(){a._ok=true})}}return a}      // _ok: a tap has started it once, from then on it may go on by itself
  function run(a){var p=a.play();if(p&&p.catch)p.catch(function(e){if(a===els.main)last='play '+(e&&e.name)})}      // refused or cut off: the next tap tries again (touch)
  function put(n){var a=el(n);if(a._n!==url[n]){a._n=url[n];a.loop=n==='app';a.src=url[n]}return a}
  function still(n){var a=els[n];if(a&&!a.paused)a.pause()}
  // not there yet: never start a player for the first time without a tap (an iPhone refuses it). It is laid ready for the next one
  function start(n){want=n;if(!url[n]){last='tap before '+n;load(n).then(function(){if(want!==n||document.hidden)return;if(els.main&&els.main._ok)start(n);else put(n).load()}).catch(function(){});return}
    var a=put(n);a.muted=false;if(n==='open'&&a.currentTime>.3)a.currentTime=0;run(a);prime()}
  // A side player may only speak later, without a tap, if a tap started it once. WebKit hands a tap on to a timer for up to a second: so not in the tap itself, but just after the song has begun
  function prime(){if(primed)return;primed=true;setTimeout(function(){SIDE.forEach(function(n){var a=el(n);if(a._on)return;if(url[n])put(n);else if(!a.src)a.src=SILENCE;a.muted=true;var p=a.play();
      function done(){if(!a._on){a.pause();a.muted=false}}if(p&&p.then)p.then(done,done);else done()})},650)}
  function opening(){if(able())start('open')}
  function app(){if(!able())return;SIDE.forEach(still);if(off){want='';still('main')}else if(want!=='app'||el('app').paused)start('app')}
  // while the film speaks the quiet copy takes over at the same spot
  function duck(on){if(want!=='open')return;var a=el('open'),s=el('soft');
    if(!on){a.muted=false;s._on=false;still('soft');return}
    if(!url.soft||a.paused)return;put('soft');s._on=true;s.muted=false;try{s.currentTime=a.currentTime}catch(e){}var p=s.play();if(p&&p.then)p.then(function(){if(s._on&&!s.paused&&want==='open')a.muted=true},function(){})}
  // the sound that belongs to a film, in step with its picture
  function film(n,v){if(!able())return;v.muted=true;function go(){var a=put(n);a._on=true;a.muted=false;function here(){try{if(Math.abs(a.currentTime-v.currentTime)>.12)a.currentTime=v.currentTime}catch(e){}}
      if(v.paused&&v.ended)return;here();run(a);a.addEventListener('playing',here,{once:true});v.addEventListener('pause',function(){a._on=false;still(n)},{once:true})}
    if(url[n])go();else load(n).then(function(){if(!v.paused&&v.src)go()}).catch(function(){})}
  // every tap: start the tune in the app, or bring back what a call, the lock screen or a refusal stopped
  function touch(){if(!able()||document.hidden)return;if(want){if(el(want).paused)start3()}else if(!Intro.open()&&!off)app()}
  function start3(){var a=el(want);if(a._n&&a._n===url[want]){run(a);if(want==='open')prime()}else start(want)}
  // is it really going? asked by the opening a moment after her tap
  function going(){var a=els.main;return !!(a&&want&&!a.paused&&a.currentTime>.05)}
  // The real reason for the silence (Youssef found it, 24 Dec 2026: 'as a web app no, in Safari sometimes'): a new icon downloads everything afresh, she tapped before the song was there,
  // and an iPhone refuses a song that starts later than the tap. So whatever a tap starts must be there before the tap: the song is first in the line, a download that breaks off starts again, and the present waits until the player itself is ready.
  // Only after 45 s without a song the present opens in silence, so nobody is stuck; the button (help) comes once the song is there
  var coming=null;
  function wait(p,ms){return Promise.race([p.catch(function(){}),new Promise(function(y){setTimeout(y,ms)})])}
  function sure(n,i){return load(n).catch(function(e){if(e&&e.name==='OperationError')throw e;return new Promise(function(y){setTimeout(y,Math.min(15000,1500*i))}).then(function(){return sure(n,i+1)})})}      // a wrong key stays wrong
  function there(){return coming||(coming=sure('open',1).then(function(){var a=el('open');if(want||a.readyState>3)return;return wait(new Promise(function(y){a.addEventListener('canplaythrough',y,{once:true})}),1500)}).catch(function(e){coming=null;throw e}))}
  function ready(){return able()?wait(there(),window.__long||45000).then(function(){return wait(Promise.all(SIDE.map(load)),4000)}):Promise.resolve()}
  // one line for a screenshot, only with '&test' in the address
  function report(){var a=els.main||{},q=navigator.audioSession||{},t=(/OS (\d+_\d+)/.exec(navigator.userAgent)||[])[1]||'',v=(/Version\/([\d.]+)/.exec(navigator.userAgent)||[])[1]||'';
    return ['v__BUILD__',navigator.standalone===true?'icon':'browser','iOS '+(v||t),'key '+(key?'yes':'NO'),'file '+(url.open?'yes':'NO'),'want '+(want||'-'),a.paused===false?'PLAYING '+(a.currentTime||0).toFixed(1):'paused '+(a.currentTime||0).toFixed(1),'muted '+(a.muted?'YES':'no'),'vol '+a.volume,'rs '+a.readyState,'side '+SIDE.map(function(n){var x=els[n];return !x?'-':x.paused?'0':'1'}).join(''),'ses '+(q.type||'-')+'/'+(q.state||'-'),last].filter(Boolean).join(' · ')}
  function wire(){
    document.addEventListener('click',touch,true);                 // only the click itself surely counts as a tap for sound, not the finger going up
    document.addEventListener('visibilitychange',function(){if(document.hidden){slept=Object.keys(els).filter(function(n){return !els[n].paused});slept.forEach(still)}else{slept.forEach(function(n){if(n==='main'?want:n==='soft'&&els.soft._on)run(els[n])});slept=[]}});
    if(key)try{navigator.mediaSession.metadata=new MediaMetadata({title:'Isla Habibi',artist:nm('a')+' + '+nm('b'),artwork:[{src:'icons/icon-512.png',sizes:'512x512',type:'image/png'}]})}catch(e){}
    var b=document.getElementById('music'),l=document.getElementById('giftlink');if(!key){b.closest('label').hidden=true;l.hidden=true;return}
    b.checked=!off;b.addEventListener('change',function(){haptic();off=!b.checked;LS.mute=off;lsSave();app()});
    // her link carries everything: the song, her pink side and the sync. It is only made once sync really works, so she never has to paste anything
    l.addEventListener('click',function(){var s=Sync.share();if(!s.token){toast('🔄 First switch on sync: '+s.why);document.getElementById('synccard').scrollIntoView({block:'center',behavior:'smooth'});return}
      var u=location.origin+location.pathname+'?gift='+key+'&me=b&sync='+s.token;if(navigator.share)navigator.share({url:u}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){toast('🎁 Link copied')},function(){})});
    if(!Intro.open())setTimeout(function(){load('app').then(function(){if(!want)put('app')}).catch(function(){})},600);      // ready before the first tap in the app
    // on the Home Screen the app must open with the key too: without a manifest an iPhone keeps this very address
    var m=document.querySelector('link[rel=manifest]');if(m&&/[?&]gift=/.test(location.search))m.remove();
  }
  if(/[?&]test\b/.test(location.search)){var line=document.createElement('div');line.id='songline';document.body.appendChild(line);setInterval(function(){line.textContent=report()},400)}
  window.__song=function(){var o={want:want,key:!!key,url:!!url.open},m=els.main,l=m&&!m.paused&&!m.muted&&m._n?m.currentTime+.001:0;o._open=want==='open'?l:0;o._app=want==='app'?l:0;SIDE.forEach(function(n){var a=els[n];o['_'+n]=a&&!a.paused&&a._n&&!a.muted?a.currentTime+.001:0});return o};       // read-only, for tests: what is heard right now
  return {unlock:unlock,opening:opening,app:app,duck:duck,film:film,wire:wire,has:able,going:going,ready:ready,there:there,again:function(){if(want&&el(want).paused)start3()},files:function(){return Object.keys(FILE).map(function(n){return FILE[n]})},load:function(){if(able())['open','soft','flight','landing','app'].reduce(function(p,n){return p.then(function(){return load(n)}).catch(function(){})},Promise.resolve())}};
})();

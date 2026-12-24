// ---- Landing → film → journey map (spec: art/map/LANDING.md) ----
// Plays by itself once per phone; replay from Info. Every place and image box comes from docs/map/map.json.
var Intro=(function(){
  var FIRST='intro/dubai-flight-first.webp',FILM='intro/dubai-flight.mp4',ARRIVE='intro/landing.mp4',STILL='intro/landing-last.webp';      // the flight opens the app; the scooter film plays when they land in Cebu
  var HILLS=[123.8468,10.3826];                     // the greenest patch of the Cebu picture (measured): the map rises from here when the film's camera has risen over the palms
  var ENDCAM=[55.3,25.205,1.1],FW=1080,FH=1920;     // what the last film frame shows: centre lon, lat, degrees across the frame (art/film/FILM.md)
  var BOX=[190,583,866,1415],MID=[530,960],TILT=2.7; // the plane in that frame: its crop (tools/map/plane.py), its middle, and how far its nose points down
  var MAXIMG=3,FEATHER=.06,MAXH=.112;              // decoded images at once · faded edge · tallest view (merc)
  var FLYW=.05,TEND=12.4;                          // view width while following the plane · seconds of map story
  var FAN='intro/fan.webp',PURR='intro/fan.wav',HUB=[290,1297],FANR=375;      // the propeller of the first frame, cut out so it can turn while the opening waits (tools/fan.py)
  var SCRUB=2;                                     // seconds of film under the finger (tools/film.py makes these frames instant)
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root,stage='',M=null,loading=null,timers=[],raf=0,last=0,T=0,speed=1,clock=0,fired={},VW=0,VH=0;
  var SEEN=3;                                            // which opening a phone has seen; 1 was the one before the Dubai film, 2 the one before the present. A new opening = one more, here and in build.py
  var cam={cx:0,cy:0,w:1},P={},imgs={},items=[],legs=[],decor=[],life=[],friends=[],spots=[],film='',urls={},fed=false;
  var woke=false,purr=null;             // the phone allows sound · the propeller's sound
  function $(s){return root.querySelector(s)}
  function later(f,ms){timers.push(setTimeout(f,ms))}
  function buzz(strong){try{if(strong&&navigator.vibrate&&navigator.vibrate([30,30,60]))return;haptic()}catch(e){}}   // Android: a real buzz; iPhone: the system tick
  function clamp(x,a,b){return x<a?a:x>b?b:x}
  function mix(a,b,t){return a+(b-a)*t}
  function seg(t,a,b){return clamp((t-a)/(b-a),0,1)}
  function ease(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}
  function soft(x){return x*x*(3-2*x)}
  function fade(el,v){if(el._o!==v){el._o=v;el.style.opacity=v}}
  function shift(el,v){if(el._t!==v){el._t=v;el.style.transform=v}}      // only touch what really moved

  // ---- art, drawn after the approved pictures ----
  var CLOUD='<svg viewBox="0 0 120 72" aria-hidden="true"><path fill="#d3e3f0" d="M20 70a16 16 0 0 1-3-31a19 19 0 0 1 27-14a25 25 0 0 1 46 7a18 18 0 0 1 12 38z"/>'+
    '<path fill="#fff" d="M20 63a13 13 0 0 1-2-25a18 18 0 0 1 26-14a24 24 0 0 1 43 7a15 15 0 0 1 11 32z"/></svg>';
  var BOAT='<svg viewBox="0 0 64 34" aria-hidden="true"><path d="M14 5h34M14 29h34M22 5v24M40 5v24" stroke="#8a5330" stroke-width="2.400" stroke-linecap="round" fill="none"/>'+
    '<path d="M2 17Q16 10 34 10.500T62 17Q50 23.500 34 23.500T2 17z" fill="#fff" stroke="#24435f" stroke-width="1.500"/><path d="M10 17h44" stroke="#ff6b9d" stroke-width="2.500"/>'+
    '<rect x="23" y="12" width="17" height="10" rx="2" fill="#ffd45e" stroke="#24435f" stroke-width="1.200"/></svg>';
  var ART={"capy": "<svg viewBox=\"0 0 80 80\"><g stroke=\"#3b2417\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#b57d4b\" d=\"M14 82Q10 54 25 48H56Q70 54 66 82z\"/><ellipse cx=\"22\" cy=\"20\" rx=\"6\" ry=\"6.500\" fill=\"#8f5d34\"/><ellipse cx=\"58\" cy=\"20\" rx=\"6\" ry=\"6.500\" fill=\"#8f5d34\"/><path fill=\"#c48c58\" d=\"M20 26Q22 14 40 14T60 26Q64 40 60 50Q55 60 40 60T20 50Q16 40 20 26z\"/><path fill=\"#8f5d34\" d=\"M26 40Q28 33 40 33T54 40Q58 57 40 58T26 40z\"/><path fill=\"none\" d=\"M40 47v5M33 52q3.500 3.500 7 0q3.500 3.500 7 0\"/><path fill=\"none\" d=\"M35 40l1.500 2M45 40l-1.500 2\" stroke-width=\"3\"/><circle cx=\"40\" cy=\"8.500\" r=\"7\" fill=\"#ff9d2e\"/><path fill=\"#5fae3d\" d=\"M40 3q5-4 8-1q-3 4-8 1z\" stroke-width=\"1.400\"/><path fill=\"#b57d4b\" d=\"M24 82q-3-14 5-14t6 14M56 82q3-14-5-14t-6 14\"/><\/g><g class=\"eye\"><circle cx=\"27\" cy=\"30\" r=\"3.200\" fill=\"#2a1710\"/><circle cx=\"53\" cy=\"30\" r=\"3.200\" fill=\"#2a1710\"/><circle cx=\"28\" cy=\"29\" r=\"1.100\" fill=\"#fff\"/><circle cx=\"54\" cy=\"29\" r=\"1.100\" fill=\"#fff\"/><\/g><ellipse cx=\"22\" cy=\"39\" rx=\"4\" ry=\"2.500\" fill=\"#ff8f8f\" opacity=\".55\"/><ellipse cx=\"58\" cy=\"39\" rx=\"4\" ry=\"2.500\" fill=\"#ff8f8f\" opacity=\".55\"/><\/svg>", "quok": "<svg viewBox=\"0 0 80 80\"><g stroke=\"#3b2417\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#9c7c60\" d=\"M17 82Q14 56 27 50H53Q66 56 63 82z\"/><path fill=\"#e6d2b8\" d=\"M28 82Q26 60 40 58T52 82z\" stroke=\"none\"/><circle cx=\"20\" cy=\"17\" r=\"9.500\" fill=\"#9c7c60\"/><circle cx=\"60\" cy=\"17\" r=\"9.500\" fill=\"#9c7c60\"/><circle cx=\"20.500\" cy=\"17.500\" r=\"5\" fill=\"#f2b3a6\" stroke=\"none\"/><circle cx=\"59.500\" cy=\"17.500\" r=\"5\" fill=\"#f2b3a6\" stroke=\"none\"/><path fill=\"#ad8b6c\" d=\"M16 34Q17 14 40 14T64 34Q64 58 40 59T16 34z\"/><path fill=\"#e6d2b8\" d=\"M25 43Q27 32 40 32T55 43Q53 56 40 56T25 43z\" stroke=\"none\"/><path fill=\"#a33b3f\" d=\"M29 43Q40 49 51 43Q49 54 40 54T29 43z\"/><path fill=\"#ff8f9d\" d=\"M34 50.500Q40 47 46 50.500Q44 53.500 40 53.500T34 50.500z\" stroke=\"none\"/><path fill=\"#2a1710\" d=\"M34.500 35.500Q40 32.500 45.500 35.500Q44 40.500 40 40.500T34.500 35.500z\"/><\/g><g class=\"eye\"><circle cx=\"27.500\" cy=\"29.500\" r=\"4.300\" fill=\"#2a1710\"/><circle cx=\"52.500\" cy=\"29.500\" r=\"4.300\" fill=\"#2a1710\"/><circle cx=\"29\" cy=\"28\" r=\"1.500\" fill=\"#fff\"/><circle cx=\"54\" cy=\"28\" r=\"1.500\" fill=\"#fff\"/><\/g><ellipse cx=\"21\" cy=\"40\" rx=\"4\" ry=\"2.600\" fill=\"#ff8f8f\" opacity=\".6\"/><ellipse cx=\"59\" cy=\"40\" rx=\"4\" ry=\"2.600\" fill=\"#ff8f8f\" opacity=\".6\"/><g stroke=\"#3b2417\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path fill=\"#9c7c60\" d=\"M22 82q-7-13 0-17q7-2 9 17M58 82q7-13 0-17q-7-2-9 17\"/><\/g><\/svg>", "bush": "<svg viewBox=\"0 0 80 80\"><path fill=\"#2f7a2c\" stroke=\"#1d4f22\" stroke-width=\"2\" d=\"M4 78Q2 68 11 67Q14 58 24 63Q31 55 40 62Q49 55 56 63Q66 58 69 67Q78 68 76 78z\"/><path fill=\"none\" stroke=\"#6fc04e\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M14 72q4-5 8-2M36 69q4-5 8-1M58 71q4-4 8-1\"/><\/svg>", "palm": "<svg viewBox=\"0 0 60 70\"><path d=\"M30 68Q27 45 33 27\" fill=\"none\" stroke=\"#5b3a1e\" stroke-width=\"6.500\" stroke-linecap=\"round\"/><path d=\"M30 68Q27 45 33 27\" fill=\"none\" stroke=\"#a56c3a\" stroke-width=\"3.800\" stroke-linecap=\"round\"/><g fill=\"#4cae3e\" stroke=\"#1d5a26\" stroke-width=\"1.600\" stroke-linejoin=\"round\"><path d=\"M33 26Q18 14 5 27Q19 20 33 26zM33 26Q48 12 58 27Q46 20 33 26zM33 26Q14 26 11 44Q19 30 33 26zM33 26Q51 26 54 43Q46 31 33 26zM33 26Q24 8 12 9Q26 13 33 26zM33 26Q41 7 53 9Q40 13 33 26z\"/><\/g><circle cx=\"30\" cy=\"29\" r=\"3\" fill=\"#7a4a26\"/><circle cx=\"36\" cy=\"29.500\" r=\"3\" fill=\"#7a4a26\"/><\/svg>", "dolphin": "<svg viewBox=\"0 0 70 44\"><g stroke=\"#1b3f5c\" stroke-width=\"2\" stroke-linejoin=\"round\"><path fill=\"#5d9fc9\" d=\"M4 34Q3 25 10 24Q22 5 42 8Q38 2 45 1Q51 5 51 11Q61 15 66 24Q58 26 52 25Q36 22 18 30Q18 37 12 41Q10 36 4 34z\"/><\/g><path fill=\"#dff1fa\" d=\"M63 24Q50 17 32 23Q46 21 63 24z\"/><circle cx=\"55\" cy=\"18.500\" r=\"1.700\" fill=\"#12293d\"/><\/svg>", "turtle": "<svg viewBox=\"0 0 60 44\"><g stroke=\"#1f4a2c\" stroke-width=\"2\" stroke-linejoin=\"round\"><path class=\"fin\" fill=\"#8ccf6f\" d=\"M38 14Q42 2 50 3Q50 11 42 18z\"/><path class=\"fin\" fill=\"#8ccf6f\" d=\"M38 30Q42 42 50 41Q50 33 42 26z\"/><path fill=\"#8ccf6f\" d=\"M14 12Q8 6 5 9Q8 14 12 17zM14 32Q8 38 5 35Q8 30 12 27z\"/><ellipse cx=\"51\" cy=\"22\" rx=\"7\" ry=\"5.500\" fill=\"#a5dd85\"/><ellipse cx=\"27\" cy=\"22\" rx=\"19\" ry=\"14\" fill=\"#3f8f4a\"/><\/g><path d=\"M20 15l7-3l7 3v13l-7 4l-7-4zM20 15l-8 3M20 28l-8-2M34 15l9 3M34 28l9-2M27 12V8M27 32v4\" fill=\"#68b65c\" stroke=\"#2a6a36\" stroke-width=\"1.600\"/><circle cx=\"53\" cy=\"20\" r=\"1.300\" fill=\"#12291a\"/><\/svg>", "wave": "<svg viewBox=\"0 0 60 20\"><path d=\"M2 15Q16 15 22 8Q30 0 38 8Q44 15 58 15Q46 18 38 13Q30 7 22 13Q14 18 2 15z\" fill=\"#eaf7fd\"/><\/svg>"};
  var HEART='<svg viewBox="0 0 24 22" aria-hidden="true"><path fill="#ff4f8b" stroke="#fff" stroke-width="2" d="M12 20Q1 12 2 7a5.300 5.300 0 0 1 10-2a5.300 5.300 0 0 1 10 2Q23 12 12 20z"/></svg>';
  // decoration: spots in the open sea of the approved pictures, as fractions of that image's box
  var DECOR=[['siargao','boat',.865,.304],['siargao','boat',.655,.92],['siargao','cloud',.3,.2],['siargao','cloud',.69,.13],
    ['philippines','boat',.844,.23],['philippines','boat',.194,.855],['philippines','cloud',.153,.102],['philippines','cloud',.8,.105],['philippines','cloud',.93,.9],
    ['uae','boat',.36,.36],['uae','cloud',.29,.13],['uae','cloud',.7,.872],
    ['flight','cloud',.213,.69],['flight','cloud',.45,.834],['flight','cloud',.62,.6]];

  // specks of sunlight over the opening picture
  var AIR=[[14,30],[82,24],[90,46],[10,56],[70,66],[30,70],[52,27]].map(function(g,i){return '<b class="in-glint" style="left:'+g[0]+'%;top:'+g[1]+'%;animation-delay:-'+(i*.83).toFixed(2)+'s"></b>'}).join('');
  // words land one by one, then a wave keeps running through the letters
  function lively(text){var n=0;return text.split(' ').map(function(w,i){return '<span style="animation-delay:'+(.15+i*.13).toFixed(2)+'s">'+w.split('').map(function(c){return '<i style="animation-delay:'+(1.4+n++*.055).toFixed(2)+'s">'+c+'</i>'}).join('')+'</span>'}).join(' ')}

  // ---- the present: her first tap opens it, and that tap is also what lets an iPhone play the song ----
  var gift=false;
  function GIFT(){return '<button class="in-gift" id="in-gift"'+(Song.has()?' disabled':'')+' aria-label="A present for '+esc(nm('b'))+'. Tap to open">'+TICK+'<span class="in-gt">For '+esc(nm('b'))+'</span><span class="in-gb" aria-hidden="true"><span class="in-gp a">'+PET.a+'</span><span class="in-gp b">'+PET.b+'</span>'+
    '<svg viewBox="0 0 200 200"><g class="box"><path fill="#ff4f8b" stroke="#8d1747" stroke-width="5" stroke-linejoin="round" d="M28 88H172V178Q172 188 162 188H38Q28 188 28 178z"/><path fill="#ffd45e" d="M86 88H114V186H86z"/><path fill="#d93a76" opacity=".45" d="M31 88H169V102H31z"/></g>'+
    '<g class="lid"><path fill="#ff6da0" stroke="#8d1747" stroke-width="5" stroke-linejoin="round" d="M20 60H180Q184 60 184 64V88Q184 92 180 92H20Q16 92 16 88V64Q16 60 20 60z"/><path fill="#ffd45e" d="M84 62H116V90H84z"/><path fill="#ffd45e" stroke="#b86a00" stroke-width="5" stroke-linejoin="round" d="M100 58Q58 60 52 38Q50 14 74 18Q96 24 100 58zM100 58Q142 60 148 38Q150 14 126 18Q104 24 100 58z"/><circle cx="100" cy="56" r="10" fill="#ffe680" stroke="#b86a00" stroke-width="5"/></g></svg></span><span class="in-gh">'+(Song.has()?'One moment…':'Tap to open')+'</span></button>'}
  function loaded(){var g=root&&$('#in-gift');if(g&&g.disabled){g.disabled=false;g.querySelector('.in-gh').textContent='Tap to open';g.focus({preventScroll:true})}}
  function unwrap(){var g=$('#in-gift');if(!g||g.classList.contains('open'))return;Song.opening();buzz(true);g.classList.add('open');hearts(g.querySelector('.in-gb'));
    root.classList.remove('wrapped');later(help,2200);later(function(){g.remove();var k=root&&$('#in-yes');if(k)k.focus({preventScroll:true})},RM?50:900)}

  // ---- before everything else: Youssef's own video, a few seconds, no way to skip it ----
  // It is locked with the gift key (docs/intro/hello.bin, made by tools/lock_hello.py). No file, no video. '&test' in the address plays it every time, and a stand-in while there is none.
  // An iPhone only plays sound after a tap, so a cover asks for one. If anything goes wrong she is never stuck: the next page simply comes.
  var HELLO='__HELLO__',HELLO_ON=__HELLO_ON__,TEST=/[?&]test\b/.test(location.search);
  function mayHello(){return !!(HELLO&&HELLO_ON||TEST)&&LINK&&!ALONE&&bareOpen&&(!PHONE||SAFARI>0)}
  var after=false;function leave(){after=true;behind(false);var r=root;root=null;stage='';setTimeout(function(){r.remove()},700)}      // the next page fades in over it
  function hello(){
    root=document.createElement('div');root.id='intro';root.className='hello';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','A video from '+nm('a'));
    root.innerHTML='<video class="he-v" playsinline webkit-playsinline disablepictureinpicture preload="auto" tabindex="-1"></video><button class="he-go" id="he-go" disabled><span class="he-t">'+(me==='b'?esc(nm('b'))+', ':'')+esc(nm('a'))+' has something to tell you</span>'+
      '<span class="he-b" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M8 5V19L19 12z"/></svg></span><span class="he-h">One moment…</span>'+TICK+'</button><i class="he-p" aria-hidden="true"><i></i></i>';
    stage='hello';document.documentElement.classList.add('in-open');document.body.appendChild(root);behind(true);
    var v=$('.he-v'),b=$('#he-go'),h=$('.he-h'),bar=$('.he-p i'),over=false,on=false,url='',still=0,last=-1,box=root;
    function done(seen){if(over)return;over=true;clearInterval(watch);document.removeEventListener('visibilitychange',back);if(seen&&!TEST){LS.hello=HELLO;lsSave()}
      try{v.pause()}catch(e){}leave();next();if(!root){box.classList.add('out');document.documentElement.classList.remove('in-open');if(document.body.classList.contains('onmap'))Home.on(true)}setTimeout(function(){if(url)URL.revokeObjectURL(url)},900)}
    function ready(){if(!b.disabled)return;b.disabled=false;h.textContent='Tap to play 🔊';b.focus({preventScroll:true})}
    function play(){if(over)return;still=0;var p=v.play();on=true;box.classList.add('on');if(p&&p.catch)p.catch(function(){if(over||v.error)return;on=false;box.classList.remove('on');h.textContent='Tap to go on 🔊'})}
    function back(){if(!document.hidden&&on&&v.paused&&!v.ended)play()}
    b.addEventListener('click',play);document.addEventListener('visibilitychange',back);
    v.addEventListener('pause',function(){if(!document.hidden&&!v.ended)back()});v.addEventListener('ended',function(){done(true)});v.addEventListener('error',function(){if(url)done()});
    v.addEventListener('loadedmetadata',function(){if(v.videoWidth>v.videoHeight)v.style.objectFit='contain';ready()});
    v.addEventListener('timeupdate',function(){if(v.duration)bar.style.transform='scaleX('+Math.min(1,(v.currentTime+.25)/v.duration)+')'});
    // stuck for 8 s while it should play, or 45 s without a file: go on
    var wait=0,watch=setInterval(function(){if(document.hidden)return;if(b.disabled){if(++wait>=45)done();return}if(!on)return;if(v.currentTime===last){if(++still>=8)done()}else{still=0;last=v.currentTime}},1000);
    (HELLO?Song.unlock('intro/hello.bin?'+HELLO):fetch('intro/hello-test.mp4').then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()})).then(function(a){if(over)return;url=URL.createObjectURL(new Blob([a],{type:'video/mp4'}));v.src=url;v.load();setTimeout(ready,1500)}).catch(function(){done()});
  }

  // ---- first of all, the gift link belongs on the Home Screen: in an iPhone's browser it only shows how to put it there. The present waits inside the icon ----
  // (Share is on the screen on most iPhones, his too; only with the small address bar it hides: iOS 27 behind the lines left of the address, iOS 26 behind the dots)
  var UA=navigator.userAgent,SAFARI=+(/Version\/(\d+)[\d.]* .*Safari\//.exec(UA)||[])[1]||0;
  var PHONE=/iPhone|iPod/.test(UA),LINK=/[?&]gift=/.test(location.search),ALONE=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  function mustAdd(){return PHONE&&LINK&&!ALONE}
  function ico(d){return '<svg class="ad-i" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="'+d+'"/></svg>'}
  var I={share:ico('M12 15V3M8 6.5 12 2.5 16 6.5M8 10H5.5V21H18.5V10H16'),lines:ico('M4 7H20M4 12H20M4 17H14'),dots:ico('M5 12h.01M5 12.6h.01M12 12h.01M12 12.6h.01M19 12h.01M19 12.6h.01'),more:ico('M6 9.5 12 15.5 18 9.5'),back:ico('M15 5 8 12 15 19'),fwd:ico('M9 5 16 12 9 19'),book:ico('M12 6Q8 3.500 3 5V19Q8 17.500 12 20Q16 17.500 21 19V5Q16 3.500 12 6zM12 6V20'),tabs:ico('M8 8H20V20H8zM16 8V4H4V16H8'),plus:ico('M6 3H18Q21 3 21 6V18Q21 21 18 21H6Q3 21 3 18V6Q3 3 6 3zM12 8V16M8 12H16')};
  function key(i,t){return '<b class="ad-k">'+t+I[i]+'</b>'}
  function gate(){
    try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}                  // the icon keeps this address: the key yes, a tab no
    var menu=SAFARI>=27?key('lines','')+' left of the address':key('dots','')+' next to the address';
    var steps=SAFARI?['Tap '+key('share','Share')+'<span class="ad-bar" aria-hidden="true">'+I.back+I.fwd+'<i class="on">'+I.share+'</i>'+I.book+I.tabs+'</span><small>'+(SAFARI>=26?'It’s on the screen, around the address. Can’t find it? Tap '+menu+', then Share.':'It’s at the bottom of the screen.')+'</small>',
      'Tap '+key('plus','Add to Home Screen')+'<small>Not there? '+(SAFARI>=26?'Tap '+key('more','View More')+' or scroll':'Scroll')+' down.</small>',
      'Tap <b class="ad-k">Add</b>'+(SAFARI>=26?'<small>Leave “Open as Web App” on.</small>':''),'Open the new icon on your Home Screen. Your present is inside!']
      :['Tap <button class="ad-copy" id="ad-copy">Copy the link</button>','Open <b>Safari</b> and paste it in the address bar','Follow the steps you see there'];
    root=document.createElement('div');root.id='intro';root.className='add'+(RM?' rm':'')+(after?' soft':'');root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','ad-t');
    root.innerHTML='<div class="ad"><div class="ad-top"><div class="ad-icon" aria-hidden="true"><img src="icons/apple-touch-icon.png" alt=""><em>1</em></div>'+
      '<div><h2 id="ad-t" tabindex="-1">'+(me==='b'?esc(nm('b'))+', a present is waiting':'A present is waiting')+' 🎁</h2><p class="ad-s">'+(SAFARI?'First put it on your Home Screen.':'It only opens from Safari.')+'</p></div></div>'+
      '<ol class="ad-l">'+steps.map(function(s){return '<li><div>'+s+'</div></li>'}).join('')+'</ol>'+
      '<button class="ad-here" id="ad-here" hidden>It doesn’t work? Open it here</button></div>';
    stage='add';document.documentElement.classList.add('in-open');document.body.appendChild(root);behind(true);$('#ad-t').focus({preventScroll:true});
    var c=$('#ad-copy');if(c)c.addEventListener('click',function(){navigator.clipboard.writeText(location.href).then(function(){c.textContent='Copied ✓'},function(){})});
    // a way out, but not the first thing she sees
    var t=setTimeout(function(){var h=root&&$('#ad-here');if(h)h.hidden=false},window.__soon||45000);
    $('#ad-here').addEventListener('click',function(){clearTimeout(t);leave();start(true)});
  }

  // if the song did not start with the present, one button brings it, as soon as the song is there: its tap, too, does nothing else
  function help(){var mine=root;if(root&&Song.has())Song.there().then(function(){if(!root||root!==mine||Song.going()||$('#in-snd')||stage==='done')return;var b=document.createElement('button');b.id='in-snd';b.className='in-snd';b.textContent='🎵 Tap for our song';root.appendChild(b);
    b.addEventListener('click',function(e){e.stopPropagation();Song.again();setTimeout(function(){if(Song.going())b.remove()},900)})},function(){})}

  // ---- markup ----
  function build(){
    root=document.createElement('div');root.id='intro';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Intro');
    if(RM)root.className='rm';if(gift)root.classList.add('wrapped');
    root.innerHTML=
      '<div class="in-map" aria-hidden="true"><div class="in-imgs"></div><div class="in-light"></div><canvas class="in-route"></canvas><div class="in-over"></div></div>'+
      '<div class="in-scene idle"><img class="in-full in-rise" alt=""><video class="in-full in-vid" playsinline webkit-playsinline preload="auto" tabindex="-1"></video><img class="in-full in-first" src="'+FIRST+'" alt=""><img class="in-fan" src="'+FAN+'" alt=""></div>'+
      '<div class="in-land"><div class="in-shade"></div><div class="in-air" aria-hidden="true">'+AIR+'</div>'+
        '<h2 class="in-title" aria-label="Ready for the adventure?"><span class="in-words" aria-hidden="true">'+lively('Ready for the adventure?')+'</span></h2>'+
        '<div class="in-ctl"><div class="in-track"><span class="in-rail" aria-hidden="true"><i class="in-fill"></i><i class="in-shine"></i></span>'+
          '<span class="in-chev" aria-hidden="true"><i></i><i></i><i></i></span><span class="in-goal" aria-hidden="true"><i>'+ART.palm+'</i></span>'+
          '<button class="in-knob" id="in-yes" aria-label="YES, swipe right"><span>YES</span></button></div>'+
        '<p class="in-hint">Swipe to travel to the islands!</p></div></div>'+
      '<button class="in-go" id="in-done" hidden>Let\u2019s go 🏝️'+TICK+'</button>'+
      '<button class="in-skip" id="in-skip">Skip</button>'+(gift?GIFT():'');
    document.body.appendChild(root);behind(true);(gift?$('#in-gift'):$('#in-yes')).focus({preventScroll:true});if(gift)$('#in-gift').addEventListener('click',unwrap);Song.load();if(gift&&Song.has())Song.ready().then(loaded);
    $('#in-skip').addEventListener('click',finish);
    $('#in-done').addEventListener('click',function(){buzz();finish()});
    knob();gestures();sound();size();window.addEventListener('resize',size);
    if(!RM){if(gift&&Song.has()){var mine=root;Song.ready().then(function(){if(root===mine)loadFilm()})}else loadFilm()}      // first the song, or the film takes the whole line
    if(!loading)loading=Promise.all(['map/map.json','map/life.json'].map(function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()})})).then(function(a){a[0].life=a[1];return a[0]}).catch(function(){loading=null;return null});
    var mine=root;loading.then(function(j){if(j&&root===mine){M=j;prepare()}});
  }
  function behind(off){[].forEach.call(document.body.children,function(e){if(e.matches('.top,main,nav'))e.inert=off})}
  function size(){if(!root)return;VW=root.clientWidth;VH=root.clientHeight;
    var k=Math.max(VW/FW,VH/FH),f=$('.in-fan').style;f.width=f.height=2*FANR*k+'px';f.left=(VW-FW*k)/2+(HUB[0]-FANR)*k+'px';f.top=(VH-FH*k)/2+(HUB[1]-FANR)*k+'px';   // on the nose, wherever the crop puts it
    if(M&&(stage==='land'||stage==='film')){home();draw()}if(stage==='done'){limit(cam);draw()}}

  // ---- sound ----
  // iPhones let a page make noise only after a real tap. A swipe does not count (WebKit bugs 212117, 248265), so opening the present is what wakes the sound. There is no sound button.
  function sound(){
    root.addEventListener('click',function(e){if(root&&!e.target.closest('.in-skip,.in-go')&&!$('.in-gift:not(.open)'))wake()});      // a present that is still closed wakes nothing
    document.addEventListener('visibilitychange',away);
  }
  function on(){return woke}
  function wake(){                                       // only ever call this from a tap
    if(!root||RM||woke)return;woke=true;var v=$('.in-vid'),playing=stage==='film'||stage==='arrival';
    if(Song.has()){later(function(){if(stage!=='land')return;v.muted=true;var q=v.play();function end(){if(stage==='land')v.pause()}if(q&&q.then)q.then(end,end);else end()},800);return}      // the song is on: the films stay silent pictures (song.js). Prepared after the tap, never in it
    try{navigator.audioSession.type='playback'}catch(e){}                                                        // also with the silent switch on, like the films
    if(playing)hush();else{v.muted=false;var p=v.play();if(p&&p.catch)p.catch(function(){});v.pause();v.muted=true}   // a video that was started once by a tap may speak from then on
    if(stage==='land')spin();
  }
  function hush(){var v=$('.in-vid');if(stage==='film'||stage==='arrival'){v.muted=Song.has()||!on();if(v.paused&&!v.ended)sing(v,false)}hum()}
  // play with sound if the phone lets us, else without; lift = called as a finger leaves the glass, which some phones do accept
  function sing(v,lift){
    if(Song.has()){v.muted=true;var s=v.play();if(s&&s.catch)s.catch(function(){});Song.film(stage==='arrival'?'landing':'flight',v);return}
    var a=navigator.userActivation;if((woke||(lift&&(!a||a.isActive))))v.muted=false;
    var p=v.play();if(p&&p.then)p.then(function(){if(root&&!v.muted&&!v.paused&&!woke){woke=true}},function(){
      if((stage!=='film'&&stage!=='arrival')||v.muted)return;v.muted=true;woke=false;v.play().catch(function(){})});
  }
  // the propeller purrs while the opening waits, louder and faster under the finger; then the film's own engine takes over
  function spin(){var C=window.AudioContext||window.webkitAudioContext,mine=root;if(!C||purr)return;
    try{var c=new C(),g=c.createGain();g.gain.value=0;g.connect(c.destination);if(c.resume)c.resume();var me=purr={c:c,g:g,s:null}}catch(e){return}
    fetch(PURR).then(function(r){if(!r.ok)throw 0;return r.arrayBuffer()}).then(function(b){return new Promise(function(y,n){c.decodeAudioData(b,y,n)})}).then(function(b){
      if(root!==mine||purr!==me||stage!=='land')return;var s=c.createBufferSource();s.buffer=b;s.loop=true;s.connect(g);s.start();me.s=s;hum(0)}).catch(function(){})}
  function hum(q){if(!purr||!purr.s)return;if(q!=null)purr.q=q;q=purr.q||0;var t=purr.c.currentTime,here=stage==='land'&&on();
    purr.g.gain.setTargetAtTime(here?(.45+.55*q)*1:0,t,stage==='land'?.12:.4);purr.s.playbackRate.setTargetAtTime(.9+.6*q,t,.12);
    if(stage!=='land'){try{purr.s.stop(t+2.5)}catch(e){}purr.s=null}}
  function away(){if(purr)try{purr.c[document.hidden?'suspend':'resume']()}catch(e){}}

  // ---- screen 1: the finger is the film's play head ----
  // Clips are fetched whole, so seeking never waits for the network. film: '' loading · 'ok' · 'no'
  var stop={};
  function clip(u){return urls[u]||(stop[u]=window.AbortController?new AbortController():{abort:function(){}},urls[u]=fetch(u,{signal:stop[u].signal}).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){return URL.createObjectURL(b)}).catch(function(e){delete urls[u];throw e}))}
  function loadFilm(){
    var v=$('.in-vid'),mine=root;film='';
    function use(u){if(root!==mine)return;v.muted=true;v.src=u;v.load();
      v.addEventListener('loadeddata',function(){if(film||root!==mine)return;film='ok';if(stage==='film')roll(false)});
      v.addEventListener('error',function(){if(root!==mine)return;if(stage==='arrival'){rise();return}if(stage==='map'){coming=false;return}film='no';if(stage==='film')toMap(false)});
      // iOS paints no frame until a video has played once: start it silently behind the still and stop at once
      var p=v.play();if(p&&p.then)p.then(function(){if(stage==='land'){v.pause();v.currentTime=0}},function(){})}
    clip(FILM).then(use).catch(function(){if(root!==mine)return;film='no';if(stage==='film')toMap(false)});
  }
  // Swipe right, from anywhere on the picture. The knob, the film and the drifting air all follow the finger.
  function knob(){
    var k=$('#in-yes'),land=$('.in-land'),track=$('.in-track'),scene=$('.in-scene'),v=$('.in-vid'),x0=null,id=null,moved=false,full=false,p=0,pulled=0,loop=0,trail=[],t0=0;
    var fill=$('.in-fill'),goal=$('.in-goal'),air=$('.in-air'),title=$('.in-title');
    function range(){return track.clientWidth-k.offsetWidth-10}
    function put(q,spring){p=q;var t=spring?'transform .5s cubic-bezier(.3,1.4,.5,1)':'none',x=q*range();
      [k,fill,goal,air,title].forEach(function(e){e.style.transition=spring?t+',opacity .3s':'none'});
      k.style.transform='translate3d('+x.toFixed(1)+'px,0,0)';fill.style.transform='translate3d('+(x-range()).toFixed(1)+'px,0,0)';
      goal.style.transform='scale('+(1+.22*seg(q,.45,1)).toFixed(3)+')';air.style.transform='translate3d('+(-q*VW*.8).toFixed(1)+'px,0,0)';title.style.transform='translate3d('+(-q*70).toFixed(1)+'px,0,0)';
      fade(title,+(1-clamp(q*1.8,0,1)).toFixed(3));fade(air,+(1-seg(q,.3,.9)).toFixed(3));fade($('.in-hint'),+(1-clamp(q*2.5,0,1)).toFixed(3));fade($('.in-chev'),+(1-clamp(q*3,0,1)).toFixed(3))}
    // ease the play head after the finger, one seek at a time
    function follow(){loop=0;if(!root||stage!=='land')return;var want=p*SCRUB;pulled=mix(pulled,want,.35);if(Math.abs(pulled-want)<.004)pulled=want;
      hum(pulled/SCRUB);if(film==='ok'&&!v.seeking&&Math.abs(v.currentTime-pulled)>.02){v.currentTime=pulled;if(!root.classList.contains('scrub'))v.addEventListener('seeked',function(){if(root&&(p||pulled||x0!=null))root.classList.add('scrub')},{once:true})}
      if(x0!=null||pulled!==want||(film==='ok'&&Math.abs(v.currentTime-pulled)>.02))loop=requestAnimationFrame(follow);else if(!p)rest()}
    function move(q,spring){put(q,spring);if(!loop&&!RM)loop=requestAnimationFrame(follow)}
    // the picture breathes while it waits; under the finger it settles, without a jump, to exactly the size of the film
    function hold(){track.classList.remove('hop');root.classList.add('held');if(!scene.classList.contains('idle'))return;
      scene.style.transition='none';scene.style.transform=getComputedStyle(scene).transform;scene.classList.remove('idle');void scene.offsetWidth;scene.style.transition='transform .5s ease-out';scene.style.transform='none'}
    function rest(){if(stage!=='land')return;root.classList.remove('held','scrub');scene.classList.add('idle')}      // back to the picture with the turning propeller
    function done(){full=true;put(1,true);buzz(true);if(RM)still();else{stage='film';root.classList.add('off');hum();roll(false)}}
    land.addEventListener('pointerdown',function(e){if(stage!=='land'||x0!=null)return;x0=e.clientX;id=e.pointerId;moved=full=false;trail=[[t0=e.timeStamp,x0]];try{land.setPointerCapture(id)}catch(x){}});
    land.addEventListener('pointermove',function(e){if(x0==null||full||e.pointerId!==id)return;var d=e.clientX-x0;if(!moved){if(Math.abs(d)<6)return;moved=true;hold()}
      trail.push([e.timeStamp,e.clientX]);while(trail.length>2&&e.timeStamp-trail[0][0]>90)trail.shift();
      var q=clamp(d/range(),0,1);if(q>=.97)done();else move(q,false)});
    land.addEventListener('pointerup',function(e){if(x0==null||e.pointerId!==id)return;x0=null;if(full){if(stage==='film')roll(true);return}
      if(!moved){pop(track,'hop');return}                                                              // a tap only shows which way to swipe
      var a=trail[0],last=trail[trail.length-1],speed=(e.clientX-a[1])/Math.max(16,e.timeStamp-a[0]);           // at the end, or over the whole swipe: a quick one often slows
      speed=e.timeStamp-last[0]>100?0:Math.max(speed,p*range()/Math.max(16,e.timeStamp-t0));                    // down just before the finger lifts. Resting first means no
      if(p>=.85||(p>=.5&&speed>.5)){done();if(stage==='film')roll(true)}else move(0,true)});            // nearly there, or a real flick: let it go
    land.addEventListener('pointercancel',function(e){if(e.pointerId!==id)return;x0=null;if(!full)move(0,true)});
    k.addEventListener('click',function(e){if(e.detail!==0||stage!=='land'||x0!=null)return;var a=null;hold();      // keyboard and VoiceOver cannot swipe: do it for them
      requestAnimationFrame(function run(t){if(stage!=='land')return;if(a==null)a=t;var q=(t-a)/900;if(q>=1){done();if(stage==='film')roll(true)}else{move(q,false);requestAnimationFrame(run)}})});
  }

  // ---- screen 2: the film runs on from where the finger left it ----
  function roll(lift){
    var v=$('.in-vid');if(film==='no'){toMap();return}
    if(!v._on){v._on=1;var seen=false,lastT=-1,stuck=0;
      v.addEventListener('timeupdate',function(){if(!seen&&stage==='film'){seen=true;root.classList.add('film')}
        if(stage==='arrival'&&v.currentTime>0&&!root.classList.contains('arrive'))root.classList.add('arrive')});
      v.addEventListener('ended',function(){if(stage==='film')toMap();else if(stage==='arrival')rise()});
      (function watch(){later(function(){if(stage!=='film')return;stuck=v.currentTime===lastT?stuck+1:0;lastT=v.currentTime;if(stuck>=(film?8:20))toMap();else watch()},500)})();}
    if(!film)return;                                     // still loading: loadeddata calls back
    sing(v,lift);
  }

  // ---- screen 3: the map ----
  // The film ends on the map itself, plane included, so the map lies ready underneath in exactly the same place and the film just lets go.
  function toMap(){
    if(stage!=='film')return;stage='wait';var v=$('.in-vid');try{v.pause()}catch(e){}
    ready(function(){var t0=performance.now();if(!fed){fed=true;if(stop[FILM])stop[FILM].abort();draw()}      // too slow for the film: leave the line to the map
      (function wait(){if(!root||stage!=='wait')return;
      if((imgs.uae.state!==2||!P.plane.rot.complete)&&performance.now()-t0<4000){later(wait,60);return}      // hold the last frame until the picture under it is there
      home();T=0;story(T);draw();$('.in-scene').style.transition='';root.classList.add('mapon');
      stage='map';speed=1;fired={};last=0;raf=requestAnimationFrame(tick);later(nextFilm,450)})()});
  }

  // ---- on landing in Cebu: the scooter film opens out of the pin. Its camera rises over the palms, and the map takes that over ----
  // It plays in the same video element: iPhones let that one speak, because the swipe started it.
  var coming=false;
  function nextFilm(){if(!root||RM)return;var v=$('.in-vid'),mine=root;coming=false;
    $('.in-land').style.display='none';                  // or its letters and glints keep moving, unseen, under the map
    root.classList.remove('film','scrub');$('.in-scene').classList.add('second');$('.in-first').hidden=$('.in-fan').hidden=true;$('.in-rise').src=STILL;
    clip(ARRIVE).then(function(u){if(root!==mine||stage!=='map')return;
      v.addEventListener('loadedmetadata',function(){if(root===mine)coming=true},{once:true});v.src=u;v.load()}).catch(function(){})}
  function arrival(){
    var v=$('.in-vid'),s=$('.in-scene'),r=$('.in-rise'),p=P.pin.CEB;P.met=1;T=S.land;P.low=copy(cam);
    if(RM||!coming&&!r.naturalWidth)return;               // nothing to show: the map simply goes on
    stage='arrival';Song.duck(true);s.style.transform='';s.style.transformOrigin=p.sx.toFixed(1)+'px '+p.sy.toFixed(1)+'px';
    // the whole 2:3 frame, also the sides a tall phone cuts off: they come into view as the picture shrinks
    var fw=Math.max(VW,VH*2/3),fh=fw*1.5,x=-(fw-VW)*.3,y=(VH-fh)/2;P.dot=[x+fw*.497,y+fh*.5];
    [v,r].forEach(function(e){e.style.cssText='width:'+fw+'px;height:'+fh+'px;left:'+x+'px;top:'+y+'px'});
    if(coming){v.muted=Song.has()||!on();sing(v,false);later(function(){if(stage==='arrival'&&!root.classList.contains('arrive'))rise()},2500)}
    else{root.classList.add('arrive','pic');later(rise,2000)}
    later(function(){if(stage!=='arrival'||!root.classList.contains('arrive'))return;    // behind the film, the map dives into the green hills
      var m=merc(HILLS[0],HILLS[1]);P.low={cx:m[0],cy:m[1],w:Math.min(.00026,.00055*VW/VH)};story(T);draw()},1100);
  }
  function rise(){
    if(stage!=='arrival')return;var s=$('.in-scene');s.style.transformOrigin=P.dot[0].toFixed(1)+'px '+P.dot[1].toFixed(1)+'px';
    Song.duck(false);root.classList.add('rise');stage='map';speed=1;later(function(){try{$('.in-vid').pause()}catch(e){}root.classList.remove('arrive','rise','pic')},1500);
  }
  function ready(go){var mine=root;(loading||Promise.resolve(null)).then(function(j){if(root!==mine)return;if(!j){finish();return}if(!M){M=j;prepare()}go()})}
  function still(){                                      // Reduce Motion: fade to the finished map
    stage='wait';ready(function(){stage='map';T=TEND;speed=1;P.met=1;story(T);last=0;root.classList.add('mapon');raf=requestAnimationFrame(tick)});
  }

  // the camera of the last film frame, cropped by this screen the way object-fit:cover crops the film
  function home(){var s=Math.max(VW/FW,VH/FH),m=merc(ENDCAM[0],ENDCAM[1]);P.film=s;P.dxb={cx:m[0],cy:m[1],w:ENDCAM[2]/360*VW/(FW*s)};cam=copy(P.dxb);
    if(P.plane){P.from=[VW/2+(MID[0]-FW/2)*s,VH/2+(MID[1]-FH/2)*s];story(0)}}
  function copy(c){return {cx:c.cx,cy:c.cy,w:c.w}}
  function merc(lon,lat){return [(lon+180)/360,(1-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/Math.PI)/2]}
  function greatCircle(a,b,n){
    function v(p){var o=p[0]*Math.PI/180,l=p[1]*Math.PI/180;return [Math.cos(l)*Math.cos(o),Math.cos(l)*Math.sin(o),Math.sin(l)]}
    var A=v(a),B=v(b),w=Math.acos(A[0]*B[0]+A[1]*B[1]+A[2]*B[2]),out=[];
    for(var i=0;i<=n;i++){var s=Math.sin((1-i/n)*w)/Math.sin(w),t=Math.sin(i/n*w)/Math.sin(w),x=s*A[0]+t*B[0],y=s*A[1]+t*B[1],z=s*A[2]+t*B[2];
      out.push(merc(Math.atan2(y,x)*180/Math.PI,Math.asin(z)*180/Math.PI))}
    return out;
  }
  function arc(a,b,bend,n){var mx=(a[0]+b[0])/2-(b[1]-a[1])*bend,my=(a[1]+b[1])/2+(b[0]-a[0])*bend,out=[];
    for(var i=0;i<=n;i++){var t=i/n,u=1-t;out.push([u*u*a[0]+2*u*t*mx+t*t*b[0],u*u*a[1]+2*u*t*my+t*t*b[1]])}return out}
  function along(pts,p){var f=clamp(p,0,1)*(pts.length-1),i=Math.min(pts.length-2,f|0),t=f-i;return [mix(pts[i][0],pts[i+1][0],t),mix(pts[i][1],pts[i+1][1],t)]}
  function inner(n){var b=M.maps[n].merc,x=n==='flight'?0:(b[2]-b[0])*FEATHER,y=n==='flight'?0:(b[3]-b[1])*FEATHER;return [b[0]+x,b[1]+y,b[2]-x,b[3]-y]}

  function add(cls,html,xy){var e=document.createElement('div');e.className='in-it '+cls;e.innerHTML=html||'';$('.in-over').appendChild(e);var o={el:e,x:xy?xy[0]:0,y:xy?xy[1]:0,on:false};items.push(o);return o}
  function show(o,on){if(o.on!==on){o.on=on;o.el.classList.toggle('on',on)}}

  function prepare(){
    var pl=M.places,at=function(k){return pl[k].merc};
    items=[];legs=[];drawn='';decor=[];imgs={};life=[];friends=[];spots=[];faunaAt=0;round=0;$('.in-over').innerHTML='';$('.in-imgs').innerHTML='';
    // the island view: El Nido to Siargao fills just over half the screen, so the labels fit beside them
    var span=at('IAO')[0]-at('ENI')[0];P.ph={cx:at('ENI')[0]+span*.48,cy:(at('ENI')[1]+at('IAO')[1])/2-span*.1,w:span/.6};
    P.ceb={cx:at('CEB')[0],cy:at('CEB')[1],w:Math.min(.0042,.0062*VW/VH)};P.low=copy(P.ceb);P.met=0;
    Object.keys(M.maps).forEach(function(n){var e=document.createElement('img');e.alt='';e.decoding='async';e.draggable=false;e.dataset.map=n;
      e.style.width=M.maps[n].w+'px';e.style.height=M.maps[n].h+'px';if(n==='flight')e.className='base';$('.in-imgs').appendChild(e);imgs[n]={el:e,state:0}});
    // fetch (not decode) what the story needs while they watch the film. One after the other and the film first: on 4G they would starve it
    fed=false;
    ['uae','gulf','flight','philippines','cebu-wide','cebu'].reduce(function(p,n){return p.then(function(){return root&&fetch(M.maps[n].src).then(function(r){return r.blob()}).catch(function(){})})},RM?Promise.resolve():clip(FILM).catch(function(){}).then(function(){fed=true;if(root&&M&&(stage==='land'||stage==='film'))draw()}))
      .then(function(){if(root&&!RM)return clip(ARRIVE)}).catch(function(){}).then(function(){keep(M)});

    DECOR.forEach(function(d,i){var b=M.maps[d[0]].merc,o=add('in-'+d[1],'<div class="in-drift" style="animation-delay:-'+i*1.7+'s">'+(d[1]==='boat'?BOAT:CLOUD)+'</div>',[mix(b[0],b[2],d[2]),mix(b[1],b[3],d[3])]);o.host=d[0];decor.push(o)});
    // living things: waves, palms, sea animals; 'land' and 'sea' are places where a friend may turn up
    M.life.forEach(function(d,i){var k=d[1],o;if(k==='land'||k==='sea'){spots.push({host:d[0],sea:k==='sea',x:d[2],y:d[3]});return}
      o=add('in-'+k,'<div class="in-'+k+'er" style="animation-delay:-'+(i*1.37%7).toFixed(2)+'s">'+ART[k]+'</div>',[d[2],d[3]]);o.host=d[0];o.pad=30;life.push(o)});
    function leg(a,b,pts,col,n){var L={pts:pts,dots:[],cls:col,rev:0,len:0};for(var i=1;i<pts.length;i++)L.len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
      for(i=0;i<=n;i++)L.dots.push(along(pts,i/n));legs.push(L)}
    leg('DXB','CEB',greatCircle(pl.DXB.lonlat,pl.CEB.lonlat,240),'w',240);
    leg('CEB','ENI',arc(at('CEB'),at('ENI'),.03,48),'p',64);
    leg('ENI','CEB',arc(at('ENI'),at('CEB'),.22,48),'p',64);
    leg('CEB','IAO',arc(at('CEB'),at('IAO'),.22,32),'y',32);
    P.pin={};['DXB','CEB','ENI','IAO'].forEach(function(k){P.pin[k]=add('in-pin','<b></b>',at(k))});
    P.lab={DXB:add('in-lab b','<span>Dubai</span>',at('DXB')),CEB:add('in-lab l','<span><b>1</b>Cebu</span>',at('CEB')),ENI:add('in-lab b','<span><b>2</b>El Nido</span>',at('ENI')),
      IAO:add('in-lab b','<span><b>3</b>Siargao</span>',at('IAO'))};
    var one=function(w){return '<button class="in-head '+w+'" aria-label="'+esc(nm(w==='him'?'a':'b'))+'"><span><img src="map/'+w+'.webp" alt=""><img class="shut" src="map/'+w+'-blink.webp" alt=""></span>'+TICK+'</button>'},F='<div class="in-pair"><s></s>'+one('him')+one('her')+'</div>';
    // the faces stand where the trip is today: Cebu before it starts and on day 1, then El Nido, then Siargao
    P.now=todayIdx>=1&&todayIdx<=4?'ENI':todayIdx>=5&&todayIdx<=9?'GL':'CEB';P.faceS=add('in-face',F,at(P.now));
    P.faceS.el.querySelectorAll('.in-head').forEach(function(b){b.addEventListener('click',function(){buzz(true);pop(b,'hey');hearts(b)})});
    P.plane=add('in-plane','<img src="map/plane.webp" alt="">',at('DXB'));var i=P.plane.rot=P.plane.el.firstChild;i.style.cssText='width:'+(BOX[2]-BOX[0])+'px;left:'+(BOX[0]-MID[0])+'px;top:'+(BOX[1]-MID[1])+'px;transform-origin:'+(MID[0]-BOX[0])+'px '+(MID[1]-BOX[1])+'px';

    home();draw();
  }

  // ---- story: everything is a function of T, so a tap can simply run the clock faster ----
  var S={fly:[.45,6.2],land:6.5,rise:[6.5,8.6],legs:[[8.8,9.6],[9.85,10.65],[10.9,11.7]]};
  var BIG=.15,SMALL=.105,TINY=.08;                 // the plane, in film-frame scale: over the sea · between the islands · afterwards
  function once(k,f){if(!fired[k]){fired[k]=1;f()}}
  function story(t){
    var pos,ahead,at,g=seg(t,S.fly[0],S.fly[1]),f=g*g*g*(g*(6*g-15)+10),here=along(legs[0].pts,f),fw=Math.min(FLYW,.97*MAXH*VW/VH);
    var up=soft(seg(t,S.fly[0]-.2,S.fly[0]+1.7)),on=soft(seg(t,S.fly[0],S.fly[0]+.7)),down=soft(seg(t,S.fly[1]-1.5,S.fly[1]+.15));
    var c={cx:mix(P.dxb.cx,here[0],on),cy:mix(P.dxb.cy,here[1],on),w:Math.exp(mix(Math.log(P.dxb.w),Math.log(fw),up))};
    if(t<S.land)cam={cx:mix(c.cx,P.ceb.cx,down),cy:mix(c.cy,P.ceb.cy,down),w:Math.exp(mix(Math.log(c.w),Math.log(P.ceb.w),down))};
    else{var L0=P.low,r=soft(seg(t,S.rise[0],S.rise[1])),w=Math.exp(mix(Math.log(L0.w),Math.log(P.ph.w),r)),m=(w-L0.w)/(P.ph.w-L0.w);cam={cx:mix(L0.cx,P.ph.cx,m),cy:mix(L0.cy,P.ph.cy,m),w:w}}
    at=here;pos=along(legs[0].pts,Math.min(f,.99));ahead=along(legs[0].pts,Math.min(1,f+.01));legs[0].rev=f;
    S.legs.forEach(function(g,i){var q=soft(seg(t,g[0],g[1])),L=legs[i+1].pts;legs[i+1].rev=t>=g[0]?q:-1;if(t>=g[0]){at=along(L,q);pos=along(L,Math.min(q,.95));ahead=along(L,q+.05)}});
    limit(cam);
    // it starts exactly where the film left it, then shrinks onto the route as the camera rises
    var k=VW/cam.w,rest=1-up;steer(at,pos,ahead,Math.exp(mix(mix(Math.log(P.film),Math.log(BIG),up),Math.log(SMALL),down)),up);
    P.plane.dx=rest*(P.from[0]-((at[0]-cam.cx)*k+VW/2));P.plane.dy=rest*(P.from[1]-((at[1]-cam.cy)*k+VH/2));
    var dub=t>=S.fly[0]+1.3;alive=t>S.fly[0];
    show(P.pin.IAO,t>=S.legs[2][1]);show(P.pin.DXB,dub);show(P.lab.DXB,dub);
    show(P.plane,t<S.legs[2][1]+.15);
    show(P.pin.CEB,t>=S.fly[1]-.05);show(P.lab.CEB,t>=S.fly[1]-.05);
    show(P.pin.ENI,t>=S.legs[0][1]);show(P.lab.ENI,t>=S.legs[0][1]);
    show(P.lab.IAO,t>=S.legs[2][1]);show(P.faceS,t>=(P.now==='CEB'?S.rise[1]:S.legs[P.now==='ENI'?0:2][1])+.12);
    if(RM)return;
    if(alive)once('go',function(){root.classList.add('lit');buzz()});if(t>=S.fly[1]-.05)once('ceb',buzz);
    S.legs.forEach(function(g,i){if(t>=g[1])once('l'+i,buzz)});
  }
  var alive=false;
  function steer(at,a,b,size,turn){var o=P.plane;o.x=at[0];o.y=at[1];o.dx=o.dy=0;o.rot.style.transform='rotate('+(turn*(Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI-TILT)).toFixed(2)+'deg) scale('+size.toFixed(4)+')'}
  // once the story is told the little plane keeps hopping between the islands
  var HOPS=[[1,0,4.2],[2,5,9.2],[3,10,13],[3,14,17,1]],ROUND=18;
  function patrol(){if(clock<P.since)return;var t=(clock-P.since)%ROUND,on=false;HOPS.forEach(function(h){if(t<h[1]||t>h[2])return;on=true;var q=soft(seg(t,h[1],h[2])),L=legs[h[0]].pts,d=.04;if(h[3]){q=1-q;d=-d}
      steer(along(L,q),along(L,clamp(q-d,0,1)),along(L,clamp(q+d,0,1)),TINY,1)});show(P.plane,on);place(P.plane)}

  // ---- the friends: capybaras and quokkas on land, dolphins and turtles at sea ----
  // They are there the moment the plane lands, at random places far from each other, and stay until tapped: a buzz, hearts, gone.
  // When the last one is found, a new group turns up somewhere else.
  var faunaAt=0,round=0,again=0,NAMES={capy:'Capybara',quok:'Quokka',dolphin:'Dolphin',turtle:'Turtle'};
  function pal(kind,i){var sea=kind==='dolphin'||kind==='turtle';return '<button class="in-peek" aria-label="'+NAMES[kind]+'">'+(sea?'<span class="in-foam"><i></i><i></i></span>':'')+'<span class="in-body" style="animation-delay:-'+(i*1.3).toFixed(1)+'s">'+ART[kind]+'</span>'+(sea?'':'<span class="in-bush">'+ART.bush+'</span>')+TICK+'</button>'}
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a}
  function gather(){
    var c=stage==='map'?P.ph:cam,k=VW/c.w,sc=function(p){return [(p.x-c.cx)*k+VW/2,(p.y-c.cy)*k+VH/2]},busy=[[VW-96,0,VW,70],[VW/2-105,VH-130,VW/2+105,VH]];
    // keep clear of every sign, also the ones that appear later in the story
    ['CEB','ENI','IAO'].forEach(function(n){var p=sc(P.lab[n]),w=P.lab[n].el.firstChild.offsetWidth,r=n==='CEB'?p[0]+6:p[0]+w/2;busy.push([r-w,p[1]-12,r,p[1]+50],[p[0]-12,p[1]-12,p[0]+12,p[1]+12])});
    var f=sc(P.faceS);busy.push([f[0]-64,f[1]-92,f[0]+64,f[1]]);
    decor.concat(life).forEach(function(o){if(o.host!=='philippines'||/in-wave/.test(o.el.className))return;var p=sc(o),w=/palm/.test(o.el.className)?12:/boat/.test(o.el.className)?22:44;busy.push([p[0]-w,p[1]-24,p[0]+w,p[1]+(w>12?20:2)])});
    var open=spots.map(function(s){var p=sc(s);return {s:s,x:p[0],y:p[1]}}).filter(function(p){var r=(M.maps[p.s.host].merc[2]-M.maps[p.s.host].merc[0])/c.w;
      return p.s.last!==round&&(r>.75&&r<6||p.s.host==='flight')&&p.x>34&&p.x<VW-34&&p.y>66&&p.y<VH-20&&!busy.some(function(b){return p.x+29>b[0]&&p.x-29<b[2]&&p.y+6>b[1]&&p.y-52<b[3]})});
    // one of each, then one more on land and one more at sea, never closer than gap; the first random group that fits wins
    var best=[],gap=Math.min(120,VW*.3);
    for(var n=0;n<80&&best.length<6;n++){var got=[];shuffle(['capy','quok','dolphin','turtle']).concat(shuffle([['capy','quok'][Math.random()*2|0],['dolphin','turtle'][Math.random()*2|0]])).forEach(function(kind){
        var top=null,far=-1;shuffle(open.filter(function(p){return p.s.sea===(kind==='dolphin'||kind==='turtle')})).slice(0,6).forEach(function(p){
          var d=got.reduce(function(m,q){return Math.min(m,Math.hypot(p.x-q.p.x,p.y-q.p.y))},1e6);if(d>far){far=d;top=p}});
        if(top&&far>=gap)got.push({p:top,kind:kind})});
      if(got.length>best.length)best=got}
    round++;friends.forEach(function(o){o.el.remove();items.splice(items.indexOf(o),1)});
    friends=best.map(function(g,i){var sea=g.p.s.sea,o=add('in-pal'+(sea?' sea '+g.kind:''),pal(g.kind,i),[g.p.s.x,g.p.s.y]);
      g.p.s.last=round;o.el.style.setProperty('--d',i*.07+'s');o.el.firstChild.addEventListener('click',function(){caught(o)});place(o);void o.el.offsetWidth;return o});
  }
  function fauna(){
    if(T<S.land)return;
    if(!round||(again&&clock>again)){again=0;gather()}
    var signs=[].map.call(root.querySelectorAll('.in-lab.on>span,.in-face.on .in-pair'),function(e){return e.getBoundingClientRect()});
    friends.forEach(function(o){if(o.gone)return;var x=(o.x-cam.cx)*VW/cam.w+VW/2,y=(o.y-cam.cy)*VW/cam.w+VH/2;
      show(o,x>-30&&x<VW+30&&y>-10&&y<VH+60&&!signs.some(function(s){return x+29>s.left&&x-29<s.right&&y+6>s.top&&y-52<s.bottom}));if(o.on)place(o)});
  }
  function caught(o){if(!o.on||o.gone)return;o.gone=true;buzz(true);o.el.firstChild.classList.add('bye');hearts(o.el.firstChild);
    later(function(){if(root)show(o,false)},950);if(friends.every(function(f){return f.gone}))again=clock+2.2}
  function pop(e,c){e.classList.remove(c);void e.offsetWidth;e.classList.add(c)}
  function hearts(e){for(var i=0;i<5;i++){var h=document.createElement('span');h.className='in-heart';h.innerHTML=HEART;h.style.setProperty('--x',(i-2)*17+(Math.random()*8-4)+'px');h.style.setProperty('--y',-46-Math.random()*26+'px');h.style.animationDelay=i*.04+'s';e.appendChild(h);setTimeout(function(x){x.remove()},1000,h)}}


  function limit(c){var b=M.maps.flight.merc,r=VH/VW;c.w=Math.min(c.w,MAXH/r,b[2]-b[0]);var h=c.w*r;c.cx=clamp(c.cx,b[0]+c.w/2,b[2]-c.w/2);c.cy=clamp(c.cy,b[1]+h/2,b[3]-h/2);return c}
  function view(c){var h=c.w*VH/VW;return [c.cx-c.w/2,c.cy-h/2,c.cx+c.w/2,c.cy+h/2]}
  function cover(v,not){var best='flight';Object.keys(M.maps).forEach(function(n){var b=inner(n);if(n!==not&&b[0]<=v[0]&&b[1]<=v[1]&&b[2]>=v[2]&&b[3]>=v[3])best=n});return best}
  function sharp(c){c.w=Math.max(c.w,.003);                                     // for fingers only: stop zooming in when the best image runs out of pixels
    for(var i=0;i<12;i++){var n=cover(view(c)),m=M.maps[n],need=VW/(2.2*m.w/(m.merc[2]-m.merc[0]));if(c.w>=Math.min(need,.0179))return c;c.w*=1.12;limit(c)}return c}

  // ---- images: at most MAXIMG hold a picture; the rest have no src, so iOS can drop their pixels ----
  function pick(){
    if(!fed&&!RM&&(stage==='land'||stage==='film'))return;      // the film first, see prepare()
    var v=view(cam),base=cover(v),near=[];
    Object.keys(M.maps).forEach(function(n){if(n===base)return;var b=M.maps[n].merc,r=(b[2]-b[0])/cam.w;
      if(r<.25||r>5||b[2]<v[0]||b[0]>v[2]||b[3]<v[1]||b[1]>v[3])return;near.push([Math.abs(Math.log(r/1.3)),n])});
    near.sort(function(a,b){return a[0]-b[0]});var want=[base].concat(near.map(function(x){return x[1]})),under=cover(v,base),held=0;
    if(want.indexOf(under)<0)want.push(under);want=want.slice(0,MAXIMG);      // a spare slot holds the next layer down, ready for the zoom out
    Object.keys(imgs).forEach(function(n){var i=imgs[n];if(i.state&&want.indexOf(n)<0&&i.state!==3){i.state=3;fade(i.el,0);i.t=setTimeout(function(){i.state=0;i.el.removeAttribute('src')},260)}
      if(i.state===3&&want.indexOf(n)>=0){clearTimeout(i.t);i.state=2;fade(i.el,1)}if(i.state)held++});
    want.forEach(function(n){var i=imgs[n];if(i.state||held>=MAXIMG)return;held++;i.state=1;i.el.src=M.maps[n].src;
      var ok=function(){if(i.state===1){i.state=2;fade(i.el,1)}};i.el.decode?i.el.decode().then(ok,function(){if(i.el.complete&&i.el.naturalWidth)ok()}):(i.el.onload=ok)});
  }

  function place(o){var k=VW/cam.w;o.sx=(o.x-cam.cx)*k+VW/2+(o.dx||0);o.sy=(o.y-cam.cy)*k+VH/2+(o.dy||0);shift(o.el,'translate3d('+o.sx.toFixed(1)+'px,'+o.sy.toFixed(1)+'px,0)')}
  function draw(){
    var k=VW/cam.w,ox=VW/2-cam.cx*k,oy=VH/2-cam.cy*k;
    pick();
    Object.keys(imgs).forEach(function(n){var i=imgs[n];if(!i.state)return;var b=M.maps[n].merc;
      shift(i.el,'translate3d('+(b[0]*k+ox).toFixed(2)+'px,'+(b[1]*k+oy).toFixed(2)+'px,0) scale('+((b[2]-b[0])*k/M.maps[n].w).toFixed(6)+')')});
    decor.forEach(function(o){var b=M.maps[o.host].merc,r=(b[2]-b[0])/cam.w,x=o.x*k+ox,y=o.y*k+oy;show(o,alive&&imgs[o.host].state===2&&r>.75&&r<5.2&&x>-60&&y>-40&&x<VW+60&&y<VH+40)});
    life.forEach(function(o){var b=M.maps[o.host].merc,r=(b[2]-b[0])/cam.w,x=o.x*k+ox,y=o.y*k+oy;show(o,alive&&imgs[o.host].state===2&&r>.75&&r<5.2&&x>-o.pad&&y>-o.pad&&x<VW+o.pad&&y<VH+o.pad)});   // off screen = not animating
    items.forEach(function(o){if(!o.on&&!o.was)return;o.was=o.on;place(o)});
    route(k,ox,oy);
  }
  // The dotted route is painted on one canvas: as 400 separate elements it made the whole map stutter.
  var INK={w:'#fff',p:'#ff7fae',y:'#ffd45e'},drawn='',dotted=0;
  function route(k,ox,oy){
    var now=[cam.cx,cam.cy,cam.w,VW,VH].concat(legs.map(function(L){return L.rev})).join();if(now===drawn)return;drawn=now;
    var c=$('.in-route'),d=Math.min(2,window.devicePixelRatio||1),W=Math.round(VW*d),H=Math.round(VH*d),g=c.getContext('2d');
    if(c.width!==W||c.height!==H){c.width=W;c.height=H}else if(dotted)g.clearRect(0,0,W,H);
    dotted=0;
    legs.forEach(function(L){if(!(L.rev>0))return;         // even dots at every zoom: use every 2nd, 4th… when they would crowd
      var n=L.dots.length-1,gap=L.len*k/n,step=1,at=[];while(gap*step<9&&step<16)step*=2;
      for(var i=0;i<=n&&i/n<=L.rev;i+=step){var x=L.dots[i][0]*k+ox,y=L.dots[i][1]*k+oy;if(x>-9&&y>-9&&x<VW+9&&y<VH+9)at.push(x*d,y*d)}
      if(!at.length)return;dotted+=at.length/2;
      [['rgba(0,25,45,.28)',3.1,1],[INK[L.cls],2.5,0]].forEach(function(s){g.fillStyle=s[0];g.beginPath();for(var i=0;i<at.length;i+=2){g.moveTo(at[i]+s[1]*d,at[i+1]+s[2]*d);g.arc(at[i],at[i+1]+s[2]*d,s[1]*d,0,7)}g.fill()})});
    c.dataset.dots=dotted;
  }

  function tick(now){
    if(!root)return;raf=requestAnimationFrame(tick);
    var dt=last?Math.min(.05,(now-last)/1000):0;last=now;clock+=dt;
    if(stage==='map'){T=Math.min(TEND,T+dt*speed);story(T);draw();if(T>=S.land&&!P.met)arrival();else if(T>=TEND)arrived()}
    else if(stage==='arrival'){if(clock-seenAt>.2){seenAt=clock;draw()}}
    else if(stage==='done'){if(dirty||clock-seenAt>.3){dirty=false;seenAt=clock;draw()}if(!RM)patrol()}      // the regular redraw lets a waiting picture in, and puts it in place
    if((stage==='map'||stage==='done')&&clock-faunaAt>.2){faunaAt=clock;fauna()}
  }
  var dirty=false,seenAt=0;
  function arrived(){stage='done';dirty=true;P.since=clock+1.5;root.classList.add('done');$('.in-map').removeAttribute('aria-hidden');var b=$('#in-done');b.hidden=false;$('#in-skip').hidden=true}

  // ---- fingers: tap = faster during the story; drag and pinch once it is over ----
  function gestures(){
    var pts={},down=null;
    function list(){return Object.keys(pts).map(function(k){return pts[k]})}
    root.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;pts[e.pointerId]=[e.clientX,e.clientY];down=[e.clientX,e.clientY]});
    root.addEventListener('pointermove',function(e){var p=pts[e.pointerId];if(!p||stage!=='done')return;var a=list(),k=VW/cam.w;
      if(a.length===1){cam.cx-=(e.clientX-p[0])/k;cam.cy-=(e.clientY-p[1])/k;pts[e.pointerId]=[e.clientX,e.clientY]}
      else{var d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),m0=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2];pts[e.pointerId]=[e.clientX,e.clientY];a=list();
        var d1=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),m1=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2];if(d0<1||d1<1)return;
        var gx=cam.cx+(m0[0]-VW/2)/k,gy=cam.cy+(m0[1]-VH/2)/k;cam.w*=d0/d1;limit(cam);sharp(cam);k=VW/cam.w;cam.cx=gx-(m1[0]-VW/2)/k;cam.cy=gy-(m1[1]-VH/2)/k}
      limit(cam);sharp(cam);dirty=true});
    function up(e){var had=pts[e.pointerId];delete pts[e.pointerId];if(had&&e.type==='pointerup'&&!RM&&down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<12){if(stage==='map')speed=3;else if(stage==='arrival'&&(woke||!coming))rise()}}      // a first tap on the scooter film turns its sound on, the next one ends it
    root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
  }

  // keep every map picture on the phone for the boat (the first visit runs before the service worker is in charge)
  function keep(m){if(!window.caches||!m)return;var u=['map/map.json','map/life.json'].concat(Song.has()?Song.files():[]).concat(Object.keys(m.maps).map(function(n){return m.maps[n].src}));
    caches.open('isla-art').then(function(c){return u.reduce(function(p,x){return p.then(function(){return c.match(x)}).then(function(h){if(!h)return c.add(x)}).catch(function(){})},Promise.resolve())}).catch(function(){})}
  // also on a phone that opens straight into the app and never plays the opening: once, quietly, when the app has settled
  function stock(){setTimeout(function(){if(!root&&window.caches&&navigator.onLine!==false)fetch('map/map.json').then(function(r){return r.json()}).then(keep).catch(function(){})},2500)}

  function finish(){
    if(!root)return;keep(M);timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(raf);window.removeEventListener('resize',size);
    LS.introSeen=SEEN;lsSave();document.removeEventListener('visibilitychange',away);
    if(purr){try{purr.c.close()}catch(e){}purr=null}woke=false;if(Song.has())Song.app();else try{navigator.audioSession.type='auto'}catch(e){}
    var v=$('.in-vid');try{v.pause();v.removeAttribute('src');v.load()}catch(e){}
    behind(false);var r=root;root=null;stage='';M=null;P={};alive=coming=false;r.classList.add('out');document.documentElement.classList.remove('in-open');setTimeout(function(){r.remove()},400);
    if(document.body.classList.contains('onmap'))Home.on(true);           // replayed from the map: it comes back once these pictures are gone
  }
  function start(wrapped){if(root)return;gift=wrapped===true;Home.on(false);stage='land';document.documentElement.classList.add('in-open');build();var a=navigator.userActivation;if(!gift&&a&&a.isActive){Song.opening();wake();later(help,3000)}}      // Replay is a tap already
  function next(){if(mustAdd())gate();else if(LS.introSeen!==SEEN&&bareOpen)start(true);else stock()}
  function auto(){if(mayHello()&&(TEST||LS.hello!==HELLO))hello();else next();document.documentElement.classList.remove('opening')}      // 'opening' is the picture build.py shows until here
  window.__intro=function(){return {stage:stage,t:T,film:film,cam:root&&M?copy(cam):null,sound:on(),purr:purr&&purr.s&&purr.c.state==='running'?purr.g.gain.value:0}};       // read-only, for tests
  return {start:start,auto:auto,finish:finish,open:function(){return !!root},kit:{ART:ART,CLOUD:CLOUD,BOAT:BOAT,merc:merc,buzz:buzz,pop:pop,hearts:hearts,pal:pal}};      // kit: shared with home.js
})();
(function(){var b=document.getElementById('replayintro');if(b)b.addEventListener('click',function(){Intro.start(Song.has())}      /* with the song: the present again, it waits until the song is there */);Intro.auto();Song.wire();if(document.body.classList.contains('onmap')&&!Intro.open())Home.on(true)})();

// ---- Intro: swing still → (film, once uploaded) → "Swipe to travel" → fly to the map → app ----
// Film: docs/intro/film.mp4 (9:16). Plays automatically once per phone when the file exists; replay from Info.
var Intro=(function(){
  var FILM='intro/film.mp4',SWING='intro/swing.webp',MAP='intro/map.webp';
  // pin anchors as fractions of map.webp (1024x1536), from art/intro/README.md
  var PIN={dxb:[.16,.10],ceb:[.52,.57],eln:[.13,.45],iao:[.80,.58]};
  var LEGS=[['dxb','ceb'],['ceb','eln'],['eln','ceb'],['ceb','iao'],['iao','dxb']];
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root,timers=[],hasFilm=false,stage='';
  function $(s){return root.querySelector(s)}
  function later(f,ms){timers.push(setTimeout(f,ms))}
  function buzz(){try{haptic()}catch(e){}}

  function build(){
    root=document.createElement('div');root.id='intro';root.setAttribute('role','dialog');root.setAttribute('aria-label','Intro');
    root.innerHTML=
      '<div class="in-layer" id="in-start"><img src="'+SWING+'" alt="">'+
        '<div class="in-bub in-a">Ready to see the turtulas?</div><div class="in-bub in-b">Sí, gordi 🥰</div>'+
        '<button class="in-cta" id="in-go">Swipe up ↑</button></div>'+
      '<div class="in-layer" id="in-film" hidden><video id="in-vid" playsinline preload="auto"></video>'+
        '<button class="in-mute" id="in-mute" aria-label="Sound">🔊</button></div>'+
      '<div class="in-layer" id="in-hold" hidden><button class="in-cta" id="in-travel">Swipe to travel to the Philippines ↑</button></div>'+
      '<div class="in-bloom"></div><div class="in-cloud c1"></div><div class="in-cloud c2"></div><div class="in-cloud c3"></div>'+
      '<div class="in-map"><div class="in-mapbox"><img src="'+MAP+'" alt="Route map">'+
        '<svg viewBox="0 0 1000 1500" aria-hidden="true"></svg></div>'+
        '<button class="in-cta" id="in-done" hidden>Let\u2019s go 🏝️</button></div>'+
      '<button class="in-skip" id="in-skip">Skip</button>';
    document.body.appendChild(root);
    $('#in-skip').addEventListener('click',finish);
    $('#in-go').addEventListener('click',fromStart);
    $('#in-travel').addEventListener('click',fly);
    $('#in-done').addEventListener('click',finish);
    $('#in-mute').addEventListener('click',function(){var v=$('#in-vid');v.muted=!v.muted;this.textContent=v.muted?'🔇':'🔊'});
    var y0=null;
    root.addEventListener('touchstart',function(e){y0=e.touches[0].clientY},{passive:true});
    root.addEventListener('touchend',function(e){if(y0==null)return;var dy=e.changedTouches[0].clientY-y0;y0=null;
      if(dy>-40)return;if(stage==='start')fromStart();else if(stage==='hold')fly()},{passive:true});
  }

  function showLayer(id){['#in-start','#in-film','#in-hold'].forEach(function(s){$(s).hidden=(s!==id)})}

  function fromStart(){
    if(stage!=='start')return;buzz();
    if(!hasFilm){stage='hold';$('#in-start').classList.add('keep');$('#in-hold').hidden=false;$('#in-go').hidden=true;return}
    stage='film';var v=$('#in-vid');v.src=FILM;v.muted=false;showLayer('#in-film');   // the swipe is the gesture that allows sound
    v.addEventListener('ended',function(){stage='hold';$('#in-hold').hidden=false},{once:true});
    v.play().catch(function(){v.muted=true;$('#in-mute').textContent='🔇';v.play().catch(function(){stage='hold';$('#in-hold').hidden=false})});
  }

  function pt(k){return [PIN[k][0]*1000,PIN[k][1]*1500]}
  function legPath(a,b,i){var p=pt(a),q=pt(b),mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,dx=q[0]-p[0],dy=q[1]-p[1],
    bend=(i%2?-1:1)*.22;return 'M'+p[0]+','+p[1]+' Q'+(mx-dy*bend)+','+(my+dx*bend)+' '+q[0]+','+q[1]}
  function drawRoute(done){
    var svg=$('svg'),ns='http://www.w3.org/2000/svg',t=0,step=RM?0:520;
    svg.innerHTML='';
    LEGS.forEach(function(l,i){var path=document.createElementNS(ns,'path');path.setAttribute('d',legPath(l[0],l[1],i));path.setAttribute('class','in-leg');svg.appendChild(path);
      var len=path.getTotalLength?path.getTotalLength():800;path.style.strokeDasharray=len;path.style.strokeDashoffset=RM?0:len;
      later(function(){path.style.transition=RM?'none':'stroke-dashoffset .5s cubic-bezier(.4,0,.2,1)';path.style.strokeDashoffset=0},t);
      t+=step;later(function(){pin(l[1]);if(!RM)buzz()},t)});
    pin('dxb');later(done,t+(RM?0:250));
  }
  function pin(k){var svg=$('svg');if(svg.querySelector('[data-k='+k+']'))return;var p=pt(k),ns='http://www.w3.org/2000/svg',c=document.createElementNS(ns,'circle');
    c.setAttribute('cx',p[0]);c.setAttribute('cy',p[1]);c.setAttribute('r',16);c.setAttribute('class','in-pin');c.dataset.k=k;svg.appendChild(c)}

  function fly(){
    if(stage!=='hold')return;stage='fly';buzz();$('#in-hold').hidden=true;$('#in-skip').hidden=true;
    var box=$('.in-mapbox');box.style.transformOrigin=(PIN.dxb[0]*100)+'% '+(PIN.dxb[1]*100)+'%';
    if(RM){root.classList.add('rm-map');later(function(){drawRoute(arrived)},420);return}
    root.classList.add('flying');                         // 0–0.9 s: zoom into the moon + bloom + clouds
    later(function(){root.classList.add('mapin')},900);   // 0.9–1.3 s: bloom → map at 3.5× on Dubai
    later(function(){root.classList.add('settle')},1300); // 1.3–2.4 s: ease out to the full map
    later(function(){drawRoute(arrived)},2450);
  }
  function arrived(){stage='map';$('#in-done').hidden=false}

  function finish(){
    timers.forEach(clearTimeout);timers=[];
    LS.introSeen=1;lsSave();
    var v=root&&root.querySelector('#in-vid');if(v){try{v.pause()}catch(e){}}
    if(!root)return;var r=root;root=null;stage='';r.classList.add('out');setTimeout(function(){r.remove()},RM?0:450);
  }

  function start(){
    if(root)return;build();stage='start';showLayer('#in-start');
    fetch(FILM,{method:'HEAD',cache:'no-store'}).then(function(r){hasFilm=r.ok}).catch(function(){hasFilm=false});
  }
  function auto(){
    if(LS.introSeen||location.hash)return;
    fetch(FILM,{method:'HEAD',cache:'no-store'}).then(function(r){if(r.ok&&!LS.introSeen){hasFilm=true;start()}}).catch(function(){});
  }
  return {start:start,auto:auto,finish:finish};
})();
(function(){var b=document.getElementById('replayintro');if(b)b.addEventListener('click',function(){Intro.start()});Intro.auto()})();

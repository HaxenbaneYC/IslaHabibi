// ---- the home screen: the journey map, one island at a time ----
// Every trip day is a level on its island. Places are lon/lat, the picture boxes come from docs/map/map.json (build.py puts them in),
// so nothing is placed by eye: x = (merc.x - cam.x) * scale. The camera only moves in rAF while it flies; the rest is CSS, transform and opacity.
var Home=(function(){
  var MAPS=__MAPS__;
  // name on the map · island · lon, lat: on or next to the real place, moved apart just enough for a thumb
  var LV=[['Mactan','cebu',124.02,10.30],['Laya','elnido',119.402,11.150],['Big Lagoon','elnido',119.322,11.128],['Matinloc','elnido',119.283,11.212],['Nacpan','elnido',119.42,11.325],
    ['Cloud 9','siargao',126.205,9.857],['Coconut Road','siargao',126.087,9.905],['Daku','siargao',126.183,9.683],['Sugba Lagoon','siargao',125.965,9.86],['General Luna','siargao',126.068,9.757],['Dubai','dubai',55.50,25.01]];
  var WAIT=[55.24,25.235];                          // where they wait before the trip: Dubai, on the coast
  // pictures (wide one below) · via: a bend before that level, so two lines never run on top of each other · where the dotted path comes in and goes out, as parts of the free part of the screen (0..1; outside = off screen)
  var ISL={dubai:{n:'Dubai',pics:['gulf','uae']},cebu:{n:'Cebu',pics:['cebu-wide','cebu'],from:[-.2,.05],to:[-.2,.95]},
    elnido:{n:'El Nido',pics:['elnido-wide','elnido'],from:[1.2,.72],to:[1.2,.3]},siargao:{n:'Siargao',pics:['siargao-wide','siargao'],from:[.5,-.4],to:[-.2,1.02],via:{8:[126.075,9.815],9:[125.985,9.79]}}};
  // one small challenge a day; the winner is a normal synced tick, 'd-1' to 'd-11', so phones on an older version keep it too
  var DUEL=['Who spots the first jeepney?','Who hits the target more often?','Who paddles across the Big Lagoon first?','Who screams louder on the zipline?','Who finishes a whole coconut first?','Who takes the better sunset photo at Cloud 9?',
    'Who stands up on the surfboard first?','Who eats more at the boodle fight? Hands only.','Who makes the bigger splash off the diving board?','Who rides the longest wave?','Who guesses closest how many photos you took?'];
  var STAR='<svg class="hm-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.800l-6.300 3.400L7 14.100 1.800 9.200l7.100-.9z" fill="#ffe680" stroke="#b86a00" stroke-width="1.600" stroke-linejoin="round"/></svg>';
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,K=null;      // K: drawings and helpers shared with the opening
  var root=document.getElementById('home'),over,art,ink,card,inn,fog,isle='',day=-1,live=false,W=0,H=0,top=0,low=0,cam=null,rest=null,raf=0,moving=null,pics=[],items=[],lev={},face=null,path=[],pals={},spots=null,busy=[],job=0,back=null,last=null;
  function $(s){return root.querySelector(s)}
  function mc(p){return K.merc(p[0],p[1])}
  function copy(c){return {x:c.x,y:c.y,w:c.w}}
  function sx(p){return (p[0]-cam.x)*W/cam.w+W/2}
  function sy(p){return (p[1]-cam.y)*W/cam.w+H/2}
  function now(){return todayIdx<0?-1:Math.min(todayIdx,LV.length)}      // -1 before the trip · 11 after it
  function here(){var n=now();return n<0?'dubai':LV[Math.min(n,10)][1]}
  function order(){return now()<0?['dubai','cebu','elnido','siargao']:['cebu','elnido','siargao','dubai']}
  function state(i){var n=now();return i<n?'past':i===n?'now':'next'}
  function date(i){return DAYS[i].d.split(' · ')[0]}

  // ---- markup ----
  function build(){
    K=Intro.kit;
    root.innerHTML='<div class="hm-imgs" aria-hidden="true"></div><div class="hm-shade" aria-hidden="true"></div><canvas class="hm-path" aria-hidden="true"></canvas><div class="hm-over"></div>'+
      '<div class="hm-fog" aria-hidden="true">'+[[-4,6,40],[2,52,46],[-2,80,38],[66,-2,44],[60,34,46],[64,70,42]].map(function(c){return '<i style="left:'+c[0]+'%;top:'+c[1]+'%;width:'+c[2]+'%">'+K.CLOUD+'</i>'}).join('')+'</div>'+
      '<div class="hm-bar"><button class="hm-rd" id="hm-me"></button><div class="hm-ttl" id="hm-ttl"></div><button class="hm-rd" id="hm-list" aria-label="Show the plain day list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button></div>'+
      '<div class="hm-isles" id="hm-isles" role="group" aria-label="Islands"></div>'+
      '<div class="hm-card" id="hm-card" role="dialog" aria-hidden="true" aria-labelledby="hm-name"><div class="hm-grip"><s aria-hidden="true"></s><b class="hm-no" id="hm-no"></b><div><h2 id="hm-name"></h2><div class="legend" id="hm-date"></div></div><button class="hm-x" id="hm-x" aria-label="Back to the map">✕</button></div><div class="hm-in" id="hm-in"></div></div>';
    art=$('.hm-imgs');over=$('.hm-over');ink=$('.hm-path');card=$('.hm-card');inn=$('.hm-in');fog=$('.hm-fog');card.inert=true;
    $('#hm-me').addEventListener('click',function(){document.getElementById(me==='a'?'who-b':'who-a').click()});
    $('#hm-list').addEventListener('click',function(){show('list')});
    $('#hm-x').addEventListener('click',shut);
    $('#hm-isles').addEventListener('click',function(e){var b=e.target.closest('button');if(b){haptic();travel(b.dataset.isle)}});
    over.addEventListener('click',function(e){var b=e.target.closest('.hm-lv');if(b){haptic();open(+b.dataset.day);return}
      var h=e.target.closest('.in-head');if(h){K.buzz(true);K.pop(h,'hey');K.hearts(h)}});
    inn.addEventListener('click',function(e){var b=e.target.closest('[data-win]');if(b){won(b.dataset.win);return}var g=e.target.closest('[data-go]');if(g)open(+g.dataset.go)});
    document.addEventListener('keydown',function(e){if(!live||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='Escape'&&day>=0)shut();else if(day<0&&/^Arrow(Left|Right)$/.test(e.key))step(e.key==='ArrowRight'?1:-1)});
    window.addEventListener('resize',function(){if(live)layout()});
    window.addEventListener('online',again);
    fingers();pull();bars();
  }
  function bars(){                                       // everything that is text: also after a sync, a rename or a new day
    var n=now(),b=$('#hm-me'),t=$('#hm-ttl'),own=line(me);b.innerHTML=PET[me];b.setAttribute('aria-label','You are '+nm(me)+'. Switch to '+nm(me==='a'?'b':'a'));
    t.innerHTML=n<0?'<b'+(own?' class="own"':'')+'>'+esc(own||'Hey '+nm(me))+'</b><span>12–22 May 2027</span>':n>10?'<b>Trip done 🤙</b><span>Salamat!</span>':'<b>Day '+(n+1)+' of 11</b><span>'+date(n)+' · '+ISL[LV[n][1]].n+'</span>';
    $('#hm-isles').innerHTML=order().map(function(k){var s=LV.map(function(l,i){return l[1]===k?(i<n?'★':'☆'):''}).join('');
      return '<button data-isle="'+k+'"'+(k===isle?' class="on" aria-current="true"':'')+'><span>'+ISL[k].n+'</span><small aria-hidden="true">'+s+'</small></button>'}).join('');
    [].forEach.call($('#hm-isles').children,function(e){var k=e.dataset.isle,all=LV.filter(function(l){return l[1]===k}).length,got=LV.filter(function(l,i){return l[1]===k&&i<n}).length;e.setAttribute('aria-label',ISL[k].n+', '+got+' of '+all+(all>1?' days':' day')+' done')});
  }

  // ---- the island: pictures, levels, path, faces, animals ----
  function pictures(){                                   // two pictures per island, and the old ones go first: never more than three decoded
    pics.forEach(function(p){p.el.removeAttribute('src');p.el.remove()});
    pics=ISL[isle].pics.map(function(n){var e=document.createElement('img'),m=MAPS[n],p={el:e,b:m.merc,w:m.w};e.alt='';e.decoding='async';e.draggable=false;e.dataset.map=n;e.style.width=m.w+'px';e.style.height=m.h+'px';art.appendChild(e);e.src=m.src;
      p.ok=(e.decode?e.decode():new Promise(function(y){e.onload=y})).catch(function(){}).then(function(){if(e.naturalWidth)e.style.opacity=1});return p});
    return Promise.all(pics.map(function(p){return p.ok}));
  }
  function again(){if(live)pics.forEach(function(p){if(p.el.complete&&!p.el.naturalWidth){p.el.onload=function(){p.el.style.opacity=1};p.el.src=p.el.getAttribute('src')}})}      // a picture that failed on weak signal tries once more
  function add(cls,html,xy){var e=document.createElement('div');e.className='in-it '+cls;e.innerHTML=html;over.appendChild(e);var o={el:e,p:xy,dx:0,dy:0,on:false};items.push(o);return o}
  function vis(o,v){if(o.on!==v){o.on=v;o.el.classList.toggle('on',v)}}
  function populate(){
    over.innerHTML='';items=[];lev={};face=null;var n=now();
    LV.forEach(function(l,i){if(l[1]!==isle)return;var s=state(i),o=lev[i]=add('hm-stop '+s,'<button class="hm-lv" data-day="'+i+'" aria-label="Day '+(i+1)+', '+l[0]+', '+date(i)+(s==='past'?', done':s==='now'?', today':'')+'"><span class="hm-ball">'+(i===10?'🏠':i+1)+(s==='past'?STAR:'')+'</span><span class="hm-nm">'+l[0]+'</span></button>',mc([l[2],l[3]]));o.lv=i;vis(o,true)});
    if(isle==='dubai'&&n<0){var pin=add('in-pin','<b></b>',mc(WAIT));vis(pin,true);lev.wait=add('hm-stop','<span class="hm-sign">'+esc(headline())+'</span>',mc(WAIT));vis(lev.wait,true)}
    if(here()===isle){var one=function(w){return '<button class="in-head '+w+'" aria-label="'+esc(nm(w==='him'?'a':'b'))+'"><span><img src="map/'+w+'.webp" alt=""><img class="shut" src="map/'+w+'-blink.webp" alt=""></span></button>'};
      face=add('in-face hm-face','<div class="in-pair"><s></s>'+one('him')+one('her')+'</div>',(n<0?lev.wait:lev[Math.min(n,10)]).p);face.at=n<0?'wait':Math.min(n,10);vis(face,true)}
  }
  function ball(i){return i==='wait'?18:(W<350?52:60)*(state(i)==='now'?1.15:1)/2}

  // ---- the camera at rest: all levels of the island between the title and the island bar ----
  function layout(){
    W=root.clientWidth;H=root.clientHeight;top=$('.hm-bar').getBoundingClientRect().bottom;low=$('.hm-isles').getBoundingClientRect().top;if(!W||!cam&&!isle)return;
    root.style.setProperty('--s',(W<350?52:60)+'px');
    var pts=Object.keys(lev).map(function(k){return lev[k].p}),x=pts.map(function(p){return p[0]}),y=pts.map(function(p){return p[1]}),lo=[Math.min.apply(0,x),Math.min.apply(0,y)],hi=[Math.max.apply(0,x),Math.max.apply(0,y)];
    // the outermost names decide the margins left and right
    var half=function(edge){return Object.keys(lev).reduce(function(m,k){var o=lev[k];return o.p[0]===edge?Math.max(m,o.el.firstChild.offsetWidth/2+10):m},46)},l=half(lo[0]),r=half(hi[0]);
    var small=H<640,up=small?62:here()===isle?84:62,down=small?68:74,pic=pics[1],most=(isle==='dubai'?2.3:isle==='cebu'?1.6:1.75)*W/(pic.b[2]-pic.b[0]);
    var k=Math.min(most,(W-l-r)/Math.max(hi[0]-lo[0],1e-9),(low-top-up-down)/Math.max(hi[1]-lo[1],1e-9));
    if(lev.wait)k=Math.max(k,(lev.wait.el.firstChild.offsetHeight+14+ball(10)+14)/(hi[1]-lo[1]));      // the countdown sign may run over two or three lines: the house keeps clear of it
    rest={w:W/k,x:(lo[0]+hi[0])/2-(l-r)/2/k,y:(lo[1]+hi[1])/2-((top+up+low-down)/2-H/2)/k};
    var was=cam;cam=copy(rest);busy=signs();route();seat();folk();
    cam=day>=0?close(day):copy(rest);stopFly();draw();if(was)glance();
  }
  function rect(i){var o=lev[i],x=sx(o.p),y=sy(o.p),r=ball(i),t=o.el.querySelector('.hm-nm,.hm-sign').offsetWidth/2,b=i==='wait'?o.el.firstChild.offsetHeight+16:r+34;return [[x-r-4,y-r-(state(i)==='past'?14:4),x+r+4,y+r+8],[x-t-3,y+(i==='wait'?12:r+6),x+t+3,y+b]]}
  function signs(){return Object.keys(lev).reduce(function(a,i){return a.concat(rect(i))},[])}
  function hit(a,b){return Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))}
  // the two faces sit where they cover no level: above it, or beside it
  function seat(){
    if(!face)return;var o=lev[face.at],r=ball(face.at),x=sx(o.p),y=sy(o.p),best=null;
    [W<350?.8:.9,.62].forEach(function(z){if(best&&(best.bad<1||day>=0))return;var w=122*z,h=70*z;      // smaller only where the normal size finds no free place
    var in0=Math.max(-30,Math.min(30,Math.max(0,w/2+8-x)-Math.max(0,x+w/2+8-W))),t=function(sh){return ['t',0,-r+(face.at==='wait'?8:2),[x-w/2+sh,y-r-h-14,x+w/2+sh,y-r-10],sh]};      // above; near an edge or a neighbour the pair moves aside, its pointer stays on the level
    var can=[t(in0),['r',r+2,0,[x+r+14,y-h/2,x+r+16+w,y+h/2],0],['l',-r-2,0,[x-r-16-w,y-h/2,x-r-14,y+h/2],0],t(36*z/.8),t(-36*z/.8)];
    if(day>=0)can=[can[1]];
    can.forEach(function(c){var b=c[3],bad=busy.reduce(function(s,q){return s+hit(q,b)},0)+20*(Math.max(0,8-b[0])+Math.max(0,b[2]-W+8)+Math.max(0,top+4-b[1]))*w;if(!best||bad<best.bad)best={bad:bad,c:c,z:z}})});
    var c=best.c;face.el.style.setProperty('--z',best.z);face.dx=c[1];face.dy=c[2];face.el.dataset.seat=c[0];face.el.style.setProperty('--sh',(c[4]/best.z).toFixed(1)+'px');face.box=c[3];busy=signs().concat([c[3]]);
  }
  // the dotted path: one smooth line through the levels, golden as far as they have come
  function route(){
    var s=ISL[isle],n=now(),at=function(f,i){return [f[0]*W,top+f[1]*(low-top),i]},run=[];path=[];      // each point carries the level it leads to
    function px(i){return [sx(lev[i].p),sy(lev[i].p),i]}
    var ids=LV.map(function(l,i){return i}).filter(function(i){return LV[i][1]===isle});
    if(isle==='dubai'){if(lev.wait)run.push([px('wait'),[W*.8,px('wait')[1]-26,0],[W+40,px('wait')[1]+20,0]]);var e=px(10);run.push([[W+40,e[1]-70,10],[e[0]+70,e[1]-18,10],e])}
    else{var all=[at(s.from,ids[0])];ids.forEach(function(i){if(s.via&&s.via[i]){var v=mc(s.via[i]);all.push([sx(v),sy(v),i])}all.push(px(i))});all.push(at(s.to,ids[ids.length-1]+1));run.push(all)}
    run.forEach(function(p){var left=0;for(var i=0;i<p.length-1;i++){var a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c,gold=c[2]<=n,o=b;
        for(var j=1;j<=60;j++){var t=j/60,q=[0,1].map(function(m){return .5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t)});left-=Math.hypot(q[0]-o[0],q[1]-o[1]);o=q;
          if(left<=0){left=14;path.push([(q[0]-W/2)*cam.w/W+cam.x,(q[1]-H/2)*cam.w/W+cam.y,gold])}}}});
  }
  // capybaras and quokkas on land, dolphins and turtles at sea: at random free places, never on a level, a name, the faces or the bars; they stay until tapped
  function folk(){
    items=items.filter(function(o){if(o.extra)o.el.remove();return !o.extra});if(!spots)return;
    var hosts=ISL[isle].pics,free=function(p,pad){var x=sx(p),y=sy(p),b=[x-31-pad,y-58-pad,x+31+pad,y+10+pad];return b[0]>0&&b[2]<W&&b[1]>top&&b[3]<low-4&&!busy.some(function(q){return hit(q,b)})};
    var mine=spots.filter(function(s){return hosts.indexOf(s[0])>=0}),open=mine.filter(function(s){return (s[1]==='land'||s[1]==='sea')&&free([s[2],s[3]],2)}),got=pals[isle];
    if(got)got=got.filter(function(g){return free(g.p,0)});
    if(!got||!got.length){got=[];var gap=Math.min(110,W*.28),want=W<350||H<640?3:5,kinds=shuffle(['capy','quok']).concat(shuffle(['dolphin','turtle']),[['capy','quok','dolphin','turtle'][Math.random()*4|0]]);
      kinds=[kinds[0],kinds[2],kinds[1],kinds[3],kinds[4]];shuffle(open);
      kinds.forEach(function(k){if(got.length>=want)return;var sea=k==='dolphin'||k==='turtle';
        for(var i=0;i<open.length;i++){var s=open[i];if((s[1]==='sea')!==sea)continue;var x=sx([s[2],s[3]]),y=sy([s[2],s[3]]);if(got.every(function(g){return Math.hypot(sx(g.p)-x,sy(g.p)-y)>gap})){got.push({k:k,p:[s[2],s[3]]});break}}})}
    pals[isle]=got;
    got.forEach(function(g,i){var o=add('in-pal'+(g.k==='dolphin'||g.k==='turtle'?' sea '+g.k:''),K.pal(g.k,i),g.p);o.extra=1;o.el.style.setProperty('--d',i*.07+'s');
      o.el.firstChild.addEventListener('click',function(){if(o.gone)return;o.gone=true;K.buzz(true);o.el.firstChild.classList.add('bye');K.hearts(o.el.firstChild);pals[isle]=pals[isle].filter(function(q){return q!==g});
        var k=isle;setTimeout(function(){vis(o,false);o.off=1},950);if(!pals[isle].length)setTimeout(function(){if(live&&isle===k&&day<0&&!moving)refolk()},3000)})});
    // slow life around them: waves, a boat, two clouds in free corners
    var n=0;mine.forEach(function(s){if(s[1]!=='wave'||n>=12)return;var p=[s[2],s[3]],x=sx(p),y=sy(p);if(x<0||x>W||y<top||y>H-70)return;n++;add('in-wave','<div class="in-waver" style="animation-delay:-'+(n*1.37%4.6).toFixed(2)+'s">'+K.ART.wave+'</div>',p).extra=1});
    var boat=open.filter(function(s){return s[1]==='sea'&&got.every(function(g){return Math.hypot(sx(g.p)-sx([s[2],s[3]]),sy(g.p)-sy([s[2],s[3]]))>70})})[0];if(boat)add('in-boat','<div class="in-drift">'+K.BOAT+'</div>',[boat[2],boat[3]]).extra=1;
    n=0;[[.04,.06],[.97,.03],[.98,.5],[.02,.52],[.95,.95],[.05,.95]].forEach(function(f,i){if(n>1)return;var x=f[0]*W,y=top+24+f[1]*(low-top-60),b=[x-56,y-30,x+56,y+30];if(busy.some(function(q){return hit(q,b)})||got.some(function(g){return hit([sx(g.p)-31,sy(g.p)-66,sx(g.p)+31,sy(g.p)+8],b)}))return;
      n++;add('in-cloud','<div class="in-drift" style="animation-delay:-'+i*3+'s">'+K.CLOUD+'</div>',[(x-W/2)*cam.w/W+cam.x,(y-H/2)*cam.w/W+cam.y]).extra=1});
  }
  function refolk(){var c=cam;cam=copy(rest);folk();cam=c;draw();glance()}
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a}

  // ---- drawing ----
  function draw(){
    var k=W/cam.w,ox=W/2-cam.x*k,oy=H/2-cam.y*k;
    pics.forEach(function(p){p.el.style.transform='translate3d('+(p.b[0]*k+ox).toFixed(2)+'px,'+(p.b[1]*k+oy).toFixed(2)+'px,0) scale('+((p.b[2]-p.b[0])*k/p.w).toFixed(6)+')'});
    items.forEach(function(o){o.el.style.transform='translate3d('+(o.p[0]*k+ox+o.dx).toFixed(1)+'px,'+(o.p[1]*k+oy+o.dy).toFixed(1)+'px,0)'});
    var d=Math.min(2,window.devicePixelRatio||1),w=Math.round(W*d),h=Math.round(H*d),g=ink.getContext('2d');if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h}else g.clearRect(0,0,w,h);
    [[null,4.6,2],['#fff',3.6,0],['#ffd75c',3.6,0]].forEach(function(s,i){g.fillStyle=s[0]||'rgba(0,25,45,.32)';g.beginPath();path.forEach(function(p){if(i&&p[2]!==(i===2))return;var x=p[0]*k+ox,y=p[1]*k+oy;if(x<-9||y<top+6||x>W+9||y>H+9)return;g.moveTo((x+s[1])*d,(y+s[2])*d);g.arc(x*d,(y+s[2])*d,s[1]*d,0,7)});g.fill()});
  }
  function glance(){                                     // what nobody sees does not move
    var end=day>=0?card.offsetTop:H-60;items.forEach(function(o){if(o.off)return;var x=sx(o.p),y=sy(o.p);vis(o,x>-70&&x<W+70&&y>-20&&y<end+(o.lv!=null?60:0))})}
  function stopFly(){cancelAnimationFrame(raf);moving=null}
  function fly(to,ms,then){
    stopFly();if(RM||!ms){cam=copy(to);draw();glance();if(then)then();return}
    var a=copy(cam),t0=0,zoom=Math.abs(to.w-a.w)/a.w>.02;moving=to;
    raf=requestAnimationFrame(function run(t){if(!t0)t0=t;var q=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-q,3);if(q<.5&&zoom)e=q<1?q*q*(3-2*q)*.5+e*.5:e;
      var w=Math.exp(Math.log(a.w)*(1-e)+Math.log(to.w)*e),m=zoom?(w-a.w)/(to.w-a.w):e;cam={x:a.x+(to.x-a.x)*m,y:a.y+(to.y-a.y)*m,w:w};draw();
      if(q<1)raf=requestAnimationFrame(run);else{moving=null;glance();if(then)then()}});
  }
  function close(i){var o=lev[i],w=rest.w/1.45,k=W/w;return {w:w,x:o.p[0]-(state(i)==='now'||i===10&&now()>10?-46/k:0),y:o.p[1]-((top+card.offsetTop)/2-12-H/2)/k}}      // the level in the strip of map above the card

  // ---- from island to island: clouds sweep over, and behind them the pictures change ----
  function to(k,dir,then){
    var mine=++job;stopFly();
    function swap(){isle=k;populate();var p=pictures();layout();bars();return p}
    if(!isle||RM){swap();if(then)then();return}
    root.classList.add('foggy');fog.className='hm-fog '+(dir<0?'l':'r');void fog.offsetWidth;fog.classList.add('in');
    setTimeout(function(){if(mine!==job)return;var ready=swap(),goal=copy(cam);cam.w*=1.3;draw();
      Promise.race([ready,new Promise(function(y){setTimeout(y,1500)})]).then(function(){if(mine!==job)return;fog.classList.add('out');fly(goal,750,then);setTimeout(function(){if(mine===job){fog.className='hm-fog';root.classList.remove('foggy')}},480)})},380);
  }
  function travel(k){if(k===isle)return;if(day>=0)shut();var o=order();to(k,o.indexOf(k)<o.indexOf(isle)?-1:1)}
  function step(d){var o=order(),i=(o.indexOf(isle)+d+o.length)%o.length;to(o[i],d)}

  // ---- a level opens: the camera flies there and the day's card slides up ----
  function open(i){
    if(i<0||i>10)return;var other=LV[i][1]!==isle,first=day<0,prev=day;if(first&&!other)back=document.activeElement;mark(day,false);day=i;cur=i;fill();inn.scrollTop=0;
    root.classList.add('open');card.setAttribute('aria-hidden','false');card.inert=false;card.style.transform='';
    if(other)to(LV[i][1],i<prev||first&&order().indexOf(LV[i][1])<order().indexOf(isle)?-1:1,function(){mark(i,true)});else{mark(i,true);seat();fly(close(i),620)}
    if(first)$('#hm-x').focus({preventScroll:true});
  }
  function mark(i,v){if(lev[i])lev[i].el.classList.toggle('sel',v)}
  function shut(){
    if(day<0)return;mark(day,false);var i=day;day=-1;root.classList.remove('open');card.setAttribute('aria-hidden','true');card.inert=true;card.style.transform='';haptic();
    var c=cam;cam=copy(rest);busy=signs();seat();cam=c;fly(rest,520);var b=lev[i]&&lev[i].el.querySelector('button');if(b&&(back||document.activeElement===document.body))b.focus({preventScroll:true});back=null;
  }
  function duel(i){var w=S.ticks['d-'+(i+1)],s={a:0,b:0};LV.forEach(function(l,j){var t=S.ticks['d-'+(j+1)];if(t&&s[t.win]!=null)s[t.win]++});w=w&&w.win||'';
    return '<h3>⚔️ The duel</h3><div class="card hm-duel"><p>'+DUEL[i]+'</p><div class="hm-win" role="group" aria-label="Who won?">'+['a','b'].map(function(k){return '<button data-win="'+k+'" aria-pressed="'+(w===k)+'"'+(w===k?' class="on"':'')+'>'+PET[k]+'<span>'+esc(nm(k))+'</span>'+(w===k?'<em>👑</em>':'')+'</button>'}).join('')+'</div>'+
      '<div class="legend">'+(w?'Tap again to undo.':'Tap who won.')+' Score: '+esc(nm('a'))+' '+s.a+' · '+esc(nm('b'))+' '+s.b+'</div></div>'}
  function fill(){
    var x=DAYS[day],at=inn.scrollTop,food=FOOD.filter(function(f){return f.day===day+1});$('#hm-no').className='hm-no '+state(day);$('#hm-no').textContent=day===10?'🏠':day+1;$('#hm-name').textContent=LV[day][0];$('#hm-date').textContent=x.d;
    inn.innerHTML='<div class="hm-t">'+x.t+'</div>'+(x.tag?'<span class="tag">'+x.tag+'</span>':'')+stopsHTML(day)+(food.length?'<h3>🍽️ Food today</h3>'+food.map(foodCard).join(''):'')+duel(day)+
      '<div class="nav2">'+(day?'<button data-go="'+(day-1)+'">◀ '+LV[day-1][0]+'</button>':'')+(day<10?'<button data-go="'+(day+1)+'">'+LV[day+1][0]+' ▶</button>':'')+'</div>';inn.scrollTop=at}
  function won(k){var id='d-'+(day+1),old=S.ticks[id],same=old&&old.win===k;K.buzz(!same);
    writeDoc('ticks',id,same?{done:false,win:'',by:me,at:Date.now()}:{done:true,win:k,by:me,at:Date.now()});var b=inn.querySelector('[data-win="'+k+'"]');if(!same&&b&&!RM)K.hearts(b);if(b)b.focus({preventScroll:true});
    toast(same?'Duel reopened':'👑 '+nm(k)+' wins',function(){writeDoc('ticks',id,old?Object.assign({},old):{done:false,win:'',by:me,at:Date.now()})})}

  // ---- fingers ----
  function fingers(){                                    // swipe the map left or right: next island. A tap beside the levels closes the card
    var id=null,x0=0,y0=0,x=0,t0=0,moved=false,from=null;
    root.addEventListener('pointerdown',function(e){if(id!=null||e.target.closest('.hm-card,.hm-bar,.hm-isles')||root.classList.contains('foggy'))return;id=e.pointerId;x0=x=e.clientX;y0=e.clientY;t0=e.timeStamp;moved=false;from=null});
    root.addEventListener('pointermove',function(e){if(e.pointerId!==id)return;x=e.clientX;var d=x-x0;if(!moved){if(day>=0||Math.abs(d)<9||Math.abs(d)<Math.abs(e.clientY-y0))return;moved=true;stopFly();from=copy(cam);try{root.setPointerCapture(id)}catch(q){}}
      if(!RM){cam=copy(from);cam.x-=d*.55*cam.w/W;draw()}});
    function up(e){if(e.pointerId!==id)return;id=null;if(!moved){if(day>=0&&e.type==='pointerup'&&!e.target.closest('button')&&Math.hypot(e.clientX-x0,e.clientY-y0)<9)shut();return}
      var d=x-x0,v=d/Math.max(16,e.timeStamp-t0);if(e.type==='pointerup'&&(Math.abs(d)>W*.22||Math.abs(d)>30&&Math.abs(v)>.45)){haptic();step(d<0?1:-1)}else fly(rest,320);setTimeout(function(){moved=false},0)}
    root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
    root.addEventListener('click',function(e){if(moved){e.stopPropagation();e.preventDefault()}},true);
  }
  function pull(){                                       // swipe the card down: from its top edge any time, from the text once that is scrolled to the top
    var y0=null,x0=0,d=0,t0=0,on=false,grip=false;
    function begin(e,x,y){y0=y;x0=x;d=0;t0=e.timeStamp;on=false;grip=!!e.target.closest('.hm-grip')}
    function move(e,x,y){if(y0==null)return;d=y-y0;if(!on){if(!grip&&(inn.scrollTop>0||d<0||Math.abs(x-x0)>Math.abs(d))){if(Math.abs(d)>4||Math.abs(x-x0)>4)y0=null;return}if(Math.abs(d)<4)return;on=true;card.style.transition='none'}
      if(e.cancelable)e.preventDefault();card.style.transform='translate3d(0,'+Math.max(0,d).toFixed(1)+'px,0)'}
    function end(e){if(y0==null){on=false;return}y0=null;card.style.transition='';if(!on)return;on=false;if(d>card.offsetHeight*.28||d>30&&d/Math.max(16,e.timeStamp-t0)>.5)shut();else card.style.transform=''}
    card.addEventListener('touchstart',function(e){if(e.touches.length===1)begin(e,e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
    card.addEventListener('touchmove',function(e){move(e,e.touches[0].clientX,e.touches[0].clientY)},{passive:false});
    card.addEventListener('touchend',end);card.addEventListener('touchcancel',end);
    var g=$('.hm-grip');g.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'||e.target.closest('button'))return;begin(e,e.clientX,e.clientY);g.setPointerCapture(e.pointerId)});
    g.addEventListener('pointermove',function(e){if(e.pointerType==='mouse')move(e,e.clientX,e.clientY)});g.addEventListener('pointerup',function(e){if(e.pointerType==='mouse')end(e)});
  }

  // ---- on and off ----
  // The pictures are only held while the map is on screen; the opening gets the memory for itself.
  function on(v,fresh){
    if(v===live&&!fresh)return;
    if(!v){live=false;job++;stopFly();if(isle){if(day>=0){day=-1;root.classList.remove('open');card.setAttribute('aria-hidden','true');card.inert=true}pics.forEach(function(p){p.el.removeAttribute('src');p.el.remove()});pics=[];over.innerHTML='';items=[];isle='';fog.className='hm-fog';root.classList.remove('foggy')}return}
    if(!K)build();live=true;last=now();
    if(fresh&&!RM){                                      // straight after the opening: down through the clouds to today's island
      isle='';root.classList.add('foggy');fog.className='hm-fog r in now';setTimeout(function(){if(!live)return;var mine=++job;isle=here();populate();var p=pictures();layout();bars();var goal=copy(cam);cam.w*=1.5;draw();
        Promise.race([p,new Promise(function(y){setTimeout(y,2000)})]).then(function(){if(mine!==job)return;fog.classList.remove('now');void fog.offsetWidth;fog.classList.add('out');fly(goal,1100);setTimeout(function(){if(mine===job){fog.className='hm-fog';root.classList.remove('foggy')}},480)})},430)}
    else to(here(),1);
    if(!spots)fetch('map/life.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){spots=j;if(live&&isle&&!moving&&day<0)refolk()}).catch(function(){});
  }
  function refresh(){if(!live||!isle)return;bars();again();if(now()!==last){last=now();if(day<0){isle='';to(here(),1)}return}
    var c=copy(cam);populate();if(day>=0){fill();mark(day,true)}cam=c;var was=moving;layout();if(was&&day<0)glance()}
  window.__home=function(){return {live:live,isle:isle,day:day,still:!moving&&!root.classList.contains('foggy'),imgs:pics.length,cam:cam&&copy(cam)}};      // read-only, for tests
  return {on:on,refresh:refresh};
})();

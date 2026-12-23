// ---- the map tab: one real map, from Dubai to Siargao ----
// Drag it, pinch it, or tap a day: the camera zooms out, flies there and zooms in. Places are lon/lat, picture boxes come from
// docs/map/map.json (build.py puts them in), so nothing is placed by eye: x = (merc.x - cam.x) * W / cam.w.
var Home=(function(){
  var MAPS=__MAPS__;
  var LV=[['Mactan','cebu',124.02,10.30],['Laya','elnido',119.402,11.150],['Big Lagoon','elnido',119.322,11.128],['Matinloc','elnido',119.283,11.212],['Nacpan','elnido',119.42,11.325],
    ['Cloud 9','siargao',126.205,9.857],['Coconut Road','siargao',126.087,9.905],['Daku','siargao',126.183,9.683],['Sugba Lagoon','siargao',125.965,9.86],['General Luna','siargao',126.068,9.757],['Dubai','dubai',55.50,25.01]];
  var WAIT=[55.24,25.235];                          // where they wait before the trip: Dubai, on the coast
  // the island's sharp picture · via: a bend before that level, so two lines never run on top of each other · where its name hangs when the island is small
  var ISL={dubai:{n:'Dubai',tag:'b'},cebu:{n:'Cebu',tag:'t'},elnido:{n:'El Nido',tag:'b'},siargao:{n:'Siargao',tag:'b',via:{8:[126.075,9.815],9:[125.985,9.79]}}};
  // one small challenge a day; the winner is a normal synced tick, 'd-1' to 'd-11', so phones on an older version keep it too
  var DUEL=['Who spots the first jeepney?','Who hits the target more often?','Who paddles across the Big Lagoon first?','Who screams louder on the zipline?','Who finishes a whole coconut first?','Who takes the better sunset photo at Cloud 9?',
    'Who stands up on the surfboard first?','Who eats more at the boodle fight? Hands only.','Who makes the bigger splash off the diving board?','Who rides the longest wave?','Who guesses closest how many photos you took?'];
  var STAR='<svg class="hm-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.800l-6.300 3.400L7 14.100 1.800 9.200l7.100-.9z" fill="#ffe680" stroke="#b86a00" stroke-width="1.600" stroke-linejoin="round"/></svg>';
  var CEB=[123.9794,10.3075];                        // every flight between the islands goes through Cebu
  var MAXIMG=4,MAXH=.112,FEATHER=.06;                // decoded pictures at once · tallest view (merc) · faded edge
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,K=null;      // K: drawings and helpers shared with the opening
  var root=document.getElementById('home'),over,art,ink,card,inn,strip,isle='',day=-1,live=false,W=0,H=0,top=0,low=0,cam=null,fits={},span={},raf=0,moving=null,imgs={},items=[],lev={},grp={},folks={},face=null,plane=null,path=[],pals={},spots=null,busy=[],back=null,last=null,trip=0;
  function $(s){return root.querySelector(s)}
  function mc(p){return K.merc(p[0],p[1])}
  function copy(c){return {x:c.x,y:c.y,w:c.w}}
  function clamp(x,a,b){return x<a?a:x>b?b:x}
  function sx(p){return (p[0]-cam.x)*W/cam.w+W/2}
  function sy(p){return (p[1]-cam.y)*W/cam.w+H/2}
  function through(c,f){var was=cam;cam=c;try{return f()}finally{cam=was}}      // measure as seen by another camera
  function now(){return todayIdx<0?-1:Math.min(todayIdx,LV.length)}      // -1 before the trip · 11 after it
  function here(){var n=now();return n<0?'dubai':LV[Math.min(n,10)][1]}
  function state(i){var n=now();return i<n?'past':i===n?'now':'next'}
  function date(i){return DAYS[i].d.split(' · ')[0]}
  function days(k){return LV.map(function(l,i){return i}).filter(function(i){return LV[i][1]===k})}

  // ---- markup ----
  function build(){
    K=Intro.kit;
    root.innerHTML='<div class="hm-imgs" aria-hidden="true"></div><div class="hm-shade" aria-hidden="true"></div><canvas class="hm-path" aria-hidden="true"></canvas><div class="hm-over"></div>'+
      '<div class="hm-bar"><button class="hm-rd" id="hm-me"></button><div class="hm-ttl" id="hm-ttl"></div><button class="hm-rd" id="hm-list" aria-label="Open the day plan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button></div>'+
      '<div class="hm-dock"><button class="hm-all" id="hm-all" aria-label="See the whole trip"><span aria-hidden="true">🌏</span>'+TICK+'</button><div class="hm-days" id="hm-days" role="group" aria-label="Days"></div></div>'+
      '<div class="hm-card" id="hm-card" role="dialog" aria-hidden="true" aria-labelledby="hm-name"><div class="hm-grip"><s aria-hidden="true"></s><b class="hm-no" id="hm-no"></b><div><h2 id="hm-name"></h2><div class="legend" id="hm-date"></div></div><button class="hm-x" id="hm-x" aria-label="Back to the map">✕</button></div><div class="hm-in" id="hm-in"></div></div>';
    art=$('.hm-imgs');over=$('.hm-over');ink=$('.hm-path');card=$('.hm-card');inn=$('.hm-in');strip=$('.hm-days');card.inert=true;
    Object.keys(MAPS).forEach(function(n){var e=document.createElement('img'),m=MAPS[n];e.alt='';e.decoding='async';e.draggable=false;e.dataset.map=n;e.style.width=m.w+'px';e.style.height=m.h+'px';art.appendChild(e);imgs[n]={el:e,b:m.merc,w:m.w,state:0}});
    $('#hm-me').addEventListener('click',function(){document.getElementById(me==='a'?'who-b':'who-a').click()});
    $('#hm-list').addEventListener('click',function(){if(day>=0)cur=day;show('plan')});
    $('#hm-x').addEventListener('click',shut);
    $('#hm-all').addEventListener('click',function(){haptic();fly(fits.all)});
    strip.addEventListener('click',function(e){var b=e.target.closest('[data-day]');if(b){haptic();open(+b.dataset.day)}});
    over.addEventListener('click',function(e){var b=e.target.closest('.hm-lv');if(b){haptic();open(+b.dataset.day);return}
      b=e.target.closest('.hm-grp');if(b){haptic();fly(fits[b.dataset.isle]);return}
      var h=e.target.closest('.in-head');if(h){K.buzz(true);K.pop(h,'hey');K.hearts(h)}});
    inn.addEventListener('click',function(e){var b=e.target.closest('[data-win]');if(b){var k=b.dataset.win;setTimeout(function(){if(day>=0)won(k)},0);return}var g=e.target.closest('[data-go]');if(g)open(+g.dataset.go)});
    document.addEventListener('keydown',function(e){if(!live||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='Escape'&&day>=0)shut();else if(day<0){var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(d)fly(limit({x:cam.x+d[0]*cam.w*.4,y:cam.y+d[1]*cam.w*.4,w:cam.w}),250);else if(e.key==='+'||e.key==='-')fly(sharp(limit({x:cam.x,y:cam.y,w:cam.w*(e.key==='+'?.6:1.6)})),250)}});
    window.addEventListener('resize',function(){if(live)layout(true)});
    window.addEventListener('online',function(){if(live)Object.keys(imgs).forEach(function(n){var i=imgs[n];if(i.state===1&&i.el.complete&&!i.el.naturalWidth)i.state=0});if(live)draw()});      // a picture that failed on weak signal tries once more
    fingers();pull();
  }
  function bars(){                                       // everything that is text: also after a sync, a rename or a new day
    var n=now(),b=$('#hm-me'),t=$('#hm-ttl'),own=line(me);b.innerHTML=PET[me];b.setAttribute('aria-label','You are '+nm(me)+'. Switch to '+nm(me==='a'?'b':'a'));
    t.innerHTML=n<0?'<b'+(own?' class="own"':'')+'>'+esc(own||'Hey '+nm(me))+'</b><span>12–22 May 2027</span>':n>10?'<b>Trip done 🤙</b><span>Salamat!</span>':'<b>Day '+(n+1)+' of 11</b><span>'+date(n)+' · '+ISL[LV[n][1]].n+'</span>';
    var at=strip.scrollLeft;strip.innerHTML=['cebu','elnido','siargao','dubai'].map(function(k){return '<div class="hm-g" data-isle="'+k+'"><small aria-hidden="true">'+(k==='dubai'?'Home':ISL[k].n)+'</small><div>'+days(k).map(function(i){var s=state(i);
      return '<button data-day="'+i+'" class="'+s+'" aria-label="Day '+(i+1)+', '+LV[i][0]+', '+date(i)+(s==='past'?', done':s==='now'?', today':'')+'"><i>'+(i===10?'🏠':i+1)+'</i>'+TICK+'</button>'}).join('')+'</div></div>'}).join('');strip.scrollLeft=at;mine(true);
  }
  function mine(quiet){                                  // the bar follows the map: the island in view lights up and rolls into sight
    [].forEach.call(strip.children,function(e){var v=e.dataset.isle===isle;if(v&&(!e.classList.contains('on')||quiet)){var x=now()<0&&isle==='dubai'?0:e.offsetLeft+e.offsetWidth/2-strip.clientWidth/2;if(strip.scrollTo&&!quiet&&!RM)strip.scrollTo({left:x,behavior:'smooth'});else strip.scrollLeft=x}e.classList.toggle('on',v)})}

  // ---- everything that stands on the map ----
  function add(cls,html,xy){var e=document.createElement('div');e.className='in-it '+cls;e.innerHTML=html;over.appendChild(e);var o={el:e,p:xy,dx:0,dy:0,on:false};items.push(o);return o}
  function vis(o,v){if(o.on!==v){o.on=v;o.el.classList.toggle('on',v)}}
  function stars(k){var n=now();return days(k).map(function(i){return i<n?'★':'☆'}).join('')}
  function populate(){
    over.innerHTML='';items=[];lev={};grp={};folks={};face=null;var n=now();
    LV.forEach(function(l,i){var s=state(i),o=lev[i]=add('hm-stop '+s,'<button class="hm-lv" data-day="'+i+'" aria-label="Day '+(i+1)+', '+l[0]+', '+date(i)+(s==='past'?', done':s==='now'?', today':'')+'"><span class="hm-ball">'+(i===10?'🏠':i+1)+(s==='past'?STAR:'')+'</span><span class="hm-nm">'+l[0]+'</span>'+TICK+'</button>',mc([l[2],l[3]]));o.isle=l[1];o.lv=i});
    if(n<0){var pin=add('in-pin','<b></b>',mc(WAIT));pin.isle='dubai';lev.wait=add('hm-stop','<span class="hm-sign">'+esc(headline())+'</span>',mc(WAIT));lev.wait.isle='dubai'}
    Object.keys(ISL).forEach(function(k){var d=days(k),p=[0,1].map(function(m){return d.reduce(function(s,i){return s+lev[i].p[m]},0)/d.length}),g=ISL[k],o=grp[k]=add('hm-group '+g.tag,'<button class="hm-grp" data-isle="'+k+'" aria-label="Zoom in on '+g.n+'"><b></b><span>'+g.n+'<small aria-hidden="true">'+(k==='dubai'?'':stars(k))+'</small></span>'+TICK+'</button>',p);o.group=k});
    var one=function(w){return '<button class="in-head '+w+'" aria-label="'+esc(nm(w==='him'?'a':'b'))+'"><span><img src="map/'+w+'.webp" alt=""><img class="shut" src="map/'+w+'-blink.webp" alt=""></span>'+TICK+'</button>'};
    face=add('in-face hm-face','<div class="in-pair"><s></s>'+one('him')+one('her')+'</div>',[0,0]);face.at=n<0?'wait':Math.min(n,10);face.isle=here();
    plane=add('in-plane hm-plane','<img src="map/plane.webp" alt="">',[0,0]);road();
  }
  function ball(i){return i==='wait'?18:(W<350?52:60)*(state(i)==='now'?1.15:1)/2}

  // ---- the best camera for every island and for the whole trip ----
  function layout(keep){
    W=root.clientWidth;H=root.clientHeight;if(!W)return;top=$('.hm-bar').getBoundingClientRect().bottom;low=$('.hm-dock').getBoundingClientRect().top;
    root.style.setProperty('--s',(W<350?52:60)+'px');
    Object.keys(ISL).forEach(function(k){
      var ids=Object.keys(lev).filter(function(i){return lev[i].isle===k}),x=ids.map(function(i){return lev[i].p[0]}),y=ids.map(function(i){return lev[i].p[1]}),lo=[Math.min.apply(0,x),Math.min.apply(0,y)],hi=[Math.max.apply(0,x),Math.max.apply(0,y)];
      // the outermost names decide the margins left and right
      var half=function(edge){return ids.reduce(function(m,i){var o=lev[i];return o.p[0]===edge?Math.max(m,o.el.firstChild.offsetWidth/2+10):m},46)},l=half(lo[0]),r=half(hi[0]);
      var small=H<640,up=small?62:here()===k?84:62,down=small?68:74,b=MAPS[k==='dubai'?'uae':k].merc,most=(k==='dubai'?2.3:k==='cebu'?1.6:1.75)*W/(b[2]-b[0]);
      var z=Math.min(most,(W-l-r)/Math.max(hi[0]-lo[0],1e-9),(low-top-up-down)/Math.max(hi[1]-lo[1],1e-9));
      if(k==='dubai'&&lev.wait)z=Math.max(z,(lev.wait.el.firstChild.offsetHeight+14+ball(10)+14)/(hi[1]-lo[1]));      // the countdown sign may run over two or three lines: the house keeps clear of it
      fits[k]={w:W/z,x:(lo[0]+hi[0])/2-(l-r)/2/z,y:(lo[1]+hi[1])/2-((top+up+low-down)/2-H/2)/z};
      // how far one can zoom out before the numbers would touch: from there on the island is one sign
      var near=1e9;ids.forEach(function(i,a){ids.forEach(function(j,c){if(c>a)near=Math.min(near,Math.hypot(lev[i].p[0]-lev[j].p[0],lev[i].p[1]-lev[j].p[1])*z)})});span[k]=fits[k].w*(k==='cebu'?3:k==='dubai'?2:clamp(near/72,1.12,1.6))});
    var e=grp.elnido,s=grp.siargao,m=(grp.siargao.el.firstChild.offsetWidth/2)+12,m2=(e.el.firstChild.offsetWidth/2)+12,z=(W-m-m2)/(s.p[0]-e.p[0]);fits.all={w:W/z,x:(e.p[0]+s.p[0])/2+(m-m2)/2/z,y:(e.p[1]+s.p[1])/2-((top+low)/2-H/2)/z};
    folks={};items=items.filter(function(o){if(o.extra)o.el.remove();return !o.extra});seat();
    if(!keep||!cam)return;stopFly();cam=day>=0?close(day):isle?copy(fits[isle]):limit(copy(cam));if(day>=0)seat();settle();draw();
  }
  function rect(i){var o=lev[i],x=sx(o.p),y=sy(o.p),r=ball(i),t=o.el.querySelector('.hm-nm,.hm-sign').offsetWidth/2,b=i==='wait'?o.el.firstChild.offsetHeight+16:r+34;return [[x-r-4,y-r-(state(i)==='past'?14:4),x+r+4,y+r+8],[x-t-3,y+(i==='wait'?12:r+6),x+t+3,y+b]]}
  function signs(k){return Object.keys(lev).reduce(function(a,i){return lev[i].isle===k?a.concat(rect(i)):a},[])}
  function hit(a,b){return Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))}
  // the two faces sit where they cover no level: above it, or beside it
  function seat(){
    var k=here();through(fits[k],function(){
    busy=signs(k);var o=lev[face.at],r=ball(face.at),x=sx(o.p),y=sy(o.p),best=null;
    [W<350?.8:.9,.62].forEach(function(z){if(best&&(best.bad<1||day>=0))return;var w=122*z,h=70*z;      // smaller only where the normal size finds no free place
    var in0=Math.max(-30,Math.min(30,Math.max(0,w/2+8-x)-Math.max(0,x+w/2+8-W))),t=function(sh){return ['t',0,-r+(face.at==='wait'?8:2),[x-w/2+sh,y-r-h-14,x+w/2+sh,y-r-10],sh]};      // above; near an edge or a neighbour the pair moves aside, its pointer stays on the level
    var can=[t(in0),['r',r+2,0,[x+r+14,y-h/2,x+r+16+w,y+h/2],0],['l',-r-2,0,[x-r-16-w,y-h/2,x-r-14,y+h/2],0],t(36*z/.8),t(-36*z/.8)];
    if(day>=0)can=[can[1]];
    can.forEach(function(c){var b=c[3],bad=busy.reduce(function(s,q){return s+hit(q,b)},0)+20*(Math.max(0,8-b[0])+Math.max(0,b[2]-W+8)+Math.max(0,top+4-b[1]))*w;if(!best||bad<best.bad)best={bad:bad,c:c,z:z}})});
    var c=best.c;face.lv={z:best.z,dx:c[1],dy:c[2],seat:c[0],sh:c[4]/best.z,box:c[3]}});face.how=null;
  }
  function sit(how){                                     // on today's number, or above the island's sign when the island is small
    if(face.how===how)return;face.how=how;var g=grp[here()],s=how==='lv'?face.lv:{z:.75,dx:0,dy:ISL[here()].tag==='t'?-50:-8,seat:here()==='siargao'?'u':'t',sh:0};if(s.seat==='u')s.dy=0;      // under the sign of Siargao: above it hangs the sign of Cebu
    face.p=how==='lv'?lev[face.at].p:g.p;face.dx=s.dx;face.dy=s.dy;face.el.dataset.seat=s.seat;face.el.style.setProperty('--z',s.z);face.el.style.setProperty('--sh',s.sh.toFixed(1)+'px');
  }

  // ---- the dotted road of the whole trip, golden as far as they have come ----
  function road(){
    path=[];var at=function(i){return lev[i].p},ceb=mc(CEB);
    function put(pts,i){var c=[0];for(var j=1;j<pts.length;j++)c.push(c[j-1]+Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]));path.push({p:pts,c:c,lv:i})}
    function bow(a,b,q,n){var mx=(a[0]+b[0])/2-(b[1]-a[1])*q,my=(a[1]+b[1])/2+(b[0]-a[0])*q,o=[];for(var j=0;j<=n;j++){var t=j/n,u=1-t;o.push([u*u*a[0]+2*u*t*mx+t*t*b[0],u*u*a[1]+2*u*t*my+t*t*b[1]])}return o}
    put(bow(mc(WAIT),at(0),.13,400),0);
    ['elnido','siargao'].forEach(function(k){var d=days(k),v=ISL[k].via||{},p=[];d.forEach(function(i,j){if(j&&v[i])p.push([mc(v[i]),i]);p.push([at(i),i])});
      for(var j=0;j<p.length-1;j++){var a=(p[j-1]||p[j])[0],b=p[j][0],c=p[j+1][0],e=(p[j+2]||p[j+1])[0],o=[];
        for(var q=0;q<=24;q++){var t=q/24;o.push([0,1].map(function(m){return .5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-e[m])*t*t+(3*b[m]-a[m]-3*c[m]+e[m])*t*t*t)}))}put(o,p[j+1][1])}});
    put(bow(at(0),at(1),.05,60),1);put(bow(at(4),ceb,.22,60),5);put(bow(ceb,at(5),.22,40),5);put(bow(at(9),ceb,.12,40),10);put(bow(ceb,at(10),.05,400),10);
  }
  function dots(){
    var k=W/cam.w,d=Math.min(2,window.devicePixelRatio||1),w=Math.round(W*d),h=Math.round(H*d),g=ink.getContext('2d');if(ink.width!==w||ink.height!==h){ink.width=w;ink.height=h}else g.clearRect(0,0,w,h);
    var s=Math.pow(2,Math.ceil(Math.log(12/k)/Math.LN2)),n=now(),v=[cam.x-W/2/k-10/k,cam.y-H/2/k-10/k,cam.x+W/2/k+10/k,cam.y+H/2/k+10/k],got=[[],[]];      // even dots at every zoom; they stay where they are while the map is dragged
    path.forEach(function(L){var o=got[L.lv<=n?1:0];for(var j=1;j<L.p.length;j++){var a=L.p[j-1],b=L.p[j];if(Math.max(a[0],b[0])<v[0]||Math.min(a[0],b[0])>v[2]||Math.max(a[1],b[1])<v[1]||Math.min(a[1],b[1])>v[3])continue;
      var c0=L.c[j-1],c1=L.c[j];for(var q=Math.ceil(c0/s)*s;q<c1;q+=s){var t=(q-c0)/(c1-c0),x=((a[0]+(b[0]-a[0])*t)-cam.x)*k+W/2,y=((a[1]+(b[1]-a[1])*t)-cam.y)*k+H/2;if(x>-9&&x<W+9&&y>top+4&&y<H+9)o.push(x,y)}}});
    [[got[0].concat(got[1]),'rgba(0,25,45,.32)',4.4,2],[got[0],'#fff',3.4,0],[got[1],'#ffd75c',3.4,0]].forEach(function(z){g.fillStyle=z[1];g.beginPath();for(var i=0;i<z[0].length;i+=2){var x=z[0][i]*d,y=(z[0][i+1]+z[3])*d,r=z[2]*d;g.moveTo(x+r,y);g.arc(x,y,r,0,7)}g.fill()});
  }

  // ---- capybaras and quokkas on land, dolphins and turtles at sea: at random free places, never on a level, a name or the faces; they stay until tapped ----
  function folk(k){
    if(folks[k]||!spots)return;folks[k]=1;through(fits[k],function(){
    var all=k==='all',hosts=all?['philippines']:k==='dubai'?['gulf','uae']:[k+'-wide',k],no=all?[]:signs(k);
    if(all)Object.keys(grp).forEach(function(q){var o=grp[q],x=sx(o.p),y=sy(o.p),w=o.el.firstChild.offsetWidth/2+6;no.push(ISL[q].tag==='t'?[x-w,y-58,x+w,y+14]:[x-w,y-14,x+w,y+58])});
    if(k===here())no=no.concat([face.lv.box]);else if(all&&here()!=='dubai'){var q=grp[here()].p,u=ISL[here()].tag==='t'?50:8;no.push(here()==='siargao'?[sx(q)-50,sy(q)+50,sx(q)+50,sy(q)+118]:[sx(q)-50,sy(q)-u-80,sx(q)+50,sy(q)-u])}
    var free=function(p,pad){var x=sx(p),y=sy(p),b=[x-31-pad,y-58-pad,x+31+pad,y+10+pad];return b[0]>0&&b[2]<W&&b[1]>top&&b[3]<low-4&&!no.some(function(q){return hit(q,b)})};
    var mine=spots.filter(function(s){return hosts.indexOf(s[0])>=0}),open=mine.filter(function(s){return (s[1]==='land'||s[1]==='sea')&&free([s[2],s[3]],2)}),got=pals[k];
    if(got)got=got.filter(function(g){return free(g.p,0)});
    if(!got||!got.length){got=[];var gap=Math.min(110,W*.28),want=W<350||H<640?3:5,kinds=shuffle(['capy','quok']).concat(shuffle(['dolphin','turtle']),[['capy','quok','dolphin','turtle'][Math.random()*4|0]]);
      kinds=[kinds[0],kinds[2],kinds[1],kinds[3],kinds[4]];shuffle(open);
      kinds.forEach(function(q){if(got.length>=want)return;var sea=q==='dolphin'||q==='turtle';
        for(var i=0;i<open.length;i++){var s=open[i];if((s[1]==='sea')!==sea)continue;var x=sx([s[2],s[3]]),y=sy([s[2],s[3]]);if(got.every(function(g){return Math.hypot(sx(g.p)-x,sy(g.p)-y)>gap})){got.push({k:q,p:[s[2],s[3]]});break}}})}
    pals[k]=got;function put(o){o.extra=1;o.zone=k;return o}
    got.forEach(function(g,i){var o=put(add('in-pal'+(g.k==='dolphin'||g.k==='turtle'?' sea '+g.k:''),K.pal(g.k,i),g.p));o.el.style.setProperty('--d',i*.07+'s');
      o.el.firstChild.addEventListener('click',function(){if(o.gone)return;o.gone=true;K.buzz(true);o.el.firstChild.classList.add('bye');K.hearts(o.el.firstChild);pals[k]=pals[k].filter(function(q){return q!==g});
        setTimeout(function(){vis(o,false);o.off=1},950);if(!pals[k].length)setTimeout(function(){if(!live)return;items=items.filter(function(q){if(q.zone===k)q.el.remove();return q.zone!==k});folks[k]=0;folk(k);draw()},3000)})});
    // slow life around them: waves, a boat, two clouds in free corners
    var n=0;mine.forEach(function(s){if(s[1]!=='wave'||n>=12)return;var p=[s[2],s[3]],x=sx(p),y=sy(p);if(x<0||x>W||y<top||y>H-70)return;n++;put(add('in-wave','<div class="in-waver" style="animation-delay:-'+(n*1.37%4.6).toFixed(2)+'s">'+K.ART.wave+'</div>',p))});
    var boat=open.filter(function(s){return s[1]==='sea'&&got.every(function(g){return Math.hypot(sx(g.p)-sx([s[2],s[3]]),sy(g.p)-sy([s[2],s[3]]))>70})})[0];if(boat)put(add('in-boat','<div class="in-drift">'+K.BOAT+'</div>',[boat[2],boat[3]]));
    n=0;[[.04,.06],[.97,.03],[.98,.5],[.02,.52],[.95,.95],[.05,.95]].forEach(function(f,i){if(n>1)return;var x=f[0]*W,y=top+24+f[1]*(low-top-60),b=[x-56,y-30,x+56,y+30];if(no.some(function(q){return hit(q,b)})||got.some(function(g){return hit([sx(g.p)-31,sy(g.p)-66,sx(g.p)+31,sy(g.p)+8],b)}))return;
      n++;put(add('in-cloud','<div class="in-drift" style="animation-delay:-'+i*3+'s">'+K.CLOUD+'</div>',[(x-W/2)*cam.w/W+cam.x,(y-H/2)*cam.w/W+cam.y]))})});
  }
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a}

  // ---- the camera: never off the pictures, never closer than they are sharp ----
  function limit(c){var b=MAPS.flight.merc,r=H/W;c.w=Math.min(c.w,MAXH/r);c.x=clamp(c.x,b[0]+c.w/2,b[2]-c.w/2);c.y=clamp(c.y,b[1]+c.w*r/2,b[3]-c.w*r/2);return c}
  function view(c){var h=c.w*H/W;return [c.x-c.w/2,c.y-h/2,c.x+c.w/2,c.y+h/2]}
  function cover(v,not){var best='flight';Object.keys(imgs).forEach(function(n){if(n===not||n==='flight')return;var b=imgs[n].b,x=(b[2]-b[0])*FEATHER,y=(b[3]-b[1])*FEATHER;if(b[0]+x<=v[0]&&b[1]+y<=v[1]&&b[2]-x>=v[2]&&b[3]-y>=v[3]&&imgs[n].b[2]-b[0]<imgs[best].b[2]-imgs[best].b[0])best=n});return best}
  function best(c){var n='flight';Object.keys(imgs).forEach(function(q){var b=imgs[q].b,x=(b[2]-b[0])*FEATHER,y=(b[3]-b[1])*FEATHER;if(b[0]+x<c.x&&b[2]-x>c.x&&b[1]+y<c.y&&b[3]-y>c.y&&b[2]-b[0]<imgs[n].b[2]-imgs[n].b[0])n=q});return n}
  function sharp(c){var i=imgs[best(c)];c.w=Math.max(c.w,W*(i.b[2]-i.b[0])/i.w/2.4);return c}

  // ---- pictures: at most MAXIMG hold their pixels, so an iPhone never runs out of memory ----
  function pick(){
    var v=view(cam),base=cover(v),near=[];
    Object.keys(imgs).forEach(function(n){if(n===base)return;var b=imgs[n].b,r=(b[2]-b[0])/cam.w;if(r<.3||r>16||b[2]<v[0]||b[0]>v[2]||b[3]<v[1]||b[1]>v[3])return;near.push([Math.abs(Math.log(r/1.3)),n])});
    near.sort(function(a,b){return a[0]-b[0]});var want=[base].concat(near.map(function(x){return x[1]})),under=cover(v,base),held=0;
    if(want.indexOf(under)<0)want.splice(2,0,under);want=want.slice(0,MAXIMG);      // a spare place holds the next layer down, ready for the zoom out
    Object.keys(imgs).forEach(function(n){var i=imgs[n];if(i.state&&i.state!==3&&want.indexOf(n)<0){i.state=3;i.el.style.opacity=0;i.t=setTimeout(function(){i.state=0;i.el.removeAttribute('src');if(live&&!moving)pick(),draw()},280)}
      if(i.state===3&&want.indexOf(n)>=0){clearTimeout(i.t);i.state=2;i.el.style.opacity=1}if(i.state)held++});
    want.forEach(function(n){var i=imgs[n];if(i.state||held>=MAXIMG)return;held++;i.state=1;i.el.src=MAPS[n].src;
      var ok=function(){if(i.state===1&&i.el.naturalWidth){i.state=2;i.el.style.opacity=1}};i.el.decode?i.el.decode().then(ok,ok):(i.el.onload=ok)});
  }

  // ---- drawing ----
  function draw(){
    var k=W/cam.w,ox=W/2-cam.x*k,oy=H/2-cam.y*k,open=day>=0,end=open?card.offsetTop:H-50;pick();
    Object.keys(imgs).forEach(function(n){var p=imgs[n];if(p.state)p.el.style.transform='translate3d('+(p.b[0]*k+ox).toFixed(2)+'px,'+(p.b[1]*k+oy).toFixed(2)+'px,0) scale('+((p.b[2]-p.b[0])*k/p.w).toFixed(6)+')'});
    var me=here();sit(cam.w<=span[me]?'lv':'grp');
    items.forEach(function(o){if(o.off)return;var x=o.p[0]*k+ox+o.dx,y=o.p[1]*k+oy+o.dy,v=x>-70&&x<W+70&&y>-20&&y<end+(o.extra?0:60);
      // what does not belong to this zoom, or what nobody sees, is off: it does not even move
      if(o.isle&&o!==face)v=v&&cam.w<=span[o.isle];else if(o.group)v=v&&!open&&cam.w>span[o.group];else if(o.zone)v=v&&!open&&(o.zone==='all'?cam.w>fits.all.w*.45&&cam.w<fits.all.w*1.5:cam.w<=span[o.zone]);else if(o===plane)v=!!trip;
      if(o===face&&open)v=v&&day===face.at;
      if(v||o.on)o.el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';vis(o,v)});
    dots();
  }
  function settle(){                                     // the map came to rest: which island is this, and who lives here?
    if(!live)return;var k='',d=1e9;Object.keys(ISL).forEach(function(q){var f=fits[q],e=Math.hypot(f.x-cam.x,f.y-cam.y);if(cam.w<=span[q]&&e<Math.max(f.w,cam.w)*1.1&&e<d){d=e;k=q}});
    if(k!==isle){isle=k;mine()}if(k)folk(k);else if(cam.w>fits.all.w*.45&&cam.w<fits.all.w*1.5)folk('all');draw()}
  function stopFly(){cancelAnimationFrame(raf);moving=null;trip=0}
  // zoom out, travel, zoom in: one smooth curve (van Wijk & Nuij), longer the farther it goes
  function fly(to,ms,then){
    stopFly();to=copy(to);var end=function(){cam=to;moving=null;trip=0;settle();draw();if(then)then()};if(RM||ms===0){end();return}
    var a=copy(cam),dx=to.x-a.x,dy=to.y-a.y,d=Math.hypot(dx,dy),R=1.25,S,at;
    if(d<Math.min(a.w,to.w)*1e-3){S=Math.abs(Math.log(to.w/a.w))/R;at=function(q){return {x:a.x+dx*q,y:a.y+dy*q,w:a.w*Math.pow(to.w/a.w,q)}}}
    else{var R2=R*R,b0=(to.w*to.w-a.w*a.w+R2*R2*d*d)/(2*a.w*R2*d),b1=(to.w*to.w-a.w*a.w-R2*R2*d*d)/(2*to.w*R2*d),r0=-Math.asinh(b0),r1=-Math.asinh(b1);S=(r1-r0)/R;
      at=function(q){var s=q*S,u=a.w/(R2*d)*(Math.cosh(r0)*Math.tanh(R*s+r0)-Math.sinh(r0));return limit({x:a.x+dx*u,y:a.y+dy*u,w:a.w*Math.cosh(r0)/Math.cosh(R*s+r0)})}}
    var far=d>Math.max(a.w,to.w)*1.5&&d>.004,t0=0;ms=ms||clamp(S*(far?430:520),380,far?3400:1500);moving=to;
    if(far){var w=plane.el.firstChild;w.style.transform='rotate('+(Math.atan2(dy,dx)*180/Math.PI-2.7).toFixed(1)+'deg)'}
    raf=requestAnimationFrame(function run(t){if(!t0)t0=t;var q=Math.min(1,(t-t0)/ms),e=q*q*q*(q*(6*q-15)+10);if(q>=1){end();return}
      cam=at(e);if(far){plane.p=[cam.x,cam.y];trip=cam.w>Math.min(a.w,to.w)*2.2&&q<.93?1:0}draw();raf=requestAnimationFrame(run)});
  }
  function close(i){var o=lev[i],f=fits[LV[i][1]],w=f.w/1.45,k=W/w;return {w:w,x:o.p[0]-(state(i)==='now'||i===10&&now()>10?-46/k:0),y:o.p[1]-((top+card.offsetTop)/2-12-H/2)/k}}      // the level in the strip of map above the card

  // ---- a day opens: the camera flies there and the day's card slides up ----
  function open(i){
    if(i<0||i>10)return;var first=day<0,far=!first?LV[i][1]!==LV[day][1]:isle!==LV[i][1];if(first)back=document.activeElement;mark(day,false);
    function up(){day=i;cur=i;fill();inn.scrollTop=0;root.classList.add('open');card.setAttribute('aria-hidden','false');card.inert=false;card.style.transform='';seat();mark(i,true);if(first)$('#hm-x').focus({preventScroll:true})}
    if(far){if(!first){day=-1;hide()}fly(fits[LV[i][1]],0||null,function(){up();fly(close(i),520)})}      // first the journey, then the plan
    else{up();fly(close(i),620)}
  }
  function mark(i,v){if(lev[i])lev[i].el.classList.toggle('sel',v)}
  function hide(){root.classList.remove('open');card.setAttribute('aria-hidden','true');card.inert=true;card.style.transform=''}
  function shut(){
    if(day<0)return;mark(day,false);var i=day;day=-1;hide();haptic();seat();fly(fits[LV[i][1]],520);
    var b=lev[i]&&lev[i].el.querySelector('button');if(b&&(back||document.activeElement===document.body))b.focus({preventScroll:true});back=null;
  }
  function duel(i){var w=S.ticks['d-'+(i+1)],s={a:0,b:0};LV.forEach(function(l,j){var t=S.ticks['d-'+(j+1)];if(t&&s[t.win]!=null)s[t.win]++});w=w&&w.win||'';
    return '<h3>⚔️ The duel</h3><div class="card hm-duel"><p>'+DUEL[i]+'</p><div class="hm-win" role="group" aria-label="Who won?">'+['a','b'].map(function(k){return '<button data-win="'+k+'" aria-pressed="'+(w===k)+'"'+(w===k?' class="on"':'')+'>'+PET[k]+'<span>'+esc(nm(k))+'</span>'+(w===k?'<em>👑</em>':'')+TICK+'</button>'}).join('')+'</div>'+
      '<div class="legend">'+(w?'Tap again to undo.':'Tap who won.')+' Score: '+esc(nm('a'))+' '+s.a+' · '+esc(nm('b'))+' '+s.b+'</div></div>'}
  function fill(){
    var x=DAYS[day],at=inn.scrollTop,food=FOOD.filter(function(f){return f.day===day+1});$('#hm-no').className='hm-no '+state(day);$('#hm-no').textContent=day===10?'🏠':day+1;$('#hm-name').textContent=LV[day][0];$('#hm-date').textContent=x.d;
    inn.innerHTML='<div class="hm-t">'+x.t+'</div>'+(x.tag?'<span class="tag">'+x.tag+'</span>':'')+stopsHTML(day)+(food.length?'<h3>🍽️ Food today</h3>'+food.map(foodCard).join(''):'')+duel(day)+
      '<div class="nav2">'+(day?'<button data-go="'+(day-1)+'">◀ '+LV[day-1][0]+'</button>':'')+(day<10?'<button data-go="'+(day+1)+'">'+LV[day+1][0]+' ▶</button>':'')+'</div>';inn.scrollTop=at}
  function won(k){var id='d-'+(day+1),old=S.ticks[id],same=old&&old.win===k;K.buzz(!same);
    writeDoc('ticks',id,same?{done:false,win:'',by:me,at:Date.now()}:{done:true,win:k,by:me,at:Date.now()});var b=inn.querySelector('[data-win="'+k+'"]');if(!same&&b&&!RM)K.hearts(b);if(b)b.focus({preventScroll:true});
    toast(same?'Duel reopened':'👑 '+nm(k)+' wins',function(){writeDoc('ticks',id,old?Object.assign({},old):{done:false,win:'',by:me,at:Date.now()})})}

  // ---- fingers: drag in every direction, pinch around the fingers, double tap to come closer ----
  function fingers(){
    var pts={},n=0,moved=false,x0=0,y0=0,trail=[],tap=0,tx=0,ty=0;
    function two(){var k=Object.keys(pts);return [pts[k[0]],pts[k[1]]]}
    function zoom(px,py,f){var k=W/cam.w,gx=cam.x+(px-W/2)/k,gy=cam.y+(py-H/2)/k;cam.w*=f;sharp(limit(cam));k=W/cam.w;cam.x=gx-(px-W/2)/k;cam.y=gy-(py-H/2)/k;limit(cam)}
    root.addEventListener('pointerdown',function(e){if(e.target.closest('.hm-card,.hm-bar,.hm-dock')||n>1)return;if(day<0)stopFly();pts[e.pointerId]=[e.clientX,e.clientY];n++;if(n===1){x0=e.clientX;y0=e.clientY;moved=false}else moved=true;trail=[[e.timeStamp,e.clientX,e.clientY]]});
    root.addEventListener('pointermove',function(e){var p=pts[e.pointerId];if(!p||day>=0)return;var x=e.clientX,y=e.clientY;
      if(!moved){if(Math.hypot(x-x0,y-y0)<8)return;moved=true;p[0]=x;p[1]=y;Object.keys(pts).forEach(function(id){try{root.setPointerCapture(+id)}catch(q){}});return}
      if(n===1){cam.x-=(x-p[0])*cam.w/W;cam.y-=(y-p[1])*cam.w/W;limit(cam);pts[e.pointerId]=[x,y];trail.push([e.timeStamp,x,y]);while(trail.length>2&&e.timeStamp-trail[0][0]>90)trail.shift()}
      else{var a=two(),d0=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),m0=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2];pts[e.pointerId]=[x,y];a=two();var d1=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]),m1=[(a[0][0]+a[1][0])/2,(a[0][1]+a[1][1])/2];
        cam.x-=(m1[0]-m0[0])*cam.w/W;cam.y-=(m1[1]-m0[1])*cam.w/W;if(d0>8&&d1>8)zoom(m1[0],m1[1],d0/d1);trail=[]}
      if(!raf2)raf2=requestAnimationFrame(function(){raf2=0;if(live)draw()})});
    var raf2=0;
    function up(e){if(!pts[e.pointerId])return;delete pts[e.pointerId];n--;if(n){trail=[];return}
      if(!moved){if(e.type!=='pointerup'||e.target.closest('button'))return;if(day>=0){shut();return}
        if(e.timeStamp-tap<320&&Math.hypot(e.clientX-tx,e.clientY-ty)<30){tap=0;var c=copy(cam);zoom(e.clientX,e.clientY,.45);var to=cam;cam=c;fly(to,320)}else{tap=e.timeStamp;tx=e.clientX;ty=e.clientY;settle()}return}
      if(day>=0)return;setTimeout(function(){moved=false},0);
      // let go while moving: the map glides on and slows down
      var a=trail[0],b=trail[trail.length-1],dt=a&&b?b[0]-a[0]:0,vx=dt>12?(b[1]-a[1])/dt:0,vy=dt>12?(b[2]-a[2])/dt:0,t0=0;if(e.type!=='pointerup'||!b||e.timeStamp-b[0]>60||Math.hypot(vx,vy)<.15||RM){settle();return}
      moving=cam;raf=requestAnimationFrame(function run(t){if(t0){var d=Math.min(40,t-t0);cam.x-=vx*d*cam.w/W;cam.y-=vy*d*cam.w/W;limit(cam);var f=Math.pow(.9955,d);vx*=f;vy*=f;draw()}t0=t;if(Math.hypot(vx,vy)<.02){moving=null;settle();return}raf=requestAnimationFrame(run)})}
    root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
    root.addEventListener('click',function(e){if(moved){e.stopPropagation();e.preventDefault()}},true);
    var idle=0;root.addEventListener('wheel',function(e){if(day>=0||e.target.closest('.hm-card,.hm-dock'))return;e.preventDefault();stopFly();zoom(e.clientX,e.clientY,Math.exp(clamp(e.deltaY,-120,120)*.0022));draw();clearTimeout(idle);idle=setTimeout(settle,160)},{passive:false});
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
  function drop(){Object.keys(imgs).forEach(function(n){var i=imgs[n];clearTimeout(i.t);i.state=0;i.el.style.opacity=0;i.el.removeAttribute('src')})}
  function on(v,to){
    if(v===live){if(v&&to!=null)open(to);return}
    if(!v){live=false;stopFly();day=-1;hide();drop();over.innerHTML='';items=[];folks={};cam=null;isle='';return}
    if(!K)build();live=true;last=now();bars();populate();layout();mine(true);cam=copy(fits[to!=null?LV[to][1]:here()]);settle();draw();if(to!=null)open(to);
    if(!spots)fetch('map/life.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){spots=j;if(live&&!moving)settle()}).catch(function(){});
  }
  function refresh(){if(!live)return;bars();if(now()!==last){last=now();if(day<0){populate();layout();isle='';cam=copy(fits[here()]);settle();return}}
    var c=cam,m=moving;populate();layout();cam=c;if(day>=0){fill();mark(day,true)}if(!m)settle();draw()}
  window.__home=function(){return {live:live,isle:isle,day:day,still:live&&!moving,imgs:Object.keys(imgs).filter(function(n){return imgs[n].state}).length,ready:Object.keys(imgs).every(function(n){var s=imgs[n].state;return s===0||s===2}),cam:cam&&copy(cam),fits:fits}};      // read-only, for tests
  return {on:on,refresh:refresh};
})();

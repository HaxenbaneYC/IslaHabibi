// ---- kisses ----
// Every kiss is drawn sample by sample the moment a face is tapped, with its own length, pitch and wetness: no two are the same. who: 'a' him, lower · 'b' her, higher
var Kiss=(function(){
  var KINDS=['peck','double','smooch','squeak','mwah'],bag=[],last='',live=0;
  function r(a,b){return a+Math.random()*(b-a)}
  function reson(){var a=0,b=0;return function(x,f,bw,R){var q=Math.exp(-Math.PI*bw/R),y=(1-q)*x+2*q*Math.cos(2*Math.PI*f/R)*a-q*q*b;b=a;a=y;return y}}
  function norm(o,v){var m=0;for(var i=0;i<o.length;i++)m=Math.max(m,Math.abs(o[i]));for(i=0;i<o.length;i++)o[i]*=v/(m||1);return o}
  // lips part: air is sucked in, faster and brighter, then they pop open
  function smack(R,len,up,tone){
    var n=len*R|0,t=.06*R|0,o=new Float32Array(n+t),A=reson(),B=reson(),C=reson(),D=reson(),ph=0,fl=1,to=1,f1=r(850,1150)*up,f2=r(2300,2900)*up,g=r(1.45,1.9),p0=r(1250,1700)*up,pp=0,sq=r(1500,2100)*up;
    for(var i=0;i<n;i++){var q=i/n;if(i%(R/r(45,80)|0)===0)to=r(.45,1);fl+=(to-fl)*.004;var e=Math.pow(q,1.9)*fl*Math.min(1,i/(R*.006)),x=(Math.random()*2-1);ph+=2*Math.PI*sq*(1+.7*q*q+.02*Math.sin(i/R*260))/R;
      o[i]=e*(3.2*A(x,f1*(1+(g-1)*q),260,R)+3.6*B(x,f2*(1+(g-1)*.6*q),420,R)+tone*Math.sin(ph)*(.5+.5*fl))}
    for(i=0;i<t;i++){var s=i/R;pp+=2*Math.PI*p0*(.38+.62*Math.exp(-s*150))/R;x=Math.random()*2-1;
      o[n+i]+=1.15*Math.sin(pp)*Math.exp(-s*115)+(s<.012?1.5*C(x,3300*up,900,R)*(1-s/.012)*4:0)+.55*D(x,1500*up,700,R)*Math.exp(-s*60)}
    return norm(o,1)}
  // "mmm-WAH": lips closed, hum, pop, open mouth
  function mwah(R,f0){
    var m=r(.1,.2),a=r(.2,.32),n=(m+a)*R|0,o=new Float32Array(n),F=[reson(),reson(),reson(),reson()],ph=0,pop=smack(R,r(.03,.05),f0>170?1.12:.92,0),k=(m-.035)*R|0,lift=r(1.12,1.35);
    for(var i=0;i<n;i++){var s=i/R,w=s<m?0:Math.min(1,(s-m)/.09),q=s<m?s/m:(s-m)/a,f=f0*(s<m?1+(lift-1)*q:lift*(1-.3*q))*(1+.008*Math.sin(s*34));ph+=f/R;ph-=ph|0;
      var g=(ph<.4?Math.sin(Math.PI*ph/.4):-.35*Math.exp(-(ph-.4)*14))+.05*(Math.random()*2-1),e=s<m?Math.min(1,s/.03)*(.1+.1*q):(.2+.8*Math.min(1,(s-m)/.03))*Math.pow(1-q,1.25);
      o[i]=e*(F[0](g,280+520*w,90+50*w,R)*3+w*(F[1](g,650+620*w,130,R)*2.6+F[2](g,2650,220,R)*1.1+F[3](g,3500,300,R)*.5)+(1-w)*.15*F[1](g,1000,300,R))}
    norm(o,.95);for(i=0;i<pop.length&&k+i<n;i++)if(k+i>=0)o[k+i]+=pop[i]*.62;return norm(o,1)}
  function join(R,parts){var n=parts.reduce(function(s,p){return Math.max(s,(p[0]*R|0)+p[1].length)},0),o=new Float32Array(n);parts.forEach(function(p){var at=p[0]*R|0;for(var i=0;i<p[1].length;i++)o[at+i]+=p[1][i]*p[2]});return norm(o,1)}
  function make(kind,who,R){var u=(who==='b'?1.14:.94)*r(.92,1.09);
    if(kind==='peck')return smack(R,r(.045,.085),u,0);
    if(kind==='double'){var gap=r(.13,.2);return join(R,[[0,smack(R,r(.04,.06),u,0),.8],[gap,smack(R,r(.045,.075),u*1.07,0),1]].concat(Math.random()<.35?[[gap*2,smack(R,.05,u*1.13,0),.9]]:[]))}
    if(kind==='smooch')return smack(R,r(.2,.34),u,.05);
    if(kind==='squeak')return smack(R,r(.13,.22),u*1.08,.55);
    return mwah(R,(who==='b'?215:122)*r(.92,1.12))}
  function pick(){if(!bag.length){bag=KINDS.slice();for(var i=bag.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=bag[i];bag[i]=bag[j];bag[j]=t}if(bag[bag.length-1]===last)bag.unshift(bag.pop())}return last=bag.pop()}
  function play(who){var c=Song.context();if(!c||live>5)return;var kind=pick(),d=make(kind,who,c.sampleRate),b=c.createBuffer(1,d.length,c.sampleRate),s=c.createBufferSource(),g=c.createGain();b.getChannelData(0).set(d);
    g.gain.value=(kind==='mwah'?.5:.42)*r(.85,1);s.buffer=b;s.connect(g);g.connect(c.destination);live++;s.onended=function(){live--};s.start();log.push([who,kind,d.length])}
  var log=[];window.__kiss=function(){return log};      // read-only, for tests
  return {play:play,make:make,KINDS:KINDS};
})();

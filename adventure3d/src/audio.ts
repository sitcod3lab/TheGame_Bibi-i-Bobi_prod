export class Sound {
 private ctx:AudioContext|null=null;
 enabled=true;
 unlock(){try{this.ctx??=new AudioContext();if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});}catch{}}
 tone(freq:number,delay=0,duration=.16){
  if(!this.enabled||!this.ctx||this.ctx.state!=='running')return;
  const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();
  o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);
  g.gain.exponentialRampToValueAtTime(.065,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+duration);o.onended=()=>{o.disconnect();g.disconnect();};
 }
 collect(){[523.25,659.25,783.99].forEach((n,i)=>this.tone(n,i*.09));}
 win(){[523.25,587.33,659.25,783.99,1046.5].forEach((n,i)=>this.tone(n,i*.12,.24));}
 click(){this.tone(440,0,.09);}
 dispose(){void this.ctx?.close();this.ctx=null;}
}

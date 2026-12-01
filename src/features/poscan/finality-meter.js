// Browser-observed finality latency, not historical consensus timestamps.
export class FinalityMeter {
  constructor(){this.reset();}
  reset(){this.pending=new Map();this.samples=[];this.previous=null;this.last=null;}
  observe(chain,finalized,now){
    if(this.last!==null && now-this.last>20000)this.reset();
    this.last=now;
    const hashes=new Set(chain.map(b=>b.hash));
    for(const [hash,b] of this.pending){
      if(!hashes.has(hash)){this.pending.delete(hash);continue;}
      if(b.height<=finalized){this.samples.push((now-b.time)/1000);this.pending.delete(hash);}
    }
    if(this.previous!==null)for(const b of chain){
      if(b.height>this.previous && b.height>finalized && !this.pending.has(b.hash))this.pending.set(b.hash,{height:b.height,time:now});
    }
    this.previous=chain.at(-1)?.height??null;
    this.samples=this.samples.slice(-30);
    return this.samples.length>=3?this.samples.reduce((a,b)=>a+b,0)/this.samples.length:null;
  }
}

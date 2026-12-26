// CLOSURE-003 item6: contact lifecycle identity. One lifecycle per
// collider pair; multi contact points merge into that lifecycle.
export interface ContactEvent{runId:string;generation:number;pair:string;lifecycleId:number;type:'ENTER'|'EXIT'|'ABORT';note:string;points:number}
export class ContactLifecycleTracker{
  generation=0; private nextId=1;
  private open=new Map<string,number>(); private closed=new Map<number,string>();
  events:ContactEvent[]=[];
  private runId:string;
  constructor(runId:string){this.runId=runId;}
  private rec(pair:string,id:number,type:ContactEvent['type'],note:string,points=0){
    const e={runId:this.runId,generation:this.generation,pair,lifecycleId:id,type,note,points};
    this.events.push(e);return e;}
  enter(pair:string,points=1){
    const cur=this.open.get(pair);
    if(cur!==undefined)return{...this.rec(pair,cur,'ENTER','duplicate-enter',points),isNew:false};
    const id=this.nextId++;this.open.set(pair,id);
    return{...this.rec(pair,id,'ENTER','opened',points),isNew:true};}
  exit(pair:string){
    const cur=this.open.get(pair);
    if(cur!==undefined){this.open.delete(pair);this.closed.set(cur,pair);
      return this.rec(pair,cur,'EXIT','closed');}
    // late exit for an aborted/closed lifecycle of same pair: attribute to
    // the most recent closed id, never touch a newer open lifecycle.
    let late=-1;for(const[id,p]of this.closed)if(p===pair&&id>late)late=id;
    if(late>0)return this.rec(pair,late,'EXIT','late-exit-after-abort');
    return this.rec(pair,0,'EXIT','orphan-exit');}
  abortAll(reason:string){
    const out:ContactEvent[]=[];
    for(const[pair,id]of[...this.open]){this.open.delete(pair);this.closed.set(id,pair);
      out.push(this.rec(pair,id,'ABORT',reason));}
    this.generation++;return out;}
  get openCount(){return this.open.size;}
  isOpen(pair:string){return this.open.has(pair);}
}

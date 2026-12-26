// CLOSURE-003 item6/A: contact lifecycle identity. Pair = sheep|other
// collider UUIDs. Late EXIT after ABORT consumes the oldest aborted
// lifecycle of that pair first and never closes a newer open lifecycle.
export interface ContactEvent{runId:string;generation:number;selfId:string;otherId:string;pair:string;lifecycleId:number;type:'ENTER'|'EXIT'|'ABORT';note:string;points:number}
export class ContactLifecycleTracker{
  generation=0; private nextId=1; private runId:string;
  private open=new Map<string,number>();
  private aborted=new Map<string,number[]>(); // pair -> FIFO aborted ids awaiting late exit
  events:ContactEvent[]=[];
  constructor(runId:string){this.runId=runId;}
  private rec(selfId:string,otherId:string,id:number,type:ContactEvent['type'],note:string,points=0){
    const e={runId:this.runId,generation:this.generation,selfId,otherId,
      pair:selfId+'|'+otherId,lifecycleId:id,type,note,points};
    this.events.push(e);return e;}
  enter(selfId:string,otherId:string,points=1){
    const pair=selfId+'|'+otherId;const cur=this.open.get(pair);
    if(cur!==undefined)return{...this.rec(selfId,otherId,cur,'ENTER','duplicate-enter',points),isNew:false};
    const id=this.nextId++;this.open.set(pair,id);
    return{...this.rec(selfId,otherId,id,'ENTER','opened',points),isNew:true};}
  exit(selfId:string,otherId:string){
    const pair=selfId+'|'+otherId;
    const queue=this.aborted.get(pair);
    if(queue&&queue.length){const old=queue.shift()!;
      // Engine EXIT carries no lifecycle id: if a newer lifecycle is open,
      // attribution is uncertain. Consume oldest aborted, keep new open,
      // flag uncertainty instead of faking a clean pairing.
      const note=this.open.has(pair)?'ambiguous-exit-uncertain':'late-exit-after-abort';
      return this.rec(selfId,otherId,old,'EXIT',note);}
    const cur=this.open.get(pair);
    if(cur!==undefined){this.open.delete(pair);
      return this.rec(selfId,otherId,cur,'EXIT','closed');}
    return this.rec(selfId,otherId,0,'EXIT','orphan-exit');}
  abortAll(reason:string){
    const out:ContactEvent[]=[];
    for(const[pair,id]of[...this.open]){
      this.open.delete(pair);
      const q=this.aborted.get(pair)??[];q.push(id);this.aborted.set(pair,q);
      const[selfId,otherId]=pair.split('|');
      out.push(this.rec(selfId,otherId,id,'ABORT',reason));}
    this.generation++;return out;}
  get openCount(){return this.open.size;}
  isOpen(selfId:string,otherId:string){return this.open.has(selfId+'|'+otherId);}
}

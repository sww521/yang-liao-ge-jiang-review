// CLOSURE-003 item6/A: contact lifecycle identity. Pair = sheep|other
// collider UUIDs. Late EXIT after ABORT consumes the oldest aborted
// lifecycle of that pair first and never closes a newer open lifecycle.
export interface ContactEvent{runId:string;generation:number;selfId:string;otherId:string;pair:string;lifecycleId:number;type:'ENTER'|'EXIT'|'ABORT'|'UNCERTAIN';note:string;points:number}
export class ContactLifecycleTracker{
  generation=0; private nextId=1; private runId:string;
  private open=new Map<string,number>();
  private aborted=new Map<string,number[]>();
  private uncertain=new Set<string>();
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
      // Engine EXIT carries no lifecycle id. With a newer lifecycle open,
      // attribution is unprovable: record UNCERTAIN, consume oldest aborted,
      // keep new lifecycle open (never fake normal close). It is cleaned
      // only by ABORT (Reset/blur/hide/fall/destroy).
      if(this.open.has(pair)){this.uncertain.add(pair);return this.rec(selfId,otherId,old,'UNCERTAIN','ambiguous-exit-uncertain');}
      return this.rec(selfId,otherId,old,'EXIT','late-exit-after-abort');}
    if(this.uncertain.has(pair))
      return this.rec(selfId,otherId,this.open.get(pair)??0,'UNCERTAIN','uncertain-open-awaiting-abort');
    const cur=this.open.get(pair);
    if(cur!==undefined){this.open.delete(pair);
      return this.rec(selfId,otherId,cur,'EXIT','closed');}
    return this.rec(selfId,otherId,0,'EXIT','orphan-exit');}
  abortAll(reason:string){
    const out:ContactEvent[]=[];
    // WeChat minigame transpilation breaks Map-entry destructuring
    // (pair arrived undefined in E4 devtools); use forEach + guards.
    const entries:{pair:string;id:number}[]=[];
    this.open.forEach((id,pair)=>{entries.push({pair:typeof pair==='string'?pair:'identity-anomaly:pair',id});});
    this.open.clear();
    for(const en of entries){
      const q=this.aborted.get(en.pair)??[];q.push(en.id);this.aborted.set(en.pair,q);
      const parts=en.pair.split('|');
      out.push(this.rec(parts[0]??'identity-anomaly:self',parts[1]??'identity-anomaly:other',en.id,'ABORT',reason));}
    this.uncertain.clear();this.generation++;return out;}
  get openCount(){return this.open.size;}
  isOpen(selfId:string,otherId:string){return this.open.has(selfId+'|'+otherId);}
}

export function contactIdsFromEvent(ev:any){
  // Real Collider UUID only; missing = explicit identity anomaly, never
  // node uuid/name or a fixed string impersonating a Collider.
  return{selfId:ev?.selfCollider?.uuid??'identity-anomaly:self',
    otherId:ev?.otherCollider?.uuid??'identity-anomaly:other'};}
export function processContactExit(tracker:ContactLifecycleTracker,ev:any,
  log:(tag:string,msg:string)=>void){
  const ids=contactIdsFromEvent(ev);
  const rec=tracker.exit(ids.selfId,ids.otherId);
  log(rec.type==='UNCERTAIN'?'CONTACT-UNCERTAIN':'CONTACT-EXIT',formatContactEvent(rec));
  if(rec.type==='UNCERTAIN')
    for(const e of tracker.abortAll('uncertain-cleanup'))
      log('CONTACT-ABORT',formatContactEvent(e)+' reason=uncertain-cleanup');
  return rec;}
export function formatContactEvent(e:ContactEvent){
  return `runId=${e.runId} generation=${e.generation} selfId=${e.selfId} otherId=${e.otherId} pair=${e.pair} lifecycleId=${e.lifecycleId} type=${e.type} note=${e.note} points=${e.points}`;}

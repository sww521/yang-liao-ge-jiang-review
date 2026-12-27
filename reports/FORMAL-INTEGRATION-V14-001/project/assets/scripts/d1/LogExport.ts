// Test-layer log buffer + clipboard export (adjudication A). Diagnostic only.
export class LogBuffer{
  lines:string[]=[];total=0;dropped=0;cap:number;
  constructor(cap=20000){this.cap=cap;}
  push(line:string){this.total++;this.lines.push(line);if(this.lines.length>this.cap){this.lines.shift();this.dropped++;}}
  get complete(){return this.dropped===0;}
  serialize(runId:string){
    const h=`[EXPORT-BEGIN] runId=${runId} total=${this.total} exported=${this.lines.length} dropped=${this.dropped} complete=${this.complete}`;
    const f=`[EXPORT-END] total=${this.total} exported=${this.lines.length} dropped=${this.dropped} complete=${this.complete}`;
    return [h,...this.lines,f].join('\n');}
  exportToClipboard(runId:string,wx:any,nav:any,done:(ok:boolean,summary:string)=>void){
    const text=this.serialize(runId);
    const summary=`total=${this.total} exported=${this.lines.length} dropped=${this.dropped} complete=${this.complete}`;
    if(wx?.setClipboardData){wx.setClipboardData({data:text,success:()=>done(true,summary+' clipboard=ok'),fail:()=>done(false,summary+' clipboard=FAIL')});}
    else if(nav?.clipboard?.writeText){nav.clipboard.writeText(text).then(()=>done(true,summary+' clipboard=ok')).catch(()=>done(false,summary+' clipboard=FAIL'));}
    else done(false,summary+' clipboard=FAIL');}
}

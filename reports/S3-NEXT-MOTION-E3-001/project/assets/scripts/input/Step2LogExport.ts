// YLJ-S3-STAGE2-STEP2-INPUT-001: TEST-ONLY log buffer + export.
// Pure logic (no 'cc'); browser download guarded so Node/E2 can import it.
export class Step2LogExport{
  lines:string[]=[]; private seq=0;
  private runId:string; private nowMs:()=>number;
  constructor(runId:string,nowMs:()=>number){this.runId=runId;this.nowMs=nowMs;}
  log=(tag:string,msg:string)=>{
    const line=`[${this.runId}] [${++this.seq}] [${tag}] t=${this.nowMs().toFixed(0)}ms ${msg}`;
    this.lines.push(line);
    if(typeof console!=='undefined')console.log(line);
    return line;
  };
  text(){return this.lines.join('\n');}
  async sha256():Promise<string>{
    try{
      const c:any=(globalThis as any).crypto;
      const buf=await c.subtle.digest('SHA-256',new TextEncoder().encode(this.text()));
      return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
    }catch(e){return 'UNAVAILABLE';}
  }
  async download(){
    const sha=await this.sha256();
    this.log('EXPORT',`lines=${this.lines.length} logSha256=${sha}`);
    try{
      const g:any=globalThis as any;
      if(g.wx&&g.wx.setClipboardData){
        g.wx.setClipboardData({data:this.text(),
          success:()=>this.log('EXPORT','clipboard ok (wx)'),
          fail:(e:any)=>this.log('EXPORT',`clipboard fail ${JSON.stringify(e)}`)});
        return;
      }
      const blob=new g.Blob([this.text()],{type:'text/plain;charset=utf-8'});
      const a=g.document.createElement('a');
      a.href=g.URL.createObjectURL(blob);
      a.download=`step2-input-log-${this.runId}.txt`; a.click();
      g.URL.revokeObjectURL(a.href);
    }catch(e){this.log('EXPORT',`download failed ${e}`);}
  }
}

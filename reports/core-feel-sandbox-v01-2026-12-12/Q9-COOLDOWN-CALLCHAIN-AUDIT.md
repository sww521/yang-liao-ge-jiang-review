# Q9冷却调用链核查（基准603d9dc6）
调用链：输入up→core.ts:283/305 sheep.top()（冷却内return false，lastTop不变）→Sandbox.ts:217-222 记录previousTop，仅lastTop变化才tryTopHit→contactTop定目标→topContact结算犟气+木箱位移。
结论[源码确认]：650ms全局冷却同时限制冲量、犟气收益、木箱位移三者，冷却内再次顶（同/不同目标）三项皆无；冷却结束恢复。持续接触不重复结算（tryTopHit只在顶触发时调用，clearSeparatedContacts分离时重置接触边沿）。爆发走burstUntil变化路径（Sandbox:221），不经top冷却，可推箱4。
漏洞：全局冷却换目标也迟钝；爆发与顶连续可能双结算（条件：满气爆发紧接顶）。最小修复建议：暂不改，Creator验手感后再议。未验证：真机时序。

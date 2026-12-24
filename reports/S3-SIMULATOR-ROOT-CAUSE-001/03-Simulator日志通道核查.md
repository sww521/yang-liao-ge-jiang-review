# 03 Simulator日志通道核查
事实：project.log含原生层DEBUG、JS bullet wasm loaded、[PHYSICS]: using bullet，止于XMLHttpRequest_finalize；无JS业务console.log。Creator Console把Simulator日志折叠为单行条目（用户照片证实）。13:58编辑器预览两行带[PreviewInEditor]前缀，与Simulator通道不同。
链路图：Stage1Probe.console.log（第7/15行，已证实被调用见02）→ Simulator JS运行时console（有依据未证实：using bullet为引擎JS日志进入project.log，业务log是否同通道无法确认）→ 用户读取project.log/折叠控制台（已证实读取位置）→ 仓库归档（仅notes摘要，project.log原件未入仓，已证实缺口）。
判断：Creator Console与project.log不是可等同的完整通道证据；project.log以原生/引擎日志为主，尾部截断于资源加载阶段，业务console.log未出现。不能排除探针执行而日志未被捕获，恰相反02证明第7行已执行，故R3/R7为最强解释。using bullet只证明引擎物理启用，不证明探针日志通道。过滤/折叠/进程分离均可能，现有证据无法区分具体机制，标无法确认。

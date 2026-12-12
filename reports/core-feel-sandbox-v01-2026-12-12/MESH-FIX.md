# Mesh修复审核材料
位置 Sandbox.ts:81 addBox内。修改前 renderer.mesh = sphere ? primitives.sphere() : primitives.box();（IGeometry非Mesh）
修改后 renderer.mesh = utils.createMesh(sphere ? primitives.sphere() : primitives.box());
导入：from 'cc' 增加 utils。createMesh返回Mesh赋给MeshRenderer.mesh。
全工程.mesh赋值仅此一处（grep证据）。地面/斜坡/水/木箱/栅栏/加固/羊身体头全部经addBox统一创建Mesh+材质，碰撞由core collideStep AABB（boxes列表）承担。
测试：30项Node PASS（此前日志），TS本地桩检查。Creator真实运行/微信/真机未验证。
ZIP SHA256 9c80ae52fca02daa2d7f3faa28fa4877d51a1b4ae10953531d2d2fca4f32062f

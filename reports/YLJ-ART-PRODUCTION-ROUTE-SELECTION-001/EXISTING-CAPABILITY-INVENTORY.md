# 现有能力盘点（2027-01-02实查）

## AI图像
|工具|版本/入口|免费|限制|商用|
|---|---|---|---|---|
|Kolors|Kwai-Kolors/Kolors，硅基流动API|0元/张|约1K、AI水印、实名|COMMERCIAL-USE-UNVERIFIED（原厂商用登记）|
|智谱CogView|custom.zhipu|免费档|未实测生图|UNVERIFIED|
|Gemini|custom.gemini|免费档|内容可能被用于改进产品|参谋用，不作资产来源|
|本地生图|无GPU|—|不可跑|—|

## AI图生3D（已接入）
TokenHub hy-3d-3.6（免费额度已耗尽，12-31实测）/hy-3d-3.6-flash（25积分/件带纹理，本轮实证2件成功）；混元直连免费积分已尽且会转后付费，未调用。19个视觉模型含纹理/拓扑/绑骨/动作，剩余量UNVERIFIED。

## 本地软件（实查）
Blender 4.2.0（~/workspace/tools/blender）+4.0.2；Python 3.12.3；Node v24.22.1；Material Maker 1.8；glTF Transform CLI 4.5.1（meshopt扩展Creator导入曾失败，禁用压缩扩展）；MeshLab venv；TripoSG源码（MIT，需CUDA≥8GB，本机不可跑）；Poly Haven纹理3张（写实）。Krita/GIMP/Instant Meshes未装。

## 已有资产分类（哈希见SHA256SUMS/evidence）
- 可复用候选（技术验证过、视觉待裁决）：flash树/岩/灌木9件变体（优化后1.5-3万面，但贴图4096致单件2.7-4.7MB，须压1024）、木箱/弹簧（原始约19.6万面未优化）。
- 待验证：水体/草地图集/森林LOD（E3已测有缺陷登记）、混元A8资产13件。
- 仅参考：全部概念图、宣传片帧、tree.js烘焙树。
- 失败样板：程序化场景各轮、本轮草簇/地形块（新证据）。
- 许可不清：凡以Kolors图为输入的生成资产（输入权利链未清），标COMMERCIAL-USE-UNVERIFIED；不删除、保留待裁决。

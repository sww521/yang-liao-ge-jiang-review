# BEFORE-AFTER-INDEX — YLJ-A8-PROMO-VISUAL-QUALITY-CLOSE-001

固定机位原则：before 与 after 使用同一组相机定义（`src/build_scene.py` CAMS，
与 A8 原始构建相同坐标/朝向/焦距），同一分辨率 1152×648、Cycles CPU、
6 samples、去噪、AgX/Punchy。compare 板为上下并排（上 BEFORE / 下 AFTER），
只加标签条，不改原图像素、不裁剪、不后期调色。

## 任务书八个必需视角

| # | 任务书视角 | before | after | compare |
|---|---|---|---|---|
| 1 | 场景整体总览 | images/before/02_overview_tilt.png（另 01_overview_top） | images/after/02_overview_tilt.png（另 01） | images/compare/02_overview_tilt_compare.jpg（另 01） |
| 2 | 起点草原近景 | images/before/04_start_to_crates.png | images/after/04_start_to_crates.png | images/compare/04_start_to_crates_compare.jpg |
| 3 | 木箱和基础机关 | images/before/05_crates_to_bridge.png | images/after/05_crates_to_bridge.png | images/compare/05_crates_to_bridge_compare.jpg |
| 4 | 绳桥和峡谷 | images/before/06_bridge_to_sluice.png（另 13_bridge_close） | images/after/06_bridge_to_sluice.png（另 13） | images/compare/06_bridge_to_sluice_compare.jpg（另 13） |
| 5 | 瀑布和水闸 | images/before/11_waterfall_close.png（另 07_sluice_to_goose） | images/after/11_waterfall_close.png（另 07） | images/compare/11_waterfall_close_compare.jpg（另 07） |
| 6 | 大鹅领地 | images/before/14_goose_wetland_close.png（另 08_goose_to_plaza） | images/after/14_goose_wetland_close.png（另 08） | images/compare/14_goose_wetland_close_compare.jpg（另 08） |
| 7 | 晨钟地标及周围环境 | images/before/12_plaza_close.png（另 09_plaza_to_return） | images/after/12_plaza_close.png（另 09） | images/compare/12_plaza_close_compare.jpg（另 09） |
| 8 | 远景云海、浮岛和岛缘 | images/before/03_game_panorama.png | images/after/03_game_panorama.png（另 17_far_cloudsea） | images/compare/03_game_panorama_compare.jpg |

## 三类缺陷近景对照

| 缺陷 | before 证据 | after 近景 | 说明 |
|---|---|---|---|
| P0-01 树冠发黑 | Creator E3 原始录像/照片（creator-e3-001）+ 法线审计 evidence/audit-before.log（trees_merged 内向面 98.9%） | images/after/15_tree_canopy_close.png | Blender 离线 before 图因双面着色掩盖了发黑，故 before 以 Creator 实拍 + 审计数据为准，不拿离线图冒充 |
| P0-02 岩石发黑 | Creator E3 原始证据 + audit-before.log（rocks_merged 内向面 99.7%） | images/after/16_rock_close.png | 同上 |
| P0-03 悬空深色块 | images/before/11_waterfall_close.png（瀑布面上灰岩）+ Creator E3 证据 | images/after/11_waterfall_close.png | 瀑布走廊/陡坡/无支撑岩石已按规则剔除，见 DEFECT-ROOT-CAUSE.md |

## 其他图

- images/after/18_plaza_showcase_SHOWCASE.png：SHOWCASE 专用展示镜头，
  不是正式游戏主相机，不得冒充正式游戏镜头。
- images/after/17_far_cloudsea.png：远景云海/浮岛补充视角（本轮新增，
  无 before 同机位图，不作前后对比结论）。
- images/before/15_route_overlay.png、16_zone_map.png、17_water_map.png、
  18_profile.png：A8 原始路线/区域/水系/剖面分析图，本轮未改路线与地形，
  保留作拓扑未变证据。注意与 after 的 15–18 编号含义不同，勿混淆。
- images/promo/：宣传视频 1000045560.mp4（SHA256
  f15622a3dbe575be08c9044493f0ad4eae6dcd67529e43448df7f7b522415b8a）
  的 20 帧联系表与 0.5/2.5/5/7.5/9.5 秒抽帧，仅作视觉品质参照。
- video/showcase-offline.mp4：离线展示视频，标注
  OFFLINE SHOWCASE PREVIEW — NOT CREATOR RUNTIME EVIDENCE，
  与 Creator 真实运行录像分开保存。

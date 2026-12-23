# 03 资源UUID与Meta清单（E1）
方法：解析全部31个.meta JSON，顶层与subMeta UUID查重，assets文件/目录同名meta核对，孤儿meta核对，脚本相对import解析，场景__uuid__比对。
结果：meta31全部可解析；顶层UUID重复0；subMeta 43（GLB42+white.png1）重复0；缺失meta0；孤儿meta0；imported true 30、根assets.meta false（正常）；脚本import无断裂；场景自定义组件与四节点引用齐全。
关键UUID：项目 f194b7b3-deba-4cac-ae28-d0ed04e7c41d；场景 8f12b345-6dfa-4cae-adee-c02dc6e0545e；GameBootstrap 34f1f898-096d-4254-865d-cdde6d4ca548；SheepView d34e2403-b408-4a27-8426-68ae47be1b85；GLB d75aa880-ac13-4097-9c69-d9e8eec82271（subMetas：29 mesh/6 animation/5 material/1 skeleton/1 scene）；white.png 595d2aef-6d92-40ab-bbea-171b33f963d0；assets/resources为bundle（resources，priority8）。
限制：场景5个内置SpriteFrame引用（13处）不在assets meta、library有缓存，引擎内置来源UNKNOWN，不判定断裂。Creator实际导入报错与否、library与assets逐项一致性 UNKNOWN（未开Creator）。

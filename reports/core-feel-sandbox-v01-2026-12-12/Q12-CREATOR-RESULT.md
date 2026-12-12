# Creator实测报告
环境 Creator3.8.6 独立沙盒 main.scene 预览启动通过
TOUCH_START 行为证据通过(点击羊跑);TOUCH_END 通过(松开停);TOUCH_MOVE 间接证据直接日志未验证(onMove Sandbox.ts:211无日志无可见副作用)
灰盒羊不跟随鼠标为代码设计非故障;正式毛绒模型未验收
源码 Sandbox.ts:42-45注册 onDown181 onMove211 onUp216
未验证:MOVE直接日志、Q12业务全项、微信真机
补充:环境Creator3.8.6独立沙盒main.scene;步骤启动预览点击小羊松开拖动;观察点击向前跑松开跑一小段停拖动无变化;日志PreviewInEditor/Bullet/Box2D正常 importer warning非error 原始日志未保存不补造;START/END行为通过 MOVE间接;未验收毛绒/Q12全业务/微信真机;证据分现场观察/源码核查/控制台日志三类。

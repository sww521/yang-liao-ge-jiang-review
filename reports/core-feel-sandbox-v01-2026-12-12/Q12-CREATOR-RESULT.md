# Creator实测报告
环境 Creator3.8.6 独立沙盒 main.scene 预览启动通过
TOUCH_START 行为证据通过(点击羊跑);TOUCH_END 通过(松开停);TOUCH_MOVE 间接证据直接日志未验证(onMove Sandbox.ts:211无日志无可见副作用)
灰盒羊不跟随鼠标为代码设计非故障;正式毛绒模型未验收
源码 Sandbox.ts:42-45注册 onDown181 onMove211 onUp216
未验证:MOVE直接日志、Q12业务全项、微信真机

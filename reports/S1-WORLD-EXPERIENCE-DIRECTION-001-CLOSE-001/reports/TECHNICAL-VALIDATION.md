# 技术验证
五项路线保留：GN分层散布6树、曲线剖面扫掠水帘(连续网格)、连续地形+远山云2D辅助、分层地面材质、相机真实尺度(羊1.15m/环岛74m)。
视频：verify_close.py 用 ffprobe -count_frames 实测编码/分辨率/帧率/帧数/时长/大小，ffmpeg全解码；原始输出存 source/verify.log，退出码见报告。关键帧由视频抽帧并与报告引用一致。
Cocos替代：水帘→单网格+UV滚动贴图/顶点摆动；GN散布→预烘焙实例化/合并网格；远山云→2D背景层；分层地面→顶点色+2-3贴图混合；透明水体控制面积与排序。Creator/微信/真机UNVERIFIED，Blender效果不等同运行效果。面数/对象见 source/stats.log。

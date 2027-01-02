# 硬件与算力（2027-01-02实测，原始输出evidence/hardware-raw.txt）
- CPU：AMD EPYC 9D25，4核4线程（KVM虚拟机）；内存7.8GiB（可用约0.33GiB，紧）；磁盘150G可用116G。
- GPU：无（/dev/nvidia*不存在、nvidia-smi无）；CUDA无；PyTorch未装。**本地AI推理条件：不具备。**
- Blender 4.2.0 CPU渲染可用（本轮16采样640px/800px实渲）。
判定：TRELLIS.2需NVIDIA≥24GB，本机/Kaggle T4 16GB均不达标，魔搭24GB达标（须用户手动开机）；混元2.1形状10GB/纹理21GB，T4仅形状、魔搭分段可跑；Kandinsky3D要求计算能力≥8.0，T4（7.5）架构出局；TripoSG≥8GB、SF3D约6GB、SPAR3D 7-10.5GB，Kaggle可跑；AMD 192GB五家官方均无ROCm支持声明，UNVERIFIED不作生产依据。
最低成本云方案：优先已领免费积分（混元flash）与Kaggle/魔搭免费额度；付费按次约3元/件（flash带纹理25积分×0.12元）低于租GPU。

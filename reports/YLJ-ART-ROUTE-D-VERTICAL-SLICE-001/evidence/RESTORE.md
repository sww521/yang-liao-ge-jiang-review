# 还原
*.jpg.b64 直接base64 -d。分片：cat route-d-slice-opt.glb.b64.part* | base64 -d > route-d-slice-opt.glb（其余同理）。

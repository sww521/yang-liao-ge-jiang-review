from PIL import Image,ImageDraw
import os
ROOT=os.path.expanduser('~/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/images')
def sheet(items,out,cols,cell=340):
 rows=(len(items)+cols-1)//cols
 img=Image.new('RGB',(cols*cell,rows*(cell+28)),(240,246,250)); d=ImageDraw.Draw(img)
 for i,(label,file) in enumerate(items):
  x=(i%cols)*cell; y=(i//cols)*(cell+28)
  p=os.path.join(ROOT,file)
  if os.path.exists(p):
   im=Image.open(p).convert('RGB'); im.thumbnail((cell,cell)); img.paste(im,(x,y+28))
  else:
   d.rectangle([x+8,y+36,x+cell-8,y+cell+20],fill=(220,225,230)); d.text((x+20,y+cell//2),'NO GLB / FAIL',fill=(160,40,40))
  d.rectangle([x,y,x+cell,y+28],fill=(36,64,44)); d.text((x+10,y+8),label,fill=(255,255,255))
 img.save(os.path.join(ROOT,out)); print(out,img.size)
sheet([('low-poly','style-low-poly.png'),('stylized','style-stylized.png'),('realistic','style-realistic.png'),('painterly','style-painterly.png'),('whimsical FAIL Node','style-whimsical.png'),('enchanted','style-enchanted.png'),('stylized-painterly','style-stylized-painterly.png')],'sheet-seven-styles.png',4)
items=[]
for sp in ['oak','birch','spruce']:
 for seed in [3,7,11]: items.append((f'{sp} painterly seed{seed}',f'{sp}-painterly-seed{seed}.png'))
 items.append((f'{sp} stylized seed7',f'{sp}-stylized-seed7.png'))
sheet(items,'sheet-species-seeds.png',4)
sheet([('oak leaves24','oak-refined-l24.png'),('oak leaves32','oak-refined-l32.png'),('oak leaves40','oak-refined-l40.png'),('spruce refined','spruce-refined.png')],'sheet-refined-sweep.png',4)
for cand in ['oak-candidate','spruce-candidate']:
 sheet([(v,f'{cand}-{v}.png') for v in ['front','side','threequarter','game','far','close']],f'sheet-{cand}-angles.png',3)

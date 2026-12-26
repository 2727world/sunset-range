"""Download only CC0 art from Poly Haven. Run from the project root.
Local .tmp caches aren't included in shipping builds. Requires requests, Pillow, OpenCV, NumPy.
"""
import sys,concurrent.futures,requests,io,hashlib,time
from pathlib import Path
from PIL import Image
import numpy as np,cv2
mat=['wood_table','weathered_brown_planks','oak_wood_planks','wood_plank_wall','red_brick','grass_ground','dirt','gravel_road','asphalt_01','leather_red_02','metal_plate','dirty_concrete','rock_wall_02','brown_leather','worn_planks','box_profile_metal_sheet','fabric_leather_01']
sky=['golden_gate_hills','belfast_sunset_puresky']
dest=Path('public/materials');dest.mkdir(exist_ok=True,parents=True)
cache=Path('.tmp/poly');cache.mkdir(exist_ok=True,parents=True)
def get(url):
 p=cache/url.rsplit('/',1)[1]
 if p.exists():return p.read_bytes()
 for attempt in range(3):
  try:
   r=requests.get(url,timeout=(8,35),headers={'User-Agent':'SunsetRange material builder/0.1'});r.raise_for_status()
   p.write_bytes(r.content)
   return r.content
  except Exception as e:
   if attempt==2:raise
   time.sleep(attempt*2+.3)
def run(item):
 name,tag=item
 try:
  base='https://dl.polyhaven.org/file/ph-assets/'
  if tag=='hdr':
   s='2k'
   url=f'{base}HDRIs/hdr/{s}/{name}_{s}.hdr'
   arr=cv2.imdecode(np.frombuffer(get(url),np.uint8),cv2.IMREAD_UNCHANGED)
   assert arr is not None
   m=np.clip(arr,0,None);m*=.28/max(.001,np.percentile(m[int(len(m)*.49):int(len(m)*.65)],60))
   v=(m*(2.51*m+.03))/(m*(2.43*m+.59)+.14)
   img=Image.fromarray(np.uint8(255*np.clip(v[:,:,::-1],0,1)**(1/2.2)))
   output=(dest if name in ['golden_gate_hills','belfast_sunset_puresky'] else cache)/f'{name}.webp'
  else:
   file_tag={'brown_leather':'albedo','leather_red_02':'coll1'}.get(name,tag) if tag=='diff' else tag
   url=f'{base}Textures/jpg/1k/{name}/{name}_{file_tag}_1k.jpg'
   img=Image.open(io.BytesIO(get(url))).convert('RGB')
   assert img.size[0]>=512
   if tag=='nor_gl':
    img=img.resize((512,512),Image.Resampling.LANCZOS)
   output=dest/(name+('_n' if tag=='nor_gl' else '')+'.webp')
  img.save(output,'WEBP',quality=86 if tag=='hdr' else 81,method=5)
  print('OK',output,output.stat().st_size,flush=True)
 except Exception as e: print('Failed',name,tag,str(e)[:180],flush=True)
if __name__=='__main__':
 tasks=[(k,'hdr') for k in sky]+[(k,t) for t in ['diff','nor_gl'] for k in mat]
 if sys.argv[1:]: tasks=[v for v in tasks if v[0] in sys.argv[1:]]
 with concurrent.futures.ThreadPoolExecutor(6) as pool:list(pool.map(run,tasks))

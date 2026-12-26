"""Render a small atlas of back- and front-lit evergreen boughs for the horizon."""
from PIL import Image,ImageDraw
from math import *
from random import Random
import numpy as np
from pathlib import Path
rng=Random(714)
r=rng.uniform
CAN=1024
atlas=Image.new('RGBA',(CAN*4,CAN*2))
for tree in range(4):
 seed=rng.randrange(800);im=Image.new('RGBA',(CAN,CAN*2))
 d=ImageDraw.Draw(im)
 def line(p,q,c=1,w=1):
  col=(round(59*c),round(75*c),round(43*c)) if c>0 else (62,43,29)
  d.line([p,q],col,max(1,int(w)))
 def X(t):return 507+6*sin(t*6.127+tree)
 for i in range(100):line((X(i/100),2020-i*20),(X(i/100+.01),2000-i*20),-1,28*(1-i/100)+4)
 bs=[]
 for i in range(247):
  h=r(.128,.974)
  if tree==1:h=r(.077,.97)
  if tree==3:h=r(.22,.994)
  o=1-h
  j=i*tau*.618+sin(i*47)*.06
  depth=sin(j)
  length=min(453,(o**[.87,.95,.64,.78][tree]*490+35)*r(.64,1.35))
  bs.append((depth,h,cos(j),length))
 for depth,h,dir,L in sorted(bs):
  x0=X(h);y0=2020-h*1982
  col=r(.75,1.38)*(1.13+.18*depth+.27*dir)
  endX=x0+L*dir;endY=y0+depth*L*.21+r(-.4,.22)*L
  def point(t):
   return (x0*(1-t)+t*endX,y0*(1-t)+t*endY+sin(t*pi)*L*.118)
  for i in range(10):line(point(i*.1),point((i+1)*.1),-1 if i<4 else col*.7,2+L*.015*(1-i/10))
  for j in range(int(L*.117)+9):
   u=r(.15,1)
   x,y=point(u);a0=r(-1.1,1.2)
   length=r(.085,.32)*(L+19)*(1.16-u*.54)
   dx=(dir*.39+sin(a0)*.67)*length
   dy=r(-.94,.62)*length
   v=col*r(.57,1.16)
   line((x,y),(x+dx,y+dy),v,3)
   for i in range(13):
    t=.069+i*.071
    a=x+t*dx;b=y+t*dy
    m=(.153*length+2)*r(.8,2)
    line((a,b),(a+dx*.076+m*r(-.95,1.25),b+dy*.064-m*r(-.64,1.32)),v*r(.78,1.32),r(1.1,4))
 for i in range(44):
  t=i/45;line((X(.985),16+t*97),(X(.985)+r(-1,1)*(9+t*22),16+t*107-r(4,18)),r(.64,1.17),4)
 atlas.paste(im,(CAN*tree,0))
atlas.resize((2048,1024),Image.Resampling.LANCZOS).save('public/materials/firs.webp',quality=87,method=6)
# Yarn fibers and woven bands mapped to world-scale triplanar UVs.
size=512
y,x=np.meshgrid(np.arange(size),np.arange(size))
a=np.ones((size,size));mask=np.full_like(a,.88)
for coord in [x,y]:
 for period,width,offset,value in [(96,27,22,.61),(96,9,32,.61),(96,4,11,.77),(48,1,4,1.72),(96,3,64,1.54)]:
  mask*=np.where((coord*1.5+offset)%period<width,value,1.)
mask+=.027*np.sin(x*1.7)+.042*np.cos((x+y)*2.5)
mask*=np.random.default_rng(8).normal(1,.089,mask.shape)
cloth=np.clip(np.array([241,239,218])[None,None,:]*mask[:,:,None],10,255).astype('uint8')
Image.fromarray(cloth).save('public/materials/plaid.webp',quality=86)

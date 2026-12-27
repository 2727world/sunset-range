"""Continuous cross sections, lofted details and colour masks for the two living rigs."""
from forge import *
from math import exp

def bell(v,center,width):
 return exp(-((v-center)/width)**2)

def power(x,n):
 return math.copysign(abs(x)**n,x)

def hermite(rows,steps=2):
 # Local cubic interpolation, limiting extrema in thickness.
 for i in range(len(rows)-1):
  a,b=rows[i:i+2];before=rows[max(0,i-1)];after=rows[min(i+2,len(rows)-1)]
  for j in range(steps):
   t=j/steps;s=1-t
   def blend(x,y,r,q):
    v=x+(y-x)*(3*t*t-2*t*t*t)+.5*t*s*((y-r)*s-(q-x)*t)
    return max(min(x,y),min(max(x,y),v))
   yield tuple(blend(x,y,r,q) for x,y,r,q in zip(a,b,before,after))
 yield rows[-1]

def surface(rows,name,loop=True,cap=False,flip=False):
 points=[];faces=[];n=len(rows[0])
 for k,row in enumerate(rows):
  points.extend(row)
  if k==0:continue
  for j in range(n-int(not loop)):
   a=k*n+j;b=k*n+(j+1)%n
   faces.append((a-n,b-n,b,a))
 if cap:
  faces.extend([tuple(reversed(range(n))),tuple(range(len(points)-n,len(points)))])
 if flip:faces=[tuple(reversed(f)) for f in faces]
 add(points,faces,name,True)

def loft(rows,material,n=24,steps=2,exponent=1,adjust=None,axis='z',cap=True):
 shell=[]
 for u,a,b,x,y in hermite(rows,steps):
  band=[]
  for j in range(n):
   f=j*tau/n
   X=x+a*power(cos(f),exponent);Y=y+b*power(sin(f),exponent)
   p=(X,Y,u) if axis=='z' else (Y,u,X) if axis=='y' else (u,X,Y)
   band.append(adjust(*p,f) if adjust else p)
  shell.append(band)
 surface(shell,material,cap=cap)

def stroke(points,mat,n=7,steps=2,normal=(0,1,0),flat=1,cap=True):
 # A transported frame keeps eyebrows, hair locks, seams, and horns smooth at bends.
 path=list(hermite(points,steps));vs=[Vector(q[:3]) for q in path]
 frames=[];prev=None
 for k,v in enumerate(vs):
  tangent=(vs[min(k+1,len(vs)-1)]-vs[max(0,k-1)]).normalized()
  u=tangent.cross(Vector(normal))
  if u.length<1e-4:u=tangent.orthogonal()
  u.normalize()
  if prev is not None and u.dot(prev)<0:u=-u
  prev=u
  w=tangent.cross(u).normalized()
  r=path[k][3];r2=r*flat if len(path[k])<5 else path[k][4]
  frames.append([v+u*(r*cos(tau*i/n))+w*(r2*sin(tau*i/n)) for i in range(n)])
 surface(frames,mat,cap=cap)

def cord(pts,width,mat,n=6,steps=2):
 stroke([(*p,width) for p in pts],mat,n,steps)

"""People of Sunset Range. Metres, Blender Z up; runtime pivots are Gltf nodes."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *

paint('shirt','5d7866');paint('shirtDark','514232',.83)
paint('stitch','cdb481');paint('hair','39271c',.84);paint('hat','724731',.87)
paint('strand','614031',.76);paint('lip','a2513e',.56);paint('lid','763b2b',.79)
paint('lash','3a221d',.67);paint('iris','60412a',.19);paint('cornea','fcf0da',.31)
paint('nail','cc9172',.45);paint('oxford','ab8053',.86);paint('denim','425365',.86)
paint('wrinkle','bd7255',.78);paint('knit','f3cc8e',.85)
paint('gingham','ab2a21',.89);paint('line','6a4033',.81)
paint('glassEye','fffcf2',.13,0,1,.72)
paint('button','e9dac2',.3,.21)
paint('glasses','432d25',.34,.18)
paint('pupil','170f0c',.136)
paint('hatBand','51352a',.51)
paint('duck','856044',.91,0,.46)
paint('welt','60442d',.77,0,.51)
paint('wool','decba4',.94,0,.27)
paint('optics','30414c',.11,.48)
paint('quill','8f5036',.74)
group('Rancher')
# Torso. Raised western yokes, shirt placket, pocket flaps, and turn-down collar.
torso=[(.886,.135,.089,0,.001),(.925,.15,.103,0,.001),(.982,.166,.115,0,0),
 (1.006,.173,.119,0,.002),(1.031,.187,.132,0,.002),(1.054,.182,.128,0,.003),
 (1.09,.174,.126,0,.004),(1.145,.17,.121,0,.007),(1.217,.174,.129,0,.005),
 (1.28,.194,.133,0,.004),(1.347,.215,.131,0,.003),(1.401,.224,.122,0,.004),
 (1.438,.212,.113,0,.006),(1.464,.191,.102,0,.009),(1.489,.142,.084,0,.006),(1.507,.079,.068,0,.001)]
def folds(x,y,z,a):
 return x,y*(1+.015*cos(11*a+26*z)+.047*cos(17*a+z*9)*bell(z,1.066,.089)+.015*sin(z*91+x*33)),z
loft(torso,'shirt',40,3,.888,folds)
ell((0,0,.937),(.172,.128,.125),'jeans',n=24,k=10)
loft([(.949,.182,.134,0,0),(.96,.186,.135,0,0),(.991,.184,.135,0,0),(1.002,.18,.133,0,0)],'brown_leather',32,1,.91)
box((0,-.141,.978),(.078,.013,.05),'brass',b=.006)
box((0,-.147,.978),(.066,.006,.037),'hatBand',b=.003)
tire((0,-.153,.978),.014,.003,'brass',r=(pi/2,0,0),n=16,k=6)
for a in [.62,1.32,2.02,3.86,4.52,5.16]:
 box((.186*cos(a),.136*sin(a),.978),(.013,.031,.068),'jeans',a,.004)
def patch(points,m,th=.0022):
 lower=[(x,y+th,z) for x,y,z in points];n=len(points)
 faces=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]
 for i in range(n):
  j=(i+1)%n;faces.append((i,i+n,j+n,j))
 add(points+lower,faces,m,False)
for s in [-1,1]:
 # Angled chest pocket.
 group('BreastPockets',(0,0,1.338),'Rancher')
 u=.103*s
 def pocket(x,z,off=0):return (u+s*x,-.133+(x+.043)*.211+off,z)
 for z,top,shade in [(1.272,1.363,'shirt'),(1.338,1.368,'shirtDark')]:
  pts=[pocket(-.053,z-.001,-.011),pocket(0,z-.017,-.011),pocket(.053,z,-.011),pocket(.053,top,-.011),pocket(-.053,top,-.011)]
  if shade=='shirtDark':pts=[(x,y-.003,z) for x,y,z in pts]
  patch(pts if s>0 else pts[::-1],shade)
  cord([(x,y-.001,z) for x,y,z in pts[:3]],.00102,'stitch',5,1)
 ell(pocket(0,1.342,-.016),(.006,.004,.006),'button',n=8,k=4)
 group('Rancher')
 cord([(s*.045,-.126,1.415),(s*.089,-.122,1.385),(s*.136,-.109,1.395),(s*.19,-.086,1.417),(s*.212,-.08,1.423)],.0014,'stitch')
 cord([(s*.009,.134,1.304),(s*.104,.121,1.382),(s*.15,.105,1.409),(s*.204,.077,1.43)],.0024,'stitch')
 # Collar follows clavicles and the open neck of the shirt.
 pts=[(.013*s,-.134,1.432),(.082*s,-.14,1.391),(.124*s,-.113,1.458),
   (.081*s,-.085,1.516),(.055*s,-.104,1.497)]
 patch(pts if s>0 else pts[::-1],'shirtDark',.009)
 cord(pts[:4],.0015,'stitch',5,1)
loft([(1.408,.077,.078,0,-.015),(1.485,.074,.074,0,-.004),
 (1.546,.064,.07,0,.008),(1.634,.072,.078,0,.013)],'skin',24)
loft([(1.478,.098,.091,0,.004),(1.514,.091,.086,0,.006),(1.529,.081,.085,0,.007)],'shirtDark',28,2,.926)
for j,z in enumerate([1.062,1.126,1.188,1.254,1.317,1.382,1.439]):
 y=[-.137,-.128,-.133,-.136,-.137,-.132,-.116][j]
 ell((0,y,z),(.0067,.0036,.0067),'button',n=8,k=5)
cord([(.01,-.135,1.041),(.01,-.123,1.146),(.01,-.132,1.321),(.01,-.125,1.395),(.012,-.112,1.452)],.0014,'stitch')
# The head is one sculpted surface through the chin, mouth, cheeks,
# nose and brow. Facial details sample the very same surface below.
group('Face',(0,0,1.534),'Rancher')
skull=[(1.521,.017,.07,.003),(1.529,.042,.092,.021),(1.545,.061,.103,.041),
 (1.566,.074,.104,.068),(1.592,.085,.104,.086),(1.619,.093,.105,.101),
 (1.643,.096,.106,.109),(1.661,.096,.108,.113),(1.685,.098,.109,.116),
 (1.716,.097,.102,.119),(1.739,.093,.09,.113),(1.766,.079,.07,.097),
 (1.791,.052,.045,.067),(1.807,.016,.017,.031)]
smooth_skull=list(hermite(skull,5))
def interp(z):
 for i in range(len(smooth_skull)-1):
  t,w,f,b=smooth_skull[i];t1,w1,f1,b1=smooth_skull[i+1]
  if z<=t1:
   v=max(0,(z-t)/(t1-t))
   return [w+(w1-w)*v,f+(f1-f)*v,b+(b1-b)*v]
 return skull[-1][1:]
def detail(x,z):
 a=abs(x)
 # Nasal bone and bulb, alae and columella.
 bridge=.022*bell(x,0,.012)*bell(z,1.639,.039)
 tip=.031*bell(x,0,.014)*bell(z,1.612,.012)
 wing=.015*bell(a,.015,.009)*bell(z,1.607,.0087)
 nose=bridge+tip+wing+.009*bell(x,0,.005)*bell(z,1.601,.007)
 orbit=-.011*bell(a,.039,.022)*bell(z,1.648,.011)
 brow=.0064*bell(a,.039,.034)*bell(z,1.668+.004*bell(a,.043,.023),.012)
 cheek=.0078*bell(a,.055,.031)*bell(z,1.621,.023)
 lip=.006*bell(x,0,.033)*bell(z,1.58,.011)
 jaw=.006*bell(x,0,.033)*bell(z,1.547,.013)
 temple=-.005*bell(a,.088,.011)*bell(z,1.656,.03)
 return nose+orbit+brow+cheek+lip+jaw+temple
def front(x,z):
 r,f,b=interp(z)
 return (b-f)*.5-(f+b)*.5*max(0,1-(abs(x)/r)**2.27)**(1/2.27)-detail(x,z)
bands=[]
levels=sorted({round(z,5) for z in [z for z,*_ in skull]+[1.523+j*.004 for j in range(71)]+[1.601+j*.002 for j in range(14)]})
for z in levels:
 r,f,b=interp(z);line=[]
 for j in range(68):
  # Concentrate loops near the lips and eyelids.
  a=(j/68-.5)*tau
  a-=.382*sin(a)
  x=sin(a)*r
  y=front(x,z) if cos(a)>=0 else (b-f)*.5+(f+b)*.5*(abs(cos(a))**.97)
  line.append((x,y,z))
 bands.append(line)
surface(bands,'skin',cap=True)
def fx(x,z,d=0):return (x,front(x,z)-d,z)
def lineOnFace(points,material,depth=0,flat=.63,n=7):
 stroke([(*fx(x,z,depth),r) for x,z,r in points],material,n,3,flat=flat)

for s,side in [(-1,'L'),(1,'R')]:
 group('Face')
 # Inner and outer ears and the earlobe.
 ell((s*.093,.001,1.628),(.015,.023,.033),'skin',(-.284,.05*s,.2*s),n=17,k=10)
 ell((s*.098,-.014,1.633),(.008,.009,.021),'wrinkle',(-.25,0,.09*s),n=11,k=8)
 stroke([(s*.098,-.009,1.608,.003),(s*.105,-.013,1.628,.004),(s*.108,-.01,1.648,.004),
   (s*.103,-.009,1.658,.004),(s*.094,-.016,1.649,.002)],'skin',7,3)
 ell((s*.097,-.007,1.603),(.012,.013,.014),'skin',n=10,k=7)
 # Soft nostril recess and the outer crease of the ala.
 lineOnFace([(s*.006,1.604,.0004),(s*.011,1.604,.00206),(s*.016,1.6045,.00167),
  (s*.019,1.606,.00026)],'lid',.00078,.59)
 lineOnFace([(s*.019,1.604,.0003),(s*.022,1.607,.00089),(s*.022,1.611,.00038)],'wrinkle',.00068)
 # All layers follow one corneal dome. Lids taper at the corners.
 X=.038;Z=1.646
 def eye_ext(t):
  a=max(0,1-t*t)**.731
  return Z-.0079*a+.0016*t,Z+.0101*a+.0016*t
 def eye_point(t,r,layer=0):
  lo,hi=eye_ext(t)
  x=X+.023*t;z=lo+(hi-lo)*r
  y=-.1012+.0086*t-.0064*(1-t*t)-.0028*(1-(2*r-1)**2)*(1-t*t)
  return s*x,y-layer,z
 bands=[[eye_point(t/13*.997,u/8) for t in range(-13,14)] for u in range(9)]
 surface(bands,'cornea',loop=False,flip=s<0)
 group('Gaze'+side,(s*.038,-.104,1.646),'Face')
 for radius,depth,m in [(.0102,.00048,'lash'),(.0092,.00064,'iris'),(.0061,.00097,'pupil')]:
  bands=[]
  for k in range(15):
   band=[];a=k/7-1
   for j in range(19):
    v=j/9-1;t=(v*radius*.999-.0026)/.023
    lo,hi=eye_ext(t)
    z=Z+.00158+a*radius*max(0,1-v*v)**.5
    r=max(.003,min(.997,(z-lo)/(hi-lo)))
    band.append(eye_point(t,r,depth))
   bands.append(band)
  surface(bands,m,loop=False,flip=s<0)
 ell(eye_point(-.18,.752,.00122),(.00223,.00078,.00225),'glassEye',n=9,k=5)
 ell(eye_point(.105,.306,.00114),(.00089,.00052,.00089),'button',n=6,k=4)
 group('Face')
 for up in [0,1]:
  rows=[[],[],[],[]]
  lid=[]
  for i in range(25):
   t=i/12-1;v=1-t*t;d=1 if up else -1
   x,y,z=eye_point(t,up,.00116)
   lid.append((x,y-.00056,z,.00045+v*(.00125 if up else .00039)))
   rows[0].append((x,y+.00055,z))
   rows[1].append((x,y-.00025,z+d*(.0024*v+.00082)))
   rows[2].append((x,front(x,z+d*.006*v)-.001,z+d*.006*v))
   rows[3].append((x,front(x,z+d*.01*v)+.0023,z+d*.01*v))
  surface(rows,'skin',loop=False,flip=(s<0)==bool(up))
  stroke(lid,'lash' if up else 'wrinkle',6,1)
 for j in range(8):
  t=.09+j*.118
  x,y,z=eye_point(t,1,.0013)
  stroke([(x,y,z,.00067),(x+s*.001,y-.00173,z+.0008,.00043),
   (x+.0027*s,y-.0035,z+.0025,.00008)],'lash',4,1)
 # Brow on its own pivot allows a different reaction at service.
 group('Brow'+side,(s*.039,-.098,1.672),'Face')
 lineOnFace([(s*.012,1.667,.0018),(s*.018,1.672,.0044),(s*.034,1.675,.005),
  (s*.049,1.675,.0042),(s*.059,1.671,.0027),(s*.068,1.666,.00055)],'hair',.00177,.73,9)
 group('Blink'+side,(s*X,-.101,1.656),'Face')
 patchRows=[]
 for j in range(8):
  patchRows.append([eye_point(t/13,j/7,.00236) for t in range(-13,14)])
 surface(patchRows,'skin',loop=False,flip=s<0)
 stroke([(*eye_point(t/13,.02,.0029),.00095) for t in range(-13,14)],'lash',6,1)
 group('Freckles',(0,0,1.622),'Face')
 for j in range(12):
  x=s*random.uniform(.024,.069);z=1.621+random.uniform(-.008,.01)
  ell(fx(x,z,.00034),(.00083,.00061,.00085),'lid',n=5,k=3)
 group('Studs',(0,0,1.603),'Face')
 tire((s*.097,-.009,1.591),.0111,.00178,'brass',(pi/2,.102,.229*s),n=19,k=6)
 ell((s*.096,-.021,1.604),(.0036,.002,.0036),'brass',n=7,k=4)
for mood in ['Smile','Frown']:
 group(mood,(0,-.102,1.582),'Face')
 line=[]
 for i in range(23):
  a=i/11-1;x=a*.032;v=max(0,1-a*a)
  z=1.581+.00107*bell(x,0,.006)+(.0058 if mood=='Smile' else -.0029)*a*a
  line.append((x,z,.00043+.00131*v))
 for corner in [-1,1]:
  lineOnFace([(x,z+corner*.0029*(1-(x/.032)**2),r*(1.38 if corner==1 else 1.88)) for x,z,r in line],'lip',.00142,.84)
 lineOnFace(line,'lid',.00326,.74)
# Scalp and swept forelock. Loose waves, hat, work cap, beard and
# spectacles are distinct combinations on customers and ranch staff.
group('Face')
loft([(1.584,.053,.062,0,.049),(1.611,.086,.069,0,.055),
 (1.648,.095,.087,0,.043),(1.689,.102,.105,0,.024),(1.717,.104,.116,0,.012),
 (1.754,.095,.111,0,.011),(1.79,.071,.09,0,.013),(1.815,.024,.023,0,.021)],'hair',34,2)
group('SideLocks',(0,0,1.676),'Face')
for s in [-1,1]:
 stroke([(s*.081,-.048,1.722,.021),(s*.092,-.034,1.697,.018),(s*.095,-.03,1.669,.011),
   (s*.089,-.028,1.636,.003)],'hair',11,3)
 for i in range(6):
  t=i/5
  stroke([(s*.049,-.054+t*.057,1.792,.014),
     (s*(.083+.019*t),-.076+.088*t,1.744-.026*t,.019),
     (s*(.094+.008*t),-.038+.076*t,1.688-.022*t,.014),
     (s*(.087+.011*t),.036+.023*t,1.645-.032*t,.0016)],'hair' if i!=3 else 'strand',7,3,flat=.78)
group('Crown',(0,-.026,1.732),'Face')
ell((.012,.008,1.748),(.098,.112,.073),'hair',n=28,k=15)
for i in range(6):
 f=i/5
 stroke([(.079,-.014,1.733,.009),(.055,.004+.011*f,1.794,.024),(.017,.034-.083*f,1.805,.017),
  (-.025,.054-.13*f,1.804-.02*f,.021),(-.094,.04-.058*f,1.731,.008)],'hair',9,3)
group('Fringe',(0,-.053,1.723),'Face')
for j in range(12):
 f=j/11
 stroke([(.053,-.035,1.777,.009),(.036,-.073,1.781+f*.011,.017),
  (-.002,-.1+.061*f,1.739+f*.063,.02),(-.058,-.089+.09*f,1.709+f*.088,.017),
  (-.088,-.041+.093*f,1.682+f*.067,.0018)],'hair' if j not in [5,9] else 'strand',9,3,flat=.635)
for s in [-1,1]:
 stroke([(s*.017,-.079,1.746,.019),(s*.054,-.095,1.733,.019),(s*.079,-.074,1.711,.017),
  (s*.095,-.047,1.684,.001)],'hair',10,3)
group('Beard',(0,-.087,1.574),'Face')
cheeks=[]
for j in range(8):
 row=[]
 for i in range(39):
  a=(i/19-1)*1.38;v=j/7
  start=1.567+.073*(abs(a)/1.38)**2.3-.004*bell(abs(a),.36,.15)
  z=1.513+.052*(abs(a)/1.38)**2.6
  z+=(start-z)*v
  r,_,_=interp(max(z,1.547))
  x=r*sin(a)*(.782+.218*min(1,(z-1.513)/.024))
  depth=front(x,max(z,1.546))
  y=depth-.006-.004*bell(z,1.548,.019)
  if z<1.538:y+=.04*(1.538-z)/.025
  row.append((x,y,z))
 cheeks.append(row)
surface(cheeks,'hair',loop=False)
for j in range(27):
 a=(j/13-1)
 x=.061*a;z=1.552+abs(a)*.015
 stroke([(*fx(x,z,.004),.006),(.93*x,front(x,z)-.006,z-.016,.007),
 (.869*x,front(x,z)+.016,z-.036+random.random()*.007,.001)],'hair',6,2)
group('Stache',(0,-.1,1.593),'Face')
for s in [-1,1]:
 lineOnFace([(0,1.593,.0034),(s*.011,1.594,.0066),(s*.023,1.592,.007),
 (s*.034,1.585,.0058),(s*.042,1.582,.0007)],'hair',.0062,1.079,12)
group('HairLong',(0,.036,1.68),'Face')
for j in range(20):
 a=(j-.5)*pi/18;q=random.uniform(-.025,.023)
 x=cos(a)*.092;y=.015+sin(a)*.103
 stroke([(.68*x,.73*y,1.759,.018),(x*1.032,y,1.701,.023),
 (x*1.126,y+.008,1.622,.022),(x*1.11+.007,y+.014,1.554+q,.028),
 (x*1.08,y+.036,1.487+q,.021),(x*.84-.01,y+.019,1.461+q,.0014)],'hair' if j%5 else 'strand',8,2,flat=.79)

group('Bun',(0,.096,1.698),'Face')
ell((0,.133,1.731),(.072,.062,.059),'hair',n=24,k=12)
for i in range(8):
 a=i*tau/8
 stroke([(.05*cos(a),.107,1.698+.041*sin(a),.018),(.052*cos(a+.4),.174,1.731+.039*sin(a+.4),.019),
 (.026*cos(a+1),.191,1.73+.031*sin(a+1),.014),(-.017*sin(a),.17,1.729+.016*cos(a),.003)],'hair',8)
tire((0,.112,1.727),.057,.007,'gingham',(pi/2,0,0),n=24,k=6)
group('Frames',(0,-.113,1.64),'Face')
for s in [-1,1]:
 ring=[]
 for j in range(37):
  a=tau*j/36;x=s*(.041+power(cos(a),.878)*.032)
  z=1.647+power(sin(a),.887)*.025
  ring.append((x,-.126+.012*cos(a),z,.0028))
 stroke(ring,'glasses',7,1)
 stroke([(s*.073,-.115,1.654,.0045),(s*.092,-.062,1.657,.0033),(s*.099,-.014,1.655,.003),
  (s*.096,.014,1.65,.003),(s*.097,.017,1.633,.002)],'glasses',7,2)
 ell((s*.071,-.119,1.66),(.0031,.0022,.0015),'brass',n=7,k=4)
cord([(-.01,-.137,1.653),(0,-.14,1.656),(.01,-.137,1.653)],.0026,'glasses')
group('Hat',(0,0,1.76),'Face')
def dent(x,y,z,a):
 return x*(1-.064*bell(y,-.043,.052)*bell(z,1.815,.033)),y,z-.004*bell(x,0,.031)*bell(z,1.853,.023)
loft([(1.718,.117,.139,0,.003),(1.743,.127,.151,0,.005),(1.759,.121,.147,0,.009),
 (1.821,.106,.134,0,.012),(1.837,.102,.128,0,.013),(1.846,.089,.12,0,.012),
 (1.85,.076,.106,0,.012),(1.837,.048,.091,0,.011),(1.82,.016,.06,0,.013)],'hat',40,2,.984,dent,cap=False)
loft([(1.738,.129,.154,0,.005),(1.747,.128,.153,0,.005),(1.767,.124,.15,0,.007)],'hatBand',40,2,cap=False)
layers=[]
for j in range(7):
 t=j/6;row=[]
 for i in range(56):
  a=tau*i/56
  row.append(((.105+.118*t)*cos(a),(.127+.135*t)*sin(a),1.738+.06*t*t*cos(a)**4+.017*t*sin(a)-.013*t))
 layers.append(row)
surface(layers,'hat',flip=True)
surface([[(x,y,z-.005) for x,y,z in row] for row in layers],'hat')
cord(layers[-1]+[layers[-1][0]],.0036,'knit',7,1)
for level in [1.744,1.763]:
 f=(level-1.744)/.019
 cord([((.13-f*.004)*cos(i*tau/48),(.155-f*.004)*sin(i*tau/48)+.005+f*.002,level) for i in range(49)],.00112,'oxford',5,1)
box((0,-.15,1.754),(.036,.005,.021),'brass',b=.002)
box((0,-.153,1.754),(.028,.004,.014),'hatBand',b=.002)
for s in [-1,1]:
 for i in range(4):
  a=.35+.31*i
  ell((s*.126*sin(a),.006-.152*cos(a),1.755),(.0039,.0037,.004),'brass',n=7,k=4)
group('Plume',(.123,.018,1.755),'Hat')
# A barred feather tucks into the side of the leather band.
def vane(t):
 return (.125+.005*t+.003*sin(t*pi),-.025+.159*t,1.749+.072*sin(t*1.41))
cord([vane(i/12) for i in range(13)],.00157,'knit',5,1)
for side in [-1,1]:
 for i in range(24):
  t=.052+i*.037
  x,y,z=vane(t)
  width=.019*(sin(t*pi)**.63)*side
  stroke([(x,y,z,.0018),(x+.002,y+.009,z+width*.56+.002,.0037),
   (x+.003,y+.023,z+width+.009,.00026)],'quill' if i%8<5 else 'ivory',4,1,normal=(0,0,1),flat=.57)
ell((.129,-.022,1.755),(.007,.011,.011),'brass',n=12,k=7)
ell((.135,-.022,1.755),(.003,.007,.007),'mint',n=9,k=6)
group('Cap',(0,0,1.727),'Face')
loft([(1.701,.117,.139,0,.006),(1.722,.122,.142,0,.006),(1.763,.111,.132,0,.009),
 (1.798,.086,.107,0,.009),(1.817,.033,.049,0,.005),(1.82,.008,.017,0,.004)],'hat',36,2)
ell((0,.001,1.822),(.009,.009,.005),'shirtDark',n=8,k=4)
for j in range(8):
 a=(j+.5)*tau/8
 cord([(.122*cos(a),.006+.144*sin(a),1.712),(.115*cos(a),.009+.136*sin(a),1.756),
  (.088*cos(a),.009+.109*sin(a),1.796),(.035*cos(a),.007+.051*sin(a),1.819),(0,0,1.821)],.00127,'stitch')
bill=[]
for j in range(7):
 t=j/6;row=[]
 for i in range(27):
  f=i/13-1;row.append((.126*f*(1-.165*t),-.039-(.188*t+.069*(1-t))*(1-.39*f*f),1.709-.027*f*f-.018*t))
 bill.append(row)
surface(bill,'hat',False,flip=True)
surface([[(x,y,z-.005) for x,y,z in r] for r in bill],'hat',False)
cord(bill[-1],.00245,'shirtDark',6,1)
group('CapLetters',(0,-.138,1.744),'Cap')
txt((0,-.138,1.744),'SR',.05,'ivory',.001,0,font='bevan',height=.027)
group('Bandana',(0,0,1.479),'Rancher')
loft([(1.439,.094,.121,0,-.021),(1.455,.112,.133,0,-.019),(1.473,.116,.128,0,-.021),
 (1.494,.106,.123,0,-.022),(1.517,.097,.109,0,-.019)],'gingham',32,2)
scarf=[]
for j in range(12):
 u=j/11;row=[]
 for i in range(25):
  v=i/12-1
  x=.108*v*(.09+.91*u)-.019*(1-u)
  y=-.165+.024*v*v*u+.006*sin(6*v+2*u)*u
  z=1.338+.135*u+.022*abs(v)*u
  row.append((x,y,z))
 scarf.append(row)
surface(scarf,'gingham',False)
for k in [1,-2]:
 cord([(row[k][0],row[k][1]-.0018,row[k][2]) for row in scarf],.0018,'knit',6,1)
stroke([(-.106,-.118,1.49,.005),(-.045,-.157,1.49,.012),(.028,-.155,1.491,.013),(.105,-.117,1.5,.005)],'gingham',8)
group('Apron',(0,-.11,1.14),'Rancher')
strips=[(.872,.19,-.152),(.884,.192,-.153),(.957,.186,-.16),(1.037,.175,-.154),
 (1.137,.163,-.145),(1.251,.136,-.148),(1.362,.127,-.15),(1.387,.126,-.146)]
apron=[]
for z,r,y in hermite(strips,3):
 apron.append([(x*r,y+.042*x*x+.003*cos(x*13+z*18),z) for x in (i/12-1 for i in range(25))])
surface(apron,'brown_leather',False)
surface([[(x,y+.004,z) for x,y,z in r] for r in apron],'brown_leather',False,flip=True)
for s in [-1,1]:
 cord([(s*(r-.005),y+.036,z) for z,r,y in strips],.0019,'knit',5,3)
 strap=[(s*.103,-.119,1.367),(s*.113,-.117,1.456),(s*.129,-.04,1.51),
  (s*.133,.049,1.499),(s*.113,.128,1.382),(-s*.076,.139,1.146),(-s*.168,.086,1.073)]
 stroke([(*point,.016) for point in strap],'brown_leather',8,3,flat=.355)
 ell((s*.106,-.123,1.367),(.008,.006,.008),'brass',n=7,k=5)
 cord([(s*.15,-.102,1.074),(s*.185,0,1.073),(s*.148,.099,1.073),(0,.147,1.076)],.008,'brown_leather',7,2)
pocket=[]
for i in range(4):
 row=[]
 for j in range(21):
  u=j/10-1
  row.append((u*.108,-.167+.015*u*u,1.043+.109*(i/3)+.012*u*u*(1-i/3)))
 pocket.append(row)
surface(pocket,'tobacco',False)
cord([(x,y-.002,z+.004) for x,y,z in pocket[0]],.0013,'stitch',6,1)
for j in [0,-1]:
 cord([(row[j][0],row[j][1]-.001,row[j][2]) for row in pocket],.0013,'stitch',6,1)
txt((0,-.155,1.292),'SR',.096,'ivory',.001,0,font='bevan',height=.046)
for i in [-1,1]:
 ell((i*.099,-.159,1.144),(.004,.004,.004),'brass',n=7,k=5)
for i in range(3):
 x=.043+i*.014
 pipe((x,-.158,1.138),(x+.004,-.155,1.204+i*.009),.005,'tobacco' if i==1 else 'steel',8)
 pipe((x+.004,-.155,1.204+i*.009),(x+.004,-.155,1.211+i*.009),.0052,'brass',8)
cord([(-.113,-.147,1.375),(0,-.153,1.375),(.113,-.147,1.375)],.0015,'knit',5,3)
# The work vest, tools and the customers' professional accessories have
# independent pivots so they follow the same skeleton in both scenes.
from outfits import wardrobe
wardrobe(patch)

# Fitted denim, cuffs, boots, and hands with finger joints.
for s,side in [(-1,'L'),(1,'R')]:
 x=.094*s
 group('Thigh'+side,(x,0,.897),'Rancher')
 pants=[(.482,.06,.061,x,-.019),(.51,.073,.077,x,-.016),(.545,.077,.077,x,-.01),
  (.562,.071,.071,x,-.006),(.581,.078,.078,x,-.012),(.607,.074,.077,x,-.008),
  (.694,.085,.091,x,-.006),(.797,.091,.104,x,.001),(.874,.094,.112,x,.004),(.948,.083,.104,x,.004)]
 loft(pants,'jeans',21,2,.928)
 cord([(cx+s*r,y,z) for z,r,d,cx,y in pants],.0017,'oxford',5)
 group('Shin'+side,(x,-.017,.515),'Thigh'+side)
 shin=[(.156,.051,.057,x,0),(.18,.054,.061,x,.004),(.204,.063,.074,x,.008),(.224,.081,.088,x,.01),
  (.241,.071,.079,x,.009),(.292,.067,.08,x,.021),(.376,.071,.084,x,.019),(.427,.07,.084,x,.008),
  (.46,.068,.075,x,-.007),(.479,.071,.083,x,-.012),(.497,.07,.072,x,-.012),(.532,.067,.071,x,-.017)]
 loft(shin,'jeans',20,2,.916)
 cord([(cx+s*r,y,z) for z,r,d,cx,y in shin],.0016,'oxford',5)
 # The boot has its own ankle pivot so a kneeling worker can leave
 # the entire sole planted. The shaft tucks up under the denim cuff.
 group('Boot'+side,(x,0,.125),'Shin'+side)
 loft([(.072,.057,.061,x,.004),(.118,.069,.069,x,.001),
       (.16,.073,.075,x,.003),(.182,.071,.076,x,.004),
       (.203,.07,.077,x,.002),(.213,.067,.074,x,.001)],'brown_leather',20,2)
 for level in [.169,.199]:
  cord([(x+.072*cos(j*tau/24),.003+.077*sin(j*tau/24),level+.004*sin(j*pi/6)) for j in range(25)],.0024,'hatBand',5)
 # A doubled pull tab and a stitched heel counter.
 box((x,.078,.195),(.028,.011,.064),'hatBand',0,.004)
 ell((x,.084,.183),(.006,.004,.006),'brass',n=8,k=5)
 cord([(x+.067*cos(a),.036+.054*sin(a),.095+.018*sin(a)) for a in [j*pi/16 for j in range(17)]],.0019,'stitch',5)
 loft([(.029,.081,.155,x,-.061),(.042,.083,.156,x,-.062),(.055,.081,.155,x,-.059)],
  'rubber',23,2,.672)
 box((x,.046,.021),(.15,.104,.039),'hatBand',b=.009)
 boot=[(-.217,.069,.008,.045),(-.209,.078,.023,.064),(-.189,.085,.031,.075),(-.153,.089,.037,.078),
  (-.108,.1,.045,.076),(-.066,.125,.064,.078),(-.031,.148,.093,.071),(.031,.151,.093,.069),(.081,.131,.082,.066),(.093,.106,.047,.039)]
 loft([(y,h,w,z,x) for y,z,h,w in boot],'brown_leather',21,2,.825,axis='y')
 cord([(x+s*.071,-.161,.091),(x+s*.047,-.118,.128),(x,-.105,.15),
  (x-s*.047,-.118,.128),(x-s*.071,-.161,.091)],.0022,'oxford')
 # Stitched welt and a tread that leaves space under the instep.
 for j in range(26):
  a=2*pi*j/26
  def welt(t):
   u,v=cos(t),sin(t)
   return x+.081*(1 if u>0 else -1)*abs(u)**.675,-.06+.154*(1 if v>0 else -1)*abs(v)**.675,.054
  pipe(welt(a),welt(a+.121),.0018,'stitch',5)
 for j in range(4):
  y=-.094-.029*j
  for sign in [-1,1]:
   box((x+.032*sign,y,.024),(.062,.015,.014),'rubber',(0,0,sign*.19),b=.002)
 for j in range(3):
  box((x,.025+.021*j,.004),(.126,.012,.006),'rubber',b=.001)
 group('Arm'+side,(s*.194,0,1.4),'Rancher')
 sleeve=[(1.096,.066,.071,s*.247,.004),(1.135,.069,.074,s*.24,.004),
  (1.152,.078,.084,s*.239,.006),(1.173,.076,.076,s*.236,.008),
  (1.193,.08,.084,s*.234,.014),(1.219,.074,.079,s*.231,.009),
  (1.304,.082,.084,s*.224,.004),(1.393,.075,.083,s*.205,.004),(1.442,.066,.081,s*.19,.008),
  (1.468,.044,.063,s*.169,.008),(1.482,.025,.043,s*.149,.006)]
 loft(sleeve,'shirt',20,2,.962,folds)
 loft([(1.074,.061,.066,s*.247,.005),(1.085,.073,.077,s*.247,.005),(1.112,.074,.079,s*.246,.007),
  (1.116,.071,.074,s*.246,.008),(1.128,.077,.082,s*.245,.008),(1.145,.076,.08,s*.243,.006),(1.154,.069,.074,s*.241,.005)],'shirtDark',22)
 cord([(s*(.242+.074*cos(i*tau/22)),.006+.077*sin(i*tau/22),1.138) for i in range(23)],.0017,'stitch',5,1)
 group('Elbow'+side,(s*.249,.001,1.108),'Arm'+side)
 loft([(.814,.033,.036,s*.264,-.042),(.853,.036,.039,s*.258,-.033),(.878,.034,.041,s*.257,-.03),
   (.93,.043,.048,s*.256,-.022),(.974,.051,.056,s*.252,-.01),(1.016,.059,.062,s*.251,-.005),
   (1.068,.057,.061,s*.245,0),(1.105,.055,.056,s*.245,.002),(1.128,.045,.048,s*.245,.002)],'skin',18,2,.935)
 if s==-1:
  loft([(.86,.04,.045,s*.258,-.031),(.887,.039,.044,s*.257,-.03)],'hatBand',18,1)
  cylinder((s*.294,-.029,.874),.022,.013,'steel',18,(0,pi/2,0))
  cylinder((s*.302,-.029,.874),.019,.003,'ink',18,(0,pi/2,0))
  pipe((s*.305,-.029,.874),(s*.305,-.021,.888),.0016,'milk',5)
 group('Hand'+side,(s*.263,-.038,.83),'Elbow'+side)
 loft([(.742,.022,.036,s*.264,-.056),(.756,.026,.047,s*.267,-.056),(.791,.033,.048,s*.267,-.05),
    (.824,.032,.039,s*.262,-.04),(.855,.029,.032,s*.26,-.035)],'skin',16,2,.86)
 for j in range(4):
  x=s*(.27+.002*sin(j));y=-.091+j*.023;z=.678+.014*abs(j-1.23);r=.0118-.001*max(0,j-1)
  stroke([(x,y,.777,r*1.03),(x+.003*s,y,.746,r),(x-.006*s,y+.004,.718+.008*abs(j-1),r*.96),
   (x-.019*s,y+.006,z+.009,r*.86),(x-.022*s,y+.006,z+.002,r*.71),(x-.023*s,y+.006,z,r*.32)],'skin',9,2)
  ell((x-.012*s,y+.006,z+.009),(.0038,.0069,.0092),'nail',(0,s*.418,0),n=7,k=4)
 stroke([(s*.249,-.064,.809,.021),(s*.241,-.082,.786,.019),(s*.23,-.092,.765,.015),
   (s*.226,-.09,.744,.012),(s*.227,-.086,.736,.007)],'skin',10)
def pigment(group,m):
 if m=='skin' and group=='Face':
  def blush(x,y,z):
   a=abs(x)
   shade=1-.288*bell(a,.039,.032)*bell(z,1.654,.014)-.282*bell(z,1.526,.016)
   shade-=.115*bell(z,1.598,.005)*bell(a,0,.014)+.14*bell(z,1.704,.012)
   flush=.235*bell(a,.056,.026)*bell(z,1.623,.018)+.113*bell(z,1.611,.013)*bell(a,0,.013)
   return shade,shade*(1-flush),shade*(1-.88*flush)
  return blush
 if m in ['shirt','shirtDark','jeans','duck','welt']:
  def fabric(x,y,z):
   v=1-.201*bell(z,1.04,.046)-.158*bell(z,1.153,.029)-.22*bell(z,.562,.029)-.25*bell(z,.794,.071)
   return v,v,v
  return fabric
finish('rancher',pigment)

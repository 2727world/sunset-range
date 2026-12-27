"""Sunset Range cattle. All dimensions in metres. Rest pose faces Blender -Y."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *

paint('nose','433535',.51)
paint('lipHide','43322f',.74)
paint('lacrimal','754c40',.54)
paint('lining','a46154',.78)
paint('guardHair','674a39',.81)
paint('amber','57321e',.29)
paint('pupil','120f0d',.22)
paint('nostril','1b1110',.78)
paint('eye','31201a',.21)
paint('horn','d5c3a1',.43)
paint('hoof','403835',.53)
paint('glint','faf9e9',.2,0,1,.55)
paint('winterCoat','c6702c',.94,0,.8)
paint('tipHair','824b30',.88,0,.4)
paint('sole','292322',.81)

def sideLoft(points,m='hide',n=30,steps=2,power=.94,edit=None):
 loft([(y,h,w,z,0.) for y,z,w,h in points],m,n,steps,power,edit,axis='y')

# A continuous barrel, shoulder blade, topline and hindquarters. Avoid a
# second surface over the ribs as this is also the grooming raycast target.
group('Ox')
def muscles(x,y,z,a):
 side=abs(sin(a))
 flank=bell(z,1.04,.32)
 width=1+.084*bell(y,.775,.19)*flank+.104*bell(y,-.583+(z-1.06)*.36,.106)*flank
 width-=.063*bell(y,.486,.21)*bell(z,1.192,.143)
 width+=.034*bell(y,.638,.073)*bell(z,1.298,.099)
 width+=.015*bell(y,-.16,.38)*flank*cos(34*y+z*5.7)
 z+=.024*bell(x,0,.072)*bell(z,1.49,.21)
 z-=.036*side**3*bell(y,.214,.421)*bell(z,.822,.176)
 return x*width,y,z
barrel=[(-1.025,1.216,.082,.14),(-.94,1.143,.202,.201),(-.86,1.078,.243,.274),
 (-.785,1.03,.308,.386),(-.701,1.012,.335,.452),(-.62,1.003,.36,.49),
 (-.507,1.005,.384,.497),(-.35,1.004,.409,.474),(-.198,.995,.428,.463),
 (-.011,.988,.446,.478),(.181,.994,.456,.484),(.32,1.008,.448,.475),
 (.481,1.03,.433,.466),(.614,1.041,.433,.49),(.74,1.044,.438,.491),
 (.853,1.042,.425,.484),(.945,1.051,.394,.447),(1.052,1.052,.343,.387),
 (1.116,1.074,.276,.295),(1.144,1.094,.159,.184),(1.147,1.101,.042,.076)]
sideLoft(barrel,n=44,steps=3,power=.909,edit=muscles)
# Overlapping locks on the Highland coat follow the same torso sections as
# the brushing surface, leaving the skinned body underneath for ray tests.
group('Mantle',(0,0,1.2),'Ox')
tuft=random.Random(731)
for side in [-1,1]:
 for j,(y,z,width,h) in enumerate(list(hermite(barrel[3:-2],2))):
  for layer in range(6):
   a=.40+.291*layer+tuft.uniform(-.26,.24)
   offset=tuft.uniform(-.046,.054)
   def p(angle,delta,dy,drop,r):
    x,_,v=muscles(side*width*power(sin(angle),.909),y,z+h*power(cos(angle),.909),angle)
    return (x+side*delta,y+dy+offset,v-drop,r)
   length=tuft.uniform(.081,.233)
   drift=tuft.uniform(-.054,.102)
   wave=tuft.uniform(.021,.062)
   stroke([p(a,-.04,0,0,.021),p(a+.18,.001,.014,.015,.046),
    p(a+.32,.024,.028,length*.25,wave),p(a+.4,.029,drift,length*.68,.017),
    p(a+.4,.028,drift+.01,length,.0005)],'winterCoat',6,1,normal=(1,0,0),flat=.43)
group('Hump',(0,-.57,1.37),'Ox')
sideLoft([(-.963,1.368,.086,.064),(-.811,1.439,.183,.144),(-.673,1.448,.214,.231),
 (-.588,1.46,.198,.244),(-.462,1.44,.181,.133),(-.264,1.369,.137,.085)],n=23)
group('Neck',(0,-.697,1.142),'Ox')
def folds(x,y,z,a):
 return x*(1+.042*bell(z,.9,.21)*cos(54*(y+z*.37))),y,z
sideLoft([(-1.193,1.265,.086,.119),(-1.111,1.224,.204,.203),(-1.007,1.19,.253,.251),
 (-.944,1.149,.268,.302),(-.872,1.12,.278,.349),(-.776,1.084,.297,.389),
 (-.683,1.06,.309,.405),(-.59,1.069,.303,.374),(-.466,1.066,.214,.309)],n=30,steps=3,edit=folds)
sideLoft([(-1.174,1.09,.066,.069),(-1.073,1.023,.098,.121),
 (-.99,.944,.109,.184),(-.906,.883,.154,.208),(-.819,.834,.154,.231),
 (-.726,.781,.177,.21),(-.592,.805,.202,.144)],n=21,steps=3,edit=folds)
for sign in [-1,1]:
 for i in range(3):
  y=-1.105+i*.064
  stroke([(sign*(.079+i*.018),y,1.016,.004),(sign*(.109+i*.019),y+.05,.909-i*.054,.016),
    (sign*(.116+i*.014),y+.108,.831-i*.06,.014),(sign*(.095+i*.013),y+.22,.738-i*.057,.002)],'hide',7,3)
group('Udder',(0,.55,.781),'Ox')
ell((0,.578,.624),(.169,.197,.115),'pink',n=18,k=9)
for i in [-1,1]:
 for j in [-1,1]:
  stroke([(i*.074,.564+j*.069,.561,.032),(i*.077,.561+j*.068,.512,.021),(i*.083,.56+j*.072,.475,.013),(i*.083,.56+j*.072,.469,.004)],'pink',9)
# Upper and lower legs share a rounded joint and independent flexion.
for sign,letter in [(-1,'L'),(1,'R')]:
 for hind in [False,True]:
  y=.724 if hind else -.537
  x=sign*(.261 if hind else .252)
  group(('Rear' if hind else 'Fore')+letter,(x,y,1.025),'Ox')
  above=[(.399,.053,.061,.099),(.441,.069,.082,.116),(.484,.077,.111,.114),(.563,.104,.14,.076),
    (.647,.143,.199,.02),(.735,.17,.25,-.022),(.876,.174,.251,-.017),(.978,.161,.232,.014),
    (1.094,.154,.221,.013),(1.201,.129,.168,.02),(1.312,.087,.102,.027)] if hind else [
    (.402,.056,.065,-.009),(.438,.076,.085,-.009),(.49,.068,.087,.003),(.57,.071,.096,.027),
    (.652,.092,.133,.067),(.741,.123,.175,.056),(.85,.137,.221,.015),(.987,.118,.241,.018),
    (1.063,.107,.204,.04),(1.167,.088,.184,.02),(1.242,.063,.124,.006)]
  def leg(points):
   loft([(z,r,d,x+sign*(.021*max(0,.805-z)),y+dy) for z,r,d,dy in points],'hide',18,2,.937)
  leg(above)
  group(('Hock' if hind else 'Knee')+letter,(x,y+(.123 if hind else -.01),.448),('Rear' if hind else 'Fore')+letter)
  lower=[(.064,.057,.079,-.032),(.112,.052,.068,-.016),(.16,.049,.052,.014),(.203,.059,.076,.027),
    (.243,.051,.063,.046),(.34,.046,.054,.076),(.392,.054,.067,.109),
    (.447,.067,.092,.121),(.477,.059,.08,.118),(.511,.052,.057,.103)] if hind else [
    (.072,.057,.079,-.029),(.128,.043,.055,-.011),(.171,.046,.062,.001),(.206,.059,.072,.011),
    (.244,.05,.059,.009),(.324,.047,.057,.005),(.407,.061,.073,-.008),
    (.439,.073,.077,-.011),(.478,.059,.068,-.007),(.497,.047,.057,-.003)]
  leg(lower)
  for t in [-1,1]:
   xx=x+t*.037+.015*sign
   loft([(.002,.033,.088,xx,y-.051),(.011,.036,.098,xx,y-.052),(.019,.035,.097,xx,y-.049)],'sole',14,1,.72)
   loft([(.016,.034,.094,xx,y-.05),(.023,.036,.098,xx,y-.052),(.034,.036,.096,xx,y-.046),
    (.071,.031,.077,xx,y-.028),(.102,.027,.057,xx,y-.02)],'hoof',12,2,.73)
   stroke([(xx,y+.052,.169,.021),(xx,y+.068,.14,.013),(xx,y+.079,.127,.003)],'hoof',7)
  for j in range(15):
   a=tau*j/15
   px=x+.013*sign+.046*cos(a);py=y-.007+.062*sin(a)
   stroke([(px,py,.138,.008),(px+.014*cos(a),py+.005*sin(a),.106,.0085),
    (px+.018*cos(a),py+.01*sin(a)-.019,.074+.016*tuft.random(),.0004)],'hide',4,1)
group('Tail',(0,1.056,1.397),'Ox')
loft([(z,r,r,x,y) for z,r,x,y in [(.431,.019,.042,1.235),(.67,.023,.032,1.213),
 (.947,.03,.014,1.204),(1.181,.037,-.022,1.193),(1.354,.048,-.017,1.135),(1.49,.061,0,.956)]],'hide',12)
for j in range(21):
 a=tau*j/21
 stroke([(.037,1.222,.622,.007),(.04+.017*cos(a),1.234+.014*sin(a),.522,.016),(.039+.025*cos(a),1.239+.028*sin(a),.401,.017),
 (.015+.046*cos(a+.5),1.25+.053*sin(a+.5),.29+random.random()*.091,.008),
 (-.017+.04*cos(a+.8),1.263+.037*sin(a+.8),.214+random.random()*.12,.0007)],'tipHair',5)

# Sloping bridge and broad frontal bone. A separate jaw follows the chewing cycle.
group('Head',(0,-.908,1.271),'Ox')
def brow(x,y,z,a):
 x*=1+.039*bell(y,-1.245,.079)*bell(z,1.172,.092)
 x*=1-.053*bell(y,-1.356,.07)*bell(z,1.318,.041)
 z+=.014*bell(x,0,.041)*bell(y,-1.44,.13)*max(0,cos(a))
 return x,y,z
sideLoft([(-1.615,1.018,.086,.073),(-1.58,1.032,.135,.098),(-1.551,1.052,.145,.102),
 (-1.509,1.09,.144,.109),(-1.456,1.126,.155,.131),(-1.413,1.177,.169,.162),
 (-1.373,1.226,.19,.193),(-1.337,1.27,.213,.218),(-1.285,1.295,.23,.242),
 (-1.218,1.316,.239,.256),(-1.143,1.32,.224,.249),(-1.079,1.319,.217,.209),
 (-1.019,1.316,.183,.182),(-.921,1.279,.119,.077)],'facepatch',40,3,.846,brow)
for s in [-1,1]:
 # Internal zygomatic plane and broad infraorbital cheek.
 stroke([(s*.088,-1.522,1.032,.028),(s*.112,-1.41,1.118,.05),(s*.142,-1.293,1.156,.071),
  (s*.143,-1.198,1.181,.066),(s*.091,-1.116,1.18,.029)],'facepatch',14,3,normal=(s,0,0),flat=.86)
group('Mandible',(0,-1.162,1.134),'Head')
sideLoft([(-1.645,.95,.057,.024),(-1.62,.945,.113,.043),(-1.56,.948,.14,.055),
 (-1.472,.977,.149,.084),(-1.36,1.022,.164,.103),(-1.254,1.075,.179,.113),
 (-1.18,1.121,.146,.105),(-1.143,1.149,.105,.073)],'facepatch',26,3,.887)
stroke([(-.135,-1.573,.949,.005),(-.108,-1.611,.944,.015),(-.057,-1.635,.939,.017),
 (0,-1.641,.937,.018),(.057,-1.635,.939,.017),(.108,-1.611,.944,.015),(.135,-1.573,.949,.005)],'lipHide',12)
group('Head')
# The planum nasolabiale is a rounded wedge, with two raised wings, a
# central philtrum, recessed nares and a rolled lower edge.
def plane(u,v):
 # Elliptic frontal projection, subtly asymmetric wings.
 x=.156*u
 z=1.022+.088*v+.011*u*u
 recess=.014*bell(abs(u),.58,.205)*bell(v,.127,.2)
 y=-1.706+.044*u*u+.046*v*v+.013*v+.005*bell(u,0,.071)+recess
 return (x,y,z)
bands=[]
for j in range(15):
 r=.002+.998*j/14
 row=[]
 for i in range(64):
  a=tau*i/64
  x,y,z=plane(r*power(cos(a),.843),r*power(sin(a),.834))
  row.append((x,y,z))
 bands.append(row)
for a,y,z,w,h in [(.03,-1.602,1.027,.168,.089),(.07,-1.567,1.039,.155,.09),(.1,-1.529,1.054,.14,.076),(.132,-1.511,1.074,.109,.051)]:
 bands.append([(w*power(cos(i*tau/64),.85),y+.009*sin(i*tau/64),z+h*power(sin(i*tau/64),.867)) for i in range(64)])
surface(bands,'nose',flip=True)
for side in [-1,1]:
 for indexes,material in [([(.001,.0015),(.38,.003),(.78,.006),(.95,.01)],'nostril'),
  ([(.94,.009),(1.024,.0145),(1.14,.013),(1.32,.006),(1.58,-.002)],'nose')]:
  grid=[]
  for r,h in indexes:
   ring=[]
   for i in range(26):
    a=tau*i/26
    u=.566*side+r*.229*cos(a)
    v=.151+r*(.242*sin(a)+.126*side*cos(a)-.057*cos(a)**2)
    x,y,z=plane(u,v);ring.append((x,y-h,z))
   grid.append(ring)
  surface(grid,material,flip=True)
 # darker seam under the wet nose and short muzzle hairs
 stroke([(0,-1.67,.945,.004),(side*.063,-1.659,.95,.005),
 (side*.112,-1.63,.955,.006),(side*.146,-1.566,.968,.004),
 (side*.147,-1.496,.998,.003),(side*.143,-1.472,1.012,.0005)],'lipHide',8)
 for j in range(12):
  z=.934+.049*random.random();y=-1.61+random.random()*.077
  x=side*(.12+.02*random.random())
  stroke([(x,y,z,.00087),(x+side*.032,y-.018,z-.004,.00054),(x+side*.045,y-.027,z-.012,.0001)],'guardHair',4,1)
 # A change in direction at the upper lip, where the short hairs fan out.
 for j in range(23):
  u=side*(.078+.764*tuft.random())
  x,y,z=plane(u,.969*math.sqrt(1-u*u))
  stroke([(x,y+.036,z-.01,.0015),(x+side*.005,y+.024,z+.003,.00085),
   (x+side*.015,y+.021,z+.007+tuft.random()*.008,.00014)],'facepatch',4,1)

# The eyes angle partway toward the front. Lids wrap around an almond
# shaped cornea; the golden iris contains a horizontal pupil.
for s,label in [(-1,'L'),(1,'R')]:
 eye=Vector((s*.178,-1.359,1.312))
 normal=Vector((.682*s,-.731,.058)).normalized()
 tangent=Vector((.731*s,.682,0))
 up=Vector((-.039*s,.042,.999))
 def ep(x,y,z):return eye+tangent*x+normal*y+up*z
 def border(t,upper=1):
  return .06*t,.0025*t+(.033 if upper==1 else -.028)*max(0,1-t*t)**.69
 def arch(t,u):return .009+.017*(1-t*t)+.009*(1-u*u)
 group('Head')
 # Soft eye socket, not a separate eyeball stuck on the face.
 grid=[]
 for ratio,height in [(.91,.02),(1.07,.021),(1.28,.018),(1.61,.014),(2.03,-.001),(2.4,-.028),(2.71,-.085)]:
  band=[]
  for j in range(32):
   a=tau*j/32
   x,z=border(cos(a),1 if sin(a)>0 else -1)
   band.append(ep(ratio*x,height-.011*cos(a)**2,ratio*z))
  grid.append(band)
 surface(grid,'facepatch',flip=s>0)
 grid=[]
 for j in range(15):
  u=j/7-1;band=[]
  for i in range(23):
   t=(i/11-1)*.999
   x,zt=border(t,1);_,zb=border(t,-1)
   band.append(ep(x,arch(t,u),zb+(zt-zb)*(u+1)*.5))
  grid.append(band)
 surface(grid,'eye',loop=False,flip=s<0)
 for m,w,h,d in [('amber',.033,.026,.0008),('pupil',.028,.018,.00166)]:
  grid=[]
  for r in [.001,.48,.89,1]:
   ring=[]
   for i in range(24):
    a=tau*i/24
    x=-.009+r*w*cos(a);z=.001+r*h*sin(a)+.0025*(x/.06)
    t=x/.06
    _,zt=border(t,1);_,zb=border(t,-1)
    u=max(-1,min(1,(z-zb)/(zt-zb)*2-1))
    ring.append(ep(x,arch(t,u)+d,z))
   grid.append(ring)
  surface(grid,m,flip=s>0)
 ell(ep(-.014,.034,.01),(.0049,.0048,.0041),'milk',n=8,k=5)
 ell(ep(.007,.036,.005),(.0025,.0025,.0021),'glint',n=7,k=4)
 # Amber rim and tear line below the cornea.
 stroke([(*ep(-.047,.014,-.013),.0005),(*ep(-.021,.021,-.022),.002),
   (*ep(.016,.021,-.017),.0014),(*ep(.042,.014,-.008),.0004)],'lacrimal',5,2)
 for top in [1,-1]:
  pts=[]
  for i in range(13):
   t=i/6-1;x,z=border(t,top)
   pts.append((*ep(x*1.018,arch(t,1)+.001,z),(.0037 if top==1 else .0022)*(1-.56*t*t)))
  stroke(pts,'lipHide',7,2)
 stroke([(*ep(-.065,-.02,.031),.005),(*ep(-.028,.001,.047),.014),
  (*ep(.009,.001,.048),.014),(*ep(.051,-.001,.043),.014),(*ep(.079,-.031,.021),.004)],'facepatch',10,3)
 for i in range(9):
  t=(i-4.3)/5.1;x,z=border(t,1)
  stroke([(*ep(x,arch(t,1),z),.00158),(*ep(x+.002,arch(t,1)+.008,z+.001),.00095),
   (*ep(x+.004,arch(t,1)+.015,z+.008),.0002)],'pupil',4,1)
 group('Blink'+label,ep(0,.023,.035),'Head')
 ell(ep(0,.031,.004),(.062,.022,.042),'facepatch',(0,-.1*s,.75*s),n=16,k=8)

 # Dished pinna; tag pivot is shared with the runtime ear-number decal.
 group('Ear'+label,(s*.212,-1.129,1.384),'Head')
 stroke([(s*.167,-1.128,1.397,.022),(s*.245,-1.108,1.41,.049),(s*.358,-1.094,1.423,.079),
  (s*.436,-1.082,1.439,.05),(s*.486,-1.077,1.468,.02),(s*.498,-1.076,1.475,.003)],'hide',18,4,normal=(0,-1,.18),flat=.525)
 stroke([(s*.233,-1.142,1.416,.007),(s*.288,-1.147,1.423,.026),
  (s*.354,-1.14,1.432,.053),(s*.421,-1.12,1.445,.034),(s*.486,-1.085,1.468,.003)],'lining',13,3,flat=.293)
 for k in [-1,1]:
  stroke([(s*.225,-1.134,1.414,.008),(s*.28,-1.146,1.414+k*.043,.015),
   (s*.35,-1.139,1.426+k*.069,.013),(s*.434,-1.116,1.442+k*.046,.012),
   (s*.482,-1.094,1.458+k*.022,.009),(s*.50,-1.081,1.478,.0015)],'hide',9,3,flat=1.24)
 for j in range(11):
  r=random.random()-.5
  stroke([(s*.258,-1.145,1.427+.049*r,.0026),(s*.316,-1.16,1.435+.077*r,.0008)],'guardHair',4,1)
 for k in [-1,1]:
  for j in range(21):
   t=(j+tuft.random())/21
   x=.242+.211*t;z=1.416+.032*t+k*(.019+.044*sin(t*pi*.86))
   y=-1.14+.038*t*t
   stroke([(s*x,y+.009,z,.0037),(s*(x+.009),y-.01,z-k*.006,.0024),
    (s*(x+tuft.uniform(.016,.053)),y-.014,z-k*tuft.uniform(.009,.035),.00018)],'guardHair',4,1)
 # Folded nylon tag and brass rivet
 box((s*.363,-1.196,1.353),(.081,.015,.09),'honey',(.0,-s*.123,0),b=.006)
 box((s*.367,-1.178,1.397),(.045,.014,.048),'honey',(.68,-s*.123,0),b=.005)
 ell((s*.365,-1.206,1.384),(.011,.005,.011),'brass',n=10,k=6)
 ell((s*.365,-1.21,1.384),(.005,.003,.005),'ink',n=8,k=5)
 group('Horn'+label,(s*.186,-1.146,1.494),'Head')
 stroke([(s*.154,-1.139,1.473,.056),(s*.22,-1.134,1.501,.055),(s*.274,-1.131,1.52,.044),
  (s*.343,-1.14,1.552,.034),(s*.394,-1.178,1.597,.023),(s*.418,-1.218,1.667,.012),
  (s*.421,-1.255,1.712,.001)],'horn',18,3)
group('Forelock',(0,-1.157,1.494),'Head')
for i in range(95):
 a=tuft.uniform(-1,1);z=1.556-.071*a*a+tuft.random()*.044
 reach=.072+.118*tuft.random();x=a*.158;depth=.069+.047*tuft.random()-.082*a*a
 drift=tuft.uniform(-.068,.043)-.013*a
 wide=tuft.uniform(.008,.021)
 stroke([(x,-1.159,z-.041,.008),(x+.009,-1.196,z+.01,wide),
  (x+.016,-1.23-depth,z+.004,wide),(x+.006+drift*.3,-1.272-depth,z-.054,wide*.8),
  (x+drift,-1.314-depth,z-reach,.0003)],'facepatch',5,2,flat=.578)
group('Shag',(0,-1.21,1.451),'Head')
for i in range(69):
 x=random.uniform(-.192,.192);z=1.56-1.966*x*x+.023*tuft.random()
 sway=tuft.uniform(-.063,.014)
 stroke([(x,-1.189,z-.012,.028),(x+.009,-1.263,z+.016,.034),
 (x+.026,-1.34,z-.053,.031),(x+.01+sway*.39,-1.38,z-.124,.024),
 (x+sway,-1.441,z-.166-.15*random.random(),.00047)],'hide',6,2,flat=.63)
def pigment(group,m):
 if m=='winterCoat':
  def winter(x,y,z):
   v=.94+.049*cos(y*28+x*5.6)+.052*bell(z,1.38,.22)-.199*bell(z,.671,.286)
   return v,v*.986,v*.95
  return winter
 if m=='hoof':
  def hornLayer(x,y,z):
   v=.53+.47*bell(z,.097,.049)+.081*cos(z*675)
   return v,v*.94,v*.86
  return hornLayer
 if m in ['facepatch','hide']:
  def coat(x,y,z):
   v=1-.21*bell(z,.617,.294)-.28*bell(z,.135,.17)
   v-=.23*bell(y,-1.303,.074)*bell(z,1.299,.079)*bell(abs(x),.205,.059)
   v-=.137*bell(y,-.884,.133)*bell(z,1.048,.227)
   return v,v*.986,v*.95
  return coat
 if m=='nose':
  def mask(x,y,z):
   v=.96-.48*bell(abs(x),.09,.031)*bell(z,1.027,.024)
   return v,v*.954,v*.963
  return mask
 if m=='horn':
  def point(x,y,z):
   v=1-.855*bell(z,1.728,.093)-.336*bell(z,1.48,.052)
   return v,v*.94,v*.88
  return point
finish('cattle',pigment)

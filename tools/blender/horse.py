"""A buckskin ranch horse with a hand-tooled stock saddle.
Blender 5, metres. Positions are in the standing pose, with the nose towards -Y.
Build with blender -b --factory-startup --python tools/blender/horse.py
then node tools/pack-models.js. All the bridle rings remain live pivots.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *

for name,rgb,b in [
 ('sorrel','c58548',.71),('highlight','da9e5c',.65),('smoke','78432b',.71),
 ('points','392720',.78),('forelock','221b1c',.79),('lock','43302b',.68),
 ('sock','fff0d0',.79),('foot','49352e',.58),('muzzle','604438',.5),
 ('nostril','271b1c',.38),('leather','603518',.43),('skirt','995026',.49),
 ('latigo','3d2420',.59),('binding','dc9650',.63),('baize','176258',.88),
 ('weft','dda85d',.78),('kilim','bd4a2f',.76),('shearling','e7d5b6',.92),
 ('straw','e9cf95',.87),('golden','8a5926',.38)]:paint(name,rgb,b)
paint('glint','fffbeb',.19,0,1,.59)
r=random.Random(5223)
def profile(rows,mat,n=22,power=.96):
 loft([(y,h,w,z,0) for y,z,w,h in rows],mat,n,3,power,axis='y')
def streak(path,mat,n=7):
 stroke(path,mat,n,2,(1,0,0),.47)
def tassel(start,end,width,mat):
 x,y,z=start;a,b,c=end
 stroke([(x,y,z,width*.64),((2*x+a)*.3333,(2*y+b)*.3333,(2*z+c)*.3333,width),
  (.4*x+.6*a,.4*y+.6*b,.32*z+.68*c,width*.72),(a,b,c,.0008)],mat,6,2,(1,0,0),.4)

group('Mustang')
# Powerful croup, flat back, barrel and a deeper, narrower heart girth.
profile([(-.841,1.119,.059,.134),(-.789,1.114,.172,.25),(-.707,1.14,.237,.293),
 (-.553,1.142,.298,.371),(-.418,1.126,.319,.377),(-.263,1.094,.327,.354),
 (-.118,1.095,.341,.343),(.046,1.09,.356,.35),(.196,1.097,.343,.342),
 (.326,1.145,.292,.316),(.417,1.17,.286,.314),(.511,1.155,.333,.349),
 (.669,1.131,.352,.364),(.788,1.118,.31,.316),(.867,1.151,.211,.231),
 (.894,1.158,.093,.146),(.888,1.171,.042,.088)],'sorrel',34)
for side in [-1,1]:
 ell((side*.103,-.71,1.088),(.13,.104,.214),'sorrel',(.21,side*.24,0),n=21)
 cord([(side*.204,.786,1.382),(side*.168,.831,1.356),
       (side*.167,.868,1.234),(side*.233,.805,1.082)],.003,'smoke',5)
# Upward taper of the neck, throat latch and crest.
group('Crest',(0,-.526,1.249),'Mustang')
loft([(.998,.122,.154,0,-.635),(1.089,.202,.223,0,-.613),
 (1.232,.242,.283,0,-.632),(1.356,.245,.305,0,-.623),
 (1.468,.224,.323,0,-.64),(1.578,.203,.291,0,-.719),
 (1.694,.167,.242,0,-.817),(1.815,.145,.19,0,-.925),
 (1.889,.121,.165,0,-1.011),(1.941,.084,.126,0,-1.038),
 (1.962,.035,.062,0,-1.034)],'sorrel',28,3)
# Mane locks break to one side, leaving a visible scalloped edge.
crest=list(hermite([(-.311,1.482,.07),(-.416,1.569,.107),(-.54,1.67,.142),
 (-.671,1.777,.142),(-.777,1.873,.119),(-.893,1.944,.097),
 (-1.045,1.962,.047)],7))
stroke([(0,y,z,.066+w*.13) for y,z,w in crest[::3]],'forelock',12,2,(1,0,0))
for i,(y,z,w) in enumerate(crest):
 for k in range(2):
  length=.17+.139*bell(y,-.595,.45)+r.uniform(-.023,.023)
  x=r.uniform(-.052,.023);a=y+r.uniform(.049,.154)
  streak([(x,y,z+.023,.021),(-w*.84,y+.018,z+.019,.036),
     (-w*1.38,y+.026,z-.132,.039),(-w*1.54,a,z-length,.001)],
     'forelock' if (i*3+k)%5 else 'lock')
 if i%2:
  tassel((.035,y,z+.014),(w*1.31,y+.055,z-r.uniform(.07,.156)),.025,'forelock')
# Cheekbones, a long slightly concave nasal bridge and soft muzzle.
group('Poll',(0,-1.022,1.79),'Crest')
profile([(-1.521,1.432,.049,.046),(-1.466,1.443,.095,.088),(-1.391,1.493,.101,.104),
 (-1.286,1.601,.108,.163),(-1.196,1.705,.128,.189),(-1.128,1.737,.144,.213),
 (-1.05,1.743,.152,.213),(-.977,1.755,.137,.173),(-.937,1.769,.081,.097)],'sorrel',28)
profile([(-1.592,1.398,.041,.054),(-1.57,1.413,.094,.086),(-1.514,1.415,.118,.113),
 (-1.442,1.427,.116,.108),(-1.404,1.448,.103,.089),(-1.394,1.457,.088,.067)],'muzzle',26)
group('LowerLip',(0,-1.335,1.427),'Poll')
profile([(-1.574,1.329,.038,.018),(-1.526,1.308,.082,.041),(-1.467,1.321,.094,.057),
 (-1.392,1.384,.083,.064),(-1.286,1.495,.079,.055)],'muzzle',18)
group('Poll')
# An irregular narrow blaze.
stroke([(0,-1.501,1.521,.009),(.006,-1.439,1.546,.015),(.002,-1.392,1.609,.012),
 (-.005,-1.338,1.697,.027),(-.008,-1.28,1.779,.033),(.003,-1.234,1.862,.053),
 (.004,-1.18,1.921,.044),(-.011,-1.14,1.953,.021)],'sock',12,3,(0,-1,1),.44)
for i in range(16):
 x=r.uniform(-.053,.052)
 streak([(x,-1.075,1.962,.013),(x*1.39,-1.167,1.961,.021),
  (x*.84-.025,-1.235,1.898,.018),(x-.043,-1.268,1.855+r.uniform(-.032,.045),.0006)],
  'lock' if i%4==0 else 'forelock')
for s,side in [(-1,'L'),(1,'R')]:
 group('Poll')
 ell((s*.105,-1.059,1.686),(.062,.109,.116),'sorrel',(.341,0,0),n=16)
 ell((s*.112,-1.175,1.791),(.036,.064,.051),'smoke',(.26,0,0),n=18)
 ell((s*.13,-1.191,1.791),(.039,.049,.042),'nostril',n=18)
 ell((s*.15,-1.201,1.792),(.025,.044,.033),'golden',n=18)
 ell((s*.165,-1.206,1.79),(.012,.033,.025),'eye',n=16)
 ell((s*.177,-1.217,1.803),(.0035,.008,.007),'glint',n=8)
 cord([(s*.123,-1.25,1.785),(s*.162,-1.214,1.827),
   (s*.159,-1.168,1.824),(s*.142,-1.134,1.804)],.007,'points',6)
 for j in range(8):
  cord([(s*.162,-1.226+.009*j,1.824),(s*.187,-1.233+.01*j,1.829+.006*cos(j))],.0015,'points',4)
 ell((s*.099,-1.543,1.443),(.027,.047,.035),'nostril',r=(.546,0,-s*.442),n=17)
 cord([(s*.066,-1.578,1.448),(s*.094,-1.562,1.474),(s*.121,-1.524,1.478),
       (s*.124,-1.491,1.445)],.008,'muzzle')
 cord([(s*.039,-1.57,1.334),(s*.093,-1.518,1.34),(s*.11,-1.462,1.356),
       (s*.098,-1.406,1.387)],.0036,'nostril')
 group('Hood'+side,(s*.146,-1.19,1.792),'Poll')
 ell((s*.151,-1.194,1.792),(.031,.054,.045),'sorrel',(.2,0,-s*.27),n=16)
 group('Listen'+side,(s*.084,-1.05,1.921),'Poll')
 loft([(1.89,.041,.034,s*.085,-1.052),(1.958,.05,.053,s*.09,-1.046),
  (2.036,.055,.046,s*.113,-1.04),(2.106,.041,.032,s*.135,-1.049),
  (2.143,.017,.02,s*.141,-1.066),(2.162,.002,.003,s*.138,-1.081)],'points',16,3)
 ell((s*.118,-1.081,2.038),(.035,.01,.088),'smoke',(-.028,s*.301,0),n=14)
 for j in range(5):
  tassel((s*(.087+j*.009),-1.081,1.965),(s*(.102+j*.008),-1.098,2.014+.012*sin(j)),.006,'sock')

# Humerus and radius are posed as a unit, with independent carpal joint
# and distal phalanx so the hoof can remain flat in the support phase.
for s,side in [(-1,'L'),(1,'R')]:
 for fore in [True,False]:
  x=s*(.195 if fore else .197); y=-.553 if fore else .611
  name=('Shoulder' if fore else 'Haunch')+side
  group(name,(x,y,1.094),'Mustang')
  if fore:
   rows=[(.491,.051,.054,x,-.531),(.552,.064,.066,x,-.521),
    (.66,.072,.089,x,-.509),(.746,.097,.126,x,-.492),
    (.842,.119,.142,x,-.466),(.96,.144,.187,x,-.511),
    (1.122,.152,.215,x*.89,-.558),(1.245,.126,.191,x*.83,-.521),
    (1.359,.098,.146,x*.82,-.468),(1.421,.045,.09,x*.77,-.448)]
  else:
   rows=[(.481,.053,.059,x,.693),(.577,.068,.086,x,.674),
    (.66,.084,.119,x,.623),(.722,.089,.147,x,.58),
    (.795,.113,.155,x,.534),(.858,.14,.182,x*.988,.516),
    (.946,.153,.227,x*.94,.556),(1.117,.172,.242,x*.953,.617),
    (1.24,.158,.204,x*.958,.599),(1.343,.119,.171,x*.92,.558),
    (1.416,.044,.094,x*.855,.566)]
  loft(rows,'sorrel',19,3)
  knee=-.534 if fore else .703
  group(('Carpal' if fore else 'Hock')+side,(x,knee,.498),name)
  base=-.507 if fore else .67
  loft([(.141,.046,.048,x,base),(.187,.053,.06,x,base+.004),
   (.236,.045,.05,x,base+.006),(.348,.039,.046,x,(base+knee)*.5),
   (.439,.045,.051,x,knee),(.49,.059,.063,x,knee),
   (.521,.058,.07,x,knee+.004),(.558,.05,.057,x,knee-.011),
   (.58,.036,.041,x,knee-.022)],'points',15,2)
  material='sock' if (s<0 and fore) or (s>0 and not fore) else 'points'
  if material=='sock':
   loft([(.146,.046,.049,x,base),(.18,.055,.062,x,base+.004),
    (.219,.051,.056,x,base+.007),(.279,.046,.05,x,base+.001),
    (.312,.042,.046,x,base-.003),(.346,.031,.038,x,base-.002)],material,15,2)
  group(('FrontFoot' if fore else 'BackFoot')+side,(x,base,.182),('Carpal' if fore else 'Hock')+side)
  loft([(.065,.066,.059,x,base-.041),(.118,.053,.058,x,base-.036),
   (.165,.053,.057,x,base-.012),(.205,.044,.045,x,base)],material,16)
  loft([(.011,.077,.094,x,base-.074),(.029,.079,.097,x,base-.074),
   (.066,.071,.08,x,base-.054),(.105,.062,.065,x,base-.038)],'foot',18)
  ell((x,base-.073,.013),(.08,.099,.012),'iron',n=15,k=6)
  for j in range(5):
   u=x+s*.04*sin(j)
   tassel((u,base+.036,.198),(u,base+.073,.112+.019*sin(j)),.012,material)
group('Switch',(0,.78,1.36),'Mustang')
stroke([(0,.768,1.368,.064),(0,.903,1.299,.092),
 (0,.968,1.081,.104),(0,.991,.809,.127),
 (0,.986,.57,.113),(0,1.032,.33,.046)],'forelock',16,3,(1,0,0))
for j in range(63):
 a=j*2.4;f=r.uniform(.077,.136);x=cos(a)*f;y=sin(a)*f
 streak([(x*.46,.81+y*.17,1.36,.016),(x*.91,.947+y*.67,1.177,.024),
  (x,1+y,.884,.036),(x+.026,.996+y,.551,.031),
  (x*.66-.018,1.04+y,.299+r.uniform(-.116,.144),.001)],
  'lock' if j%5==0 else 'forelock')
# Bridle and cheek pieces, leaving the bit rings free to follow the poll.
for sign,side in [(-1,'L'),(1,'R')]:
 group('Poll')
 def strap(path,width=.014,col='latigo'):
  stroke([(*pt,width) for pt in path],col,8,3,(1,0,0),.35)
 strap([(sign*.054,-1.064,1.972),(sign*.122,-1.105,1.898),(sign*.171,-1.106,1.753),
   (sign*.153,-1.17,1.624),(sign*.123,-1.294,1.506),(sign*.116,-1.408,1.383)],.017,'leather')
 strap([(0,-1.208,1.921),(sign*.092,-1.181,1.91),(sign*.14,-1.121,1.855),
    (sign*.14,-.997,1.765),(sign*.124,-.99,1.626),(sign*.052,-1.096,1.52),(0,-1.103,1.51)])
 strap([(0,-1.398,1.614),(sign*.076,-1.389,1.588),(sign*.115,-1.352,1.529),
  (sign*.111,-1.312,1.439),(sign*.08,-1.293,1.414),(0,-1.299,1.402)],.017)
 for x,y,z in [(.157,-1.117,1.863),(.171,-1.125,1.731),(.131,-1.325,1.488)]:
  ell((sign*x,y,z),(.009,.019,.017),'brass',n=12,k=7)
 group('Bit'+side,(sign*.122,-1.404,1.392),'Poll')
 tire((sign*.122,-1.404,1.392),.046,.007,'brass',(0,pi/2,0),20)
 ell((sign*.119,-1.405,1.39),(.011,.013,.013),'chrome',n=9,k=6)
# Blanket curved over the rib cage, with stripes and a two-colour border.
group('StockSaddle',(0,.04,1.445),'Mustang')
def pad(a,y,d=0):
 w=.389+d;top=1.105
 return (w*sin(a),y,top+(.382+d+.062*bell(y,-.411,.201)+.031*bell(y,.431,.132))*cos(a))
def strip(a,b,y,z,col,off=0):
 shell=[[pad(b+(a-b)*k/12,y+(z-y)*j/8,off) for k in range(13)] for j in range(9)]
 surface(shell,col,False,flip=b>a)
for s in [-1,1]:
 strip(0,s*1.624,-.344,.512,'baize')
 for a,b,col in [(1.57,1.626,'weft'),(1.491,1.533,'kilim'),(1.421,1.462,'weft')]:
  strip(s*a,s*b,-.347,.514,col,.004)
 for j in range(3):
  y=.391+j*.044
  strip(0,s*1.573,y,y+.025,['weft','kilim','weft'][j],.006)
 for i in range(9):
  a=s*(1.09+i*.051)
  y=.373-.034*abs(i-4)/4
  ell(pad(a,y,.009),(.008,.011,.012),'weft',n=8,k=5)
 for j in range(24):
  x,y,z=pad(s*1.607,-.319+j*.035,.001)
  tassel((x,y,z),(x,y+.006,z-.038+r.random()*.018),.009,'weft')
 # Scalloped skirt, fenders and stirrup leathers.
 strip(0,s*1.07,-.312,.34,'skirt',.014)
 cord([pad(s*1.067,y,.017) for y in [-.31,-.16,.04,.17,.34]],.006,'binding')
 cord([pad(s*a,.339,.016) for a in [.03,.21,.53,.84,1.064]],.006,'binding')
 for j in range(13):
  ell(pad(s*1.027,.293-j*.046,.023),(.003,.009,.004),'weft',n=6,k=4)
 for z in [1.234,1.279]:
  ell((s*.389,.242,z),(.012,.024,.025),'brass',n=12,k=6)
 stroke([(s*.184,-.058,1.505,.074,.017),(s*.342,-.151,1.346,.128,.022),
  (s*.408,-.152,1.107,.088,.017),(s*.429,-.109,.941,.044,.014)],
  'leather',16,3,(1,0,0))
 cord([(s*.374,-.27,1.307),(s*.38,-.271,1.092),(s*.339,-.261,.914),
  (s*.187,-.255,.793),(0,-.251,.753)],.037,'latigo',9)
 # A leather-wrapped iron with a broad tread.
 group('Stirrup'+('R' if s>0 else 'L'),(s*.43,-.099,.986),'StockSaddle')
 # Leave a 19 cm opening all the way to the instep, then turn in
 # above the vamp. The flat top carries the folded stirrup leather.
 arch=[(.42,1.014),(.495,1.013),(.52,.996),(.526,.96),
  (.526,.852),(.521,.824),(.501,.81),(.42,.808),(.339,.81),
  (.319,.824),(.314,.852),(.314,.96),(.32,.996),(.345,1.013),(.42,1.014)]
 cord([(s*x,-.086-(z-.81)*.073,z) for x,z in arch],.011,'brass',10)
 box((s*.42,-.086,.809),(.208,.087,.024),'latigo',0,.007)
 for j in range(8):
  val=s*(.336+.024*j)
  box((val,-.086,.819),(.011,.078,.004),'leather',0,.001)
 for sign in [-1,1]:
  ell((s*(.42+.106*sign),-.09,.832),(.009,.013,.014),'brass',n=13,k=7)
  box((s*.42,-.101+sign*.011,1.023),(.073,.015,.047),'latigo',0,.005)
  for j in [-1,1]:
   ell((s*(.42+.022*j),-.101+sign*.018,1.03),(.006,.004,.006),'brass',n=10,k=5)
 group('StockSaddle')
 # Rear rigging, tied latigo and travelling saddle pouches.
 for y in [-.228,.282]:
  tire((s*.392,y,1.268),.043,.007,'brass',(0,pi/2,0),18)
  for j in [-1,1]:
   stroke([(s*.39,y,1.29,.014),(s*.42,y+j*.021,1.204,.013),
    (s*.411,y+j*.026,1.008+j*.025,.004)],'latigo',6,2,(1,0,0))
 box((s*.367,.365,1.331),(.128,.202,.188),'leather',(0,-s*.343,0),.027)
 box((s*.402,.365,1.372),(.134,.212,.1),'skirt',(0,-s*.343,0),.024)
 box((s*.458,.365,1.365),(.024,.038,.156),'latigo',(0,-s*.36,0),.006)
 # Bound flap, doubled saddle stitching and a rounded brass catch.
 cord([(s*.45,.27,1.39),(s*.451,.27,1.36),(s*.469,.294,1.337),
   (s*.469,.435,1.337),(s*.451,.46,1.36),(s*.45,.46,1.39)],.0038,'binding',6)
 for j in range(11):
  y=.292+j*.013
  pipe((s*.47,y,1.347),(s*.47,y+.006,1.347),.0018,'weft',5)
 tire((s*.477,.365,1.345),.021,.0033,'brass',(0,pi/2,0),14)
 ell((s*.462,.365,1.348),(.014,.023,.019),'brass',n=14,k=6)
# Seat, high cantle, pommel, saddle horn and rolled bedroll.
ell((0,.054,1.484),(.265,.309,.059),'latigo',n=24)
stroke([(-.233,.168,1.431,.053),(-.169,.254,1.545,.064),(0,.269,1.59,.074),
  (.169,.254,1.545,.064),(.233,.168,1.431,.053)],'skirt',12,3)
ell((0,-.211,1.534),(.25,.107,.082),'leather',n=22)
cylinder((0,-.224,1.642),.049,.123,'latigo',16,0,.037)
cylinder((0,-.224,1.709),.059,.024,'binding',18)
cylinder((0,.468,1.572),.09,.594,'baize',22,(0,pi/2,0))
for x in [-.208,.208]:
 tire((x,.468,1.572),.091,.013,'latigo',(0,pi/2,0),24)
 box((x,.546,1.598),(.042,.012,.038),'brass',0,.004)
for s in [-1,1]:
 for k in range(3):tire((s*.299,.468,1.572),.024+k*.028,.003,'weft',(0,pi/2,0),20)
for i in range(5):
 tire((-.416-i*.005,-.303,1.306),.119+i*.006,.009,'straw',(0,pi/2,0),27)
cord([(-.46,-.285,1.464),(-.46,-.287,1.406),(-.451,-.286,1.335)],.021,'latigo',8)

def tint(part,mat):
 if mat not in ('sorrel','points'):return None
 def shade(x,y,z):
  q=.68+.3*bell(z,1.336,.65)-.2*bell(z,.8,.117)-.29*bell(z,.55,.175)
  q*=1-.1*bell(y,.347,.128)*bell(z,1.096,.17)
  q*=1-.21*bell(abs(x),0,.027)*bell(z,1.482,.052)
  return (q*1.03,q,q*.94)
 return shade

finish('horse',tint)

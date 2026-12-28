"""Four original valley animals. Local metres, feet on Z=0, nose towards -Y.
Run from the checkout with blender -b --factory-startup --python tools/blender/wildlife.py
and pack the resulting glTF with node tools/pack-models.js. The editor copy
lays out the rigs beside one another, the game instantiates them separately.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import *

rng=random.Random(278)
for name,hex in {
 'fawnFur':'b5723d','flankFur':'995129','chestFur':'e7bc83','bellyFur':'ffedd2',
 'foxFur':'d35d23','flameFur':'ef8436','blackFur':'38231e','sableFur':'5a3625',
 'earFur':'ce8c70','hareFur':'957355','hareBib':'e5cbab','hareMask':'755035',
 'chocolate':'39281f','drake':'115f50','drakeTop':'13443d','wing':'827367',
 'feather':'c8bba5','quill':'584f4b','cobalt':'23478d','ruff':'7e3b29','bill':'efb33c'
}.items():paint(name,hex,.82,0,.39)
paint('pupil','1c1414',.23)
paint('goldEye','c58133',.32)
paint('chestnutEye','844628',.27)
paint('catchLight','fff6ea',.18,0,1,.59)
paint('pads','372929',.52)
paint('claw','382e27',.61)
paint('whiskers','e5b98c',.66)
def form(sections,m,n=20,s=2):
 loft([(y,h,w,z,0) for y,z,w,h in sections],m,n,s,.95,axis='y')
def nug(p,r,m,a=0,n=12,k=7):
 ell(p,r,m,a,n=n,k=k)
def tuft(a,b,c,w,m):
 stroke([(*a,w*.73),(*b,w),(*c,.00022)],m,5,2,flat=.51)
def eye(x,y,z,r,s,amber=False):
 # The brow covers the top of each eye and an offset catchlight gives a gaze.
 u=x*s
 nug((u,y,z),(r*.88,r*1.32,r*.98),'pupil',n=15)
 nug((u+s*r*.36,y-.47*r,z),(r*.71,r*.94,r*.86),'goldEye' if amber else 'chestnutEye')
 nug((u+s*r*.56,y-.68*r,z+.04*r),(r*.61,r*.73,r*.71),'pupil')
 nug((u+s*r*1.01,y-r*.96,z+.285*r),(r*.205,)*3,'catchLight',n=8,k=5)

# White-tailed deer. A double line of spots breaks up the top of the coat.
group('Fawn')
torso=[(-.384,.598,.027,.061),(-.336,.57,.118,.165),(-.255,.556,.151,.202),
 (-.154,.536,.162,.191),(.022,.551,.144,.159),(.17,.574,.154,.169),
 (.265,.567,.16,.182),(.352,.55,.115,.144),(.392,.562,.035,.042)]
form(torso,'fawnFur',40,5)
# Evaluate the spline at each spot. Fit the ellipse to the local normal so
# the edges follow the flank rather than hovering outside the hide.
rows=list(hermite(torso,5))
def surfaceSpot(y,a,side):
 for q,t in zip(rows,rows[1:]):
  if q[0]<=y<=t[0]:
   u=(y-q[0])/(t[0]-q[0])
   _,z,w,h=[s+(e-s)*u for s,e in zip(q,t)]
   return (w*power(sin(a),.95)*side,y,z+h*power(cos(a),.95))
def dab(y,f,width,height,side):
 pts=[surfaceSpot(y,f,side)]
 for i in range(13):
  t=i*2*pi/13
  pts.append(surfaceSpot(y+width*cos(t),f+height*sin(t),side))
 pts=[(x+side*.00095*sin(f),v,z+.00095*cos(f)) for x,v,z in pts]
 faces=[(0,i+1,(i+1)%13+1) for i in range(13)]
 if side>0:faces=[tuple(reversed(q)) for q in faces]
 add(pts,faces,'bellyFur',True)
cord([(0,-.272,.746),(0,-.135,.72),(0,.08,.709),(0,.255,.74),(0,.342,.713)],.012,'flankFur',8)
for side,label in [(-1,'L'),(1,'R')]:
 for row in range(4):
  for i in range(11):
   if rng.random()<.24:continue
   y=-.251+.053*i+.023*(row%2)+rng.uniform(-.008,.008)
   a=.34+.249*row+rng.uniform(-.083,.083)
   dab(y,a,rng.uniform(.009,.017),rng.uniform(.042,.084),side)
for side,label in [(-1,'L'),(1,'R')]:
 for front in [True,False]:
  y=-.246 if front else .244;x=side*(.084 if front else .095)
  top=('Fore' if front else 'Rear')+label
  group('Fawn'+top,(x,y,.55),'Fawn')
  knee=y+(.008 if front else .077)
  if front:
   stroke([(x,y,.634,.056,.087),(x,y,.456,.059,.086),(x,y-.018,.368,.034,.046),
    (x,knee,.273,.023,.033)],'fawnFur',14,3)
  else:
   stroke([(x,y,.643,.059,.085),(x,y,.501,.076,.12),(x,y-.058,.381,.057,.066),
    (x,y+.037,.322,.033,.043),(x,knee,.264,.023,.032)],'fawnFur',16,3)
  group('FawnKnee'+top,(x,knee,.274),'Fawn'+top)
  ankle=y+.018
  stroke([(x,knee,.294,.024),(x,knee,.261,.026),(x,ankle,.117,.017),(x,ankle,.083,.022),
   (x,ankle-.014,.054,.023)],'chestFur',12,3)
  for sign in [-1,1]:
   nug((x+sign*.011,ankle-.025,.035),(.013,.038,.031),'claw',(.32,0,sign*.11))
  nug((x,ankle+.019,.086),(.011,.007,.012),'claw',n=8)
group('FawnNeck',(0,-.249,.59),'Fawn')
stroke([(0,-.25,.534,.133),(0,-.302,.639,.142),(0,-.357,.766,.105),
 (0,-.437,.91,.077),(0,-.461,.959,.067)],'fawnFur',24,3,(1,0,0))
stroke([(0,-.356,.523,.042),(0,-.411,.637,.052),(0,-.448,.756,.041),
 (0,-.492,.861,.044),(0,-.517,.914,.034)],'bellyFur',16,3,(1,0,0),.43)
group('FawnHead',(0,-.452,.941),'FawnNeck')
form([(-.732,.879,.027,.029),(-.697,.887,.054,.048),(-.606,.923,.063,.067),
 (-.534,.949,.091,.102),(-.464,.954,.093,.11),(-.405,.946,.061,.059)],'fawnFur',24,3)
form([(-.755,.865,.019,.013),(-.71,.854,.049,.027),(-.613,.873,.06,.035),
 (-.512,.902,.058,.052)],'bellyFur')
nug((0,-.735,.891),(.046,.026,.024),'pads',n=18)
for side,label in [(-1,'L'),(1,'R')]:
 group('FawnHead')
 x=side
 nug((.084*x,-.559,.972),(.012,.038,.03),'chestFur',(0,0,-x*.348))
 eye(.09,-.56,.968,.021,x)
 nug((.022*x,-.755,.89),(.009,.004,.006),'pupil')
 cord([(.045*x,-.704,.879),(.04*x,-.73,.871),(.02*x,-.742,.87)],.0025,'pads')
 group('FawnEar'+label,(x*.066,-.439,1.01),'FawnHead')
 a=[(.055,-.446,1.,.02),(.102,-.424,1.056,.039),(.147,-.391,1.134,.052),(.177,-.37,1.177,.036),(.204,-.354,1.217,.002)]
 stroke([(x*u,v,w,d) for u,v,w,d in a],'flankFur',14,3,(0,1,0),.46)
 stroke([(x*u,v-d*.375-.004,w,d*.763) for u,v,w,d in a[1:]],'hareBib',12,3,(0,1,0),.265)
group('FawnTail',(0,.302,.636),'Fawn')
stroke([(0,.304,.644,.04),(0,.388,.649,.046),(0,.444,.616,.031),(0,.469,.589,.002)],'bellyFur',12,3)
stroke([(0,.31,.658,.03),(0,.392,.672,.04),(0,.442,.645,.014)],'fawnFur',12,3)

# Red fox, slender muzzle, white cheeks, dark socks and white-tipped brush.
group('Fox')
form([(-.336,.378,.037,.081),(-.293,.364,.107,.134),(-.211,.367,.125,.158),
 (-.052,.362,.119,.135),(.131,.369,.101,.115),(.227,.375,.12,.13),(.313,.374,.076,.099),(.343,.359,.027,.047)],'foxFur',24)
form([(-.366,.352,.033,.079),(-.278,.312,.103,.116),(-.193,.292,.097,.091),(.03,.285,.085,.053)],'bellyFur',18)
group('FoxNeck',(0,-.21,.397),'Fox')
stroke([(0,-.22,.356,.119),(0,-.296,.433,.124),(0,-.339,.536,.105)],'foxFur',23,3)
stroke([(0,-.342,.273,.046),(0,-.395,.381,.073),(0,-.435,.465,.049)],'bellyFur',14,2)
for i in range(34):
 x=rng.uniform(-.076,.076);z=rng.uniform(.313,.494);y=-.431+abs(x)*.56
 tuft((x,y+.019,z),(x*1.16,y,z-.049),(x*1.19,y+.023,z-.102),.022,'bellyFur')
group('FoxHead',(0,-.337,.501),'FoxNeck')
form([(-.609,.47,.021,.021),(-.546,.49,.04,.043),(-.469,.525,.079,.079),
 (-.398,.547,.119,.11),(-.354,.556,.106,.107),(-.291,.553,.065,.059)],'flameFur',25,3)
form([(-.613,.454,.018,.013),(-.549,.451,.047,.022),(-.49,.46,.075,.038),
 (-.421,.473,.114,.052),(-.355,.485,.095,.041)],'bellyFur')
nug((0,-.608,.477),(.028,.02,.019),'pads',n=16)
for side,label in [(-1,'L'),(1,'R')]:
 group('FoxHead')
 d=side
 eye(.074,-.484,.543,.016,d,True)
 nug((d*.084,-.475,.568),(.031,.019,.009),'chestFur',(.12,-d*.42,d*.58))
 cord([(.023*d,-.599,.462),(.045*d,-.552,.465),(.068*d,-.504,.472)],.002,'pads')
 for j in range(15):
  z=.451+rng.random()*.07;y=-.48+rng.random()*.104
  tuft((.061*d,y,z),(.111*d,y+.013,z-.008),((.136+rng.random()*.019)*d,y+.057,z-.017),.018,'bellyFur')
 for j in range(4):
  cord([(.045*d,-.556,.466+j*.004),(.095*d,-.543,.452+j*.008),(.145*d,-.521+j*.009,.45+j*.009)],.00065,'whiskers',4)
 group('FoxEar'+label,(d*.082,-.376,.607),'FoxHead')
 stroke([(d*.067,-.377,.581,.056),(d*.091,-.357,.653,.064),(d*.116,-.341,.735,.029),
  (d*.13,-.335,.778,.004)],'blackFur',16,3,(0,1,0),.51)
 stroke([(d*.068,-.402,.606,.045),(d*.091,-.391,.646,.047),(d*.122,-.353,.754,.004)],'earFur',13,3,(0,1,0),.44)
 stroke([(d*.076,-.423,.603,.031),(d*.099,-.41,.654,.023),(d*.108,-.399,.674,.005)],'bellyFur',10,2,(0,1,0),.31)
 for front in [True,False]:
  top=('Fore' if front else 'Rear')+label
  x=d*.073;y=-.203 if front else .205
  knee=y+(.015 if front else .052)
  group('Fox'+top,(x,y,.366),'Fox')
  stroke([(x,y,.435,.044,.065),(x,y,.338,.063,.081),
    (x,y+(.012 if front else -.043),.223,.044,.051),(x,knee,.157,.024,.031)],'foxFur',14,3)
  group('FoxKnee'+top,(x,knee,.178),'Fox'+top)
  stroke([(x,knee,.203,.031),(x,knee,.165,.033),(x,y+.015,.081,.019),(x,y,.036,.022)],'blackFur',12,3)
  nug((x,y-.018,.029),(.033,.053,.026),'blackFur')
  for j in [-1,0,1]:nug((x+j*.017,y-.059,.018),(.013,.019,.016),'sableFur',n=8)
group('FoxTail',(0,.245,.401),'Fox')
stroke([(0,.25,.402,.047),(0,.349,.366,.066),(0,.465,.259,.099),(0,.638,.187,.089),(0,.749,.186,.054)],'foxFur',18,3)
stroke([(0,.655,.188,.081),(0,.723,.181,.078),(0,.798,.209,.041),(0,.859,.252,.003)],'bellyFur',16,3)
for j in range(75):
 a=j*2.4;y=.35+rng.random()*.346;z=.302+.1*math.cos((y-.253)*7.55)
 x=.074*cos(a);z+=.066*sin(a)
 tuft((x*.78,y,z),(x,y+.069,z-.041),(x*1.18,y+.123,z-.049),.022,
  'bellyFur' if y>.604 else ('flameFur' if j%3 else 'foxFur'))

# A cottontail. The hocks fold under the rump when the ears rise.
group('Hare')
form([(-.19,.184,.054,.059),(-.095,.186,.107,.112),(.054,.19,.125,.138),(.149,.183,.115,.128),(.211,.177,.031,.057)],'hareFur',22,3)
nug((0,-.117,.152),(.089,.092,.125),'hareBib',(.23,0,0),17)
group('HareTail',(0,.18,.181),'Hare')
nug((0,.215,.178),(.058,.054,.059),'bellyFur')
group('HareNeck',(0,-.096,.213),'Hare')
nug((0,-.134,.24),(.083,.08,.097),'hareFur')
group('HareHead',(0,-.145,.262),'HareNeck')
form([(-.302,.246,.019,.014),(-.262,.262,.054,.054),(-.202,.283,.088,.077),(-.165,.28,.077,.075),(-.117,.266,.038,.031)],'hareFur',21,3)
nug((0,-.3,.25),(.013,.009,.009),'earFur')
for side,label in [(-1,'L'),(1,'R')]:
 group('HareHead')
 d=side
 nug((d*.027,-.272,.235),(.032,.03,.025),'bellyFur')
 nug((d*.074,-.237,.292),(.013,.031,.022),'hareBib',(0,0,-d*.48))
 eye(.076,-.237,.289,.014,d)
 for i in range(6):
  cord([(.037*d,-.287,.239+i*.0017),(.086*d,-.292,.239+i*.002),(.12*d,-.268+i*.005,.228+i*.004)],.00048,'whiskers',4)
 group('HareEar'+label,(d*.04,-.159,.316),'HareHead')
 a=[(.034,-.167,.313,.02),(.048,-.143,.36,.028),(.074,-.117,.46,.034),(.087,-.113,.514,.018),(.091,-.114,.525,.003)]
 stroke([(x*d,y,z,v) for x,y,z,v in a],'hareMask',16,3,(0,1,0),.61)
 stroke([(x*d,y-v*.52,z,v*.81) for x,y,z,v in a[:-1]],'hareBib',12,3,(0,1,0),.35)
 stroke([(x*d,y-v*.74,z,v*.54) for x,y,z,v in a[1:-1]],'earFur',12,3,(0,1,0),.39)
 group('HareFore'+label,(d*.043,-.118,.177),'Hare')
 x=d*.043
 stroke([(x,-.115,.198,.033),(x,-.131,.125,.028),(x,-.166,.042,.018)],'hareFur',12)
 nug((x,-.184,.024),(.024,.047,.021),'hareBib')
 group('HareRear'+label,(d*.071,.131,.166),'Hare')
 x=d*.076
 nug((x,.109,.119),(.069,.092,.097),'hareFur',(-.49,0,0),15)
 stroke([(x,.056,.102,.052),(x,.145,.064,.039),(x,.185,.035,.026)],'hareMask',12)
 nug((x,.104,.026),(.039,.112,.026),'hareBib')

# Mallard with iridescent head, cobalt speculum, two curled tail feathers.
group('Drake')
form([(-.198,.067,.064,.066),(-.153,.068,.116,.098),
 (-.012,.06,.145,.113),(.148,.072,.126,.098),(.244,.102,.087,.061),(.302,.122,.026,.012)],'feather',22)
form([(-.298,.087,.008,.015),(-.277,.085,.074,.075),(-.217,.078,.124,.115),(-.139,.079,.129,.106),(-.081,.081,.104,.075)],'ruff',22,3)
group('DrakeTail',(0,.184,.116),'Drake')
for i in range(-4,5):
 nug((.015*i,.277,.128),(.02,.096,.01),'quill',(.22,0,-i*.049))
for i in [-1,1]:
 cord([(.018*i,.238,.171),(.021*i,.272,.214),(.016*i,.243,.223),(.015*i,.242,.217)],.0042,'drakeTop',6,3)
group('DrakeNeck',(0,-.171,.132),'Drake')
stroke([(0,-.177,.128,.084),(0,-.215,.211,.056),(0,-.224,.273,.051)],'drake',18,3)
stroke([(0,-.213,.189,.067),(0,-.215,.204,.063)],'bellyFur',18,2)
group('DrakeHead',(0,-.232,.26),'DrakeNeck')
nug((0,-.237,.275),(.072,.092,.081),'drake',(0,0,0),20,12)
form([(-.431,.244,.013,.005),(-.403,.245,.043,.013),(-.34,.25,.032,.015),(-.302,.271,.04,.029)],'bill',16)
nug((0,-.426,.246),(.014,.01,.006),'quill')
for d,label in [(-1,'L'),(1,'R')]:
 group('DrakeHead')
 eye(.059,-.281,.292,.011,d)
 nug((.017*d,-.358,.264),(.003,.009,.002),'quill')
 group('DrakeWing'+label,(d*.087,-.128,.101),'Drake')
 for i in range(8):
  y=-.095+i*.039
  nug(((.094+.016*sin(i*.5))*d,y,.124+i*.003),(.038,.097,.029),'wing' if i<6 else 'quill',(.25,0,d*.086))
 for j in range(3):
  nug((d*.137,.033+j*.036,.101),(.008,.039,.019),['bellyFur','cobalt','cobalt'][j],(.15,0,d*.1))
 for j in range(10):
  cord([(d*.108,-.132+j*.024,.143),(d*.141,-.115+j*.024,.132),(d*.146,-.091+j*.024,.128)],.0025,'hareBib',5)
 group('DrakeFoot'+label,(d*.06,.039,-.005),'Drake')
 nug((d*.061,.077,-.05),(.025,.063,.007),'bill',(-.245,0,0))

def tint(group,material):
 # Soft countershading with darker guard hairs down the back.
 if material in ('fawnFur','foxFur','hareFur'):
  def shade(x,y,z):
   grain=.955+.041*sin(x*88+z*11)*cos(y*154+z*41)
   f=.72+min(.19,max(0,z*.46))
   if group=='Fawn':
    f=.694+.3*bell(z,.565,.15)
    return (grain*f,grain*f*(.76+.21*bell(z,.416,.13)),grain*f*.73)
   if group=='Fox':
    return (grain*(.86+.135*bell(z,.33,.138)),grain*(.68+.27*bell(z,.34,.068)),grain*.622)
   return (grain*f,grain*f,grain*f)
  return shade
finish('wildlife',tint)
for root,x in [('Fawn',-1.42),('Fox',-.47),('Hare',.36),('Drake',1.14)]:
 bpy.data.objects[root].location.x=x
bpy.ops.wm.save_as_mainfile(filepath=str(ART/'wildlife.blend'),compress=True)

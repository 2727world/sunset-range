from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from forge import *
# 14 x 9.6 m diner. Public door facing the road, rear kitchen entrance on the east wall.
group('Diner')
box((0,0,-.08),(15.4,11,.43),'dirty_concrete',b=.06)
box((0,-5.72,.038),(4.9,.65,.12),'dirty_concrete',b=.035)
for x in range(-14,14):
 for y in range(-9,10):
  box((x*.5+.25,y*.5,.139),(.495,.495,.018),'whiteTile' if (x+y)%2==0 else 'darkTile')
box((0,4.77,1.85),(14.1,.14,3.55),'red_brick')
box((0,4.66,1.23),(13.91,.085,2.21),'whiteTile')
for i in range(44):
 x=-6.9+i*.32
 box((x,4.612,1.23),(.007,.003,2.21),'galvanized')
for j in range(8):box((0,4.608,.21+j*.288),(13.95,.006,.006),'galvanized')
# glass storefront with mullions, weather sill, pinstriped panels
def storefront(center,L,side):
 cx,cy=center
 def panel(u,h,w,d,r,m,v=0,b=0):
  c=(cx+v if side else cx+u,cy+u if side else cy+v,h)
  box(c,(d,w,r) if side else (w,d,r),m,b=b)
 panel(0,.6,L,.22,.95,'garnet')
 panel(0,3.32,L,.21,.56,'cream')
 panel(0,.59,L,.232,.65,'petrol')
 panel(0,.57,L,.245,.041,'brass')
 for h in [.19,.92,1.06,2.97,3.45]:panel(0,h,L,.256,.055,'chrome',b=.012)
 panel(0,1.08,L,.344,.08,'wood_table',b=.012)
 panel(0,2.05,L,.02,1.87,'glass')
 panel(0,2.59,L,.105,.045,'steel')
 n=round(L/1.5)
 for j in range(n+1):
  u=(j/n-.5)*L;panel(u,2.02,.073,.125,2.03,'steel')
  panel(u,2.02,.024,.14,2.03,'paint')
 for u in (-L*.5,L*.5):
  panel(u,1.82,.15,.27,3.39,'crimson')
  panel(u,1.82,.047,.287,3.39,'chrome')
for sign in (-1,1):storefront((sign*4.04,-4.78),5.84,False)
storefront((-6.96,-1.6),6.32,True)
storefront((6.96,-1.6),6.32,True)
box((-6.96,3.17,1.81),(.22,3.27,3.4),'red_brick')
box((6.96,3.96,1.81),(.22,1.68,3.4),'red_brick')
box((6.96,2.3,3.04),(.22,1.64,.97),'wood_plank_wall')
box((0,-4.78,3.19),(2.18,.3,.88),'crimson')
box((0,-4.78,2.8),(2.26,.36,.08),'chrome')
txt((0,-4.945,3.13),'WELCOME',1.68,'bulb',font='bevan',height=.255)
box((0,-4.46,.149),(2.2,.93,.022),'rubber')
for j in range(14):box((0,-4.82+j*.054,.162),(2.1,.018,.006),'iron')
for sg in [-1,1]:
 for u in range(4):
  box((sg*(1.172+u*.017),-4.94,1.64),(.011,.018,2.81),'brass')
 for y in (-4.78,1.59,4.78):
  box((sg*6.97,y,1.86),(.32,.31,3.48),'petrol',b=.035)
  for z in [.26,1.0,2.95]:box((sg*6.97,y,z),(.36,.36,.071),'brass',b=.01)
group('Roof')
box((0,0,3.58),(14.7,10.05,.22),'worn_planks')
box((0,0,3.78),(15,10.28,.28),'crimson',b=.09)
box((0,0,3.97),(14.82,10.1,.11),'chrome',b=.035)
for z in (3.685,3.85):box((0,0,z),(15.04,10.32,.036),'neon',b=.017)
for j in range(18):
 x=-6.8+j*.8
 box((x,0,3.434),(.08,9.62,.076),'wood_plank_wall')
for x in [-2.4,2.4]:
 box((x,2.7,4.34),(1.55,1.7,.59),'zinc',b=.06)
 for i in range(9):box((x,1.84,4.1+i*.047),(1.43,.035,.021),'steel')
 cylinder((x,2.7,4.66),.6,.064,'cast',24)
 for i in range(11):box((x,2.7,4.71),(1.17,.012,.014),'zinc',pi*i/11)
# Roadside striped awning with inset stitch and chrome hangers.
for i in range(30):
 x=(i-14.5)*.49;col='cream' if i%2 else 'signal'
 box((x,-5.338,3.154),(.49,1.223,.043),col,(.31,0,0))
 box((x,-5.908,2.868),(.49,.055,.247),col)
 ell((x,-5.909,2.747),(.245,.03,.098),col,n=10,k=5)
for x in [-7.26,-3.72,-1.22,1.22,3.72,7.26]:
 pipe((x,-4.87,2.33),(x,-5.86,2.9),.022,'steel')
pipe((-7.38,-5.91,2.99),(7.38,-5.91,2.99),.035,'chrome')
# Paired roof sign with molded metal and inlaid letters.
group('Sign')
for x in [-4,-2,0,2,4]:
 box((x,-3.9,4.57),(.096,.09,1.07),'iron')
 beam((x,-2.47,4),(x,-3.9,5.36),.085,.08,'iron')
box((0,-3.98,4.94),(10.71,.26,1.63),'petrol',b=.118)
for x in [-1,1]:
 for z in (4.35,4.52,4.69,5.06,5.23,5.4):
  box((x*5.5,-4,z),(.84,.13,.085),'brass',b=.031)
for z in [4.18,5.69]:
 box((0,-4.12,z),(10.37,.045,.053),'chrome')
 box((0,-4.145,z),(10.21,.03,.017),'lamp')
txt((0,-4.155,5.064),'SUNSET   RANGE',9.81,'neonbase',.055,.009,font='bevan',height=.775)
txt((0,-4.225,5.071),'SUNSET   RANGE',9.81,'bulb',.016,.002,font='bevan',height=.773)
txt((0,-4.187,4.45),'B U R G E R S      &      G R I L L',5.62,'neon',font='anton',height=.27)
for sg in (-1,1):
 for i in range(3):box((sg*3.95,-4.18,4.382+i*.062),(1.75-abs(i-1)*.35,.04,.022),'aqua')
# Chrome and walnut counter, glass display ledge.
group('Counter')
box((0,1.12,.621),(9.55,.97,.94),'petrol',b=.055)
for i in range(31):
 box((.305*(i-15),.622,.637),(.28,.022,.831),'wood_plank_wall',b=.01)
for z in [.22,.35,1.015,1.09]:
 box((0,.595,z),(9.55,.058,.046),'chrome',b=.013)
for x in [-4.68,-3.2,-1.6,0,1.6,3.2,4.68]:box((x,.589,.625),(.049,.047,.803),'brass')
box((0,1.075,1.15),(9.96,1.29,.135),'wood_table',b=.045)
box((0,1.075,1.122),(9.985,1.312,.043),'chrome',b=.018)
box((0,.418,1.08),(9.76,.022,.025),'lamp')
pipe((-4.58,.36,.365),(4.58,.36,.365),.037,'brass')
for x in [-4.56,-2.2,0,2.2,4.56]:pipe((x,.361,.365),(x,.59,.24),.028,'brass')
def stool(x,y):
 cylinder((x,y,.177),.225,.058,'zinc',24)
 cylinder((x,y,.295),.164,.194,'chrome',24,top=.056)
 cylinder((x,y,.534),.053,.51,'chrome')
 tire((x,y,.434),.172,.019,'chrome')
 cylinder((x,y,.793),.208,.07,'chrome',24)
 cylinder((x,y,.87),.239,.118,'leather_red_02',28)
 ell((x,y,.916),(.237,.237,.045),'leather_red_02',n=24,k=6)
 for z in [.818,.91]:tire((x,y,z),.232,.009,'cream')
for x in [-3.09,-2.17,2.17,3.09]:stool(x,-.09)
def bottle(x,y,z,col):
 rings([(0,.044,.044),(.02,.052,.052),(.21,.05,.05),(.255,.03,.03)],col,14,True,c=(x,y,z))
 cylinder((x,y,z+.264),.033,.026,'cream')
 cylinder((x,y,z+.308),.025,.07,col,12,top=.006)
def settable(x,y,z):
 box((x,y,z+.014),(.48,.228,.024),'steel',b=.01)
 for side in [-1,1]:bottle(x+side*.066,y,z+.023,'signal' if side<0 else 'mustard')
 for side in [-1,1]:
  a=x+side*.17
  cylinder((a,y,z+.086),.032,.13,'mug' if side>0 else 'iron',10)
  cylinder((a,y,z+.166),.033,.034,'chrome',10)
def coffee(x,y,z):
 cylinder((x,y,z+.015),.104,.023,'mug')
 cylinder((x,y,z+.088),.053,.13,'mug',16,top=.067)
 cylinder((x,y,z+.155),.06,.004,'coffee')
 tire((x+.069,y,z+.085),.034,.01,'mug',(pi/2,0,0),12,6)
for x in [-3.68,-2.24,2.24,3.68]:settable(x,1.29,1.218)
box((-.78,.976,1.28),(.5,.448,.127),'iron',b=.023)
box((-.78,1.02,1.477),(.487,.094,.321),'coal',(.19,0,0),.017)
box((-.78,.967,1.477),(.438,.005,.247),'ink',(.19,0,0))
txt((-.78,.953,1.49),'$ 0.00',.333,'display',.002,0,(pi/2+.19,0,0),font='anton',height=.093)
for x in [-.11,.73]:
 box((x,.818,1.235),(.43,.395,.036),'cast',b=.015)
 box((x,.818,1.257),(.399,.37,.012),'ivory')
for x in (-4.398,4.398):coffee(x,1.075,1.218)
# Ring bell
cylinder((.33,.81,1.244),.119,.052,'ink',20)
ell((.33,.81,1.287),(.105,.105,.067),'brass',n=22)
pipe((.33,.81,1.334),(.33,.81,1.392),.013,'chrome')
cylinder((.33,.81,1.392),.036,.013,'chrome')
# Booth seating
group('Booths')
for sg in [-1,1]:
 for y in [-3.25]:
  x=sg*5.63
  for side in [-1,1]:
   yy=y+side*.738
   box((x,yy,.342),(2.01,.67,.396),'hickory',b=.047)
   box((x,yy,.552),(2.07,.72,.19),'leather_red_02',b=.082)
   box((x,yy,.522),(2.082,.732,.025),'ivory',b=.008)
   box((x,yy+side*.297,.923),(2.06,.2,.917),'leather_red_02',b=.082)
   for j in range(10):
    box((x+(j-4.5)*.198,yy+side*.178,1.021),(.196,.128,.643),'leather_red_02' if j not in (4,5) else 'cream',b=.045)
   box((x,yy+side*.281,1.382),(2.06,.241,.032),'chrome',b=.013)
  # Cantilever booth: the chrome pedestal and its bolted shoe sit by
  # the wall. Guests can slide in without passing through a floor post.
  leg=x+sg*.557
  cylinder((leg,y,.185),.224,.072,'iron',24)
  cylinder((leg,y,.223),.185,.035,'chrome',24,top=.114)
  cylinder((leg,y,.558),.087,.642,'chrome',24)
  for j in range(8):
   a=j*tau/8
   cylinder((leg+.199*cos(a),y+.199*sin(a),.224),.012,.01,'steel',6)
  cylinder((leg,y,.829),.103,.109,'zinc',24,top=.209)
  beam((leg,y,.5),(leg-sg*.285,y,.861),.074,.083,'steel')
  box((x,y,.87),(1.82,.16,.026),'iron',b=.008)
  box((x,y,.932),(1.9,.81,.098),'wood_table',b=.04)
  box((x,y,.918),(1.912,.821,.04),'chrome',b=.015)
  settable(x+sg*.673,y,.981)
  # Thin, laminated lunch cards at the aisle end; the china belongs
  # to the diners, so the bare table has no abandoned coffee mugs.
  bx=x-sg*.704
  for off in [-1,1]:
   by=y+off*.183
   box((bx,by,.9826),(.32,.277,.0026),'cream',b=.001)
   for j in [-1,1]:
    box((bx+j*.144,by,.9842),(.005,.262,.0005),'crimson')
   box((bx,by+off*.086,.9844),(.247,.046,.0005),'petrol')
   txt((bx,by+off*.086,.9849),'SUNSET',.185,'ivory',.0002,0,(0,0,0 if off==1 else pi),font='bevan',height=.026)
   for j in range(5):
    box((bx-.036*sg,by+off*(.032-.029*j),.9846),(.162-.011*(j%3),.005,.001),'tobacco')
    box((bx+.086*sg,by+off*(.032-.029*j),.9846),(.032,.005,.001),'brass')
  for off in [-1,1]:
   box((x,y+off*.405,.943),(1.811,.007,.009),'brass',b=.002)
   for j in range(5):
    ell((x+(j-2)*.416,y+off*.411,.916),(.008,.005,.008),'brass',n=7,k=4)
# Hanging enamel shades, detailed vents and deco menu
group('Fixtures')
for x,y in [(-5.63,-3.25),(5.63,-3.25),(-5.83,.52),(5.83,.52)]+[(x,.85) for x in [-3.7,-1.85,0,1.85,3.7]]:
 pipe((x,y,2.7),(x,y,3.54),.013,'rubber')
 cylinder((x,y,2.712),.058,.13,'brass')
 rings([(2.478,.283,.283),(2.53,.263,.263),(2.58,.17,.17),(2.71,.08,.08)],'crimson',24,c=(x,y,0))
 tire((x,y,2.483),.279,.016,'brass')
 cylinder((x,y,2.471),.27,.018,'bulb',24)
 ell((x,y,2.482),(.096,.096,.091),'bulb')
for x in (-3.6,.0,3.6):
 box((x,3.093,3.367),(2.35,.42,.073),'steel',b=.023)
 for y in [3,3.19]:box((x,y,3.324),(2.23,.113,.037),'tube')
for x in [-2.05,2.05]:
 box((x,1.57,2.952),(3.31,.114,.918),'wood_table',b=.027)
 box((x,1.502,2.952),(3.196,.022,.81),'ink')
 for i in [-1,1]:pipe((x+1.36*i,1.57,3.35),(x+1.36*i,1.57,3.52),.02,'iron')
 txt((x,1.481,3.153),'FROM THE RANCH' if x<0 else 'ON THE SIDE',2.37,'honey',font='bevan',height=.158)
 txt((x,1.481,2.923),'HOUSE   /   SMASH   /   CHAR' if x<0 else 'FRIES    /    ONION RINGS',2.52,'ivory',font='anton',height=.134)
 txt((x,1.481,2.712),'GROUND FRESH DAILY' if x<0 else 'COLD SODA   +   LEMONADE',2.12,'cream',font='anton',height=.104)
# Two clear service aisles at the bar ends, marked with flush mosaic
# runners. Keep the entire entrance and the turning space at floor level.
group('ServiceAisles')
for sg in [-1,1]:
 x=sg*5.86
 for edge in [-1,1]:
  for offset,w,col in [(.608,.074,'petrol'),(.534,.021,'brass')]:
   box((x+edge*offset,.62,.1496),(w,3.54,.002),col)
  for j in range(9):
   box((x+edge*.445,-.914+.382*j,.1497),(.074,.074,.002),'garnet',pi/4)
 for y in [-1.15,2.39]:
  box((x,y,.1497),(1.29,.062,.002),'petrol')
 for z in [.192,.232]:
  box((sg*4.793,1.117,z),(.037,.906,.024),'brass')
 # Enamel side caps and an illuminated staff exit over the actual opening.
 box((sg*4.791,1.117,.669),(.061,.885,.752),'garnet',b=.028)
 for j in [-1,0,1]:
  box((sg*4.826,1.117,.691+j*.059),(.01,.61-.16*abs(j),.022),'brass')
box((6.811,2.372,2.863),(.097,1.04,.39),'chrome',b=.042)
box((6.755,2.372,2.863),(.037,.983,.342),'petrol',b=.019)
txt((6.723,2.372,2.862),'EXIT',.649,'bulb',.007,.002,(pi/2,0,-pi/2),font='anton',height=.216)
box((6.88,2.38,.15),(1.14,1.324,.01),'rubber')
for i in range(14):box((6.382+.077*i,2.38,.156),(.016,1.254,.003),'zinc')
group('Kitchen')
# Refrigerator, induction griddle and exhaust.
for x in [-5.91,-4.47]:
 box((x,4.012,1.39),(1.39,1.04,2.48),'zinc',b=.051)
 for i in [-1,1]:
  box((x+i*.339,3.467,1.442),(.665,.121,2.034),'steel',b=.035)
  box((x+i*.339,3.4,1.865),(.49,.034,.109),'ink',b=.01)
  box((x+i*.339,3.374,1.865),(.228,.016,.044),'display')
  pipe((x+i*.133,3.323,.975),(x+i*.133,3.323,1.604),.027,'chrome')
  for z in [.977,1.604]:pipe((x+i*.133,3.323,z),(x+i*.133,3.414,z),.029,'chrome')
 for z in [.224,.293,.363]:box((x,3.466,z),(1.227,.031,.038),'cast')
for idx in range(6):
 x=(idx-1.95)*1.54
 box((x,4.032,.62),(1.521,1.012,.923),'zinc',b=.023)
 box((x,4.014,1.103),(1.54,1.108,.093),'steel',b=.019)
 for sig in [-1,1]:
  box((x+sig*.375,3.497,.562),(.722,.063,.696),'steel',b=.017)
  box((x+sig*.375,3.424,.8),(.516,.056,.035),'chrome',b=.012)
 if idx in (1,2,3):
  box((x,3.98,1.182),(1.532,.965,.077),'cast')
  if idx==3:
   for j in range(21):box((x+(j-10)*.066,3.981,1.222),(.028,.89,.016),'iron')
  for f in [-.57,-.19,.19,.57]:
   pipe((x+f,3.501,1.02),(x+f,3.391,1.02),.064,'rubber',16)
   box((x+f,3.382,1.02),(.023,.023,.05),'cream')
   ell((x+f-.11,3.462,1.015),(.023,.022,.023),'ruby',n=8,k=6)
  box((x,4.5,1.852),(1.578,.127,1.27),'metal_plate')
  box((x,4.029,2.634),(1.524,1.16,.253),'steel')
  box((x,4.174,2.907),(1.513,.977,.437),'zinc',(-.268,0,0))
  box((x,4.26,3.231),(.741,.59,.475),'metal_plate')
  for j in range(13):
   box((x-.65+.108*j,3.427,2.61),(.061,.008,.11),'cast')
  box((x,3.593,2.49),(1.35,.09,.014),'tube')
 elif idx==4:
  box((x,4,1.129),(.91,.718,.145),'whiteTile',b=.049)
  box((x,4,1.202),(.8,.635,.012),'iron')
  cable([(x,4.39,1.2),(x,4.39,1.58),(x,4.319,1.67),(x,4.085,1.67),(x,4.085,1.557)],.032,'chrome',12)
 else:
  for z in (1.903,2.61):
   box((x,4.349,z),(1.515,.483,.075),'steel',b=.018)
   for i in range(4):
    for j in range(3+i):
     cylinder((x+(i-1.5)*.35,4.309,z+.068+.032*j),.15,.025,'mug',18)
  if idx==0:
   box((x,4.16,1.422),(.57,.59,.459),'steel',b=.046)
   pipe((x,4.013,1.511),(x,3.602,1.511),.097,'chrome',24)
   pipe((x,3.602,1.511),(x,3.589,1.511),.079,'iron',18)
   cylinder((x,3.875,1.81),.068,.336,'steel')
   cylinder((x,3.874,1.97),.233,.116,'steel',16,top=.33)
  else:
   for u in range(6):bottle(x+(u-2.5)*.138,4.08,1.153,['cherry','cream','mustard'][u%3])
# roadside freestanding sign, turn it 17 degrees toward arriving cars
group('RoadSign',(-8.6,-10,0))
sx=-8.6;sy=-10
for sign in [-1,1]:
 x=sx+sign*.515
 cylinder((x,sy,2.56),.103,5.12,'signal')
 cylinder((x,sy,.47),.168,.884,'chrome')
 cylinder((x,sy,.134),.33,.265,'dirty_concrete')
 for i in range(4):cylinder((x,sy,1.75+i*.335),.108,.056,'ivory')
for i in range(2):
 y=sy+(-1 if i==0 else 1)*.11
 cylinder((sx,y,4.841),1.286,.223,'crimson',56,(pi/2,0,0))
tire((sx,sy-.244,4.841),1.211,.035,'bulb',(pi/2,0,0),54)
tire((sx,sy-.244,4.841),1.114,.023,'neon',(pi/2,0,0),54)
txt((sx,sy-.25,5.142),'OPEN',1.704,'bulb',.015,.002,font='anton',height=.54)
txt((sx,sy-.25,4.51),'17   -   23',1.597,'ivory',.015,.002,font='bevan',height=.27)
box((sx,sy,3.474),(3.535,.476,.658),'petrol',b=.109)
box((sx,sy-.245,3.479),(3.377,.02,.531),'cream')
txt((sx,sy-.274,3.48),'HAMBURGERS',3.14,'crimson',.012,.001,font='anton',height=.401)
for x in [-1.3,1.3]:
 for z in [3.98,4.19,4.4]:
  box((x+sx,sy,z),(.72,.1,.057),'brass')
for z in [3.014,2.826]:box((sx+.25,sy,z),(2.58,.134,.057),'neon')
for off in [-.344,.344]:pipe((sx+1.218,sy,2.91+off),(sx+1.78,sy,2.91),.051,'neon')
from storefront import entrance, front_details
entrance()
front_details()
finish('diner')

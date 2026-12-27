"""Moving doors and the coffee station inside the road diner (metres)."""
from forge import *

def entrance():
 # Both leaves have an independent, full-size hinge at the jamb.
 for side,s in [('L',-1),('R',1)]:
  hinge=1.062*s
  group('Door'+side,(hinge,-4.78,.155),'Diner')
  x=.533*s
  for edge in [s*.044,s*1.022]:
   box((edge,-4.78,1.472),(.078,.088,2.57),'petrol',b=.012)
   for y in [-4.732,-4.828]:box((edge,y,1.481),(.012,.01,2.532),'chrome')
  box((x,-4.78,1.792),(.927,.012,1.72),'glass')
  for z,h in [(2.705,.111),(.976,.087),(.246,.121)]:
   box((x,-4.78,z),(.978,.087,h),'petrol',b=.008)
   for y in [-4.733,-4.827]:
    box((x,y,z),(.908,.012,.022),'brass')
  box((x,-4.78,.622),(.92,.054,.658),'crimson',b=.014)
  for y in [-4.749,-4.811]:
   box((x,y,.55),(.842,.021,.431),'petrol',b=.014)
   for z in [.347,.716,.748,.893]:box((x,y,z),(.845,.026,.012),'chrome')
  for z in [.43,1.47,2.46]:
   cylinder((hinge,-4.78,z),.022,.145,'brass',10)
  for sign in [-1,1]:
   y=-4.78+sign*.13
   cable([(s*.166,-4.78,1.02),(s*.166,y,1.02),(s*.166,y,1.53),(s*.166,-4.78,1.53)],.019,'chrome',12)
   for h in [1.02,1.53]:ell((s*.166,y,h),(.023,.023,.023),'brass',n=8,k=5)
   box((x,-4.78+sign*.009,1.235),(.913,.004,.034),'paint')
   box((x,-4.78+sign*.009,1.286),(.913,.004,.017),'paint')
 group('FrontTrim',(0,0,0),'Diner')
 for s in [-1,1]:
  # Louvered blinds, trim and pull cords, above clear sight lines.
  for i in range(6):
   box((4.042*s,-4.664,2.972-i*.053),(5.683,.091,.014),'cream',(.268,0,0))
  for u in [1.56,2.91,4.34,5.76,6.51]:
   box((s*u,-4.615,2.847),(.017,.012,.319),'almond')
  for z in [2.656,3.011]:
   box((4.042*s,-4.647,z),(5.684,.091,.043),'oak_wood_planks',b=.006)
  x=1.328*s
  pipe((x,-4.59,2.643),(x,-4.59,2.146),.003,'coffee',5)
  ell((x,-4.59,2.133),(.015,.015,.041),'brass',n=8,k=5)
 # The shop bell moves with the door.
 group('Chime',(-.788,-4.646,2.736),'DoorL')
 pipe((-.788,-4.646,2.736),(-.788,-4.646,2.607),.006,'copper')
 rings([(2.534,.057,.057),(2.55,.048,.048),(2.595,.034,.034),(2.622,.018,.018)],'brass',14,c=(-.788,-4.646,0))
 ell((-.788,-4.646,2.528),(.018,.018,.018),'brass',n=8,k=6)

def front_details():
 group('CoffeeStation',(0,0,0),'Diner')
 x=-2.614
 # A two-sided light box, not back-to-front lettering on the glass.
 for sign in (-1,1):
  pipe((x+sign*.663,-4.37,2.482),(x+sign*.663,-4.37,3.448),.011,'brass')
 box((x,-4.37,2.253),(1.95,.148,.5),'garnet',b=.084)
 for s in [-1,1]:
  z=2.253;y=-4.37+s*.082
  box((x,y,z),(1.893,.035,.445),'brass',b=.077)
  box((x,y+s*.016,z),(1.856,.04,.412),'neonbase',b=.072)
  txt((x,y+s*.045,z+.014),'COFFEE',1.213,'bulb',.006,.001,(pi/2,0,pi if s==1 else 0),font='bevan',height=.25)
  for sg in (-1,1):
   for i in range(3):box((x+.737*sg,y+s*.042,z+(i-1)*.048),(.145-.027*abs(i-1),.007,.016),'neon')
 # Enamel coffee bar. Chrome corners, finned cabinet, two glass carafes.
 box((x,-4.22,.618),(2.127,.695,.896),'crimson',b=.066)
 box((x,-4.22,.206),(2.162,.728,.084),'chrome',b=.024)
 for i in range(28):box((x+(i-13.5)*.072,-3.873,.595),(.024,.023,.639),'garnet',b=.007)
 box((x,-4.22,1.05),(2.215,.794,.084),'chrome',b=.027)
 box((x,-4.22,1.087),(2.208,.787,.04),'wood_table',b=.012)
 for s in [-1,1]:
  box((x+.992*s,-3.852,.595),(.033,.036,.639),'chrome',b=.01)
 box((x,-4.21,1.143),(.885,.478,.067),'steel',b=.013)
 box((x,-4.385,1.424),(.831,.132,.52),'cast',b=.013)
 box((x,-4.22,1.71),(.887,.488,.2),'chrome',b=.027)
 box((x,-3.965,1.72),(.807,.022,.123),'ink',b=.016)
 for j in range(5):
  box((x+(j-2)*.115,-3.951,1.719),(.074,.011,.047),'ruby' if j==2 else 'paint',b=.007)
 for sg in [-1,1]:
  a=x+.191*sg
  cylinder((a,-4.164,1.182),.162,.026,'iron',18)
  rings([(1.19,.085,.085),(1.205,.124,.124),(1.265,.135,.135),(1.356,.132,.132),
    (1.413,.087,.087),(1.434,.079,.079)],'coffee',18,c=(a,-4.164,0))
  for z,r in [(1.26,.136),(1.362,.132),(1.411,.091)]:
   tire((a,-4.164,z),r,.006,'chrome',n=16,k=4)
  c='signal' if sg<0 else 'rubber'
  cylinder((a,-4.164,1.445),.099,.032,c,18)
  cylinder((a,-4.164,1.482),.034,.042,c)
  cylinder((a,-4.164,1.585),.078,.055,'iron')
  cable([(a+sg*.076,-4.164,1.44),(a+sg*.177,-4.164,1.433),
   (a+sg*.19,-4.164,1.286),(a+sg*.15,-4.164,1.262)],.017,c)
  # Sleeved paper cup stacks.
  for j in range(2):
   a=x+sg*(.576+j*.173)
   cylinder((a,-4.135,1.268),.058,.313,'ivory',16,top=.084)
   cylinder((a,-4.135,1.212),.069,.071,'petrol',16,top=.073)
   for i in range(5):tire((a,-4.135,1.324+i*.024),.078+i*.00165,.005,'mug',n=14,k=4)
 group('Counter')
 # Counter side of the cash register. Thermal paper, keypad and made-to-order slips.
 box((-.78,1.081,1.459),(.44,.077,.25),'cast',b=.019)
 box((-.78,1.13,1.474),(.397,.032,.193),'ink',b=.016)
 box((-.78,1.246,1.278),(.454,.319,.11),'iron',(-.142,0,0),.009)
 for i in range(7):
  for j in range(4):
   box((-.939+.0525*i,1.172+.058*j,1.349-.0084*j),(.043,.042,.014),
    ('signal' if j<2 else 'petrol') if i==6 else 'whiteTile' if i<4 else 'almond',(-.14,0,0),.004)
 for x in [-.11,.73]:
  box((x,.669,1.268),(.179,.036,.015),'chrome',b=.004)
  for j in range(6):box((x-.035,.735+.033*j,1.264),(.201,.005,.001),'canvas')
  for j in range(4):box((x+.109,.735+.033*j,1.264),(.042,.005,.001),'canvas')
  pipe((x-.181,.694,1.276),(x-.181,.963,1.276),.009,'honey')
  pipe((x-.181,.963,1.276),(x-.181,.987,1.276),.009,'hickory',tip=.001)

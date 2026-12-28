from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from forge import *
# Ranch buildings. Front of barn at (-22,7.2), home at (15,5), pasture gates at y=-7.4.
group('Barn')
x=-22;y=7.2
box((x,y+4.26,.012),(12.6,9,.235),'dirty_concrete',b=.045)
box((x,y+8.52,2.12),(12,.19,4.26),'crimson')
for sign in [-1,1]:
 box((x+sign*5.94,y+4.23,2.1),(.22,8.61,4.19),'crimson')
 box((x+sign*4.021,y,2.1),(3.96,.18,4.19),'crimson')
 for i in range(18):
  xx=x+sign*(2.04+i*.224)
  box((xx,y-.113,2.1),(.044,.067,4.2),'signal')
 for i in range(29):box((x+sign*6.061,y+i*.305,2.1),(.054,.044,4.2),'signal')
 for v in [6.022,2.029]:box((x+sign*v,y-.172,2.117),(.175,.18,4.22),'cream')
 # Sliding X-braced barn doors
 xx=x+sign*3.164
 box((xx,y-.343,1.856),(2.17,.113,3.45),'garnet')
 for j in [-1,1]:
  box((xx+j*.991,y-.43,1.89),(.11,.062,3.38),'cream')
  box((xx,y-.43,1.89+j*1.655),(2.09,.062,.11),'cream')
  beam((xx+j*.978,y-.425,.276),(xx-j*.978,y-.425,3.51),.11,.048,'cream')
  box((xx+j*.912,y-.367,3.676),(.055,.09,.21),'iron')
  pipe((xx+j*.912,y-.456,3.792),(xx+j*.912,y-.22,3.792),.089,'iron')
 pipe((xx+sign*.826,y-.508,1.71),(xx+sign*.826,y-.508,1.987),.024,'iron')
 box((x+4.97*sign,y-.193,2.538),(1.17,.16,1.21),'ivory')
 box((x+4.97*sign,y-.291,2.538),(1.024,.051,1.078),'ink')
 for j in [0,1]:
  box((x+4.97*sign,y-.338,2.538),(1.06 if j else .04,.056,.04 if j else 1.08),'paint')
 for j in range(3):
  yy=y+1.862+2.56*j
  box((x+sign*6.139,yy,2.4),(.11,1.771,1.38),'ivory')
  box((x+sign*6.201,yy,2.4),(.02,1.646,1.254),'ink')
  box((x+sign*6.242,yy,2.4),(.084,.055,1.32),'paint')
  box((x+sign*6.242,yy,2.4),(.084,1.66,.055),'paint')
 box((x+sign*6.143,y+4.25,.26),(.24,8.61,.168),'ivory')
 for i in range(6):
  yy=y+.1+i*1.647
  beam((x+sign*5.84,yy,4.03),(x,yy,6.72),.136,.198,'weathered_brown_planks')
  box((x+sign*5.7,yy,2.107),(.175,.195,4),'weathered_brown_planks')
 box((x+sign*3.14,y+4.29,5.545),(7.12,9.57,.163),'box_profile_metal_sheet',(0,sign*.421,0))
 for i in range(17):
  yy=y-.436+i*.587
  beam((x+sign*6.39,yy,4.171),(x,yy,7.005),.076,.043,'zinc')
 for yy in [y-.489,y+9]:
  beam((x+sign*6.387,yy,4.092),(x,yy,6.98),.187,.192,'cream')
 for yy in [y,y+8.52]:
  for i in range(28):
   u=.15+i*.215;h=(6.13-u)*.444
   box((x+sign*u,yy,4.12+h*.5),(.212,.181,h),'crimson')
box((x,y,3.919),(12.25,.36,.491),'crimson')
box((x,y-.207,4.149),(12.23,.211,.185),'cream')
box((x,y-.313,3.79),(8.88,.069,.058),'iron')
box((x,y-.166,5.197),(3.9,.154,1.48),'cream',b=.051)
box((x,y-.246,5.197),(3.747,.039,1.326),'petrol')
txt((x,y-.272,5.352),'SUNSET',3.434,'cream',font='bevan',height=.63)
txt((x,y-.272,4.828),'C A T T L E    C O.',2.741,'honey',font='anton',height=.24)
for j in range(3):
 xx=x+(j-1)*3.8
 pipe((xx,y-.11,4.182),(xx,y-.891,4.374),.033,'iron')
 cylinder((xx,y-.865,4.25),.256,.196,'iron',14,top=.056)
 cylinder((xx,y-.865,4.136),.19,.026,'bulb')
# The runtime inserts the working stalls, hay rack, compost, pump and
# water trough in both the walkable yard and the cleaning view.
box((x,y+8.536,5.386),(.184,.206,2.705),'crimson')
for i in range(7):
 xx=x+(i-3)*1.696
 box((xx,y+8.678,2.613),(1.425,.109,1.544),'cream')
 box((xx,y+8.739,2.613),(1.272,.025,1.399),'ink')
 for k in [0,1]:
  box((xx,y+8.769,2.613),(.044 if k else 1.367,.045,1.448 if k else .058),'paint')
# Silos and loading pipes
group('Silos')
for j in range(2):
 a,b=-31.08,9.63+4.62*j
 cylinder((a,b,3.773),1.866,7.125,'galvanized',44)
 cylinder((a,b,.24),1.984,.481,'dirty_concrete',32)
 for k in range(31):
  cylinder((a,b,.681+k*.216),1.883,.032,'zinc',36)
 cylinder((a,b,7.994),1.984,1.39,'steel',28,top=.281,s=False)
 cylinder((a,b,8.811),.304,.27,'iron')
 for u in [-.28,.28]:pipe((a+u,b-1.996,.41),(a+u,b-1.996,7.531),.02,'chrome')
 for k in range(24):pipe((a-.28,b-1.996,.54+k*.298),(a+.28,b-1.996,.54+k*.298),.019,'chrome')
 pipe((a+1.66,b-1.155,.23),(a+1.66,b-1.155,7.517),.097,'iron')
# Fences with human-scale breaks at gates
group('Fences')
def fence(x1,y1,x2,y2):
 n=math.ceil(math.hypot(x1-x2,y1-y2)/2.61);dx=(x2-x1)/n;dy=(y2-y1)/n
 for i in range(n+1):
  x=x1+i*dx;y=y1+i*dy;h=1.337+random.random()*.07
  box((x,y,h/2),(.173,.173,h),'weathered_brown_planks',b=.008)
  box((x,y,h),(.18,.18,.043),'zinc')
  if i<n:
   for z in [.39,.761,1.133]:
    box((x+dx/2,y+dy/2,z),(abs(dx)+.06,abs(dy)+.06,.136),'worn_planks')
    for s in [-1,1]:box((x,y+.09*s,z),(.031,.01,.031),'zinc')
for run in [(-34,-7.4,-28,-7.4),(-25,-7.4,-17,-7.4),(-14,-7.4,-9.8,-7.4),
 (-34,-7.4,-34,5.81),(-34,5.81,-24,5.81),(-20,5.81,-9.8,5.81),
 (-9.8,-7.4,-9.8,-1.91),(-9.8,.27,-9.8,5.81),(-22,-7.4,-22,-1.7),(-22,1.11,-22,5.81),
 (-42,18,31,18),(30,-13.5,30,18),(-38,-13.5,-38,18),(-38,-13.5,-30,-13.5),(-26,-13.5,-16,-13.5),
 (10,-13.5,20,-13.5),(23,-13.5,30,-13.5)]:
 fence(*run)
# Twin water troughs with galvanized lips, feed racks.
group('Troughs')
for x in [-26,-15]:
 for y in [3.756,-5.97]:
  # Real side walls and a rolled rim. The water and loose feed are drawn
  # at their current levels, not baked into the zinc shell.
  box((x,y,.112),(3.02,.803,.116),'zinc',b=.035)
  for side in [-1,1]:
   box((x,y+side*.388,.405),(2.97,.049,.571),'galvanized',b=.016)
   box((x+side*1.476,y,.405),(.064,.814,.572),'zinc',b=.014)
   box((x,y+side*.392,.681),(3.093,.088,.076),'chrome',b=.034)
   box((x+side*1.504,y,.681),(.084,.761,.076),'chrome',b=.032)
   for z in [.183,.528]:
    box((x,y+side*.415,z),(2.984,.018,.038),'steel',b=.009)
   for j in [-1.425,-.716,0,.716,1.425]:
    box((x+j,y+side*.419,.398),(.053,.028,.525),'zinc',b=.009)
    for z in [.163,.617]:
     pipe((x+j,y+side*.423,z),(x+j,y+side*.446,z),.021,'steel',6)
  for j in [-1.31,-.425,.425,1.31]:
   box((x+j,y,.052),(.173,.892,.097),'iron',b=.021)
  if y>0:
   pipe((x+1.149,y-.232,.15),(x+1.149,y-.232,.76),.045,'galvanized',14)
   pipe((x+1.149,y-.232,.721),(x+1.149,y+.096,.721),.042,'chrome',14)
   pipe((x+1.149,y+.096,.751),(x+1.149,y+.096,.667),.041,'brass')
   pipe((x+1.149,y-.235,.749),(x+1.149,y-.235,.849),.017,'brass')
   tire((x+1.149,y-.235,.858),.088,.012,'cherry',0,16,6)
   for j in range(3):box((x+1.149,y-.235,.857),(.018,.162,.016),'cherry',j*tau/6)
# Windmill tower
group('Mill')
wx=-11.72;wy=9.12
for a in [-1,1]:
 for b in [-1,1]:
  beam((wx+a*1.41,wy+b*1.41,.08),(wx+a*.241,wy+b*.241,9.16),.139,.132,'zinc')
  cylinder((wx+a*1.41,wy+b*1.41,.27),.234,.51,'dirty_concrete')
  for i in range(5):
   w=1.41-i*.225;u=w-.225
   pipe((wx+a*w,wy+b*w,i*1.755),(wx-a*u,wy+b*u,(i+1)*1.755),.045,'iron')
   pipe((wx+a*w,wy+b*w,i*1.755),(wx+a*u,wy-b*u,(i+1)*1.755),.045,'iron')
for u in [-.254,.254]:pipe((wx+u,wy-.51,.2),(wx+u,wy-.51,9.116),.033,'chrome')
for i in range(27):pipe((wx-.254,wy-.51,.36+i*.328),(wx+.254,wy-.51,.36+i*.328),.024,'steel')
box((wx,wy,9.155),(.65,1.714,.532),'signal',b=.075)
box((wx+.03,wy+2.5,9.34),(.075,1.52,.871),'crimson')
pipe((wx,wy,9.132),(wx,wy+3.18,9.16),.075,'iron')
group('Rotor',(wx,wy-1.079,9.231))
for i in range(18):
 a=i*tau/18
 pipe((wx,wy-1.079,9.231),(wx+sin(a)*2.51,wy-1.079,9.231+cos(a)*2.51),.028,'iron')
 box((wx+1.845*sin(a),wy-1.079,9.231+1.845*cos(a)),(.412,.044,1.39),'steel' if i%3 else 'paint',(0,a,.22))
tire((wx,wy-1.079,9.231),2.449,.026,'zinc',(pi/2,0,0),44,6)
tire((wx,wy-1.079,9.231),1.343,.026,'zinc',(pi/2,0,0),32,6)
pipe((wx,wy-1.219,9.231),(wx,wy-.934,9.231),.291,'crimson',22)
group('Hay')
paint('baledHay','d3a052',.93)
for j,(x,y,z) in enumerate([(-33,4,.753),(-31.46,4,.753),(-29.92,4,.753),(-32.26,4,2.031),(-30.74,4,2.031),(-32.23,2.68,.753),(-30.52,2.68,.753),(-13,5,.753),(-14.56,5,.753)]):
 # Slightly compressed where the binder went around each roll.
 profile=[(-.641,.673),(-.618,.729),(-.49,.746),(-.43,.723),(-.365,.745),
          (-.16,.749),(.21,.746),(.366,.743),(.43,.724),(.491,.744),(.618,.728),(.641,.669)]
 rings([(d,q,q)for d,q in profile],'baledHay',44,c=(x,y,z),r=(pi/2,0,0),texture=.0064)
 for s in [-1,1]:
  tire((x,y+s*.432,z),.729,.014,'rope',(pi/2,0,0),45,5)
  tire((x,y+s*.446,z),.735,.006,'canvas',(pi/2,0,0),45,5)
# Home
group('Cabin')
cx=15;cy=8
box((cx,cy,.128),(7,6,.365),'rock_wall_02')
box((cx,cy-1.194,.334),(7.4,8.403,.092),'wood_plank_wall')
for j in range(3):
 box((cx,cy-6.35+j*.387,.052+j*.062),(2.53,.462,.098+j*.121),'oak_wood_planks')
for i in range(15):
 z=.453+.21*i
 for a in [-1,1]:
  box((cx+a*3.371,cy,z),(.226,6.12,.209),'oak_wood_planks',b=.02)
  if i<12:box((cx+a*2.133,cy-3,z),(2.621,.24,.209),'oak_wood_planks',b=.021)
 box((cx,cy+3,z),(7.02,.233,.21),'oak_wood_planks',b=.016)
box((cx,cy-3,3.172),(6.965,.22,.692),'worn_planks')
for s in [-1,1]:
 box((cx+s*1.842,cy,4.423),(4.26,7,.21),'box_profile_metal_sheet',(0,s*.508,0))
 for yy in [-3.444,3.444]:
  beam((cx+s*3.74,cy+yy,3.338),(cx,cy+yy,5.411),.121,.19,'weathered_brown_planks')
 for i in range(12):
  w=.25+.269*i;h=(3.54-w)*.526
  for yy in [-3,3]:box((cx+s*w,cy+yy,3.46+h*.5),(.279,.203,h),'worn_planks')
 box((cx+s*2.197,cy-3.182,1.879),(1.507,.14,1.399),'cream')
 box((cx+s*2.197,cy-3.26,1.879),(1.345,.031,1.257),'window')
 for i in [-1,1]:box((cx+s*2.197+i*.239,cy-3.286,1.879),(.038,.031,1.303),'petrol')
 box((cx+s*2.197,cy-3.284,1.88),(1.39,.053,.042),'petrol')
 box((cx+s*3.187,cy-4.86,1.693),(.22,.22,2.664),'worn_planks')
 box((cx+s*1.071,cy-3.11,1.532),(.161,.206,2.363),'cream')
 box((cx+s*2.31,cy-5.021,1.21),(1.83,.09,.114),'wood_plank_wall')
 for j in range(6):box((cx+s*(1.476+j*.337),cy-5.021,.791),(.07,.072,.813),'weathered_brown_planks')
box((cx,cy-4.161,3.124),(7.62,2.931,.182),'box_profile_metal_sheet',(.188,0,0))
box((cx+2.13,cy+2,4.12),(.741,.911,2.99),'red_brick')
box((cx+2.13,cy+2,5.634),(.844,.994,.142),'dirty_concrete')
box((cx-1.97,cy+.77,.624),(1.892,2.582,.51),'worn_planks')
box((cx-1.97,cy+.77,.933),(1.878,2.542,.302),'ivory',b=.116)
box((cx-1.97,cy+.291,1.099),(1.873,1.738,.113),'crimson',b=.05)
for i in [-1,1]:ell((cx-1.97+i*.456,cy+1.618,1.14),(.444,.321,.135),'ivory',n=14)
box((cx+2.453,cy-.62,.717),(.98,3,.665),'petrol')
box((cx+2.453,cy-.62,1.1),(1.01,3.086,.116),'wood_table',b=.029)
for i in range(4):cylinder((cx+2.36,cy-1.07,1.176+i*.035),.147,.03,'mug')
cylinder((cx,cy,2.92),.364,.24,'bulb',16,top=.27)
group('Pump')
box((11.61,-6.52,.178),(2.31,1.203,.357),'dirty_concrete',b=.054)
box((11.61,-6.52,1.052),(.822,.572,1.428),'crimson',b=.112)
box((11.61,-6.52,1.869),(.937,.644,.788),'cream',b=.119)
box((11.61,-6.852,1.88),(.741,.036,.432),'ink',b=.017)
txt((11.61,-6.88,1.885),'G A S',.542,'cream',font='bevan',height=.18)
box((11.61,-6.82,1.062),(.261,.078,.247),'chrome')
cylinder((11.61,-6.52,2.321),.125,.154,'brass')
ell((11.61,-6.52,2.561),(.284,.102,.284),'bulb')
cable([(12,-6.59,1.804),(12.42,-6.63,1.646),(12.51,-6.74,.893),(12.376,-6.781,.618),(12.092,-6.781,.708),(12.076,-6.781,1.331)],.037,'rubber')
# Road and utility poles
group('Road')
box((0,-23,-.016),(182,8,.064),'asphalt_01')
for j in range(-14,15):box((j*6.2,-23,.022),(3.287,.109,.009),'ochre')
for s in [-1,1]:box((0,-23+s*3.63,.025),(180,.097,.005),'paint')
for j in range(8):
 x=-65+j*18
 cylinder((x,-28,3.688),.179,7.5,'weathered_brown_planks',12,top=.085)
 box((x,-28,7.034),(.13,2.473,.129),'worn_planks')
 for i in [-1,1]:
  yy=-28+i*1.046
  cylinder((x,yy,7.169),.082,.231,'petrol',8)
  if j<7:cable([(x+18*k/8,yy,7.31-.82*sin(k*pi/8))for k in range(9)],.027,'rubber',5)
finish('ranch')

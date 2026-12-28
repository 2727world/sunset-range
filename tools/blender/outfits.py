"""Weathered ranch clothes and props, in the rancher's rest coordinates."""
from sculpt import *

def wardrobe(patch):
 group('Vest',(0,0,1.26),'Rancher')
 # Elevation, width, depth and half-opening angle of the vest.
 sections=[(.994,.181,.146,.16),(1.018,.199,.155,.128),(1.075,.196,.154,.109),
  (1.11,.192,.152,.115),(1.175,.192,.147,.126),(1.236,.201,.153,.168),
  (1.293,.215,.161,.249),(1.349,.218,.157,.35),(1.389,.208,.155,.458),
  (1.441,.19,.141,.613),(1.474,.163,.124,.787),(1.497,.134,.106,.912),
  (1.51,.112,.103,1.107)]
 for side in [-1,1]:
  def at(z,w,d,start,t):
   a=start+(pi-start)*t
   wrinkle=.003*cos(a*8+32*z)+.0018*cos(a*18-z*14)
   x=side*(w+wrinkle)*power(sin(a),.921)
   y=-(d+wrinkle)*power(cos(a),.934)+.002-.006*bell(z,1.392,.063)*max(0,cos(a))
   return x,y,z-.012*bell(z,1.016,.06)*cos(a)+.002*sin(7*a)
  rings=[[at(*row,j/26) for j in range(27)] for row in hermite(sections,2)]
  surface(rings,'duck',False,flip=side<0)
  # Recessed inner lining at the front and on the folded collar.
  hem=[row[0] for row in rings]
  stroke([(*a,.007) for a in hem],'welt',7,1)
  cord([(r[1][0],r[1][1]-.0018,r[1][2]) for r in rings],.00137,'stitch',5,1)
  cord(rings[0],.004,'welt',6,1)
  cord(rings[1],.0012,'stitch',4,1)
  for j in [2,5,8,11,14]:
   x,y,z=rings[j][0]
   ell((x+side*.003,y-.008,z),(.0061,.003,.0061),'brass',n=9,k=5)
  collar=[(side*.063,-.158,1.357,.003),(side*.107,-.154,1.404,.019),
   (side*.144,-.092,1.46,.021),(side*.138,-.026,1.494,.026),
   (side*.102,.067,1.503,.026),(side*.069,.099,1.492,.02),(0,.111,1.49,.021)]
  stroke(collar,'wool',10,3,flat=1.18)
  for j,p in enumerate(hermite(collar,6)):
   x,y,z,r=p
   ell((x+side*.005*sin(j*1.9),y-.005*cos(j*1.39),z+.003*sin(j*2.7)),
    (r*1.06,r*1.17,r*.98),'wool',n=7,k=4)
  # V-shaped western yoke and two rows of contrasting topstitch.
  for shift in [0,.009]:
   stitches=[]
   for i in range(21):
    t=i/20
    z=1.33+.093*t+shift
    low,high=next((a,b) for a,b in zip(sections,sections[1:]) if a[0]<=z<=b[0])
    row=[a+(b-a)*(z-low[0])/(high[0]-low[0]) for a,b in zip(low,high)]
    x,y,z=at(*row,1-.375*t)
    stitches.append((x,y+.0018,z))
   cord(stitches,.0016,'stitch',5,1)
  # Bellows pocket, flap, rolled edge, press stud.
  def pocket(x,z,offset=0):
   return (side*x,-.167+(x-.059)*.292+offset,z+.041*(x-.092))
  shape=[pocket(.055,1.067),pocket(.101,1.052),pocket(.151,1.073),
    pocket(.149,1.177),pocket(.053,1.176)]
  patch(shape if side>0 else shape[::-1],'welt',.009)
  cord([(x,y-.001,z) for x,y,z in shape],.0016,'stitch',5,1)
  flap=[pocket(.051,1.151,-.006),pocket(.102,1.139,-.007),
    pocket(.152,1.155,-.006),pocket(.15,1.185,-.005),pocket(.051,1.184,-.005)]
  patch(flap if side>0 else flap[::-1],'duck',.006)
  ell(pocket(.101,1.155,-.011),(.0064,.003,.0064),'brass',n=8,k=5)
 # A small enameled mountain pin.
 disc=(.116,-.139,1.312)
 cylinder(disc,.024,.006,'brass',18,(pi/2,.0,.0))
 cylinder((.116,-.143,1.312),.02,.004,'mint',18,(pi/2,.0,.0))
 patch([(.101,-.147,1.306),(.131,-.147,1.306),(.122,-.147,1.32),(.116,-.147,1.312),(.111,-.147,1.317)],'ivory')
 group('FieldKit',(.118,.083,.983),'Rancher')
 # Belt pouch with a brass clasp, an outside seam and a rolled field map.
 box((.139,.109,.928),(.137,.062,.128),'tobacco',-.44,.013)
 box((.15,.135,.952),(.141,.028,.052),'brown_leather',-.44,.011)
 ell((.155,.15,.936),(.008,.006,.008),'brass',n=9,k=5)
 for t in [-1,1]:
  pipe((.153+t*.052,.138-t*.0245,.877),(.153+t*.052,.138-t*.0245,.931),.0018,'stitch',5)
 pipe((-.137,.123,.939),(-.043,.154,1.018),.019,'ivory',12)
 pipe((-.089,.139,.979),(-.079,.142,.987),.02,'hatBand',12)
 group('Rangefinder',(0,-.18,1.237),'Rancher')
 for s in [-1,1]:
  path=[(.115*s,.06,1.49),(.118*s,-.016,1.514),(.119*s,-.119,1.45),
   (.117*s,-.149,1.387),(.104*s,-.174,1.256)]
  stroke([(*p,.009) for p in path],'hatBand',6,3,flat=.56)
  cord([(x+.004*s,y-.005,z) for x,y,z in path],.00114,'oxford',5,2)
  tire((.106*s,-.175,1.254),.011,.0028,'chrome',r=(pi/2,0,0),n=14,k=5)
 box((0,-.181,1.222),(.214,.071,.131),'ink',b=.012)
 box((0,-.185,1.28),(.213,.069,.029),'zinc',b=.005)
 box((0,-.185,1.166),(.211,.069,.012),'zinc',b=.004)
 box((.065,-.221,1.279),(.049,.009,.023),'optics',b=.002)
 box((-.075,-.213,1.22),(.036,.04,.081),'hatBand',b=.009)
 for y,r,h,material in [(-.224,.066,.034,'steel'),(-.248,.058,.034,'ink'),
  (-.264,.059,.006,'zinc'),(-.275,.055,.021,'ink'),(-.286,.043,.005,'optics')]:
  cylinder((.012,y,1.221),r,h,material,26,(pi/2,0,0))
 for i in range(22):
  a=i*tau/22
  pipe((.012+.058*cos(a),-.239,1.221+.058*sin(a)),(.012+.058*cos(a),-.259,1.221+.058*sin(a)),.0024,'ink',5)
 ell((.012,-.288,1.221),(.032,.006,.032),'optics',n=16,k=7)
 ell((.002,-.294,1.23),(.009,.001,.004),'milk',n=8,k=5)
 cylinder((-.065,-.178,1.299),.019,.016,'steel',16)
 cylinder((.075,-.186,1.297),.013,.011,'brass',16)
 group('ShopPatch',(-.103,-.15,1.291),'Rancher')
 # The workshop and the clinic have different badge colours at runtime.
 box((-.111,-.142,1.301),(.099,.009,.047),'knit',.17,.005)
 box((-.111,-.148,1.301),(.092,.006,.041),'navy',.17,.004)
 for j in range(2):
  x=.091+j*.013
  pipe((x,-.143,1.356),(x+.008,-.138,1.419-j*.011),.004,'brass' if j else 'steel',7)
  pipe((x+.008,-.138,1.419-j*.011),(x+.008,-.138,1.424-j*.011),.004,'ink',7)
 group('Clinic',(-.111,-.152,1.301),'ShopPatch')
 ell((-.111,-.154,1.296),(.011,.002,.007),'ivory',n=10,k=6)
 for j in [-2,-1,1,2]:
  ell((-.111+j*.007,-.154,1.315-.005*abs(j)),(.0034,.002,.004),'ivory',n=7,k=4)
 group('Garage',(-.111,-.152,1.301),'ShopPatch')
 tire((-.132,-.155,1.296),.0057,.00189,'ivory',r=(pi/2,0,0),n=12,k=4)
 pipe((-.126,-.155,1.298),(-.1,-.155,1.305),.0029,'ivory',6)
 for i in [-1,1]:
  stroke([(-.1,-.155,1.305,.003),(-.095,-.155,1.305+i*.006,.002),(-.087,-.155,1.305+i*.006,.0015)],'ivory',5,1)

 # Visitors keep their own occupational details when the player switches face.
 group('HighwayCap',(0,-.137,1.745),'Cap')
 # Contrasting ivory front panel cut on the existing crown, and a rolled
 # edge above the bill. A separate fabric badge sits tangent to its centre.
 panel=[]
 for z,w,d,y in hermite([(1.707,.122,.144,.006),(1.722,.126,.146,.006),
     (1.763,.115,.136,.009),(1.798,.091,.111,.009),(1.817,.039,.055,.005),(1.822,.009,.019,.004)],3):
  panel.append([(w*sin(t*.081),y-d*cos(t*.081),z) for t in range(-12,13)])
 surface(panel,'cream',False)
 for j in [0,-1]:cord([r[j] for r in panel],.002,'crimson',6)
 cord(panel[1],.0031,'crimson',7)
 patch([(-.032,-.143,1.772),(-.035,-.151,1.74),(-.028,-.155,1.729),(0,-.157,1.718),
  (.028,-.155,1.729),(.035,-.151,1.74),(.032,-.143,1.772),(0,-.142,1.778)],'ink',.013)
 patch([(-.029,-.145,1.77),(-.031,-.152,1.742),(-.026,-.156,1.732),(0,-.158,1.722),
  (.026,-.156,1.732),(.031,-.152,1.742),(.029,-.145,1.77),(0,-.144,1.774)],'crimson',.002)
 txt((0,-.155,1.747),'7',.029,'ivory',.0016,0,(1.273,0,0),font='bevan',height=.034)
 for side in [-1,1]:
  for j in range(3):
   a=1.23+.212*j
   x=side*.115*sin(a);y=.007-.136*cos(a)
   ell((x,y,1.753),(.004,.004,.004),'coal',n=6,k=4)
 group('Hauler',(0,-.15,1.35),'Rancher')
 # Reflective tabs on the shoulders, a flash of checked orange on the left.
 for side in [-1,1]:
  for j,mat in enumerate(['honey','milk','honey']):
   p=[(side*x,y-.004,z-.012*j) for x,y,z in [(.056,-.171,1.343),(.143,-.14,1.373),(.143,-.14,1.384),(.056,-.171,1.354)]]
   patch(p if side==1 else p[::-1],mat,.012)
 group('Turquoise',(0,-.157,1.394),'Rancher')
 for side in [-1,1]:
  cord([(side*.065,-.112,1.485),(side*.026,-.15,1.429),(side*.006,-.163,1.38),
    (side*.014,-.164,1.281),(side*.022,-.151,1.219)],.0047,'hatBand',8,4)
  pipe((side*.022,-.151,1.219),(side*.024,-.15,1.171),.006,'brass',9)
  ell((side*.024,-.15,1.17),(.008,.008,.011),'steel',n=10,k=6)
 ell((0,-.169,1.392),(.038,.012,.045),'steel',n=22,k=8)
 ell((0,-.179,1.392),(.03,.01,.036),'brass',n=18,k=8)
 ell((0,-.188,1.392),(.022,.008,.028),'mint',n=18,k=8)
 group('Stethoscope',(0,-.12,1.38),'Rancher')
 # Binaural tubes, soft eartips and the rolled steel bell on the opposite end.
 for side in [-1,1]:
  path=[(0,.113,1.482),(side*.092,.069,1.496),(side*.124,-.013,1.495),
   (side*.144,-.108,1.443),(side*.153,-.139,1.374),(side*.167,-.134,1.268)]
  cord(path,.0082,'petrol',9,4)
 for side in [-1,1]:
  path=[(-.167,-.134,1.268),(-.167+side*.035,-.144,1.198),
   (-.167+side*.031,-.141,1.152),(-.167+side*.017,-.141,1.154)]
  cord(path,.0041,'chrome',8,4)
  ell(path[-1],(.008,.008,.008),'ink',n=10,k=6)
 pipe((.167,-.134,1.268),(.143,-.142,1.211),.0062,'brass',8)
 for y,r,m in [(-.141,.032,'zinc'),(-.15,.029,'steel'),(-.157,.024,'milk')]:
  cylinder((.143,y,1.211),r,.009,m,21,(pi/2,0,0))
 group('PressPass',(0,-.164,1.264),'Rancher')
 for side in [-1,1]:
  cord([(0,.11,1.487),(side*.105,.02,1.51),(side*.094,-.128,1.461),
        (side*.083,-.156,1.429),(side*.059,-.159,1.361),(0,-.158,1.282)],.0051,'crimson',6,4)
 box((0,-.159,1.225),(.113,.012,.135),'ink',b=.006)
 box((0,-.167,1.225),(.104,.006,.127),'ivory',b=.003)
 box((0,-.171,1.258),(.101,.003,.038),'crimson')
 box((0,-.17,1.289),(.024,.009,.018),'steel',b=.002)
 txt((0,-.174,1.258),'PRESS',.084,'ivory',.001,0,font='anton',height=.026)
 for j in range(4):box((.02,-.171,1.227-.011*j),(.049-.008*(j%2),.003,.005),'ink')
 box((-.027,-.171,1.208),(.035,.004,.044),'mint')
 ell((-.027,-.174,1.212),(.009,.002,.011),'cream',n=9,k=6)
 ell((-.027,-.174,1.194),(.014,.002,.008),'cream',n=9,k=5)
 for j in range(13):box((-.041+.0068*j,-.171,1.176),(.002+.001*(j%3),.003,.013),'ink')
 group('ForestPin',(0,-.157,1.766),'Hat')
 cylinder((0,-.156,1.767),.029,.009,'brass',21,(pi/2,0,0))
 cylinder((0,-.162,1.767),.025,.006,'pine',21,(pi/2,0,0))
 for z,w in [(1.757,.017),(1.766,.013),(1.774,.009)]:
  patch([(-w,-.167,z),(w,-.167,z),(0,-.167,z+.013)],'ivory')
 box((0,-.167,1.754),(.004,.003,.008),'ivory')

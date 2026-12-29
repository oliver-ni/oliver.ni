// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
import { LAMP_IN, lightsOf, PRINTER_X, ROOMS, SERVER_X, TV_X } from '../src/scene/room/light.ts';
import { chairArms, chairBack, chairBase, chairSeat, chairStem } from '../src/scene/room/overlays.ts';
import { noteCells, padBars, padLeft, padTiles, TARGET_Y } from '../src/scene/room/pad.ts';
import { TABLE_DEPTH, tableX } from '../src/scene/room/table.ts';
import { mkdirSync } from 'node:fs';
import { at, dot, glaze, rect, save, saveNear, shape, stamp, standsAt, strokes, sunlight } from './px.ts';

// Draws a room. From the top of the repository, `node scripts/build.ts cosy` (or full, snug, small or wide) draws the
// room for one window size, and `node scripts/build.ts full 3` draws it with the TV's fourth chart. `npm run rooms` does all.
import { place } from './px.ts';
import { charts } from './charts.ts';

const name = process.argv[2] ?? 'full';
const small = name === 'small';
// Every room has the first chart. The others are built for their screens, which webp.ts cuts out.
const number = +(process.argv[3] ?? 0), chart = charts[number];
const { extras, desk, deskIn, plantIn, tvIn: tv, printer } = ROOMS[name];

// Each pair gives the left end of a plank at its back edge and its shade.
// The courses widen towards us. Stagger the ends all the way out past the plant.
const courses = [
  [79, [-238,'s'],[-162,'oak'],[-104,'honey'],[-33,'s'],[34,'s'],[94,'s'],[151,'s'],[224,'s'],
    [282,'oak'],[354,'s'],[415,'heart'],[493,'honey'],[548,'s'],[617,'oak'],[696,'flax'],[756,'honey'],[822,'s']],
  [84, [-215,'honey'],[-132,'s'],[-65,'flax'],[5,'s'],[65,'s'],[131,'s'],[201,'s'],[262,'honey'],
    [330,'flax'],[391,'oak'],[459,'s'],[526,'heart'],[599,'honey'],[663,'s'],[731,'oak'],[797,'flax'],[874,'honey']],
  [90, [-246,'s'],[-177,'heart'],[-93,'honey'],[-25,'s'],[45,'s'],[99,'s'],[172,'s'],[239,'s'],
    [310,'s'],[375,'honey'],[433,'flax'],[512,'oak'],[572,'s'],[648,'heart'],[709,'honey'],[783,'s'],[849,'oak']],
  [96, [-217,'flax'],[-137,'oak'],[-68,'s'],[19,'s'],[85,'s'],[152,'s'],[213,'s'],[281,'heart'],
    [356,'s'],[412,'oak'],[484,'honey'],[545,'flax'],[623,'oak'],[686,'s'],[766,'heart'],[829,'honey']],
  [103, [-253,'oak'],[-166,'s'],[-109,'heart'],[-19,'s'],[52,'s'],[123,'s'],[188,'s'],[260,'s'],
    [319,'honey'],[398,'flax'],[467,'s'],[578,'heart'],[658,'honey'],[727,'flax'],[808,'s'],[882,'oak']],
  [111, [-222,'honey'],[-145,'flax'],[-64,'s'],[25,'s'],[91,'s'],[166,'s'],[230,'s'],[303,'s'],
    [362,'heart'],[444,'honey'],[536,'oak'],[612,'s'],[696,'heart'],[779,'honey'],[855,'flax']],
  [119, [-271,'s'],[-187,'heart'],[-95,'oak'],[-5,'honey'],[62,'s'],[144,'s'],[204,'s'],[278,'honey'],
    [339,'oak'],[419,'s'],[503,'flax'],[578,'honey'],[665,'s'],[745,'oak'],[823,'s']],
];

// Left of its first plank, each course repeats the planks from its far right end, for windows that centre the room.
const repeats = courses.map(([top, ...planks]) => {
  const first = planks[0][0], from = planks.find(([left]) => left >= first + 940)[0], shift = from - first;
  return { top, first, shift, planks: planks.filter(([left]) => left < from && left - shift > -700).map(([left, tone]) => [left - shift, tone]) };
});
for (const [index, { planks }] of repeats.entries()) courses[index].splice(1, 0, ...planks);

// Use the base floor ink 's' on the planks under the window. That's the colour
// relight restores in the sunlit patches after dark. The short ends lean out
// one pixel per course, following the rug and the dance pads.
const foot = (x: number) => x + Math.sign(x - 144);
// The floor's two ends, past the room on each side.
const FLOOR = [-600, 888];
const ends = [];
for (const [index, [top, ...planks]] of courses.entries()) {
  const bottom = (courses[index + 1]?.[0] ?? 128) - 1;
  for (const [i, [left, tone]] of planks.entries()) {
    const right = planks[i + 1]?.[0] ?? FLOOR[1];
    shape(tone, [top,left,right-1], [bottom,foot(left),foot(right)-1]);
    ends.push([top, bottom, left, foot(left)]);
  }
}

// The window light comes in from the upper left.
sunlight(() => {
  shape('c',[79,10,36],[127,81,125]);
  shape('c',[79,41,71],[127,130,164]);
  shape('c',[79,125,170],[127,196,247]);
  shape('c',[79,178,191],[127,254,278]);
});

for (const [top, bottom, left, tip] of ends) {
  shape('joint', [top,left,left], [bottom,tip,tip]);
  shape('ray', [top,left+1,left+1], [bottom,tip+1,tip+1]);
}

for (const [top] of courses) strokes(top === 79 ? 'oak' : 'seam', [top,FLOOR[0],FLOOR[1]-1]);

// Draws marks in the wood, and again on the repeated planks.
function grain(colour: string, ...rows: number[][]) {
  strokes(colour, ...rows);
  for (const [y, from, to = from] of rows) {
    const { first, shift } = repeats.findLast(({ top }) => top <= y);
    if (to - shift < first - 1) strokes(colour, [y, from - shift, to - shift]);
  }
}

// Quarter-sawn flecks, long ribbons and the rings curling around little knots.
// Leave a strip of clear wood between the grain and each long seam.
// 79–83
grain('grain',
  [81,-196,-181],[81,-133,-122],[81,-76,-55],[81,-25,-19],[81,9,12],[81,71,86],[81,104,114],
  [81,139,143],[81,176,192],[81,255,269],[81,308,322],[81,368,373],[81,398,410],[81,470,475],
  [81,511,529],[81,600,608],[81,662,683],[81,723,733],[81,782,789],[81,829,845]);
grain('ray',
  [81,-101,-89],[81,-11,1],[81,156,164],[81,201,213],[81,291,296],[81,341,348],[81,457,463],
  [81,499,505],[81,577,594],[81,634,651],[81,799,813],[81,853,861]);

// 84–89
grain('grain',
  [86,-200,-189],[87,-151,-146],[86,-114,-103],[87,-59,-50],[86,-49,-31],[86,19,27],[86,74,89],
  [87,114,125],[87,177,192],[86,232,251],[86,298,313],[87,314,321],[87,368,384],[87,421,437],
  [87,470,486],[86,487,496],[86,536,548],[86,582,588],[87,613,624],[86,639,656],[86,701,715],
  [87,765,776],[86,777,788],[87,824,834],[87,851,864],[86,880,887]);
grain('ray',
  [86,-171,-155],[86,-98,-95],[86,-6,-3],[87,9,17],[87,67,73],[86,141,146],[87,155,163],
  [86,267,274],[87,397,407],[87,503,517],[86,552,560],[86,605,616],[87,635,644],[86,670,678],
  [86,751,758],[87,806,814],[86,861,869]);

// 90–95
grain('grain',
  [93,-199,-186],[93,-144,-126],[92,-125,-116],[93,-86,-76],[92,-70,-53],[92,-17,-4],[93,-3,7],
  [92,37,40],[93,52,56],[92,78,93],[93,112,123],[93,140,151],[93,206,219],[92,220,230],
  [92,255,273],[93,318,332],[92,351,366],[92,399,406],[93,407,423],[92,440,453],[93,478,500],
  [93,544,551],[92,552,565],[93,584,597],[92,630,641],[93,656,663],[92,680,694],[92,733,743],
  [92,795,818],[93,833,841],[93,870,884]);
grain('ray',
  [93,-155,-149],[92,-142,-134],[93,-109,-103],[93,-68,-51],[92,-39,-32],[92,13,25],[93,74,81],
  [93,164,167],[93,185,199],[93,289,294],[92,302,305],[92,328,344],[92,386,394],[92,420,428],
  [93,447,462],[93,517,522],[93,561,566],[93,607,621],[92,665,675],[93,699,704],[93,749,759],
  [93,791,804],[93,853,860]);

// 96–102
grain('grain',
  [99,-178,-175],[100,-174,-165],[98,-148,-145],[100,-130,-115],[99,-114,-103],[100,-93,-89],[99,-79,-74],
  [98,-62,-53],[99,-27,-22],[98,-21,-13],[98,40,44],[100,68,80],[100,115,127],[99,128,133],
  [98,134,142],[99,161,169],[98,181,187],[99,188,190],[98,191,199],[98,241,247],[99,248,252],
  [100,253,262],[99,269,273],[98,300,311],[99,312,315],[100,323,327],[98,338,346],[99,381,384],
  [98,385,392],[99,393,397],[98,421,432],[100,457,475],[100,489,494],[98,510,528],[98,555,561],
  [99,579,583],[98,584,592],[99,603,616],[100,654,658],[98,672,680],[98,692,706],[100,720,737],
  [99,750,755],[100,770,775],[98,784,796],[100,800,814],[98,819,822],[98,846,862],[100,885,887]);
grain('ray',
  [100,-194,-186],[98,-129,-119],[100,-86,-79],[100,-61,-56],[99,-21,-17],[100,13,15],[99,50,53],
  [100,90,97],[98,93,95],[98,108,115],[100,137,144],[100,197,201],[98,205,208],[99,232,237],
  [98,257,259],[98,266,276],[100,296,301],[99,303,308],[98,321,336],[100,330,335],[99,332,335],
  [100,383,394],[98,402,404],[100,425,439],[99,470,478],[99,514,523],[100,552,565],[100,585,591],
  [98,629,642],[99,665,676],[98,719,723],[100,745,757],[99,775,789],[100,819,824],[98,834,838],
  [99,875,883]);
grain('joint',[100,-19,-16],[100,192,195],[100,387,390],[100,588,589]);

// 103–110
grain('grain',
  [107,-186,-181],[106,-180,-173],[106,-137,-131],[105,-130,-121],[106,-120,-116],[105,-85,-74],[106,-73,-68],
  [105,-59,-51],[107,-33,-26],[108,-14,-6],[106,8,14],[105,38,46],[106,74,83],[107,84,88],
  [108,89,93],[106,93,99],[105,100,106],[106,135,150],[107,151,157],[108,177,182],[106,201,209],
  [105,210,214],[107,223,231],[106,232,236],[108,234,242],[105,237,247],[106,248,250],[107,251,257],
  [108,265,271],[106,278,289],[107,290,296],[105,301,303],[108,307,311],[105,329,343],[106,344,348],
  [106,351,354],[107,355,358],[105,355,365],[108,359,371],[106,366,369],[107,370,382],[105,406,424],
  [108,440,451],[107,452,459],[106,491,501],[108,495,507],[106,529,541],[105,542,550],[107,557,563],
  [105,592,596],[108,593,609],[105,621,631],[106,632,636],[108,664,678],[105,682,698],[108,708,718],
  [107,743,756],[105,761,769],[107,793,796],[106,797,803],[107,819,830],[106,831,834],[105,835,844],
  [106,845,847],[105,862,874]);
grain('ray',
  [105,-194,-183],[108,-159,-148],[108,-94,-79],[107,-78,-75],[108,-37,-30],[107,-4,6],[108,24,35],
  [108,62,68],[105,85,90],[108,99,105],[108,113,117],[108,129,137],[105,161,165],[105,174,179],
  [107,196,204],[108,205,213],[106,218,221],[107,237,246],[108,243,249],[105,268,275],[108,283,293],
  [106,304,314],[108,327,332],[107,334,342],[106,357,363],[105,376,391],[108,424,428],[106,445,457],
  [105,477,488],[106,515,525],[108,533,547],[105,559,562],[106,568,571],[106,601,611],[107,621,628],
  [105,642,651],[107,680,698],[105,711,720],[108,737,743],[107,764,777],[105,790,801],[107,837,845],
  [106,859,871],[108,886,887]);
grain('joint',[107,-126,-123],[107,240,243],[107,360,364],[108,623,625],[107,839,842]);

// 111–118
grain('grain',
  [114,-200,-195],[116,-188,-177],[114,-168,-162],[115,-161,-152],[115,-126,-118],[114,-117,-114],[113,-113,-104],
  [114,-103,-98],[116,-76,-70],[115,-51,-37],[115,2,8],[113,14,18],[115,38,49],[114,62,65],
  [115,66,70],[115,78,88],[113,83,85],[114,98,106],[116,120,126],[115,127,136],[114,137,142],
  [113,150,159],[115,175,188],[116,189,196],[113,193,199],[115,211,217],[114,218,222],[113,223,225],
  [114,243,251],[113,252,269],[115,258,264],[114,270,273],[115,274,280],[116,281,290],[113,295,298],
  [115,315,329],[113,316,320],[114,330,338],[116,343,350],[115,367,383],[114,384,390],[113,391,394],
  [114,409,413],[116,425,436],[113,458,468],[115,463,469],[114,492,498],[116,512,524],[113,526,532],
  [114,542,549],[115,558,562],[115,591,595],[114,596,604],[115,632,636],[116,637,650],[114,662,665],
  [113,682,690],[115,714,719],[113,734,740],[114,741,746],[115,747,751],[114,790,798],[113,808,823],
  [115,831,835],[116,836,847],[116,862,873],[114,882,887]);
grain('ray',
  [113,-197,-189],[116,-161,-157],[114,-127,-124],[115,-114,-109],[115,-80,-74],[113,-36,-20],[115,-10,-4],
  [116,13,19],[116,31,41],[113,72,79],[113,118,132],[116,144,154],[116,97,102],[114,171,178],
  [116,202,207],[114,204,209],[116,224,227],[113,236,241],[116,250,261],[114,258,265],[115,284,297],
  [116,310,316],[113,335,341],[114,346,355],[113,373,378],[116,387,400],[115,401,405],[113,421,434],
  [116,472,481],[113,498,505],[115,520,530],[114,561,578],[116,598,607],[115,624,627],[113,636,648],
  [116,665,672],[114,704,710],[113,711,721],[116,734,744],[114,754,766],[116,788,795],[115,814,824],
  [113,836,841],[116,883,887]);
grain('joint',[115,-112,-110],[116,736,739]);

// 119–127
grain('grain',
  [124,-198,-192],[123,-152,-150],[122,-149,-141],[123,-140,-137],[124,-136,-129],[124,-88,-78],[123,-66,-60],
  [122,-59,-52],[121,-51,-35],[124,-35,-28],[121,-19,-12],[125,10,19],[122,15,20],[124,47,51],
  [123,52,56],[124,75,79],[123,80,84],[122,85,97],[123,98,101],[124,102,108],[125,109,115],
  [123,124,132],[121,135,139],[122,153,159],[123,160,170],[125,181,184],[121,181,187],[124,185,192],
  [123,193,199],[124,211,221],[123,222,224],[122,225,232],[124,228,231],[125,232,239],[121,233,239],
  [122,240,245],[124,240,244],[123,246,249],[124,250,263],[122,262,272],[121,287,291],[124,295,310],
  [123,311,318],[122,319,322],[121,323,333],[125,326,334],[125,347,358],[124,359,369],[123,370,373],
  [122,374,381],[123,382,386],[124,387,392],[125,393,406],[121,399,412],[123,430,441],[123,460,464],
  [122,465,472],[121,473,482],[122,483,489],[123,526,531],[125,539,545],[121,546,550],[123,558,565],
  [124,566,573],[121,597,606],[124,602,608],[123,609,611],[122,612,620],[123,621,624],[125,639,646],
  [122,653,660],[123,687,691],[124,692,702],[121,700,705],[122,706,715],[124,730,737],[125,738,741],
  [124,764,773],[123,774,779],[121,784,795],[122,796,799],[123,800,806],[122,812,817],[125,831,840],
  [122,839,851],[124,858,866],[121,862,873],[122,874,881]);
grain('ray',
  [122,-181,-168],[124,-151,-145],[124,-117,-106],[121,-88,-76],[124,-62,-53],[123,-52,-47],[123,-23,-13],
  [123,0,9],[121,24,36],[124,31,39],[125,51,54],[122,71,76],[125,83,91],[124,92,97],
  [121,103,111],[124,120,124],[125,125,137],[125,150,158],[121,166,175],[122,176,183],[124,197,200],
  [121,210,221],[125,219,226],[123,229,242],[125,253,257],[123,267,274],[123,285,299],[125,315,321],
  [123,328,332],[122,350,363],[121,371,375],[124,373,381],[122,393,401],[123,405,414],[125,427,438],
  [121,452,458],[123,472,480],[125,496,499],[122,525,528],[124,535,545],[125,551,563],[123,589,598],
  [124,612,623],[122,628,632],[124,650,659],[125,671,681],[124,682,686],[121,690,695],[125,711,716],
  [124,717,721],[122,735,740],[121,753,761],[123,760,766],[125,775,784],[124,785,795],[125,799,807],
  [123,832,844],[121,853,857],[124,880,887]);
grain('joint',[124,-149,-146],[124,235,237],[124,376,378],[123,475,476],[124,615,618],[124,789,793]);

// The wool lies beneath the sofa feet, centred on the sofa.
// Everything on the floor flares by the same amount on both sides, a pixel every five or six rows, like the pads.
const rugLeft = (y: number) => (small ? 110 : 104) - Math.round((y - 89) * 5 / 28);
const rugRight = (y: number) => (small ? 159 : 165) + Math.round((y - 89) * 5 / 28);
for (let y = 89; y <= 117; y++) {
  strokes('t',[y+1,rugLeft(y)+2,rugRight(y)+1]);
  strokes(y === 117 ? 'c' : 'i',[y,rugLeft(y),rugRight(y)]);
}

// How far the pattern moves along with the rug.
const RUG_IN = -4;
const threads = (...runs: number[][]) => {
  for (const [y, from, to = from] of runs) {
    const [left, right] = [Math.max(from + RUG_IN, rugLeft(y) + 2), Math.min(to + RUG_IN, rugRight(y) - 2)];
    if (left <= right) strokes('c',[y,left,right]);
  }
};

// The cream threads double back in shallow curves. They
// stop short of the edge.
function yarnStart(y: number) {
  return rugLeft(y) + 2 - RUG_IN;
}
threads(
  [96,yarnStart(96),119],[97,120,123],[98,124,125],[99,126,127],[100,128],
  [101,129],[102,129],[103,129],[104,128],[105,126,127],[106,124,125],
  [107,120,123],[108,yarnStart(108),119],
  [99,yarnStart(99),115],[100,116,118],[101,119],[102,120],[103,119],
  [104,116,118],[105,yarnStart(105),115],
  [102,yarnStart(102),114]);

threads(
  [96,138,168],[97,135,137],[98,133,134],[99,132],[100,132],
  [99,146,169],[100,142,145],[101,140,141],[102,139],[103,139],
  [103,155,169],[104,151,154],[105,149,150],[106,147,148],[107,146],
  [108,145],[109,145],[110,145],[111,146],[112,147,148],[113,149,150],
  [114,151,154],[115,155,172],
  [106,158,170],[107,155,157],[108,154],[109,153],[110,154],
  [111,155,157],[112,158,171],
  [109,161,171]);

threads(
  [111,yarnStart(111),121],[110,122,126],[109,127,128],[108,129,131],
  [107,132,135],[108,136,138],[109,139,140],[110,141],[111,142],
  [114,yarnStart(114),123],[113,124,127],[112,128,130],[111,131,135],
  [112,136,138],[113,139,140],[114,141]);

// Afternoon shadows, one group per piece of furniture.
place(tv + TV_X);
shape('m',[81,10,73],[90,12,82],[92,17,84]);
strokes('n',[90,12,72]);
place(0);
shape('m',[83,106,160],[91,109,174],[94,120,178]);
shape('m',[84,173,197],[90,176,210],[93,185,216]);
strokes('n',[91,111,162],[92,113,168],[90,175,200],[91,182,202]);
// The sofa's shade is lighter on the wool, so the rug can be seen running back under the front feet.
for (let y = 90; y <= 94; y++) {
  strokes('c',[y,rugLeft(y),rugRight(y)]);
}
if (printer) {
  shape('m',[82,75+PRINTER_X,96+PRINTER_X],[92,77+PRINTER_X,107+PRINTER_X],[93,83+PRINTER_X,110+PRINTER_X]);
  strokes('n',[91,77+PRINTER_X,95+PRINTER_X]);
}
if (desk) {
  place(deskIn);
  shape('m',...(extras ? [[81,216,272],[90,221,284],[93,230,287]] : [[81,228,266],[90,228,272],[93,234,276]]));
  if (extras) {
    strokes('n',[91,267,277]);
  }
  strokes('n',[91,230,243]);
  place(0);
  if (extras) {
    shape('m',[86,204,227],[91,205,232],[93,207,236]);
    strokes('n',[91,204,227],[92,206,219]);
  }
}

place(LAMP_IN);
// Cosimo. It stands behind the sofa's back corner, and the thin steel bow
// leans out over the seat. Coming towards us, its far end hangs lower.
rect(108,35,1,45,'N');
strokes('N',[34,108],[33,108],[32,109],[31,109],[30,109],[29,110],[28,110],[27,111],[26,112],
  [25,113],[24,114,115],[23,116,119],[24,120,121],[25,122],[26,123],[27,124],[28,125],[29,125],
  [30,126],[31,127],[32,127],[33,128],[34,128],[35,128],[36,128],[37,127,129],[38,127,129]);
strokes('M',[23,116,117],[29,110],[35,108],[45,108],[60,108],[38,128]);

// Curved orange glass with a cut rim. The opening lights up in relight().
stamp(121,39,`
.....JJJJJ.....
...JHHHHHJJJ...
..JHAAHHHHJJJ..
.JHAicHHHHHJJj.
.HAiiHHHHHHJJj.
JHAiHHHHHHHJJJj
JHAHHHHHHHHJJJj
JHHHHHHHHHJJJJj
JHHHHHHHHJJJJJj
JJHHHHHJJJJJJJj
.JJJJJJJJJJJjj.
.jJJjjjjjjjJjj.
..jjjjjjjjjjj..`);
place(0);

at(6, 0, () => {
// A broad soft sofa. The bolsters are lit from above, angled back
// toward the cushions, with a wedge of shade on the far seat.
rect(103,86,3,7,'D');
rect(153,86,3,7,'D');
rect(103,86,53,5,'n');
rect(104,90,51,1,'k');
rect(108,87,43,3,'m');
shape('t',[87,109,120],[89,109,123]);
for (const x of [107,130]) {
  shape('m',[65,x+2,x+19],[67,x,x+21],[79,x,x+21]);
  shape('t',[65,x+3,x+19],[66,x+1,x+20],[68,x+1,x+21],[77,x+1,x+21]);
  shape('s',[65,x+3,x+19],[66,x+1,x+20],[67,x+1,x+20]);
  rect(x+2,67,17,1,'c');
}
rect(107,67,1,3,'t');
// Sun across the left back cushion.
shape('s',[68,108,121],[77,108,128]);
shape('c',[68,109,116],[76,109,124]);
strokes('t',[69,108],[70,109],[77,109,110],[77,120,121]);
shape('m',[67,143,150],[70,147,151],[73,150,151]);
rect(129,67,1,12,'n');
shape('t',[79,108,151],[83,106,153],[85,106,153]);
shape('s',[79,110,146],[82,107,151]);
shape('c',[79,111,128],[82,108,128]);
shape('c',[80,130,133],[82,130,136]);
shape('m',[79,143,150],[82,148,151]);
strokes('n',[78,108,151],[86,106,153],[85,128,130]);
strokes('m',[79,129],[80,129],[81,129],[82,129],[83,129],[84,129],
  [84,145,151],[85,138,152]);
strokes('c',[83,109,126],[83,131,142]);
// Octopus plush on the left seat.
shape('t',[78,111,126],[80,109,127],[82,112,126]);
strokes('m',[80,110,127],[81,111,126]);
strokes('n',[81,115,123]);
stamp(109,68,`
......TTTPPPP......
....TTPPPPPPPPP....
...TTPPPPPPPPPPP...
..TTPPPPPPPPPPPPZ..
.TTPPPPPPPPPPPPPPZ.
.TPPPPPPPPPPPPPPPZ.
TPPKKPPHAAAHPPKKPZZ
PPPKKPHH@@@HHPKKPZZ
PPPPPPH@@@@@HPPPPZZ
.PPPPPHH@@@HHPPPZZ.
.TPPPPPTTTTTPPPZZZ.
TPPPZTTPPZTTPPZPPZZ
.PPZ.PPPZ.PPPZ.PZZ.
......PZ..PZ.......`);
shape('m',[70,104,107],[76,101,107],[89,101,107],[90,102,106]);
shape('s',[70,104,106],[76,101,106]);
shape('t',[77,101,106],[87,101,106],[89,102,106]);
shape('m',[70,151,154],[76,151,157],[89,151,157],[90,152,156]);
shape('s',[70,152,153],[76,152,156]);
rect(152,77,4,4,'t');
shape('t',[81,152,155],[85,152,152]);
strokes('c',[76,102,106],[76,152,155],[71,104,106],[71,152,153]);
shape('c',[71,104,105],[76,101,105]);
shape('s',[77,101,105],[82,101,101]);
strokes('t',[77,152,155],[78,153,155]);
strokes('n',[89,151,157],[90,151,156],[89,106,107]);
});

// The pointed wicker corners sit above a double lip of fleece and cane.
// The last row of each curled cat is y, just above the braid.
function perch(x: number, y: number) {
  stamp(x-12, y-4, `
.e.....................E
.ee....ceeeeeeec.....eEE
.eececciiciiiciicceeeEeE
eeciiiiciiiiciiiiicciieEE
eEciiiiiiiiiiiiiiiiiiiceE
.eeciiiciiiciiiciiccceEE
..EeeEeeeeEeeEeeEeeEeEw
...eeEeeEeeEeeEeeEEwEE
.....EwEEwEEwEEwEEww
.......wwwwdwwwdww`);
}

function post(x: number, top: number, bottom: number) {
  const bend = Math.floor((top + bottom) / 2);
  for (const [ink, width] of [['d',3],['o',2],['O',1]]) {
    shape(ink,[top,x,x+width],[bend,x+2,x+2+width],[bottom,x,x+width]);
  }
  stamp(x+1,top+2,`
Ado
owd
.Ow
..O`);
  stamp(x+1,bend-3,`
.cest
.icct
.cees
.icct
.cees
.ictm
cest
ictm`);
  strokes('w',[bottom-3,x+2],[bottom-2,x+1,x+2],[bottom-1,x+1]);
  dot(x+2,bottom-2,'d');
  rect(x,top,4,2,'w');
}

// Low plinth and a round hideaway under the upper post.
shape('t',[85,176,196],[87,171,199],[89,176,196]);
shape('c',[84,176,196],[86,171,199],[88,176,196]);
shape('t',[73,183,197],[75,181,199],[86,181,199],[87,185,195]);
shape('s',[74,183,195],[76,181,196],[85,181,196],[87,185,194]);
rect(181,76,4,10,'c');
rect(182,76,1,9,'i');
shape('c',[70,185,195],[72,180,199],[74,183,197]);
shape('i',[71,185,195],[72,181,196],[73,183,195]);
strokes('t',[73,194,197],[74,188,196],[86,181,185],[88,192,196]);
stamp(185,76,`
...tttt...
..tnnnnt..
.tnkkkknt.
tnkkkkkknt
tnkkkkkkkt
tnkkkkkkkt
tnkkkkkknt
.tnkkkknt.
..tmmmmt..
...ssss...`);
post(189,51,72);
post(174,67,86);
perch(190,47);
perch(176,63);
rect(199,50,1,8,'k');
stamp(197,57,`
..c
.cic
ciiii
.cics
.css
..t`);

// Walnut coffee table. The square top reaches further back, with the same front lip and feet.
at(tableX(small), 0, () => standsAt(TABLE_DEPTH, () => {
const left = small ? 127 : 111;
shape('t',[101,left+3,149],[106,left+4,155],[108,left+10,153]);
strokes('n',[105,left+3,left+8],[105,145,151]);
rect(left+2,99,3,7,'d');
rect(144,99,3,7,'D');
rect(left+2,100,1,5,'o');
rect(144,100,1,5,'w');
rect(left+5,100,139-left,2,'D');
if (small) {
  shape('O',[88,128,148],[98,127,149]);
  shape('o',[88,136,148],[98,145,149]);
  strokes('A',[88,128,136],[91,132,135],[98,127,137]);
} else {
  shape('O',[92,112,148],[98,111,149]);
  shape('o',[92,134,148],[98,144,149]);
  strokes('A',[92,112,134],[98,111,126],[95,128,130]);
}
rect(left,99,150-left,2,'w');
rect(left,99,1,2,'o');
rect(141,99,9,2,'d');

// Celadon pot, knob, lid and a loop of handle on the window side.
const [potX, potY] = small ? [127,84] : [114,88];
strokes('w', [potY+7,potX+4,potX+13], [potY+8,potX+5,potX+11]);
stamp(potX,potY,`
......bV
....ibbBBa
.Baa.aaVV....bB
B..abbbBBa..Ba
V..biBbBBBaaV
.VabBBBBBaaV
...aBBBBaaV
....VaaaVV`);
// One cup of green tea. The near lip catches the light.
strokes('w', [97,131,136]);
stamp(130,93,`
iGgLi
iiicbbb
bicBB.a
.bBBaa
.aaaV`);

// A slim brass boat and the dark stick rising out of it.
strokes('d', [96,140,146]);
stamp(138,94,`
.eeeEEEek
..EwDDDD`);
strokes('k', [94,140], [93,141], [92,142], [91,142], [90,143], [89,144]);
dot(144,88,'N');
dot(145,87,'R');
}));

place(tv + TV_X);
// Black steel bench. The front rail sits in shade under the walnut lip.
shape('m',[89,11,74],[92,15,78],[93,20,76]);
strokes('n',[90,11,73],[91,12,73]);
for (const x of [10,30,53,73]) rect(x,88,1,4,'K');
rect(9,80,66,10,'K');
// Three steel frames with a shelf halfway up each smoked pane.
for (const x of [10,32,54]) {
  rect(x,82,20,7,'q');
  rect(x,83,1,6,'f');
  rect(x+1,83,18,5,'K');
  rect(x+1,85,18,1,'F');
  for (let i = 1; i <= 18; i++) glaze(x+i,85,'steel',0.12);
}
// Low receiver and player, with the window reflected across the glass.
rect(36,86,12,2,'F');
dot(46,87,'L');
rect(59,84,8,1,'F');
for (const [x,width] of [[16,5],[43,3],[68,2]]) {
  for (let y = 83; y <= 87; y++) {
    const left = x - (y - 83);
    for (let i = 0; i < width; i++) glaze(left+i,y,'steel',0.1);
  }
}
shape('O',[76,10,73],[80,8,75]);
shape('o',[76,44,73],[80,58,75]);
strokes('A',[77,12,27],[78,11,23],[79,20,39],[80,8,54]);
strokes('w',[77,56,72],[79,45,65],[80,55,75]);
rect(8,81,68,1,'d');
rect(9,81,31,1,'w');

// Low graphite foot resting on the walnut. Reflected colour is in relight().
shape('w',[76,29,61],[79,35,65]);
shape('k',[77,34,50],[79,32,53]);
shape('F',[76,36,47],[78,33,50]);
rect(34,79,16,1,'K');
rect(34,78,6,1,'f');
rect(38,76,8,2,'K');
rect(38,76,1,2,'f');
rect(46,76,1,2,'pewter');

// Back shell, lit top plane, shaded right face and fine inner bevel.
// The two screen interiors stay rectangular for canvas overlays.
function panel(x: number, y: number, w: number, h: number) {
  const side = x + w + 1;
  shape('f',[y-3,x+1,side-1],[y-1,x-1,side]);
  strokes('pewter',[y-3,x+1,x+w-6],[y-2,x,x+12]);
  strokes('steel',[y-3,x+1,x+7]);
  shape('F',[y-3,side-1,side-1],[y-2,side-1,side],
    [y+h-1,side-1,side],[y+h,x+w,x+w]);
  rect(x-1,y-1,w+2,h+2,'K');
  rect(x-1,y,1,h,'F');
  rect(x-1,y+1,1,Math.floor(h/2),'f');
  rect(x,y+h,w-1,1,'F');
  strokes('f',[y+h,x+1,x+Math.floor(w/3)]);
}
panel(11,41,62,34);
// A pair of glints on the top bevel and a recessed chin above the foot.
strokes('steel',[38,14,25],[38,29,32]);
strokes('f',[39,11,21],[75,14,29]);
strokes('K',[75,43,72]);
dot(69,75,'pewter');

rect(11,41,62,34,'ink');
for (const [x, y, ink] of chart.art) glaze(11 + x, 41 + y, ink, chart.faint);

// Two sets of five lanes, one per pad. The top row is the targets, in gray.
const noteInks = [['v','b'], ['R','p'], ['Y','i'], ['R','p'], ['v','b']];
function note(set: number, lane: number, y: number, target = false) {
  const [face, highlight] = target ? ['target', 'M'] : noteInks[lane];
  for (const [x,j,bright] of noteCells(set,lane)) {
    if (y + j > 74) continue;
    dot(x,y+j,bright ? highlight : face);
  }
}
for (const set of [0,1]) for (let lane = 0; lane < 5; lane++) note(set,lane,TARGET_Y,true);
// A see-through bar joins the two arrows, filling in behind them.
function hold(set: number, lane: number, y: number, end: number) {
  const [face] = noteInks[lane];
  const left = 13 + set * 31 + lane * 6;
  for (let at = y + 2; at < Math.min(end + 2, 75); at++) {
    for (let i = 0; i < 3; i++) glaze(left + i, at, face, i === 1 ? 0.54 : 0.58);
  }
  note(set,lane,y);
  note(set,lane,end);
}
for (const [lane, from, to] of chart.holds ?? []) hold(Math.floor(lane / 5), lane % 5, from, to);
for (const [lane, y] of chart.taps) note(Math.floor(lane / 5), lane % 5, y);
place(0);

if (printer) {
at(25 + PRINTER_X, 0, () => {
// Printer on a wheeled utility cart.
rect(52,74,18,15,'n');
for (const x of [51,69]) {
  rect(x,73,2,16,'pewter');
  rect(x,74,1,15,'silver');
  rect(x,89,2,1,'f');
  rect(x-1,90,3,2,'K');
  dot(x-1,90,'pewter');
}
rect(54,78,6,4,'O');
rect(55,78,4,1,'A');
rect(61,79,6,3,'a');
rect(62,79,4,1,'b');
rect(54,84,8,4,'s');
rect(57,84,2,2,'m');
rect(63,85,5,3,'r');
rect(64,85,3,1,'R');
for (const y of [76,82,88]) {
  rect(50,y,22,1,'f');
  rect(50,y,21,1,'pewter');
  rect(50,y,14,1,'steel');
  rect(51,y,5,1,'i');
}
shape('m',[56,54,67],[60,52,69]);
rect(54,54,14,2,'K');
for (const [x,base,light] of [[55,'r','R'],[59,'a','B'],[63,'O','Y']]) {
  rect(x,51,4,6,'k');
  rect(x,51,3,5,base);
  rect(x,52,3,2,light);
  dot(x,52,'c');
}
rect(52,60,18,16,'k');
rect(52,60,17,2,'n');
rect(52,60,17,1,'t');
rect(64,61,4,1,'K');
dot(65,61,'L');
rect(54,63,14,11,'K');
rect(55,64,12,9,'F');
rect(55,65,12,1,'steel');
rect(59,64,4,4,'m');
rect(59,64,3,3,'t');
rect(60,68,2,1,'O');
rect(56,72,10,1,'o');
stamp(58,69,`
.O..O.
.OOOO.
AAYOOO`);
});

}

if (extras) {
// The server lives under the desk.
at(SERVER_X + deskIn, 0, () => {
shape('n',[74,221,225],[76,219,227]);
shape('M',[74,221,223],[76,219,221]);
rect(219,77,9,14,'K');
rect(219,77,9,1,'F');
for (const x of [222,225]) {
  for (const y of [79,84]) {
    rect(x,y,2,3,'F');
    rect(x,y,1,3,'f');
    dot(x,y+3,'L');
  }
}
strokes('f',[89,222,224]);
dot(226,89,'g');
});

// White globe, recessed sensor bar, rubber step and drawer.
stamp(201,65,`
.......ccccccc
.....cicKKKKKccc
....ciiKffBffKiccs
...ciiimnnnnnmiccss
..ciiicmKKKKKmcicss
..iiicKKKKKKKKKcicst
.iicnKKKKKKKKKKKncst
.iinKKKKKKKKKKKKKnst
.icnKKKKKKKKKKKKKncs
iicKKKKKKKKKKKKKKKstt
iicKKKKKKKKKKKKKKKcst
iicKKKKKKKKKKKKKKKcst
iicFKKKKKKKKKKKKKFcst
iccFKKKKKKKKKKKKKFsst
.csFKKKKKKKKKKKKKFst
.csqFFKKKKKKKKKFFqst
.ccsqFFFFFFFFFFFqsst
..scsqqfffffffqqcst
..scccsqqMMMqqscsst
...sciiiiiiiiccsst
...ccsFFFFFFFFFsst
...ccfKKKKKKKKKqst
...cssfffffffffsst
...ccssttttttttsst
...ccssssssssssstm
...ctssssssssssttm
....nnnnnnnnnnnnn`);
}

place(tv);
// Pump It Up. Both decks share the seam between x=46 and x=47.
// The sides follow the same flare as the panels.
// The front, by the TV, is at the top.
shape('m',[99,16,83],[118,12,88],[126,20,80]);
// The back corners are cut off at 45 degrees, five pixels each way.
for (let y = 95; y <= 117; y++) {
  const edge = padLeft(y);
  strokes('pewter',[y,edge,93-edge]);
  strokes('steel',[y,edge+1,92-edge]);
}
shape('pewter',[118,10,83],[122,14,79]);
shape('steel',[118,11,82],[122,15,78]);
// Silver plates between the arrows, brighter towards the window, and a wide one at the back for the bars.
shape('silver',[96,16,46],[117,11,34]);
strokes('silver',[95,15,78]);
strokes('pewter',[118,9,45],[118,48,84]);
strokes('silver',[119,12,60],[120,13,40]);
rect(46,95,2,28,'pewter');
strokes('N',[122,14,79]);
for (let i = 0; i < 5; i++) {
  for (const x of [9+i, 84-i]) {
    dot(x,117+i,'N');
    rect(x,118+i,1,3,'f');
  }
}
strokes('F',[123,14,79],[124,14,79]);
strokes('q',[123,14,45],[123,48,79]);
// The slogan, too small to read.
for (const x of [16,50]) strokes('t',[123,x,x+3],[123,x+5,x+9],[123,x+11,x+12],[123,x+14,x+16],[123,x+18,x+21],[123,x+23,x+27]);

for (const { cells } of padTiles) for (const [x,y,ink] of cells) dot(x,y,ink);
// The handrails stand on the front edge.
standsAt(122, () => { for (const [x,y,ink] of padBars) dot(x,y,ink); });

place(0);

if (desk) {
at(25 + deskIn, 0, () => {
// With the whole room on show there's space for a wider top.
const [left, right] = extras ? [197, 248] : [201, 242];
const inset = extras ? 3 : 5;
// Walnut standing desk. The narrow upper columns slide into the lower
// sleeves, with long steel feet running towards the front of the room.
rect(left+3,62,right-left-5,2,'K');
rect(left+4,63,right-left-7,1,'F');
for (const x of [left+inset, right-inset-1]) {
  shape('n',[89,x-1,x+3],[92,x+1,x+6]);
  shape('K',[84,x,x+2],[90,x-2,x+3],[93,x-2,x+3]);
  shape('F',[84,x,x+2],[91,x-2,x+2]);
  strokes('f',[90,x-2,x-1],[91,x-2,x+2],[92,x-2,x-1]);
  rect(x,63,3,14,'F');
  rect(x,64,1,11,'pewter');
  rect(x+2,64,1,12,'K');
  rect(x-1,75,5,14,'K');
  rect(x-1,75,4,13,'F');
  rect(x-1,76,1,12,'f');
  rect(x,76,1,12,'pewter');
  rect(x-1,88,5,1,'K');
  rect(x-1,75,4,1,'K');
}
shape('w',[54,left+3,right-3],[60,left,right]);
shape('O',[54,left+3,225],[60,left,219]);
shape('o',[54,226,right-3],[60,219,right]);
strokes('A',[55,left+4,212],[58,left+2,210],[60,left,214]);
strokes('w',[56,234,right-2],[59,225,right-1]);
rect(left,61,right-left+1,2,'d');
rect(left,61,28,1,'w');
rect(left,62,right-left+1,1,'D');
rect(right-6,62,5,2,'K');
dot(right-5,63,'pewter');
dot(right-3,63,'silver');

// Studio Display, silver pedestal and a blank screen, which picture.ts draws the wallpapers on.
shape('w',[54,218,228],[56,215,232]);
rect(215,55,15,1,'k');
rect(215,54,14,1,'N');
rect(216,54,9,1,'M');
rect(220,50,4,4,'N');
rect(220,50,3,4,'M');
rect(220,51,1,3,'c');
// A one-pixel aluminium lip above the glass. The shaded right edge shares the bezel.
rect(207,32,32,1,'f');
rect(207,32,8,1,'steel');
rect(215,32,17,1,'pewter');
rect(206,33,33,18,'K');
rect(206,34,1,16,'F');
rect(207,50,31,1,'F');
rect(207,34,31,16,'ink');
// Stagger the key rows around the space bar, with a silver front lip and a shadow on the right.
stamp(215,57,`
.iMiMiMiMiMiMi..
icMiciiiiicMiicd
MMMMMMMMMMMMMNNd`);
stamp(extras ? 238 : 234,56,`
.ikkc.
.iciic
.csss.
.ttt..`);
});
}

if (desk) {
at(25 + deskIn, 0, () => {
// Mesh swivel chair.
shape('m',[93,213,234],[97,217,242],[99,226,240]);
strokes('n',[96,212,215],[97,217,222],[97,232,235],[98,224,228]);
standsAt(101, () => {
rect(chairStem[0]-25, ...chairStem.slice(1), 'k');
rect(221,86,1,7,'t');
stamp(211,92,chairBase);
rect(chairSeat[0]-25, ...chairSeat.slice(1), 'K');
rect(214,83,16,2,'F');
for (const x of chairArms.map((left) => left - 25)) {
  rect(x+1,78,2,6,'k');
  rect(x,78,4,2,'K');
  rect(x,78,4,1,'n');
}
shape('K', ...chairBack.map(([y, left, right]) => [y, left - 25, right - 25]));
shape('f',[69,215,228],[70,214,229],[79,216,227]);
shape('F',[69,222,228],[70,223,229],[74,228,228]);
shape('F',[76,215,216],[82,216,226]);
rect(216,68,10,1,'n');
rect(220,71,3,12,'K');
rect(220,71,1,10,'k');
rect(219,72,1,7,'F');
rect(217,80,9,2,'k');
});
});

}

if (extras) {
at(plantIn, 0, () => {
// Monstera. A rolled straw rim around a dark oval of soil.
shape('m',[88,277,288],[91,274,293],[93,277,294],[94,284,291]);
strokes('n',[92,277,288],[93,280,290]);
stamp(274,78,`
....eeeeeeee
..eekkkkkkkkEE
.ekkk@@@kk@@kkE
cekk@@kk@k@kkkEe
eccceeeeeeeeeEEn
.eEEEEEEEEEEEnn
.eseeeeseeeeEEn
.eeeseeeeseeEEn
.eEEeeEEEeeEEEn
.eeeeeseeeeeEEn
.eeeseeeeseeEEn
..eEEeeeEEEeEn
..eeeeeeeeeEEn
...eEEEEEEEEn
....nnnnnnnn
`);

// Three bare petioles splay out from the same crown.
shape('G',[43,289,289],[45,285,287],[48,283,283],[53,282,282],[66,281,281],[80,282,282]);
shape('h',[49,271,271],[52,274,274],[57,276,276],[65,277,277],[72,279,279],[80,281,281]);
shape('G',[52,291,291],[53,288,290],[55,286,286],[61,285,285],[70,285,285],[80,283,283]);

// Top blade, seen almost edge on.
stamp(282,39,`
.........gggg
......gggGGGGg
..gg.gGGGGGGggg
.gGGgGGGGGggggGg
gGGgggLLgghhhhh
gggggGGGhhh
hhhGGhhh
...hh
`);

// Upper left, tilted back towards the wall.
stamp(265,44,`
....gggg...gg
..ggGGGGg.gGGg
.gGGGGGGGgGGGGg
gGGGGGgggGGGGGh
gggLLgGGGgGGGhh
Gh...GGGGGg
...gGGGG.GGGh
.gGGGGh..Gh
hGGhh
`);

// A broad split heart, facing the light.
stamp(288,50,`
...gggg....ggg
..ggGGGg..ggGGg
.ggGGGGGggGGGGGg
gGGGGGGGgGGGGGGh
ggGGGGGGgLGGGGhh
.hhgggGGGgG
......gGGgg
.gggGGGGGGgGGggg
.hGGGGGGGGgGGGGh
..GGGG..GGGgGGh
..hh...hGGGgGh
.......hGGGGGh
.........hGGG
..........hGh
...........h
`);

// Leave the desk leg, soil and floor exposed under the live layers in art/leaves.ts.
});
}

// The pictures go in .rooms/, for webp.ts to pack. The first chart's also say what stands in front of what.
const folder = number ? `.rooms/tv/${number}/` : `.rooms/${name}/`;
mkdirSync(folder, { recursive: true });
if (!number) saveNear(`src/scene/room/near/${name}.ts`);
save(lightsOf(name), folder);

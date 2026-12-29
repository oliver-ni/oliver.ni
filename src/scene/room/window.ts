// @ts-nocheck: hand-drawn art and the code that assembles it; its exports are typed, its insides are not checked yet.
// The frame, sill, and their shadow fit x=142..222 and y=12..62.
// Each preset is already lit. Composite the room and pets in front.
import type { Dab } from '../types.ts';

const palettes = {
  morning: {
    wall: 'fff6ee',
    frame: ['fffaf1','f3e4d6','d8c4b9','b7a9a9','ebd7cd'],
    sky: ['b7cde0','c9d8e3','f3d3be'],
    land: ['b59e9e','908d8d','727c75','84907b'],
    light: 'fff4df', shade: 'f8e1d8',
  },
  day: {
    wall: 'fffaf1',
    frame: ['fffdfa','f3ebde','d8cdbc','b6ad9f','e8ddce'],
    sky: ['89b7d9','98c6e4','acd4eb'],
    land: ['93b8b9','73978c','50735e','75915f'],
    light: 'fffdf2', shade: 'e0eef4',
  },
  sunset: {
    wall: 'fadcc4',
    frame: ['fff3d6','f9dbb8','d7a58a','a67268','eac0a6'],
    sky: ['d88278','ee946b','ffa967'],
    land: ['cb7b65','945963','594053','754d56'],
    light: 'fff0b1', shade: 'ffda84',
  },
  night: {
    wall: '141624',
    frame: ['8a7770','625b5a','443e44','262532','10111c'],
    sky: ['232c4a','354770','506997'],
    land: ['374264','29334d','192337','243049'],
    light: 'fff4ce', shade: 'acbbdb',
  },
};

function rgb(hex: { match: (arg0: RegExp) => any[]; }) {
  return hex.match(/../g).map((channel): string => parseInt(channel, 16));
}

export function pane(time: keyof typeof palettes): Dab[] {
  const palette = palettes[time];
  const [glint, face, edge, inner, shadow] = palette.frame.map(rgb);
  const [high, middle, low] = palette.sky.map(rgb);
  const [ridge, hill, pine, leaf] = palette.land.map(rgb);
  const light = rgb(palette.light);
  const shade = rgb(palette.shade);

  // Draw in local coordinates. The centre pane has uninterrupted sky
  // behind the full width of the upper perch, even with two cats in it.
  const wall = rgb(palette.wall);
  const rows = Array.from({length:51}, () => new Array(81).fill(wall));
  function box(x: number,y: number,width: number,height: number,colour: any) {
    for (let j = y; j < y+height; j++) rows[j].fill(colour,x,x+width);
  }
  function stamp(x: number,y: number,art: string,inks: { [x: string]: any; w?: any; s?: any; p?: any; l?: any; }) {
    for (const [j,line] of art.trim().split('\n').entries()) {
      for (const [i,key] of [...line.trim()].entries()) {
        if (key !== '.') rows[y+j][x+i] = inks[key];
      }
    }
  }

  box(3,2,78,47,shadow);
  box(1,0,79,48,edge);
  box(2,1,77,46,face);
  box(2,1,76,1,glint);
  box(3,2,75,44,inner);
  box(4,3,74,10,high);
  box(4,13,74,8,middle);
  box(4,21,74,25,low);

  if (time === 'day') {
    stamp(7,11,`
      .......wwww....
      ......wwwwww...
      ...wwwwwwwwww..
      ..wwwwwwwwwwww.
      wwwwwwwwwwwwwww
      ..ssssssssssss.`, {w:light, s:shade});
    box(22,15,7,1,light);
    box(22,16,5,1,shade);
    box(54,9,9,1,light);
    box(57,8,4,1,light);
    box(69,26,7,1,shade);
  } else if (time === 'morning') {
    box(6,21,14,1,light);
    box(13,20,6,1,shade);
    box(26,19,6,1,shade);
    box(45,14,11,1,shade);
    box(51,13,8,1,light);
    box(69,24,8,1,light);
  } else if (time === 'sunset') {
    stamp(12,23,`
      ..www..
      .wwwww.
      wwwwwww
      wwwwwww
      wwwwwww
      .wwwww.
      ..sss..`, {w:light, s:shade});
    box(4,19,8,1,shade);
    box(9,18,8,1,shade);
    box(27,25,5,1,shade);
    box(55,16,9,1,shade);
    box(59,15,4,1,shade);
  } else {
    stamp(11,8,`
      ..www..
      .www...
      www....
      www....
      www...w
      .wwwww.
      ..www..`, {w:light});
    for (const [x,y] of [[7,17],[17,21],[28,8],[33,17],[45,6],[53,15],[60,9],[73,20]]) {
      rows[y][x] = shade;
    }
    rows[7][70] = light;
    rows[11][39] = light;
    rows[29][10] = light;
  }

  // Two stepped ridges descend into a low valley behind the baskets.
  function slope(colour: any, points: number[][]) {
    let start = 4;
    for (const [end,top] of points) {
      box(start,top,end-start,46-top,colour);
      start = end;
    }
  }
  slope(ridge, [
    [7,34],[10,33],[14,32],[18,33],[23,34],[26,35],[29,34],[33,35],
    [35,37],[36,40],[43,41],[55,42],[61,41],[64,40],[67,38],
    [70,36],[75,35],[78,34],
  ]);
  slope(hill, [
    [8,36],[12,37],[14,38],[19,39],[24,38],[27,37],[30,38],
    [34,39],[37,40],[40,42],[46,43],[53,44],[60,43],[65,42],
    [70,41],[73,40],[76,39],[78,38],
  ]);
  const fir = `
    ..p..
    ..p..
    .ppp.
    ..p..
    .ppp.
    ppppp
    .ppp.
    ppppp`;
  for (const [x,y] of [[4,35],[10,38],[26,38],[68,38],[73,36]]) {
    stamp(x,y,fir,{p:pine});
    box(x+1,y+7,3,39-y,pine);
  }
  stamp(4,41,`
    .......ll...............ll..
    .ll...llll...ll.......lllll.
    llll.llllll.llll..ll.lllllll
    llllllllllllllllllllllllllll
    ppppppppppllllllllllpppppppp`, {p:pine, l:leaf});
  stamp(60,42,`
    ..........ll....ll
    ...lll...llll..lll
    ..lllll.llllllllll
    lllllllllppppppppp`, {p:pine, l:leaf});

  // Matching narrow side lights flank the wider, fixed centre pane.
  for (const x of [17,63]) {
    box(x,2,1,44,face);
    box(x+1,2,1,44,edge);
  }
  box(0,48,81,1,glint);
  box(0,49,81,1,edge);
  box(1,50,80,1,shadow);

  // Emit each covered pixel once, in the same order for every time.
  const cells: Dab[] = [];
  rows.forEach((row,y) => row.forEach((colour,x) => {
    cells.push([142+x,12+y,colour]);
  }));
  return cells;
}

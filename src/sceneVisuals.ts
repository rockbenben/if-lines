export interface SceneArtwork {
  file: string;
  alt: string;
  focalPoint?: string;
}

/**
 * 场景插图登记表：按场景 ID 关联 `public/scenes/<file>.webp`。
 * 后续补充画面时，只需把 `.webp` 图片放入 `public/scenes/`，再在这里加一行即可：
 *   mySceneId: { file: 'mySceneId', alt: '画面内容描述。', focalPoint: 'center 35%' },
 */
export const sceneArtwork: Record<string, SceneArtwork> = {
  firstCampusTrip: {
    file: 'firstCampusTrip',
    alt: '家人和新生在门口看手机，旁边放着准备带走的行李。',
    focalPoint: 'center 22%',
  },
  campusRideFromStation: {
    file: 'campusRideFromStation',
    alt: '一位新生拉着行李箱，在宽阔的高铁站出站大厅张望。',
    focalPoint: 'center 25%',
  },
  askCampusDirections: {
    file: 'askCampusDirections-brothers',
    alt: '放下行李后，新生和哥哥在两栋宿舍楼之间的岔路口停下。',
    focalPoint: 'center 24%',
  },
  uninstallCollegeGames: {
    file: 'uninstallCollegeGames',
    alt: '宿舍窗外天已黑，一名学生坐在电脑前，桌上放着手机和课本。',
    focalPoint: 'center 25%',
  },
};

export function getSceneArtwork(sceneId: string | null | undefined): SceneArtwork | null {
  if (!sceneId || !Object.hasOwn(sceneArtwork, sceneId)) return null;
  return sceneArtwork[sceneId];
}

export interface SceneAtmosphere {
  style: Record<string, string>;
  paths: string[];
  stageLabel: string;
}

interface StagePalette {
  lightTop: string;
  lightMid: string;
  lightBase: string;
  lightGlowA: string;
  lightGlowB: string;
  darkTop: string;
  darkMid: string;
  darkBase: string;
  darkGlowA: string;
  darkGlowB: string;
  line: string;
}

const stagePalettes: Record<string, StagePalette> = {
  '小学': {
    lightTop: '#dceee7',
    lightMid: '#eef2e2',
    lightBase: '#f4efe2',
    lightGlowA: 'rgba(67, 158, 136, 0.28)',
    lightGlowB: 'rgba(227, 174, 96, 0.24)',
    darkTop: '#162925',
    darkMid: '#1d2b24',
    darkBase: '#181e1c',
    darkGlowA: 'rgba(92, 184, 162, 0.24)',
    darkGlowB: 'rgba(219, 165, 92, 0.16)',
    line: '#2a7b6f',
  },
  '中学': {
    lightTop: '#d7e7ee',
    lightMid: '#e8efeb',
    lightBase: '#f0ece4',
    lightGlowA: 'rgba(56, 132, 163, 0.26)',
    lightGlowB: 'rgba(130, 173, 152, 0.24)',
    darkTop: '#14252f',
    darkMid: '#18282b',
    darkBase: '#141b1e',
    darkGlowA: 'rgba(90, 168, 198, 0.24)',
    darkGlowB: 'rgba(116, 176, 155, 0.16)',
    line: '#2a6f87',
  },
  '大学与深造': {
    lightTop: '#d3e9e4',
    lightMid: '#e7f0eb',
    lightBase: '#f3ede3',
    lightGlowA: 'rgba(29, 118, 108, 0.28)',
    lightGlowB: 'rgba(196, 138, 72, 0.22)',
    darkTop: '#112726',
    darkMid: '#172928',
    darkBase: '#151c1b',
    darkGlowA: 'rgba(112, 198, 188, 0.24)',
    darkGlowB: 'rgba(214, 158, 92, 0.16)',
    line: '#1d6b64',
  },
  '工作与转向': {
    lightTop: '#dae4ec',
    lightMid: '#e9ecef',
    lightBase: '#f4ece3',
    lightGlowA: 'rgba(62, 112, 146, 0.26)',
    lightGlowB: 'rgba(192, 128, 74, 0.22)',
    darkTop: '#15202b',
    darkMid: '#1a2429',
    darkBase: '#17191c',
    darkGlowA: 'rgba(104, 156, 196, 0.22)',
    darkGlowB: 'rgba(218, 154, 96, 0.18)',
    line: '#3a6885',
  },
  '安家与两地生活': {
    lightTop: '#d9e8e3',
    lightMid: '#ebe9df',
    lightBase: '#f5eae0',
    lightGlowA: 'rgba(46, 125, 114, 0.25)',
    lightGlowB: 'rgba(188, 122, 68, 0.24)',
    darkTop: '#152524',
    darkMid: '#1f2622',
    darkBase: '#1b1916',
    darkGlowA: 'rgba(98, 182, 170, 0.22)',
    darkGlowB: 'rgba(216, 148, 86, 0.18)',
    line: '#2e746a',
  },
  '伴侣与家庭': {
    lightTop: '#e8e2dc',
    lightMid: '#efeae3',
    lightBase: '#f6ede4',
    lightGlowA: 'rgba(176, 118, 76, 0.24)',
    lightGlowB: 'rgba(72, 142, 130, 0.22)',
    darkTop: '#241e1b',
    darkMid: '#212220',
    darkBase: '#191817',
    darkGlowA: 'rgba(214, 152, 102, 0.2)',
    darkGlowB: 'rgba(110, 182, 170, 0.16)',
    line: '#8e6246',
  },
  '照护家人': {
    lightTop: '#dce6e2',
    lightMid: '#eaeae2',
    lightBase: '#f3ebe3',
    lightGlowA: 'rgba(66, 132, 124, 0.24)',
    lightGlowB: 'rgba(172, 132, 86, 0.2)',
    darkTop: '#162423',
    darkMid: '#1d2422',
    darkBase: '#181918',
    darkGlowA: 'rgba(104, 174, 166, 0.22)',
    darkGlowB: 'rgba(198, 152, 102, 0.16)',
    line: '#3d766f',
  },
  '日常与关系': {
    lightTop: '#d7ebe6',
    lightMid: '#e8efe9',
    lightBase: '#f2ede6',
    lightGlowA: 'rgba(48, 144, 128, 0.26)',
    lightGlowB: 'rgba(166, 146, 92, 0.2)',
    darkTop: '#132724',
    darkMid: '#192624',
    darkBase: '#161b1a',
    darkGlowA: 'rgba(98, 188, 172, 0.24)',
    darkGlowB: 'rgba(196, 168, 104, 0.15)',
    line: '#26786b',
  },
  '退休与晚年': {
    lightTop: '#e3e7dc',
    lightMid: '#eeeae0',
    lightBase: '#f6ede2',
    lightGlowA: 'rgba(148, 138, 86, 0.24)',
    lightGlowB: 'rgba(66, 138, 124, 0.22)',
    darkTop: '#21221b',
    darkMid: '#1f2420',
    darkBase: '#181816',
    darkGlowA: 'rgba(186, 168, 104, 0.2)',
    darkGlowB: 'rgba(102, 178, 164, 0.16)',
    line: '#6b7752',
  },
};

const defaultPalette: StagePalette = stagePalettes['大学与深造'];

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildWaterPaths(seed: number): string[] {
  const waveA = 140 + (seed % 70);
  const waveB = 220 + ((seed >>> 4) % 90);
  const waveC = 310 + ((seed >>> 8) % 80);
  const drift1 = ((seed >>> 12) % 60) - 30;
  const drift2 = ((seed >>> 16) % 80) - 40;
  return [
    `M -40 ${waveA} C 260 ${waveA - 55 + drift1}, 540 ${waveA + 65 - drift2}, 860 ${waveA - 18} S 1180 ${waveA + 42}, 1320 ${waveA - 12}`,
    `M -40 ${waveB} C 240 ${waveB + 48 - drift2}, 520 ${waveB - 48 + drift1}, 840 ${waveB + 26} S 1140 ${waveB - 38}, 1320 ${waveB + 14}`,
    `M -40 ${waveC} C 280 ${waveC - 34 + drift2}, 580 ${waveC + 44 + drift1}, 900 ${waveC - 22} S 1160 ${waveC + 28}, 1320 ${waveC - 8}`,
  ];
}

export function sceneAtmosphere(sceneId: string, stage?: string): SceneAtmosphere {
  const palette = (stage && stagePalettes[stage]) || defaultPalette;
  const seed = hashString(sceneId || 'default');
  const orbX1 = 18 + (seed % 34);
  const orbY1 = 18 + ((seed >>> 5) % 28);
  const orbX2 = 58 + ((seed >>> 10) % 28);
  const orbY2 = 24 + ((seed >>> 15) % 36);

  return {
    stageLabel: stage ?? '人生节点',
    paths: buildWaterPaths(seed),
    style: {
      '--atmo-light-top': palette.lightTop,
      '--atmo-light-mid': palette.lightMid,
      '--atmo-light-base': palette.lightBase,
      '--atmo-light-glow-a': palette.lightGlowA,
      '--atmo-light-glow-b': palette.lightGlowB,
      '--atmo-dark-top': palette.darkTop,
      '--atmo-dark-mid': palette.darkMid,
      '--atmo-dark-base': palette.darkBase,
      '--atmo-dark-glow-a': palette.darkGlowA,
      '--atmo-dark-glow-b': palette.darkGlowB,
      '--atmo-line': palette.line,
      '--atmo-orb-ax': `${orbX1}%`,
      '--atmo-orb-ay': `${orbY1}%`,
      '--atmo-orb-bx': `${orbX2}%`,
      '--atmo-orb-by': `${orbY2}%`,
    },
  };
}

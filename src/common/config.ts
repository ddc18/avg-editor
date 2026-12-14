import { isBrowser } from '@/app/context/languageContext';
import languageData from '@/app/language';
import { MoudleItem } from '@/types/modalType';

const language = isBrowser() && window.localStorage.getItem('language') || 'zh';
const text = languageData[language] || languageData.zh;

const LineHeightOptions = [
  { value: 1, label: '1' },
  { value: 1.1, label: '1.1' },
  { value: 1.2, label: '1.2' },
  { value: 1.3, label: '1.3' },
  { value: 1.4, label: '1.4' },
  { value: 1.5, label: '1.5' },
  { value: 1.6, label: '1.6' },
  { value: 1.7, label: '1.7' },
  { value: 1.8, label: '1.8' },
  { value: 1.9, label: '1.9' },
  { value: 2, label: '2' },
];
const operatorOptions = [
  { value: 1, label: '=', text: '===' },
  { value: 2, label: '≠', text: '!==' },
  { value: 3, label: '>', text: '>' },
  { value: 4, label: '≥', text: '>=' },
  { value: 5, label: '<', text: '<' },
  { value: 6, label: '≤', text: '<=' },
];
const shapeOptions = [
  { label: text.highText31, value: 'circle' },
  { label: text.highText32, value: 'box' }, 
  { label: text.highText33, value: 'segment' }, 
]
const identityOptions = [
  { value: 1, label: text.userGroupText8 },
  { value: 2, label: text.userGroupText9 },
  { value: 3, label: text.userGroupText10 },
]
const effectOptions = [
  { value: 'ActionEffectType.none', label: text.popupText198 },
  { value: 'ActionEffectType.fadein', label: text.popupText145 }
]

const resourcesMoudle: {
  chart: MoudleItem[];
  image: MoudleItem[];
  music: MoudleItem[];
  video: MoudleItem[];
} = {
  chart: [
    {
      name: 'OpenDialog',
      label: text.chartBtn1,
    },
    {
      name: 'CloseDialog',
      label: text.chartBtn2,
    },
    {
      name: 'TextBox',
      label: text.chartBtn3,
    },{
      name:'textUpdate',
      label:'文本刷新',
    },
    {
      name: 'TextStyle',
      label: text.chartBtn4,
    },
    {
      name: 'Comment',
      label: text.comment,
    }
  ],
  image: [
    {
      name: 'AddPic',
      label: text.imageBtn1,
    },
    {
      name: 'ui_createParticle',
      label: text.particle,
    },
    {
      name: 'Layer',
      label: text.imageBtn3,
    },
    {
      name:'Skeleton',
      label: text.spineAnimate,
    }
  ],
  music: [
    {
      name: 'GlobalMusic',
      label: text.musicBtn1,
    },
    {
      name: 'DelGlobalMusic',
      label: text.musicBtn2,
    },
    {
      name: 'Audio',
      label: text.musicBtn3,
    },
    {
      name: 'DelAudio',
      label: text.musicBtn4,
    },
    {
      name: 'HandleVolume',
      label: text.musicBtn5,
    },
    {
      name: 'HandleAudio',
      label: text.musicBtn6,
    },
  ],
  video:[
    {
      name: 'Video',
      label: text.musicBtn7,
    },
    {
      name: 'videoControl',
      label: text.videoControl
    }
  ]
};

const controlMoudle: {
  common: MoudleItem[];
  button: MoudleItem[];
  socializa: MoudleItem[];
  view: MoudleItem[];
} = {
  common: [
    {
      name: 'OptionsGroup',
      label: text.popupText177
    },
    {
      name:'VarDisplay',
      label:text.common2Btn4
    },
    {
      name: 'NumericalBar',
      label: text.popupText173
    },
    {
      name: 'InputModule',
      label: text.common2Btn6
    },
    {
      name: 'ui_createSpecialSlider',
      label: text.specialSlider
    },
  ],
  button: [
    {
      name: 'AddBtn',
      label: text.btn
    },
    {
      name: 'ExitGame',
      label: text.popupText153
    },
    {
      name: 'BuyGoods',
      label: text.popupText178
    },
    {
      name: 'AutoPlay',
      label: text.popupText206
    },
  ],
  socializa: [
    {
      name: 'CreateChat',
      label: text.socializeBtn1
    },
    {
      name: 'CreateMessage',
      label: text.socializeBtn2
    },
    {
      name: 'ChatControl',
      label: text.socializeBtn3
    },
    {
      name: 'MessageClear',
      label: text.socializeBtn4
    },
  ],
  view: [
    {
      name: 'ScrollView',
      label: text.viewBtn1
    }   
  ]
}

const effectMoudle: {
  effect: MoudleItem[];
  fullEffect: MoudleItem[];
} = {
  effect: [
    {
      name: 'ChangeLayer',
      label: text.popupText164
    },
    {
      name: 'ToggleLayer',
      label: text.popupText167
    },
    {
      name: 'ShowOrHidden',
      label: text.popupText207
    },
    {
      name: 'Disappeared',
      label: text.popupText208
    },
    {
      name: 'Move',
      label: text.popupText209
    },
    {
      name: 'Scale',
      label: text.popupText210
    },
    {
      name: 'Rotate',
      label: text.popupText211
    },
    {
      name: 'Transparent',
      label: text.popupText212
    },
    {
      name: 'Filter',
      label: text.popupText213
    },
    {
      name: 'Mask',
      label: text.popupText214
    },
    {
      name: 'Roll',
      label: text.popupText215
    },
    {
      name: 'act_changeSpine',
      label: text.changeSpine
    },
  ],
  fullEffect: [
    {
      name: 'Shake',
      label: text.popupText204
    },
    {
      name: 'StopShake',
      label: text.popupText224
    },
    {
      name: 'Flicker',
      label: text.popupText205
    },
  ]
}

const logicalMoudle: {
  logical: MoudleItem[];
  numerical: MoudleItem[];
} = {
  logical: [
    {
      name: 'Condition',
      label: text.condition
    },
    {
      name: 'While',
      label: text.popupText152
    },
    {
      name: 'BreakWhile',
      label: text.popupText151
    },
    {
      name: 'InsertPlot',
      label: text.popupText136,
      flag: 'as_display',
    },
    {
      name: 'InsertPlot',
      label: text.popupText146,
      flag: 'as_jump',
    },
    {
      name: 'RestartGame',
      label: text.popupText147
    },
    {
      name: 'LogicalLock',
      label: text.popupText150
    },
    {
      name: 'Delay',
      label: text.delay
    },
    {
      name: 'Function',
      label: text.popupText121
    },
    {
      name: 'HandleFunction',
      label: text.popupText179
    },
    {
      name: 'HandleUI',
      label: text.popupText197
    },
    {
      name: 'GameLock',
      label: text.gameLockText1
    },
    {
      name: 'createCheatDetect',
      label: text.cheatTest
    },
  ],
  numerical: [
    {
      name: 'VarOperation',
      label: text.popupText78
    },
    {
      name: 'FunOperation',
      label: text.popupText80
    },
    {
      name: 'GetValue',
      label: text.popupText92
    },
    {
      name: 'AddPartVar',
      label: text.popupText69
    },
  ]
}

export const triggerModule: {
  listener: MoudleItem[];
} = {
  listener: [
    {
      name: 'MouseListener',
      label: text.popupText279,
      flag: 'click'
    },
    {
      name: 'MouseListener',
      label: text.listenText1,
      flag: 'hover'
    },
    {
      name: 'MouseListener',
      label: text.listenText2,
      flag: 'drag'
    },
  ]
}

const highModule: {
  physicsEngine: MoudleItem[];
} = {
  physicsEngine: [
    {
      name: 'CreateWorld',
      label: text.highText2
    },
    {
      name: 'CreateBody',
      label: text.highText3
    },
    {
      name: 'CreateShape',
      label: text.highText4
    },
    {
      name: 'applyForce',
      label: text.highText5
    },
    {
      name: 'applyImpulse',
      label: text.highText6
    },
    {
      name: 'setVelocity',
      label: text.highText7
    },
    {
      name: 'setAngVel',
      label: text.highText8
    },
    {
      name: 'addPostStepHandler',
      label: text.highText9
    },
    {
      name: 'createCollisionHandler',
      label: text.highText10
    },
    
  ]
}

const mergeModules = (...modules: MoudleItem[][]) => {
  return modules.flat().map(({ name, label, flag }) => ({ name, label, flag }));
};

const allMoudle = mergeModules(
  resourcesMoudle.chart,
  resourcesMoudle.image,
  resourcesMoudle.music,
  resourcesMoudle.video,
  controlMoudle.common,
  controlMoudle.button,
  controlMoudle.view,
  controlMoudle.socializa,
  effectMoudle.effect,
  effectMoudle.fullEffect,
  logicalMoudle.logical,
  logicalMoudle.numerical,
  triggerModule.listener,
  highModule.physicsEngine
);

export {
  LineHeightOptions,
  operatorOptions,
  resourcesMoudle,
  controlMoudle,
  effectMoudle,
  logicalMoudle,
  highModule,
  allMoudle,
  mergeModules,
  shapeOptions,
  identityOptions,
  effectOptions
}
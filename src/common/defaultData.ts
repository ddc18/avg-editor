import { createUuid } from '@/common/index';
import { AddPostStepHandlerData, ApplyForceData, ApplyImpulseData, AutoRunButtonData, BuyGoodsData, ChangeSpineData, CreateCheatDetectData, CreateCollisionHandlerData, CreateParticleData, CreateSkeletonData, CreateSpecialSlider, CursorData, ExitGameData, MenuSetData, OpenDialogData, PreferenceData, SetAngVelData, SetVelocityData, TextUpdateData, VarDisplayData, VideoControlData } from '@/types/modalType';

const resourceDefaultData = {
  id: '',
  name: '',
  url: '',
  size: 0,
  time: 0,
  width: 200,
  height: 50
}
const configOptionDefaultData = {
  option: {
    default: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    hover: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    click: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    lineHeight: 1,
    number: 2,
    isSound: false,
    sound: { id: '', name: '', url: '', size: 0, time: 0, },
    volume: 80,
  },
  btn: {
    default: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    hover: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    click: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    volume: 80,
    isSound: false,
    sound: { id: '', name: '', url: '', size: 0, time: 0, },
  },
  confirmBtn: {
    default: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    hover: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    click: { id: '', name: '', url: '', size: 0, time: 0, width: 175, height: 50 },
    volume: 80,
    isSound: false,
    sound: { id: '', name: '', url: '', size: 0, time: 0, },
  }
}

const videoResourceDefaultData = {
  id: '',
  name: '',
  url: '',
  size: 0,
  time: 0,
  width: 0,
  height: 0
}
const videoButtonDefaultData = {
  show: true,
  default: { ...videoResourceDefaultData },
  hover: { ...videoResourceDefaultData },
  click: { ...videoResourceDefaultData },
  position: {
    x: 0, 
    y: 0
  }
}
const videoProgressBarDefaultData = {
  show: true,
  bg: {
    default: { ...videoResourceDefaultData },
  },
  fg: {
    default: { ...videoResourceDefaultData },
  },
  handler: {
    default: { ...videoResourceDefaultData },
    click: { ...videoResourceDefaultData },
  },
  position: {
    x: 0, 
    y: 0
  }
}
const videoCommonDefaultData = {
  effectType: 'ActionEffectType.none',
  duration: 1000,
  autoHideSeconds: 3000
}

const layerDefaultData = {
  key: createUuid(),
  myType: 'Layer',
  tab: {
    com_type: 'UIComType.Layer',
    name: 'layer1'
  },
  node: {
    index: 100,
    activeDrags: 0,
    active: true,
    position: {
      x: 0, y: 0
    },
    layer: 'Layers.Enum.UI_2D'
  },
  transform: {
    anchor: {
      x: 0.5,
      y: 0.5
    },
    size: {
      width: 1280,
      height: 720,
    },
  },
  in_node_name: '',
  isBlockEvent: false,
};
const textStyleDefaultData = {
  key: createUuid(),
  myType: 'createStyle',
  name: 'style1',
  font: '',
  bold: false,
  italic: false,
  fontSize: 30,
  color: 'rgba(0, 0, 0, 1)',
  speed: 9,
  strokeColor: 'rgba(0, 0, 0, 1)',
  strokeWidth: 0,
  shadowColor: 'rgba(0, 0, 0, 1)',
  shadowPos: {
    x: 0,
    y: 0
  },
  textAlignValue: 'center',
  lineHeight: 1,
};
const imageDefaultData = {
  key: createUuid(),
  myType: 'Image',
  in_node_name: '',
  tab: {
    com_type: 'UIComType.Image',
    name: "image"
  },
  node: {
    active: true,
    position: { x: 0, y: 0},
    scale: { x: 100, y: 100 },
    rotation: { z: 0 },
    layer: 'Layers.Enum.UI_2D',
    index: 0,
    active_condition: { condition_func: "" },
  },
  transform: {
    size: { width: 200, height: 200 },
    anchor: { x: 0.5, y: 0.5 }
  },
  sprite: {
    sizeMode: 'Sprite.SizeMode.CUSTOM',
    type: 'Sprite.Type.SIMPLE',
    opacity: 100,
    horizontalFlip: false,
    verticalFlip: false,
    res_id: '',
    isBg:false,
    isLoop:true,
    rigidBody: '',
  },
  isBlockEvent: false,
}
const textBoxDefaultData = {
  key: createUuid(),
  myType: 'RichText',
  in_node_name: '',
  tab: { com_type: 'UIComType.RichText', name: 'textLabel' },
  node: {
    active: true,
    position: { x: 0, y: 0 },
    rotation: { z: 0 },
    layer: 'Layers.Enum.UI_2D',
    index: 0,
    active_condition: { condition_func: "" },
  },
  transform: {
    size: { width: 400, height: 200 },
    anchor: { x: 0.5, y: 0.5 },
  },
  label: {
    string: '',
    horizontalAlign: 'HorizontalTextAlignment.LEFT',
    verticalAlign: 'VerticalTextAlignment.TOP',
    spacing: 1,
  }
}
const ButtonDefaultData = {
  key: createUuid(),
  myType: 'Button',
  in_node_name: '',
  tab: { com_type: 'UIComType.Button', name: 'option1' },
  node: {
    active: true,
    position: { x: 0, y: 0 },
    rotation: { z: 0 },
    scale: { x: 100, y: 100},
    layer: 'Layers.Enum.UI_2D',
    index: 0,
    onClick: '',
    isSound: false,
    click_sound_resId: '',
    click_sound_volume: 80,
    active_condition: { condition_func: "" },
  },
  transform: {
    size: { width: 281, height: 53 },
    anchor: { x: 0.5, y: 0.5 },
  },
  button: {
    //普通状态下按钮所显示的 图片资源id
    nRes_id: '',
    //按下状态时按钮所显示的 图片资源id， 如果没有设置的话，自动设置为 nRes_id
    pRes_id: '',
    hRes_id: '',
    //按钮文本内容
    content: '',
    //按钮文本样式名字
    contentStyle: 'global_text',
  },
  isAlphaHit: true,
}
const BtnImageDefaultData = {
  default: { ...resourceDefaultData },
  click: { ...resourceDefaultData },
  sound: {
    id: '',
    name: '',
    url: '',
    size: 0,
    time: 0,
  }
}
export const BtnDefaultData = {
  default: { ...resourceDefaultData },
  hover: { ...resourceDefaultData },
  click: { ...resourceDefaultData },
  sound: {
    id: '',
    name: '',
    url: '',
    size: 0,
    time: 0,
  }
}
const varItemDefaultData = {
  catalogId: '',
  id: '',
  key: '',
  numberValue: 0,
  randMax: 0,
  randMin: 0,
  stringValue: '',
  comment: '',
  valueType: 1,
  flag: 0,
}
const editBoxItemDefaultData = {
  // key: createUuid(),
  transform: {
    size: {
      width: 400,
      height: 40,
    },
  },
  node: {
    position: {
      x: 0, y: -40
    }
  },
  editBox: {
    inputStyle: 'global_text',
    placeholder: '',
    minLength: 0,
    maxLength: 10,
    var_valueOrArray: 1,
    var_typeName: '',
    var_groupName: '',
    var_valueName: '',
    var_valueType: 1,
    saveValueFunc: '',
  }
}
const inputBoxBtnDefaultData = {
  node: {
    position: {
      x: 0, y: 0
    },
    scale: { x: 100, y: 100 },
    onClick: '',
  },
  transform: {
    size: {
      width: 100,
      height: 50
    }
  },
  button: {
    nRes_id: '',
    nName: '',  
    pRes_id: '',
    pName: '',
    hRes_id: '',
    hName: '',
  }
}
const inputModuleDefaultData = {
  key: createUuid(),
  myType: 'ui_createEditBoxGroup',
  tab: {
    com_type: 'UIComType.Layer',
    name: 'inputBoxGroup1'
  },
  node: {
    active: true,
    index: 0,
    position: {
      x: 0, y: 0
    },
    rotation:{ z: 0 },
    layer: 'Layers.Enum.UI_2D'
  },
  transform: {
    anchor: {
      x: 0.5,
      y: 0.5
    },
    size: {
      width: 400,
      height: 120
    }
  },
  errorTipStyle: '',
  in_node_name: '',
  editBoxGroup: [{...editBoxItemDefaultData}],
  confirmButton: inputBoxBtnDefaultData
}
const AddPartVarDefaultData = {
  key: createUuid(),
  myType: 'VariableDeclaration',
  name: '',
  type: 1,
  value: 0
}
const VarOperationDefaultChildrenData = [
  {
    type: 1,
    typeKey: '',
    operation: '=',
    typeGroup: '',
    // valueType: 1,
    varTypeName: '1'
  },
  {
    type: 3,
    typeKey: '',
    operation: '',
    typeGroup: '',
    // valueType: 1,
    varTypeName: '1'
  },
]
const VarOperationDefaultData = {
  key: createUuid(),
  myType: 'BinaryExpression',
  data: VarOperationDefaultChildrenData
}
const FunOperationDefaultData = {
  key: createUuid(),
  myType: 'random',
  handleType: 'random',
  type: 1,
  typeGroup: '',
  typeKey: '',
  // valueType: number;        //值的类型 1=数值 2=字符
  varTypeName: '',
  minValue: 0,
  maxValue: 1,
  countArr: [
    {
      type: 3,
      typeGroup: '',
      typeKey: '',
      varTypeName: ''
    }
  ],
}
const GetValueDefaultData = {
  key: createUuid(),
  myType: 'getServerTime',
  handleType: 'getServerTime',
  type: 1,
  typeGroup: '',
  typeKey: '',
  varTypeName: '',
  valueType: 'stamp',
  isReturnLocal: false
}
const ConditionIfBranch = {
  key: createUuid(),
  code: '',
  conditionType: 1,
  btnText: '',
  children: [],
  data: [
    {
      conditionType: 1,
      children: [{
        leftType: 1,
        leftTypeGroup: '',
        leftTypeKey: '',
        leftVarTypeName: '',
        operator: 1,
        rightType: 3,
        rightTypeGroup: '',
        rightTypeKey: '',
        rightVarTypeName: '',
      }]
    }
  ]
};
const ConditionElseBranch = {
  key: createUuid(),
  data: false,
  children: [],
  code: ''
};
const ConditionDefaultData = {
  key: createUuid(),
  myType: 'condition',
  name: 'condition',
  ifBranch: ConditionIfBranch,
  elIfBranch: [{...ConditionIfBranch}],
  elseBranch: ConditionElseBranch
}
const ConditionItemDefaultData = {
  leftType: 1,
  leftTypeGroup: '',
  leftTypeKey: '',
  leftVarTypeName: '',
  operator: 1,
  rightType: 3,
  rightTypeGroup: '',
  rightTypeKey: '',
  rightVarTypeName: '',
}
const FunctionDefaultData = {
  key: createUuid(),
  myType: 'function',
  name: 'function1',
  params: [],
  children: []
}
const OpenDialogDefaultData:OpenDialogData = {
  key: createUuid(),
  myType: 'sysdialog_On',
  name: 'dialogs',
  isLink: true,
  bottom: {
    node: {
      position: { x: 0, y: 105 }
    },
    transform: {
      size: { width: 1280, height: 300 }
    },
  },
  hasBg: true,
  bg: {
    sprite: {
      res_id: '',
      opacity: 100
    },
    node: {
      position: { x: 30, y: 20 },
      index: 0,
    },
    transform: {
      size: { width: 1026, height: 180 }
    },
    isAlphaHit: true
  },
  hasRoleName: true,
  roleNameBG: {
    sprite: {
      res_id: '',
      opacity: 100
    },
    node: {
      position: { x: -180, y: -50 },
      index: 0,
    },
    transform: {
      size: { width: 180, height: 66 }
    }
  },
  roleNameContent: {
    label: {
      string: '',
      font: '',
      fontSize: 30,
      color: 'rgba(0, 0, 0, 1)',
      isBold: false,
      isItalic: false
    },
    node: {
      position: { x: -180, y: -50 },
      index: 0,
    },
    transform: {
      size: { width: 180, height: 66 }
    }
  },
  hasRoleAvatar: true,
  roleAvatar: {
    sprite: {
      res_id: '',
      opacity: 100
    },
    node: {
      position: { x: -285, y: -20 },
      index: 0,
    },
    transform: {
      size: { width: 284, height: 176 }
    }
  },
  dialogContent: {
    label: {
      string: '',
      horizontalAlign: 'HorizontalTextAlignment.LEFT',
      verticalAlign: 'VerticalTextAlignment.TOP',
      spacing: 1,
    },
    node: {
      position: { x: 30, y: 20 },
      index: 0,
    },
    transform: {
      size: { width: 1026, height: 180 }
    }
  },
  dialogType: 'DialogType.reserve',
  audio_id: '',
  audio_volume: 80,
  roleSpine: {
    node: {
      position: { x: 0, y: 0 },
      scale: { x: 100, y: 100},
      index: 0,
    },
    skeleton: {
      animationData: [],
      skinData: [],
      type: 0,
      timeScale: 1,
      loopCount: -1,
      playDelay: 0,
      opacity: 100,
      horizontalFlip: false,
      verticalFlip: false,
      res_id: '',
    }
  },
  autoRunBtn: {
    button: {
      content: '',
      contentStyle: 'global_text',
      hRes_id: '',
      nRes_id: '',
      pRes_id: '',
      nRes_id2: '',
      content2:'',
      pRes_id2:'',
      hRes_id2:'',
    },
    node: { position: { x: 0, y: 0 }, scale: { x: 100, y: 100 } },
    transform: { anchor: { x: 0, y: 0 } }
  },
  hasAutoBtn: true,
  hasHideBtn: true,
  hideDialogBtn: {
    button: {
      content: '',
      content2: '',
      contentStyle: 'global_text',
      hRes_id: '',
      hRes_id2: '',
      nRes_id: '',
      pRes_id: '',
      nRes_id2: '',
      pRes_id2: ''
    },
    node: { position: { x: 0, y: 0 }, scale: { x: 100, y: 100 } },
    transform: { anchor: { x: 0, y: 0 } }
  },
  res_id: '',
  roleType: ''
}
const CloseDialogDefaultData = {
  myType: 'sysdialog_Off',
  name: '',
  key: createUuid(),
  effectType: 'ActionEffectType.none',
  duration: 1
}
const InsertPlotDefaultData = {
  myType: 'as_display',
  name: 'as_display',
  key: createUuid(),
  effectType: 'ActionEffectType.none',
  duration: 1,
  to_resId: ''
}
const JumpPlotDefaultData = {
  myType: 'as_jump',
  name: 'as_jump',
  key: createUuid(),
  effectType: 'ActionEffectType.none',
  duration: 1,
  to_resId: ''
}
const RestartGameDefaultData = {
  myType: 'restart',
  name: '',
  key: createUuid(),
}
const GameLockDefaultData = {
  myType: 'createGameLock',
  name: '',
  key: createUuid(),
}
const BreakWhileDefaultData = {
  myType: 'BreakStatement',
  name: 'BreakStatement',
  key: createUuid(),
}
const LogicalLockDefaultData = {
  myType: 'createLock',
  name: 'createLock',
  key: createUuid(),
  productId: ''
}
const WhileDefaultData = {
  myType: 'WhileStatement',
  name: 'WhileStatement',
  key: createUuid(),
  ifBranch: {
    key: createUuid(),
    code: '',
    conditionType: 1,
    btnText: '',
    children: [],
    data: [
      {
        conditionType: 1,
        children: [{
          leftType: 1,
          leftTypeGroup: '',
          leftTypeKey: '',
          leftVarTypeName: '',
          operator: 1,
          rightType: 3,
          rightTypeGroup: '',
          rightTypeKey: '',
          rightVarTypeName: '',
        }]
      }
    ]
  },
}
const ExitGameDefaultData:ExitGameData = {
  myType: 'ui_createExitButton',
  key: createUuid(),
  tab: { name: 'exitOption1', },
  in_node_name: '',
  node: {
    active: true,
    position: { x: 0, y: 0 },
    rotation: { z: 0},
    scale: { x: 0, y: 0 },
    index: 0,
    active_condition:{condition_func:''}
  },
  transform: {
    size: { width: 100, height: 100 },
    anchor: { x: 0.5, y: 0.5 },
  },
  button: {
    nRes_id: '',
    pRes_id: '',
    hRes_id: '',
  },
  isAlphaHit: true,
}
const ChangeLayerDefaultData = {
  myType: 'act_changeIndex',
  key: createUuid(),
  name: '',
  target_name: '',
  indexTo: 0,
}

const ToggleLayerDefaultData = {
  myType: 'act_toggleLayer',
  key: createUuid(),
  name: '',
  canskip: false,
  duration: 1,
  target1: '',
  target2: ''
}

const NumericalBarDefaultData = {
  myType: 'ui_createPercentage',
  key: createUuid(),
  name: '',
  in_node_name: '',
  tab: { name: 'percentage1' },
  node: {
    active: true,
    position: { x: 0, y: 0, },
    rotation: { z: 0 },
    scale: { x: 100, y: 100 },
    index: 0,
  },
  transform: {
    size: { width: 700, height: 28 },
    anchor: { x: 0.5, y: 0.5, }
  },
  sprite: {
    res_id: '',
  },
  min_func: { obj: '', key: 0 },
  max_func: { obj: '', key: 0 },
  num_func: { obj: '', key: 0 },
}

const optionDefaultData = {
  node: {
    position: { x: 0, y: 0, },
    active_condition: { condition_func: '', },
    onClick: '',
  },
  transform: {
    size: { width: 350, height: 53, },
    anchor: { x: 0.5, y: 0.5, },
  },
  button: {
    nRes_id: '',
    pRes_id: '',
    hRes_id: '',
    richContent: '',
  },
  productId: '',
};
const OptionsGroupDefaultData = {
  myType: 'ui_createOptionGroup',
  key: createUuid(),
  name: '',
  in_node_name: '',
  tab: { name: 'optionGroup1' },
  node: {
    position: { x: 0, y: 0, },
    rotation: { z: 0 },
    index: 0,
  },
  transform: {
    size: { width: 350, height: 220 },
    anchor: { x: 0.5, y: 0.5 },
  },
  isUseTimer: false,
  timer: {
    time: 5,
    styleType: 0,
    progress_ResId: '',
    progress_bg_ResId: '',
    node: {
      position: { x: -498, y: -256, },
    },
    transform: {
      size: { width: 188, height: 54, }
    },
    fontSize: 20,
    color: 'rgba(255, 0, 0, 1)',
    overFunc: '',
  },
  isSound: false,
  click_sound_resId: '',
  click_sound_volume: 80,
  optionGroup: [ optionDefaultData ],
  isAlphaHit: true
}

const BuyGoodsDefaultData:BuyGoodsData = {
  myType: 'ui_createBuyButton',
  key: createUuid(),
  name: '',
  in_node_name: '',
  tab: { name: 'buyOptions1' },
  node: {
    position: { x: 0, y: 0, },
    rotation: { z: 0 },
    scale: { x: 100, y: 100 },
    active: true,
    index: 0,
    active_condition: { condition_func: "" }
  },
  transform: {
    size: { width: 96, height: 45, },
    anchor: { x: 0.5, y: 0.5, },
  },
  button: {
    nRes_id: '',
    pRes_id: '',
    dRes_id: '',
    hRes_id: '',
  },
  productId: '',
  isAlphaHit: true
}
const HandleFunctionDefaultData = {
  myType: 'handleFunction',
  key: createUuid(),
  name: '',
  params: [],
  handleType: 1
}
const HandleUIDefaultData = {
  myType: 'ui_callUI',
  key: createUuid(),
  name: 'callUI1',
  uiId: '',
  showData: { type: 0 },
}

/**全局配置 菜单按钮 默认 */
const menuSetDefaultData: MenuSetData = {
  gameMenu: {
    show: false,
    default: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
    hover: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
    click: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
    position: { x: 520, y: -280, z: 0 },
    openUI: { from: '', name: '', id: '' }
  },
  platformMenu: {
    show: true,
    default: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
    hover: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
    click: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
    position: { x: 520, y: -200, z: 0 }
  }
}
/**全局配置 菜单按钮 默认 */
export const preferenceDefaultData: PreferenceData = {
  blockOpen: true,
  plotTreeOpen: false
}
/**全局配置 光标设置 默认 */
export const cursorDefaultData: CursorData = {
  pageChange: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
  waitClick: { id: '', name: '', url: '', size: 0, time: 0, width: 50, height: 50 },
}
const globalMusicDefaultData = {
  myType: 'audio_playBGM',
  key: createUuid(),
  name: '',
  res_id: '',
  volume: 80,
  effectType: 'ActionEffectType.none',
  duration: 1
}
const delGlobalMusicDefaultData = {
  myType: 'audio_stopBGM',
  key: createUuid(),
  name: '',
  effectType: 'ActionEffectType.none',
  duration: 1
}
const audioDefaultData = {
  myType: 'audio_playAudio',
  key: createUuid(),
  name: 'playAudio1',
  res_id: '',
  volume: 80,
  effectType: 'ActionEffectType.none',
  duration: 1,
  loop: false
}
const delAudioDefaultData = {
  myType: 'audio_stopAudio',
  key: createUuid(),
  name: '',
  effectType: 'ActionEffectType.none',
  duration: 1,
}
const handleVolumeDefaultData = {
  myType: 'audio_volumeTo',
  key: createUuid(),
  name: '',
  volume: 80,
  duration: 1,
}
const handleAudioDefaultData = {
  myType: 'audio_pauseAudio',
  key: createUuid(),
  name: '',
}
const videoDefaultData = {
  myType: 'playVideo',
  key: createUuid(),
  name: 'video1',
  res_id: '',
  volume: 80,
  canskip: 0,
  loop:false,
  in_node_name:"",
  index:0,
  myIsAwait: true,
  frame_events: [
    {
      eventName: '',
      time: 0,
      event: ''
    }
  ]
}

/**自动播放按钮 */
const autoRunButtonDefaultData: AutoRunButtonData = {
  myType: 'ui_createAutoRunButton',
  key: createUuid(),
  in_node_name: "",
  tab: {
    //组件名字
    name: 'autoRunButton1'
  },
  node: {
    //是否显示
    active: true,
    //位置
    position: { x: 0, y: 0 },
    rotation: { z: 0 },
    scale: { x: 100, y: 100 },
    //组件层级
    index: 0,
    //是否启用音效
    isSound: false,
    //音效资源
    click_sound_resId: '',
    //音量大小
    click_sound_volume: 100,
    active_condition:{condition_func:''}
  },
  transform: {
    //组件锚点
    anchor: { x: 0.5, y: 0.5 },
    size: { width: 200, height: 100 },
  },
  button: {
    content:'',
    contentStyle:'global_text',
    //正常态
    nRes_id: '',
    //点击态
    pRes_id: '',
    hRes_id: '',
    nRes_id2: '',
    content2:'',
    hRes_id2:'',
    pRes_id2:'',
  },
  //默认状态
  switch: false,
  isAlphaHit: true
}

const flickerDefaultData = {
  myType: 'act_Flicker',
  key: createUuid(),
  num: 3,
  //颜色
  r: 255,
  g: 0,
  b: 0,
  //透明度（0~100）
  opacity: 80,
  //持续时间
  duration: 1000,
  //是否可跳过
  canskip: false
}

const shakeDefaultData = {
  myType: 'act_shakeScreen',
  key: createUuid(),
  //震动强度
  strength:5,
  //震动速度
  speed:5,
  //最小震动角度
  minAngle:50,
  //最大震动角度
  maxAngle:150,
  //震动结束方式
  shakeOverType:"ActionShakeType.Time",
  //持续时间（毫秒）
  duration:1000,
  canskip:false
}
const stopShakeDefaultData = {
  myType: 'stop_shakeScreen',
  name: 'stop_shakeScreen',
  key: createUuid(),
}
const ShowOrHiddenDefaultData = {
  myType: 'act_show',
  name: 'act_show',
  key: createUuid(),
  target_name: '',
  effectType: 'ActionEffectType.opacity',
  duration: 1000,
  canskip: false
}
const CreateChatDefaultData = {
  key: createUuid(),
  myType: 'createChat',
  in_node_name: '',
  tab: { name: 'chat' },
  node: {
    active: true,
    position: { x: 0, y: 0 },
    index: 0,
  },
  transform: {
    size: { width: 634, height: 680 },
    anchor: { x: 0.5, y: 0.5 },
  },
  sort: 'ChatSortType.TopToBottom'
}
const CreateMessageDefaultData = {
  myType: 'createMessage',
  key: createUuid(),
  tab: { name: 'message' },
  in_node_name: '',
  mode: 'ChatMessageAlignType.Left',
  //发射动画（Normal MoveInTop MoveInBottom MoveInLeft MoveInRight FadeIn）
  effect: 'ChatMessageEffectType.Normal',
  //持续时间（秒）
  duration: 1,
  //是否有角色名
  hasRoleName: true,
  //角色名
  roleName: '',
  //角色名样式
  roleNameStyle: '',
  //是否有角色头像
  hasRoleAvatar: true,
  //头像资源ID
  roleAvatarResId: '',
  //气泡类型（Text Pic）
  type: 'ChatMessageType.Text',
  //文字气泡背景颜色
  bgColor: 'rgb(255,255,255,1)',
  //文字气泡背景不透明度
  bgOpacity: 100,
  //文字气泡内容
  content: '',
  //图片气泡资源ID
  picResId: '',
  //图片气泡缩放比例
  picScale: 100,
  //是否阻断
  canBlock: true,
  //是否去除间距
  isCompact: true,
  //气泡点击事件
  onClick: ''
}
const ChatControlDefaultData = {
  myType: 'chatOn',
  key: createUuid(),
  name: '',
  effect: 'ActionEffectType.opacity',
  duration: 1
}
const MessageClearDefaultData = {
  myType: 'messageClear',
  key: createUuid(),
  name: '',
  id: ''
}
const CreateWorldDefaultData = {
  myType: 'createWorld',
  key: createUuid(),
  name: '',
  gravity: { x: 0, y: -100 },
  damping: 0.1
}
const CreateBodyDefaultData = {
  myType: 'createBody',
  key: createUuid(),
  tab: {name: 'body'},
  type: 'dynamic',
  model: 'box',
  width: 100,
  height: 100,
  radius: 50,
  start: { x: 0, y: 0 },
  end: { x: 0, y: 0 },
  mass: 10,
  linearVelocity: { x: 0, y: 0 },
  angularVelocity: 0,
}
const CreateShapeDefaultData = {
  myType: 'createShape',
  key: createUuid(),
  tab: {name: 'shape'},
  type: 'box',
  width: 100,
  height: 100,
  radius: 20,
  start: { x: 100, y: 640 },
  end: { x: 200, y: 640 },
  body: '',
  offset: { x: 0, y: 0 },
  restitution: 0,
  friction: 0,
  collisionType: '',
  group: 0,
  layer: 1
}

export const DisappearDefaultData = {
  myType: 'act_remove',
  name: 'act_remove',
  key: createUuid(),
  target_name: '',
  effectType: 'ActionEffectType.opacity',
  duration: 1000,
  canskip: false
}

export const MoveToDefaultData = {
  myType: 'act_moveTo',
  name: 'act_moveTo',
  key: createUuid(),
  //对象名
  target_name: "",
  //目标位置
  toPos: { x: 0, y: 0 },
  //运动方式函数
  ease: 'MEEase.linearNone',
  //持续时间（单位毫秒）
  duration: 1000,
  //是否允许跳过
  canskip: false,
}

export const ScaleToDefaultData = {
  myType: 'act_scaleTo',
  name: 'act_scaleTo',
  key: createUuid(),
  //对象名
  target_name: "",
  //缩放比例
  toScale: { sx: 100, sy: 100},
  //运动方式函数
  ease: 'MEEase.linearNone',
  //持续时间（单位毫秒）
  duration: 1000,
  //是否允许跳过
  canskip: false,
}

export const RotateToDefaultData = {
  myType: 'act_rotateTo',
  name: 'act_rotateTo',
  key: createUuid(),
  //对象名
  target_name: "",
  //目标度数
  rotationTo: 0,
  //运动方式函数
  ease: 'MEEase.linearNone',
  //持续时间（单位毫秒）
  duration: 1000,
  //是否允许跳过
  canskip: false,
}

export const OpcityToDefaultData = {
  myType: 'act_opacityTo',
  name: 'act_opacityTo',
  key: createUuid(),
  //对象名
  target_name: "",
  //目标透明度
  opacityTo:100,
  //运动方式函数
  ease: 'MEEase.linearNone',
  //持续时间（单位毫秒）
  duration: 1000,
  //是否允许跳过
  canskip: false,
}

export const FilterToDefaultData = {
  myType: 'act_filter',
  name: 'act_filter',
  key: createUuid(),
  //对象名
  target_name: "",
  //滤镜类型
  type: 'ActionFilterType.GaussionBlur',
  //模糊半径/系数（类型为灰度化时，可省略）
  args: 0,
  //持续时间（单位毫秒）
  duration: 1000,
  //是否允许跳过
  canskip: false,
}

export const ChangeMaskDefaultData = {
  myType: 'act_changeMaskTo',
  name: 'act_changeMaskTo',
  key: createUuid(),
  //对象名
  target_name: "",
  //红色
  r:255,
  //绿色
  g:0,
  //蓝色
  b:0,
  //透明度
  opacity:100,
  //持续时间（单位毫秒）
  duration: 1000,
  //是否允许跳过
  canskip: false,
}

export const FlipDefaultData = {
  myType: 'act_flip',
  name: 'act_flip',
  key: createUuid(),
  //对象名
  target_name: "",
  //是否水平翻转
  horizontalFlip:false,
  //是否垂直翻转
  verticalFlip:false
}

export const delayDefaultData = {
  myType: 'act_delay',
  name: 'act_delay',
  key: createUuid(),
  //持续时间（单位毫秒）
  duration: 1000,
}

export const scrollViewDefaultData = {
  myType: 'ScrollView',
  key: createUuid(),
  //所属层
  in_node_name: '',
  tab: {
    //类型（必须）
    com_type: 'UIComType.ScrollView',
    //名字
    name: "ScrollView1"
  },
  node: {
    //是否可见
    active: true,
    //位置
    position: { x: 0, y: 0, z: 0 },
    //UI层（必须，否则看不见）
    layer: 'Layers.Enum.UI_2D',
    //层级
    index: 0
  },
  transform: {
    //可视范围
    size: { width: 830, height: 370 },
    //锚点
    anchor: { x: 0.5, y: 0.5 },
  },
  scrollView: {
    //是否水平滚动
    horizontal: true,
    //是否垂直滚动
    vertical: false,
    //内容范围水平对齐
    // horizontalAlign: 'HorizontalAlignType.LEFT',
    //内容范围垂直对齐
    // verticalAlign: 'VerticalAlignType.CENTER',
  },
  content_Tf: {
    //内容范围
    size: { width: 900, height: 370 }
  },
  content_pos: {
    //内容范围位置
    position: { x: 17, y: 0, z: 0 }
  }
}

export const varDisplayDefaultData:VarDisplayData = {
  myType: 'ui_createVarDisplay',
  key: createUuid(),
  //所属层
  in_node_name: "",
  //组件名
  tab: {  name: "VarDisplaytext1" },
  node: {
      //是否可见
      active: true,
      //位置
      position: { x: 0, y: 0, z: 0 },
      rotation: { z:0 },
      //层级
      index: 0,
      active_condition:{condition_func:''}
  },
  transform: {
      //大小
      size: { width: 200, height: 100 },
      //锚点
      anchor: { x: 0.5, y: 0.5 }
  },
  label: {
      //必须（cocos所需）
      global_style_name: 'TextStyleData.style_global_text',
      //文本水平对齐
      horizontalAlign: 'HorizontalTextAlignment.CENTER',
      //文本垂直对齐
      verticalAlign: 'VerticalTextAlignment.CENTER',
      //行距
      spacing: 1.5,
      //文本样式
      style: "global_text"
  },
  //变量或公式绑定
  // bindFunc: { upAny: "" }
  varUpFunc:''
}

export const addMouseListenerDefaultData = {
  myType: 'addMouseListener',
  key: createUuid(),
  target_name: "",
  //监听类型
  mouseType: 'EventMouseType.Up',
  //监听回调
  listener: '',
  option: {
    dragRange: -1,
    dragDirection: 'DragDirectionType.Normal'
  }
}

export const createParticleDefaultData:CreateParticleData = {
  myType:'ui_createParticle',
  key:createUuid(),
  //名字
  name: 'particle',
  //效果类型 Rain Wind Snow Fire
  type: 'ParticleType.RainSmallest',
  //图片资源ID
  res_id: '',
  //所属层
  in_node_name: '',
  //层级
  index: 1,
  //粒子总数（设置可以同时出现在这个事件中的粒子总数量，最大1000个）
  totalParticles: 200,
  //生命周期（粒子从出生到死亡的时间，最小0s，最多999s）
  life: {
    //基准值
    base: 6000,
    //偏移值
    var: 1000
  },
  //喷发速度（设置每秒钟从出生点喷发粒子数量，最快999999）
  emissionRate: 25,
  //发射角度（设置粒子出生时的发射角度，范围为0-360°）
  shootAngle: {
    base: 270,
    var: 0
  },
  //移动速度（设置粒子沿发射运动的速度，正数为向前发射，负数为向后发射，最小值-99999，最大值99999）
  moveSpeed: {
    base: 150,
    var: 30,
  },
  //持续时间（用于控制粒子效果的播放时长，负数表示永久播放，非负数表示粒子的播放时间，最小-1s，最大999s）
  duration: -1000,
  //粒子出生位置
  position: {
    xBase: 0,
    xVar: 40,
    yBase: 0,
    yVar: 60
  }
}

/**创建spine默认数据 */
export const createSkeletonDefaultData: CreateSkeletonData = {
  myType: 'Skeleton',
  key: createUuid(),
  in_node_name: '',
  //com_type：组件类型动画（固定），name：组件名字
  tab: { name: "Spine" },
  node: {
    //组件初始化是否显示
    active: true,
    //位置
    position: { x: 0, y: 0 },
    //组件缩放
    scale: { x: 100, y: 100 },
    //组件层级
    index: 0,
    active_condition: { condition_func: "" },
  },
  skeleton: {
    //皮肤数组，action_name为皮肤名，upAny为条件，没条件默认为"",例  [{ action_name: "default", upAny: "win.var_sample.default.aa>10" }，
    //                                                            { action_name: "angle", upAny: "win.var_sample.default.bb>10" }]
    skinData: [],
    //动画名称数组
    animationData: [],
    //播放模式 0：顺序播放  1：乱序播放
    type: 0,
    //所有动画的时间缩放率
    timeScale: 1,
    //动画循环次数，默认为 -1，表示无限循环
    loopCount: -1,
    //动画播放延迟，单位为毫秒
    playDelay: 0,
    //透明度（0~100）
    opacity: 100,
    //是否水平翻转
    horizontalFlip: false,
    //是否垂直翻转
    verticalFlip: false,
    //骨骼动画资源id
    res_id: "",
    destroyOnFinish: false,
  },
  transform: {
    //锚点
    anchor: { x: 0.5, y: 0.5 }
  },
}

export const createChangeSpineDefaultData: ChangeSpineData = {
  myType: 'act_changeSpine',
  key: createUuid(),
  //spine对象名
  target_name: "",
  data: {
      skeleton: {
          //动画名称数组
          animationData: [],
          //播放模式 0：顺序播放  1：乱序播放
          type: 1,
          //播放速度
          timeScale: 1,
          //循环次数
          loopCount: -1,
          //延迟时间
          playDelay: 0
      }
  }
}

/**环境数值条默认数据 */
export const createSpecialSliderDefaultData:CreateSpecialSlider = {
  myType: 'ui_createSpecialSlider',
  key: createUuid(),
  in_node_name:'',
  tab: { name: "UPSlider" },
  node: {
      position: { x: 0, y: 0 },
      rotation: { z:0 },
      scale: { x: 100, y: 100 },
      index: 0,
  },
  transform: {
      size: { width: 300, height: 30 },
      anchor: { x: 0.5, y: 0.5 }
  },
  sprite: {
      //背景图
      res_id:  ''
  },
  handle_button: {
      //正常态
      nRes_id: '',
      //点击态
      pRes_id: '',
      //悬停态
      hRes_id: '',
  },
  progress_sprite:{
      //前景图
      res_id: ""
  },
  //滑动条类型
  slider_type: ''
}

/**视频操作默认数据 */
export const videoControlDefaultData:VideoControlData = {
  myType: 'video_resumeAll',
  key: createUuid(),
}

/**视频操作默认数据 */
export const textUpdateDefaultData:TextUpdateData = {
  myType: 'textUpdate',
  key: createUuid(),
}

/**施加力默认数据 */
export const applyForceDefaultData: ApplyForceData = {
  myType: 'applyForce',
  key: createUuid(),
  angularDamping: 0,
  force: { x: 0, y: 0 },
  name: '',
  offset: { x: 0, y: 0 },
}

/**施加冲量默认数据 */
export const applyImpulseDefaultData: ApplyImpulseData = {
  myType: 'applyImpulse',
  key: createUuid(),
  angularDamping: 0,
  force: { x: 0, y: 0 },
  name: '',
  offset: { x: 0, y: 0 },
}

/**改变速度默认数据 */
export const setVelocityDefaultData: SetVelocityData = {
  myType: 'setVelocity',
  key: createUuid(),
  name: '',
  vel:{ x: 0, y: 0 },
}

/**改变速度默认数据 */
export const setAngVelDefaultData: SetAngVelData = {
  myType: 'setAngVel',
  key: createUuid(),
  name: '',
  angVel:0,
}

/**碰撞回调默认数据 */
export const createCollisionHandlerDefaultData: CreateCollisionHandlerData = {
  myType: 'createCollisionHandler',
  key: createUuid(),
  /**碰撞类型1 */
  type1: '',
  /**碰撞类型2 */
  type2: '',
  /**碰撞开始 */
  beginFunc: '',
  /**碰撞分离 */
  endFunc: '',
  /**碰撞之前 */
  preSolveFunc: '',
  /**碰撞时 */
  postSolveFunc: '',
}

export const addPostStepHandlerDefaultData: AddPostStepHandlerData = {
  myType: 'addPostStepHandler',
  key: createUuid(),
  func: '',
}

/**作弊检测默认数据 */
export const createCheatDetectDefaultData: CreateCheatDetectData = {
  myType: 'createCheatDetect',
  key: createUuid(),
  conditionId:'',
}

export {
  resourceDefaultData,
  videoButtonDefaultData,
  videoProgressBarDefaultData,
  layerDefaultData,
  textStyleDefaultData,
  imageDefaultData,
  textBoxDefaultData,
  ButtonDefaultData,
  BtnImageDefaultData,
  varItemDefaultData,
  inputModuleDefaultData,
  editBoxItemDefaultData,
  inputBoxBtnDefaultData,
  AddPartVarDefaultData,
  configOptionDefaultData,
  VarOperationDefaultChildrenData,
  VarOperationDefaultData,
  FunOperationDefaultData,
  GetValueDefaultData,
  ConditionDefaultData,
  ConditionIfBranch,
  ConditionElseBranch,
  ConditionItemDefaultData,
  FunctionDefaultData,
  OpenDialogDefaultData,
  CloseDialogDefaultData,
  InsertPlotDefaultData,
  JumpPlotDefaultData,
  RestartGameDefaultData,
  LogicalLockDefaultData,
  WhileDefaultData,
  BreakWhileDefaultData,
  ExitGameDefaultData,
  ChangeLayerDefaultData,
  ToggleLayerDefaultData,
  NumericalBarDefaultData,
  OptionsGroupDefaultData,
  optionDefaultData,
  BuyGoodsDefaultData,
  HandleFunctionDefaultData,
  HandleUIDefaultData,
  menuSetDefaultData,
  globalMusicDefaultData,
  delGlobalMusicDefaultData,
  audioDefaultData,
  delAudioDefaultData,
  handleVolumeDefaultData,
  handleAudioDefaultData,
  videoDefaultData,
  autoRunButtonDefaultData,
  videoCommonDefaultData,
  flickerDefaultData,
  shakeDefaultData,
  stopShakeDefaultData,
  ShowOrHiddenDefaultData,
  GameLockDefaultData,
  CreateChatDefaultData,
  CreateMessageDefaultData,
  ChatControlDefaultData,
  MessageClearDefaultData,
  CreateWorldDefaultData,
  CreateBodyDefaultData,
  CreateShapeDefaultData,
}
import type {
  AddLayerData, 
  TextStyleData, 
  ImageData,
  TextBoxData, 
  ButtonData,
  EditBoxItem,
  InputModuleData,
  AddPartVarData,
  VarOperationDataChildren,
  VarOperationData,
  FunOperationData,
  GetValueData,
  ConditionData,
  FunctionData,
  OpenDialogData,
  CloseDialogData,
  InsertPlotData,
  LogicalLockData,
  WhileData,
  ExitGameData,
  ChangeLayerData,
  ToggleLayerData,
  NumericalBarData,
  NumericalBarChildrenData,
  OptionsGroupData,
  BuyGoodsData,
  HandleFunctionData,
  HandleUIData,
  GlobalMusicData,
  DelGlobalMusicData,
  AudioData,
  HandleVolumeData,
  HandleAudioData,
  VideoData,
  AutoRunButtonData,
  FlickerData,
  ShakeScreenData,
  ShowOrHiddenData,
  MoveToData,
  ScaleToData,
  RotateToData,
  OpacityToData,
  FilterData,
  ChangeMaskData,
  FlipData,
  DelayData,
  ScrollViewData,
  VarDisplayData,
  AddMouseListenerData,
  OptionData,
  CreateParticleData,
  CreateSkeletonData,
  ChangeSpineData,
  CreateSpecialSlider,
  CommentData,
  CreateChatData,
  VideoControlData,
  ChatControlData,
  CreateMessageData,
  MessageClearData,
  CreateBodyData,
  CreateShapeData,
  ApplyForceData,
  ApplyImpulseData,
  SetVelocityData,
  SetAngVelData,
  CreateCollisionHandlerData,
  AddPostStepHandlerData,
  CreateCheatDetectData,
} from '@/types/modalType';
import {
  initVarOrArr,
  allTransFromCodeFn,
  getCodeString,
  deepMerge,
  particleEffectName,
  getBooleanfromAny,
  getRichTextLabelStringCode,
} from '@/common/index';
import { isBrowser } from '@/app/context/languageContext';
import languageData from '@/app/language';
import { 
  addMouseListenerDefaultData, 
  audioDefaultData, 
  autoRunButtonDefaultData, 
  ButtonDefaultData, 
  BuyGoodsDefaultData, 
  ChangeLayerDefaultData, 
  ChangeMaskDefaultData, 
  CloseDialogDefaultData, 
  // ConditionDefaultData, 
  delAudioDefaultData, 
  delayDefaultData, 
  ExitGameDefaultData, 
  FilterToDefaultData, 
  flickerDefaultData, 
  FlipDefaultData, 
  // FunctionDefaultData, 
  GetValueDefaultData, 
  globalMusicDefaultData, 
  handleAudioDefaultData, 
  HandleFunctionDefaultData, 
  HandleUIDefaultData, 
  handleVolumeDefaultData, 
  imageDefaultData, 
  editBoxItemDefaultData, 
  inputModuleDefaultData, 
  InsertPlotDefaultData, 
  JumpPlotDefaultData, 
  layerDefaultData,
  LogicalLockDefaultData, 
  MoveToDefaultData, 
  NumericalBarDefaultData, 
  OpcityToDefaultData, 
  OpenDialogDefaultData,
  optionDefaultData, 
  OptionsGroupDefaultData, 
  RotateToDefaultData, 
  ScaleToDefaultData, 
  scrollViewDefaultData, 
  shakeDefaultData, 
  ShowOrHiddenDefaultData, 
  textBoxDefaultData, 
  textStyleDefaultData, 
  ToggleLayerDefaultData, 
  varDisplayDefaultData, 
  videoDefaultData,
  CreateChatDefaultData,
  ChatControlDefaultData,
  CreateMessageDefaultData,
  MessageClearDefaultData,
  CreateWorldDefaultData,
  CreateBodyDefaultData,
  CreateShapeDefaultData,
  // WhileDefaultData 
} from './defaultData';
import { moduleList } from './variable';
import { merge } from 'lodash';

const language = isBrowser() && window.localStorage.getItem('language') || 'zh';
const text = languageData[language] || languageData.zh;

// 组件对象转成code
const layerTransFromCode = (params: AddLayerData) => {
  const data = deepMerge({...layerDefaultData}, JSON.parse(JSON.stringify(params)));

  const transformCode = `await win.ui_createCom({
  tab: {
    com_type: UIComType.Layer,
    name: '${data.tab.name}'
  },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },
    layer: Layers.Enum.UI_2D,
    index: ${data.node.index}
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${(data.transform.anchor.x)}, y: ${(data.transform.anchor.y)} }
  },
  in_node_name: '${data?.in_node_name}',
  isBlockEvent: ${!!params.isBlockEvent}
});\n`;
  return transformCode;
}
const textStyleTransFromCode = (params: TextStyleData) => {
  const data = deepMerge({...textStyleDefaultData}, params);

  const transformCode = `await win.createStyle({
  name: '${data.name}',
  font: '${data.font}',
  bold: ${data.bold},
  italic: ${data.italic},
  fontSize: ${data.fontSize},
  color: '${data.color}',
  speed: ${data.speed},
  strokeColor: '${data.strokeColor}',
  strokeWidth: ${data.strokeWidth},
  shadowColor: '${data.shadowColor}',
  shadowPos: { 
    x: ${data.shadowPos.x},
    y: ${data.shadowPos.y}
  }
});\n`;

  return transformCode;
}
const imageTransFromCode = (params: ImageData) => {
  console.log('----imageTransformCode.data', params);
  const data = merge(JSON.parse(JSON.stringify(imageDefaultData)), JSON.parse(JSON.stringify(params)));
  const transformCode = `await win.ui_createCom({
  in_node_name: '${data.in_node_name}',
  tab: {
    com_type: UIComType.Image,
    name: '${data.tab.name}'
  },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    scale: { x: ${data.node?.scale?.x}, y: ${data.node?.scale?.y} },
    layer: Layers.Enum.UI_2D,
    index: ${data.node.index},
    active_condition: { condition_func: ${(()=>{
        const arr = [params?.node?.active_condition?.condition_func,(params as any)?.node?.active_condition?.condition_func?.code,(params as any)?.node?.active_condition?.condition]
        let code = arr.find(item=>typeof item === 'string') || ''
        return code ? `()=>${code}` : "''"
    })()} },
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} }
  },
  sprite: {
    sizeMode: Sprite.SizeMode.TRIMMED,
    type: Sprite.Type.SIMPLE,
    opacity: ${data.sprite.opacity},
    horizontalFlip: ${data.sprite.horizontalFlip},
    verticalFlip: ${data.sprite.verticalFlip},
    res_id: '${data.sprite.res_id}',
    isBg: ${!!data?.sprite?.isBg},
    isLoop: ${getBooleanfromAny(params?.sprite?.isLoop,true)},
    rigidBody: ${getCodeString(params?.sprite?.rigidBody,1)},${params?.sprite?.name ? `\n    name: '${params?.sprite?.name}'`  : ''}
  },
  isBlockEvent: ${!!params?.isBlockEvent}
});\n`;

  return transformCode;
}

const richTextTransFromCode = (params: TextBoxData) => {
  console.log('----richTextTransformCode.data', params);
  const data = merge({...textBoxDefaultData}, JSON.parse(JSON.stringify(params)));
  const transformCode = `await win.ui_createCom({
  in_node_name: '${data.in_node_name}',
  tab: {
    com_type: UIComType.RichText,
    name: '${data.tab.name}'
  },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    layer: Layers.Enum.UI_2D,
    index: ${data.node.index},
    active_condition: { condition_func: ${(()=>{
      const arr = [params?.node?.active_condition?.condition_func,(params as any)?.node?.active_condition?.condition_func?.code,(params as any)?.node?.active_condition?.condition]
      let code = arr.find(item=>typeof item === 'string') || ''
      return code ? `()=>${code}` : "''"
    })()} },
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} }
  },
  label: {
    isInitPos: true,
    string: ${getRichTextLabelStringCode(params?.label?.string)},
    horizontalAlign: ${data.label.horizontalAlign},
    verticalAlign: ${data.label.verticalAlign},
    spacing: ${data.label.spacing}
  }
});\n`;

  return transformCode;
}
const buttonTransFromCode = (params: ButtonData) => {
  console.log('----buttonTransformCode.data', params);
  const data = merge(JSON.parse(JSON.stringify(ButtonDefaultData)), JSON.parse(JSON.stringify(params)));
  const transformCode = `await win.ui_createCom({
  in_node_name: '${data.in_node_name}',
  tab: {
    com_type: UIComType.Button,
    name: '${data.tab.name}'
  },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    scale: { x: ${data?.node?.scale?.x}, y: ${data?.node?.scale?.y} },
    layer: Layers.Enum.UI_2D,
    index: ${data.node.index},
    onClick: ${data.node.onClick ||  `''`},
    isSound: ${data.node.isSound},
    click_sound_resId: '${data.node.click_sound_resId}',
    click_sound_volume: ${data.node.click_sound_volume},
    active_condition: { condition_func: ${(()=>{
      const arr = [params?.node?.active_condition?.condition_func,(params as any)?.node?.active_condition?.condition_func?.code,(params as any)?.node?.active_condition?.condition]
      let code = arr.find(item=>typeof item === 'string') || ''
      return code ? `()=>${code}` : "''"
  })()} }
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} }
  },
  button: {
    content: ${getCodeString(data.button.content)},
    contentStyle: '${data.button.contentStyle}',
    nRes_id: '${data.button.nRes_id}',${params?.button?.nName ? `\n    nName: '${params?.button?.nName}',`  : ''}
    pRes_id: '${data.button.pRes_id}',${params?.button?.pName ? `\n    pName: '${params?.button?.pName}',`  : ''}
    hRes_id: '${data.button.hRes_id}',${params?.button?.hName ? `\n    hName: '${params?.button?.hName}',`  : ''}
  },
  isAlphaHit: ${data.isAlphaHit}
});\n`;
  console.log('-----transformData', transformCode);
  return transformCode;
}
const inputTransFromCode = (params: InputModuleData) => {
  console.log('----inputTransFromCode.params', params)
  const data = deepMerge({...inputModuleDefaultData}, JSON.parse(JSON.stringify(params)), editBoxItemDefaultData);
  let editBoxGroupCode = '';
  console.log('----inputTransformCode.data', data, inputModuleDefaultData);
  // var_valueOrArray: ${item.editBox.var_valueOrArray},
  //   var_typeName: '${item.editBox.var_typeName}',
  //   var_groupName: '${item.editBox.var_groupName}',
  //   var_valueName: '${item.editBox.var_valueName}',
  data.editBoxGroup.forEach((item: EditBoxItem) => {
    let saveValueFuncCode = '';
    if(!item.editBox.saveValueFunc && item.editBox.var_valueName) {
      const saveValueFuncStr = !item.editBox.var_typeName 
                          ? item.editBox.var_valueName 
                          : item.editBox.var_valueOrArray === 1
                            ? `win.${item.editBox.var_typeName}.${item.editBox.var_groupName}.${item.editBox.var_valueName}`
                            : `win.${item.editBox.var_typeName}.${item.editBox.var_groupName}[${item.editBox.var_valueName}]`;
      saveValueFuncCode = `(_value) => ${saveValueFuncStr} = _value`
    } else {
      saveValueFuncCode = item.editBox.saveValueFunc ? `(_value) => ${item.editBox.saveValueFunc} = _value` : `''`;
    }
    editBoxGroupCode+=`{
  transform: {
    size: {
      width: ${data.transform.size.width},
      height: 40,
    },
  },
  node: {
    position: {
      x: ${item.node.position.x}, 
      y: ${item.node.position.y}
    },
  },
  editBox: {
    inputStyle: '${item.editBox.inputStyle}',
    placeholder: '${item.editBox.placeholder || text.message15}',
    minLength: ${item.editBox.minLength},
    maxLength: ${item.editBox.maxLength},
    var_valueType: ${item.editBox.var_valueType},
    saveValueFunc: ${saveValueFuncCode},
  }
},`
  });
  const transformCode = `await win.ui_createEditBoxGroup({
  tab: {
    com_type: UIComType.Layer,
    name: '${data.tab.name}'
  },
  node: {
    active: ${data.node.active},
    index: ${data.node.index},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    layer: Layers.Enum.UI_2D
  },
  transform: {
    anchor: {
      x: ${data.transform.anchor.x},
      y: ${data.transform.anchor.y},
    },
    size: {
      width: ${data.transform.size.width},
      height: ${data.transform.size.height}
    }
  },
  errorTipStyle: '${data.errorTipStyle}',
  in_node_name: '${data.in_node_name}',
  editBoxGroup: [
    ${editBoxGroupCode}
  ],
  confirmButton: {
    node: {
      position: {
        x: ${data.confirmButton.node.position.x},
        y: ${data.confirmButton.node.position.y}
      },
      scale: { x: ${data.confirmButton?.node?.scale?.x}, y: ${data.confirmButton?.node?.scale?.y} },
      onClick: ${data.confirmButton.node.onClick ||  `''`},
    },
    transform: {
      size: {
        width: ${data.confirmButton.transform.size.width},
        height: ${data.confirmButton.transform.size.height}
      }
    },
    button: {
      nRes_id: '${data.confirmButton.button.nRes_id}',${data.confirmButton.button.nName ? `\n      nName: '${data.confirmButton.button.nName}',` : ''}
      hRes_id: '${data.confirmButton.button.hRes_id}',${data.confirmButton.button.hName ? `\n      hName: '${data.confirmButton.button.hName}',` : ''}
      pRes_id: '${data.confirmButton.button.pRes_id}',${data.confirmButton.button.pName ? `\n      pName: '${data.confirmButton.button.pName}',` : ''}
    }
  }
});\n`;
  return transformCode;
}
const addPartVarTransfromCode = (data: AddPartVarData) => {
  console.log('---addPartVarTransfromCode.data', data);
  const transformCode = `var ${data.name} = ${data.type === 1 ? data.value : `'${data.value}'`};\n`;

  return transformCode;
}
const varOperationTransfromCode = (data: VarOperationData) => {
  let transformCode = ``;
  data.data.forEach((item: VarOperationDataChildren) => {
    let varStr = initVarOrArr({
      type: item.type,
      varTypeName: item.varTypeName,
      typeGroup: item.typeGroup,
      typeKey: item.typeKey
    });
    console.log('--------varStr:', varStr);
    
    transformCode += item.operation ? `${varStr} ${item.operation} ` : varStr;
  })
  transformCode+=`;\n`;
  return transformCode;
}
const funOperationTransfromCode = (data: FunOperationData) => {
  let transformCode = ``;
  let str = initVarOrArr(data);

  transformCode += `${str} = `;
  switch (data.handleType) {
    case 'random':
      transformCode += `await win.random({min: ${data.minValue}, max: ${data.maxValue}})`
      break;
    case 'countMax':
      {
        let paramsArr: (number | string)[] = [];

        data.countArr.forEach(item => {
          paramsArr.push(initVarOrArr(item));
        })
        console.log('---paramsArr', paramsArr, paramsArr.join(','));
        transformCode += `Math.max(${paramsArr.join(',')})`
      }
      break;
    case 'countMin':
      {
        let paramsArr: (number | string)[] = [];

        data.countArr.forEach(item => {
          paramsArr.push(initVarOrArr(item));
        })
        console.log('---paramsArr', paramsArr, paramsArr.join(','));
        transformCode += `Math.min(${paramsArr.join(',')})`
      }
      break;
  }
  transformCode+=`;\n`;
  return transformCode;
}
const getValueTransfromCode = (params: GetValueData) => {
  console.log('---getValueTransfromCode', params);
  const data = {
    ...GetValueDefaultData,
    ...params
  }
  let transformCode = ``;
  let str = initVarOrArr(data);
  transformCode += `${str} = await win.getServerTime({
  timeType: TimeType.${data.valueType},
  isReturnLocal: ${data.isReturnLocal}
});\n`;

  return transformCode;
}
const conditionTransfromCode = (data: ConditionData) => {
  console.log('---conditionTransfromCode', data);
  let transformCode = ``;
  let elIfBranchCode = ``;
  let elseBranchCode = data.elseBranch.data ? `else {
${allTransFromCodeFn(data.elseBranch.children, moduleList)}
}` : '';

  data.elIfBranch.forEach(item => {
    elIfBranchCode+=`else if(${item.btnText}) {
${allTransFromCodeFn(item.children, moduleList)}
} `
  });

  transformCode += `if(${data.ifBranch.btnText}) {
${allTransFromCodeFn(data.ifBranch.children, moduleList)}
} ${elIfBranchCode} ${elseBranchCode}\n`
  return transformCode;
}
const functionTransfromCode = (data: FunctionData) => {
  console.log('---functionTransfromCode', data);
  const paramArr: string[] = [];

  data.params.forEach(item => {
    const rightCode = item.value === '' ? '' : (item.type === 1 ? `=${item.value}` : `='${item.value}'` );
    const value = `${item.key}${rightCode}`
    paramArr.push(value);
  })
  let transformCode = `async function ${data.name}(${paramArr.join(',')}) {
${allTransFromCodeFn(data.children, moduleList)}
}\n`;

  return transformCode;
}
const openDialogsTransfromCode = (params: OpenDialogData) => {
  const {roleSpine,...data1} = params
  const data = merge(JSON.parse(JSON.stringify(OpenDialogDefaultData)), JSON.parse(JSON.stringify(data1)));
  const {
    bottom,
    dialogContent,
    bg,
    roleNameContent,
    roleNameBG,
    roleAvatar } = data;
  console.log('------openDialogsTransfromCode.data', data);
  const isLink = !!params?.isLink
  const transformCode = `await win.sysdialog_On({
  res_id: '${data.res_id}',${isLink?`
  isLink: true,`:''}${!isLink?`
  bottom: {
    node: {
      position: { x: ${bottom.node.position.x}, y: ${bottom.node.position.y} }
    },
    transform: {
      size: { width: ${bottom.transform.size.width}, height: ${bottom.transform.size.height} }
    }
  },
  hasBg: ${data.hasBg},
  bg: {
    node: {
      position: { x: ${bg.node.position.x}, y: ${bg.node.position.y} },
      index: ${+bg?.node?.index || 0}
    },
    transform: {
      size: { width: ${bg.transform.size.width}, height: ${bg.transform.size.height} }
    },
    sprite: {
      opacity: ${bg.sprite.opacity},
      res_id: '${bg.sprite.res_id}'
    },
    isAlphaHit: ${bg.isAlphaHit}
  },
  hasRoleName: ${data.hasRoleName},
  roleNameBG: {
    node: {
      position: { x: ${roleNameBG.node.position.x}, y: ${roleNameBG.node.position.y} },
      index: ${+roleNameBG?.node?.index || 0}
    },
    transform: {
      size: { width: ${roleNameBG.transform.size.width}, height: ${roleNameBG.transform.size.height} }
    },
    sprite: {
      opacity: ${roleNameBG.sprite.opacity},
      res_id: '${roleNameBG.sprite.res_id}'
    }
  },
  roleNameContent: {
    node: {
      position: { x: ${roleNameContent.node.position.x}, y: ${roleNameContent.node.position.y} },
      index: ${+roleNameContent?.node?.index || 0}
    },
    transform: {
      size: { width: ${roleNameContent.transform.size.width}, height: ${roleNameContent.transform.size.height} }
    },
    label: {
      global_style_name: TextStyleData.style_global_dialog,
      color: '${roleNameContent.label.color}',
      string: ${getCodeString(roleNameContent.label.string)},
      font: '${roleNameContent.label.font}',
      fontSize: ${roleNameContent.label.fontSize},
      isBold: ${roleNameContent.label.isBold},
      isItalic: ${roleNameContent.label.isItalic}
    }
  },
  hasRoleAvatar: ${data.hasRoleAvatar},
${
    params.roleType !== 'spine'? `  roleAvatar: {
    node: {
      position: { x: ${roleAvatar?.node?.position?.x || 0}, y: ${roleAvatar?.node?.position?.y || 0} },
      index: ${+roleAvatar?.node?.index || 0}
    },
    transform: {
      size: { width: ${roleAvatar?.transform?.size?.width || 0}, height: ${roleAvatar?.transform?.size?.height || 0} }
    },
    sprite: {
      opacity: ${roleAvatar?.sprite?.opacity || 0},
      res_id: '${roleAvatar?.sprite?.res_id || ''}'
    }
  }`:`  roleType: 'spine',
  roleSpine: {
    node: {
      position: { x: ${roleSpine?.node?.position?.x || 0}, y: ${roleSpine?.node?.position?.y || 0} },
      scale: { x: ${roleSpine?.node?.scale?.x || 0}, y: ${roleSpine?.node?.scale?.y || 0} },
      index: ${+roleSpine?.node?.index || 0}
    },
    skeleton: {
      skinData: [${roleSpine?.skeleton?.skinData instanceof Array ? params.roleSpine.skeleton.skinData.map(item=>`{ action_name: ${getCodeString(item?.action_name,1)}, upFunc: ${(() => {
      let code = typeof item?.upFunc === 'string' ? item.upFunc : ''
      if (!code) { code = typeof (item?.upFunc as any)?.code === 'string' ? (item.upFunc as any).code : '' }
      if (!code) { code = typeof (item as any)?.upAny === 'string' ? (item as any).upAny : '' }
      return code ? `()=>${code}` : "''"
    })()}}`).join(','):''}],
      animationData: [${roleSpine?.skeleton?.animationData instanceof Array ? params.roleSpine.skeleton.animationData.map(item=>getCodeString(item,1)).join(','):''}],
      type: ${roleSpine?.skeleton?.type || 0},
      timeScale: ${roleSpine?.skeleton?.timeScale || 0},
      loopCount: ${roleSpine?.skeleton?.loopCount || 0},
      playDelay: ${roleSpine?.skeleton?.playDelay || 0},
      opacity: ${roleSpine?.skeleton?.opacity || 0},
      horizontalFlip: ${!!roleSpine?.skeleton?.horizontalFlip},
      verticalFlip: ${!!roleSpine?.skeleton?.verticalFlip},
      res_id: ${getCodeString(roleSpine?.skeleton?.res_id,1)},
    }
  }`},
  dialogContent: {
    node: {
      position: { x: ${dialogContent.node.position.x}, y: ${dialogContent.node.position.y} },
      index: ${+dialogContent?.node?.index || 0}
    },
    transform: {
      size: { width: ${dialogContent.transform.size.width}, height: ${dialogContent.transform.size.height} }
    },
    label: {
      global_style_name: TextStyleData.style_global_dialog,
      string: ${getCodeString(dialogContent.label.string)},
      horizontalAlign: ${(dialogContent.label.horizontalAlign)},
      verticalAlign: ${dialogContent.label.verticalAlign},
      spacing: ${dialogContent.label.spacing}
    }
  },
  dialogType: ${data.dialogType},
  hasHideBtn: ${!!data.hasHideBtn},${data.hasHideBtn?`
  hideDialogBtn:{
    node: {
      position: { x: ${data.hideDialogBtn?.node?.position?.x || 0}, y: ${data.hideDialogBtn?.node?.position?.y || 0} },
      scale: { x: ${data.hideDialogBtn?.node?.scale?.x || 0}, y: ${data.hideDialogBtn?.node?.scale?.x || 0} }
    },
    transform: {
      anchor: { x: 0.5, y: 0.5 }
    },
    button: {
      content: ${getCodeString(data.hideDialogBtn?.button?.content,1)},
      contentStyle: ${getCodeString(data.hideDialogBtn?.button?.contentStyle,1)},
      nRes_id: ${getCodeString(data.hideDialogBtn?.button?.nRes_id,1)},
      pRes_id: ${getCodeString(data.hideDialogBtn?.button?.pRes_id,1)},
      hRes_id: ${getCodeString(data.hideDialogBtn?.button?.hRes_id,1)},
      content2: ${getCodeString(data.hideDialogBtn?.button?.content2,1)},
      nRes_id2: ${getCodeString(data.hideDialogBtn?.button?.nRes_id2,1)},
      pRes_id2: ${getCodeString(data.hideDialogBtn?.button?.pRes_id2,1)},
      hRes_id2: ${getCodeString(data.hideDialogBtn?.button?.hRes_id2,1)} 
    }
  },`:''}
  hasAutoBtn: ${!!data.hasAutoBtn},${data.hasAutoBtn?`
  autoRunBtn:{
    node: {
      position: { x: ${data.autoRunBtn?.node?.position?.x || 0}, y: ${data.autoRunBtn?.node?.position?.y || 0} },
      scale: { x: ${data.autoRunBtn?.node?.scale?.x || 0}, y: ${data.autoRunBtn?.node?.scale?.x || 0} }
    },
    transform: {
      anchor: { x: 0.5, y: 0.5 }
    },
    button: {
      contentStyle: ${getCodeString(data.autoRunBtn?.button?.contentStyle,1)},
      content: ${getCodeString(data.autoRunBtn?.button?.content,1)},
      pRes_id: ${getCodeString(data.autoRunBtn?.button?.pRes_id,1)},
      nRes_id: ${getCodeString(data.autoRunBtn?.button?.nRes_id,1)},
      hRes_id: ${getCodeString(data.autoRunBtn?.button?.hRes_id,1)},
      content2: ${getCodeString(data.autoRunBtn?.button?.content2,1)},
      nRes_id2: ${getCodeString(data.autoRunBtn?.button?.nRes_id2,1)},
      hRes_id2: ${getCodeString(data.autoRunBtn?.button?.hRes_id2,1)},
      pRes_id2: ${getCodeString(data.autoRunBtn?.button?.pRes_id2,1)},
    }
  },`:''}`:`
  roleNameContent: {
    label: {
      global_style_name: TextStyleData.style_global_dialog,
      string: ${getCodeString(roleNameContent.label.string)},
    }
  },
  dialogContent: {
    label: {
      global_style_name: TextStyleData.style_global_dialog,
      string: ${getCodeString(dialogContent.label.string)},
    }
  },`}
  audio_id: '${data.audio_id}',
  audio_volume: ${data.audio_volume},
});\n`;

  return transformCode;
}
const closeDialogsTransfromCode = (params: CloseDialogData) => {
  const data = {
    ...CloseDialogDefaultData,
    ...params
  };
  const durationStr = data.effectType !== 'ActionEffectType.none' ? `\n  duration: ${data.duration}` : '';
  const transformCode = `await win.sysdialog_Off({
  effectType: ${data.effectType},${durationStr}
});\n`;

  return transformCode;
}
const insertPlotTransfromCode = (params: InsertPlotData) => {
  const data = deepMerge({...InsertPlotDefaultData}, params);
  const durationStr = data.effectType !== 'ActionEffectType.none' ? `\n  duration: ${data.duration}` : '';
  const transformCode = `await win.as_display({
  to_resId: '${data.to_resId}',
  effectType: ${data.effectType},${durationStr}
});\n`;

  return transformCode;
}
const jumpPlotTransfromCode = (params: InsertPlotData) => {
  const data = deepMerge({...JumpPlotDefaultData}, params);
  const durationStr = data.effectType !== 'ActionEffectType.none' ? `\n  duration: ${data.duration}` : '';
  const transformCode = `await win.as_jump({
  to_resId: '${data.to_resId}',
  effectType: ${data.effectType},${durationStr}
});\n`;
  
  return transformCode;
}
const restartGameTransfromCode = () => {
  const transformCode = `await win.restart();\n`;
  
  return transformCode;
}
const LogicalLockTransfromCode = (params: LogicalLockData) => {
  const data = deepMerge({...LogicalLockDefaultData}, params);
  const transformCode = `await win.createLock({
  productId: '${data.productId}'
});\n`;
  
  return transformCode;
}
const whileTransfromCode = (data: WhileData) => {
  // const data = deepMerge({...WhileDefaultData}, params);
  const transformCode = `while(${data.ifBranch.btnText}) {
${allTransFromCodeFn(data.ifBranch.children, moduleList)}
}\n`;
  
  return transformCode;
}
const breakWhileTransfromCode = () => {
  const transformCode = `break;\n`;
  
  return transformCode;
}
const exitGameTransfromCode = (params: ExitGameData) => {
  console.log('------exitGameTransfromCode.data:', params);
  const data = deepMerge({...ExitGameDefaultData}, JSON.parse(JSON.stringify(params)));
  const transformCode = `await win.ui_createExitButton({
  in_node_name: '${data.in_node_name}',
  tab: { name: '${data.tab.name}' },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    scale: { x: ${data.node?.scale?.x}, y: ${data.node?.scale?.y} },
    index: ${data.node.index},
    active_condition: { condition_func: ${(()=>{
      const arr = [params?.node?.active_condition?.condition_func,(params as any)?.node?.active_condition?.condition_func?.code,(params as any)?.node?.active_condition?.condition]
      let code = arr.find(item=>typeof item === 'string') || ''
      return code ? `()=>${code}` : "''"
    })()} },
  },
  transform: {
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} },
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height } }
  },
  button: {
    nRes_id: '${data.button.nRes_id}',${params?.button?.nName ? `\n    nName: '${params?.button?.nName}',`  : ''}
    pRes_id: '${data.button.pRes_id}',${params?.button?.pName ? `\n    pName: '${params?.button?.pName}',`  : ''}
    hRes_id: '${data.button.hRes_id}',${params?.button?.hName ? `\n    hName: '${params?.button?.hName}',`  : ''}
  },
  isAlphaHit: ${data.isAlphaHit}
});\n`;

  return transformCode;
}
const changeLayerTransfromCode = (params: ChangeLayerData) => {
  console.log('-----changeLayerTransfromCode.data:', params);
  const data = deepMerge({...ChangeLayerDefaultData}, params);
  const transformCode = `await win.act_changeIndex({
  target_name: '${data.target_name}',
  indexTo: ${data.indexTo}
});\n`;

  return transformCode;
}
const toggleLayerTransfromCode = (params: ToggleLayerData) => {
  console.log('-----toggleLayerTransfromCode.data:', params);
  const data = deepMerge({...ToggleLayerDefaultData}, params);
  const transformCode = `await win.act_toggleLayer({
  canskip: ${data.canskip},
  duration: ${data.duration},
  target1: '${data.target1}',
  target2: '${data.target2}'
});\n`;

  return transformCode;
}

function formatObjFn(data: NumericalBarChildrenData) {
  const obj = data?.obj || ''
  const key = data?.key === undefined ? 0 : data.key
  if(obj?.indexOf('win.var_') > -1) { 
    return `${obj}.${key}`
  } else if(obj?.indexOf('win.array_') > -1) {
    return `${obj}[${key}]`
  } else {
    return key
  }
}
const numcericalBarTransfromCode = (params: NumericalBarData) => {
  console.log('-----numcericalBarTransfromCode.data:', params);
  const data = deepMerge({...NumericalBarDefaultData}, JSON.parse(JSON.stringify(params)));
  const maxFuncData = !data.max_func?.key && (data.maxNum?.key || data.maxNum?.key === 0) ? formatObjFn(data.maxNum) : formatObjFn(data.max_func);
  const minFuncData = !data.min_func?.key && (data.minNum?.key || data.minNum?.key === 0) ? formatObjFn(data.minNum) : formatObjFn(data.min_func);
  const numFuncData = !data.num_func?.key && (data.num?.key || data.num?.key === 0) ? formatObjFn(data.num) : formatObjFn(data.num_func);
  const transformCode = `await win.ui_createPercentage({
  in_node_name: '${data.in_node_name}',
  tab: { name: '${data.tab.name}' },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    scale: { x: 100, y: 100 },
    index: ${data.node.index}
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} }
  },
  sprite: { res_id: '${data.sprite.res_id}' },
  max_func: ${maxFuncData ? `() => ${maxFuncData}` : `() => 0` },
  min_func: ${minFuncData ? `() => ${minFuncData}` : `() => 0` },
  num_func: ${numFuncData ? `() => ${numFuncData}` : `() => 0` },
});\n`;

  return transformCode;
}
const optionsGroupTransformCode = (params: OptionsGroupData) => {
  console.log('------OptionsGroupTransformCode.data:', params);
  const data = deepMerge({...OptionsGroupDefaultData}, JSON.parse(JSON.stringify(params)), optionDefaultData);
  let timerCode = data.isUseTimer 
  ? `timer: {
    time: ${data.timer.time},
    styleType: ${data.timer.styleType},
    progress_ResId: '${data.timer.progress_ResId}',
    progress_bg_ResId: '${data.timer.progress_bg_ResId}',
    node: {
      position: { x: ${data.timer.node.position.x}, y: ${data.timer.node.position.y} },
    },
    transform: {
      size: { width: ${data.timer.transform.size.width}, height: ${data.timer.transform.size.height} },
    },
    fontSize: ${data.timer.fontSize},
    color: '${data.timer.color}',
    overFunc: ${data.timer.overFunc || `''`},
  },`
  : '';
  let optionsCode = `optionGroup: [`;

  data.optionGroup.forEach((item: OptionData) => {
    console.log('------condition---', item);
    const conditionFuncData = !item.node.active_condition.condition_func && item.node.active_condition.condition 
                                ? item.node.active_condition.condition
                                : item.node.active_condition.condition_func;
    const conditionFuncCode = conditionFuncData ? `() => ${conditionFuncData}` : `''`;

    optionsCode += `\n  {
    node: {
      position: { x: ${item.node.position.x}, y: ${item.node.position.y} },
      active_condition: { condition_func: ${conditionFuncCode} },
      onClick: ${item.node.onClick || `''`},
    },
    transform: {
      size: { width: ${item.transform.size.width}, height: ${item.transform.size.height} }
    },
    button: {
      nRes_id: ${getCodeString(item.button.nRes_id,1)},
      pRes_id: ${getCodeString(item.button.pRes_id,1)},
      hRes_id: ${getCodeString(item.button.hRes_id,1)},
      richContent: ${getCodeString(item.button.richContent)},
    },
    productId: '${item.productId ? item.productId : ''}',
  },`;
  })
  optionsCode += `],`;

  let transformCode = `await win.ui_createOptionGroup({
  in_node_name: '${data.in_node_name}',
  tab: { name: '${data.tab.name}', },
  node: {
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    index: ${data.node.index},
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} },
  },
  isUseTimer: ${data.isUseTimer},
  ${timerCode}
  ${optionsCode}
  isSound: ${data.isSound},
  click_sound_resId: '${data.click_sound_resId}',
  click_sound_volume: ${data.click_sound_volume},
  isAlphaHit: ${data.isAlphaHit}
});\n`;

  return transformCode;
}
const buyGoodsTransformCode = (params: BuyGoodsData) => {
  console.log('-------BuyGoodsTransformCode.data：', params);
  const data = deepMerge({...BuyGoodsDefaultData}, JSON.parse(JSON.stringify(params)));
  let transform = `await win.ui_createBuyButton({
  in_node_name: '${data.in_node_name}',
  tab: { name: '${data.tab.name}' },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    scale: { x: ${data.node?.scale?.x}, y: ${data.node?.scale?.y} },
    index: ${data.node.index},
    active_condition: { condition_func: ${(()=>{
      const arr = [params?.node?.active_condition?.condition_func,(params as any)?.node?.active_condition?.condition_func?.code,(params as any)?.node?.active_condition?.condition]
      let code = arr.find(item=>typeof item === 'string') || ''
      return code ? `()=>${code}` : "''"
    })()} },
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} }
  },
  button: {
    nRes_id: ${getCodeString(data.button.nRes_id,1)},${params?.button?.nName ? `\n    nName: '${params?.button?.nName}',`  : ''}
    hRes_id: ${getCodeString(data.button.hRes_id,1)},${params?.button?.hName ? `\n    hName: '${params?.button?.hName}',`  : ''}
    pRes_id: ${getCodeString(data.button.pRes_id,1)},${params?.button?.pName ? `\n    pName: '${params?.button?.pName}',`  : ''}
    dRes_id: ${getCodeString(data.button.dRes_id,1)},${params?.button?.dName ? `\n    dName: '${params?.button?.dName}',`  : ''}
  },
  productId: '${data.productId}',
  isAlphaHit: ${data.isAlphaHit}
});\n`;

  return transform
}
const handleFunctionTransformCode = (params: HandleFunctionData) => {
  console.log('-------handleFunctionTransformCode.data:', params);
  const data = {
    ...HandleFunctionDefaultData,
    ...params
  };
  // const data = deepMerge({...HandleFunctionDefaultData}, params);
  const typeCode = data.handleType === 1 ? 'await ' : '';
  let paramsCode = ``;

  if(data.params.length > 0) {
    let arr = data.params.map(item => {
      return item.type === 1 ? item.value : `'${item.value}'`
    });

    paramsCode = arr.join(',');
  }
  const transformCode = `${typeCode}${data.name}(${paramsCode});\n`;

  return transformCode;
}
const handleUITransformCode = (params: HandleUIData & { recordType: number }) => {
  console.log('------handleUITransformCode.data:', params);
  const data = {
    ...HandleUIDefaultData,
    ...params
  };
  let transformCode = ``;

  switch (data.myType) {
    case 'ui_removeCurrentUI':
      transformCode += `await win.ui_removeCurrentUI();\n`
      break;
    default:
      transformCode += `await win.${data.myType}({
  name: '${data.name}',
  uiId: '${data.uiId}'${!data.showData.type ? '' : `,\n  showData: { type: ${data.showData.type} }` }
});\n`
      break;
  }

  return transformCode;
}
const globalMusicTransformCode = (params: GlobalMusicData) => {
  const data = {
    ...globalMusicDefaultData,
    ...params
  };
  let transformCode = `win.audio_playBGM({
  res_id: '${data.res_id}',
  volume: ${data.volume},
  effectType: ${data.effectType},${ data.effectType === 'ActionEffectType.fadein' ? `\n  duration: ${data.duration}` : '' }
});\n`;

  return transformCode;
}
const delGlobalMusicTransformCode = (params: DelGlobalMusicData) => {
  const data = {
    ...delAudioDefaultData,
    ...params
  }
  let transformCode = `win.audio_stopBGM({
  effectType: ${data.effectType},${ data.effectType === 'ActionEffectType.fadeout' ? `\n  duration: ${data.duration}` : '' }
});\n`;
  
  return transformCode;
}
const audioTransformCode = (params: AudioData) => {
  const data = {
    ...audioDefaultData,
    ...params
  }
  let transformCode = `win.audio_playAudio({
  name: '${data.name}',
  res_id: '${data.res_id}',
  volume: ${data.volume},
  loop: ${data.loop},
  effectType: ${data.effectType},${ data.effectType === 'ActionEffectType.fadein' ? `\n  duration: ${data.duration}` : '' }
});\n`;

  return transformCode;
}
const delAudioTransformCode = (params: AudioData) => {
  const data = {
    ...delAudioDefaultData,
    ...params
  }
  let transformCode = `win.audio_stopAudio({
  name: '${data.name || ''}',
  effectType: ${data.effectType},${ data.effectType === 'ActionEffectType.fadeout' ? `\n  duration: ${data.duration}` : '' }
});\n`;

  return transformCode;
}
const handleVolumeTransformCode = (params: HandleVolumeData) => {
  const data = {
    ...handleVolumeDefaultData,
    ...params
  }
  let transformCode = `win.audio_volumeTo({${data.name ? `\n  name: '${data.name}',` : ''}
  volume: ${data.volume},
  duration: ${data.duration}
});\n`;

  return transformCode;
}
const handleAudioTransformCode = (params: HandleAudioData) => {
  const data = {
    ...handleAudioDefaultData,
    ...params
  }
  let transformCode = `win.${data.myType}({
  name: '${data.name}'
});\n`;

  return transformCode;
}
const videoTransformCode = (params: VideoData) => {
  const data = deepMerge({...videoDefaultData}, JSON.parse(JSON.stringify(params)), {frame_events: []});
  let frameEventsCode = '';

  data.frame_events.forEach((item: any) => {
    frameEventsCode += `\n  {
    eventName: '${item.eventName}',
    time: ${item.time},
    event: ${item.event || `''`}
  },`
  })
  let transformCode = `${params?.myIsAwait ? 'await ': ''}win.playVideo({
  name: '${data.name}',
  res_id: '${data.res_id}',
  volume: ${data.volume},
  canskip: ${data.canskip},
  loop: ${!!data.loop},
  in_node_name: ${getCodeString(data.in_node_name,1)},
  index: ${data.index},
  frame_events: [${frameEventsCode}]
});\n`;

  return transformCode;
}

const autoRunButtonTransformCode = (params: AutoRunButtonData) => {
  console.log('----autoRunButtonTransformCode.data', params);
  const data = merge(JSON.parse(JSON.stringify(autoRunButtonDefaultData)), JSON.parse(JSON.stringify(params)));
  const transformCode = `await win.ui_createAutoRunButton({
  in_node_name: '${data.in_node_name}',
  tab: {
    name: '${data.tab?.name}'
  },
  node: {
    active: ${data.node?.active},
    position: { x: ${data.node?.position?.x}, y: ${data.node?.position?.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    scale: { x: ${data.node?.scale?.x}, y: ${data.node?.scale?.y} },
    index: ${data.node?.index},
    isSound: ${data.node?.isSound},
    click_sound_resId: '${data.node?.click_sound_resId}',
    click_sound_volume: ${data.node?.click_sound_volume},
    active_condition: { condition_func: ${(()=>{
      const arr = [params?.node?.active_condition?.condition_func,(params as any)?.node?.active_condition?.condition_func?.code,(params as any)?.node?.active_condition?.condition]
      let code = arr.find(item=>typeof item === 'string') || ''
      return code ? `()=>${code}` : "''"
    })()} },
  },
  transform: {
    anchor: { x: ${data.transform?.anchor?.x}, y: ${data.transform?.anchor?.y} }
  },
  button: {
    content: ${getCodeString(data?.button?.content,1)},
    content2: ${getCodeString(data?.button?.content2,1)},
    contentStyle: ${getCodeString(data?.button?.contentStyle,1)},
    nRes_id: ${getCodeString(data?.button?.nRes_id,1)},${data?.button?.nName ? `\n    nName: '${data?.button?.nName}',` : ''}
    hRes_id: ${getCodeString(data?.button?.hRes_id,1)},${data?.button?.hName ? `\n    hName: '${data?.button?.hName}',` : ''}
    pRes_id: ${getCodeString(data?.button?.pRes_id,1)},${data?.button?.pName ? `\n    pName: '${data?.button?.pName}',` : ''}
    nRes_id2: ${getCodeString(data?.button?.nRes_id2,1)},${data?.button?.nName2 ? `\n    nName2: '${data?.button?.nName2}',` : ''}
    hRes_id2: ${getCodeString(data?.button?.hRes_id2,1)},${data?.button?.hName2 ? `\n    hName2: '${data?.button?.hName2}',` : ''}
    pRes_id2: ${getCodeString(data?.button?.pRes_id2,1)},${data?.button?.pName2 ? `\n    pName2: '${data?.button?.pName2}',` : ''}
  },
  switch: ${data.switch},
  isAlphaHit: ${data.isAlphaHit}
});\n`;

  return transformCode;
}

const flickerTransformCode = (params:FlickerData) =>{
  console.log('----flickerTransformCode.data', params);
  const data = {
    ...flickerDefaultData,
    ...params
  };
  const transformCode = `win.act_Flicker({
  r:${data.r},
  g:${data.g},
  b:${data.b},
  num:${data.num},
  opacity:${data.opacity},
  duration:${data.duration},
  canskip:${data.canskip}
});\n`;
  return transformCode;
}

const shakeTransformCode = (params:ShakeScreenData) =>{
  console.log('----shakeTransformCode.data', params);
  const data = {
    ...shakeDefaultData,
    ...params
  };
  const transformCode = `win.act_shakeScreen({
  strength:${data.strength},
  speed:${data.speed},
  minAngle:${data.minAngle},
  maxAngle:${data.maxAngle},
  shakeOverType:${data.shakeOverType},
  duration:${data.duration},
  canskip:${data.canskip}
});\n`;
  return transformCode;
}

const stopShakeTransformCode = () =>{
  const transformCode = `win.stop_shakeScreen();\n`;
  return transformCode;
}
const gameLockTransformCode = () => {
  const transformCode = `await win.createGameLock();\n`;

  return transformCode;
}
const commentTransformCode = (params: CommentData) => {
  const transformCode = `/*
${params.value}
*/\n`;

  return transformCode;
}
const createChatTransformCode = (params: CreateChatData) => {
  const data = deepMerge({...CreateChatDefaultData}, params);

  const transformCode = `await win.createChat({
  tab: { name: '${data.tab.name}' },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },
    index: ${data.node.index}
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${(data.transform.anchor.x)}, y: ${(data.transform.anchor.y)} }
  },
  in_node_name: '${data?.in_node_name}',
  sort: ${data.sort}
});\n`;
  return transformCode;
}
const chatControlTransformCode = (params: ChatControlData) => {
  const data = deepMerge({...ChatControlDefaultData}, params);
  let transformCode = ``;

  switch (data.myType) {
    case 'chatOff':
      transformCode = `await win.chatOff({
  name: '${data.name}',
  effect: ${data.effect},${ data.effect === 'ActionEffectType.opacity' ? `\n  duration: ${data.duration}` : '' }
});\n`;
      break;
    case 'chatClear':
      transformCode = `await win.chatClear({
  name: '${data.name}'
});\n`
      break;
    default:
      transformCode = `await win.chatOn({
  name: '${data.name}',
  effect: ${data.effect},${ data.effect === 'ActionEffectType.opacity' ? `\n  duration: ${data.duration}` : '' }
});\n`;
      break;
  }

  return transformCode
}
const createMessageTransformCode = (params: CreateMessageData) => {
  const data = deepMerge({...CreateMessageDefaultData}, params);

  let transformCode = `await win.createMessage({
  tab: { name: '${data.tab.name}' },
  in_node_name: '${data.in_node_name}',
  mode: ${data.mode},
  effect: ${data.effect},
  duration: ${data.duration},
  hasRoleName: ${data.hasRoleName},${data.hasRoleName 
  ? `\n  roleName: '${data.roleName}',
  roleNameStyle: '${data.roleNameStyle}',`
  : ''}
  hasRoleAvatar: ${data.hasRoleAvatar},${data.hasRoleAvatar
  ? `\n  roleAvatarResId: '${data.roleAvatarResId}',`
  : ''}
  type: ${data.type},${data.type === 'ChatMessageType.Pic'
  ? `\n  picResId: '${data.picResId}',
  picScale: ${data.picScale},`
  : `\n  bgColor: '${data.bgColor}',
  bgOpacity: ${data.bgOpacity},
  content: ${getCodeString(data.content)},`}
  canBlock: ${data.canBlock},
  isCompact: ${data.isCompact},
  onClick: ${data.onClick || `''`}
});\n`;

  return transformCode;
}

const messageClearTransformCode = (params: MessageClearData) => {
  const data = deepMerge({...MessageClearDefaultData}, params);

  const transformCode = `await win.messageClear({
  name: '${data.name}',
  id: '${data.id}'
});\n`;

  return transformCode;
}

const createWorldTransformCode = (params: CreateChatData) => {
  const data = deepMerge({...CreateWorldDefaultData}, params);
  
  const transformCode = `await win.createWorld({
  gravity: { x: ${data.gravity.x}, y: ${data.gravity.y} },
  damping: ${data.damping},
});\n`;
  
  return transformCode;
}
const createBodyTransformCode = (params: CreateBodyData) => {
  const data = deepMerge({...CreateBodyDefaultData}, params);
  let modelCode = ``;

  switch (data.model) {
    case 'circle':
      modelCode = `radius: ${data.radius},`;
      break;
    case 'box':
      modelCode = `width: ${data.width},\n  height: ${data.height},`;
      break;
    case 'segment':
      modelCode = `start: { x: ${data.start.x}, y: ${data.start.y} },\n  end: { x: ${data.end.x}, y: ${data.end.y},`;
      break;
  }
  const transformCode = `await win.createBody({
  tab: { name: '${data.tab.name}' },
  type: '${data.type}',
  model: '${data.model}',
  ${modelCode}
  mass: ${data.mass},
  linearVelocity: { x: ${data.linearVelocity.x}, y: ${data.linearVelocity.y} },
  angularVelocity: ${data.angularVelocity},
});\n`;
  
  return transformCode;
}
const createShapeTransformCode = (params: CreateShapeData) => {
  const data = deepMerge({...CreateShapeDefaultData}, params);
  let modelCode = ``;

  switch (data.type) {
    case 'circle':
      modelCode = `radius: ${data.radius},`;
      break;
    case 'box':
      modelCode = `width: ${data.width},\n  height: ${data.height},`;
      break;
    case 'segment':
      modelCode = `radius: ${data.radius},\n  start: { x: ${data.start.x}, y: ${data.start.y} },\n  end: { x: ${data.end.x}, y: ${data.end.y},`;
      break;
  }

  const transformCode = `await win.createShape({
  tab: { name: '${data.tab.name}' },
  type: '${data.type}',
  ${modelCode}
  offset: { x: ${data.offset.x}, y: ${data.offset.y} },
  body: '${data.body}',
  restitution: ${data.restitution},
  friction: ${data.friction},
  collisionType: '${data.collisionType}',
  group: ${data.group},
  layer: ${data.layer},
});\n`;
  
  return transformCode;
}

export const actShowTransformCode = (params:ShowOrHiddenData)=> {
  const data = {
    ...ShowOrHiddenDefaultData,
    ...params
  };
  const transformCode = `win.${data.myType}({
  target_name: '${data.target_name}',
  effectType: ${data.effectType},
  duration: ${data.duration},
  canskip: ${data.canskip}
});\n`;
    return transformCode;
}

export const actMoveToTransformCode = (params:MoveToData)=> {
  const data = deepMerge({...MoveToDefaultData}, params);
  const transformCode = `win.act_moveTo({
  target_name: '${data.target_name}',
  toPos: { x: ${data.toPos.x}, y: ${data.toPos.y} },
  ease: ${data.ease},
  duration: ${data.duration},
  canskip: ${data.canskip}
});\n`;
    return transformCode;
}

export const actScaleToTransformCode = (params:ScaleToData)=> {
  const data = deepMerge({...ScaleToDefaultData}, params);
  const transformCode = `win.act_scaleTo({
  target_name: '${data.target_name}',
  toScale: { sx: ${data.toScale.sx}, sy: ${data.toScale.sy} },
  ease: ${data.ease},
  duration: ${data.duration},
  canskip: ${data.canskip}
});\n`;
    return transformCode;
}

export const actRotateToTransformCode = (params:RotateToData)=> {
  const data = {
    ...RotateToDefaultData,
    ...params
  }
  const transformCode = `win.act_rotateTo({
  target_name: '${data.target_name}',
  rotationTo: ${data.rotationTo},
  ease: ${data.ease},
  duration: ${data.duration},
  canskip: ${data.canskip}
});\n`;
    return transformCode;
}

export const actOpacityToTransformCode = (params:OpacityToData)=> {
  const data = {
    ...OpcityToDefaultData,
    ...params
  }
  const transformCode = `win.act_opacityTo({
  target_name: '${data.target_name}',
  opacityTo: ${data.opacityTo},
  ease: ${data.ease},
  duration: ${data.duration},
  canskip: ${data.canskip}
});\n`;
    return transformCode;
}

export const actFilterTransformCode = (params:FilterData)=> {
  const data = {
    ...FilterToDefaultData,
    ...params
  };
  const transformCode = `win.act_filter({
  target_name: '${data.target_name}',
  type: ${data.type},
  args: ${data.args},
  duration: ${data.duration},
  canskip: ${data.canskip}
});\n`;
    return transformCode;
}

export const actChangeMaskTransformCode = (params:ChangeMaskData)=> {
  const data = {
    ...ChangeMaskDefaultData,
    ...params
  }
  const transformCode = `win.${data.myType}({
  target_name: '${data.target_name}',
  r:${data.r},
  g:${data.g},
  b:${data.b},
  opacity:${data.opacity},
  duration: ${data.duration},
  canskip: ${data.canskip}
});\n`;
    return transformCode;
}

export const actFlipTransformCode = (params:FlipData)=> {
  const data = {
    ...FlipDefaultData,
    ...params
  }
  const transformCode = `win.act_flip({
  target_name: '${data.target_name}',
  horizontalFlip:${data.horizontalFlip},
  verticalFlip:${data.verticalFlip}
});\n`;
    return transformCode;
}

export const actDelayTransformCode = (params:DelayData)=> {
  const data = {
    ...delayDefaultData,
    ...params
  };
  const transformCode = `await win.act_delay({
  duration:${data.duration}
});\n`;
    return transformCode;
}

export const scrollViewTransformCode = (params:ScrollViewData)=>{
  const data = deepMerge({...scrollViewDefaultData}, params);
  const transformCode =`await win.ui_createCom({
  in_node_name: '',
  tab: {
    com_type: ${data.tab.com_type},
    name: ${getCodeString(data.tab.name,1)}
  },
  node: {
    active: ${data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y}, z: ${data.node.position.z} },
    layer: ${data.node.layer},
    index: ${data.node.index}
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} }
  },
  scrollView: {
    horizontal: ${data.scrollView.horizontal},
    vertical: ${data.scrollView.vertical},
  },
  content_Tf: {
    size: { width: ${data.content_Tf.size.width}, height: ${data.content_Tf.size.height} }
  },
  content_pos:{
    position: { x: ${data.content_pos.position.x}, y: ${data.content_pos.position.y}, z: ${data.content_pos.position.z} }
  }
});\n`
  return transformCode;
}

export const createVarDisplayTransformCode = (params: VarDisplayData) => {
  // console.log('params',params)
  const data = merge(JSON.parse(JSON.stringify(varDisplayDefaultData)), JSON.parse(JSON.stringify(params)));
  const transformCode = `await win.ui_createVarDisplay({
  in_node_name: ${getCodeString(data.in_node_name,1)},
  tab: {  name: ${getCodeString(data.tab.name,1)} },
  node: {
    active: ${!!data.node.active},
    position: { x: ${data.node.position.x}, y: ${data.node.position.y} },${params?.node?.rotation?.z ? `
    rotation: { z: ${params?.node.rotation.z} },` : ''}
    index: ${data.node.index},
    active_condition: { condition_func: ${(()=>{
      const arr = [params?.node?.active_condition?.condition_func,(params as any)?.node?.active_condition?.condition_func?.code,(params as any)?.node?.active_condition?.condition]
      let code = arr.find(item=>typeof item === 'string') || ''
      return code ? `()=>${code}` : "''"
  })()} }
  },
  transform: {
    size: { width: ${data.transform.size.width}, height: ${data.transform.size.height} },
    anchor: { x: ${data.transform.anchor.x}, y: ${data.transform.anchor.y} }
  },
  label: {
    global_style_name: ${data.label.global_style_name},
    horizontalAlign: ${data.label.horizontalAlign},
    verticalAlign: ${data.label.verticalAlign},
    spacing: ${data.label.spacing},
    style: ${getCodeString(data.label.style,1)}
  },
  varUpFunc: ${(()=>{
    const arr = [params?.varUpFunc,(params as any)?.varUpFunc?.code,(params as any)?.bindFunc?.upAny]
    let code = arr.find(item=>typeof item === 'string') || ''
    return code ? `()=>${code}` : "''"
  })()}
});\n`
  return transformCode;
}

export const addMouseListenerTransformCode = (params:AddMouseListenerData ) => {
  const data = merge(JSON.parse(JSON.stringify(addMouseListenerDefaultData)), JSON.parse(JSON.stringify(params)));
  console.log('---addMouseListenerTransformCode.data', data);
  const optionCode = data.mouseType === 'EventMouseType.onDragEnded' 
  ? `\n  option: {
    dragRange: ${data.option?.dragRange},
    dragDirection: ${data.option.dragDirection}
  }` 
  : '';
  const transformCode = `win.addMouseListener({
  target_name: ${getCodeString(data.target_name, 1)},
  mouseType: ${data.mouseType},
  listener: ${data.listener},${optionCode}
});\n`
  return transformCode;
}

/**创建粒子转换代码 */
export const createParticleTransformCode = (data: CreateParticleData)=>{
  const transformCode = `await win.ui_createParticle({
  name: ${getCodeString(data?.name,1)},
  type: ${data?.type},
  res_id: ${getCodeString(data?.res_id,1)},
  in_node_name: ${getCodeString(data?.in_node_name,1)},
  index: ${data?.index || 0},
  totalParticles: ${data?.totalParticles || 0},
  life: {
      base: ${data?.life?.base || 0},
      var: ${data?.life?.var || 0},
  },
  emissionRate: ${data?.emissionRate || 0},
  shootAngle: {
      base: ${data?.shootAngle?.base || 0},
      var: ${data?.shootAngle?.var || 0},
  },
  moveSpeed: {
      base: ${data?.moveSpeed?.base || 0},
      var: ${data?.moveSpeed?.var || 0},
  },
  duration: ${data?.duration || 0}${
    data?.type?.startsWith(particleEffectName.main+'.'+particleEffectName.fire) ? `,
  position: {
      xBase: ${data?.position?.xBase || 0},
      xVar: ${data?.position?.xVar || 0},
      yBase: ${data?.position?.yBase || 0},
      yVar: ${data?.position?.yVar || 0},
  }`:''}
});\n`
return transformCode;
}

/**创建spine动画组件 */
export const createSkeletonTransformCode = (data: CreateSkeletonData) => {
  const transformCode = `await win.ui_createCom({
  in_node_name: ${getCodeString(data?.in_node_name, 1)},
  tab: { com_type: UIComType.Skeleton, name: ${getCodeString(data?.tab?.name, 1)} },
  node: {
      active: ${getBooleanfromAny(data?.node?.active, true)},
      position: { x: ${data?.node?.position?.x || 0}, y: ${data?.node?.position?.y || 0} },
      scale: { x: ${data?.node?.scale?.x || 0}, y: ${data?.node?.scale?.y || 0}},
      layer: Layers.Enum.UI_2D,
      index: ${data?.node?.index || 0},
      active_condition: { condition_func: ${(() => {
        const arr = [data?.node?.active_condition?.condition_func,(data as any)?.node?.active_condition?.condition_func?.code,(data as any)?.node?.active_condition?.condition]
        let code = arr.find(item=>typeof item === 'string') || ''
        return code ? `()=>${code}` : "''"
    })()} },
  },
  skeleton: {
      skinData: [${data?.skeleton?.skinData?.map(item => `{ action_name: ${getCodeString(item?.action_name, 1)}, upFunc: ${(() => {
      let code = typeof item?.upFunc === 'string' ? item.upFunc : ''
      if (!code) { code = typeof (item?.upFunc as any)?.code === 'string' ? (item.upFunc as any).code : '' }
      if (!code) { code = typeof (item as any)?.upAny === 'string' ? (item as any).upAny : '' }
      return code ? `()=>${code}` : "''"
    })()} }`).join(' , ') || ''}],
      animationData:[${data?.skeleton?.animationData?.map(item => getCodeString(item, 1)).join(' , ') || ''}],
      type: ${data?.skeleton?.type || 0},
      timeScale: ${data?.skeleton?.timeScale || 0},
      loopCount: ${data?.skeleton?.loopCount || 0},
      playDelay: ${data?.skeleton?.playDelay || 0},
      opacity: ${data?.skeleton?.opacity || 0},
      horizontalFlip: ${getBooleanfromAny(data?.skeleton?.horizontalFlip, true)},
      verticalFlip: ${getBooleanfromAny(data?.skeleton?.verticalFlip, true)},
      res_id: ${getCodeString(data?.skeleton?.res_id, 1)},
      destroyOnFinish: ${getBooleanfromAny(data?.skeleton?.destroyOnFinish)}
  },
  transform: {
   anchor: { x: ${(data.transform.anchor.x)}, y: ${(data.transform.anchor.y)} }
  },
});\n`
  return transformCode;
}

/**更改spine动画组件 */
export const createChangeSpineTransformCode = (data: ChangeSpineData)=>{
  const transformCode = `await win.act_changeSpine({
  target_name: ${getCodeString(data?.target_name,1)},
  data: {
    skeleton: {
      animationData: [${data?.data?.skeleton?.animationData?.map(item=>getCodeString(item,1)).join(' , ') || ''}],
      type: ${data?.data?.skeleton?.type || 0},
      timeScale: ${data?.data?.skeleton?.timeScale || 0},
      loopCount: ${data?.data?.skeleton?.loopCount || 0},
      playDelay: ${data?.data?.skeleton?.playDelay || 0}
    }
  }
});\n`
return transformCode;
}

/**环境设置数值条组件 */
export const createSpecialSliderTransformCode = (data: CreateSpecialSlider)=>{
  const transformCode = `await win.ui_createSpecialSlider({
  in_node_name: ${getCodeString(data?.in_node_name,1)},
  tab: { name: ${getCodeString(data?.tab?.name,1)} },
  node: {
      position: { x: ${data?.node?.position?.x || 0}, y: ${data?.node?.position?.y || 0} },${data?.node?.rotation?.z ? `
      rotation: { z: ${data?.node.rotation.z} },` : ''}
      scale: { x: 100, y: 100 },
  },
  transform: {
      size: { width: ${data?.transform?.size?.width ||0}, height: ${data?.transform?.size?.height ||0} },
      anchor: { x: ${data?.transform?.anchor?.x || 0}, y: ${data?.transform?.anchor?.y || 0} }
  },
  sprite: {
      res_id: ${getCodeString(data?.sprite?.res_id,1)}
  },
  handle_button: {
      nRes_id: ${getCodeString(data?.handle_button?.nRes_id,1)},
      pRes_id: ${getCodeString(data?.handle_button?.pRes_id,1)},
      hRes_id: ${getCodeString(data?.handle_button?.hRes_id,1)},
  },
  progress_sprite:{
      res_id: ${getCodeString(data?.progress_sprite?.res_id,1)}
  },
  slider_type: ${data?.slider_type}
});\n`
return transformCode;
}

/**视频操作组件 */
export const videoControlTransformCode = (data: VideoControlData)=>{
  const transformCode = `await win.${data.myType}();\n`
return transformCode;
}

/**文本刷新组件 */
export const textUpdateTransformCode = ()=>{
  const transformCode = `win.textUpdate();\n`
return transformCode;
}

/**施加力组件 */
export const applyForceTransformCode = (data:ApplyForceData)=>{
  const transformCode = `await win.applyForce({
  name: ${getCodeString(data?.name,1)},
  force: { x: ${data?.force?.x || 0}, y: ${data?.force?.y || 0} },
  offset: { x: ${data?.offset?.x || 0}, y: ${data?.offset?.y || 0} },
  angularDamping: ${data?.angularDamping || 0},
});\n`
return transformCode;
}

/**施加冲量组件 */
export const applyImpulseTransformCode = (data:ApplyImpulseData)=>{
  const transformCode = `await win.applyImpulse({
  name: ${getCodeString(data?.name,1)},
  force: { x: ${data?.force?.x || 0}, y: ${data?.force?.y || 0} },
  offset: { x: ${data?.offset?.x || 0}, y: ${data?.offset?.y || 0} },
  angularDamping: ${data?.angularDamping || 0},
});\n`
return transformCode;
}

/**改变速度组件 */
export const setVelocityTransformCode = (data:SetVelocityData)=>{
  const transformCode = `await win.setVelocity({
  name: ${getCodeString(data?.name,1)},
  vel: { x: ${data?.vel?.x || 0}, y: ${data?.vel?.y || 0} },
});\n`
return transformCode;
}

/**改变角速度组件 */
export const setAngVelTransformCode = (data:SetAngVelData)=>{
  const transformCode = `await win.setAngVel({
  name: ${getCodeString(data?.name,1)},
  angVel: ${data?.angVel || 0},
});\n`
return transformCode;
}

/**创建碰撞回调组件 */
export const createCollisionHandlerTransformCode = (data:CreateCollisionHandlerData)=>{
  const transformCode = `await win.createCollisionHandler({
  type1: ${getCodeString(data?.type1,1)},
  type2: ${getCodeString(data?.type2,1)},${data?.beginFunc?`
  beginFunc: ${data?.beginFunc},`:''}${data?.endFunc?`
  endFunc: ${data?.endFunc},`:''}${data?.preSolveFunc?`
  preSolveFunc: ${data?.preSolveFunc},`:''}${data?.postSolveFunc?`
  postSolveFunc: ${data?.postSolveFunc},`:''}
});\n`
return transformCode;
}

/**创建后步回调组件 */
export const addPostStepHandlerTransformCode = (data:AddPostStepHandlerData)=>{
  const transformCode = `win.addPostStepHandler({
  func:${data?.func}
});\n`
  return transformCode;
}

/**创建作弊检测组件 */
export const createCheatDetectTransformCode = (data:CreateCheatDetectData)=>{
  const transformCode = `await win.createCheatDetect({
  conditionId: ${getCodeString(data?.conditionId,1)}
});\n`
  return transformCode;
}

export {
  layerTransFromCode,
  textStyleTransFromCode,
  imageTransFromCode,
  richTextTransFromCode,
  buttonTransFromCode,
  inputTransFromCode,
  addPartVarTransfromCode,
  varOperationTransfromCode,
  funOperationTransfromCode,
  getValueTransfromCode,
  conditionTransfromCode,
  functionTransfromCode,
  openDialogsTransfromCode,
  closeDialogsTransfromCode,
  insertPlotTransfromCode,
  jumpPlotTransfromCode,
  restartGameTransfromCode,
  LogicalLockTransfromCode,
  whileTransfromCode,
  breakWhileTransfromCode,
  exitGameTransfromCode,
  changeLayerTransfromCode,
  toggleLayerTransfromCode,
  numcericalBarTransfromCode,
  optionsGroupTransformCode,
  buyGoodsTransformCode,
  handleFunctionTransformCode,
  handleUITransformCode,
  globalMusicTransformCode,
  delGlobalMusicTransformCode,
  audioTransformCode,
  delAudioTransformCode,
  handleVolumeTransformCode,
  handleAudioTransformCode,
  videoTransformCode,
  autoRunButtonTransformCode,
  flickerTransformCode,
  shakeTransformCode,
  stopShakeTransformCode,
  gameLockTransformCode,
  commentTransformCode,
  createChatTransformCode,
  chatControlTransformCode,
  createMessageTransformCode,
  messageClearTransformCode,
  createWorldTransformCode,
  createBodyTransformCode,
  createShapeTransformCode,
}
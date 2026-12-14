import * as transformCodeFn from '@/common/objTransFromCode';
import languageData from '@/app/language';

const isBrowser = () => typeof window !== 'undefined';
const language = isBrowser() && window.localStorage.getItem('language') || 'zh';
const text = languageData[language] || languageData.zh;

const adminLink: string = process.env.NEXT_PUBLIC_ADMINLINK || '';
const cocosLink: string = process.env.NEXT_PUBLIC_COCOSLINK || '';
const platformLink: string = process.env.NEXT_PUBLIC_PLATFORMLINK || '';

const topic = `/topic/edits/`;

const codelineNum = 521;
const noCheckNameArr = ['audio_pauseAudio', 'audio_resumeAudio', 'audio_stopAudio', 'audio_volumeTo', 'messageClear'];
const varTypeArr = ['var_sample', 'var_forever'];
const arrTypeArr = ['array_sample', 'array_forever'];
const systemTypeArr = ['var_sys'];
const renderComponents = [
  'sysdialog_On', 'sysdialog_Off', 'RichText', 'Image', 'ui_createOptionGroup', 'ui_createPercentage',
    'ui_createEditBoxGroup', 'Button', 'ui_createExitButton', 'ui_createAutoRunButton', 'ui_createBuyButton', 
    'Layer', 'ScrollView', 'ui_createVarDisplay' , 'Skeleton', 'ui_createSpecialSlider',
    'createChat', 'createMessage',
];
const previewComponents = [
  'sysdialog_On', 'sysdialog_Off', 'RichText', 'Image', 'ui_createOptionGroup', 'ui_createPercentage',
  'ui_createEditBoxGroup', 'Button', 'ui_createExitButton', 'ui_createAutoRunButton', 'ui_createBuyButton', 
  'Layer', 'act_changeIndex', 'act_Flicker', 'act_show', 'act_hide', 'act_remove', 'act_moveTo', 'act_scaleTo',
  'act_rotateTo', 'act_opacityTo', 'act_changeMaskTo', 'act_changeMaskBy', 'act_flip', 'ScrollView', 'ui_createVarDisplay', 'Skeleton','ui_createSpecialSlider',
  'createChat', 'createMessage',
];
const hasTabName = [
  'Layer', 'sysdialog_On', 'RichText', 'createStyle', 'Image', 'audio_playAudio', 'playVideo', 'ui_createOptionGroup',
  'ui_createVarDisplay', 'ui_createPercentage', 'ui_createEditBoxGroup', 'Button', 'ui_createExitButton',
  'ui_createBuyButton', 'ui_createAutoRunButton', 'ScrollView', 'createChat', 'createMessage',
];
const hasChildrenComponents = ['condition', 'WhileStatement', 'function'];
const previewActionComponents = ['act_changeIndex', 'act_moveTo', 'act_scaleTo','act_rotateTo', 'act_opacityTo', 'act_changeMaskTo', 'act_changeMaskBy', 'act_flip']
const layerComponents = ['Layer', 'ScrollView', 'createChat'];

const hasIndexComponents = ['Layer', 'Image', 'RichText', 'Button', 'ui_createEditBoxGroup', 'ui_createExitButton','ScrollView', 'Skeleton', 'ui_createPercentage', 'ui_createVarDisplay', 'createChat'];
const moveHandleComponents = ['Layer', 'Button', 'playVideo', 'Image', 'RichText', 'ui_createEditBoxGroup','ScrollView', 'Skeleton', 'ui_createPercentage', 'ui_createVarDisplay', 'createChat'];
const scaleHandleComponents = ['Layer', 'Button', 'playVideo', 'Image', 'ScrollView', 'Skeleton', 'ui_createPercentage', 'ui_createVarDisplay', 'RichText', 'createChat'];
const filterHandleComponents = ['Button', 'Image'];
const hasImgSizeComponents = ['Button','ui_createExitButton','ui_createBuyButton','ui_createAutoRunButton','Image','Skeleton', 'ui_createPercentage'];

const noEditInCodeComponents = ['restart', 'BreakStatement', 'stop_shakeScreen', 'createGameLock', 'Comment'];

const moduleList = [
  { value: 'Layer', type: 'Layer', label: text.codeText1, transformCodeFn: transformCodeFn.layerTransFromCode },
  { value: 'createStyle', type: 'TextStyle', label: text.codeText2, transformCodeFn: transformCodeFn.textStyleTransFromCode },
  { value: 'Image', type: 'AddPic', label: text.popupText43, transformCodeFn: transformCodeFn.imageTransFromCode },
  { value: 'RichText', type: 'TextBox', label: text.popupText42, transformCodeFn: transformCodeFn.richTextTransFromCode },
  { value: 'Button', type: 'AddBtn', label: text.popupText44, transformCodeFn: transformCodeFn.buttonTransFromCode },
  { value: 'ui_createEditBoxGroup', type: 'InputModule', label: text.popupText52, transformCodeFn: transformCodeFn.inputTransFromCode },
  { value: 'VariableDeclaration', type: 'AddPartVar', label: text.popupText71, transformCodeFn: transformCodeFn.addPartVarTransfromCode },
  { value: 'BinaryExpression', type: 'VarOperation', label: text.popupText78, transformCodeFn: transformCodeFn.varOperationTransfromCode },
  { value: 'random', type: 'FunOperation', label: text.popupText82, transformCodeFn: transformCodeFn.funOperationTransfromCode },
  { value: 'countMax', type: 'FunOperation', label: text.popupText83, transformCodeFn: transformCodeFn.funOperationTransfromCode },
  { value: 'countMin', type: 'FunOperation', label: text.popupText84, transformCodeFn: transformCodeFn.funOperationTransfromCode },
  { value: 'getServerTime', type: 'GetValue', label: text.popupText93, transformCodeFn: transformCodeFn.getValueTransfromCode },
  { value: 'condition', type: 'Condition', label: '', transformCodeFn: transformCodeFn.conditionTransfromCode },
  { value: 'function', type: 'Function', label: '', transformCodeFn: transformCodeFn.functionTransfromCode },
  { value: 'sysdialog_On', type: 'OpenDialog', label: text.chartBtn1, transformCodeFn: transformCodeFn.openDialogsTransfromCode },
  { value: 'sysdialog_Off', type: 'CloseDialog', label: text.chartBtn2, transformCodeFn: transformCodeFn.closeDialogsTransfromCode },
  { value: 'as_display', type: 'InsertPlot', label: text.popupText136, transformCodeFn: transformCodeFn.insertPlotTransfromCode },
  { value: 'as_jump', type: 'InsertPlot', label: text.popupText146, transformCodeFn: transformCodeFn.jumpPlotTransfromCode },
  { value: 'restart', type: '', label: text.popupText147, transformCodeFn: transformCodeFn.restartGameTransfromCode },
  { value: 'createLock', type: 'LogicalLock', label: text.popupText150, transformCodeFn: transformCodeFn.LogicalLockTransfromCode },
  { value: 'WhileStatement', type: 'While', label: text.popupText156, transformCodeFn: transformCodeFn.whileTransfromCode },
  { value: 'BreakStatement', type: '', label: text.popupText151, transformCodeFn: transformCodeFn.breakWhileTransfromCode },
  { value: 'ui_createExitButton', type: 'ExitGame', label: text.popupText162, transformCodeFn: transformCodeFn.exitGameTransfromCode },
  { value: 'act_changeIndex', type: 'ChangeLayer', label: text.popupText164, transformCodeFn: transformCodeFn.changeLayerTransfromCode },
  { value: 'act_toggleLayer', type: 'ToggleLayer', label: text.popupText167, transformCodeFn: transformCodeFn.toggleLayerTransfromCode },
  { value: 'ui_createPercentage', type: 'NumericalBar', label: text.popupText173, transformCodeFn: transformCodeFn.numcericalBarTransfromCode },
  { value: 'ui_createOptionGroup', type: 'OptionsGroup', label: text.popupText177, transformCodeFn: transformCodeFn.optionsGroupTransformCode },
  { value: 'ui_createBuyButton', type: 'BuyGoods', label: text.popupText178, transformCodeFn: transformCodeFn.buyGoodsTransformCode },
  { value: 'handleFunction', type: 'HandleFunction', label: text.popupText179, transformCodeFn: transformCodeFn.handleFunctionTransformCode },
  { value: 'ui_callUI', type: 'HandleUI', label: text.insert+'UI', transformCodeFn: transformCodeFn.handleUITransformCode },
  { value: 'ui_repalceUI', type: 'HandleUI', label: text.replace+'UI', transformCodeFn: transformCodeFn.handleUITransformCode },
  { value: 'ui_removeCurrentUI', type: 'HandleUI', label: text.close+'UI', transformCodeFn: transformCodeFn.handleUITransformCode },
  { value: 'audio_playBGM', type: 'GlobalMusic', label: text.musicBtn1, transformCodeFn: transformCodeFn.globalMusicTransformCode },
  { value: 'audio_stopBGM', type: 'DelGlobalMusic', label: text.musicBtn2, transformCodeFn: transformCodeFn.delGlobalMusicTransformCode },
  { value: 'audio_playAudio', type: 'Audio', label: text.musicBtn3, transformCodeFn: transformCodeFn.audioTransformCode },
  { value: 'audio_stopAudio', type: 'DelAudio', label: text.musicBtn4, transformCodeFn: transformCodeFn.delAudioTransformCode },
  { value: 'audio_volumeTo', type: 'HandleVolume', label: text.musicBtn5, transformCodeFn: transformCodeFn.handleVolumeTransformCode },
  { value: 'audio_resumeAudio', type: 'HandleAudio', label: text.musicBtn9, transformCodeFn: transformCodeFn.handleAudioTransformCode },
  { value: 'audio_pauseAudio', type: 'HandleAudio', label: text.musicBtn8, transformCodeFn: transformCodeFn.handleAudioTransformCode },
  { value: 'playVideo', type: 'Video', label: text.musicBtn7, transformCodeFn: transformCodeFn.videoTransformCode },
  { value: 'ui_createAutoRunButton', type: 'AutoPlay', label: text.popupText206, transformCodeFn: transformCodeFn.autoRunButtonTransformCode },
  { value: 'act_Flicker', type: 'Flicker', label: text.popupText205, transformCodeFn: transformCodeFn.flickerTransformCode },
  { value: 'act_shakeScreen', type: 'Shake', label:text.popupText204, transformCodeFn: transformCodeFn.shakeTransformCode },
  { value: 'stop_shakeScreen', type: '', label:text.popupText224, transformCodeFn: transformCodeFn.stopShakeTransformCode },
  { value: 'act_show', type: 'ShowOrHidden', label:text.visible,  transformCodeFn: transformCodeFn.actShowTransformCode },
  { value: 'act_hide', type: 'ShowOrHidden', label:text.popupText32, transformCodeFn: transformCodeFn.actShowTransformCode },
  { value: 'act_remove', type: 'Disappeared', label:text.popupText255,  transformCodeFn: transformCodeFn.actShowTransformCode },
  { value: 'act_moveTo', type: 'Move', label:text.popupText209, transformCodeFn: transformCodeFn.actMoveToTransformCode },
  { value: 'act_scaleTo', type: 'Scale', label:text.popupText210, transformCodeFn: transformCodeFn.actScaleToTransformCode },
  { value: 'act_rotateTo', type: 'Rotate', label:text.popupText211, transformCodeFn: transformCodeFn.actRotateToTransformCode },
  { value: 'act_opacityTo', type: 'Transparent', label:text.popupText212, transformCodeFn: transformCodeFn.actOpacityToTransformCode },
  { value: 'act_filter', type: 'Filter', label:text.popupText213, transformCodeFn: transformCodeFn.actFilterTransformCode },
  { value: 'act_changeMaskTo', type: 'Mask', label:text.popupText250, transformCodeFn: transformCodeFn.actChangeMaskTransformCode },
  { value: 'act_changeMaskBy', type: 'Mask', label:text.popupText251, transformCodeFn: transformCodeFn.actChangeMaskTransformCode },
  { value: 'act_flip', type: 'Roll', label:text.popupText215, transformCodeFn: transformCodeFn.actFlipTransformCode },
  { value: 'act_delay', type: 'Delay', label:text.delay, transformCodeFn: transformCodeFn.actDelayTransformCode },
  { value: 'ScrollView', type: 'ScrollView', label:text.popupText269, transformCodeFn:transformCodeFn.scrollViewTransformCode },
  { value: 'ui_createVarDisplay', type: 'VarDisplay', label:text.common2Btn4, transformCodeFn: transformCodeFn.createVarDisplayTransformCode },
  { value: 'addMouseListener', type: 'MouseListener', label:text.popupText279, transformCodeFn: transformCodeFn.addMouseListenerTransformCode },
  { value: 'ui_createParticle', type: 'ui_createParticle', label:text.particle, transformCodeFn: transformCodeFn.createParticleTransformCode },
  { value: 'Skeleton', type: 'Skeleton', label:text.addSpineAnimate, transformCodeFn: transformCodeFn.createSkeletonTransformCode },
  { value: 'act_changeSpine', type: 'act_changeSpine', label:text.changeSpine, transformCodeFn: transformCodeFn.createChangeSpineTransformCode },
  { value: 'ui_createSpecialSlider', type: 'ui_createSpecialSlider', label:text.specialSlider, transformCodeFn: transformCodeFn.createSpecialSliderTransformCode },
  { value: 'createGameLock', type: 'GameLock', label:text.gameLockText1, transformCodeFn: transformCodeFn.gameLockTransformCode },
  { value: 'Comment', type: 'Comment', label:text.comment, transformCodeFn: transformCodeFn.commentTransformCode },
  { value: 'createChat', type: 'CreateChat', label:text.socializeBtn1, transformCodeFn: transformCodeFn.createChatTransformCode },
  { value: 'createMessage', type: 'CreateMessage', label:text.socializeBtn2, transformCodeFn: transformCodeFn.createMessageTransformCode },
  { value: 'chatOn', type: 'ChatControl', label:text.visible + text.socializeBtn1, transformCodeFn: transformCodeFn.chatControlTransformCode },
  { value: 'chatOff', type: 'ChatControl', label:text.popupText32 + text.socializeBtn1, transformCodeFn: transformCodeFn.chatControlTransformCode },
  { value: 'chatClear', type: 'ChatControl', label:text.claer + text.message, transformCodeFn: transformCodeFn.chatControlTransformCode },
  { value: 'messageClear', type: 'MessageClear', label:text.socializeBtn4, transformCodeFn: transformCodeFn.messageClearTransformCode },
  { value: 'video_resumeAll', type: 'videoControl', label:text.videoResumeAll, transformCodeFn: transformCodeFn.videoControlTransformCode },
  { value: 'video_pauseAll', type: 'videoControl', label:text.videoPauseAll, transformCodeFn: transformCodeFn.videoControlTransformCode },
  { value: 'textUpdate', type: 'textUpdate', label:text.popupText357, transformCodeFn: transformCodeFn.textUpdateTransformCode },
  { value: 'createWorld', type: 'CreateWorld', label:text.highText2, transformCodeFn: transformCodeFn.createWorldTransformCode },
  { value: 'createBody', type: 'CreateBody', label:text.highText3, transformCodeFn: transformCodeFn.createBodyTransformCode },
  { value: 'createShape', type: 'CreateShape', label:text.highText4, transformCodeFn: transformCodeFn.createShapeTransformCode },
  { value: 'applyForce', type: 'applyForce', label:text.highText5, transformCodeFn: transformCodeFn.applyForceTransformCode },
  { value: 'applyImpulse', type: 'applyImpulse', label:text.highText6, transformCodeFn: transformCodeFn.applyImpulseTransformCode },
  { value: 'setVelocity', type: 'setVelocity', label:text.highText7, transformCodeFn: transformCodeFn.setVelocityTransformCode },
  { value: 'setAngVel', type: 'setAngVel', label:text.highText8, transformCodeFn: transformCodeFn.setAngVelTransformCode },
  { value: 'createCollisionHandler', type: 'createCollisionHandler', label:text.highText10, transformCodeFn: transformCodeFn.createCollisionHandlerTransformCode },
  { value: 'addPostStepHandler', type: 'addPostStepHandler', label:text.highText9, transformCodeFn: transformCodeFn.addPostStepHandlerTransformCode },
  { value: 'createCheatDetect', type: 'createCheatDetect', label:text.cheatTest, transformCodeFn: transformCodeFn.createCheatDetectTransformCode },
];

export {
  adminLink,
  cocosLink,
  platformLink,
  varTypeArr,
  arrTypeArr,
  codelineNum,
  renderComponents,
  previewComponents,
  hasTabName,
  hasChildrenComponents,
  previewActionComponents,
  layerComponents,
  hasIndexComponents,
  moveHandleComponents,
  scaleHandleComponents,
  filterHandleComponents,
  hasImgSizeComponents,
  noEditInCodeComponents,
  moduleList,
  noCheckNameArr,
  topic,
  systemTypeArr
}
import style from './page.module.scss';
import { Input, message } from 'antd';
import React, { useContext, useCallback, useEffect, useMemo, CSSProperties, useRef, cloneElement, isValidElement } from 'react';
import type { 
  OpenDialogData, 
  PreviewProps, 
  ImageData, 
  OptionsGroupData, 
  NumericalBarData, 
  InputModuleData, 
  ButtonData, 
  ExitGameData, 
  CustomStyleMap,
  CssStyleData,
  OptionData,
  BuyGoodsData,
  AutoRunButtonData,
  TextBoxData,
  AddLayerData,
  FlickerData,
  ScrollViewData,
  VarDisplayData,
  CreateSkeletonData,
  CreateSpecialSlider,
  CreateMessageData,
} from '@/types/modalType';
// import _ from 'lodash';
import { LanguageContext } from '@/app/context/languageContext';
import { resourceDefaultData } from '@/common/defaultData';
import { 
  formatCssStyle, 
  formatTime, 
  findElementPath,
  getResourcebyIds,
  getInteger,
  initPreviewList1,
  getDialogbyIds,
  getVerticalTextAlignCss,
  getRichTextLabelStringText,
  // filterByKey 
} from '@/common';
import type { RootState } from "@/lib/store";
import { useAppSelector } from "@/lib/hooks";
import RichTextItem from '../previewItem/RichTextItem';
import ScrollPreview from '@/app/components/scrollPreview';
import Draggable from 'react-draggable';
import { layerComponents, hasImgSizeComponents } from '@/common/variable';
import MessagePreview from '@/app/components/modulePopup/commonComponent/MessagePreview';
import { strReplaceAllPlaceholders } from '@/common';

function Preview(props: PreviewProps) {
  const { children, list, textStyleOptions, parentLayerOptions, thatMyKey,actControl: controlItem } = props;
  const text = useContext(LanguageContext);
  const config = useAppSelector((state:RootState) => state.config)
  const {data:myImageRes,uiDialog} = useAppSelector(state => state.resource)

  /**生成遮罩元素 */
  function getMaskDom(node: any, maskActionNode: any) {
    let key = ''
    if (node?.myType === 'Image') { key = node?.sprite?.res_id?.replace('$', '') }
    if (node?.myType === 'Button') { key = node?.button?.nRes_id?.replace('$', '') }
    const url = myImageRes[key]?.url || ''
    let { b, g, opacity, r } = maskActionNode
    return <div style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, background: `rgba(${r},${g},${b},${opacity / 100})`, maskImage: `url(${url})`, maskRepeat: 'no-repeat', maskSize: '100% 100%' }} />
  }
  const previewList = useMemo(() => {
    try{
      let newList = initPreviewList1(list,controlItem?.name);
      
      return newList
    }catch(e){
      return []
    }
  }, [list,controlItem?.name]);
  const elementPath = useMemo(() => {
    if(thatMyKey) {
      let newList = findElementPath(previewList, thatMyKey);
      return newList;
    }
    return []
  }, [previewList, thatMyKey])

  const initImage = useCallback(async (ids: string[]) => {
    try {
      await getResourcebyIds(ids)
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);
  const customStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {};
    console.log('-----customStyleMap:', textStyleOptions)
    textStyleOptions.forEach((item: CssStyleData) => {
      newMap[item.name] = {
        ...formatCssStyle(item),
        fontSize: item.fontSize
      }
    })
    newMap['global_text'] = {
      ...formatCssStyle(config.textBoxTextData),
      fontSize: config.textBoxTextData.fontSize
    }
    newMap['global_dialog'] = {
      ...formatCssStyle(config.dialogTextData),
      fontSize: config.dialogTextData.fontSize
    }
    newMap['global_option'] = {
      ...formatCssStyle(config.optionTextData),
      fontSize: config.optionTextData.fontSize
    }
    // console.log('-----newMap config', newMap)
    return newMap;
  }, [config.dialogTextData, config.optionTextData, config.textBoxTextData, textStyleOptions]);
  const strokeCustomStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {};
    
    textStyleOptions.forEach((item: CssStyleData) => {
      newMap[item.name] = {
        ...formatCssStyle(item, true),
        fontSize: item.fontSize
      }
    })
    newMap['global_text'] = {
      ...formatCssStyle(config.textBoxTextData, true),
      fontSize: config.textBoxTextData.fontSize
    }
    newMap['global_dialog'] = {
      ...formatCssStyle(config.dialogTextData, true),
      fontSize: config.dialogTextData.fontSize
    }
    newMap['global_option'] = {
      ...formatCssStyle(config.optionTextData, true),
      fontSize: config.optionTextData.fontSize
    }
    
    return newMap;
  }, [config.dialogTextData, config.optionTextData, config.textBoxTextData, textStyleOptions]);

  useEffect(() => {
    let imageIds: string[] = [];
    const dialogIds:string[] = [] 

    // 打开对话框、文本框、图片、选项组、数值条、输入框
    // sysdialog_On、RichText、Image、ui_createOptionGroup、ui_createPercentage、ui_createEditBoxGroup
    // 按钮、退出作品按钮、动效相关（没有震动）
    // Button、ui_createExitButton

    list.forEach(item => {
      switch (item?.myType) {
        case 'sysdialog_On':
          {
            let thatItem = item as OpenDialogData
            const dialogData = uiDialog[thatItem.res_id]?.cocosData
            if(thatItem?.isLink && dialogData){
              thatItem = dialogData
            }
            imageIds.push(thatItem?.bg?.sprite?.res_id?.replace?.('$', ''));
            imageIds.push(thatItem?.roleNameBG?.sprite?.res_id?.replace?.('$', ''));
            imageIds.push(thatItem?.roleAvatar?.sprite?.res_id?.replace?.('$', ''));
            imageIds.push(thatItem?.roleSpine?.skeleton?.res_id?.replace?.('$', ''));
            imageIds.push(thatItem?.hideDialogBtn?.button?.nRes_id?.replace?.('$', ''));
            imageIds.push(thatItem?.autoRunBtn?.button?.nRes_id?.replace?.('$', ''));
            thatItem.isLink && thatItem.res_id && !dialogData && dialogIds.push(thatItem.res_id)
          }
          break;
        case 'Image':
          {
            let thatItem = item as ImageData;

            imageIds.push(thatItem?.sprite?.res_id?.replace('$', ''));
          }
          break;
        case 'ui_createOptionGroup':
          {
            let thatItem = item as OptionsGroupData;

            if(thatItem.optionGroup?.length > 0) {
              thatItem.optionGroup.forEach(child => {
                imageIds.push(child.button?.nRes_id?.replace('$', ''));
              })
            }
            if(thatItem.timer?.progress_ResId) imageIds.push(thatItem.timer?.progress_ResId?.replace('$', ''));
          }
          break;
        case 'ui_createPercentage':
          {
            let thatItem = item as NumericalBarData;

            imageIds.push(thatItem.sprite?.res_id?.replace('$', ''));
          }
          break;
        case 'ui_createEditBoxGroup':
          {
            let thatItem = item as InputModuleData;

            imageIds.push(thatItem.confirmButton?.button?.nRes_id?.replace('$', ''));
          }
          break;
        case 'Button':
          {
            let thatItem = item as ButtonData

            imageIds.push(thatItem?.button?.nRes_id?.replace('$', ''));
          }
          break;
        case 'ui_createExitButton':
        case 'ui_createBuyButton':
        case 'ui_createAutoRunButton':
          {
            let thatItem = item as ExitGameData | BuyGoodsData | AutoRunButtonData;

            imageIds.push(thatItem?.button?.nRes_id?.replace('$', ''));
          }
          break;
        case 'Skeleton':{
          let thatItem = item as CreateSkeletonData;
          imageIds.push(thatItem?.skeleton?.res_id?.replace('$', ''));
          break;
        }
        case 'ui_createSpecialSlider':{
          let thatItem = item as CreateSpecialSlider;
          imageIds.push(thatItem?.sprite?.res_id?.replace('$', ''));
          imageIds.push(thatItem?.progress_sprite?.res_id?.replace('$', ''));
          imageIds.push(thatItem?.handle_button?.nRes_id?.replace('$', ''));
          break;
        }
        case 'createMessage': {
          let thatItem = item as CreateMessageData;

          imageIds.push(thatItem?.picResId?.replace('$', ''));
          imageIds.push(thatItem?.roleAvatarResId?.replace('$', ''));
          break;
        }
      }
    })
    // console.log('-----parentLayerOptions:', parentLayerOptions);
    imageIds.length > 0 && initImage(imageIds);
    dialogIds.length && getDialogbyIds(dialogIds)
  }, [initImage, list, uiDialog]);

  const findImageItem = (id: string) => {
    const thatId = id?.replace('$', '');
    const imageItem = myImageRes[thatId] || resourceDefaultData;

    return imageItem;
  }
  const createCssStyle = (item: any,flag?:any) => {
    let obj: {
      transform?: string;
      width: number;
      height: number;
      marginTop: number;
      marginLeft: number;
      fontSize?: string;
      fontFamily?: string;
      fontWeight?: string;
      fontStyle?: string;
      color?: string;
      zIndex?: number;
      display?: string;
      opacity?: number;
      top: string;
      left: string;
    } = {
      width: 0,
      height: 0,
      marginTop: 0,
      marginLeft: 0,
      top: '50%',
      left: '50%',
      zIndex: 0,
    };
    let afterTransform = '';
    let translate='';
    let scale='';
    let rotate='';
    let thatWidth = +((item?.transform?.size?.width)) || 0;
    let thatHeight = +((item?.transform?.size?.height)) || 0;
    const anchorX = item?.transform?.anchor?.x;
    const anchorY = item?.transform?.anchor?.y;
    const thatAnchorX = anchorX || anchorX === 0 ? anchorX : 0.5;
    const thatAnchorY = anchorY || anchorY === 0 ? anchorY : 0.5;

    if(item?.node) {
      translate = ` translate(${item?.node?.position?.x}px, ${item?.node?.position?.y}px)`;
      if(typeof item.node?.index === 'number') obj.zIndex = item.node.index;
      if(Object.prototype.hasOwnProperty.call(item.node, 'active') && !item.node?.active) obj.display = 'none';
      if(Object.prototype.hasOwnProperty.call(item.node, 'myScale')) 
        scale = ` scale(${item.node.myScale.sx / 100}, ${item.node.myScale.sy / 100})`;
      if(Object.prototype.hasOwnProperty.call(item.node, 'myRotate')) 
        rotate = ` rotate(${item.node.myRotate}deg)`;
      if(Object.prototype.hasOwnProperty.call(item.node, 'myOpacity')) 
        obj.opacity = item.node.myOpacity / 100;
      if(typeof item?.node?.rotation?.z === 'number'){
        rotate = `rotate(${item.node.rotation.z}deg)`
      }
    }
    // 设置宽高
    if(hasImgSizeComponents.includes(item?.myType)){
      let imgData; 
      
      switch (item?.myType) {
        case 'Skeleton':
          imgData = myImageRes[item?.skeleton?.res_id?.replace('$','')];
          break;
        case 'ui_createPercentage':
        case 'Image':
          imgData = myImageRes[item?.sprite?.res_id?.replace('$','')];
          break;
        default: 
          imgData = myImageRes[item?.button?.nRes_id?.replace('$','')];
          break;
      }

      if(imgData) {
        thatWidth= imgData.width;
        thatHeight = imgData.height;
      }
    }
    
    if(flag === 'dialogHideBtn' || flag === 'dialogAutoBtn'){
        const imgData = myImageRes[item?.button?.nRes_id?.replace('$','')];
        thatWidth= imgData?.width || 0;
        thatHeight = imgData?.height || 0;
    }

    obj.width = thatWidth * (typeof item?.node?.scale?.x === 'number' ? item.node.scale.x : 100) / 100;
    obj.height = thatHeight * (typeof item?.node?.scale?.y === 'number' ? item.node.scale.y : 100) / 100;
    obj.marginLeft = -(thatAnchorX * obj.width);
    obj.marginTop = -(thatAnchorY * obj.height);

    //spine预览
    // if(item.myType === 'Skeleton'){
    //   obj.marginLeft = -(thatAnchorX * obj.width);
    //   obj.marginTop = -(thatAnchorY * obj.height);
    // }
    //对话框 spine头像
    if(flag === 'roleAvatarSpine'){
      const _item = item as OpenDialogData['roleSpine']
      let imgData= myImageRes[_item?.skeleton?.res_id?.replace('$','')] 
      const width = imgData?.width * _item?.node?.scale?.x / 100 || 0;
      const height = imgData?.height * _item?.node?.scale?.y / 100 || 0;
      obj = {
        width, height,
        marginLeft: -width / 2,
        marginTop: -height / 2,
      } as any
      scale= ` ${_item?.skeleton?.horizontalFlip ? 'scaleX(-1)' : ''} ${_item?.skeleton?.verticalFlip ? 'scaleY(-1)' : ''}`
      if(typeof _item?.skeleton?.opacity === 'number'){
        obj.opacity = _item.skeleton.opacity / 100 || 0
      }
    }
    // 设置动效
    !flag && item?.actionList?.forEach((actNode:any)=>{
      const myType= actNode?.myType
      if(myType === 'act_changeIndex'){
        obj.zIndex = actNode?.indexTo
      }
      if(myType === 'act_moveTo'){
        translate = ` translate(${actNode?.toPos?.x || 0}px, ${actNode?.toPos?.y || 0}px)`
      }
      if(myType === 'act_flip'){
        scale = ` scale(${actNode?.horizontalFlip?-1:1}, ${actNode?.verticalFlip?-1:1})`
      }
      if(myType === 'act_rotateTo'){
        rotate = ` rotate(${actNode?.rotationTo || 0}deg)`;
      }
      if(myType === 'act_opacityTo'){
        obj.opacity = (actNode?.opacityTo / 100 ) || 0
      }
      if(myType === 'act_scaleTo'){
        if(layerComponents.includes(item?.myType)){
          afterTransform = ` scale(${(typeof actNode?.toScale?.sx === 'number' ? actNode.toScale.sx : 100) / 100},${(typeof actNode?.toScale?.sy === 'number' ? actNode.toScale.sy : 100) / 100})`
        }else{
          obj.width = thatWidth * actNode?.toScale?.sx / 100;
          obj.height = thatHeight * actNode?.toScale?.sy / 100;
          obj.marginLeft = -(thatAnchorX * thatWidth * actNode?.toScale?.sx / 100);
          obj.marginTop = -(thatAnchorY * thatHeight * actNode?.toScale?.sy / 100);
        }
      }
    })
    obj.transform=translate+rotate+scale+afterTransform;
    // 设置文本
    if(item?.label) {
      if(item.label?.fontSize) obj.fontSize = `${Math.ceil(item.label?.fontSize)}px`;
      if(item.label?.fontFamily) obj.fontFamily = item.label.font || '';
      obj.fontWeight = item.label?.isBold ? 'bold' : 'normal';
      obj.fontStyle = item.label?.isItalic ? 'italic' : 'normal';
      if(item.label?.color) obj.color = item.label.color;
    }

    if(item?.in_node_name) {
      let layerData = parentLayerOptions.find(childItem => childItem.label === item.in_node_name);

      if(layerData) {
        let thatLayerData = layerData.data as AddLayerData;

        let x = thatLayerData.transform?.anchor?.x;
        let y = thatLayerData.transform?.anchor?.y;
        obj.top = `${y * 100}%`;
        obj.left = `${x * 100}%`;
      }
    }
    return obj;
  }

  /**是否为动效控件选中name预览 */
  const isActControl = useCallback((itemName?: string) => {
    if (!controlItem) return false
    const names = controlItem.name.filter(item => !!item)
    if (!names.length || !itemName) return false;
    return names.includes(itemName)
  }, [controlItem])

  /**非动效选中name 隐藏显示,为选中则显示边框 */
  const getActModeStyle = useCallback((itemName?: string): CSSProperties => {
    if (!controlItem) return {};
    const names = controlItem.name.filter(item => !!item)
    const elseStyle = controlItem.hiddenOther? { display: 'none' } : {}
    return names.includes(itemName || '') ? { border: '1px solid #1677ff' } : elseStyle
  }, [controlItem])

  const formatCss = (item: any, flag?: any): React.CSSProperties | undefined => {
    if(!item?.key) return {};

    const applyBorder = (styles = {}) => ({
      ...styles,
      border: isActControl(item?.tab?.name) || (elementPath?.includes(item.tab?.name) && item.key !== thatMyKey) ? '1px solid #FF2453' : 'none',
    });
    
    switch (item.myType) {
      case 'Layer':
      case 'createChat':
        {
          let thatItem = item as AddLayerData;
          // console.log('---------elementPath:', elementPath);
          const obj = applyBorder({
            ...createCssStyle(thatItem,flag),
            overflow: item.myType === 'createChat' ? 'auto' : 'hidden',
          })
          return obj
        }
      case 'ScrollView':
        {
          let thatItem = item as ScrollViewData;

          return applyBorder({
            ...createCssStyle(thatItem,flag),
          })
        }
      case 'sysdialog_On':
        {
          let thatItem = item as OpenDialogData;
          switch(flag) {
            case 'bg':  // 文本框背景
              return {
                ...createCssStyle(thatItem.bg,flag),
                backgroundImage: `url(${findImageItem(thatItem.bg?.sprite?.res_id)?.url})`,
                backgroundSize: `cover`,
              }
            case 'dialogContent':   // 对话文本内容
              return {
                ...createCssStyle(thatItem.dialogContent,flag),
                lineHeight: thatItem.dialogContent?.label?.spacing || 1.2
              }
            case 'roleAvatar':    // 角色头像图片
              {
                if (thatItem?.roleType === 'spine') {
                  const url = findImageItem(thatItem?.roleSpine?.skeleton?.res_id)?.url
                  return {
                    ...createCssStyle(thatItem?.roleSpine, 'roleAvatarSpine'),
                    backgroundImage: url ? `url(${url})` : '',
                    backgroundSize: `100% 100%`,
                  }
                }
                return {
                  ...createCssStyle(thatItem.roleAvatar, flag),
                  backgroundImage: `url(${findImageItem(thatItem.roleAvatar?.sprite?.res_id)?.url})`,
                  backgroundSize: `cover`,
                }
              }
            case 'roleNameBG':    // 角色名
              return {
                ...createCssStyle(thatItem.roleNameBG,flag),
                backgroundImage: `url(${findImageItem(thatItem.roleNameBG?.sprite?.res_id)?.url})`,
                backgroundSize: `cover`,
              }
            case 'roleNameContent':     // 角色名内容
              return {
                ...createCssStyle(thatItem.roleNameContent,flag),
                fontSize: `${Math.ceil(thatItem.roleNameContent.label.fontSize)}px`,
                fontFamily: thatItem.roleNameContent.label.font || '',
                fontWeight: thatItem.roleNameContent.label.isBold ? 'bold' : 'normal',
                fontStyle: thatItem.roleNameContent.label.isItalic ? 'italic' : 'normal',
                color: thatItem.roleNameContent.label.color,
                textAlign: 'center'
              }
            case 'dialogHideBtn': //隐藏按钮
              return {
                ...createCssStyle(thatItem.hideDialogBtn,flag),
                backgroundImage: `url(${findImageItem(thatItem.hideDialogBtn?.button?.nRes_id)?.url})`,
                overflow:'hidden',
                position:'absolute'
              }
            case 'dialogAutoBtn': //自动播放按钮
            return {
              ...createCssStyle(thatItem.autoRunBtn,flag),
              backgroundImage: `url(${findImageItem(thatItem.autoRunBtn?.button?.nRes_id)?.url})`,
              overflow:'hidden',
              position:'absolute'
            }
          }

          return {
            ...createCssStyle(thatItem.bottom,flag),
            ...getActModeStyle()
          }
        }
      case 'Image':
        {
          const thatItem = item as ImageData;
          const name = thatItem?.tab?.name
          if(flag === 'image') {
            let transformCss = item.sprite?.horizontalFlip ? 'scaleX(-1)' : '';
            transformCss += item.sprite?.verticalFlip ? 'scaleY(-1)' : '';

            if(item?.node && Object.prototype.hasOwnProperty.call(item?.node, 'myFlip')) {
              // console.log('-----myFlip', item)
              transformCss = item.node?.myFlip.horizontalFlip ? 'scaleX(-1)' : '';
              transformCss += item.node?.myFlip.verticalFlip ? 'scaleY(-1)' : '';
            }
            return {
              width: '100%',
              height: '100%',
              // ...createCssStyle(item),
              backgroundImage: `url(${findImageItem(thatItem.sprite?.res_id)?.url})`,
              backgroundSize: `100% 100%`,
              transform: transformCss,
            }
          }
          
          return {
            opacity: thatItem.sprite?.opacity / 100,
            ...createCssStyle(thatItem,flag),
            ...getActModeStyle(name)
          }
        }
      case 'ui_createOptionGroup':
        {
          let thatItem = item as OptionsGroupData;
          // console.log('-----ui_createOptionGroup:', thatItem, flag);
          const name = thatItem?.tab?.name
          if(!isNaN(flag)) {
            let thatFlag = flag as number;
          
            // console.log('------optionData:',thatFlag,  thatItem.optionGroup[thatFlag])
            return {
              ...createCssStyle(thatItem.optionGroup[thatFlag],flag),
              backgroundImage: `url(${findImageItem(thatItem.optionGroup[thatFlag]?.button.nRes_id)?.url})`,
              backgroundSize: `cover`,
              lineHeight: `${thatItem.optionGroup[thatFlag]?.transform?.size?.height}px`,
              ...getActModeStyle(name)
            }
          } else {
            switch (flag) {
              case 'optionGroup':
                return {...createCssStyle(item,flag),...getActModeStyle(name)}
              case 'countdown':
                {
                  let obj = {
                    ...createCssStyle(item.timer,flag),
                    ...getActModeStyle(name)
                  };

                  if(thatItem.isUseTimer && thatItem.timer?.styleType === 2) {
                    // 倒计时
                    if(thatItem.timer?.fontSize) obj.fontSize = `${thatItem.timer.fontSize}px`;
                    if(thatItem.timer?.color) obj.color = thatItem.timer?.color;
                  }
                  return obj;
                }
              case 'progress':
                {
                  let obj = {
                    ...createCssStyle(item.timer,flag),
                    backgroundImage: 'none',
                    backgroundSize: 'cover',
                    ...getActModeStyle(name)
                  };

                  if(thatItem.isUseTimer && thatItem.timer?.styleType === 1) {
                    // 倒计时
                    if(thatItem.timer?.progress_ResId) {
                      obj.backgroundImage = `url(${findImageItem(thatItem.timer?.progress_ResId)?.url})`;
                    }
                  }
                  return obj;
                }
              default:
                return {
                  ...createCssStyle(thatItem,flag),
                  width: `100%`,
                  height: `100%`,
                  marginTop: 0,
                  marginLeft: 0,
                  transform: `translate(-50%, -50%)`,
                  ...getActModeStyle(name)
                }
            }
          }
        }
      case 'ui_createPercentage':
        {
          let thatItem = item as NumericalBarData;
          const name = thatItem?.tab?.name
          return {
            ...createCssStyle(thatItem,flag),
            backgroundImage: `url(${findImageItem(thatItem.sprite?.res_id)?.url})`,
            backgroundSize: `cover`,
            ...getActModeStyle(name)
          }
        }
      case 'ui_createEditBoxGroup':
        {
          let thatItem = item as InputModuleData;
          const name = thatItem?.tab?.name

          if(!isNaN(flag)) {
            let thatFlag = flag as number;

            return {
              ...createCssStyle(thatItem.editBoxGroup[thatFlag],flag),
            }
          }
          if(flag === 'confirmButton') {
            return {
              ...createCssStyle(thatItem.confirmButton,flag),
              backgroundImage: `url(${findImageItem(thatItem.confirmButton?.button?.nRes_id)?.url})`,
              backgroundSize: `cover`,
            }
          }
          return {
            ...createCssStyle(thatItem,flag),
            ...getActModeStyle(name)
          }
        }
      case 'Button':
        {
          let thatItem = item as ButtonData
          const name = thatItem?.tab?.name
          return {
            ...createCssStyle(thatItem,flag),
            backgroundImage: `url(${findImageItem(thatItem.button?.nRes_id)?.url})`,
            backgroundSize: '100% 100%',
            ...getActModeStyle(name)
          }
        }
      case 'ui_createExitButton':
      case 'ui_createBuyButton':
      case 'ui_createAutoRunButton':
        {
          let thatItem = item as ExitGameData | BuyGoodsData | AutoRunButtonData;
          const name = thatItem?.tab?.name
          return {
            ...createCssStyle(thatItem,flag),
            backgroundImage: `url(${findImageItem(thatItem.button?.nRes_id)?.url})`,
            backgroundSize: `100% 100%`,
            ...getActModeStyle(name)
          }
        }
      case 'RichText':
        {
          let thatItem = item as TextBoxData;
          const name = thatItem?.tab?.name
          if(flag === 'richTextBox') {
            let newObj: any = getVerticalTextAlignCss(thatItem.label?.verticalAlign)
            
            return {
              ...newObj,
              ...getActModeStyle(name)
            }
          }
          
          return {
            ...createCssStyle(item,flag),
            ...getActModeStyle(name),
            lineHeight: thatItem.label.spacing
          };
        }
      case 'ui_createVarDisplay':
        {
          let thatItem = item as TextBoxData;
          const name = thatItem?.tab?.name
          if(flag === 'content') {
            let newObj: CSSProperties = {
              width: '100%',
              position: 'absolute'
            }
            switch (thatItem.label?.verticalAlign) {
              case 'VerticalTextAlignment.TOP':
                newObj.top = 0;
                break;
              case 'VerticalTextAlignment.CENTER':
                newObj.top = '50%';
                newObj.transform = 'translateY(-50%)';
                break;
              case 'VerticalTextAlignment.BOTTOM':
                newObj.bottom = 0;
                break;
            }
            switch (thatItem.label?.horizontalAlign) {
              case 'HorizontalTextAlignment.LEFT':
                newObj.textAlign = 'left'
                break;
              case 'HorizontalTextAlignment.CENTER':
                newObj.textAlign = 'center'
                break;
              case 'HorizontalTextAlignment.RIGHT':
                newObj.textAlign = 'right'
                break;
            }
            return {
              ...newObj
            }
          }
          return {...createCssStyle(item,flag),...getActModeStyle(name)};
        }
      case 'Skeleton':{
        let thatItem = item as CreateSkeletonData;
        const name = thatItem?.tab?.name;
        return {
          ...createCssStyle(item),
          backgroundImage: `url(${findImageItem(thatItem?.skeleton?.res_id)?.url})`,
          backgroundSize: `100% 100%`,
          ...getActModeStyle(name)
        }
      }
      case 'ui_createSpecialSlider':{
        let thatItem = item as CreateSpecialSlider;
        const name = thatItem?.tab?.name;
        return {
          ...createCssStyle(item),
          backgroundImage: `url(${findImageItem(thatItem?.sprite?.res_id)?.url})`,
          backgroundSize: `100% 100%`,
          // position:'relative',
          ...getActModeStyle(name)
        }
      }
      default:
        return {...createCssStyle(item,flag),...getActModeStyle()};
    }
  };
  const boxNodeRefs = useRef<any>({})
  const renderContent = (item: any): any => {
    if(thatMyKey && thatMyKey === item.key) {
      // console.log('------preview.children: ', children)
      return children
    }
    const name = item?.tab?.name
    let renderDom = null
    switch (item.myType) {
      case 'Layer':
      case 'createChat': {
        renderDom =  <div 
          key={item.key} 
          className={`${style.viewItem}`}
          style={ formatCss(item) }
        >
          {item.viewChildren.length > 0 
            && item.viewChildren.map((childItem: any) => (
              renderContent(childItem)
            ))
          }
        </div>;
        break;
      }
      case 'ScrollView':{
        renderDom = <div 
        key={item.key} 
        className={style.viewItem}
        style={ formatCss(item) }
      >
        <ScrollPreview scale={1} node={item}>
          {item.viewChildren.length > 0 
          && item.viewChildren.map((childItem: any) => (
            renderContent(childItem)
          ))
          }
        </ScrollPreview>
      </div>;
      break;
      }
      case 'sysdialog_On':{
        let thatItem = item as OpenDialogData
        if(thatItem.isLink){
          const dialogData = uiDialog[thatItem.res_id]?.cocosData
          if(dialogData){
            thatItem = {
              ...dialogData, isLink: true,
              roleNameContent: { ...dialogData.roleNameContent, label: { ...dialogData.roleNameContent.label, string: thatItem?.roleNameContent?.label?.string || '' } },
              dialogContent: { ...dialogData.dialogContent, label: { ...dialogData.dialogContent.label, string: thatItem?.dialogContent?.label?.string || '' } },
              key: thatItem.key
            }
          }else{
            return null
          }
        }
        renderDom = <div
          key={thatItem.key}
          className={style.viewItem}
          style={formatCss(thatItem)}
        >
          <div style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, zIndex: 0 }}>
            {/* 对话框背景、对话框文本、角色名背景、角色名、角色头像 */}
            {
              thatItem.hasBg
              && <div className={style.viewItem} style={formatCss(thatItem, 'bg')}></div>
            }
            <div style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, zIndex: +thatItem?.dialogContent?.node?.index || 0 }}>
              <div className={`${style.viewItem}
            ${thatItem.dialogContent?.label?.horizontalAlign === 'HorizontalTextAlignment.RIGHT'
                  ? style.rightAlign
                  : thatItem.dialogContent?.label?.horizontalAlign === 'HorizontalTextAlignment.CENTER'
                    ? style.centerAlign
                    : style.leftAlign}`} style={{ ...formatCss(thatItem, 'dialogContent'), zIndex: 1 }}
              >
                <div style={{ ...getVerticalTextAlignCss(thatItem.dialogContent?.label?.verticalAlign) }}>
                  <RichTextItem flag='global_dialog' tagText={thatItem.dialogContent?.label?.string} customStyleMap={customStyleMap} />
                </div>
              </div>
              <div className={`${style.viewItem}
            ${thatItem.dialogContent?.label?.horizontalAlign === 'HorizontalTextAlignment.RIGHT'
                  ? style.rightAlign
                  : thatItem.dialogContent?.label?.horizontalAlign === 'HorizontalTextAlignment.CENTER'
                    ? style.centerAlign
                    : style.leftAlign}`} style={{ ...formatCss(thatItem, 'dialogContent'), zIndex: 0 }}
              >
                <div style={{ ...getVerticalTextAlignCss(thatItem.dialogContent?.label?.verticalAlign) }}>
                  <RichTextItem flag='global_dialog' tagText={thatItem.dialogContent?.label?.string} customStyleMap={strokeCustomStyleMap} />
                </div>
              </div>
            </div>
            {
              thatItem.hasRoleAvatar
              && <div className={style.viewItem} style={formatCss(thatItem, 'roleAvatar')}></div>
            }
            {
              thatItem.hasRoleName
              && <>
                <div className={style.viewItem} style={formatCss(thatItem, 'roleNameBG')}></div>
                <div className={style.viewItem} style={formatCss(thatItem, 'roleNameContent')}>
                  {strReplaceAllPlaceholders(thatItem.roleNameContent?.label?.string)}
                </div>
              </>
            }
          </div>
          <div style={{ position: 'absolute', width: '100%', height: '100%', top: 0, left: 0, zIndex: 0 }}>
            {
              !!thatItem.hasHideBtn
              && <div className={style.viewItem} style={formatCss(thatItem, 'dialogHideBtn')}>
                <div style={{ ...customStyleMap[thatItem?.hideDialogBtn?.button?.contentStyle || 'global_text'], whiteSpace: 'nowrap', lineHeight: 1, position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}>{thatItem?.hideDialogBtn?.button?.content}</div>
              </div>
            }
            {
              !!thatItem.hasAutoBtn
              && <div className={style.viewItem} style={formatCss(thatItem, 'dialogAutoBtn')}>
                <div style={{ ...customStyleMap[thatItem?.hideDialogBtn?.button?.contentStyle || 'global_text'], whiteSpace: 'nowrap', lineHeight: 1, position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }}>{thatItem?.autoRunBtn?.button?.content}</div>
              </div>
            }
          </div>
        </div>
        break;
      }
      case 'ui_createOptionGroup':{
        renderDom=<div 
          key={item.key} 
          className={style.viewItem}
          style={ formatCss(item) }
        >
          <div className={style.viewItem} style={ formatCss(item, 'optionGroup')}>
            {
              item.optionGroup?.map((_childItem: OptionData, childIndex: number) => (
                <div 
                  key={childIndex} 
                  className={`${style.viewItem} ${style.optionItem}`}
                  style={ formatCss(item, childIndex) }
                >
                  {
                    _childItem.button?.richContent
                    && <>
                      <div className={style.richTextItemView}>
                        <RichTextItem 
                          flag='global_option'
                          tagText={_childItem.button?.richContent} 
                          customStyleMap={customStyleMap} 
                        />
                      </div>
                      <div className={style.richTextItemView} style={{zIndex: -1}}>
                        <RichTextItem 
                          flag='global_option'
                          tagText={_childItem.button?.richContent} 
                          customStyleMap={strokeCustomStyleMap} 
                        />
                      </div>
                    </>
                  }
                </div>
              ))
            }
          </div>
          {
            (item.isUseTimer && item.timer.styleType === 1)
            && <div className={style.viewItem}
              style={ formatCss(item, 'progress') }
            >  
            </div>
          }
          {
            (item.isUseTimer && item.timer.styleType === 2)
            && <div className={style.viewItem}
              style={ formatCss(item, 'countdown') }
            >
              { formatTime(item.timer.time) }
            </div>
          }
        </div>
        break;
      }
      case 'Image': {
        const maskAction = item?.actionList?.slice?.().reverse?.().find?.((node:any)=>node?.myType === 'act_changeMaskTo' || node?.myType === 'act_changeMaskBy')
        renderDom = <div 
        key={item.key} 
        className={style.viewItem}
        style={ formatCss(item) }
      >
        <div style={ formatCss(item, 'image') }></div>
        {maskAction && getMaskDom(item,maskAction)}
      </div>;
        break;
      }
      case 'Button':{
        const maskAction = item?.actionList?.slice?.().reverse?.().find?.((node:any)=>node?.myType === 'act_changeMaskTo' || node?.myType === 'act_changeMaskBy')
        renderDom = <div 
        key={item.key} 
        className={style.viewItem}
        style={ formatCss(item) }
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            ...customStyleMap[item.button?.contentStyle || 'global_text'],
            lineHeight: `${item?.transform?.size?.height | 1}px`,
            textAlign: 'center',
          }}
        >
          <p style={{ 
            ...strokeCustomStyleMap[item.button?.contentStyle || 'global_text'],
            zIndex: -1,
          }} className='strokeViewText'>
            { item.button?.content }
          </p>
          <p>{ item.button?.content }</p>
          
          {maskAction && getMaskDom(item,maskAction)}
        </div>

      </div>;
        break;
      }
      case 'ui_createEditBoxGroup':{
        renderDom = <div 
        key={item.key} 
        className={style.viewItem}
        style={ formatCss(item) }
      >
        { item.editBoxGroup?.map((childItem: any, childIndex: string | number) => (
          <div 
            key={childIndex} 
            className={style.viewItem}
            style={ formatCss(item, childIndex) }
          >
            <Input
              readOnly
              className={style.myViewInput}
              placeholder={childItem.editBox.placeholder || text.message15}>
          </Input>
          </div>
          
        )) }
        <div className={style.viewItem} style={ formatCss(item, 'confirmButton') }></div>
      </div>
      break;
      }
      case 'RichText':{
        renderDom = <div 
        key={item.key} 
        className={style.viewItem}
        style={ formatCss(item) }
      >
        <div className={`${style.richTextViewItem}`}
          style={{
            width: '100%',
            height: '100%',
          }}
        >
          <div className={`${style.richTextContent} 
            ${item.label?.horizontalAlign === 'HorizontalTextAlignment.RIGHT' 
              ? style.rightAlign
              : item.label?.horizontalAlign === 'HorizontalTextAlignment.CENTER'
                ? style.centerAlign
                : style.leftAlign}`} 
            style={ formatCss(item, 'richTextBox') }
          >
            <RichTextItem flag='global_text' tagText={getRichTextLabelStringText(item.label?.string)} customStyleMap={customStyleMap} />
          </div>
          <div className={`${style.richTextContent} 
            ${item.label?.horizontalAlign === 'HorizontalTextAlignment.RIGHT' 
              ? style.rightAlign
              : item.label?.horizontalAlign === 'HorizontalTextAlignment.CENTER'
                ? style.centerAlign
                : style.leftAlign}`} 
            style={ {...formatCss(item, 'richTextBox'), zIndex: -1} }
          >
            <RichTextItem flag='global_text' tagText={getRichTextLabelStringText(item.label?.string)} customStyleMap={strokeCustomStyleMap} />
          </div>
        </div>
      </div>
      break;
      }
      case 'ui_createVarDisplay':
        {
          const thatItem = item as VarDisplayData;
          renderDom = <div 
            key={item.key} 
            className={style.viewItem}
            style={ formatCss(item) }
          >
            <div style={{
              ...formatCss(item,'content') ,
              ...customStyleMap[thatItem.label.style || 'global_text'],
            }}>
              0000
            </div>
          </div>
          break;
        }
      case 'ui_createExitButton':
      case 'ui_createBuyButton':
      case 'ui_createAutoRunButton':  
      {
        renderDom = <div 
          className={style.viewItem}
          style={ formatCss(item) }
          key={item.key}
        >
          <div style={{ width: '100%', height: '100%', position: 'relative', pointerEvents: 'none', overflow: 'hidden' }}>
            <div style={{ ...customStyleMap[item?.button?.contentStyle || 'global_text'], position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', whiteSpace: 'nowrap', lineHeight: 1 }}>{item?.button?.content}</div>
          </div>
        </div>
        break;
      }
      case 'Skeleton':{
        renderDom = <div 
          className={style.viewItem}
          style={ formatCss(item) }
          key={item.key}
        >
        </div>
        break;
      }
      case 'ui_createSpecialSlider':{
        const ftImg = findImageItem(item?.progress_sprite?.res_id)
        const btnN = findImageItem(item?.handle_button?.nRes_id)
        renderDom = <div 
        className={style.viewItem} 
        style={formatCss(item)}
        key={item.key}>
          <div style={{backgroundImage:`url(${ftImg.url})`,position:'absolute',top:0,left:0,width:'50%',height:'100%',backgroundSize:'200% 100%',pointerEvents:'none'}}/>
          <div style={{backgroundImage:`url(${btnN.url})`,position:'absolute',top:'50%',left:'50%',width:btnN.width,height:btnN.height,backgroundSize:'100% 100%',pointerEvents:'none',transform:'translate(-50%,-50%)'}}/>
        </div>
        break;
      }
      case 'createMessage': {
        const thatItem = item as CreateMessageData;
        const roleAvatarImg = findImageItem(thatItem.roleAvatarResId);
        const picImg = findImageItem(thatItem.picResId);

        renderDom = <MessagePreview
          data={thatItem}
          myImageItem={{pic: picImg, role: roleAvatarImg}}
          customStyleMap={customStyleMap}
          key={thatItem.key}
        >
          <div 
            className={`${style.richTextContent}`} 
            style={{
              position: 'relative',
              zIndex: 1
            }}
          >
            <RichTextItem flag='global_text' tagText={thatItem.content} customStyleMap={customStyleMap} />
          </div>
          <div 
            className={`${style.richTextContent}`} 
            style={{
              position: 'absolute',
              padding: '17px 20px',
              top: 0,
              left: 0,
              zIndex: 0
            }}
          >
            <RichTextItem flag='global_text' tagText={thatItem.content} customStyleMap={strokeCustomStyleMap} />
          </div>
        </MessagePreview>
        break;
      }
      default:
        renderDom = <div 
          className={style.viewItem}
          style={ formatCss(item) }
          key={item.key}
        >
        </div>
        break;
    }

    //动效控件浏览
    if (controlItem && name && isValidElement(renderDom)) {
      const dom = renderDom as any
      //移动
      if (controlItem.movePos && isActControl(name)) {
        if (!boxNodeRefs.current[name]) {
          boxNodeRefs.current[name] = { current: null }
        }
        const dom1 = cloneElement(dom, { ref: boxNodeRefs.current[name], style: { ...dom.props?.style , opacity:1 } });
        
        if(layerComponents.includes(item.myType)) {
          let scale = {
            x: 1,
            y: 1
          };
          if(item?.actionList) {
            item.actionList.forEach((childItem: any) => {
              if(childItem.myType === 'act_scaleTo') {
                scale = {
                  x: +((childItem.toScale.sx / 100).toFixed(1)),
                  y: +((childItem.toScale.sy / 100).toFixed(1)),
                }
              }
            })
          }

          return <div key={name} className={style.viewItem} style={{ zIndex: 999999999, transform: `scale(${scale.x}, ${scale.y})` }}>
            <Draggable scale={typeof controlItem.moveScale === 'number' ? controlItem.moveScale : 1} position={controlItem.movePos} onStop={(_, data) => { controlItem.onMove?.({ x: getInteger(data.lastX), y: getInteger(data.lastY) }) }} nodeRef={boxNodeRefs.current[name]}>{dom1}</Draggable>
          </div>
        }
        return <Draggable scale={typeof controlItem.moveScale === 'number' ? controlItem.moveScale : 1} position={controlItem.movePos} onStop={(_, data) => { controlItem.onMove?.({ x: getInteger(data.lastX), y: getInteger(data.lastY) }) }} nodeRef={boxNodeRefs.current[name]} key={name}>{dom1}</Draggable>
      }
    }
    return renderDom
  };

  const flickerContent = () => {
    if (list.length > 0 && list[list.length - 1]?.myType === 'act_Flicker') {
      let thatItem = list[list.length - 1] as FlickerData;
      return <div 
        className={style.flickerItem}
        style={{
          backgroundColor: `rgb(${thatItem.r} ${thatItem.g} ${thatItem.b})`,
          opacity: thatItem.opacity / 100
        }}
      ></div>
    }
  }
  return (
    <>
      {/* { children } */}
      {
        previewList.map(item => (
          renderContent(item)
        ))
      }
      {
        flickerContent()
      }
    </>
  )
}

export default Preview;
'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Button, Select, Form, Checkbox, ColorPicker, Slider, message, Spin, Tooltip, Switch, Input } from 'antd';
import type {
  ColorPickerProps, 
  CheckboxProps,
  InputNumberProps 
} from 'antd';
import {
  QuestionCircleFilled,
  PlusOutlined,
  CloseCircleOutlined
} from '@ant-design/icons'
import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { 
  OpenDialogData, 
  OpenDialogProps, 
  CustomStyleMap,
  ImgSelectProps,
  // TextAlign,
  CssStyleData,
  EventItem
} from '@/types/modalType';
import { OpenDialogDefaultData, resourceDefaultData } from '@/common/defaultData';
import { LineHeightOptions } from '@/common/config';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';
import { isNotEmptyObject, getURLParams, formatCssStyle, stylesFormatTag, increaseImageWidth, increaseImageHeight, createUuid, getResourcebyIds, replaceAllPlaceholders, getBooleanfromAny, getInteger, uiDialogToCocosDialog, getDialogbyIds, getVerticalTextAlignCss } from '@/common/index';
import { 
  Editor,
  EditorState,
  convertToRaw
} from 'draft-js';
import type { RootState } from "@/lib/store";
import { useAppSelector } from "@/lib/hooks";
import { request } from '@/common/request/index';
import RichText from '../../commonComponent/RichText';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import AppInputNumber from '@/app/components/appInputNumber';
import TimeInputNumer from '@/app/components/timeInputNumer';
import SpineOptionsModal from '@/app/components/spineOptionsModal';
import { defaultsDeep } from 'lodash';
import { DialogForm } from '@/types/uiFormType';
import MyUpload from '@/app/components/myUpload';
import { formatDialogList, strReplaceAllPlaceholders } from '@/common';

const gameId = getURLParams().game_id;

export default function OpenDialogModal(props: OpenDialogProps<OpenDialogData | {}>) {
  const { parentLayerOptions, textStyleOptions, previewList,data, open, onOk, onCancel, add,partVarOptions } = props;
  const text = useContext(LanguageContext);
  const config = useAppSelector((state:RootState) => state.config)
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [flag, setFlag] = useState(2);
  const [isSpineAvatar,setIsSpineAvatar] = useState(false) 
  const [spineOptionMode, setSpineOptionMode] = useState(-1)
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);
  const [myImageItem, setMyImageItem] = useState({
    roleHead: resourceDefaultData,
    roleNameBg: resourceDefaultData,
    dialogBg: resourceDefaultData,
    hideBtnN: resourceDefaultData,
    hideBtnP:resourceDefaultData,
    hideBtnH:resourceDefaultData,
    hideBtnN2: resourceDefaultData,
    hideBtnP2:resourceDefaultData,
    hideBtnH2:resourceDefaultData,
    autoBtnN: resourceDefaultData,
    autoBtnP: resourceDefaultData,
    autoBtnH: resourceDefaultData,
    autoBtnN2: resourceDefaultData, 
    autoBtnH2: resourceDefaultData, 
    autoBtnP2: resourceDefaultData, 
    roleHeadSpine : (resourceDefaultData as typeof resourceDefaultData & {spineId?:string}),
    audio: resourceDefaultData,
  })
  const [myData, setMyData] = useState({
    hasBg: OpenDialogDefaultData.hasBg,
    hasRoleName: OpenDialogDefaultData.hasRoleName,
    hasRoleAvatar: OpenDialogDefaultData.hasRoleAvatar,
    dialogType: OpenDialogDefaultData.dialogType,
    key: OpenDialogDefaultData.key,
    myType: OpenDialogDefaultData.myType,
    name: OpenDialogDefaultData.name,
    res_id: '',
    audio_id: '',
    audio_volume: 80,
  });
  useEffect(()=>{
    console.log('myData',myData)
  },[myData])
  const [myBg, setMyBg] = useState(OpenDialogDefaultData.bottom)
  const [myHeadData, setMyHeadData] = useState(OpenDialogDefaultData.roleAvatar);
  const [myHeadSpine, setMyHeadSpine] = useState(OpenDialogDefaultData.roleSpine);
  const [myNameTextData, setMyNameTextData] = useState({
    ...OpenDialogDefaultData.roleNameContent,
    label: {
      ...OpenDialogDefaultData.roleNameContent.label,
      string: text.roleName
    }
  });
  const [myNameBgData, setMyNameBgData] = useState(OpenDialogDefaultData.roleNameBG);
  const [myDialogsTextData, setMyDialogsTextData] = useState(OpenDialogDefaultData.dialogContent);
  const [myDialogsBgData, setMyDialogsBgData] = useState(OpenDialogDefaultData.bg);
  const [myHasHideBtn,setMyHasHideBtn] = useState(true)
  const [myHideDialogBtn,setMyHideDialogBtn] = useState(OpenDialogDefaultData.hideDialogBtn)
  const [myHasAutoBtn,setMyHasAutoBtn] = useState(true)
  const [myAutoRunBtn,setMyAutoRunBtn] = useState(OpenDialogDefaultData.autoRunBtn)
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [headDraggableFlag, setHeadDraggableFlag] = useState(false);
  const [nameTextDraggableFlag, setNameTextDraggableFlag] = useState(false);
  const [nameBoxDraggableFlag, setNameBoxDraggableFlag] = useState(false);
  const [dialogsTextDraggableFlag, setDialogsTextDraggableFlag] = useState(false);
  const [dialogsBoxDraggableFlag, setDialogsBoxDraggableFlag] = useState(false);
  const [hideBtnDraggableFlag, setHideBtnDraggableFlag] = useState(false);
  const [autoBtnDraggableFlag, setAutoBtnDraggableFlag] = useState(false);
  const [myIsLink,setMyIsLink] = useState(OpenDialogDefaultData.isLink);//是否关联
  // 编辑器内容
  const [myEditorState, setMyEditorState] = useState(EditorState.createEmpty());
  const [myPreviewEditorState, setMyPreviewEditorState] = useState(EditorState.createEmpty());

  const [radioItemActive, setRadioItemActive] = useState(0);
  const [textBoxTextStyles, setTextBoxTextStyles] = useState<React.CSSProperties>({
    top: 0,
    width: '100%',
    position: 'absolute'
  });

  const textHorizontalAlignOptions = [
    { label: text.popupText34, value: 'HorizontalTextAlignment.LEFT' },
    { label: text.popupText35, value: 'HorizontalTextAlignment.CENTER' },
    { label: text.popupText36, value: 'HorizontalTextAlignment.RIGHT' }
  ];
  const textVerticalAlignOptions = [
    { label: text.popupText37, value: 'VerticalTextAlignment.TOP' },
    { label: text.popupText35, value: 'VerticalTextAlignment.CENTER' },
    { label: text.popupText38, value: 'VerticalTextAlignment.BOTTOM' },
  ]
  const dialogAttrOptions = [
    { value: 'DialogType.reserve', label: text.reserve },
    { value: 'DialogType.delayClick', label: text.delayClick },
    { value: 'DialogType.changePage', label: text.changePage },
    { value: 'DialogType.lineFeed', label: text.lineFeed },
    { value: 'DialogType.clickLineFeed', label: text.clickLineFeed },
  ];
  const [formatRgb, setFormatRgb] = useState<ColorPickerProps['format']>('rgb');
  const [colorRgb, setColorRgb] = useState<ColorPickerProps['value']>('rgba(0, 0, 0, 1)');
  const fontList = useAppSelector((state:RootState) => state.home.fontFamilyList);
  const [dialogList, setDialogList] = useState([]);
  const [loadingModal, setLoadingModal] = useState(false);
  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const fontOptions = useMemo(() => {
    return fontList.map(item => {
      return {
        value: item.name.split('.')[0],
        label: item.name.split('.')[0]
      }
    })
  }, [])
  const customStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_dialog: formatCssStyle(config.dialogTextData),
      global_text: formatCssStyle(config.textBoxTextData),
    };
    console.log('----textStyleOptions', textStyleOptions);
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        newMap[item.name] = {
          ...formatCssStyle(item)
        }
      })
    }
    console.log('-----newMap config', newMap)
    return newMap;
  }, [config.dialogTextData, textStyleOptions,config.textBoxTextData]);
  const strokeCustomStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_dialog: formatCssStyle(config.dialogTextData, true)
    };
    
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if(item.name !== 'global_dialog') {
          newMap[item.name] = formatCssStyle(item, true)
        }
      })
    }
    
    return newMap;
  }, [config.dialogTextData, textStyleOptions]);
  const dialogText = useMemo(() => {
    return myDialogsTextData.label.string
  }, [myDialogsTextData.label.string]);

  const initImage = useCallback(async (ids: string[], thatData: OpenDialogData) => {
    try {
      let imageRes = await getResourcebyIds(ids)

      let data = Object.values(imageRes);
      console.log('---data', data);
      setMyImageItem({
        dialogBg: thatData.bg?.sprite?.res_id ? data.find((item: ImgSelectProps) => item.id === thatData.bg.sprite?.res_id.replace('$', ''))|| resourceDefaultData : resourceDefaultData,
        roleHead: thatData.roleAvatar?.sprite?.res_id ? data.find((item: ImgSelectProps) => item.id === thatData.roleAvatar?.sprite?.res_id.replace('$', ''))|| resourceDefaultData : resourceDefaultData,
        roleNameBg: thatData.roleNameBG?.sprite?.res_id ? data.find((item: ImgSelectProps) => item.id === thatData.roleNameBG.sprite?.res_id.replace('$', ''))|| resourceDefaultData : resourceDefaultData,
        roleHeadSpine: thatData?.roleSpine?.skeleton?.res_id ? data.find((item: ImgSelectProps) => item.spineId === thatData?.roleSpine?.skeleton?.res_id?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        hideBtnN: thatData.hideDialogBtn?.button?.nRes_id ? data.find((item: ImgSelectProps) => item.id === thatData.hideDialogBtn?.button?.nRes_id?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        hideBtnP: thatData.hideDialogBtn?.button?.pRes_id ? data.find((item: ImgSelectProps) => item.id === thatData.hideDialogBtn?.button?.pRes_id?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        hideBtnH: thatData.hideDialogBtn?.button?.hRes_id ? data.find((item: ImgSelectProps) => item.id === thatData.hideDialogBtn?.button?.hRes_id?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        hideBtnN2: thatData.hideDialogBtn?.button?.nRes_id2 ? data.find((item: ImgSelectProps) => item.id === thatData.hideDialogBtn?.button?.nRes_id2?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        hideBtnP2: thatData.hideDialogBtn?.button?.pRes_id2 ? data.find((item: ImgSelectProps) => item.id === thatData.hideDialogBtn?.button?.pRes_id2?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        hideBtnH2: thatData.hideDialogBtn?.button?.hRes_id2 ? data.find((item: ImgSelectProps) => item.id === thatData.hideDialogBtn?.button?.hRes_id2?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        autoBtnN: thatData.autoRunBtn?.button?.nRes_id ? data.find((item: ImgSelectProps) => item.id === thatData.autoRunBtn?.button?.nRes_id?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        autoBtnP: thatData.autoRunBtn?.button?.pRes_id ? data.find((item: ImgSelectProps) => item.id === thatData.autoRunBtn?.button?.pRes_id?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        autoBtnH: thatData.autoRunBtn?.button?.hRes_id ? data.find((item: ImgSelectProps) => item.id === thatData.autoRunBtn?.button?.hRes_id?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        autoBtnN2: thatData.autoRunBtn?.button?.nRes_id2 ? data.find((item: ImgSelectProps) => item.id === thatData.autoRunBtn?.button?.nRes_id2?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        autoBtnH2: thatData.autoRunBtn?.button?.hRes_id2 ? data.find((item: ImgSelectProps) => item.id === thatData.autoRunBtn?.button?.hRes_id2?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        autoBtnP2: thatData.autoRunBtn?.button?.pRes_id2 ? data.find((item: ImgSelectProps) => item.id === thatData.autoRunBtn?.button?.pRes_id2?.replace?.('$',''))|| resourceDefaultData : resourceDefaultData,
        audio: thatData.audio_id ? data.find((item: ImgSelectProps) => item.id === thatData.audio_id?.replace?.('$','')) || resourceDefaultData : resourceDefaultData,
      })
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  const getUIDialog = useCallback(async () => {
    return new Promise((resolve, reject) => {
      try {
        request({
          url: `/ui/queryList`,
          method: 'get',
          params: {
            gameId
          }
        }).then((uIRes: { data: string; }) => {
          let dialogListRes = formatDialogList(uIRes.data);
          
          setDialogList(dialogListRes);
          resolve(dialogListRes);
        })
      } catch (error) {
        console.error('----list query', error);
        message.error(text.message3);
        reject([]);
        return false;
      }
    })
    
  }, [text.message3]);

  const myTextStyleOptions = useMemo(() => {
    let newList = [...textStyleOptions];

    newList.unshift({ value: 'global_text', label: text.popupText41, name: 'global_text' },);

    return newList
  }, [text.popupText41, textStyleOptions]);

  const getDialogDetail = async (id: string) => {
    setLoadingModal(true);
    try {
      const uidialogs = await getDialogbyIds([id])
      const uidialog = uidialogs[id]
      console.log('uidialog',uidialog?.uiData)
      setLoadingModal(false);
      if(uidialog?.uiData) {
        const  data : DialogForm  = uidialog?.uiData;
        const { avatar, block, mode, dialogType, name, nameBgImg, talkbgImg, text ,autoBtnSN,hideBtnSN,hideBtnHH,hideBtnHN,hideBtnHP,hideBtnSH,hideBtnSP,autoBtnAN,autoBtnSH,autoBtnSP,autoBtnAH,autoBtnAP} = data;
        const uiData = uiDialogToCocosDialog(data, OpenDialogDefaultData)
        console.log('----data', data);
        setMyData(obj => ({
          ...obj,
          hasBg: mode.includes('bg'),
          hasRoleName: mode.includes('name'),
          hasRoleAvatar: mode.includes('avatar'),
          dialogType: `DialogType.${dialogType}`,
        }));
        setMyBg(obj => ({
          ...obj,
          node: {
            position: { x: Math.round(block.x), y: Math.round(block.y) }
          },
          transform: {
            size: { width: block.w, height: block.h }
          },
        }));
        setMyHeadData(obj => ({
          ...obj,
          sprite: {
            ...obj.sprite,
            res_id: `$${avatar.id}`,
            opacity: avatar.opacity
          },
          node: {
            position: { x: Math.round(avatar.x), y: Math.round(avatar.y) },
            index: uiData.roleAvatar.node.index
          },
          transform: {
            size: { width: avatar.w, height: avatar.h }
          },
        }));
        setMyNameTextData(obj => ({
          ...obj,
          label: {
            ...obj.label,
            font: name.fontFamily,
            fontSize: name.fontSize,
            color: name.color,
            isBold: name.bold,
            isItalic: name.italic
          },
          node: {
            position: { x: Math.round(name.x), y: Math.round(name.y) },
            index: uiData.roleNameContent.node.index
          },
          transform: {
            size: { width: name.w, height: name.h }
          },
        }));
        setMyNameBgData(obj => ({
          ...obj,
          sprite: {
            ...obj.sprite,
            res_id: `$${nameBgImg.id}`,
            opacity: nameBgImg.opacity
          },
          node: {
            position: { x: Math.round(nameBgImg.x ), y: Math.round(nameBgImg.y ) },
            index: uiData.roleNameBG.node.index
          },
          transform: {
            size: { width: nameBgImg.w, height: nameBgImg.h }
          },
        }));
        setMyDialogsTextData(obj => ({
          ...obj,
          label: {
            ...obj.label,
            horizontalAlign: `HorizontalTextAlignment.${text.horizontalAlign}`,
            spacing: text.lineHeight
          },
          node: {
            position: { x: Math.round(text.x ), y: Math.round(text.y ) },
            index: uiData.dialogContent.node.index
          },
          transform: {
            size: { width: text.w, height: text.h }
          },
        }));
        setMyDialogsBgData(obj => ({
          ...obj,
          sprite: {
            ...obj.sprite,
            res_id: `$${talkbgImg.id}`,
            opacity: talkbgImg.opacity
          },
          node: {
            position: { x: Math.round(talkbgImg.x ), y: Math.round(talkbgImg.y ) },
            index: uiData.bg.node.index
          },
          transform: {
            size: { width: talkbgImg.w, height: talkbgImg.h }
          },
          isAlphaHit: data.isAlphaHit === false ? data.isAlphaHit : true
        }));
        setMyImageItem(obj => ({
          ...obj,
          roleHead: {
            ...resourceDefaultData,
            id: avatar.id,
            height: avatar.h,
            width: avatar.w,
            name: avatar.name,
            url: avatar.url,
          },
          roleNameBg: {
            ...resourceDefaultData,
            id: nameBgImg.id,
            height: nameBgImg.h,
            width: nameBgImg.w,
            name: nameBgImg.name,
            url: nameBgImg.url,
          },
          dialogBg: {
            ...resourceDefaultData,
            id: talkbgImg.id,
            height: talkbgImg.h,
            width: talkbgImg.w,
            name: talkbgImg.name,
            url: talkbgImg.url,
          },
          roleHeadSpine:(resourceDefaultData as typeof resourceDefaultData & {spineId?:string}),
          hideBtnN:{...resourceDefaultData,...hideBtnSN},
          hideBtnH:{...resourceDefaultData,...hideBtnSH},
          hideBtnP:{...resourceDefaultData,...hideBtnSP},
          hideBtnN2:{...resourceDefaultData,...hideBtnHN},
          hideBtnH2:{...resourceDefaultData,...hideBtnHH},
          hideBtnP2:{...resourceDefaultData,...hideBtnHP},
          autoBtnN:{...resourceDefaultData,...autoBtnSN},
          autoBtnH:{...resourceDefaultData,...autoBtnSH},
          autoBtnP:{...resourceDefaultData,...autoBtnSP},
          autoBtnN2:{...resourceDefaultData,...autoBtnAN},
          autoBtnH2:{...resourceDefaultData,...autoBtnAH},
          autoBtnP2:{...resourceDefaultData,...autoBtnAP},
        }))
        setIsSpineAvatar(data?.roleType === 'spine')
        setMyHeadSpine(old=>({...old,node:{...old.node,position:{x:avatar.x,y:avatar.y}}}))
        if (data?.avatarSpine) {
          const { scale, ...other } = data.avatarSpine
          setMyHeadSpine(old => ({ ...old, node: { ...old.node, scale: { x: scale, y: scale } }, skeleton: { ...other } }))
          const id = other?.res_id?.replace('$', '')
          if (id) {
            const res = await getResourcebyIds([id])
            res[id]?.spineId && setMyImageItem(old => ({ ...old, roleHeadSpine: res[id] }))
          }
        }
        setMyHasAutoBtn(uiData.hasAutoBtn)
        setMyAutoRunBtn(uiData.autoRunBtn)
        setMyHasHideBtn(uiData.hasHideBtn)
        setMyHideDialogBtn(uiData.hideDialogBtn)
      }
    } catch (error) {
      setLoadingModal(false);
      console.error('----list query', error);
      message.error(text.message3);
      return false;
    }
  };

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data)) {
      let thatData = data as OpenDialogData;

      const isLink = getBooleanfromAny(thatData?.isLink,false) 
      setMyIsLink(isLink)
      focusEvent({target:{className:''}})
      if(!isLink){
      setMyData({
        hasBg:  getBooleanfromAny(thatData.hasBg,true),
        hasRoleName: getBooleanfromAny(thatData.hasRoleName,true),
        hasRoleAvatar: getBooleanfromAny(thatData.hasRoleAvatar,true),
        dialogType: thatData.dialogType || '',
        key: thatData.key,
        myType: thatData.myType,
        name: thatData.name,
        res_id: thatData.res_id || '',
        audio_id: thatData.audio_id || '',
        audio_volume: thatData.audio_volume || 80,
      })
      setMyBg({
        node: {
          position: { 
            x: thatData.bottom?.node?.position?.x || 0, 
            y: thatData.bottom?.node?.position?.y || 0, 
          }
        },
        transform: {
          size: { 
            width: thatData.bottom?.transform?.size?.width || 0,
            height: thatData.bottom?.transform?.size?.height || 0,
          }
        },
      });
      setMyHeadData({
        sprite: {
          res_id: thatData.roleAvatar?.sprite?.res_id || '',
          opacity: thatData.roleAvatar?.sprite?.opacity || 100,
        },
        node: {
          position: { 
            x: thatData.roleAvatar?.node?.position?.x || 0,
            y: thatData.roleAvatar?.node?.position?.y || 0
          },
          index: thatData?.roleAvatar?.node?.index || 0,
        },
        transform: {
          size: { 
            width: thatData.roleAvatar?.transform?.size?.width || 0, 
            height: thatData.roleAvatar?.transform?.size?.height || 0 
          }
        }
      });
      if(thatData?.roleType === 'spine'){ setIsSpineAvatar(true) }
      setMyHeadSpine(defaultsDeep(JSON.parse(JSON.stringify(thatData?.roleSpine || {})),JSON.parse(JSON.stringify(OpenDialogDefaultData.roleSpine)) ));
      setMyNameTextData({
        label: {
          string: thatData.roleNameContent?.label?.string || '',
          font: thatData.roleNameContent?.label?.font || '',
          fontSize: thatData.roleNameContent?.label?.fontSize || 30,
          color: thatData.roleNameContent?.label?.color || 'rgba(0, 0, 0, 1)',
          isBold: getBooleanfromAny(thatData.roleNameContent?.label?.isBold),
          isItalic: getBooleanfromAny(thatData.roleNameContent?.label?.isItalic)
        },
        node: {
          position: { 
            x: thatData.roleNameContent?.node?.position?.x || 0, 
            y: thatData.roleNameContent?.node?.position?.y || 0
          },
          index: thatData?.roleNameContent?.node?.index || 0,
        },
        transform: {
          size: { 
            width: thatData.roleNameContent?.transform?.size?.width || 0, 
            height: thatData.roleNameContent?.transform?.size?.height || 0, 
          }
        }
      });
      setMyNameBgData({
        sprite: {
          res_id: thatData.roleNameBG?.sprite?.res_id || '',
          opacity: thatData.roleNameBG?.sprite?.opacity || 100,
        },
        node: {
          position: { 
            x: thatData.roleNameBG?.node?.position?.x || 0,
            y: thatData.roleNameBG?.node?.position?.y || 0
          },
          index: thatData?.roleNameBG?.node?.index || 0,
        },
        transform: {
          size: { 
            width: thatData.roleNameBG?.transform?.size?.width || 0, 
            height: thatData.roleNameBG?.transform?.size?.height || 0 
          }
        }
      });
      setMyDialogsTextData({
        label: {
          string: thatData.dialogContent?.label?.string || '',
          horizontalAlign: thatData.dialogContent?.label?.horizontalAlign || 'HorizontalTextAlignment.LEFT',
          verticalAlign: thatData.dialogContent?.label?.verticalAlign || 'VerticalTextAlignment.TOP',
          spacing: thatData.dialogContent?.label?.spacing || 1,
        },
        node: {
          position: { 
            x: thatData.dialogContent?.node?.position?.x || 0, 
            y: thatData.dialogContent?.node?.position?.y || 0, 
          },
          index: thatData?.dialogContent?.node?.index || 0,
        },
        transform: {
          size: { 
            width: thatData.dialogContent?.transform?.size?.width || 0,
            height: thatData.dialogContent?.transform?.size?.height || 0, 
          }
        }
      });
      setMyDialogsBgData({
        sprite: {
          res_id: thatData.bg?.sprite?.res_id || '',
          opacity: thatData.bg?.sprite?.opacity || 100,
        },
        node: {
          position: { 
            x: thatData.bg?.node?.position?.x || 0,
            y: thatData.bg?.node?.position?.y || 0
          },
          index: thatData?.bg?.node?.index || 0,
        },
        transform: {
          size: { 
            width: thatData.bg?.transform?.size?.width || 0, 
            height: thatData.bg?.transform?.size?.height || 0 
          }
        },
        isAlphaHit: thatData.bg?.isAlphaHit === false ? thatData.bg?.isAlphaHit : true
      });
      setMyHasHideBtn(getBooleanfromAny(thatData?.hasHideBtn,true))
      setMyHideDialogBtn({
        node: {
          position: { x: thatData?.hideDialogBtn?.node?.position?.x || 0, y: thatData?.hideDialogBtn?.node?.position?.y || 0 },
          scale: { x: thatData?.hideDialogBtn?.node?.scale?.x || 0, y: thatData?.hideDialogBtn?.node?.scale?.y || 0 },
        },
        transform:{
          anchor:{x:0.5,y:0.5},
        },
        button:{
          content:thatData?.hideDialogBtn?.button?.content || '',
          content2:thatData?.hideDialogBtn?.button?.content2 || '',
          contentStyle:thatData?.hideDialogBtn?.button?.contentStyle || 'global_text',
          pRes_id:thatData?.hideDialogBtn?.button?.pRes_id || '',
          nRes_id:thatData?.hideDialogBtn?.button?.nRes_id || '',
          hRes_id:thatData?.hideDialogBtn?.button?.hRes_id || '',
          pRes_id2:thatData?.hideDialogBtn?.button?.pRes_id2 || '',
          nRes_id2:thatData?.hideDialogBtn?.button?.nRes_id2 || '',
          hRes_id2:thatData?.hideDialogBtn?.button?.hRes_id2 || '',
        },
      })
      setMyHasAutoBtn(getBooleanfromAny(thatData?.hasAutoBtn,true))
      setMyAutoRunBtn({
        node: {
          position: { x: thatData?.autoRunBtn?.node?.position?.x || 0, y: thatData?.autoRunBtn?.node?.position?.y || 0 },
          scale: { x: thatData?.autoRunBtn?.node?.scale?.x || 0, y: thatData?.autoRunBtn?.node?.scale?.y || 0 },
        },
        transform:{
          anchor:{x:0.5,y:0.5},
        },
        button:{
          content:thatData?.autoRunBtn?.button?.content || '',
          content2:thatData?.autoRunBtn?.button?.content2 || '',
          contentStyle:thatData?.autoRunBtn?.button?.contentStyle || 'global_text',
          pRes_id:thatData?.autoRunBtn?.button?.pRes_id || '',
          nRes_id:thatData?.autoRunBtn?.button?.nRes_id || '',
          hRes_id:thatData?.autoRunBtn?.button?.hRes_id || '',
          nRes_id2:thatData?.autoRunBtn?.button?.nRes_id2 || '',
          pRes_id2:thatData?.autoRunBtn?.button?.pRes_id2 || '',
          hRes_id2:thatData?.autoRunBtn?.button?.hRes_id2 || '',
        },
      })
   
      }else{
        setMyNameTextData(old=>({
          ...old,
          label: {
            ...old.label,
            string: thatData.roleNameContent?.label?.string || '',
            font: thatData.roleNameContent?.label?.font || '',
            fontSize: thatData.roleNameContent?.label?.fontSize || 30,
            color: thatData.roleNameContent?.label?.color || 'rgba(0, 0, 0, 1)',
            isBold: getBooleanfromAny(thatData.roleNameContent?.label?.isBold),
            isItalic: getBooleanfromAny(thatData.roleNameContent?.label?.isItalic)
          }
        }));
        setMyData(old=>({...old,
          key:thatData.key,
          res_id: thatData.res_id || '',
          audio_id: thatData.audio_id || '',
          audio_volume: thatData.audio_volume || 80,
        }))
        setMyDialogsTextData(old=>({
          ...old,
            label: {
              string: thatData.dialogContent?.label?.string || '',
              horizontalAlign: thatData.dialogContent?.label?.horizontalAlign || 'HorizontalTextAlignment.LEFT',
              verticalAlign: thatData.dialogContent?.label?.verticalAlign || 'VerticalTextAlignment.TOP',
              spacing: thatData.dialogContent?.label?.spacing || 1,
            }
        }));
      }

      setTextBoxTextStyles(getVerticalTextAlignCss(thatData.dialogContent?.label?.verticalAlign));
      (async()=>{
        let imgArr = [
          thatData.bg?.sprite?.res_id.replace('$', ''),
          thatData.roleAvatar?.sprite?.res_id.replace('$', ''),
          thatData.roleNameBG?.sprite?.res_id.replace('$', ''),
          thatData.roleSpine?.skeleton?.res_id?.replace?.('$', ''),
          thatData.hideDialogBtn?.button?.nRes_id?.replace?.('$',''),
          thatData.hideDialogBtn?.button?.pRes_id?.replace?.('$',''),
          thatData.hideDialogBtn?.button?.hRes_id?.replace?.('$',''),
          thatData.hideDialogBtn?.button?.nRes_id2?.replace?.('$',''),
          thatData.hideDialogBtn?.button?.pRes_id2?.replace?.('$',''),
          thatData.hideDialogBtn?.button?.hRes_id2?.replace?.('$',''),
          thatData.autoRunBtn?.button?.nRes_id?.replace?.('$',''),
          thatData.autoRunBtn?.button?.pRes_id?.replace?.('$',''),
          thatData.autoRunBtn?.button?.hRes_id?.replace?.('$',''),
          thatData.autoRunBtn?.button?.nRes_id2?.replace?.('$',''),
          thatData.audio_id?.replace?.('$',''),
          thatData.autoRunBtn?.button?.hRes_id2?.replace?.('$',''),
          thatData.autoRunBtn?.button?.pRes_id2?.replace?.('$',''),
        ];
        console.log('----imgArr',imgArr);
        await initImage(imgArr, thatData);
        isLink && await getDialogDetail(thatData.res_id);
      })()
    } else {
      setMyData({
        key: createUuid(),
        hasBg: OpenDialogDefaultData.hasBg,
        hasRoleName: OpenDialogDefaultData.hasRoleName,
        hasRoleAvatar: OpenDialogDefaultData.hasRoleAvatar,
        dialogType: OpenDialogDefaultData.dialogType,
        // key: OpenDialogDefaultData.key,
        myType: OpenDialogDefaultData.myType,
        name: OpenDialogDefaultData.name,
        res_id: '',
        audio_id: '',
        audio_volume: 80,
      })
      setMyBg(OpenDialogDefaultData.bottom);
      setMyHeadData(OpenDialogDefaultData.roleAvatar);
      setMyNameTextData({
        ...OpenDialogDefaultData.roleNameContent,
        label: {
          ...OpenDialogDefaultData.roleNameContent.label,
          string: text.roleName,
          font: fontOptions[0]?.value || ''
        }
      });
      setMyNameBgData(OpenDialogDefaultData.roleNameBG);
      setMyDialogsTextData(OpenDialogDefaultData.dialogContent);
      setMyDialogsBgData(OpenDialogDefaultData.bg);
      setMyImageItem({
        roleHead: resourceDefaultData,
        roleNameBg: resourceDefaultData,
        dialogBg: resourceDefaultData,
        roleHeadSpine: resourceDefaultData,
        autoBtnN: resourceDefaultData,
        autoBtnP: resourceDefaultData,
        autoBtnH: resourceDefaultData,
        autoBtnN2: resourceDefaultData,
        hideBtnN: resourceDefaultData,
        hideBtnH: resourceDefaultData,
        hideBtnP: resourceDefaultData,
        hideBtnN2: resourceDefaultData,
        hideBtnP2: resourceDefaultData,
        hideBtnH2: resourceDefaultData,
        autoBtnH2: resourceDefaultData,
        autoBtnP2: resourceDefaultData,
        audio: resourceDefaultData,
      })
    }
    getUIDialog()
    .then((dialogListRes) => {
      console.log('------dialogListRes', dialogListRes);
      if(!isNotEmptyObject(data) && Array.isArray(dialogListRes)) {
        let defaultId = dialogListRes.find(item => item.isDefault)?.value
        console.log('-----defaultId', defaultId);
        // getDialogDetail(defaultId);
        currentDialogChange(defaultId)
      }
    });
  }, [data])

  useEffect(() => {
    let thatPreviewList: EventItem[] = [...previewList];

    if(data && isNotEmptyObject(data)) {
      thatPreviewList = [...previewList].map(item => {
        if(item.key === myData.key) {
          item = {
            ...myData,
            bottom: myBg,
            roleAvatar: myHeadData,
            dialogContent: {
              ...myDialogsTextData,
              label: {
                ...myDialogsTextData.label,
                // string: 
              }
            },
            bg: myDialogsBgData,
            roleNameContent: myNameTextData,
            roleNameBG: myNameBgData
          }
        }
        return item
      })
    } else {
      thatPreviewList = [ 
        ...previewList, 
        {
          ...myData,
            bottom: myBg,
            roleAvatar: myHeadData,
            dialogContent: {
              ...myDialogsTextData,
              label: {
                ...myDialogsTextData.label,
                // string: 
              }
            },
            bg: myDialogsBgData,
            roleNameContent: myNameTextData,
            roleNameBG: myNameBgData
        } 
      ];
    }

    console.log('-------newList: ', thatPreviewList);
    setMyPreviewList(thatPreviewList);
  }, [data, myData.key, previewList]);
  
  const focusEvent = (e: any) => {
    // console.log('---e222222222', e);
    const isDraggable: any = (element: any, _className: string) => {
      if (myIsLink) return false
      if (element.className.indexOf(_className) > -1) {
        return true;
      }
      if (element.parentElement) {
        return isDraggable(element.parentElement, _className);
      }
      return false;
    };
    console.log('-----isDraggable', isDraggable(e.target, 'draggableBox'))
    // setDraggableFlag(false);
    // setHeadDraggableFlag(false);
    // setNameTextDraggableFlag(false);
    // setNameBoxDraggableFlag(false);
    // setDialogsTextDraggableFlag(false);
    // setDialogsBoxDraggableFlag(false);
    setDraggableFlag(isDraggable(e.target, 'draggableBox'));
    if(isDraggable(e.target, 'head')) {
      setHeadDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setHeadDraggableFlag(false);
    }
    if(isDraggable(e.target, 'nameText')) {
      setNameTextDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setNameTextDraggableFlag(false);
    }
    if(isDraggable(e.target, 'nameBox')) {
      setNameBoxDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setNameBoxDraggableFlag(false);
    }
    if(isDraggable(e.target, 'dialogsText')) {
      setDialogsTextDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setDialogsTextDraggableFlag(false);
    }
    if(isDraggable(e.target, 'dialogsBox')) {
      setDialogsBoxDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setDialogsBoxDraggableFlag(false);
    }
    if(isDraggable(e.target, 'hideBtn')) {
      setHideBtnDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setHideBtnDraggableFlag(false);
    }
    if(isDraggable(e.target, 'autoBtn')) {
      setAutoBtnDraggableFlag(true);
      setDraggableFlag(false);
    } else {
      setAutoBtnDraggableFlag(false);
    }
  };

  const currentDialogChange = (value: string) => {
    setMyData(obj => ({
      ...obj,
      res_id: value
    }));
    getDialogDetail(value);
  }
  const checkboxRoleNameChange: CheckboxProps['onChange'] = (e) => {
    console.log('checked = ', e);
    setMyData({
      ...myData,
      hasRoleName: e.target.checked
    })
  };
  const checkboxRoleHeadChange: CheckboxProps['onChange'] = (e) => {
    console.log('checked = ', e);
    setMyData({
      ...myData,
      hasRoleAvatar: e.target.checked
    })
  };
  const checkboxBgChange: CheckboxProps['onChange'] = (e) => {
    console.log('checked = ', e);
    setMyData({
      ...myData,
      hasBg: e.target.checked
    })
  };

  const editorOnChange = (newEditorState: EditorState) => {
    setMyEditorState(newEditorState);
    setMyPreviewEditorState(replaceAllPlaceholders(newEditorState));
  }
  const myNameTextBlur = (value: string) => {
    console.log('-------myNameTextBlur.value:', value);
    setMyNameTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        string: value
      }
    }))
  }

  // 对话框层 myBg
  const bgSizeWidthChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyBg(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          ...obj.transform.size,
          width: myValue
        }
      }
    }))
  }
  const bgSizeHeightChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyBg(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          ...obj.transform.size,
          height: myValue
        }
      }
    }))
  }
  const bgPositionXChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyBg(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          x: myValue
        }
      }
    }))
  }
  const bgPositionYChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyBg(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          y: myValue
        }
      }
    }))
  }
  // 对话框 myDialogsTextData
  const dialogsTextSizeWidthChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number')return
    setMyDialogsTextData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          ...obj.transform.size,
          width: value
        }
      }
    }))
  }
  const dialogsTextSizeHeightChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number')return
    setMyDialogsTextData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          ...obj.transform.size,
          height: value
        }
      }
    }))
  }
  const dialogsTextPositionXChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyDialogsTextData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          x: myValue
        }
      }
    }))
  }
  const dialogsTextPositionYChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyDialogsTextData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          y: myValue
        }
      }
    }))
  }
  const textAlignOnChange = (value: string) => {
    setMyDialogsTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        horizontalAlign: value
      }
    }))
  }
  const textVerticalAlignOnChange = (value: string) => {
    setTextBoxTextStyles(getVerticalTextAlignCss(value));
    setMyDialogsTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        verticalAlign: value
      }
    }))
  }
  const lineHeightChange = (value: number) => {
    setMyDialogsTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        spacing: value
      }
    }))
  }
  const dialogTypeChange = (value: string) => {
    setMyData(obj => ({
      ...obj,
      dialogType: value
    }))
  }
  
  // 角色名 myNameTextData
  const nameFontChange = (value: string) => {
    setMyNameTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        font: value
      }
    }))
  }
  const nameFontSizeChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyNameTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        fontSize: myValue
      }
    }))
  }
  const fontWeightClick = () => {
    setMyNameTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        isBold: !obj.label.isBold
      }
    }))
  }
  const fontStyleClick = () => {
    setMyNameTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        isItalic: !obj.label.isItalic
      }
    }))
  }
  const colorChange = (value: ColorPickerProps['value']) => {
    setColorRgb(value);

    let color = (typeof value === 'string' ? value : value?.toRgbString()) || 'rgba(0, 0, 0, 1)'
    
    setMyNameTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        color: color
      }
    }))
  }
  const nameTextWidthChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyNameTextData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          ...obj.transform.size,
          width: myValue
        }
      }
    }))
  }
  const nameTextHeightChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyNameTextData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          ...obj.transform.size,
          height: myValue
        }
      }
    }))
  }
  const nameTextPositionXChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyNameTextData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          x: myValue
        }
      }
    }))
  }
  const nameTextPositionYChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyNameTextData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          y: myValue
        }
      }
    }))
  }
  //角色名称背景 MyNameBgData
  const nameBgWidthChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;
    let height = myDialogsBgData.transform?.size?.height;

    if(myImageItem.roleNameBg?.id) {
      height = +((increaseImageWidth(myImageItem.roleNameBg.width, myImageItem.roleNameBg.height, myValue)).toFixed(0));
    }

    setMyNameBgData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          width: myValue,
          height: height
        }
      }
    }))
  }
  const nameBgHeightChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    let width = myDialogsBgData.transform?.size?.width;

    if(myImageItem.roleNameBg?.id) {
      width = +((increaseImageWidth(myImageItem.roleNameBg.height, myImageItem.roleNameBg.width, value)).toFixed(0));
    }

    setMyNameBgData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          width: width,
          height: value
        }
      }
    }))
  }
  const nameBgPositionXChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;
    setMyNameBgData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          x: myValue
        }
      }
    }))
  }
  const nameBgPositionYChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyNameBgData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          y: myValue
        }
      }
    }))
  }
  const audioVolumeChange = (value: number) => {
    setMyData(obj => ({
      ...obj,
      audio_volume: value
    }))
  }
  const audioVolumeInputChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return

    setMyData(obj => ({
      ...obj,
      audio_volume: value
    }))
  }
  const nameBgOpacityChange = (value: number) => {
    setMyNameBgData(obj =>({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: value
      }
    }))
  }
  const nameBgOpacityInputChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyNameBgData(obj =>({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: myValue
      }
    }))
  }
  // 角色头像 myHeadData
  const headWidthChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;
    let height = myDialogsBgData.transform?.size?.height;

    if(myImageItem.roleHead?.id) {
      height = +((increaseImageWidth(myImageItem.roleHead.width, myImageItem.roleHead.height, myValue)).toFixed(0));
    }

    setMyHeadData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          width: myValue,
          height: height
        }
      }
    }))
  }
  const headHeightChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;
    let width = myDialogsBgData.transform?.size?.width;

    if(myImageItem.roleHead?.id) {
      width = +((increaseImageHeight(myImageItem.roleHead.height, myImageItem.roleHead.width, myValue)).toFixed(0));
    }

    setMyHeadData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          width: width,
          height: myValue
        }
      }
    }))
  }
  const headPositionXChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyHeadData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          x: myValue
        }
      }
    }))
  }
  const headPositionYChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyHeadData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          y: myValue
        }
      }
    }))
  }
  const headOpacityChange = (value: number) => {
    setMyHeadData(obj =>({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: value
      }
    }))
  }
  const headOpacityInputChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyHeadData(obj =>({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: myValue
      }
    }))
  }
  // 对话框背景 myDialogsBgData
  const dialogsBgWidthChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return

    const myValue = value;
    let height = myDialogsBgData.transform?.size?.height;

    if(myImageItem.dialogBg?.id) {
      height = +((increaseImageWidth(myImageItem.dialogBg.width, myImageItem.dialogBg.height, myValue)).toFixed(0));
    }
    setMyDialogsBgData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          width: myValue,
          height: height
        }
      }
    }))
  }
  const dialogsBgHeightChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;
    let width = myDialogsBgData.transform?.size?.width;

    if(myImageItem.dialogBg?.id) {
      width = +((increaseImageHeight(myImageItem.dialogBg.height, myImageItem.dialogBg.width, myValue)).toFixed(0));
    }
    
    setMyDialogsBgData(obj => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          width: width,
          height: myValue
        }
      }
    }))
  }
  const dialogsBgPositionXChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyDialogsBgData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          x: myValue
        }
      }
    }))
  }
  const dialogsBgPositionYChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyDialogsBgData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        position: {
          ...obj.node.position,
          y: myValue
        }
      }
    }))
  }
  const dialogsBgOpacityChange = (value: number) => {
    setMyDialogsBgData(obj =>({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: value
      }
    }))
  }
  const dialogsBgOpacityInputChange: InputNumberProps['onChange'] = (value) => {
    if(typeof value !== 'number') return
    const myValue = value;

    setMyDialogsBgData(obj =>({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: myValue
      }
    }))
  }
  const isAlphaHitChange = (checked: boolean) => {
    setMyDialogsBgData(obj => ({
      ...obj,
      isAlphaHit: checked
    }))
  }

   // 选择素材弹窗操作
   const handleBtnBg = (flag: number) => {
    setMyImageItemFlag(flag);
    setFlag(flag === 14 ? 5 : 2);
    showUITemplateModal()
  }
  const showUITemplateModal = () => {
    setIsModalUITemplateFlag(true);
  }
  const handleUITemplateOk = () => {
    setIsModalUITemplateFlag(false);
  };
  const handleUITemplateCancel = () => {
    setIsModalUITemplateFlag(false);
  };
  const selectImg = (data: ImgSelectProps, flag?:number) => {
    console.log('----data', data);
    const size = {
      width: data.width,
      height: data.height
    };
  
    const updateMyImageItem = (key: keyof typeof myImageItem, data: any) => {
      setMyImageItem((obj: any) => ({
        ...obj,
        [key]: data
      }));
    };
    
    switch (typeof flag === 'number' ? flag : myImageItemFlag) {
      case 1:
        console.log('-----是角色头像');
        if(!data.spineId){
          updateMyImageItem('roleHead', data);
          setMyHeadData(obj => ({
            ...obj,
            sprite: {
              ...obj.sprite,
              res_id: `$${data.id}`
            },
            transform: {
              size: size
            }
          }))
          setIsSpineAvatar(false)
        }else{
          updateMyImageItem('roleHeadSpine', data);
          setMyHeadSpine(obj => ({ ...obj, skeleton: { ...obj.skeleton, skinData: [], animationData: [], res_id: `$${data.spineId}` } }))
          setIsSpineAvatar(true)
        }
        
        break;
      case 2:
        console.log('------是角色名称背景');
        updateMyImageItem('roleNameBg', data);
        setMyNameBgData(obj => ({
          ...obj,
          sprite: {
            ...obj.sprite,
            res_id: `$${data.id}`
          },
          transform: {
            size: size
          }
        }))
        break;
      case 3:
        console.log('------是对话背景');
        updateMyImageItem('dialogBg', data);
        setMyDialogsBgData(obj => ({
          ...obj,
          sprite: {
            ...obj.sprite,
            res_id: `$${data.id}`
          },
          transform: {
            size: size
          }
        }))
        break;
      case 4:
        // 隐藏对话框按钮 对话框显示 正常态
        updateMyImageItem('hideBtnN', data);
        setMyHideDialogBtn(old=>({...old,node:{...old.node,scale:{x:100,y:100}},button: { ...old.button, nRes_id: `$${data.id}`}}))
        break;
      case 5:
        // 隐藏对话框按钮 对话框显示 悬停态
        updateMyImageItem('hideBtnH', data);
        setMyHideDialogBtn(old=>({...old,button: { ...old.button, hRes_id: `$${data.id}`}}))
        break;
      case 6:
        // 隐藏对话框按钮 对话框显示 点击态
        updateMyImageItem('hideBtnP', data);
        setMyHideDialogBtn(old=>({...old,button: { ...old.button, pRes_id: `$${data.id}`}}))
        break;
      case 7:
        // 隐藏对话框按钮 对话框隐藏 正常态
        updateMyImageItem('hideBtnN2', data);
        setMyHideDialogBtn(old=>({...old,button: { ...old.button, nRes_id2: `$${data.id}`}}))
        break;
      case 8:
        // 隐藏对话框按钮 对话框隐藏 悬停态
        updateMyImageItem('hideBtnH2', data);
        setMyHideDialogBtn(old=>({...old,button: { ...old.button, hRes_id2: `$${data.id}`}}))
        break;
      case 9:
        // 隐藏对话框按钮 对话框隐藏 点击态
        updateMyImageItem('hideBtnP2', data);
        setMyHideDialogBtn(old=>({...old,button: { ...old.button, pRes_id2: `$${data.id}`}}))
        break;
      case 10:
        // 自动播放按钮 未启用 正常态
        updateMyImageItem('autoBtnN', data);
        setMyAutoRunBtn(old=>({...old,button: { ...old.button, nRes_id: `$${data.id}`}}))
        break;
      case 11:
        // 自动播放按钮 未启用 悬停态
        updateMyImageItem('autoBtnH', data);
        setMyAutoRunBtn(old=>({...old,button: { ...old.button, hRes_id: `$${data.id}`}}))
        break;
      case 12:
        // 自动播放按钮 未启用 点击态
        updateMyImageItem('autoBtnP', data);
        setMyAutoRunBtn(old=>({...old,button: { ...old.button, pRes_id: `$${data.id}`}}))
        break;
      case 13:
        // 自动播放按钮 启用 正常态
        updateMyImageItem('autoBtnN2', data);
        setMyAutoRunBtn(old=>({...old,button: { ...old.button, nRes_id2: `$${data.id}`}}))
        break;
      case 14:
        updateMyImageItem('audio', data);
        setMyData(prev => ({ ...prev, audio_id: `$${data.id}` }))
        break;
      case 15:
        // 自动播放按钮 启用 悬停态
        updateMyImageItem('autoBtnH2', data);
        setMyAutoRunBtn(old=>({...old,button: { ...old.button, hRes_id2: `$${data.id}`}}))
        break;
      case 16:
        // 自动播放按钮 启用 悬停态
        updateMyImageItem('autoBtnP2', data);
        setMyAutoRunBtn(old=>({...old,button: { ...old.button, pRes_id2: `$${data.id}`}}))
        break;
    }
  
    setIsModalUITemplateFlag(false);
  }

  function getString(thisEditorState: EditorState) {
    const rawContentState = convertToRaw(thisEditorState.getCurrentContent());
    let string: string = '';

    console.log('----rawContentState', rawContentState);

    rawContentState.blocks.forEach((item, index) => {
      let styles = item.inlineStyleRanges;
      let textValue = item.text;

      styles.sort((a, b) => a.offset - b.offset);

      console.log('------styles：', styles, textValue);
      let tagString = stylesFormatTag(textValue, styles, 'global_dialog');
      console.log('------tagString:', tagString);
      if(index !== 0) string += `\n${tagString}`;
      else string += `${tagString}`;
    })
    console.log('----string:', string);
    return string;
  }

  const setSpineOptionModeFn = (mode:0|1)=>{
    if(!myHeadSpine?.skeleton?.res_id?.replace?.('$','')){
      return message.error(text.popupText344)
    }
    setSpineOptionMode(mode)
  }

  const myOnOk = () => {
    console.log('-------myONOk111111')
    
    
    setMyDialogsTextData(obj => ({
      ...obj,
      label: {
        ...obj.label,
        string: getString(myEditorState)
      }
    }))
    let roleType=''
    if(isSpineAvatar){ roleType = 'spine' }
    console.log('数据',{
      ...myData,
      bottom: myBg,
      roleAvatar: myHeadData,
      dialogContent: {
        ...myDialogsTextData,
        label: {
          ...myDialogsTextData.label,
          string: getString(myEditorState)
        }
      },
      bg: myDialogsBgData,
      roleNameContent: myNameTextData,
      roleNameBG: myNameBgData,
      roleSpine:myHeadSpine,
      roleType,
      hasHideBtn:myHasHideBtn,
      hideDialogBtn:myHideDialogBtn,
      hasAutoBtn:myHasAutoBtn,
      autoRunBtn:myAutoRunBtn,
      isLink:myIsLink,
    })
    onOk({
      ...myData,
      bottom: myBg,
      roleAvatar: myHeadData,
      dialogContent: {
        ...myDialogsTextData,
        label: {
          ...myDialogsTextData.label,
          string: getString(myEditorState)
        }
      },
      bg: myDialogsBgData,
      roleNameContent: myNameTextData,
      roleNameBG: myNameBgData,
      roleSpine:myHeadSpine,
      roleType,
      hasHideBtn:myHasHideBtn,
      hideDialogBtn:myHideDialogBtn,
      hasAutoBtn:myHasAutoBtn,
      autoRunBtn:myAutoRunBtn,
      isLink:myIsLink,
    })
  }

  /**设置是否关联UI */
  const setMyIsLinkFn= (isLink:boolean)=>{
    setMyIsLink(isLink)
    if(isLink){
      getDialogDetail(myData.res_id)
      focusEvent({target:{className:''}})
    }
  }

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={myOnOk} 
        onCancel={onCancel}
        title={text.chartBtn1}
        width={1048}
        maskClosable={false}
      > 
        <Flex className={`${style.modalContent} ${style.flexContent} ${style.dialogsContent}`}>
          <div className={`myLoadingBox ${loadingModal ? 'myLoadingActive' : '' }`}>
            <div className='loadingMask'></div>
            <Spin className='loadingIcon' size='large' />
          </div>
          <div className={style.left}>
            <PreviewComponent 
              focusEvent={focusEvent}
              parentLayerOptions={parentLayerOptions} 
              textStyleOptions={textStyleOptions}
              previewList={myPreviewList}
              thatMyKey={thatMyKey}
            >
              {/* <div 
                onClick={focusEvent}
                className={style.controlView}
              > */}
                <DraggableOrResize
                  myBoxStyle={{
                    marginTop: `${-(myBg.transform.size.height * 0.5) }px`,
                    marginLeft: `${-(myBg.transform.size.width * 0.5) }px`,
                  }}
                  data={myBg}
                  setData={setMyBg}
                  myClassName='draggableBox'
                  draggableFlag={draggableFlag}
                  isEqualResize={false}
                >
                  {/* 对话框背景 */}
                  {
                    myData.hasBg
                    && <DraggableOrResize
                      focusEvent={focusEvent}
                      myBoxStyle={{
                        marginTop: `${-(myDialogsBgData.transform.size.height * 0.5) }px`,
                        marginLeft: `${-(myDialogsBgData.transform.size.width * 0.5) }px`,
                        zIndex: +myDialogsBgData.node.index || 0
                      }}
                      myStyle={{
                        backgroundImage: `url(${myImageItem?.dialogBg?.url})`,
                        backgroundSize: 'cover',
                        opacity: myDialogsBgData.sprite.opacity / 100
                      }}
                      data={myDialogsBgData}
                      setData={setMyDialogsBgData}
                      myClassName='dialogsBox'
                      draggableFlag={dialogsBoxDraggableFlag}
                      isEqualResize={true}
                    >
                    </DraggableOrResize>
                  }

                  {/* 对话框文本 */}
                  <DraggableOrResize
                    focusEvent={focusEvent}
                    myBoxStyle={{
                      marginTop: `${-(myDialogsTextData.transform.size.height * 0.5) }px`,
                      marginLeft: `${-(myDialogsTextData.transform.size.width * 0.5) }px`,
                      zIndex: +myDialogsTextData.node.index || 0
                    }}
                    data={myDialogsTextData}
                    setData={setMyDialogsTextData}
                    myClassName='dialogsText'
                    draggableFlag={dialogsTextDraggableFlag}
                    isEqualResize={false}
                  >
                    <div
                      className={
                        `
                      ${myDialogsTextData.label.horizontalAlign === 'HorizontalTextAlignment.RIGHT'
                          ? style.rightAlign
                          : myDialogsTextData.label.horizontalAlign === 'HorizontalTextAlignment.CENTER'
                            ? style.centerAlign
                            : style.leftAlign}`
                      }
                      style={{
                        ...textBoxTextStyles,
                        ...customStyleMap['global_dialog'],
                        lineHeight: myDialogsTextData.label.spacing,
                      }}
                    >
                      <Editor
                        customStyleMap={customStyleMap}
                        editorState={myPreviewEditorState}
                        onChange={editorOnChange}
                        readOnly={true}
                      />
                    </div>
                    <div
                      className={
                        `
                      ${myDialogsTextData.label.horizontalAlign === 'HorizontalTextAlignment.RIGHT'
                          ? style.rightAlign
                          : myDialogsTextData.label.horizontalAlign === 'HorizontalTextAlignment.CENTER'
                            ? style.centerAlign
                            : style.leftAlign}`
                      }
                      style={{
                        ...textBoxTextStyles,
                        ...customStyleMap['global_dialog'],
                        lineHeight: myDialogsTextData.label.spacing,
                        zIndex: -1
                      }}
                    >
                      <Editor
                        customStyleMap={strokeCustomStyleMap}
                        editorState={myPreviewEditorState}
                        onChange={editorOnChange}
                        readOnly={true}
                      />
                    </div>
                  </DraggableOrResize>
                  {/* 角色头像 */}
                  {
                    myData.hasRoleAvatar
                    && <DraggableOrResize
                      focusEvent={focusEvent}
                      myBoxStyle={{
                        marginTop: `${-((isSpineAvatar? myImageItem.roleHeadSpine.height * myHeadSpine.node.scale.y / 100 :myHeadData.transform.size.height) * 0.5) }px`,
                        marginLeft: `${-((isSpineAvatar? myImageItem.roleHeadSpine.width * myHeadSpine.node.scale.x / 100 :myHeadData.transform.size.width) * 0.5) }px`,
                        zIndex: +(isSpineAvatar ? myHeadSpine.node.index : myHeadData.node.index) || 0
                      }}
                      myStyle={{
                        backgroundImage: `url(${(isSpineAvatar ? myImageItem.roleHeadSpine?.url : myImageItem.roleHead?.url) || ''})`,
                        backgroundSize: '100% 100%',
                        opacity: (isSpineAvatar? myHeadSpine.skeleton.opacity : myHeadData.sprite.opacity) / 100,
                        transform: isSpineAvatar?`${myHeadSpine.skeleton.horizontalFlip?'scaleX(-1)':''} ${myHeadSpine.skeleton.verticalFlip?'scaleY(-1)':''}`:''
                      }}
                      data={isSpineAvatar? {...myHeadSpine,transform: {size: { width: myImageItem.roleHeadSpine.width * myHeadSpine.node.scale.x / 100, height: myImageItem.roleHeadSpine.height * myHeadSpine.node.scale.y / 100 }},}: myHeadData}
                      setData={(fn:Function)=>{
                        if(isSpineAvatar){
                          const data =fn({...myHeadSpine,transform: {size: { width: myImageItem.roleHeadSpine.width * myHeadSpine.node.scale.x / 100, height: myImageItem.roleHeadSpine.height * myHeadSpine.node.scale.y / 100 }},})
                          const scale = getInteger(data.transform.size.width / myImageItem.roleHeadSpine.width * 100)
                          setMyHeadSpine(obj=>({...obj,node:{...obj.node,...data.node,scale:{x:scale,y:scale}}}))
                        }else{
                          setMyHeadData((obj)=>fn(obj))
                        }
                      }}
                      myClassName='head'
                      draggableFlag={headDraggableFlag}
                      isEqualResize={true}
                    >
                    </DraggableOrResize>
                  }
                  {/* 角色名背景与角色名 */}
                  {
                    myData.hasRoleName
                    && <>
                        <DraggableOrResize
                          focusEvent={focusEvent}
                          myBoxStyle={{
                            marginTop: `${-(myNameBgData.transform.size.height * 0.5) }px`,
                            marginLeft: `${-(myNameBgData.transform.size.width * 0.5) }px`,
                            zIndex: + myNameBgData.node.index || 0
                          }}
                          myStyle={{
                            backgroundImage: `url(${myImageItem.roleNameBg?.url})`,
                            backgroundSize: 'cover',
                            opacity: myNameBgData.sprite.opacity / 100
                          }}
                          data={myNameBgData}
                          setData={setMyNameBgData}
                          myClassName='nameBox'
                          draggableFlag={nameBoxDraggableFlag}
                          isEqualResize={true}
                        >
                          <div></div>
                        </DraggableOrResize>
                        
                        <DraggableOrResize
                          focusEvent={focusEvent}
                          myBoxStyle={{
                            marginTop: `${-(myNameTextData.transform.size.height * 0.5) }px`,
                            marginLeft: `${-(myNameTextData.transform.size.width * 0.5) }px`,
                            zIndex: + myNameTextData.node.index || 0
                          }}
                          data={myNameTextData}
                          setData={setMyNameTextData}
                          myClassName='nameText'
                          draggableFlag={nameTextDraggableFlag}
                          isEqualResize={false}
                        >
                          <div 
                            style={{
                              fontSize: `${Math.ceil(myNameTextData.label.fontSize)}px`,
                              fontFamily: myNameTextData.label.font || '',
                              fontWeight: myNameTextData.label.isBold ? 'bold' : 'normal',
                              fontStyle: myNameTextData.label.isItalic ? 'italic' : 'normal',
                              color: myNameTextData.label.color,
                              textAlign: 'center'
                            }}
                          >
                            {strReplaceAllPlaceholders(myNameTextData.label.string)}
                          </div>
                        </DraggableOrResize>
                    </>
                  }
                {myHasHideBtn && <DraggableOrResize
                  focusEvent={focusEvent}
                  myBoxStyle={{
                    marginTop: `${-(myHideDialogBtn.node.scale.y) / 100 * myImageItem.hideBtnN.height * 0.5}px`,
                    marginLeft: `${-(myHideDialogBtn.node.scale.x) / 100 * myImageItem.hideBtnN.width * 0.5}px`,
                  }}
                  data={{ ...myHideDialogBtn, transform: { ...myHideDialogBtn.transform, size: { width: myHideDialogBtn.node.scale.x / 100 * myImageItem.hideBtnN.width, height: myHideDialogBtn.node.scale.y / 100 * myImageItem.hideBtnN.height } } }}
                  setData={(fn: any) => {
                    const data = fn({ ...myHideDialogBtn, transform: { ...myHideDialogBtn.transform, size: { width: myHideDialogBtn.node.scale.x / 100 * myImageItem.hideBtnN.width, height: myHideDialogBtn.node.scale.y / 100 * myImageItem.hideBtnN.height } } })
                    const scale = Math.round(data.transform.size.width / myImageItem.hideBtnN.width * 100)
                    setMyHideDialogBtn(obj => ({ ...obj, node: { ...obj.node, position: { ...data.node.position }, scale: { x: scale, y: scale } } }))
                  }}
                  myClassName='hideBtn'
                  draggableFlag={hideBtnDraggableFlag}
                  isEqualResize
                >
                  <div
                    style={{
                      backgroundImage: myImageItem?.hideBtnN?.url ? `url(${myImageItem.hideBtnN.url})` : '',
                      backgroundSize: '100% 100%',
                      width: '100%',
                      height: '100%',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{ ...customStyleMap[myHideDialogBtn.button.contentStyle || 'global_text'], lineHeight: 1, whiteSpace: 'nowrap', position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }}>
                      {myHideDialogBtn.button.content}
                    </div>
                  </div>
                </DraggableOrResize>}
                {myHasAutoBtn && <DraggableOrResize
                  focusEvent={focusEvent}
                  myBoxStyle={{
                    marginTop: `${-(myAutoRunBtn.node.scale.y) / 100 * myImageItem.autoBtnN.height * 0.5}px`,
                    marginLeft: `${-(myAutoRunBtn.node.scale.x) / 100 * myImageItem.autoBtnN.width * 0.5}px`,
                  }}
                  data={{ ...myAutoRunBtn, transform: { ...myAutoRunBtn.transform, size: { width: myAutoRunBtn.node.scale.x / 100 * myImageItem.autoBtnN.width, height: myAutoRunBtn.node.scale.y / 100 * myImageItem.autoBtnN.height } } }}
                  setData={(fn: any) => {
                    const data = fn({ ...myAutoRunBtn, transform: { ...myAutoRunBtn.transform, size: { width: myAutoRunBtn.node.scale.x / 100 * myImageItem.autoBtnN.width, height: myAutoRunBtn.node.scale.y / 100 * myImageItem.autoBtnN.height } } })
                    const scale = Math.round(data.transform.size.width / myImageItem.autoBtnN.width * 100)
                    setMyAutoRunBtn(obj => ({ ...obj, node: { ...obj.node, position: { ...data.node.position }, scale: { x: scale, y: scale } } }))
                  }}
                  myClassName='autoBtn'
                  draggableFlag={autoBtnDraggableFlag}
                  isEqualResize
                >
                  <div
                    style={{
                      backgroundImage: myImageItem?.autoBtnN?.url ? `url(${myImageItem.autoBtnN.url})` : '',
                      backgroundSize: '100% 100%',
                      width: '100%',
                      height: '100%',
                      position: 'relative',
                      overflow: 'hidden'
                    }}
                  >
                    <div style={{ ...customStyleMap[myAutoRunBtn.button.contentStyle || 'global_text'], lineHeight: 1, whiteSpace: 'nowrap', position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)' }}>
                      {myAutoRunBtn.button.content}
                    </div>
                  </div>
                </DraggableOrResize>}
                </DraggableOrResize>
              {/* </div> */}
            </PreviewComponent>
            <div className="split"></div>
            <RichText 
              myStyle={{  
                ...customStyleMap['global_dialog'],
                backgroundColor: radioItemActive === 0 ? '#ffffff' : '#000000',
                height: 120,
                border: `1px solid #d9d9d9`,
                borderRadius: 2,
              }}
              textStyleOptions={textStyleOptions} 
              customStyleMap={customStyleMap}
              myText={dialogText}
              flag='dialog'
              editorOnChange={editorOnChange}
              myNameText={myNameTextData.label.string}
              myNameTextBlur={myNameTextBlur}
              add={add}
            >
            </RichText>
            
            <Flex className={style.editorBg} gap='small' wrap='wrap'>
              <Flex>
                <div className={`${style.volumeName} ellipsis`}>
                  <span>{ text.dub }：</span>
                  <span>{ myImageItem.audio?.name }</span>
                  {myImageItem.audio?.id && <CloseCircleOutlined className={style.delIcon} onClick={()=>{selectImg({...resourceDefaultData},14)}}/>}
                </div>
                <Button onClick={() => handleBtnBg(14)}>{text.modify}</Button>
                <Flex>
                  <div>{ text.volume }：</div>
                  <Slider
                    className={style.smallSlider}
                    style={{ width: 130 }}
                    min={0}
                    max={100}
                    onChange={audioVolumeChange}
                    value={myData.audio_volume}
                  />
                  <AppInputNumber min={0} max={100} onChange={audioVolumeInputChange} value={myData.audio_volume} suffix='%'></AppInputNumber>
                </Flex>
              </Flex>
              <Flex>
                <div className='greySpan'>{ text.popupText123 }</div>
                <div onClick={()=> {setRadioItemActive(0)}} className={`${style.radioItem} ${style.radioItem1} ${radioItemActive === 0 ? style.radioItemActive : ''}`}></div>
                <div onClick={()=> {setRadioItemActive(1)}} className={`${style.radioItem} ${style.radioItem2} ${radioItemActive === 1 ? style.radioItemActive : ''}`}></div>
              </Flex>
            </Flex>
            
          </div>
          <div className={style.right}>
            <Form>
              <Form.Item label={text.popupText124}>
                <Select value={myData.res_id || text.popupText62 + text.dialogs} onChange={currentDialogChange} options={dialogList}></Select>
              </Form.Item>
              {/* 自定义 */}
              <Form.Item label={text.openDialog_isFree} ><Switch value={!myIsLink} onChange={(value)=>{setMyIsLinkFn(!value)}}/></Form.Item>
              { !myIsLink && <>
              
              
              <div className={style.myFormItem}>
                <Checkbox className={style.defaultCheckout} checked={myData.hasRoleName} onChange={checkboxRoleNameChange}>{text.roleName}</Checkbox>
                <Checkbox className={style.defaultCheckout} checked={myData.hasRoleAvatar} onChange={checkboxRoleHeadChange}>{text.roleHead}</Checkbox>
                <Checkbox className={style.defaultCheckout} checked={myData.hasBg} onChange={checkboxBgChange}>{text.bg}</Checkbox>
              </div>
              <Form.Item label={text.roleHead} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                <MyUpload selectSpine imageItem={(isSpineAvatar ? myImageItem.roleHeadSpine : myImageItem.roleHead)} imgFlag={1} deleteImage={(flag) => { selectImg({ ...myImageItem.roleHeadSpine,spineId:'', id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.roleHead}</MyUpload>
              </Form.Item>
              {/* 对话框文本 */}
              <p className={style.subTitle}><span>{ text.popupText133 }</span></p>
              <Form.Item label={text.size}>
                <AppInputNumber min={0} onChange={dialogsTextSizeWidthChange} value={myDialogsTextData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <AppInputNumber min={0} onChange={dialogsTextSizeHeightChange} value={myDialogsTextData.transform.size.height} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>{text.width}</div>
                  <div className={`${style.tip}`}>{text.height}</div>
                </Flex>
              </Form.Item>
              <Form.Item label={text.location}>
                <AppInputNumber onChange={dialogsTextPositionXChange} value={myDialogsTextData.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <AppInputNumber onChange={dialogsTextPositionYChange} value={myDialogsTextData.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item>
              <Form.Item label={text.popupText39}>
                <Select onChange={textAlignOnChange} value={myDialogsTextData.label.horizontalAlign} options={textHorizontalAlignOptions}></Select>
              </Form.Item>
              <Form.Item label={text.popupText40}>
                <Select onChange={textVerticalAlignOnChange} value={myDialogsTextData.label.verticalAlign} options={textVerticalAlignOptions}></Select>
              </Form.Item>
              <Form.Item label={text.lineHeight}>
                <Select onChange={lineHeightChange} value={myDialogsTextData.label.spacing} options={LineHeightOptions}></Select>
              </Form.Item>
              <Form.Item label={text.popupText126}>
                <Select onChange={dialogTypeChange} value={myData.dialogType} options={dialogAttrOptions}></Select>
              </Form.Item>
              <Form.Item label={text.popupText27}>
                <AppInputNumber className='w100p' min={0} value={myDialogsTextData.node.index} onChange={index=>{setMyDialogsTextData(old=>({...old,node:{...old?.node,index}}))}}/>
              </Form.Item>
              {/* 对话框背景 */}
              {
                myData.hasBg &&
                <>
                  <p className={style.subTitle}><span>{ text.popupText128 }</span></p>
                  <Form.Item label={text.popupText128}>
                    <MyUpload imageItem={myImageItem.dialogBg} imgFlag={3} deleteImage={(flag) => { selectImg({ ...myImageItem.dialogBg, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText128}</MyUpload>
                  </Form.Item>
                  <Form.Item label={text.size}>
                    <AppInputNumber min={0} onChange={dialogsBgWidthChange} value={myDialogsBgData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <AppInputNumber min={0} onChange={dialogsBgHeightChange} value={myDialogsBgData.transform.size.height} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>{text.width}</div>
                      <div className={`${style.tip}`}>{text.height}</div>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.location}>
                    <AppInputNumber onChange={dialogsBgPositionXChange} value={myDialogsBgData.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <AppInputNumber onChange={dialogsBgPositionYChange} value={myDialogsBgData.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>X</div>
                      <div className={`${style.tip}`}>Y</div>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.codeText4}>
                    <Flex>
                      <Slider
                        className={style.smallSlider}
                        min={0}
                        max={100}
                        onChange={dialogsBgOpacityChange}
                        value={myDialogsBgData.sprite.opacity}
                      />
                      <AppInputNumber min={0} max={100} onChange={dialogsBgOpacityInputChange} value={myDialogsBgData.sprite.opacity} suffix='%'></AppInputNumber>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.popupText27}>
                    <AppInputNumber className='w100p' min={0} value={myDialogsBgData.node.index} onChange={index=>{setMyDialogsBgData(old=>({...old,node:{...old?.node,index}}))}}/>
                  </Form.Item>
                  <Form.Item label={text.popupText372}>
                    <Switch checked={myDialogsBgData.isAlphaHit} onChange={isAlphaHitChange} />
                  </Form.Item>
                </>
              }
              {/* 角色名 */}
              {
                myData.hasRoleName &&
                <>
                  <p className={style.subTitle}><span>{ text.roleName }</span></p>
                  <Form.Item className={style.emptyLabelItem}>
                    <Flex>
                      <Select
                        className={`${style.smallSelect}`}
                        value={myNameTextData.label.font || text.popupText132}
                        onChange={nameFontChange}
                        options={fontOptions}
                      />
                      <AppInputNumber onChange={nameFontSizeChange} value={myNameTextData.label.fontSize} className={style.fontSizeInput} min={1} maxLength={3} suffix="px" />
                    </Flex>
                  </Form.Item>
                  <Form.Item className={style.emptyLabelItem}>
                    <Flex>
                      <Button 
                        className={`${style.itemS} ${style.item}`} 
                        type={myNameTextData.label.isBold?'primary':'default'} 
                        onClick={fontWeightClick}
                      >B</Button>
                      <Button 
                        className={`${style.itemS} ${style.item}`} 
                        type={myNameTextData.label.isItalic?'primary':'default'} 
                        onClick={fontStyleClick}
                      >/</Button>
                      <ColorPicker
                        format={formatRgb}
                        value={colorRgb}
                        onFormatChange={setFormatRgb}
                        onChange={colorChange}
                      >
                        <div className={`${style.colorPickerBox} ${style.item}`}>
                          <div className={`${style.colorPicker} ${style.item}`} style={{ background: myNameTextData.label.color }}></div>
                        </div>
                      </ColorPicker>
                    </Flex>
                   
                  </Form.Item>
                  <Form.Item label={text.size}>
                    <AppInputNumber min={0} onChange={nameTextWidthChange} value={myNameTextData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <AppInputNumber min={0} onChange={nameTextHeightChange} value={myNameTextData.transform.size.height} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>{text.width}</div>
                      <div className={`${style.tip}`}>{text.height}</div>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.location}>
                    <AppInputNumber onChange={nameTextPositionXChange} value={myNameTextData.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <AppInputNumber onChange={nameTextPositionYChange} value={myNameTextData.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>X</div>
                      <div className={`${style.tip}`}>Y</div>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.popupText27}>
                    <AppInputNumber className='w100p' min={0} value={myNameTextData.node.index} onChange={index=>{setMyNameTextData(old=>({...old,node:{...old?.node,index}}))}}/>
                  </Form.Item>
                  {/* 角色名背景 */}
                  <p className={style.subTitle}><span>{ text.popupText127 }</span></p>
                  <Form.Item label={text.popupText127}>
                    <MyUpload imageItem={myImageItem.roleNameBg} imgFlag={2} deleteImage={(flag) => { selectImg({ ...myImageItem.roleNameBg, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText127}</MyUpload>
                  </Form.Item>
                  <Form.Item label={text.size}>
                    <AppInputNumber min={0} onChange={nameBgWidthChange} value={myNameBgData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <AppInputNumber min={0} onChange={nameBgHeightChange} value={myNameBgData.transform.size.height} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>{text.width}</div>
                      <div className={`${style.tip}`}>{text.height}</div>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.location}>
                    <AppInputNumber onChange={nameBgPositionXChange} value={myNameBgData.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <AppInputNumber onChange={nameBgPositionYChange} value={myNameBgData.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                    <Flex className={style.groupTip}>
                      <div className={`${style.tip}`}>X</div>
                      <div className={`${style.tip}`}>Y</div>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.codeText4}>
                    <Flex>
                      <Slider
                        className={style.smallSlider}
                        min={0}
                        max={100}
                        onChange={nameBgOpacityChange}
                        value={myNameBgData.sprite.opacity}
                      />
                      <AppInputNumber min={0} max={100} onChange={nameBgOpacityInputChange} value={myNameBgData.sprite.opacity} suffix='%'></AppInputNumber>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.popupText27}>
                    <AppInputNumber className='w100p' min={0} value={myNameBgData.node.index} onChange={index=>{setMyNameBgData(old=>({...old,node:{...old?.node,index}}))}}/>
                  </Form.Item>
                </>
              }
              {/* 角色头像 */}
              {
                myData.hasRoleAvatar &&
                <>
                  <p className={style.subTitle}><span>{text.roleHead}</span></p>
                  {/* 图片头像设置 */}
                  {!isSpineAvatar && <>
                    <Form.Item label={text.size}>
                      <AppInputNumber min={0} onChange={headWidthChange} value={myHeadData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                      <AppInputNumber min={0} onChange={headHeightChange} value={myHeadData.transform.size.height} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                      <Flex className={style.groupTip}>
                        <div className={`${style.tip}`}>{text.width}</div>
                        <div className={`${style.tip}`}>{text.height}</div>
                      </Flex>
                    </Form.Item>
                    <Form.Item label={text.location}>
                      <AppInputNumber onChange={headPositionXChange} value={myHeadData.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                      <AppInputNumber onChange={headPositionYChange} value={myHeadData.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                      <Flex className={style.groupTip}>
                        <div className={`${style.tip}`}>X</div>
                        <div className={`${style.tip}`}>Y</div>
                      </Flex>
                    </Form.Item>
                    <Form.Item label={text.codeText4}>
                      <Flex>
                        <Slider
                          className={style.smallSlider}
                          min={0}
                          max={100}
                          onChange={headOpacityChange}
                          value={myHeadData.sprite.opacity}
                        />
                        <AppInputNumber min={0} max={100} onChange={headOpacityInputChange} value={myHeadData.sprite.opacity} suffix='%'></AppInputNumber>
                      </Flex>
                    </Form.Item>
                  </>}
                  {/* spine头像设置 */}
                  {isSpineAvatar && <>
                    {/* 缩放比例 */}
                    <Form.Item label={text.codeText3}>
                      <AppInputNumber min={0} onChange={(scale)=>{setMyHeadSpine(obj=>({...obj,node:{...obj.node,scale:{x:scale,y:scale}}}))}} value={myHeadSpine.node.scale.x} className={`${style.smallInput} ${style.myInput}`} suffix="%"></AppInputNumber>
                    </Form.Item>
                    {/* 位置 */}
                    <Form.Item label={text.location}>
                      <AppInputNumber onChange={(x)=>{setMyHeadSpine(obj=>({...obj,node:{...obj.node,position:{...obj.node.position,x}}}))}} value={myHeadSpine.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"/>
                      <AppInputNumber onChange={(y)=>{setMyHeadSpine(obj=>({...obj,node:{...obj.node,position:{...obj.node.position,y}}}))}} value={myHeadSpine.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"/>
                      <Flex className={style.groupTip}>
                        <div className={`${style.tip}`}>X</div>
                        <div className={`${style.tip}`}>Y</div>
                      </Flex>
                    </Form.Item>
                    {/* 不透明度 */}
                    <Form.Item label={text.codeText4}>
                      <Flex>
                        <Slider
                          className={style.smallSlider}
                          min={0}
                          max={100}
                          onChange={(opacity)=>{setMyHeadSpine(obj=>({...obj,skeleton:{...obj.skeleton,opacity}}))}}
                          value={myHeadSpine.skeleton.opacity}
                        />
                        <AppInputNumber min={0} max={100} onChange={(opacity)=>{setMyHeadSpine(obj=>({...obj,skeleton:{...obj.skeleton,opacity}}))}} value={myHeadSpine.skeleton.opacity} suffix='%'/>
                      </Flex>
                    </Form.Item>
                    {/* 选择皮肤 */}
                    <Form.Item label={text.selectSkin}>
                      <Button block className='ellipsis' onClick={()=>setSpineOptionModeFn(0)}>{myHeadSpine?.skeleton?.skinData?.length ? myHeadSpine?.skeleton?.skinData.map(item => item.action_name).join(' , ') : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                    </Form.Item>
                    {/* 选择动作 */}
                    <Form.Item label={text.selectAction}>
                      <Button block className='ellipsis' onClick={()=>setSpineOptionModeFn(1)}>{myHeadSpine?.skeleton?.animationData?.length ? myHeadSpine?.skeleton?.animationData.join(' , ') : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                    </Form.Item>
                    {/* 播放模式 */}
                    <Form.Item label={text.playMode}>
                      <Select
                        className={style.defaultSelect}
                        value={myHeadSpine.skeleton.type}
                        onChange={(type) => { setMyHeadSpine(obj => ({ ...obj, skeleton: { ...obj.skeleton, type } })) }}
                        options={[{ value: 0, label: text.orderlyPlay }, { value: 1, label: text.unorderlyPlay }]}
                      />
                    </Form.Item>
                    {/* 播放延时 */}
                    <Form.Item label={text.delayPlay} ><TimeInputNumer className={style.defaultSelect} value={(myHeadSpine?.skeleton?.playDelay / 1000) || 0} onChange={playDelay => { setMyHeadSpine(obj => ({ ...obj, skeleton: { ...obj.skeleton, playDelay } })) }} /></Form.Item>
                    {/* 播放次数 */}
                    <Flex align="flex-start">
                      <Tooltip title={text.popupText333}><QuestionCircleFilled style={{ fontSize: 16, position: 'relative', top: 8,left:-5 }} /></Tooltip>
                      <Form.Item labelCol={{span: 5}} style={{flex:1,width:0}} label={text.playCount} ><AppInputNumber value={myHeadSpine.skeleton.loopCount} onChange={loopCount => { setMyHeadSpine(obj => ({ ...obj, skeleton: { ...obj.skeleton, loopCount } })) }} className={style.defaultSelect}  min={-1} /></Form.Item>
                    </Flex>
                    {/* 播放速度 */}
                    <Form.Item label={text.playSpeed}><AppInputNumber  value={myHeadSpine.skeleton.timeScale} onChange={timeScale => { setMyHeadSpine(obj => ({ ...obj, skeleton: { ...obj.skeleton, timeScale } })) }}  className={style.defaultSelect} min={0} /></Form.Item>
                    {/* 水平翻转 */}
                    <Form.Item label={text.codeText5}><Switch checked={!!myHeadSpine.skeleton.horizontalFlip} onChange={(horizontalFlip)=>setMyHeadSpine(obj=>({...obj,skeleton:{...obj.skeleton,horizontalFlip}}))}/></Form.Item>
                    {/* 垂直翻转 */}
                    <Form.Item label={text.codeText6}><Switch checked={!!myHeadSpine.skeleton.verticalFlip} onChange={(verticalFlip)=>setMyHeadSpine(obj=>({...obj,skeleton:{...obj.skeleton,verticalFlip}}))}/></Form.Item>
                  </>
                  }
                  <Form.Item label={text.popupText27}>
                    <AppInputNumber className='w100p' min={0} value={isSpineAvatar ? myHeadSpine.node.index : myHeadData.node.index} onChange={index=>{setMyHeadData(old=>({...old,node:{...old?.node,index}}));setMyHeadSpine(old=>({...old,node:{...old?.node,index}}))}}/>
                  </Form.Item>
                </>
              }
              
               {/* 隐藏对话框按钮 */}
               <p className={style.subTitle}><span>{text.uiText14}</span></p>
              {/* 是否可见 */}
              <Form.Item label={text.popupText29}>
                <Switch checked={!!myHasHideBtn} onChange={setMyHasHideBtn} />
              </Form.Item>
              {myHasHideBtn && <>
                {/* 位置 */}
                <Form.Item label={text.location}>
                  <AppInputNumber onChange={(x) => { setMyHideDialogBtn(old => ({ ...old, node: { ...old.node, position: { ...old.node.position, x } } })) }} value={myHideDialogBtn.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                  <AppInputNumber onChange={(y) => { setMyHideDialogBtn(old => ({ ...old, node: { ...old.node, position: { ...old.node.position, y } } })) }} value={myHideDialogBtn.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>X</div>
                    <div className={`${style.tip}`}>Y</div>
                  </Flex>
                </Form.Item>
                {/* 缩放比例 */}
                <Form.Item label={text.codeText3} ><AppInputNumber suffix='%' className={style.defaultSelect} value={myHideDialogBtn.node.scale.x} onChange={scale => { setMyHideDialogBtn(old => ({ ...old, node: { ...old.node, scale: { x: scale, y: scale } } })) }} /></Form.Item>
                {/* 文本样式 */}
                <Form.Item className={`relative`} label={text.chartBtn4} >
                  <Select
                    value={myHideDialogBtn.button.contentStyle}
                    options={myTextStyleOptions}
                    onChange={(contentStyle)=>{setMyHideDialogBtn(old=>({...old,button:{...old.button,contentStyle}}))}}
                    dropdownRender={(menu) => <>
                      {menu}<Button block type="primary" onClick={() => { add() }}><PlusOutlined />{text.popupText285}</Button>
                    </>}
                  />
                </Form.Item>
                {/* 对话框显示状态设置 */}
                <Form.Item label={text.uiText15} labelCol={{ span: 24 }} />
                {/* 显示文本 */}
                <Form.Item label={text.popupText48} ><Input value={myHideDialogBtn.button.content} onChange={({target:{value:content}}) => { setMyHideDialogBtn(old => ({ ...old, button: { ...old.button, content } })) }} /></Form.Item>
                {/* 正常态 */}
                <Form.Item label={text.popupText45} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.hideBtnN} imgFlag={4} deleteImage={(flag) => { selectImg({ ...myImageItem.hideBtnN, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText45}</MyUpload>
                </Form.Item>
                {/* 悬停态 */}
                <Form.Item label={text.popupText290} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.hideBtnH} imgFlag={5} deleteImage={(flag) => { selectImg({ ...myImageItem.hideBtnH, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText290}</MyUpload>
                </Form.Item>
                {/* 点击态 */}
                <Form.Item label={text.popupText46} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.hideBtnP} imgFlag={6} deleteImage={(flag) => { selectImg({ ...myImageItem.hideBtnP, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText46}</MyUpload>
                </Form.Item>
                {/* 对话框隐藏状态设置 */}
                <Form.Item label={text.uiText16} labelCol={{ span: 24 }} />
                {/* 显示文本 */}
                <Form.Item label={text.popupText48} ><Input value={myHideDialogBtn.button.content2} onChange={({target:{value:content2}}) => { setMyHideDialogBtn(old => ({ ...old, button: { ...old.button, content2 } })) }} /></Form.Item>
                {/* 正常态 */}
                <Form.Item label={text.popupText45} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.hideBtnN2} imgFlag={7} deleteImage={(flag) => { selectImg({ ...myImageItem.hideBtnN2, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText45}</MyUpload>
                </Form.Item>
                {/* 悬停态 */}
                <Form.Item label={text.popupText290} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.hideBtnH2} imgFlag={8} deleteImage={(flag) => { selectImg({ ...myImageItem.hideBtnH2, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText45}</MyUpload>
                </Form.Item>
                {/* 点击态 */}
                <Form.Item label={text.popupText46} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.hideBtnP2} imgFlag={9} deleteImage={(flag) => { selectImg({ ...myImageItem.hideBtnP2, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText45}</MyUpload>
                </Form.Item>
              </>}

              {/* 自动播放按钮 */}
              <p className={style.subTitle}><span>{text.popupText206}</span></p>
              {/* 是否可见 */}
              <Form.Item label={text.popupText29}>
                <Switch checked={!!myHasAutoBtn} onChange={setMyHasAutoBtn} />
              </Form.Item>
              {myHasAutoBtn && <>
                {/* 位置 */}
                <Form.Item label={text.location}>
                  <AppInputNumber onChange={(x) => { setMyAutoRunBtn(old => ({ ...old, node: { ...old.node, position: { ...old.node.position, x } } })) }} value={myAutoRunBtn.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                  <AppInputNumber onChange={(y) => { setMyAutoRunBtn(old => ({ ...old, node: { ...old.node, position: { ...old.node.position, y } } })) }} value={myAutoRunBtn.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>X</div>
                    <div className={`${style.tip}`}>Y</div>
                  </Flex>
                </Form.Item>
                {/* 缩放比例 */}
                <Form.Item label={text.codeText3} ><AppInputNumber suffix='%' className={style.defaultSelect} value={myAutoRunBtn.node.scale.x} onChange={scale => { setMyAutoRunBtn(old => ({ ...old, node: { ...old.node, scale: { x: scale, y: scale } } })) }} /></Form.Item>
                {/* 文本样式 */}
                <Form.Item className={`relative`} label={text.chartBtn4} >
                  <Select
                    value={myAutoRunBtn.button.contentStyle}
                    options={myTextStyleOptions}
                    onChange={(contentStyle) => { setMyAutoRunBtn(old => ({ ...old, button: { ...old.button, contentStyle } })) }}
                    dropdownRender={(menu) => <>
                      {menu}<Button block type="primary" onClick={() => { add() }}><PlusOutlined />{text.popupText285}</Button>
                    </>}
                  />
                </Form.Item>
                {/* 功能未启用 */}
                <Form.Item label={text.uiText22} labelCol={{ span: 24 }} />
                {/* 显示文本 */}
                <Form.Item label={text.popupText48} ><Input value={myAutoRunBtn.button.content} onChange={({target:{value:content}}) => { setMyAutoRunBtn(old => ({ ...old, button: { ...old.button, content } })) }} /></Form.Item>
                {/* 正常态 */}
                <Form.Item label={text.popupText45} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.autoBtnN} imgFlag={10} deleteImage={(flag) => { selectImg({ ...myImageItem.autoBtnN, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText45}</MyUpload>
                </Form.Item>
                {/* 悬停态 */}
                <Form.Item label={text.popupText290} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.autoBtnH} imgFlag={11} deleteImage={(flag) => { selectImg({ ...myImageItem.autoBtnH, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText290}</MyUpload>
                </Form.Item>
                {/* 点击态 */}
                <Form.Item label={text.popupText46} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.autoBtnP} imgFlag={12} deleteImage={(flag) => { selectImg({ ...myImageItem.autoBtnP, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.popupText46}</MyUpload>
                </Form.Item>
                {/* 功能未启用 */}
                <Form.Item label={text.uiText23} labelCol={{ span: 24 }} />
                {/* 显示文本 */}
                <Form.Item label={text.popupText48} ><Input value={myAutoRunBtn.button.content2} onChange={({target:{value:content2}}) => { setMyAutoRunBtn(old => ({ ...old, button: { ...old.button, content2 } })) }} /></Form.Item>
                {/* 功能开启 正常态 */}
                <Form.Item label={text.popupText45} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.autoBtnN2} imgFlag={13} deleteImage={(flag) => { selectImg({ ...myImageItem.autoBtnN2, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.uiText17}</MyUpload>
                </Form.Item>
                {/* 功能开启 悬停态 */}
                <Form.Item label={text.popupText290} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.autoBtnH2} imgFlag={15} deleteImage={(flag) => { selectImg({ ...myImageItem.autoBtnH2, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.uiText17}</MyUpload>
                </Form.Item>
                {/* 功能开启 点击态 */}
                <Form.Item label={text.popupText46} labelCol={{ span: 24 }} wrapperCol={{ span: 24 }}>
                  <MyUpload imageItem={myImageItem.autoBtnP2} imgFlag={16} deleteImage={(flag) => { selectImg({ ...myImageItem.autoBtnP2, id: '', url: '', name: '' },flag as number) }} setMyImageItemFlag={setMyImageItemFlag} selectImg={selectImg} >{text.uiText17}</MyUpload>
                </Form.Item>
              </>}
              {/* 对话框层 */}
              <p className={style.subTitle}><span>{ text.popupText134 }</span></p>
              <Form.Item label={text.size}>
                <AppInputNumber min={0} onChange={bgSizeWidthChange} value={myBg.transform.size.width} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <AppInputNumber min={0} onChange={bgSizeHeightChange} value={myBg.transform.size.height} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>{text.width}</div>
                  <div className={`${style.tip}`}>{text.height}</div>
                </Flex>
              </Form.Item>
              <Form.Item label={text.location}>
                <AppInputNumber onChange={bgPositionXChange} value={myBg.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <AppInputNumber onChange={bgPositionYChange} value={myBg.node.position.y} className={`${style.smallInput}`} maxLength={4} suffix="px"></AppInputNumber>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item>
              </> }
            </Form>
          </div>
        </Flex>
      </Modal>
      
      { isModalUITemplateFlag && <UITemplateModal selectSpine={myImageItemFlag === 1} setFlag={setFlag} selectImg={selectImg} flag={flag} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
      <SpineOptionsModal selectAnimateList={myHeadSpine?.skeleton?.animationData} onSelectAnimate={(animationData) => { setMyHeadSpine(obj => ({ ...obj, skeleton: { ...obj.skeleton, animationData } })); setSpineOptionMode(-1) }} selectSkinList={myHeadSpine?.skeleton?.skinData} onSelectSkin={(skinData) => { setMyHeadSpine(obj => ({ ...obj, skeleton: { ...obj.skeleton, skinData } }));  setSpineOptionMode(-1) }} onCancel={() => { setSpineOptionMode(-1) }} spineId={myHeadSpine?.skeleton?.res_id?.replace?.('$','')} partVarOptions={partVarOptions} mode={spineOptionMode} open={spineOptionMode === 0 || spineOptionMode === 1} />
    </>

  )
}
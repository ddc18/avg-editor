'use client'

import style from './page.module.scss';
import {
  message,
  Flex,
  Modal,
  Button,
  Tabs,
  InputNumber,
  Checkbox,
  Slider,
  Form,
  Radio,
  Space,
} from 'antd';
import type {
  InputNumberProps,
  CheckboxProps,
  RadioChangeEvent
} from 'antd';
import React, { useContext, useEffect, useState, Dispatch, useCallback, CSSProperties, useMemo } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { CursorData, ImgSelectProps, MenuSetData, ModalProps, PreferenceData, TextStyleData } from '../../../../types/modalType';
import type { ClickData, VideoCommonData } from '@/types/configType';
import { textStyleDefaultData, configOptionDefaultData, menuSetDefaultData, videoButtonDefaultData, videoProgressBarDefaultData, resourceDefaultData, preferenceDefaultData, cursorDefaultData, videoCommonDefaultData } from '@/common/defaultData';
import UITemplateModal from './UITemplateModal';
import FontControl from '../../fontControl/FontControl';
import { request } from '@/common/request/index';
import { getURLParams, deepMerge, myClone } from '@/common/index';
import { configDataUpdate } from "@/lib/features/config/configSlice";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import cns from 'classnames';
import Image from 'next/image';
import UIModal from './UIModal';
import _ from 'lodash';
import Controls from './commonComponents/Controls';
import AppInputNumber from '@/app/components/appInputNumber';
import MyUpload from '../../myUpload';
import EffectInfo from '@/app/components/modulePopup/commonComponent/EffectInfo';
import { effectOptions } from '@/common/config';

const gameId = getURLParams().game_id;
const videoBtnFlags = ['skipDefault', 'skipHover', 'skipClick', 'playDefault', 'playHover', 'playClick', 'pauseDefault', 'pauseHover', 'pauseClick', 'forwardDefault', 'forwardHover', 'forwardClick', 'backwardDefault', 'backwardHover', 'backwardClick', 'progressBarBgDefault', 'progressBarFgDefault', 'progressBarHandlerDefault', 'progressBarHandlerClick'];
const menuBtnFlags = ['gameMenuDefault', 'gameMenuClick', 'platformMenuDefault', 'platformMenuClick', 'platformMenuHover', 'gameMenuHover']

export default function ConfigModal(props: Omit<ModalProps,'onOk'> & {onOk:(_value?:any)=>Promise<boolean>}) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [loading, setLoading] = useState(false);
  const info = useAppSelector((state) => state.info);
  const gameSize = info.gameSize;
  const [myDialogTextData, setMyDialogTextData] = useState<TextStyleData>(textStyleDefaultData);
  const [myTextBoxTextData, setMyTextBoxTextData] = useState<TextStyleData>(textStyleDefaultData);
  const [myData, setMyData] = useState(configOptionDefaultData);
  const [myMenuSetData, setMyMenuSetData] = useState<MenuSetData>(menuSetDefaultData);//菜单按钮数据
  const [myPreferenceData, setMyPreferenceData] = useState<PreferenceData>(preferenceDefaultData);//使用偏好数据
  const [myCursorData, setMyCursorData] = useState<CursorData>(cursorDefaultData);//光标设置数据
  const [isUIModalOpen, setIsUIModalOpen] = useState<boolean>(false);//打开UI选择弹窗
  const [myOptionTextData, setMyOptionTextData] = useState<TextStyleData>(textStyleDefaultData);
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  // const [flag, setFlag] = useState(2);
  const [selectImgFlag, setSelectImgFlag] = useState<number | string>('');
  const [btnTabsActive, setBtnTabsActive] = useState('1');
  const [playButton, setPlayButton] = useState(myClone(videoButtonDefaultData));
  const [pauseButton, setPauseButton] = useState(myClone(videoButtonDefaultData));
  const [skipButton, setSkipButton] = useState(myClone(videoButtonDefaultData));
  const [videoControlCommon, setVideoControlCommon] = useState<VideoCommonData>(myClone({
    ...videoCommonDefaultData,
    duration: Math.round(videoCommonDefaultData.duration / 1000),
    autoHideSeconds: Math.round(videoCommonDefaultData.autoHideSeconds / 1000)
  }))
  const [forwardButton, setForwardButton] = useState({
    ..._.cloneDeep(videoButtonDefaultData),
    seconds: 1,
  });
  const [backwardButton, setBackwardButton] = useState({
    ..._.cloneDeep(videoButtonDefaultData),
    seconds: 1,
  });
  const [progressBar, setProgressBar] = useState(_.cloneDeep(videoProgressBarDefaultData))
  const dispatch = useAppDispatch();

  const showOptions = [{ label: text.yes, value: true }, { label: text.no, value: false }];

  const videoControlPreviewScale = useMemo(() => {
    console.log('-----gameSize', gameSize);
    switch (gameSize.height) {
      case 1080:  // 大横屏
        return { '--previewBox-scale': 0.1718 };
      case 1920: // 大竖屏
        return { '--previewBox-scale': 0.2, right: 80 };
      case 1280:  // 竖屏
        return { '--previewBox-scale': 0.3, right: 80 };
      default:  //默认横屏720
        return { '--previewBox-scale': 0.257 };
    }
  }, [gameSize])

  const init = useCallback(async () => {
    console.log('-----初始化啊-----');
    try {
      const { data } = await request({
        url: `/setting/query`,
        method: 'get',
        params: {
          gameId
        }
      })
      
      if (data) {
        const res = JSON.parse(data);
        console.log('------config结果:', res);
        const myData = { ...configOptionDefaultData, ...res?.data, option: { ...configOptionDefaultData.option, ...res?.data?.option }, btn: { ...configOptionDefaultData.btn, ...res?.data?.btn }, confirmBtn: { ...configOptionDefaultData.confirmBtn, ...res?.data?.confirmBtn } }
        const myMenuData = { gameMenu: { ...menuSetDefaultData.gameMenu, ...res?.menuSetData?.gameMenu }, platformMenu: { ...menuSetDefaultData.platformMenu, ...res?.menuSetData?.platformMenu } }
        const myPlayButton = deepMerge(videoButtonDefaultData, res?.videoSetData?.playButton);
        const myPauseButton = deepMerge(videoButtonDefaultData, res?.videoSetData?.pauseButton);
        const mySkipButton = deepMerge(videoButtonDefaultData, res?.videoSetData?.skipButton);
        const myForwardButton = deepMerge({ ...videoButtonDefaultData, seconds: 1 }, res?.videoSetData?.forwardButton);
        const myBackwardButton = deepMerge({ ...videoButtonDefaultData, seconds: 1 }, res?.videoSetData?.backwardButton);
        const myProgressBar = deepMerge(videoProgressBarDefaultData, res?.videoSetData?.progressBar);
        const myVideoControlCommon = deepMerge(videoCommonDefaultData, res?.videoSetData?.common || {});
        const myPreferenceData = { ...preferenceDefaultData, ...res?.preferenceData }
        const myCursorData = {...cursorDefaultData,pageChange:{...cursorDefaultData.pageChange,...res?.cursorData?.pageChange},waitClick:{...cursorDefaultData.waitClick,...res?.cursorData?.waitClick} }
        const formattedCommon = {
          ...myVideoControlCommon,
          duration: Math.round(myVideoControlCommon.duration / 1000),
          autoHideSeconds: Math.round(myVideoControlCommon.autoHideSeconds / 1000),
        };
        const myVideoSetData = {
          playButton: myPlayButton,
          pauseButton: myPauseButton,
          skipButton: mySkipButton,
          forwardButton: myForwardButton,
          backwardButton: myBackwardButton,
          progressBar: myProgressBar,
          common: formattedCommon
        };

        dispatch(configDataUpdate({ flag: 'dialogTextData', data: res.dialogTextData || textStyleDefaultData }));
        dispatch(configDataUpdate({ flag: 'textBoxTextData', data: res.textBoxTextData || textStyleDefaultData }));
        dispatch(configDataUpdate({ flag: 'optionTextData', data: res.optionTextData || textStyleDefaultData }));
        dispatch(configDataUpdate({ flag: 'data', data: myData }));
        dispatch(configDataUpdate({ flag: 'menuSetData', data: myMenuData }));
        dispatch(configDataUpdate({ flag: 'videoSetData', data: myVideoSetData }));
        dispatch(configDataUpdate({ flag: 'preferenceData', data: myPreferenceData }));
        dispatch(configDataUpdate({flag:'cursorData',data:myCursorData}))
        res.dialogTextData && setMyDialogTextData(res.dialogTextData);
        res.textBoxTextData && setMyTextBoxTextData(res.textBoxTextData);
        res.optionTextData && setMyOptionTextData(res.optionTextData);
        // res.data && setMyData(res.data);
        setMyData(myData);
        setMyMenuSetData(myMenuData);
        setPlayButton(myPlayButton);
        setPauseButton(myPauseButton);
        setSkipButton(mySkipButton);
        setForwardButton(myForwardButton);
        setBackwardButton(myBackwardButton);
        setProgressBar(myProgressBar);
        setVideoControlCommon(formattedCommon);
        setMyPreferenceData(myPreferenceData);
        setMyCursorData(myCursorData);
      }
    } catch (error) {
      console.error('----config.init ', error);
      message.error(text.message3,);
      return false;
    }
  }, [dispatch, text.message3])
  useEffect(() => {
    open && init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => {
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const optionLineHeightChange: InputNumberProps['onChange'] = (value) => {
    const myValue = (value ? +value : 0);

    setMyData(obj => ({
      ...obj,
      option: {
        ...obj.option,
        lineHeight: myValue
      }
    }))
  }
  const optionNumberChange: InputNumberProps['onChange'] = (value) => {
    const myValue = (value ? +value : 0);

    setMyData(obj => ({
      ...obj,
      option: {
        ...obj.option,
        number: myValue
      }
    }))
  }
  const btnChange = (value: string) => {
    console.log('----change', value)
    setBtnTabsActive(value);
  }
  const handleBtnBg = (flag: string) => {
    // console.log('----flag', flag);
    // if (flag === 'optionSound' || flag === 'btnSound') setFlag(5);
    // else setFlag(2);
    setSelectImgFlag(flag);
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

  /**设置菜单按钮图片 */
  const selectMenuImg = (data: any, flag: string) => {
    if (flag === 'gameMenuDefault') {
      console.log('----data: ', data);
      setMyMenuSetData(val => ({ ...val, gameMenu: { ...val.gameMenu, default: { ...val.gameMenu.default, ...data } } }))
    }
    if (flag === 'gameMenuClick') {
      setMyMenuSetData(val => ({ ...val, gameMenu: { ...val.gameMenu, click: { ...val.gameMenu.click, ...data } } }))
    }
    if (flag === 'gameMenuHover') {
      setMyMenuSetData(val => ({ ...val, gameMenu: { ...val.gameMenu, hover: { ...val.gameMenu.hover, ...data } } }))
    }
    if (flag === 'platformMenuDefault') {
      setMyMenuSetData(val => ({ ...val, platformMenu: { ...val.platformMenu, default: { ...val.platformMenu.default, ...data } } }))
    }
    if (flag === 'platformMenuClick') {
      setMyMenuSetData(val => ({ ...val, platformMenu: { ...val.platformMenu, click: { ...val.platformMenu.click, ...data } } }))
    }
    if (flag === 'platformMenuHover') {
      setMyMenuSetData(val => ({ ...val, platformMenu: { ...val.platformMenu, hover: { ...val.platformMenu.hover, ...data } } }))
    }
    setIsModalUITemplateFlag(false);
  }
  const selectVideo = (data: ClickData, flag: number | string) => {
    const buttonSetters: { [key: string]: Dispatch<React.SetStateAction<any>> } = {
      'skipDefault': setSkipButton,
      'skipHover': setSkipButton,
      'skipClick': setSkipButton,
      'playDefault': setPlayButton,
      'playHover': setPlayButton,
      'playClick': setPlayButton,
      'pauseDefault': setPauseButton, 
      'pauseHover': setPauseButton, 
      'pauseClick': setPauseButton, 
      'forwardDefault': setForwardButton, 
      'forwardHover': setForwardButton, 
      'forwardClick': setForwardButton, 
      'backwardDefault': setBackwardButton,
      'backwardHover': setBackwardButton, 
      'backwardClick': setBackwardButton, 
      'progressBarBgDefault': setProgressBar, 
      'progressBarFgDefault': setProgressBar, 
      'progressBarHandlerDefault': setProgressBar, 
      'progressBarHandlerClick': setProgressBar
    };
  
    const targetSetter = buttonSetters[flag];

    switch (flag) {
      case 'progressBarBgDefault':
        targetSetter((prev: any) => ({
          ...prev,
          bg: {
            ...prev.bg,
            default: {
              ...prev.bg.default,
              ...data
            }
          }
        }))
        break;
      case 'progressBarFgDefault':
        targetSetter((prev: any) => ({
          ...prev,
          fg: {
            ...prev.fg,
            default: {
              ...prev.fg.default,
              ...data
            }
          }
        }))
        break;
      case 'progressBarHandlerDefault':
        targetSetter((prev: any) => ({
          ...prev,
          handler: {
            ...prev.handler,
            default: {
              ...prev.handler.default,
              ...data
            }
          }
        }))
        break;
      case 'progressBarHandlerClick':
        targetSetter((prev: any) => ({
          ...prev,
          handler: {
            ...prev.handler,
            click: {
              ...prev.handler.click,
              ...data
            }
          }
        }))
        break;
    }
    
    if (targetSetter) {
      targetSetter((prevState: any) => {
        const newState = _.cloneDeep(prevState);
        const thatSelectImgFlag = flag as string;
        const keys = thatSelectImgFlag.split(/(?=[A-Z])/)[1].toLowerCase();
        console.log('---keys:', keys)
        newState[keys] = {...newState[keys],...data };
        return newState;
      });
    }
  };
  const selectImg = (data: ImgSelectProps) => {
    console.log('----data', data, '---selectImgFlag', selectImgFlag);
    const thatSelectImgFlag = selectImgFlag as string;
    
    if (menuBtnFlags.includes(thatSelectImgFlag)) {
      selectMenuImg(data, thatSelectImgFlag);
      return
    }

    if(videoBtnFlags.includes(thatSelectImgFlag)) {
      selectVideo(data, thatSelectImgFlag);
      setIsModalUITemplateFlag(false);
      return false;
    }

    if ( thatSelectImgFlag === 'cursorPageChange' ){
      return setMyCursorData(old=>({...old,pageChange:{...data}}))
    }

    if ( thatSelectImgFlag === 'cursorWaitClick' ){
      return setMyCursorData(old=>({...old,waitClick:{...data}}))
    }
    type ImageKey = 'default' | 'click' | 'sound' | 'hover';
    type ObjectType = 'option' | 'btn' | 'confirmBtn';

    let typeName: ObjectType;
    let keyName: ImageKey;

    switch (selectImgFlag) {
      case 'optionDefault':
        typeName = 'option';
        keyName = 'default';
        break;
      case 'optionHover':
        typeName = 'option';
        keyName = 'hover';
        break;
      case 'optionClick':
        typeName = 'option';
        keyName = 'click';
        break;
      case 'optionSound':
        typeName = 'option';
        keyName = 'sound';
        break;
      case 'btnDefault':
        typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
        keyName = 'default';
        break;
      case 'btnHover':
        typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
        keyName = 'hover';
        break;
      case 'btnClick':
        typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
        keyName = 'click';
        break;
      case 'btnSound':
        typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
        keyName = 'sound';
        break;
    }
    setMyData(obj => ({
      ...obj,
      [typeName]: {
        ...obj[typeName],
        [keyName]: data
      }
    }))
    setIsModalUITemplateFlag(false);
  }
  const deleteImage = (flag: number | string) => {
    const thatSelectImgFlag = flag as string;
    console.log('-----flag: ', flag);
    if (menuBtnFlags.includes(thatSelectImgFlag)) {
      selectMenuImg({...resourceDefaultData}, thatSelectImgFlag)
      return false;
    }

    if(videoBtnFlags.includes(thatSelectImgFlag)) {
      selectVideo({...resourceDefaultData}, flag);
      return false;
    }

    if ( thatSelectImgFlag === 'cursorPageChange' ){
      return setMyCursorData(old=>({...old,pageChange:{...resourceDefaultData}}))
    }

    if ( thatSelectImgFlag === 'cursorWaitClick' ){
      return setMyCursorData(old=>({...old,waitClick:{...resourceDefaultData}}))
    }

    type ImageKey = 'default' | 'click' | 'sound' | 'hover';
    type ObjectType = 'option' | 'btn' | 'confirmBtn';

    let typeName: ObjectType;
    let keyName: ImageKey;

    switch (flag) {
      case 'optionDefault':
        typeName = 'option';
        keyName = 'default';
        break;
      case 'optionHover':
        typeName = 'option';
        keyName = 'hover';
        break;
      case 'optionClick':
        typeName = 'option';
        keyName = 'click';
        break;
      // case 'optionSound':
      //   typeName = 'option';
      //   keyName = 'sound';
      //   break;
      case 'btnDefault':
        typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
        keyName = 'default';
        break;
      case 'btnHover':
        typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
        keyName = 'hover';
        break;
      case 'btnClick':
        typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
        keyName = 'click';
        break;
      // case 'btnSound':
      //   typeName = btnTabsActive === '2' ? 'btn' : 'confirmBtn';
      //   keyName = 'sound';
      //   break;
    }
    setMyData(obj => ({
      ...obj,
      [typeName]: {
        ...obj[typeName],
        [keyName]: { ...resourceDefaultData }
      }
    }))
  }
  const isSoundOnChange: CheckboxProps['onChange'] = (e) => {
    setMyData(obj => ({
      ...obj,
      option: {
        ...obj.option,
        isSound: e.target.checked
      }
    }));
  }
  const isBtnSoundOnChange: CheckboxProps['onChange'] = (e) => {
    setMyData(obj => ({
      ...obj,
      btn: {
        ...obj.btn,
        isSound: e.target.checked
      }
    }));
  }
  const isConfirmBtnSoundOnChange: CheckboxProps['onChange'] = (e) => {
    setMyData(obj => ({
      ...obj,
      confirmBtn: {
        ...obj.confirmBtn,
        isSound: e.target.checked
      }
    }));
  }
  const volumeChangeComplete = (value: number) => {
    setMyData((obj) => ({ ...obj, option: { ...obj.option, volume: value } }));
  }
  const volumeChange: InputNumberProps['onChange'] = (value) => {
    const myValue = (value ? +value : value) as number;
    setMyData((obj) => ({ ...obj, option: { ...obj.option, volume: myValue } }));
  }
  const btnVolumeChangeComplete = (value: number) => {
    setMyData((obj) => ({ ...obj, btn: { ...obj.btn, volume: value } }));
  }
  const btnVolumeChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0
    setMyData((obj) => ({ ...obj, btn: { ...obj.btn, volume: myValue } }));
  }
  const confirmBtnVolumeChangeComplete = (value: number) => {
    setMyData((obj) => ({ ...obj, confirmBtn: { ...obj.confirmBtn, volume: value } }));
  }
  const confirmBtnVolumeChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0
    setMyData((obj) => ({ ...obj, confirmBtn: { ...obj.confirmBtn, volume: myValue } }));
  }
  const forwardSecondChange = (value: number) => {
    setForwardButton(pre => ({
      ...pre,
      seconds: value
    }))
  }
  const backwardSecondChange = (value: number) => {
    setBackwardButton(pre => ({
      ...pre,
      seconds: value
    }))
  }
  const progressBarShowChange = (e: RadioChangeEvent) => {
    setProgressBar(pre => ({
      ...pre,
      show: e.target.value
    }))
  }
  const progressBarPositionXChange = (value: number) => {
    setProgressBar(pre => ({
      ...pre,
      position: {
        ...pre.position,
        x: value
      }
    }))
  }
  const progressBarPositionYChange = (value: number) => {
    setProgressBar(pre => ({
      ...pre,
      position: {
        ...pre.position,
        y: value
      }
    }))
  }
  const effectChange = (value: string) => {
    setVideoControlCommon((obj) => ({
      ...obj,
      effectType: value
    }))
  }
  const durationChange = (value: number) => {
    setVideoControlCommon((obj) => ({
      ...obj,
      duration: value
    }))
  }
  const videoCommonAutoHideSecondsChange = (value: number) => {
    setVideoControlCommon((obj) => ({
      ...obj,
      autoHideSeconds: value
    }))
  }

  const onMyOk = async() => {
    setLoading(true)
    const myVideoSetData = {
      playButton,
      pauseButton,
      skipButton,
      forwardButton,
      backwardButton,
      progressBar,
      common: {
        ...videoControlCommon,
        duration: Number((videoControlCommon.duration * 1000).toFixed()),
        autoHideSeconds: Number((videoControlCommon.autoHideSeconds * 1000).toFixed())
      }
    };
    const res = await onOk({
      dialogTextData: myDialogTextData,
      textBoxTextData: myTextBoxTextData,
      optionTextData: myOptionTextData,
      data: myData,
      menuSetData: myMenuSetData,
      videoSetData: myVideoSetData,
      preferenceData: myPreferenceData,
      cursorData: myCursorData,
    })
    if (res) {
      dispatch(configDataUpdate({ flag: 'dialogTextData', data: myDialogTextData }))
      dispatch(configDataUpdate({ flag: 'textBoxTextData', data: myTextBoxTextData }))
      dispatch(configDataUpdate({ flag: 'optionTextData', data: myOptionTextData }))
      dispatch(configDataUpdate({ flag: 'data', data: myData }))
      dispatch(configDataUpdate({ flag: 'menuSetData', data: myMenuSetData }))
      dispatch(configDataUpdate({ flag: 'videoSetData', data: myVideoSetData }))
      dispatch(configDataUpdate({ flag: 'preferenceData', data: myPreferenceData }))
      dispatch(configDataUpdate({flag:'cursorData',data:myCursorData}))
    }
    setLoading(false)
  }

  /**控件设置选项组 */
  const configTab3Tabs = [
    /**选项组 */
    {
      label: text.common2Btn1,
      key: '1',
      children: <Form labelCol={{ span: 5 }}>
        <p className={style.subTitle}><span>{text.configText6}</span></p>
        <Flex>
          <div className={`${style.left} flexChild`}>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText45}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.option.default}
                imgFlag={'optionDefault'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText49}
              </MyUpload>
            </Flex>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText46}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.option.click}
                imgFlag={'optionClick'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText50}
              </MyUpload>
            </Flex>
          </div>
          <div className={`${style.right} flexChild`}>
          <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText290}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.option.hover}
                imgFlag={'optionHover'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText291}
              </MyUpload>
            </Flex>
          </div>
        </Flex>

        <Flex>
          <div className={`${style.right} flexChild`}>
            <Form.Item label={text.popupText76}>
              <InputNumber
                className={style.defaultInput}
                suffix='px'
                onChange={optionLineHeightChange}
                value={myData.option.lineHeight}
              ></InputNumber>
            </Form.Item>
          </div>
          <div className={`${style.right} flexChild`}>
            <Form.Item label={text.popupText77}>
              <InputNumber
                className={style.defaultInput}
                onChange={optionNumberChange}
                value={myData.option.number}
              ></InputNumber>
            </Form.Item>
          </div>
        </Flex>
        <p className={style.subTitle}><span>{text.configText7}</span></p>
        <div>
          <Form.Item className={style.isSoundBox} label={text.configText7}>
            <Checkbox checked={myData.option.isSound} onChange={isSoundOnChange}>{text.enable}</Checkbox>
          </Form.Item>
          {
            myData.option.isSound &&
            <Flex>
              <Form.Item style={{ width: '50%' }} label={text.sound}>
                <Flex>
                  <p className={`${style.soundName} ellipsis`}>
                    {myData.option.sound.name}
                  </p>
                  <Button onClick={() => { handleBtnBg('optionSound') }} size='small'>{text.modify}</Button>
                </Flex>
              </Form.Item>
              <Form.Item label={text.volume}>
                <Flex>
                  <Slider
                    className={style.smallSlider}
                    min={1}
                    max={99}
                    onChangeComplete={volumeChangeComplete}
                    defaultValue={myData.option.volume}
                  />
                  <InputNumber
                    className={style.myInputSmall}
                    onChange={volumeChange}
                    value={myData.option.volume}
                    min={1} max={99}>
                  </InputNumber>
                </Flex>
              </Form.Item>
            </Flex>
          }
        </div>
        <p className={style.subTitle}><span>{text.configText8}</span></p>
        <div className={style.fontControlBox}>
          <FontControl
            data={myOptionTextData}
            setData={setMyOptionTextData}
            noTextAlign={true}
            noSpeed={true}
            viewFlag={true}
          />
        </div>
      </Form>
    },
    /**按钮 */
    {
      label: text.btn,
      key: '2',
      children: (<div>
        <p className={style.subTitle}><span>{text.btn}{text.bg}</span></p>
        <Flex>
          <div className={`${style.left} flexChild`}>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText45}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.btn.default}
                imgFlag={'btnDefault'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText49}
              </MyUpload>
            </Flex>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText46}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.btn.click}
                imgFlag={'btnClick'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText50}
              </MyUpload>
            </Flex>
          </div>
          <div className={`${style.right} flexChild`}>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText290}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.btn.hover}
                imgFlag={'btnHover'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText291}
              </MyUpload>
            </Flex>
          </div>
        </Flex>
        <p className={style.subTitle}><span>{text.configText7}</span></p>
        <div>
          <Form.Item className={style.isSoundBox} label={text.configText7}>
            <Checkbox checked={myData.btn.isSound} onChange={isBtnSoundOnChange}>{text.enable}</Checkbox>
          </Form.Item>
          {
            myData.btn.isSound &&
            <Flex>
              <Form.Item style={{ width: '50%' }} label={text.sound}>
                <Flex>
                  <p className={`${style.soundName} ellipsis`}>
                    {myData.btn.sound.name}
                  </p>
                  <Button onClick={() => { handleBtnBg('btnSound') }} size='small'>{text.modify}</Button>
                </Flex>
              </Form.Item>
              <Form.Item label={text.volume}>
                <Flex>
                  <Slider
                    className={style.smallSlider}
                    min={1}
                    max={99}
                    onChange={btnVolumeChangeComplete}
                    value={myData.btn.volume}
                  />
                  <InputNumber
                    className={style.myInputSmall}
                    onChange={btnVolumeChange}
                    value={myData.btn.volume}
                    min={1} max={99}>
                  </InputNumber>
                </Flex>
              </Form.Item>
            </Flex>
          }
        </div>
      </div>
      )
    },
    /**确认按钮 */
    {
      label: text.confirmBtn,
      key: '3',
      children: (<div>
        <p className={style.subTitle}><span>{text.btn}{text.bg}</span></p>
        <Flex>
          <div className={`${style.left} flexChild`}>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText45}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.confirmBtn.default}
                imgFlag={'btnDefault'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText49}
              </MyUpload>
            </Flex>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText46}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.confirmBtn.click}
                imgFlag={'btnClick'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText50}
              </MyUpload>
            </Flex>
          </div>
          <div className={`${style.right} flexChild`}>
            <Flex className={style.formItem}>
              <div className={style.label}>
                {text.popupText290}：
              </div>
              <MyUpload
                selectImg={selectImg}
                imageItem={myData.confirmBtn.hover}
                imgFlag={'btnHover'}
                setMyImageItemFlag={setSelectImgFlag}
                deleteImage={deleteImage}
              >
                {text.popupText291}
              </MyUpload>
            </Flex>
          </div>
        </Flex>
        <p className={style.subTitle}><span>{text.configText7}</span></p>
        <div>
          <Form.Item className={style.isSoundBox} label={text.configText7}>
            <Checkbox checked={myData.confirmBtn.isSound} onChange={isConfirmBtnSoundOnChange}>{text.enable}</Checkbox>
          </Form.Item>
          {
            myData.confirmBtn.isSound &&
            <Flex>
              <Form.Item style={{ width: '50%' }} label={text.sound}>
                <Flex>
                  <p className={`${style.soundName} ellipsis`}>
                    {myData.confirmBtn.sound.name}
                  </p>
                  <Button onClick={() => { handleBtnBg('btnSound') }} size='small'>{text.modify}</Button>
                </Flex>
              </Form.Item>
              <Form.Item label={text.volume}>
                <Flex>
                  <Slider
                    className={style.smallSlider}
                    min={1}
                    max={99}
                    onChange={confirmBtnVolumeChangeComplete}
                    value={myData.confirmBtn.volume}
                  />
                  <InputNumber
                    className={style.myInputSmall}
                    onChange={confirmBtnVolumeChange}
                    value={myData.confirmBtn.volume}
                    min={1} max={99}>
                  </InputNumber>
                </Flex>
              </Form.Item>
            </Flex>
          }
        </div>
      </div>
      )
    }
  ];
  /**菜单按钮浏览图 */
  const menuPreview = useMemo(() => {
    // const widthHeight = 330
    // const scale = gameSize.width >= gameSize.height ? widthHeight / gameSize.width : widthHeight / gameSize.height
    return <div className={style.previewBox} style={{ '--previewBox-scale': videoControlPreviewScale['--previewBox-scale'], right: 0 } as CSSProperties}>
      {myMenuSetData.gameMenu.default.url && myMenuSetData.gameMenu.show && <div className={style.previewImg}><Image style={{ transform: `translate(${myMenuSetData.gameMenu.position.x}px, ${myMenuSetData.gameMenu.position.y}px)` }} src={myMenuSetData.gameMenu.default.url} width={myMenuSetData.gameMenu.default.width} height={myMenuSetData.gameMenu.default.height} alt='' /></div>}
      {/* {myMenuSetData.platformMenu.default.url && <div className={style.previewImg}><Image style={{ transform: `translate(${myMenuSetData.platformMenu.position.x}px, ${myMenuSetData.platformMenu.position.y}px)` }} src={myMenuSetData.platformMenu.default.url} width={myMenuSetData.platformMenu.default.width} height={myMenuSetData.platformMenu.default.height} alt='' /></div>} */}
    </div>
  }, [videoControlPreviewScale, myMenuSetData.gameMenu.default.url, myMenuSetData.gameMenu.default.width, myMenuSetData.gameMenu.default.height, myMenuSetData.gameMenu.show, myMenuSetData.gameMenu.position.x, myMenuSetData.gameMenu.position.y])
  /**菜单设置选项组 */
  const configTab4Tabs = [
    {
      label: text.configTab4Item1,//作品菜单
      key: '1',
      children: <Form className={style.menuSetContent}>
        <Form.Item label={text.configTab4Item1 +' '+ text.insert+' '+'UI'}>
          <Button onClick={() => { setIsUIModalOpen(true) }}>{myMenuSetData.gameMenu.openUI.id ? myMenuSetData.gameMenu.openUI.from + '->' + myMenuSetData.gameMenu.openUI.name : text.selectUI}</Button>
        </Form.Item>
        <Form.Item label={text.showBtn}>
          <Radio.Group disabled={!myMenuSetData.gameMenu.openUI.id} options={showOptions} value={myMenuSetData.gameMenu.show} onChange={(e) => setMyMenuSetData(val => ({ ...val, gameMenu: { ...val.gameMenu, show: !!e.target.value } }))} />
        </Form.Item>
        {/* 正常态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText45}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={myMenuSetData.gameMenu.default}
            imgFlag={'gameMenuDefault'}
            setMyImageItemFlag={setSelectImgFlag}
            deleteImage={deleteImage}
          >
            {text.popupText49}
          </MyUpload>
        </Flex>
        {/* 悬停态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText290}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={myMenuSetData.gameMenu.hover}
            imgFlag={'gameMenuHover'}
            setMyImageItemFlag={setSelectImgFlag}
            deleteImage={deleteImage}
          >
            {text.popupText291}
          </MyUpload>
        </Flex>
        {/* 点击态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText46}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={myMenuSetData.gameMenu.click}
            imgFlag={'gameMenuClick'}
            setMyImageItemFlag={setSelectImgFlag}
            deleteImage={deleteImage}
          >
            {text.popupText50}
          </MyUpload>
        </Flex>
        <Form.Item label={text.location}>
          <Space align='center'>
            <Flex vertical align='center' justify='center'>
              <InputNumber value={myMenuSetData.gameMenu.position.x} suffix='px' onChange={(x) => typeof x === 'number' && setMyMenuSetData(val => ({ ...val, gameMenu: { ...val.gameMenu, position: { ...val.gameMenu.position, x } } }))} />
              <div style={{ color: '#999' }}>X</div>
            </Flex>
            <Flex vertical align='center' justify='center'>
              <InputNumber value={myMenuSetData.gameMenu.position.y} suffix='px' onChange={(y) => typeof y === 'number' && setMyMenuSetData(val => ({ ...val, gameMenu: { ...val.gameMenu, position: { ...val.gameMenu.position, y } } }))} />
              <div style={{ color: '#999' }}>Y</div>
            </Flex>
          </Space>
        </Form.Item>
        {menuPreview}
      </Form>
    },
    {
      label: text.configTab4Item2,//平台菜单
      key: '2',
      children: <Form className={style.menuSetContent}>
        {/* 正常态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText45}：
          </div>
          <div className={`${style.btnBgBox}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={style.imgBox} src={myMenuSetData.platformMenu.default.url} alt="#"/>
          </div>
          <div className={style.btnBgInfo}>
            <div className={style.name}>{myMenuSetData.platformMenu.default.name}</div>
            <div className={style.size}>{myMenuSetData.platformMenu.default.width}*{myMenuSetData.platformMenu.default.height}</div>
            <Button onClick={() => { handleBtnBg('platformMenuDefault') }}>{text.modify}</Button>
          </div>
        </Flex>
        {/* 悬停态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText290}：
          </div>
          <div className={`${style.btnBgBox}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={style.imgBox} src={myMenuSetData.platformMenu.hover.url} alt="#"/>
          </div>
          <div className={style.btnBgInfo}>
            <div className={style.name}>{myMenuSetData.platformMenu.hover.name}</div>
            <div className={style.size}>{myMenuSetData.platformMenu.hover.width}*{myMenuSetData.platformMenu.hover.height}</div>
            <Button onClick={() => { handleBtnBg('platformMenuHover') }}>{text.modify}</Button>
          </div>
        </Flex>
        {/* 点击态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText46}：
          </div>
          <div className={`${style.btnBgBox}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={style.imgBox} src={myMenuSetData.platformMenu.click.url} alt="#"/>
          </div>
          <div className={style.btnBgInfo}>
            <div className={style.name}>{myMenuSetData.platformMenu.click.name}</div>
            <div className={style.size}>{myMenuSetData.platformMenu.click.width}*{myMenuSetData.platformMenu.click.height}</div>
            <Button onClick={() => { handleBtnBg('platformMenuClick') }}>{text.modify}</Button>
          </div>
        </Flex>
        <Form.Item label={text.location}>
          <Space align='center'>
            <Flex vertical align='center' justify='center'>
              <InputNumber value={myMenuSetData.platformMenu.position.x} suffix='px' onChange={(x) => typeof x === 'number' && setMyMenuSetData(val => ({ ...val, platformMenu: { ...val.platformMenu, position: { ...val.platformMenu.position, x } } }))} />
              <div style={{ color: '#999' }}>X</div>
            </Flex>
            <Flex vertical align='center' justify='center'>
              <InputNumber value={myMenuSetData.platformMenu.position.y} suffix='px' onChange={(y) => typeof y === 'number' && setMyMenuSetData(val => ({ ...val, platformMenu: { ...val.platformMenu, position: { ...val.platformMenu.position, y } } }))} />
              <div style={{ color: '#999' }}>Y</div>
            </Flex>
          </Space>
        </Form.Item>
        {menuPreview}
      </Form>
    },
  ].slice(0,1);

  /**视频控制器选项组 */
  const configTab5Tabs = [
    {
      label: text.common2,//跳过按钮
      key: '0',
      children: <Flex className={style.menuSetContent}>
        <div style={{width: 300}}>
          <EffectInfo span={8} handleChange={effectChange} myData={videoControlCommon} effectOptions={effectOptions} durationChange={durationChange} ></EffectInfo>
          <Form labelCol={{span: 8}}>
            <Form.Item label={text.configText38}>
              <AppInputNumber onChange={videoCommonAutoHideSecondsChange} value={(videoControlCommon.autoHideSeconds)} max={1000000} suffix='s' style={{width: 90}}></AppInputNumber>
            </Form.Item>
          </Form>
        </div>
      </Flex>
    },
    {
      label: text.configText25,//跳过按钮
      key: '1',
      children: <div className={style.menuSetContent}>
        <Controls 
          selectImg={selectImg}
          setMyImageItemFlag={setSelectImgFlag}
          deleteImage={deleteImage}
          flag='skip' 
          data={skipButton} 
          setData={setSkipButton} 
          handleBtnBg={handleBtnBg}
        ></Controls>
      </div>
    },
    {
      label: text.configText23,//播放按钮
      key: '2',
      children: <div className={style.menuSetContent}>
        <Controls 
          selectImg={selectImg}
          setMyImageItemFlag={setSelectImgFlag}
          deleteImage={deleteImage}
          flag='play' 
          data={playButton} 
          setData={setPlayButton} 
          handleBtnBg={handleBtnBg}
        ></Controls>
      </div>
    },
    {
      label: text.configText24,//暂停按钮
      key: '3',
      children: <div className={style.menuSetContent}>
        <Controls 
          selectImg={selectImg}
          setMyImageItemFlag={setSelectImgFlag}
          deleteImage={deleteImage}
          flag='pause' 
          data={pauseButton} 
          setData={setPauseButton} 
          handleBtnBg={handleBtnBg}
        ></Controls>
      </div>
    },
    {
      label: text.configText26,//快进按钮
      key: '4',
      children: <div className={style.menuSetContent}>
        <Controls 
          selectImg={selectImg}
          setMyImageItemFlag={setSelectImgFlag}
          deleteImage={deleteImage}
          flag='forward' 
          data={forwardButton} 
          setData={setForwardButton} 
          handleBtnBg={handleBtnBg}
        ></Controls>
        <Form.Item label={text.configText29}>
          <AppInputNumber onChange={forwardSecondChange} value={forwardButton.seconds} max={9999} suffix={text.second}></AppInputNumber>
        </Form.Item>
      </div>
    },
    {
      label: text.configText27,//回退按钮
      key: '5',
      children: <div className={style.menuSetContent}>
        <Controls 
          selectImg={selectImg}
          setMyImageItemFlag={setSelectImgFlag}
          deleteImage={deleteImage}
          flag='backward' 
          data={backwardButton} 
          setData={setBackwardButton} 
          handleBtnBg={handleBtnBg}
        ></Controls>
        <Form.Item label={text.configText30}>
          <AppInputNumber onChange={backwardSecondChange} value={backwardButton.seconds} max={9999} suffix={text.second}></AppInputNumber>
        </Form.Item>
      </div>
    },
    {
      label: text.configText28,//进度条
      key: '6',
      children: <Form className={style.menuSetContent}>
        <Form.Item label={text.configText17}>
          <Radio.Group options={showOptions} value={progressBar.show} onChange={progressBarShowChange} />
        </Form.Item>
        {/* 进度条前景 */}
        <Flex className={style.formItem}>
          <div className={`${style.label} ${style.myLabel}`}>
            {text.configText18}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={progressBar.fg.default}
            imgFlag={'progressBarFgDefault'}
            setMyImageItemFlag={setSelectImgFlag}
            deleteImage={deleteImage}
          >
          </MyUpload>
        </Flex>
        {/* 进度条背景 */}
        <Flex className={style.formItem}>
          <div className={`${style.label} ${style.myLabel}`}>
            {text.configText19}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={progressBar.bg.default}
            imgFlag={'progressBarBgDefault'}
            setMyImageItemFlag={setSelectImgFlag}
            deleteImage={deleteImage}
          >
          </MyUpload>
        </Flex>
        {/* 拖拽按钮常态 */}
        <Flex className={style.formItem}>
          <div className={`${style.label} ${style.myLabel}`}>
            {text.configText20}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={progressBar.handler.default}
            imgFlag={'progressBarHandlerDefault'}
            setMyImageItemFlag={setSelectImgFlag}
            deleteImage={deleteImage}
          >
          </MyUpload>
        </Flex>
        {/* 拖拽按钮点击 */}
        <Flex className={style.formItem}>
          <div className={`${style.label} ${style.myLabel}`}>
            {text.configText21}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={progressBar.handler.click}
            imgFlag={'progressBarHandlerClick'}
            setMyImageItemFlag={setSelectImgFlag}
            deleteImage={deleteImage}
          >
          </MyUpload>
        </Flex>
        <Form.Item label={text.location}>
          <Space align='center'>
            <Flex vertical align='center' justify='center'>
              <AppInputNumber onChange={progressBarPositionXChange} value={progressBar.position.x} max={9999} suffix="px"></AppInputNumber>
              <div style={{ color: '#999' }}>X</div>
            </Flex>
            <Flex vertical align='center' justify='center'>
            <AppInputNumber onChange={progressBarPositionYChange} value={progressBar.position.y} max={9999} suffix="px"></AppInputNumber>
              <div style={{ color: '#999' }}>Y</div>
            </Flex>
          </Space>
        </Form.Item>
      </Form>
    },
  ]

  /**全局配置弹窗左侧选项组 */
  const modalConfigTabs = [
    {
      label: text.configTab1,
      key: '1',
      children: <div className={style.configTabContent}>
        <p className={style.subTitle}><span>{text.configText1}</span></p>
        <div className={style.fontControlBox}>
          <FontControl
            data={myDialogTextData}
            setData={setMyDialogTextData}
          />
        </div>
        <p className={style.subTitle}><span>{text.configText2}</span></p>
        <div className={style.fontControlBox}>
          <FontControl
            data={myTextBoxTextData}
            setData={setMyTextBoxTextData}
            noTextAlign={true}
            noSpeed={true}
            viewFlag={true}
          />
        </div>
      </div>
    },
    {
      label: text.configTab3,
      key: '3',
      children: <div className={style.configTabContent}>
        <Tabs
          centered
          activeKey={btnTabsActive}
          items={configTab3Tabs}
          onChange={btnChange}
        />
      </div>
    },
    /**菜单 */
    {
      label: text.configTab4,
      key: '4',
      children: <div className={cns(style.configTabContent)}>
        <Tabs
          centered
          defaultActiveKey='1'
          items={configTab4Tabs}
        />
        <div className="desc">
          <span className={style.descText}>{text.configText9}</span>
        </div>
      </div>
    },
    {
      label: text.configText12,
      key: '5',
      children: <div className={`${style.configTabContent} ${style.videoContainer}`}>
        <Tabs
          defaultActiveKey='0'
          items={configTab5Tabs}
        ></Tabs>
        <div className={style.previewBox} style={ videoControlPreviewScale as CSSProperties}>
          {
            skipButton.default.url && skipButton.show 
            && <div className={style.previewImg}>
                <Image style={{ 
                  transform: `translate(${skipButton.position.x}px, ${skipButton.position.y}px)` 
                  }} 
                  src={skipButton.default.url} 
                  width={skipButton.default.width} 
                  height={skipButton.default.height} alt='' 
                />
              </div>
          }
          {
            playButton.default.url && playButton.show 
            && <div className={style.previewImg}>
                <Image style={{ 
                  transform: `translate(${playButton.position.x}px, ${playButton.position.y}px)` 
                  }} 
                  src={playButton.default.url} 
                  width={playButton.default.width} 
                  height={playButton.default.height} alt='' 
                />
              </div>
          }
          {
            pauseButton.default.url && pauseButton.show 
            && <div className={style.previewImg}>
                <Image style={{ 
                  transform: `translate(${pauseButton.position.x}px, ${pauseButton.position.y}px)` 
                  }} 
                  src={pauseButton.default.url} 
                  width={pauseButton.default.width} 
                  height={pauseButton.default.height} alt='' 
                />
              </div>
          }
          {
            forwardButton.default.url && forwardButton.show 
            && <div className={style.previewImg}>
                <Image style={{ 
                  transform: `translate(${forwardButton.position.x}px, ${forwardButton.position.y}px)` 
                  }} 
                  src={forwardButton.default.url} 
                  width={forwardButton.default.width} 
                  height={forwardButton.default.height} alt='' 
                />
              </div>
          }
          {
            backwardButton.default.url && backwardButton.show 
            && <div className={style.previewImg}>
                <Image style={{ 
                  transform: `translate(${backwardButton.position.x}px, ${backwardButton.position.y}px)` 
                  }} 
                  src={backwardButton.default.url} 
                  width={backwardButton.default.width} 
                  height={backwardButton.default.height} alt='' 
                />
              </div>
          }
          {
            progressBar.show
            && <div className={style.previewImg} style={{
              marginTop: -(progressBar.bg.default.height * 0.5),
              marginLeft: -(progressBar.bg.default.width * 0.5),
              width: progressBar.bg.default.width,
              height: progressBar.bg.default.height,
              transform: `translate(${progressBar.position.x}px, ${progressBar.position.y}px)`,
              overflow: 'hidden'
            }}>
                <Image
                  src={progressBar.fg.default.url} 
                  width={progressBar.fg.default.width} 
                  height={progressBar.fg.default.height} alt='' 
                />
                <Image
                  src={progressBar.bg.default.url} 
                  width={progressBar.bg.default.width} 
                  height={progressBar.bg.default.height} alt='' 
                />
              </div>
          }
          
        </div>
    </div>
    },
    {
      label: text.configTab2,
      key: '2',
      children: <div className={cns(style.configTabContent, style.cursorConfig)}>
        <p className={style.subTitle}><span>{text.changePage}</span></p>
        <div style={{marginBottom:5}}>
          <span className={style.cursorPreview}><span>{text.testtext}</span><span className={style.cursor} style={{'--cursor-bg':myCursorData.pageChange.url?`url(${myCursorData.pageChange.url})`:''} as CSSProperties}/></span>
        </div>
        <MyUpload
          selectImg={selectImg}
          imageItem={myCursorData.pageChange}
          imgFlag={'cursorPageChange'}
          setMyImageItemFlag={setSelectImgFlag}
          deleteImage={deleteImage}
        >
        </MyUpload>
        <p className={style.subTitle}><span>{text.delayClick}</span></p>
        <div style={{marginBottom:5}}>
          <span className={style.cursorPreview}><span>{text.testtext}</span><span className={style.cursor} style={{'--cursor-bg':myCursorData.waitClick.url?`url(${myCursorData.waitClick.url})`:''} as CSSProperties}/></span>
        </div>
        <MyUpload
          selectImg={selectImg}
          imageItem={myCursorData.waitClick}
          imgFlag={'cursorWaitClick'}
          setMyImageItemFlag={setSelectImgFlag}
          deleteImage={deleteImage}
        >
        </MyUpload>
      </div>
    },
    /**使用偏好 */
    {
      label: text.configTab8,
      key: '8',
      children: <div className={cns(style.configTabContent)}>
        <Form.Item label={text.configText31}>
          <Radio.Group options={[{ label: text.configText32, value: true }, { label: text.configText33, value: false }]} value={myPreferenceData.blockOpen} onChange={(e) => setMyPreferenceData(val => ({ ...val, blockOpen: !!e.target.value }))} />
        </Form.Item>
        <div className="desc">
          <span className={style.descText}>{text.configText34}</span>
        </div>
        <Form.Item label={text.configText36}>
          <Radio.Group options={[{ label: text.configText32, value: false }, { label: text.configText33, value: true }]} value={myPreferenceData.plotTreeOpen} onChange={(e) => setMyPreferenceData(val => ({ ...val, plotTreeOpen: !!e.target.value }))} />
        </Form.Item>
        <div className="desc">
          <span className={style.descText}>{text.configText37}</span>
        </div>
      </div>
    }
  ];
  return (
    <>
      <Modal
        okText={text.save}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={()=>!loading && onCancel()}
        title={text.config}
        width={890}
        maskClosable={false}
        okButtonProps={{ disabled: info.teamData.authority !== 0 || loading, loading}}
        cancelButtonProps={{disabled:loading}}
      >
        <div className={cns(style.modalContent,style.configContent)}>
          <Tabs
            defaultActiveKey='1'
            tabPosition="left"
            items={modalConfigTabs}
            className='modalSideTabs'
          />
        </div>
      </Modal>
      {/* {isModalUITemplateFlag && <UITemplateModal setFlag={setFlag} selectImg={selectImg} flag={flag} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>} */}
      {isModalUITemplateFlag && <UITemplateModal selectImg={selectImg} flag={5} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
      {isUIModalOpen && <UIModal title={text.config} open onClose={() => setIsUIModalOpen(false)} onSelect={(data) => setMyMenuSetData((val) => ({ ...val, gameMenu: { ...val.gameMenu, openUI: { ...val.gameMenu.openUI, ...data } } }))} />}
    </>
  )
}
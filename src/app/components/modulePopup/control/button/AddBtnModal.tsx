'use client'

import style from '../../page.module.scss';
// import Image from 'next/image';
import { 
  Modal, 
  Flex, 
  Form, 
  Input, 
  Button, 
  Select, 
  Switch, 
  Checkbox, 
  Slider, 
  message 
} from 'antd';
import type { InputNumberProps, CheckboxProps } from 'antd';
import {
  CloseCircleOutlined,
  PlusOutlined
} from '@ant-design/icons';
import React, { useContext, useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { 
  AddButtonProps, 
  ButtonData, 
  CustomStyleMap, 
  ImgSelectProps, 
  GroupChildrenItem,
  CssStyleData,
  ScrollViewData,
  EventItem,
  AddLayerData,
} from '@/types/modalType';
import { ButtonDefaultData, BtnDefaultData, resourceDefaultData } from '@/common/defaultData';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';
import { formatCssStyle, isNotEmptyObject, createUuid, getResourcebyIds } from '@/common/index';
import { 
  Editor, 
  EditorState, 
  // RichUtils,
  Modifier,
  ContentState,
  // SelectionState
} from 'draft-js';
import "draft-js/dist/Draft.css";
import type { RootState } from "@/lib/store";
import { useAppSelector, useAppDispatch } from "@/lib/hooks";
import { updateQuickCreate } from '@/lib/features/home/homeSlice';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import  { merge } from 'lodash';
import AppInputNumber from '@/app/components/appInputNumber';
import SetConditionModalByCode from '@/app/components/setConditionModalByCode';
import MyUpload from '@/app/components/myUpload';
import classNames from 'classnames';

export default function AddBtnModal(props: AddButtonProps<ButtonData | { tab: { name: string; }; key: string; }>) {
  const { functionOptions, parentLayerOptions, textStyleOptions, previewList, data, open, onOk, onCancel, addFunction, add ,partVarOptions } = props;
  const text = useContext(LanguageContext);
  const dispatch = useAppDispatch();
  const config = useAppSelector((state:RootState) => state.config);
  const home = useAppSelector((state:RootState) => state.home);
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [myData, setMyData] = useState<ButtonData>(ButtonDefaultData);
  const [myImageItem, setMyImageItem] = useState<{
    default: ImgSelectProps,
    click: ImgSelectProps,
    hover: ImgSelectProps,
    sound: GroupChildrenItem
  }>(BtnDefaultData);
  const [editorState, setEditorState] = useState(EditorState.createEmpty());
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);
  const editorRef = useRef<Editor | null>(null);
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  const [listenSelectOpen, setListenSelectOpen] = useState(false);
  const [listenStyleSelectOpen, setListenStyleSelectOpen] = useState(false);
  const [addStyleFlag, setAddStyleFlag] = useState(false);

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const myTextStyleOptions = useMemo(() => {
    let newList = [...textStyleOptions];

    newList.unshift({ value: 'global_text', label: text.popupText41, name: 'global_text' },);
    if(addStyleFlag) 
      setMyData(obj => ({
        ...obj,
        button: {
          ...obj.button,
          contentStyle: newList[1].name
        }
      }))
    console.log('-----newList: ', newList);
    return newList
  }, [addStyleFlag, text.popupText41, textStyleOptions]);
  const customStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_text: formatCssStyle(config.textBoxTextData)
    };
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if(item.name !== 'global_text') {
          newMap[item.name] = formatCssStyle(item)
        }
      })
    }
    console.log('-----newMap config', newMap)
    return newMap;
  }, [config.textBoxTextData, textStyleOptions]);
  const strokeCustomStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_text: formatCssStyle(config.textBoxTextData, true)
    };
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if(item.name !== 'global_text') {
          newMap[item.name] = formatCssStyle(item, true)
        }
      })
    }
    
    return newMap;
  }, [config.textBoxTextData, textStyleOptions]);

  const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? (props.value === props.key ? props.label : <span title={props.value}>{ props.value }</span>) : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not])

  const initImage = useCallback(async (idList: string[]) => {
    try {
      let imageRes = await getResourcebyIds(idList)
      setMyImageItem(old => ({
        default: imageRes[idList[0]] || old.default,
        click: imageRes[idList[1]] || old.click,
        sound: imageRes[idList[2]] || old.sound,
        hover:imageRes[idList[3]] || old.hover,
      }))
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  const insertText = (editorState: EditorState, text: any) => {
    const contentState = editorState.getCurrentContent();
    const selectionState = editorState.getSelection();
    // const currentInlineStyle = editorState.getCurrentInlineStyle();
    
    const newContentState = Modifier.insertText(contentState, selectionState, text);
    const newEditorState = EditorState.push(editorState, newContentState, 'insert-characters');
    
    return newEditorState;
  };

  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };
  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      let thatData = data as ButtonData;
      const nData = merge(JSON.parse(JSON.stringify(ButtonDefaultData)), JSON.parse(JSON.stringify(thatData))) 

      //旧数据兼容
      const condition_func= (() => {
        let code = typeof thatData?.node?.active_condition?.condition_func === 'string' ? thatData?.node?.active_condition?.condition_func : '';
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition_func?.code === 'string' ? (thatData as any).node?.active_condition?.condition_func?.code : ''; }
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition === 'string' ? (thatData as any).node?.active_condition?.condition : ''; }
        return code
      })()

      setMyData({...nData, node:{...nData?.node,active_condition:{...nData?.node?.active_condition,condition_func}}});
      const emptyContentState = ContentState.createFromText('');
      let newEditorState = EditorState.createWithContent(emptyContentState);
      
      newEditorState = insertText(newEditorState, thatData.button?.content);
      setTimeout(() => {
        setEditorState(newEditorState);
        editorOnChange(newEditorState);
        console.log('-----timeout', myData);
      }, 0);
      let imgArr = [
        thatData?.button?.nRes_id?.replace('$', ''),
        thatData?.button?.pRes_id?.replace('$', ''),
        thatData?.node?.click_sound_resId?.replace('$', ''),
        thatData?.button?.hRes_id?.replace('$', ''),
      ];
      initImage(imgArr);

    } else {
      setMyData({
        ...ButtonDefaultData,
        key: createUuid(),
        tab: {
          ...ButtonDefaultData.tab,
          name: data.tab?.name || 'button'
        },
        node: {
          ...ButtonDefaultData.node,
          isSound: config.data?.btn.isSound,
          click_sound_resId: `$${config.data?.btn?.sound?.id}`
        },
        transform: {
          ...ButtonDefaultData.transform,
          size: {
            width: config.data?.btn?.default?.width || 300,
            height: config.data?.btn?.default?.height || 50,
          }
        },
        button: {
          ...ButtonDefaultData.button,
          nRes_id: config.data?.btn?.default?.id ? `$${config.data?.btn?.default?.id}` : '',
          pRes_id: config.data?.btn?.click?.id ? `$${config.data?.btn?.click?.id}` : '',
          hRes_id: config.data?.btn?.hover?.id ? `$${config.data?.btn?.hover?.id}` : '',
        },
        
      });
      setMyImageItem({
        default: config.data?.btn?.default,
        click: config.data?.btn?.click,
        sound: config.data?.btn?.sound,
        hover: config.data?.btn?.hover,
      })
      const emptyContentState = ContentState.createFromText('');
      const newEditorState = EditorState.createWithContent(emptyContentState);
      setTimeout(() => {
        setEditorState(newEditorState);
      }, 0)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])
  useEffect(() => {
    let thatPreviewList: EventItem[] = [];

    if(data && isNotEmptyObject(data) && data.key) {
      thatPreviewList = [...previewList].map(item => {
        if(item.key === myData.key) {
          item = {...myData}
        }
        return item
      })
    } else {
      thatPreviewList = [ ...previewList, myData ];
    }

    console.log('-------newList: ', thatPreviewList);
    setMyPreviewList(thatPreviewList);
  }, [data, myData.key, myData.in_node_name, previewList, myData]);

  useEffect(() => {
    console.log('--------监听functionOptions', functionOptions, '-----quick name: ', home.quickCreate);
    if(home.quickCreate) {
      setMyData(obj => ({
        ...obj,
        node: {
          ...obj.node,
          onClick: home.quickCreate
        }
      }));
      dispatch(updateQuickCreate(''));
    }
  }, [dispatch, functionOptions, home.quickCreate]);

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj: ButtonData) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const setClickChange = (value: string) => {
    setMyData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        onClick: value
      }
    }))
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj: ButtonData) => ({ ...obj, node: {...obj.node, position: {x: myValue, y: obj.node.position.y}} }));
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj: ButtonData) => ({ ...obj, node: {...obj.node, position: {x: obj.node.position.x, y: myValue}} }));
  }
  const anchorPointXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj: ButtonData) => ({ ...obj, transform: {...obj.transform, anchor: {x: myValue, y: obj.transform.anchor.y}} }));
  }
  const anchorPointYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj: ButtonData) => ({ ...obj, transform: {...obj.transform, anchor: {x: obj.transform.anchor.x, y: myValue}} }));
  }
  const scaleChange: InputNumberProps['onChange'] = (value) => {
    let myValue = value ? +value : 0;

    setMyData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        scale: {
          ...obj.node.scale,
          x: myValue,
          y: myValue
        }
      }
    }))
  }
  const scaleBlur = (e: any) => {
    console.log('----e', e);
    let myValue = e.target.value ? +e.target.value : 0;
    console.log('-------myImageItem', myImageItem);
    setMyData((obj) => ({
      ...obj, 
      node: {
        ...obj.node, 
        scale: {
          x: myValue,
          y: myValue
        }
      },
      transform: {
        ...obj.transform,
        size: {
          width: +((myImageItem.default.width * myValue / 100).toFixed()),
          height: +((myImageItem.default.height * myValue / 100).toFixed()),
        }
      }
    }));
  }
  useEffect(() => {
    const scale = Math.ceil((myData.transform.size.width / myImageItem.default.width) * 100);
    console.log('-------scale:', scale)
      setMyData(obj => ({
        ...obj,
        node: {
          ...obj.node,
          scale: {
            ...obj.node.scale,
            x: scale,
            y: scale
          }
        }
      }))
  }, [myData.transform.size, myImageItem]);

  const indexChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj: ButtonData) => ({ ...obj, node: {...obj.node, index: myValue }}));
  }
  const parentLayerChange = (value: string) => {
    setMyData((obj: ButtonData) => ({...obj, in_node_name: value}));
  }
  const isVisiableChange = (checked: boolean) => {
    setMyData((obj: ButtonData) => ({...obj, node: {...obj.node, active: checked}}));
  }
  const isAlphaHitChange = (checked: boolean) => {
    setMyData((obj: ButtonData) => ({...obj, isAlphaHit: checked}));
  }
  const isSoundOnChange: CheckboxProps['onChange'] = (e) => {
    setMyData(obj => ({
      ...obj,
      node: {
        ...obj.node,
        isSound: e.target.checked
      }
    }))
  }
  const textStyleOnChange = (style: string) => {
    console.log('---style', style);
    console.log('----customStyleMap', customStyleMap);

    setMyData(obj => ({
      ...obj,
      button: {
        ...obj.button,
        contentStyle: style
      }
    }))
  }
  const AddTextStyleFn = () => {
    add(); 
    setListenStyleSelectOpen(false);
    setAddStyleFlag(true)
  }
  // 编辑器输入框
  const editorOnChange = (newEditorState: EditorState) => {

    setEditorState(newEditorState);

    const contentState = newEditorState.getCurrentContent();
    const textValue = contentState.getPlainText();

    setMyData(obj => ({
      ...obj,
      button: {
        ...obj.button,
        content: textValue
      }
    }))
  };

  const focusFn = () => {
    editorRef.current && editorRef.current.focus();
  }

  const volumeChangeComplete = (value: number) => {
    setMyData((obj: ButtonData) => ({ ...obj, node: {...obj.node, click_sound_volume: value }}));
  }
  const volumeChange: InputNumberProps['onChange'] = (value) => {
    const myValue = (value ? +value : 0);
    setMyData((obj: ButtonData) => ({ ...obj, node: {...obj.node, click_sound_volume: myValue }}));
  }

  // 选择素材弹窗操作
  const handleBtnBg = (flag: number) => {
    setMyImageItemFlag(flag);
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
  const updateMyImageItem = (key: string, data: any) => {
    setMyImageItem((obj: any) => ({
      ...obj,
      [key]: data
    }));
  };
  const selectImg = (data: ImgSelectProps, flag: number) => {
    console.log('----data', data, '---flag', flag);
    const size = {
      width: data.width,
      height: data.height
    };
  
    switch (myImageItemFlag) {
      case 1:
        {
          console.log('-----是正常态');
          updateMyImageItem('default', data);
          setMyData((obj: ButtonData) => ({
            ...obj,
            transform: {
              ...obj.transform,
              size
            },
            button: {
              ...obj.button,
              nRes_id: `$${data.id}`,
              nName: flag === 9 ? data.name : ''
            }
          }));
        }
        break;
      case 2:
        {
          console.log('------点击态');
          updateMyImageItem('click', data);
          setMyData((obj: ButtonData) => ({
            ...obj,
            button: {
              ...obj.button,
              pRes_id: `$${data.id}`,
              pName: flag === 9 ? data.name : ''
            }
          }));
        }
        break;
      case 3:
        console.log('------音效');
        updateMyImageItem('sound', data);
        setMyData((obj: ButtonData) => ({
          ...obj,
          node: {
            ...obj.node,
            click_sound_resId: `$${data.id}`
          }
        }));
        break;
      case 4:
        updateMyImageItem('hover', data);
        setMyData((obj: ButtonData) => ({
          ...obj,
          button: {
            ...obj.button,
            hRes_id: `$${data.id}`,
            hName: flag === 9 ? data.name : ''
          }
        }));
        break;
    }
  
    setIsModalUITemplateFlag(false);
  }
  const deleteImage = (flag: number | string) => {
    const size = {
      width: 200,
      height: 200
    }
    switch (flag) {
      case 1:
        {
          console.log('-----是正常态');
          updateMyImageItem('default', {...resourceDefaultData});
          setMyData((obj: ButtonData) => ({
            ...obj,
            transform: {
              ...obj.transform,
              size
            },
            button: {
              ...obj.button,
              nRes_id: ''
            }
          }));
        }
        break;
      case 2:
        {
          console.log('------点击态');
          updateMyImageItem('click', {...resourceDefaultData});
          setMyData((obj: ButtonData) => ({
            ...obj,
            button: {
              ...obj.button,
              pRes_id: ''
            }
          }));
        }
        break;
      case 4:
        updateMyImageItem('hover', {...resourceDefaultData});
        setMyData((obj: ButtonData) => ({
          ...obj,
          button: {
            ...obj.button,
            hRes_id: ''
          }
        }));
        break;
    }
  }

  const focusEvent = (e: any) => {
    const isDraggable: any = (element: any, _className: string) => {
      if (element.className.indexOf(_className) > -1) {
        return true;
      }
      if (element.parentElement) {
        return isDraggable(element.parentElement, _className);
      }
      return false;
    };
  
    setDraggableFlag(isDraggable(e.target, 'buttonBox'));
  };
  const onMyOk = () => {
    console.log('-----组件内传递', myData);
    onOk(myData)
  }

  
  const preview = useMemo(() => {
    const layer = parentLayerOptions?.find((item: { value: string; }) => item.value === myData?.in_node_name);
    let myBoxStyle = {
      marginTop: `${-(myData.transform.anchor.y * myData.transform.size.height)}px`,
      marginLeft: `${-(myData.transform.anchor.x * myData.transform.size.width)}px`,
      top: `50%`,
      left: `50%`
    }

    if(layer) {
      const thatData = layer.data as AddLayerData | ScrollViewData;

      myBoxStyle.top = `${thatData.transform.anchor.y * 100}%`;
      myBoxStyle.left = `${thatData.transform.anchor.x * 100}%`;
    }
    const transform = myData?.node?.rotation?.z ? `rotate(${myData.node.rotation.z}deg)` : ''
    const dom = <DraggableOrResize
    myBoxStyle={myBoxStyle}
    myStyle={{
      backgroundImage: `url(${myImageItem.default?.url})`,
      backgroundSize: 'cover',
      transform,
    }}
    data={myData}
    setData={setMyData}
    myClassName='buttonBox'
    draggableFlag={draggableFlag}
    isEqualResize={true}
  >
    <div 
      className={style.btnText}
      style={{
        ...customStyleMap[myData.button.contentStyle],
        // fontSize: `${customStyleMap[myData.button.contentStyle]?.fontSize || 16}px`,
        lineHeight: `${(myData.transform.size.height)}px`
      }}
    >
      <p style={{ zIndex: 1 }} className='strokeViewText'>{myData.button.content}</p>
      <p style={ strokeCustomStyleMap[myData.button.contentStyle] } className='strokeViewText'>{myData.button.content}</p>
    </div>
  </DraggableOrResize>

    return dom
  }, [customStyleMap, draggableFlag, myData, myImageItem.default?.url, parentLayerOptions, strokeCustomStyleMap])


  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.chartBtn6}
        centered
        width={1048}
        maskClosable={false}
      > 
        
          <Flex className={`${style.modalContent} ${style.flexContent} ${style.addBtnContent}`}>
            <div className={style.left}>
              <PreviewComponent 
                focusEvent={focusEvent}
                parentLayerOptions={parentLayerOptions} 
                textStyleOptions={textStyleOptions}
                previewList={myPreviewList}
                thatMyKey={thatMyKey}
              >
                {preview}
              </PreviewComponent>
              
              <div className={style.optionsSetUp}>
                <Form>
                  <p className={style.subTitle}><span>{ text.popupText4 }</span></p>
                  <Form.Item
                    label={text.popupText26}
                    required={true}
                    rules={[{required: true, message: ''}]}
                  >
                    <Input value={myData.tab.name} onChange={nameChange} className={style.defaultInput} maxLength={20}></Input>
                  </Form.Item>
                  <Flex className={style.myFormItem}>
                    {/* <Form.Item label={text.popupText45}> */}
                      <Flex>
                        <div className={style.label}>
                          {text.popupText45}： 
                        </div>
                        <MyUpload
                          selectImg={selectImg}
                          imageItem={myImageItem.default}
                          imgFlag={1}
                          setMyImageItemFlag={setMyImageItemFlag}
                          deleteImage={deleteImage}
                        >
                          {text.popupText49}
                        </MyUpload>
                      </Flex>
                    <Flex>
                      <div className={style.label}>
                        {text.popupText290}：
                      </div>
                      <MyUpload
                        selectImg={selectImg}
                        imageItem={myImageItem.hover}
                        imgFlag={4}
                        setMyImageItemFlag={setMyImageItemFlag}
                        deleteImage={deleteImage}
                      >
                        {text.popupText291}
                      </MyUpload>
                    </Flex>
                    {/* </Form.Item> */}
                  </Flex>
                  <Flex className={style.myFormItem}>
                    <Flex>
                      <div className={style.label}>
                        {text.popupText46}：
                      </div>
                      <MyUpload
                        selectImg={selectImg}
                        imageItem={myImageItem.click}
                        imgFlag={2}
                        setMyImageItemFlag={setMyImageItemFlag}
                        deleteImage={deleteImage}
                      >
                        {text.popupText50}
                      </MyUpload>
                    </Flex>
                  </Flex>

                  <Form.Item label={text.popupText47}>
                    {/* <Select
                      value={myData.node.onClick || text.not}
                      onChange={setClickChange}
                      options={functionOptions}
                      className={style.defaultSelect}>
                    </Select> */}
                    <Select 
                      open={listenSelectOpen} 
                      value={myData.node.onClick}
                      onChange={setClickChange}
                      labelRender={labelRender} 
                      className={style.defaultSelect}
                      onDropdownVisibleChange={(open) => setListenSelectOpen(open)} 
                      options={functionOptions} 
                      dropdownRender={(menu) => <>
                        {menu}<Button block type="primary" onClick={() => { addFunction(); setListenSelectOpen(false) }}><PlusOutlined />{text.popupText121}</Button>
                      </>} 
                    />
                  </Form.Item>
                  
                </Form>
              </div>
            </div>
            <div className={style.right} style={{maxHeight:720,overflow:'hidden auto'}}>
              <Form>
                <Form.Item className={`${style.location} relative`} label={text.popupText48}>
                  <div className={style.editorBox} style={{...customStyleMap[myData.button.contentStyle]}} onClick={focusFn}>
                    <Editor
                      ref={editorRef}
                      customStyleMap={customStyleMap}
                      editorState={editorState}
                      onChange={editorOnChange}
                    />
                  </div>
                </Form.Item>
                <Form.Item className={`relative`} label={text.chartBtn4}>
                  <Select 
                      open={listenStyleSelectOpen} 
                      value={myData.button.contentStyle}
                      onChange={textStyleOnChange}
                      labelRender={labelRender} 
                      className={style.largeSelect}
                      onDropdownVisibleChange={(open) => setListenStyleSelectOpen(open)} 
                      options={myTextStyleOptions} 
                      dropdownRender={(menu) => <>
                        {menu}<Button block type="primary" onClick={AddTextStyleFn}><PlusOutlined />{text.popupText285}</Button>
                      </>} 
                    />
                </Form.Item>
                <p className={style.subTitle}><span>{ text.popupText4 }</span></p>
                <Form.Item className={`${style.location} relative`} label={text.location}>
                  <Flex>
                    <AppInputNumber onChange={positionXChange} value={myData.node.position.x} className={classNames(style.myInput, 'flex1')} max={9999} suffix="px"></AppInputNumber>
                    <AppInputNumber onChange={positionYChange} value={myData.node.position.y} className={'flex1'} max={9999} suffix="px"></AppInputNumber>
                  </Flex>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>X</div>
                    <div className={`${style.tip}`}>Y</div>
                  </Flex>
                </Form.Item>
                <Form.Item label={text.anchorPoint}>
                  <Flex>
                    <AppInputNumber step={0.1} precision={1} onChange={anchorPointXChange} value={myData.transform.anchor.x} max={999} className={classNames(style.myInput, 'flex1')}></AppInputNumber>
                    <AppInputNumber step={0.1} precision={1} onChange={anchorPointYChange} value={myData.transform.anchor.y} max={999} className={'flex1'}></AppInputNumber>
                  </Flex>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>X</div>
                    <div className={`${style.tip}`}>Y</div>
                  </Flex>
                </Form.Item>
                <Form.Item
                    label={text.codeText3}
                  >
                    <AppInputNumber 
                      max={99999}
                      className={'w100p'} 
                      value={myData.node?.scale?.x || 100} 
                      onChange={scaleChange}
                      onBlur={scaleBlur}
                    >

                    </AppInputNumber>
                  </Form.Item>
                <Form.Item
                  label={text.popupText27}
                >
                  <AppInputNumber value={myData.node.index} onChange={indexChange} max={9999999} className={'w100p'}></AppInputNumber>
                </Form.Item>
                <Form.Item label={text.popupText28}>
                  <Select
                    className={'w100p'}
                    value={myData.in_node_name === '' ? 'window' : myData.in_node_name}
                    onChange={parentLayerChange}
                    options={parentLayerOptions}
                  />
                </Form.Item>
                {/* 旋转角度 */}
                <Form.Item label={text.popupText243}>
                  <AppInputNumber value={myData?.node?.rotation?.z || 0} onChange={(z) => { setMyData(old => ({ ...old, node: { ...old?.node, rotation: { ...old?.node?.rotation, z } } })) }} suffix='°' />
                </Form.Item>
                <Form.Item label={text.popupText29}>
                  <Switch checked={myData.node.active} onChange={isVisiableChange} />
                </Form.Item>
                <Form.Item label={text.popupText372}>
                  <Switch checked={myData.isAlphaHit} onChange={isAlphaHitChange} />
                </Form.Item>
                <p className={style.subTitle}><span>{ text.configText7 }</span></p>
                <Form.Item label={text.configText7}>
                  <Checkbox checked={myData.node.isSound} onChange={isSoundOnChange}>{text.enable}</Checkbox>
                </Form.Item>
                {
                  myData.node.isSound &&
                  <div>
                    <Form.Item label={text.sound}>
                      <Flex>
                        <p className={`${style.soundName} ellipsis`}>
                          {myImageItem.sound.name}
                        </p>
                        <Button onClick={() => {handleBtnBg(3)}} size='small'>{text.modify}</Button>
                      </Flex>
                    </Form.Item>
                    <Form.Item label={text.volume}>
                      <Flex>
                        <Slider
                          className={style.smallSlider}
                          min={1}
                          max={99}
                          onChange={volumeChangeComplete}
                          value={myData.node.click_sound_volume}
                        />
                        <AppInputNumber
                          className={style.myInputSmall} 
                          onChange={volumeChange}
                          value={myData.node.click_sound_volume} 
                          min={1} max={99}>
                        </AppInputNumber>
                      </Flex>
                    </Form.Item>
                  </div>
                }
                {/* 出现条件 */}
                <p className={style.subTitle}><span>{text.popupText181}</span></p>
                <div style={{ position: 'relative' }}>
                  <Button block onClick={showSetConditionModal} className={`${style.myBtn} ellipsis`}>{myData?.node?.active_condition?.condition_func || <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                  {myData?.node?.active_condition?.condition_func && <Button type="link" style={{ position: 'absolute', right: 0 }} onClick={() => { setMyData((old) => ({ ...old, node: { ...old.node, active_condition: { ...old.node.active_condition, condition_func: '' } } })) }}><CloseCircleOutlined /></Button>}
                </div>
              </Form>
            </div>
          </Flex>
        
      </Modal>

      {isModalUITemplateFlag && <UITemplateModal selectImg={selectImg} flag={5} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
      {isModalSetConditionFlag && <SetConditionModalByCode code={myData?.node?.active_condition?.condition_func || ''} partVarOptions={partVarOptions} onOk={(condition_func) => { setMyData((old)=>({...old,node:{...old.node,active_condition:{...old.node.active_condition,condition_func}}})); setIsModalSetConditionFlag(false) }} onCancel={() => { setIsModalSetConditionFlag(false) }} />}

    </>
  )
}
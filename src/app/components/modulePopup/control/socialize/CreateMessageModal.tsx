import style from '../../page.module.scss';
import { useContext, useEffect, useState, useMemo, useCallback, useReducer } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import { Modal, Flex, Form, Select, ColorPicker, Slider, Button, Checkbox, Input, Radio, Switch, message } from 'antd';
import {
  ColorPickerProps,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { 
  CreateMessageData, 
  CreateMessageModalProps,
  CustomStyleMap,
  CssStyleData,
  ImgSelectProps,
  EventItem
} from '@/types/modalType';
import {
  Editor,
  EditorState,
  convertToRaw,
} from 'draft-js';
import { useAppSelector, useAppDispatch } from "@/lib/hooks";
import type { RootState } from "@/lib/store";
import { updateQuickCreate } from '@/lib/features/home/homeSlice';
import { createUuid, isNotEmptyObject, formatCssStyle, replaceAllPlaceholders, stylesFormatTag, getResourcebyIds } from '@/common';
import { CreateMessageDefaultData, resourceDefaultData } from '@/common/defaultData';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import RichText from '../../commonComponent/RichText';
import AppInputNumber from '@/app/components/appInputNumber';
import MyUpload from '@/app/components/myUpload';
import MessagePreview from '../../commonComponent/MessagePreview';

const initialState = {...CreateMessageDefaultData};
function reducer(state: CreateMessageData, action: any) {
  switch (action.type) {
    case "SET_FIELD": // 更新指定字段
      return {
        ...state,
        [action.field]: action.value,
      };
    case "SET_ALL_FIELDS": // 用于赋值编辑数据
      return {
        ...CreateMessageDefaultData,
        ...state,
        ...action.payload,
      };
    default:
      throw new Error(`Unhandled action type: ${action.type}`);
  }
}

const CreateMessageModal = (props: CreateMessageModalProps<CreateMessageData>) => {
  const { functionOptions, parentLayerOptions, textStyleOptions, parentChatOptions, previewList, add, data, open, onCancel, onOk, addFunction } = props;
  const text = useContext(LanguageContext);
  const dispatch = useAppDispatch();
  const config = useAppSelector((state:RootState) => state.config);
  const home = useAppSelector((state:RootState) => state.home);
  const [myData, myDataDispatch] = useReducer(reducer, initialState);
  // const [myData, setMyData] = useState(CreateMessageDefaultData);
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  const [radioItemActive, setRadioItemActive] = useState(0);
  const [myEditorState, setMyEditorState] = useState(EditorState.createEmpty());
  const [myPreviewEditorState, setMyPreviewEditorState] = useState(EditorState.createEmpty());

  const [formatRgb, setFormatRgb] = useState<ColorPickerProps['format']>('rgb');
  const [colorRgb, setColorRgb] = useState<ColorPickerProps['value']>('rgba(0, 0, 0, 1)');

  const [listenSelectOpen, setListenSelectOpen] = useState(false);
  const [listenStyleSelectOpen, setListenStyleSelectOpen] = useState(false);

  const [myImageItem, setMyImageItem] = useState<{
    pic: ImgSelectProps;
    role: ImgSelectProps
  }>({
    pic: {...resourceDefaultData},
    role: {...resourceDefaultData}
  });
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);
  
  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const customStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_text: formatCssStyle(config.textBoxTextData)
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
  }, [config.textBoxTextData, textStyleOptions]);
  const strokeCustomStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_text: formatCssStyle(config.textBoxTextData, true)
    };
    
    if(textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        newMap[item.name] = formatCssStyle(item, true)
      })
    }
    
    return newMap;
  }, [config.textBoxTextData, textStyleOptions]);
  const dialogText = useMemo(() => {
    return myData.content
  }, [myData.content]);
  const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? (props.value === props.key ? props.label : <span title={props.value}>{ props.value }</span>) : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not])

  const typeOptions = [
    { value: 'ChatMessageType.Text', label: text.socializeText19 },
    { value: 'ChatMessageType.Pic', label: text.socializeText20 },
  ];
  const modeOptions = [
    { value: 'ChatMessageAlignType.Left', label: text.socializeText4 },
    { value: 'ChatMessageAlignType.Middle', label: text.socializeText5 },
    { value: 'ChatMessageAlignType.Right', label: text.socializeText6 },
  ];
  const effectOptions = [
    { value: 'ChatMessageEffectType.Normal', label: text.socializeText23 },
    { value: 'ChatMessageEffectType.MoveInTop', label: text.socializeText24 },
    { value: 'ChatMessageEffectType.MoveInBottom', label: text.socializeText25 },
    { value: 'ChatMessageEffectType.MoveInLeft', label: text.socializeText26 },
    { value: 'ChatMessageEffectType.MoveInRight', label: text.socializeText27 },
    { value: 'ChatMessageEffectType.FadeIn', label: text.popupText199 },
  ];

  const initImage = useCallback(async (idList: string[]) => {
    try {
      let imageRes = await getResourcebyIds(idList)
      setMyImageItem(old => ({
        pic: imageRes[idList[0]] || old.pic,
        role: imageRes[idList[1]] || old.role,
      }))
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  useEffect(() => {
    console.log('----data', data);
    if(data && isNotEmptyObject(data) && data.key) {
      const thatData = data as CreateMessageData;

      myDataDispatch({ type: "SET_ALL_FIELDS", payload: {...thatData, duration: thatData.duration ? +((thatData.duration / 1000).toFixed(3)) : 1} });
      let imgArr = [
        thatData?.picResId?.replace('$', ''),
        thatData?.roleAvatarResId?.replace('$', ''),
      ];
      initImage(imgArr);
    } else {
      myDataDispatch({ type: "SET_ALL_FIELDS", payload: {
        ...CreateMessageDefaultData,
        key: createUuid(),
        tab: { name: data.tab?.name || CreateMessageDefaultData.tab.name },
        in_node_name: parentChatOptions.length> 0 ? parentChatOptions[0].value : ''
      }});
    }
  }, [data]);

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
  }, [data, myData, myData.in_node_name, previewList]);

  useEffect(() => {
    console.log('--------监听functionOptions', functionOptions, '-----quick name: ', home.quickCreate);
    if(home.quickCreate) {
      myDataDispatch({ type: 'SET_FIELD', field: 'onClick', value: home.quickCreate });
      dispatch(updateQuickCreate(''));
    }
  }, [dispatch, functionOptions, home.quickCreate]);
  useEffect(() => {
    if(textStyleOptions.length > 0) myDataDispatch({ type: 'SET_FIELD', field: 'roleNameStyle', value: textStyleOptions[0].value })
  }, [textStyleOptions])

  // 处理输入变化
  const handleChange = (field: string, value: any) => {
    myDataDispatch({
      type: 'SET_FIELD',
      field,
      value,
    });
  };

  const editorOnChange = (newEditorState: EditorState) => {
    setMyEditorState(newEditorState);
    setMyPreviewEditorState(replaceAllPlaceholders(newEditorState));
  }

  const colorChange = (value: ColorPickerProps['value']) => {
    setColorRgb(value);

    let color = (typeof value === 'string' ? value : value?.toRgbString() || 'rgb(255,255,255)')
    
    handleChange('bgColor', color);
  }

  const updateMyImageItem = (key: string, data: any) => {
    setMyImageItem((obj: any) => ({
      ...obj,
      [key]: data
    }));
  };
  const selectImg = (data: ImgSelectProps) => {
    console.log('----data', data);

    switch (myImageItemFlag) {
      case 1:
        handleChange('picResId', `$${data.id}`);
        updateMyImageItem('pic', data);
        break;
      case 2:
        handleChange('roleAvatarResId', `$${data.id}`);
        updateMyImageItem('role', data);
        break;
    }
  }
  const deleteImage = (flag: number | string) => {
    switch (flag) {
      case 1:
        handleChange('picResId', '');
        updateMyImageItem('pic', {...resourceDefaultData});
        break;
      case 2:
        handleChange('roleAvatarResId', '');
        updateMyImageItem('role', {...resourceDefaultData});
    }
  }

  const AddTextStyleFn = () => {
    add(); 
    setListenStyleSelectOpen(false);
  }

  const onMyOk = () => {
    if(!myData.tab?.name) {
      return false;
    }
    if(!myData.in_node_name) {
      message.error(text.message39)
      return false;
    }

    const rawContentState = convertToRaw(myEditorState.getCurrentContent());
    let string: string = '';

    console.log('----rawContentState', rawContentState);

    rawContentState.blocks.forEach((item, index) => {
      let styles = item.inlineStyleRanges;
      let textValue = item.text;

      styles.sort((a, b) => a.offset - b.offset);

      console.log('------styles：', styles, textValue);
      let tagString = stylesFormatTag(textValue, styles, 'global_text');
      console.log('------tagString:', tagString);
      if(index !== 0) string += `\n${tagString}`;
      else string += `${tagString}`;
    })
    console.log('----string:', string);
    onOk({
      ...myData,
      content: string,
      duration: Math.round(myData.duration * 1000)
    })
  }

  const preview = useMemo(() => {
    return <MessagePreview
      data={myData}
      myImageItem={myImageItem}
      customStyleMap={customStyleMap}
    >
      <div style={{
        ...customStyleMap['global_text'],
        position: 'relative',
        zIndex: 2
      }}>
        <Editor
          customStyleMap={customStyleMap}
          editorState={myPreviewEditorState}
          onChange={() => false}
          readOnly={true}
        />
      </div>
      <div className={style.richTextItemView} style={{
        ...customStyleMap['global_text'],
        zIndex: 1,
        padding: '17px 20px'
      }}>
        <Editor
          customStyleMap={strokeCustomStyleMap}
          editorState={myPreviewEditorState}
          onChange={() => false}
          readOnly={true}
        />
      </div>
    </MessagePreview>
  }, [myPreviewEditorState, customStyleMap, myData, myImageItem, strokeCustomStyleMap])

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        centered
        open={open}
        title={text.socializeBtn2}
        onCancel={onCancel}
        onOk={onMyOk}
        width={1048}
        maskClosable={false}
      >
        <Flex className={`${style.modalContent} ${style.flexContent} ${style.createMessageContent}`}>
          <div className={style.left}>
            <PreviewComponent
              parentLayerOptions={parentLayerOptions} 
              textStyleOptions={textStyleOptions}
              previewList={myPreviewList}
              thatMyKey={thatMyKey}
            >
              {preview}
            </PreviewComponent>
            <p className={style.subTitle}><span>{ text.socializeText17 }</span></p>
            <Form labelCol={{ span: 6 }}>
              <Flex>
                <div className='flexChild'>
                  <Form.Item label={text.socializeText10}>
                    <Select value={myData.type} onChange={(value) => handleChange('type', value)} options={typeOptions}></Select>
                  </Form.Item>
                  {
                    myData.type === 'ChatMessageType.Pic'
                    ? <>
                      <Form.Item label={text.codeText3}>
                        <AppInputNumber 
                          max={99999} 
                          value={myData.picScale || 100} 
                          onBlur={(e) => handleChange('picScale', e.target.value)}
                          style={{ width: '100%' }}
                        ></AppInputNumber>
                      </Form.Item>
                      <Form.Item label={text.socializeText21}>
                        <MyUpload
                          selectImg={selectImg}
                          imageItem={myImageItem.pic}
                          imgFlag={1}
                          setMyImageItemFlag={setMyImageItemFlag}
                          deleteImage={deleteImage}
                        >
                          <></>
                        </MyUpload>
                      </Form.Item>
                    </>
                    : <Form.Item label={text.codeText4}>
                      <Flex>
                        <Slider
                          className={style.smallSlider}
                          min={0}
                          max={100}
                          onChange={(value) => handleChange('bgOpacity', value)}
                          value={myData.bgOpacity}
                        />
                        <AppInputNumber onChange={(value) => handleChange('bgOpacity', value)} value={myData.bgOpacity} min={0} max={100}></AppInputNumber>
                      </Flex>
                    </Form.Item>
                  }
                </div>
                <div className='flexChild'>
                  {
                    myData.type === 'ChatMessageType.Pic'
                    ? <Form.Item label={text.popupText47}>
                      <Select 
                        open={listenSelectOpen} 
                        value={myData.onClick}
                        onChange={(value) => handleChange('onClick', value)}
                        labelRender={labelRender} 
                        onDropdownVisibleChange={(open) => setListenSelectOpen(open)} 
                        options={functionOptions} 
                        dropdownRender={(menu) => <>
                          {menu}<Button block type="primary" onClick={() => { addFunction(); setListenSelectOpen(false) }}><PlusOutlined />{text.popupText121}</Button>
                        </>} 
                      />
                    </Form.Item>
                    : <Form.Item label={text.socializeText18}>
                      <ColorPicker
                        format={formatRgb}
                        value={colorRgb}
                        onChange={colorChange}
                        onFormatChange={setFormatRgb}
                      >
                        <div className={style.colorPickerBox}>
                          <div className={style.colorPicker} style={{ background: myData.bgColor }}></div>
                        </div>
                      </ColorPicker>
                    </Form.Item>
                  }
                </div>
              </Flex>
            </Form>
            {
              myData.type === 'ChatMessageType.Text'
              && <>
                <RichText 
                  myStyle={{
                    ...customStyleMap['global_text'],
                    backgroundColor: radioItemActive === 0 ? '#ffffff' : '#000000',
                    height: 60,
                    border: `1px solid #d9d9d9`,
                    borderRadius: 2,
                  }}
                  textStyleOptions={textStyleOptions} 
                  customStyleMap={customStyleMap}
                  myText={dialogText}
                  flag='message'
                  editorOnChange={editorOnChange}
                  add={add}
                >
                </RichText>
                <Flex className={style.editorBg} gap='small'>
                  <Flex>
                    <div className='greySpan'>{ text.popupText123 }</div>
                    <div onClick={()=> {setRadioItemActive(0)}} className={`${style.radioItem} ${style.radioItem1} ${radioItemActive === 0 ? style.radioItemActive : ''}`}></div>
                    <div onClick={()=> {setRadioItemActive(1)}} className={`${style.radioItem} ${style.radioItem2} ${radioItemActive === 1 ? style.radioItemActive : ''}`}></div>
                  </Flex>
                </Flex>
              </>
            }
          </div>
          <div className={style.right}>
            <Form labelCol={{span: 7}}>
              <p className={style.subTitle}><span>{ text.mode }</span></p>
              <Checkbox disabled={myData.mode === 'ChatMessageAlignType.Middle'} className={style.defaultCheckout} checked={myData.hasRoleName} onChange={(e) => handleChange('hasRoleName', e.target.checked)}>{text.roleName}</Checkbox>
              <Checkbox disabled={myData.mode === 'ChatMessageAlignType.Middle'} className={style.defaultCheckout} style={{marginBottom: 10}} checked={myData.hasRoleAvatar} onChange={(e) => handleChange('hasRoleAvatar', e.target.checked)}>{text.roleHead}</Checkbox>
              {
                myData.hasRoleName
                && <>
                  <p className={style.subTitle}><span>{ text.roleName }</span></p>
                  <Form.Item label={text.roleName}>
                    <Input value={myData.roleName} onChange={(e) => handleChange('roleName', e.target.value)} disabled={myData.mode === 'ChatMessageAlignType.Middle'} placeholder={text.message16}></Input>
                  </Form.Item>
                  <Form.Item label={text.chartBtn4}>
                  <Select 
                      open={listenStyleSelectOpen} 
                      value={myData.roleNameStyle}
                      onChange={(value) => handleChange('roleNameStyle', value)}
                      labelRender={labelRender} 
                      onDropdownVisibleChange={(open) => setListenStyleSelectOpen(open)} 
                      options={textStyleOptions} 
                      disabled={myData.mode === 'ChatMessageAlignType.Middle'}
                      dropdownRender={(menu) => <>
                        {menu}<Button block type="primary" onClick={AddTextStyleFn}><PlusOutlined />{text.popupText285}</Button>
                      </>} 
                    />
                  </Form.Item>
                </>
              }
              {
                myData.hasRoleAvatar
                && <>
                  <p className={style.subTitle}><span>{ text.roleHead }</span></p>
                  <MyUpload
                    selectImg={selectImg}
                    imageItem={myImageItem.role}
                    imgFlag={2}
                    setMyImageItemFlag={setMyImageItemFlag}
                    deleteImage={deleteImage}
                  >
                    <></>
                  </MyUpload>
                </>
              }
              
              <p className={style.subTitle}><span>{ text.socializeText2 }</span></p>
              <Form.Item label={text.message+'ID'}>
                <Input value={myData.tab.name} onChange={(e) => handleChange('tab', {name: e.target.value})} maxLength={999}></Input>
              </Form.Item>
              <Form.Item label={text.socializeText22}>
                <Select value={myData.in_node_name} onChange={(value) => handleChange('in_node_name', value)} options={parentChatOptions}></Select>
              </Form.Item>
              <Form.Item label={text.socializeText3}>
                <Radio.Group value={myData.mode} onChange={(e) => handleChange('mode', e.target.value)} options={modeOptions} /> 
              </Form.Item>
              <Form.Item label={text.socializeText7}>
                <Select value={myData.effect} onChange={(value) => handleChange('effect', value)} options={effectOptions}></Select>
              </Form.Item>
              {
                myData.effect !== 'ChatMessageEffectType.Normal'
                && <Form.Item label={text.popupText143}>
                  <AppInputNumber 
                    max={99999} 
                    value={myData.duration || 1} 
                    onChange={(value) => handleChange('duration', value)}
                    suffix='s'
                  ></AppInputNumber>
                </Form.Item>
              }
              <Form.Item label={text.socializeText8}>
                <Switch value={myData.canBlock} onChange={(value) => handleChange('canBlock', value)}></Switch>
              </Form.Item>
              <Form.Item label={text.socializeText9}>
                <Switch value={myData.isCompact} onChange={(value) => handleChange('isCompact', value)}></Switch>
              </Form.Item>
            </Form>
          </div>
        </Flex>
      </Modal>
    </>
  )
}

export default CreateMessageModal;
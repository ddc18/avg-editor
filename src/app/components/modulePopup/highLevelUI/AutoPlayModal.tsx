import { Button, Checkbox, Flex, Form, Input, Modal, Select, Slider, Switch } from 'antd';
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { AutoPlayModalProps, AutoRunButtonData, GroupChildrenItem, ImgSelectProps, CustomStyleMap, CssStyleData } from '@/types/modalType';
import { autoRunButtonDefaultData } from '@/common/defaultData';
import style from '@/app/components/modulePopup/page.module.scss';
import { createUuid, formatCssStyle, getInteger, getResourcebyIds, isNotEmptyObject } from '@/common';
import UITemplateModal from '../../editorContent/top/UITemplateModal';
import PreviewComponent from '../commonComponent/PreviewComponent';
import DraggableOrResize from '../../draggableOrResize/DraggableOrResize';
import AppInputNumber from '../../appInputNumber';
import SetConditionModalByCode from '../../setConditionModalByCode';
import { CloseCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { ContentState, Editor, EditorState } from 'draft-js';
import { useAppSelector } from '@/lib/hooks';
import { resourceDefaultData } from '@/common/defaultData';
import MyUpload from '@/app/components/myUpload';

export default function AutoPlayModal(props: AutoPlayModalProps) {
  const config = useAppSelector((state) => state.config);
  const { parentLayerOptions, textStyleOptions, previewList, data, open, onOk, onCancel, partVarOptions, addTextStyle } = props;
  const text = useContext(LanguageContext);
  const [form] = Form.useForm<AutoRunButtonData>()
  const { setFieldsValue } = form
  const myData = Form.useWatch([], form)
  const [myImageItem, setMyImageItem] = useState<{
    default: ImgSelectProps,
    hover: ImgSelectProps,
    click: ImgSelectProps,
    sound: GroupChildrenItem,
    default2: ImgSelectProps,
    hover2: ImgSelectProps,
    click2: ImgSelectProps,
  }>({
    default: { ...resourceDefaultData },
    hover: { ...resourceDefaultData },
    click: { ...resourceDefaultData },
    sound: { ...resourceDefaultData },
    default2: { ...resourceDefaultData },
    hover2: { ...resourceDefaultData },
    click2: { ...resourceDefaultData },
  });
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);

  const initImage = useCallback(async (idList: string[]) => {
    try {
      let imageRes = await getResourcebyIds(idList)
      setMyImageItem(old => ({
        default: imageRes[idList[0]] || old.default,
        hover: imageRes[idList[1]] || old.hover,
        click: imageRes[idList[2]] || old.click,
        sound: imageRes[idList[3]] || old.sound,
        default2: imageRes[idList[4]] || old.default2,
        hover2: imageRes[idList[5]] || old.hover2,
        click2: imageRes[idList[6]] || old.click2,
      }))
    } catch (error) {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!myData) return
    myData?.node?.scale?.x !== undefined && myData?.node?.scale?.x !== myData?.node?.scale?.y && setFieldsValue({ node: { scale: { y: myData.node.scale.x } } })
  }, [myData, setFieldsValue])

  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

  const handleSetConditionCancel = () => {
    setIsModalSetConditionFlag(false);
  };

  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };

  useEffect(() => {
    console.log('-----data 变化', data);
    if (data && isNotEmptyObject(data) && data.key) {
      let thatData = data as AutoRunButtonData;
      setFieldsValue({ ...thatData })
      if (typeof thatData?.button?.content === 'string') {
        setEditorState1(EditorState.createWithContent(ContentState.createFromText(thatData.button.content)))
      }
      //旧数据兼容
      const condition_func = (() => {
        let code = typeof (data as AutoRunButtonData)?.node?.active_condition?.condition_func === 'string' ? (data as AutoRunButtonData)?.node?.active_condition?.condition_func : '';
        if (!code) { code = typeof (data as any)?.node?.active_condition?.condition_func?.code === 'string' ? (data as any).node?.active_condition?.condition_func?.code : ''; }
        if (!code) { code = typeof (data as any)?.node?.active_condition?.condition === 'string' ? (data as any).node?.active_condition?.condition : ''; }
        return code
      })()
      setFieldsValue({ node: { active_condition: { condition_func } } })

      let imgArr = [
        thatData?.button?.nRes_id?.replace?.('$', ''),
        thatData?.button?.hRes_id?.replace?.('$', ''),
        thatData?.button?.pRes_id?.replace?.('$', ''),
        thatData?.node?.click_sound_resId?.replace?.('$', ''),
        thatData?.button?.nRes_id2?.replace?.('$', ''),
        thatData?.button?.hRes_id2?.replace?.('$', ''),
        thatData?.button?.pRes_id2?.replace?.('$', ''),
      ];
      initImage(imgArr);

    } else {
      setFieldsValue({
        ...autoRunButtonDefaultData,
        tab: {
          name: data.tab?.name || 'autoPlay'
        },
        key: createUuid()
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  // 选择素材弹窗操作 3为音乐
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
  const updateMyImageItem = (key: keyof typeof myImageItem, data: ImgSelectProps) => {
    setMyImageItem((obj: any) => ({
      ...obj,
      [key]: data
    }));
  };
  const updateFieldsValue = (data: any, thatImageItemFlag: number | string, flag?: number) => {
    switch (thatImageItemFlag) {
      case 1:
        {
          updateMyImageItem('default', data);
          setFieldsValue({ button: { nRes_id: data.id ? `$${data.id}` : '', nName: flag === 9 ? data.name : '' } })
          break;
        }
      case 2:
        {
          updateMyImageItem('click', data);
          setFieldsValue({ button: { pRes_id: data.id ? `$${data.id}` : '', pName: flag === 9 ? data.name : '' } })
          break;
        }
      case 3:
        {
          updateMyImageItem('sound', data);
          setFieldsValue({ node: { click_sound_resId: data.id ? `$${data.id}` : '' } })
          break;
        }
      case 4:
        {
          updateMyImageItem('hover', data);
          setFieldsValue({ button: { hRes_id: data.id ? `$${data.id}` : '', hName: flag === 9 ? data.name : '' } })
          break;
        }
      case 5:
        {
          updateMyImageItem('default2', data);
          setFieldsValue({ button: { nRes_id2: data.id ? `$${data.id}` : '', nName2: flag === 9 ? data.name : '' } })
          break;
        }
      case 6:
        {
          updateMyImageItem('hover2', data);
          setFieldsValue({ button: { hRes_id2: data.id ? `$${data.id}` : '', hName2: flag === 9 ? data.name : '' } })
          break;
        }
      case 7:
        {
          updateMyImageItem('click2', data);
          setFieldsValue({ button: { pRes_id2: data.id ? `$${data.id}` : '', pName2: flag === 9 ? data.name : '' } })
          break;
        }
    }
  }
  const selectImg = (data: ImgSelectProps, flag?: number) => {
    const thatFlag = flag || 1;
    console.log('-----thatFlag', thatFlag); 
    updateFieldsValue(data, myImageItemFlag, thatFlag);
    setIsModalUITemplateFlag(false);
  }
  const deleteImage = (flag: any) => {
    updateFieldsValue({...resourceDefaultData}, flag);
    // selectImg({ ...resourceDefaultData }, flag)
  }
  const onMyOk = () => {
    console.log('-----组件内传递', myData);
    onOk(myData)
  }
  const myPreviewList = useMemo(() => {
    if (!myData) return previewList
    let hasKey = false
    const list = previewList.map(item => {
      if (item.key === myData.key) {
        hasKey = true
        item = { ...myData }
      }
      return item
    })
    if (hasKey) return list
    return [...list, myData]
  }, [previewList, myData])

  const formHolder = useMemo(() => ['key', 'name', 'myType', ['node', 'click_sound_resId'], ['button', 'nRes_id'], ['button', 'hRes_id'], ['button', 'pRes_id'], ['button', 'nRes_id2'], ['button', 'hRes_id2'], ['button', 'pRes_id2'], ['button', 'content'], ['button', 'content2'], ['node', 'scale', 'y'], ['node', 'active_condition', 'condition_func']].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

  const customStyleMap: CustomStyleMap = useMemo(() => {
    let newMap: {
      [key: string]: any
    } = {
      global_text: formatCssStyle(config.textBoxTextData)
    };
    if (textStyleOptions.length >= 1) {
      textStyleOptions.forEach((item: CssStyleData) => {
        if (item.name !== 'global_text') {
          newMap[item.name] = formatCssStyle(item)
        }
      })
    }
    console.log('-----newMap config', newMap)
    return newMap;
  }, [config.textBoxTextData, textStyleOptions]);

  const preview = useMemo(() => {
    if (!myData) return null
    const width = myImageItem.default.width * myData.node.scale.x / 100
    const height = myImageItem.default.height * myData.node.scale.y / 100
    let myBoxStyle = {
      marginTop: `${-(myData.transform.anchor.y * height)}px`,
      marginLeft: `${-(myData.transform.anchor.x * width)}px`,
    }
    const dragData = { ...myData, transform: { ...myData.transform, size: { width, height } } }
    const transform = myData?.node?.rotation?.z ? `rotate(${myData.node.rotation.z}deg)` : ''

    const dom = <DraggableOrResize
      myBoxStyle={myBoxStyle}
      myStyle={{
        backgroundImage: myImageItem.default.url ? `url('${myImageItem.default.url}')` : '',
        backgroundSize: '100% 100%',
        transform,
      }}
      data={dragData}
      setData={(fn: any) => {
        const data = fn(dragData)
        const scale = getInteger(data?.transform?.size?.width / myImageItem.default.width * 100)
        setFieldsValue({ node: { position: data.node.position, scale: { x: scale, y: scale } } })
      }}
      myClassName='imageBox'
      draggableFlag
      isEqualResize
    >
      <div style={{ width: '100%', height: '100%', overflow: 'hidden', position: 'relative', pointerEvents: 'none', lineHeight: 1 }}>
        <div style={{ ...customStyleMap[myData?.button?.contentStyle], position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', whiteSpace: 'nowrap' }}>{myData.button.content}</div>
      </div>
    </DraggableOrResize>

    return dom
  }, [myData, myImageItem.default, setFieldsValue, customStyleMap])

  const editorRef1 = useRef<Editor | null>(null);
  const [editorState1, setEditorState1] = useState(EditorState.createEmpty());
  const focusFn1 = () => { editorRef1.current && editorRef1.current.focus(); }

  const editorRef2 = useRef<Editor | null>(null);
  const [editorState2, setEditorState2] = useState(EditorState.createEmpty());
  const focusFn2 = () => { editorRef2.current && editorRef2.current.focus(); }

  const myTextStyleOptions = useMemo(() => {
    console.log('自动播放按钮', textStyleOptions)
    let newList = [...textStyleOptions];

    newList.unshift({ value: 'global_text', label: text.popupText41, name: 'global_text' },);

    console.log('-----newList: ', newList);
    return newList
  }, [text.popupText41, textStyleOptions]);

  const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? <span title={props.label || props.value}>{props.label || props.value}</span> : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not])

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        onCancel={onCancel}
        centered
        title={text.popupText206}
        width={1048}
        maskClosable={false}
      >
        <Flex className={`${style.modalContent} ${style.flexContent} ${style.autoPlayContent}`}>
          <div className={style.left}>
            <PreviewComponent
              parentLayerOptions={parentLayerOptions}
              textStyleOptions={textStyleOptions}
              previewList={myPreviewList}
              thatMyKey={myData?.key}
            >
              {preview}
            </PreviewComponent>

            <div className={style.optionsSetUp}>
              <Form form={form} initialValues={autoRunButtonDefaultData}>
                <p className={style.subTitle}><span>{text.popupText4}</span></p>
                <Form.Item
                  label={text.popupText26}
                  required
                  rules={[{ required: true, message: '' }]}
                  name={['tab', 'name']}
                >
                  <Input className={style.defaultInput} maxLength={20} />
                </Form.Item>
                <Form.Item
                  style={{ display: 'none' }}
                  name={['button', 'nName']}
                ></Form.Item>
                <Form.Item
                  style={{ display: 'none' }}
                  name={['button', 'pName']}
                ></Form.Item>
                <Form.Item
                  style={{ display: 'none' }}
                  name={['button', 'hName']}
                ></Form.Item>
                <Form.Item
                  style={{ display: 'none' }}
                  name={['button', 'nName2']}
                ></Form.Item>
                <Form.Item
                  style={{ display: 'none' }}
                  name={['button', 'pName2']}
                ></Form.Item>
                <Form.Item
                  style={{ display: 'none' }}
                  name={['button', 'hName2']}
                ></Form.Item>
                <Flex className={style.myFormItem}>
                  {/* 正常态 */}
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
                  {/* 悬停态 */}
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
                </Flex>
                <Flex className={style.myFormItem}>
                  {/* 点击态 */}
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
                  {/* 功能开启态 - 正常态 */}
                  <Flex>
                    <div className={style.label}>{text.uiText17} - {text.popupText45}：</div>
                    <MyUpload
                      selectImg={selectImg}
                      imageItem={myImageItem.default2}
                      imgFlag={5}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.uiText17}
                    </MyUpload>
                  </Flex>
                </Flex>
                <Flex className={style.myFormItem}>
                  {/* 功能开启态 - 悬停态 */}
                  <Flex>
                    <div className={style.label}>{text.uiText17} - {text.popupText290}：</div>
                    <MyUpload
                      selectImg={selectImg}
                      imageItem={myImageItem.hover2}
                      imgFlag={6}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.popupText50}
                    </MyUpload>
                  </Flex>
                  {/* 功能开启态 - 点击态 */}
                  <Flex>
                    <div className={style.label}>{text.uiText17} - {text.popupText46}：</div>
                    <MyUpload
                      selectImg={selectImg}
                      imageItem={myImageItem.click2}
                      imgFlag={7}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.uiText17}
                    </MyUpload>
                  </Flex>
                </Flex>
              </Form>
            </div>
          </div>
          <div className={style.right}>
            <Form form={form}>
              {/* 默认状态 */}
              <Form.Item name='switch' label={text.defaultMode}>
                <Switch />
              </Form.Item>
              <Form.Item className={`${style.location} relative`} label={text.popupText48} labelCol={{ span: 24 }}>
                <div className={style.editorBox} style={{ ...customStyleMap[myData?.button?.contentStyle] }} onClick={focusFn1}>
                  <Editor
                    ref={editorRef1}
                    customStyleMap={customStyleMap}
                    editorState={editorState1}
                    onChange={(data) => {
                      console.log(data)
                      setEditorState1(data);

                      const content = data.getCurrentContent().getPlainText();

                      setFieldsValue({ button: { content } })
                    }}
                  />
                </div>
              </Form.Item>
              <Form.Item className={`${style.location} relative`} label={text.uiText17 + ' - ' + text.popupText48} labelCol={{ span: 24 }}>
                <div className={style.editorBox} style={{ ...customStyleMap[myData?.button?.contentStyle] }} onClick={focusFn2}>
                  <Editor
                    ref={editorRef2}
                    customStyleMap={customStyleMap}
                    editorState={editorState2}
                    onChange={(data) => {
                      console.log(data)
                      setEditorState2(data);
                      const content2 = data.getCurrentContent().getPlainText();
                      setFieldsValue({ button: { content2 } })
                    }}
                  />
                </div>
              </Form.Item>
              <Form.Item className={`relative`} label={text.chartBtn4} name={['button', 'contentStyle']}>
                <Select
                  labelRender={labelRender}
                  className={'w100p'}
                  options={myTextStyleOptions}
                  dropdownRender={(menu) => <>
                    {menu}<Button block type="primary" onClick={addTextStyle}><PlusOutlined />{text.popupText285}</Button>
                  </>}
                />
              </Form.Item>
              <p className={style.subTitle}><span>{text.popupText4}</span></p>
              {/* 位置 */}
              <Form.Item className={`${style.location} relative`} label={text.location}>
                <Form.Item noStyle name={['node', 'position', 'x']}><AppInputNumber changeOnWheel className={`${style.smallInput} ${style.myInput}`} max={9999} suffix="px"></AppInputNumber></Form.Item>
                <Form.Item noStyle name={['node', 'position', 'y']}><AppInputNumber changeOnWheel className={`${style.smallInput}`} max={9999} suffix="px"></AppInputNumber></Form.Item>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item>
              {/* 缩放比例 */}
              <Form.Item label={text.codeText3} name={['node', 'scale', 'x']}>
                <AppInputNumber changeOnWheel min={0} max={9999999} className={'w100p'} suffix={'%'} />
              </Form.Item>
              {/* 锚点 */}
              <Form.Item label={text.anchorPoint}>
                <Form.Item noStyle name={['transform', 'anchor', 'x']}><AppInputNumber step={0.1} precision={1} changeOnWheel max={999} className={`${style.smallInput} ${style.myInput}`}></AppInputNumber></Form.Item>
                <Form.Item noStyle name={['transform', 'anchor', 'y']}><AppInputNumber step={0.1} precision={1} changeOnWheel max={999} className={`${style.smallInput}`}></AppInputNumber></Form.Item>
                <Flex className={style.groupTip}>
                  <div className={`${style.tip}`}>X</div>
                  <div className={`${style.tip}`}>Y</div>
                </Flex>
              </Form.Item>
              {/* 层级 */}
              <Form.Item label={text.popupText27} name={['node', 'index']}>
                <AppInputNumber changeOnWheel max={9999999} className={'w100p'}></AppInputNumber>
              </Form.Item>
              {/* 所属层 */}
              <Form.Item label={text.popupText28} name="in_node_name">
                <Select
                  className={'w100p'}
                  // onChange={parentLayerChange}
                  options={parentLayerOptions}
                />
              </Form.Item>
              {/* 旋转角度 */}
              <Form.Item label={text.popupText243} name={['node', 'rotation', 'z']}>
                <AppInputNumber suffix='°' />
              </Form.Item>
              {/* 是否可见 */}
              <Form.Item label={text.popupText29} name={['node', 'active']}>
                <Switch />
              </Form.Item>
              <Form.Item label={text.popupText372} name="isAlphaHit">
                <Switch />
              </Form.Item>
              <p className={style.subTitle}><span>{text.configText7}</span></p>
              {/* 是否启用音效 */}
              <Form.Item label={text.configText7} name={['node', 'isSound']} valuePropName='checked'>
                <Checkbox>{text.enable}</Checkbox>
              </Form.Item>
              <Form.Item noStyle hidden={!myData?.node?.isSound}>
                <div>
                  <Form.Item label={text.sound}>
                    <Flex>
                      <p className={`${style.soundName} ellipsis`}>
                        {myImageItem.sound.name}
                      </p>
                      <Button onClick={() => { handleBtnBg(3) }} size='small'>{text.modify}</Button>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.volume}>
                    <Flex>
                      <Form.Item noStyle name={['node', 'click_sound_volume']}>
                        <Slider
                          className={style.smallSlider}
                          min={0}
                          max={100}
                        />
                      </Form.Item>
                      <Form.Item noStyle name={['node', 'click_sound_volume']}>
                        <AppInputNumber
                          changeOnWheel
                          className={style.myInputSmall}
                          min={0} max={100} />
                      </Form.Item>
                    </Flex>
                  </Form.Item>
                </div>
              </Form.Item>
              {/* 出现条件 */}
              <p className={style.subTitle}><span>{text.popupText181}</span></p>
              <div style={{ position: 'relative' }}>
                <Button block onClick={showSetConditionModal} className={`${style.myBtn} ellipsis`}>{myData?.node?.active_condition?.condition_func || text.popupText113}</Button>
                {myData?.node?.active_condition?.condition_func && <Button type="link" style={{ position: 'absolute', right: 0 }} onClick={() => { setFieldsValue({ node: { active_condition: { condition_func: '' } } }) }}><CloseCircleOutlined /></Button>}
              </div>
              {formHolder}
            </Form>
          </div>
        </Flex>
      </Modal >
      {isModalUITemplateFlag && <UITemplateModal selectImg={selectImg} flag={5} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
      {isModalSetConditionFlag && <SetConditionModalByCode onCancel={handleSetConditionCancel} partVarOptions={partVarOptions} code={myData?.node?.active_condition?.condition_func} onOk={(condition_func) => { setFieldsValue({ node: { active_condition: { condition_func } } }); handleSetConditionCancel() }} />}
    </>
  )
}
'use client'

import style from '../../page.module.scss';
import {
  Modal,
  Flex,
  Form,
  Input,
  Button,
  Radio,
  Slider,
  Select,
  Switch,
  message,
  Popover,
} from 'antd';
import type { InputNumberProps, RadioChangeEvent } from 'antd';
import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { AddLayerData, AddPicProps, EventItem, ImageData, ImgSelectProps, ScrollViewData } from '@/types/modalType';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';
import {
  AlignLeftOutlined,
  AlignCenterOutlined,
  AlignRightOutlined,
  CloseCircleOutlined,
  ExclamationCircleFilled
} from '@ant-design/icons';
import { imageDefaultData, resourceDefaultData } from '@/common/defaultData';
import { isNotEmptyObject, createUuid, getResourcebyIds, getBooleanfromAny, } from '@/common/index';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import { merge } from 'lodash';
import AppInputNumber from '@/app/components/appInputNumber';
import SetConditionModalByCode from '@/app/components/setConditionModalByCode';
import classNames from 'classnames';


export default function AddPicModal(props: AddPicProps<ImageData | { tab: { name: string; }; key: string; }>) {
  const { parentLayerOptions, data, open, onOk, onCancel, textStyleOptions, previewList ,partVarOptions,bodyArr } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<ImageData>(imageDefaultData);
  const [myImageItem, setMyImageItem] = useState(resourceDefaultData);
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [flag, setFlag] = useState(2);
  const [textAlignRadioValue, setTextAlignRadioValue] = useState('center');
  const [hasRadioValue, setHasRadioValue] = useState(false);
  const textAlignOptions = [
    { label: <AlignLeftOutlined />, value: 'left' },
    { label: <AlignCenterOutlined />, value: 'center' },
    { label: <AlignRightOutlined />, value: 'right' }
  ];
  const [myPreviewList, setMyPreviewList] = useState(previewList);

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);

  const initImage = useCallback(async (ids: string) => {
    try {
      let imageRes = await getResourcebyIds([ids])
      setMyImageItem(old => imageRes[ids] || old)
    } catch (error) {
      return false;
    }
  }, []);
  
  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };
  useEffect(() => {
    console.log('-----data 变化', data);
    if (data && isNotEmptyObject(data) && data.key) {
      let thatData = data as ImageData;
      // setMyData({ ...imageDefaultData, ...thatData, node: { ...imageDefaultData.node, ...thatData?.node } });

      const nData = merge(JSON.parse(JSON.stringify(imageDefaultData)), JSON.parse(JSON.stringify(thatData))) 

      //旧数据兼容
      const condition_func= (() => {
        let code = typeof thatData?.node?.active_condition?.condition_func === 'string' ? thatData?.node?.active_condition?.condition_func : '';
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition_func?.code === 'string' ? (thatData as any).node?.active_condition?.condition_func?.code : ''; }
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition === 'string' ? (thatData as any).node?.active_condition?.condition : ''; }
        return code
      })()

      setMyData({ ...nData, node: { ...nData?.node, active_condition: { ...nData?.node?.active_condition, condition_func } }, sprite: { ...nData?.sprite, isLoop: getBooleanfromAny(nData?.sprite?.isLoop, true) } });
      initImage(thatData.sprite?.res_id?.replace('$', ''));

    } else {
      setMyData({
        ...imageDefaultData,
        tab: {
          ...imageDefaultData.tab,
          name: data.tab?.name || 'image'
        },
        key: createUuid()
      });
      setMyImageItem(resourceDefaultData);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
  
  }, [data, myData.key, myData.in_node_name, previewList, myData]);

  useEffect(() => {
    const scale = Math.ceil((myData.transform.size.width / myImageItem.width) * 100);
    // console.log('-------scale:', scale)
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

  useEffect(() => {
    !hasRadioValue && setTextAlignRadioValue('');
    setHasRadioValue(false);
  }, [hasRadioValue, myData.node.position]);

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj: ImageData) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    console.log('----value', value);
    const myValue = (value ? +value : 0) as number;
    setMyData((obj: ImageData) => ({ ...obj, node: {...obj.node, position: {x: myValue, y: obj.node.position.y}} }));
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = (value ? +value : 0) as number;
    setMyData((obj: ImageData) => ({ ...obj, node: {...obj.node, position: {x: obj.node.position.x, y: myValue}} }));
  }
  const anchorPointXChange: InputNumberProps['onChange'] = (value) => {
    setMyData((obj: ImageData) => ({ ...obj, transform: {...obj.transform, anchor: {x: value as number, y: obj.transform.anchor.y}} }));
  }
  const anchorPointYChange: InputNumberProps['onChange'] = (value) => {
    setMyData((obj: ImageData) => ({ ...obj, transform: {...obj.transform, anchor: {x: obj.transform.anchor.x, y: value as number}} }));
  }
  const textAlignOnChange = ({ target: { value } }: RadioChangeEvent) => {
    console.log('---value', value);
    const sizeWidth = Number((myData.transform.size.width).toFixed());
    const sizeHeight = Number((myData.transform.size.height).toFixed());
    const positionWidth = Number((myData.transform.anchor.x * sizeWidth).toFixed());
    const positionHeight = Number((myData.transform.anchor.y * sizeHeight).toFixed());
    const YCenter = Number((positionHeight - (sizeHeight * 0.5)).toFixed());

    switch (value) {
      case 'left':
        {
          let x = Number((-640 + positionWidth).toFixed());
          let y = YCenter
          setMyData((obj: ImageData) => ({ ...obj, node: {...obj.node, position: {x: x, y: y}} }));
        }
        break;
      case 'center':
        {
          let x = Number((positionWidth - (sizeWidth * 0.5)).toFixed());
          let y = YCenter
          setMyData((obj: ImageData) => ({ ...obj, node: {...obj.node, position: {x: x, y: y}} }));
        }
        break;
      case 'right':
        {
          let x = Number((640 - (sizeWidth - positionWidth)).toFixed());
          let y = YCenter
          setMyData((obj: ImageData) => ({ ...obj, node: {...obj.node, position: {x: x, y: y}} }));
        }
        break;
    }
    setHasRadioValue(true);
    setTextAlignRadioValue(value);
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

    setMyData((obj: ImageData) => ({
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
          width: +((myImageItem.width * myValue / 100).toFixed(0)),
          height: +((myImageItem.height * myValue / 100).toFixed(0)),
        }
      }
    }));
  }
  const opacityChangeComplete = (value: number) => {
    setMyData(obj => ({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: value
      }
    }));
  }
  const opacityChange: InputNumberProps['onChange'] = (value) => {
    const myValue = (value ? +value : 0) as number;

    setMyData(obj => ({
      ...obj,
      sprite: {
        ...obj.sprite,
        opacity: myValue
      }
    }));
  }
  const indexChange: InputNumberProps['onChange'] = (value) => {
    setMyData((obj: ImageData) => ({ ...obj, node: {...obj.node, index: value as number }}));
  }
  const parentLayerChange = (value: string) => {
    console.log('---value', value);
    setMyData((obj: ImageData) => ({...obj, in_node_name: value}));
  }
  const horizontalChange = (checked: boolean) => {
    console.log('---checked', checked);
    setMyData((obj: ImageData) => ({...obj, sprite: {...obj.sprite, horizontalFlip: checked}}));
  }
  const verticalChange = (checked: boolean) => {
    setMyData((obj: ImageData) => ({...obj, sprite: {...obj.sprite, verticalFlip: checked}}));
  }
  const isVisiableChange = (checked: boolean) => {
    setMyData((obj: ImageData) => ({...obj, node: {...obj.node, active: checked}}));
  }

  // 选择素材弹窗操作
  const showUITemplateModal = () => {
    setIsModalUITemplateFlag(true);
  }
  const handleUITemplateOk = () => {
    setIsModalUITemplateFlag(false);
  };
  const handleUITemplateCancel = () => {
    setIsModalUITemplateFlag(false);
  };
  const selectImg = (data: ImgSelectProps) => {
    console.log('----data', data, '-----flag: ', flag);
    setIsModalUITemplateFlag(false);
    setMyImageItem(data);
    setMyData((obj: ImageData) => ({
      ...obj,
      transform: {
        ...obj.transform,
        size: {
          width: data.width,
          height: data.height
        }
      },
      sprite: {
        ...obj.sprite,
        res_id: `$${data.id}`,
        name: flag === 9 ? data.name : ''
      }
    }));
  }

  const focusEvent = (e: any) => {
    const isDraggable: any = (element: any, _className: string) => {
      // console.log('-----focusEvent.element: ',element)
      if (element.className.indexOf(_className) > -1) {
        return true;
      }
      if (element.parentElement) {
        return isDraggable(element.parentElement, _className);
      }
      return false;
    };
    setDraggableFlag(isDraggable(e.target, 'imageBox'));
  };

  const onMyOk = () => {
    if(!myData.sprite.res_id) {
      message.error(text.popupText135);
      return false;
    }

    onOk(myData);
  }

  let transformCss = '';
  transformCss += myData?.node?.rotation?.z ? `rotate(${myData.node.rotation.z}deg)`: '';
  transformCss += myData.sprite.horizontalFlip ? 'scaleX(-1)' : '';
  transformCss += myData.sprite.verticalFlip ? 'scaleY(-1)' : '';

  const preview = useMemo(() => {
    const layer = parentLayerOptions?.find(item => item.value === myData?.in_node_name);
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

    const dom = <DraggableOrResize
      myBoxStyle={myBoxStyle}
      myStyle={{
        backgroundImage: myImageItem?.url ? `url('${myImageItem?.url}')` : '',
        backgroundSize: `cover`,
        transform: transformCss,
        opacity: (myData.sprite.opacity / 100)
      }}
      data={myData}
      setData={setMyData}
      myClassName='imageBox'
      draggableFlag={draggableFlag}
      isEqualResize={true}
    >
    </DraggableOrResize>
    return dom
  }, [draggableFlag, myData, myImageItem?.url, parentLayerOptions, transformCss])

  return (
    <>
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      onCancel={onCancel}
      title={text.popupText7}
      width={1048}
      maskClosable={false}
    > 
      <Form>
        <Flex className={`${style.modalContent} ${style.flexContent} ${style.picContent}`}>
          <div className={style.left}>
          {/* {preview} */}
            <PreviewComponent 
              focusEvent={focusEvent}
              parentLayerOptions={parentLayerOptions} 
              textStyleOptions={textStyleOptions}
              previewList={myPreviewList}
              thatMyKey={thatMyKey}
            >
              {preview}
            </PreviewComponent>
            <div className={`${style.setUp} ${style.basicConfig}`}>
              <p className={style.subTitle}><span>{ text.popupText4 }</span></p>
              <Flex>
                <div className={style.setUpLeft}>
                  <Form.Item
                    label={text.popupText26}
                    required={true}
                    rules={[{required: true, message: ''}]}
                  >
                    <Input maxLength={20} value={myData.tab.name} onChange={nameChange}></Input>
                  </Form.Item>
                  <Form.Item className={`${style.location} relative`} label={text.location}>
                    <div>
                      <Flex>
                        <AppInputNumber max={99999} onChange={positionXChange} value={myData.node.position.x} className={classNames(style.myInput,'flex1')} suffix="px"></AppInputNumber>
                        <AppInputNumber max={99999} onChange={positionYChange} value={myData.node.position.y} className={'flex1'} suffix="px"></AppInputNumber>
                      </Flex>
                      <Flex className={style.groupTip}>
                        <div className={`${style.tip}`}>X</div>
                        <div className={`${style.tip}`}>Y</div>
                      </Flex>
                      <Radio.Group value={textAlignRadioValue} options={textAlignOptions} onChange={textAlignOnChange} optionType="button" />
                    </div>
                  </Form.Item>
                  <Form.Item
                    label={text.codeText3}
                  >
                    <AppInputNumber 
                      max={99999}
                      className={style.defaultInput} 
                      value={myData.node.scale.x} 
                      onChange={scaleChange}
                      onBlur={scaleBlur}
                    >

                    </AppInputNumber>
                  </Form.Item>
                  <Form.Item
                    label={text.popupText27}
                    
                  >
                    <AppInputNumber max={999999} className={style.defaultInput} value={myData.node.index} onChange={indexChange}></AppInputNumber>
                  </Form.Item>
                </div>
                <div className={style.setUpRight}>
                  <Form.Item label={text.imageBtn1}>
                    <Flex>
                      <p className={`${style.imageName} ellipsis`}>{ myImageItem.name || ''}</p>
                      <Button className={style.selectImage} onClick={showUITemplateModal}>{ text.UIDemoBtn4 }</Button>
                    </Flex>
                  </Form.Item>
                  <Form.Item label={text.anchorPoint} >
                    <div>
                      <Flex>
                        <AppInputNumber step={0.1} precision={1} onChange={anchorPointXChange} value={myData.transform.anchor.x} max={9999} className={classNames(style.myInput,'flex1')} ></AppInputNumber>
                        <AppInputNumber step={0.1} precision={1} onChange={anchorPointYChange} value={myData.transform.anchor.y} max={9999} className={'flex1'} ></AppInputNumber>
                      </Flex>
                      <Flex className={style.groupTip}>
                        <div className={`${style.tip}`}>X</div>
                        <div className={`${style.tip}`}>Y</div>
                      </Flex>
                      <div className={style.placeholder}></div>
                    </div>
                  </Form.Item>
                  <Form.Item
                    label={text.codeText4}
                  >
                    <Flex>
                      <Slider
                        className={style.smallSlider}
                        min={0}
                        max={100}
                        onChange={opacityChangeComplete}
                        value={myData.sprite.opacity}
                      />
                      <AppInputNumber min={0} max={100} value={myData.sprite.opacity} onChange={opacityChange} suffix='%'></AppInputNumber>
                    </Flex>
                  </Form.Item>
                </div>
              </Flex>
            </div>
          </div>
          <div className={style.right}>
            <p className={style.subTitle}><span>{ text.popupText6 }</span></p>
            <Form.Item label={text.popupText28}>
              <Select
                className={style.defaultSelect}
                value={myData.in_node_name === '' ? 'window' : myData.in_node_name}
                onChange={parentLayerChange}
                options={parentLayerOptions}
              />
            </Form.Item>
            <Flex>
              <Form.Item className='flexChild'>
                <span className={style.label}>{text.codeText5}：</span>
                <Switch className={style.mySwitch} value={myData.sprite.horizontalFlip} onChange={horizontalChange} />
              </Form.Item>
              <Form.Item className='flexChild'>
                <span className={style.label}>{text.codeText6}：</span>
                <Switch className={style.mySwitch} value={myData.sprite.verticalFlip} onChange={verticalChange} />
              </Form.Item>
            </Flex>
            {/* 旋转角度 */}
            <Form.Item label={text.popupText243}>
              <AppInputNumber value={myData?.node?.rotation?.z || 0} onChange={(z) => { setMyData(old => ({ ...old, node: { ...old?.node, rotation: { ...old?.node?.rotation, z } } })) }} suffix='°' />
            </Form.Item>
            {/* 是否可见 */}
            <Form.Item label={text.popupText29} >
              <Switch checked={myData.node.active} onChange={isVisiableChange} />
            </Form.Item>
            {/* 设为背景 */}
            <Form.Item label={<><Popover content={text.popupText348} ><ExclamationCircleFilled /></Popover>{text.popupText347}</>} >
              <Switch checked={myData.sprite.isBg} onChange={(isBg)=>{setMyData((obj) => ({...obj, sprite: {...obj.sprite, isBg}}));}} />
            </Form.Item>
            {/* 是否拦截事件 */}
            <Form.Item label={text.popupText353} >
              <Switch checked={myData.isBlockEvent} onChange={(isBlockEvent) => { setMyData(old => ({ ...old, isBlockEvent })) }} />
            </Form.Item>
            {/* gif循环播放 */}
            <Form.Item label={<><Popover content={text.popupText355} ><ExclamationCircleFilled /></Popover>{text.popupText354}</>} >
              <Switch checked={myData.sprite.isLoop} onChange={(isLoop)=>{setMyData((obj) => ({...obj, sprite: {...obj.sprite, isLoop}}));}} />
            </Form.Item>
            {/* 出现条件 */}
            <p className={style.subTitle}><span>{text.popupText181}</span></p>
            <div style={{ position: 'relative' }}>
              <Button block onClick={showSetConditionModal} className={`${style.myBtn} ellipsis`}>{myData?.node?.active_condition?.condition_func || <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
              {myData?.node?.active_condition?.condition_func && <Button type="link" style={{ position: 'absolute', right: 0 }} onClick={() => { setMyData((old) => ({ ...old, node: { ...old.node, active_condition: { ...old.node.active_condition, condition_func: '' } } })) }}><CloseCircleOutlined /></Button>}
            </div>
            {/* 物理引擎 */}
            <p className={style.subTitle}><span>{text.highText1}</span></p>
            <Form.Item label={text.highText23} >
                <Select value={myData?.sprite?.rigidBody} allowClear options={bodyArr} onChange={(rigidBody) => { setMyData(old => ({ ...old, sprite: { ...old?.sprite, rigidBody } })) }} />
            </Form.Item>
          </div>
        </Flex>
      </Form>
    </Modal>
    {isModalUITemplateFlag && <UITemplateModal setFlag={setFlag} selectImg={selectImg} flag={flag} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
    {isModalSetConditionFlag && <SetConditionModalByCode code={myData?.node?.active_condition?.condition_func || ''} partVarOptions={partVarOptions} onOk={(condition_func) => { setMyData((old)=>({...old,node:{...old.node,active_condition:{...old.node.active_condition,condition_func}}})); setIsModalSetConditionFlag(false) }} onCancel={() => { setIsModalSetConditionFlag(false) }} />}

    </>

  )
}
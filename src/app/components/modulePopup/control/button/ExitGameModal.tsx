'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Input, Select, Button, Switch, message } from 'antd';
import type { InputNumberProps } from 'antd';
import React, { useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { LanguageContext } from '../../../../context/languageContext';
import type { ExitGameData, ExitGameProps, ImgSelectProps, ScrollViewData, EventItem, AddLayerData } from '../../../../../types/modalType';
import { ExitGameDefaultData, resourceDefaultData } from '@/common/defaultData';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import { createUuid, getResourcebyIds, isNotEmptyObject } from '@/common';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import { merge } from 'lodash';
import AppInputNumber from '@/app/components/appInputNumber';
import SetConditionModalByCode from '@/app/components/setConditionModalByCode';
import { CloseCircleOutlined } from '@ant-design/icons';
import MyUpload from '@/app/components/myUpload';
import classNames from 'classnames';

export default function ExitGameModal(props: ExitGameProps<ExitGameData | { tab: { name: string; }; key: string; }>) {
  const { data, parentLayerOptions, textStyleOptions, previewList, open, onOk, onCancel,partVarOptions } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<ExitGameData>(ExitGameDefaultData);
  const [myImageItem, setMyImageItem] = useState<{
    default: ImgSelectProps,
    click: ImgSelectProps,
    hover: ImgSelectProps,
  }>({
    default: resourceDefaultData,
    click: resourceDefaultData,
    hover: resourceDefaultData,
  });
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);
  const [myPreviewList, setMyPreviewList] = useState(previewList);

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const initImage = useCallback(async (idList: string[]) => {
    try {
      let imageRes = await getResourcebyIds(idList)
      setMyImageItem(old => ({
        default: imageRes[idList[0]] || old.default,
        hover: imageRes[idList[1]] || old.hover,
        click: imageRes[idList[2]] || old.click,
      }))
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };
  useEffect(() => {
    console.log('-----exitBtndata 变化', data,myData);
    if(data && isNotEmptyObject(data) && data.key) {
      let thatData = data as ExitGameData;

      // setMyData({...ExitGameDefaultData,...thatData,node:{...ExitGameDefaultData.node,...thatData?.node}});
      const nData = merge(JSON.parse(JSON.stringify(ExitGameDefaultData)), JSON.parse(JSON.stringify(thatData))) 

      //旧数据兼容
      const condition_func= (() => {
        let code = typeof thatData?.node?.active_condition?.condition_func === 'string' ? thatData?.node?.active_condition?.condition_func : '';
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition_func?.code === 'string' ? (thatData as any).node?.active_condition?.condition_func?.code : ''; }
        if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition === 'string' ? (thatData as any).node?.active_condition?.condition : ''; }
        return code
      })()

      setMyData({...nData, node:{...nData?.node,active_condition:{...nData?.node?.active_condition,condition_func}}});

      let imgArr = [
        thatData?.button?.nRes_id?.replace('$', ''),
        thatData?.button?.hRes_id?.replace('$', ''),
        thatData?.button?.pRes_id?.replace('$', ''),
      ];
      initImage(imgArr);

    } else {
      setMyData({
        ...ExitGameDefaultData,
        tab: {
          ...ExitGameDefaultData.tab,
          name: data.tab?.name || 'exitOption'
        },
        key: createUuid(),
      });
      setMyImageItem({
        default: resourceDefaultData,
        click: resourceDefaultData,
        hover: resourceDefaultData,
      })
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
  }, [data, previewList, myData]);

  const updateMyImageItem = (key: string, data: any) => {
    setMyImageItem((obj: any) => ({
      ...obj,
      [key]: data
    }));
  };
  const selectImg = (data: ImgSelectProps, flag: number) => {
    console.log('----data', data);
    const size = {
      width: data.width,
      height: data.height
    };
    
    switch (myImageItemFlag) {
      case 1:
        {
          console.log('-----是正常态');
          updateMyImageItem('default', data);
          setMyData(obj => ({
            ...obj,
            transform: {
              ...obj.transform,
              size: size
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
          console.log('------悬停态');
          updateMyImageItem('hover', data);
          setMyData((obj) => ({
            ...obj,
            button: {
              ...obj.button,
              hRes_id: `$${data.id}`,
              hName: flag === 9 ? data.name : ''
            }
          }));
        }
        break;
      case 3:
        {
          console.log('------点击态');
          updateMyImageItem('click', data);
          setMyData((obj) => ({
            ...obj,
            button: {
              ...obj.button,
              pRes_id: `$${data.id}`,
              pName: flag === 9 ? data.name : ''
            }
          }));
        }
        break;
    }
  }
  const deleteImage = (flag: number | string) => {
    const size = {
      width: 200,
      height: 200
    };

    switch (flag) {
      case 1:
        {
          console.log('-----是正常态');
          updateMyImageItem('default', { ...resourceDefaultData });
          setMyData(obj => ({
            ...obj,
            transform: {
              ...obj.transform,
              size: size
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
          console.log('------悬停态');
          updateMyImageItem('hover', { ...resourceDefaultData });
          setMyData((obj) => ({
            ...obj,
            button: {
              ...obj.button,
              hRes_id: ''
            }
          }));
        }
        break;
      case 3:
        {
          console.log('------点击态');
          updateMyImageItem('click', { ...resourceDefaultData });
          setMyData((obj) => ({
            ...obj,
            button: {
              ...obj.button,
              pRes_id: ''
            }
          }));
        }
        break;
    }
  }

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj) => ({ ...obj, node: {...obj.node, position: {x: myValue, y: obj.node.position.y}} }));
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj) => ({ ...obj, node: {...obj.node, position: {x: obj.node.position.x, y: myValue}} }));
  }
  const anchorPointXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj) => ({ ...obj, transform: {...obj.transform, anchor: {x: myValue, y: obj.transform.anchor.y}} }));
  }
  const anchorPointYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData((obj) => ({ ...obj, transform: {...obj.transform, anchor: {x: obj.transform.anchor.x, y: myValue}} }));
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
    const scale = Math.ceil((myData.transform?.size?.width / myImageItem.default?.width) * 100);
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

    setMyData((obj) => ({ ...obj, node: {...obj.node, index: myValue }}));
  }
  const parentLayerChange = (value: string) => {
    setMyData((obj) => ({...obj, in_node_name: value}));
  }
  const isVisiableChange = (checked: boolean) => {
    setMyData((obj) => ({...obj, node: {...obj.node, active: checked}}));
  }
  const isAlphaHitChange = (checked: boolean) => {
      setMyData((obj) => ({...obj, isAlphaHit: checked}));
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
  
    setDraggableFlag(isDraggable(e.target, 'exitGameBox'));
  };

  const onMyOk = () => {
    // if(!myData.button?.nRes_id) {
    //   message.error(text.popupText135);
    //   return false;
    // }
    console.log('----myData', myData);
    onOk(myData);
  }

  const preview = useMemo(() => {
    const layer = parentLayerOptions?.find((item: { value: string; }) => item.value === myData?.in_node_name);
    let myBoxStyle = {
      marginTop: `${-(myData.transform?.anchor?.y * myData.transform?.size?.height)}px`,
      marginLeft: `${-(myData.transform?.anchor?.x * myData.transform?.size?.width)}px`,
      top: `50%`,
      left: `50%`
    }

    if(layer) {
      const thatData = layer.data as AddLayerData | ScrollViewData;

      myBoxStyle.top = `${thatData.transform?.anchor?.y * 100}%`;
      myBoxStyle.left = `${thatData.transform?.anchor?.x * 100}%`;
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
      myClassName='exitGameBox'
      draggableFlag={draggableFlag}
      isEqualResize={true}
    >
    </DraggableOrResize>

    return dom
  }, [draggableFlag, myData, myImageItem.default?.url, parentLayerOptions])

  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.popupText162}
      width={1048}
      maskClosable={false}
    > 
      <Flex className={`${style.modalContent} ${style.flexContent}`}>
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
              <p className={style.subTitle}><span>{ text.popupText163 }</span></p>
              <Form.Item
                label={text.popupText26}
                required={true}
                rules={[{required: true, message: ''}]}
              >
                <Input value={myData.tab.name} onChange={nameChange} className={style.defaultInput} maxLength={20}></Input>
              </Form.Item>
              <Flex className={style.myFormItem}>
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
                    imgFlag={2}
                    setMyImageItemFlag={setMyImageItemFlag}
                    deleteImage={deleteImage}
                  >
                    {text.popupText291}
                  </MyUpload>
                </Flex>
              </Flex>
                <Flex className={style.myFormItem}>
                  <Flex>
                    <div className={style.label}>
                      {text.popupText46}：
                    </div>
                    <MyUpload
                      selectImg={selectImg}
                      imageItem={myImageItem.click}
                      imgFlag={3}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.popupText50}
                    </MyUpload>
                  </Flex>
                </Flex>
            </Form>
          </div>
        </div>
        <div className={style.right}>
          <Form>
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
                <AppInputNumber onChange={anchorPointXChange} step={0.1} precision={1} value={myData.transform.anchor.x} max={999} className={classNames(style.myInput, 'flex1')}></AppInputNumber>
                <AppInputNumber onChange={anchorPointYChange} step={0.1} precision={1} value={myData.transform.anchor.y} max={999} className={'flex1'}></AppInputNumber>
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
                value={myData.node.scale.x} 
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

    {isModalSetConditionFlag && <SetConditionModalByCode code={myData?.node?.active_condition?.condition_func || ''} partVarOptions={partVarOptions} onOk={(condition_func) => { setMyData((old)=>({...old,node:{...old.node,active_condition:{...old.node.active_condition,condition_func}}})); setIsModalSetConditionFlag(false) }} onCancel={() => { setIsModalSetConditionFlag(false) }} />}
    
    </>

  )
}
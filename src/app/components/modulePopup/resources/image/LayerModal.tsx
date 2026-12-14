'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Input, Select, Switch } from 'antd';
import type { InputNumberProps } from 'antd';
import React, { useContext, useState, useEffect, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { AddLayerProps, AddLayerData, EventItem } from '@/types/modalType';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import { layerDefaultData } from '@/common/defaultData';
import { createUuid, deepMerge, isNotEmptyObject } from '@/common/index';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import AppInputNumber from '@/app/components/appInputNumber';
import classNames from 'classnames';

export default function LayerModal(props: AddLayerProps<AddLayerData | { key: string; tab:{ name: string; } }>) {
  const { parentLayerOptions, textStyleOptions, previewList, data, open, onOk, onCancel } = props;
  const [myData, setMyData] = useState<AddLayerData>(layerDefaultData)
  const text = useContext(LanguageContext);
  // const [draggableFlag, setDraggableFlag] = useState(false);
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  const [myParentLayerOptions, setMyParentLayerOptions] = useState(parentLayerOptions.filter(item=>item.data?.myType !== 'ScrollView'));
  
  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      const thatData = data as AddLayerData;
      
      setMyData(deepMerge({...layerDefaultData}, thatData));
      setMyParentLayerOptions(parentLayerOptions.filter(item=>item.data?.myType !== 'ScrollView').filter((item: any) => item.value !== thatData.tab.name))
    } else {
      setMyData({
        ...layerDefaultData,
        tab: {
          ...layerDefaultData.tab,
          name: data.tab?.name || 'layer'
        },
        key: createUuid()
      })
    }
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
  }, [data, myData.key, myData.in_node_name, previewList]);

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj: AddLayerData) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const zIndexChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: AddLayerData) => ({...obj, node: {...obj.node, index: myValue}}));
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: AddLayerData) => ({ ...obj, node: {...obj.node, position: {x: myValue, y: obj.node.position.y}} }));
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: AddLayerData) => ({ ...obj, node: {...obj.node, position: {x: obj.node.position.x, y: myValue}} }));
  }
  const anchorPointXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: AddLayerData) => ({ ...obj, transform: {...obj.transform, anchor: {x: myValue, y: obj.transform.anchor.y}} }));
  }
  const anchorPointYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: AddLayerData) => ({ ...obj, transform: {...obj.transform, anchor: {x: obj.transform.anchor.x, y: myValue}} }));
  }
  const parentLayerChange = (value: string) => {
    console.log('---value', value);
    setMyData((obj: AddLayerData) => ({...obj, in_node_name: value}));
  }
  const switchChange = (value: boolean) => {
    setMyData((obj: AddLayerData) => ({ ...obj, node: {...obj.node, active: value} }));
  }
  const sizeWidthChange: InputNumberProps['onChange'] = (value) => {
    // setData((obj: AddLayerData) => ({...obj, size: {width: value, height: obj.size.height}}));
    console.log('---sizewidthchange', value);
    const myValue = value ? +value : 0;
    setMyData((obj: AddLayerData) => ({ ...obj, transform: {...obj.transform, size: {width: myValue, height: obj.transform.size.height}} }));
  }
  const sizeHeightChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    // setData((obj: AddLayerData) => ({...obj, size: {width: obj.size.width, height: value}}));
    setMyData((obj: AddLayerData) => ({ ...obj, transform: {...obj.transform, size: {width: obj.transform.size.width, height: myValue}} }));
  }

  // const focusEvent = (e: any) => {
  //   const isDraggable: any = (element: any, _className: string) => {
  //     if (element.className.indexOf(_className) > -1) {
  //       return true;
  //     }
  //     if (element.parentElement) {
  //       return isDraggable(element.parentElement, _className);
  //     }
  //     return false;
  //   };
  
  //   setDraggableFlag(isDraggable(e.target, 'layerBox'));
  // };

  const onMyOk = () => {
    if(!myData.tab.name) return false;
    onOk(myData);
  }

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.chartBtn7}
        width={1048}
        maskClosable={false}
      > 
        <Form>
          <Flex className={`${style.modalContent} ${style.flexContent} ${style.layerContent}`}>
            <div className={style.left}>
              <PreviewComponent 
                parentLayerOptions={parentLayerOptions} 
                textStyleOptions={textStyleOptions}
                previewList={myPreviewList}
                thatMyKey={thatMyKey}
              >
                <DraggableOrResize 
                    myBoxStyle={{
                      marginTop: `${-(myData.transform.anchor.y * myData.transform.size.height)}px`,
                      marginLeft: `${-(myData.transform.anchor.x * myData.transform.size.width)}px`,
                    }}
                    data={myData} 
                    setData={setMyData} 
                    myClassName='layerBox' 
                    draggableFlag={true}
                  >
                  </DraggableOrResize>
              </PreviewComponent>

              <div className={`${style.setUp} ${style.basicConfig}`}>
                <p className={style.subTitle}><span>{text.popupText4}</span></p>
                  <Flex>
                    <div className={style.setUpLeft}>
                      <Form.Item
                        label={text.popupText26}
                        required={true}
                        rules={[{required: true, message: ''}]}
                      >
                        <Input maxLength={20} value={myData.tab.name} onChange={nameChange}></Input>
                      </Form.Item>
                      <Form.Item label={text.location}>
                        <Flex>
                          <AppInputNumber max={99999} onChange={positionXChange} value={myData.node.position.x} className={classNames(style.myInput,'flex1')} maxLength={5} suffix="px"></AppInputNumber>
                          <AppInputNumber max={99999} onChange={positionYChange} value={myData.node.position.y} className={'flex1'} maxLength={5} suffix="px"></AppInputNumber>
                        </Flex>
                        <Flex className={style.groupTip}>
                          <div className={`${style.tip}`}>X</div>
                          <div className={`${style.tip}`}>Y</div>
                        </Flex>
                      </Form.Item>
                    </div>
                    <div className={style.setUpRight}>
                      <Form.Item label={text.popupText27}>
                        <AppInputNumber max={999999} onChange={zIndexChange} className={style.defaultInput} value={myData.node.index} maxLength={5}></AppInputNumber>
                      </Form.Item>
                      <Form.Item label={text.anchorPoint}>
                        <Flex>
                          <AppInputNumber precision={1} step={0.1} max={99999} onChange={anchorPointXChange} value={myData.transform.anchor.x} className={classNames(style.myInput,'flex1')} maxLength={5}></AppInputNumber>
                          <AppInputNumber precision={1} step={0.1} max={99999} onChange={anchorPointYChange} value={myData.transform.anchor.y} className={'flex1'} maxLength={5} ></AppInputNumber>
                        </Flex>
                        <Flex className={style.groupTip}>
                          <div className={`${style.tip}`}>X</div>
                          <div className={`${style.tip}`}>Y</div>
                        </Flex>
                      </Form.Item>
                    </div>
                  </Flex>
              </div>
            </div>
            <div className={style.right}>
              <div>
                <p className={style.subTitle}><span>{text.popupText6}</span></p>
                <Form.Item label={text.popupText28}>
                  <Select
                    value={myData.in_node_name === '' ? 'window' : myData.in_node_name}
                    onChange={parentLayerChange}
                    options={myParentLayerOptions}
                  />
                </Form.Item>
                <Form.Item label={text.popupText29}>
                  <Switch checked={myData.node.active} onChange={switchChange} />
                </Form.Item>
                <Form.Item label={text.popupText353}>
                  <Switch checked={myData.isBlockEvent} onChange={(isBlockEvent) => { setMyData(old => ({ ...old, isBlockEvent })) }} />
                </Form.Item>
              </div>
              <div className='relative'>
                <p className={style.subTitle}><span>{text.popupText30}</span></p>
                <Form.Item label={text.size}>
                  <Flex>
                    <AppInputNumber max={99999} onChange={sizeWidthChange} value={myData.transform.size.width} className={classNames(style.myInput,'flex1')} suffix="px"></AppInputNumber>
                    <AppInputNumber max={99999} onChange={sizeHeightChange} value={myData.transform.size.height} className={'flex1'} suffix="px"></AppInputNumber>
                  </Flex>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>{text.width}</div>
                    <div className={`${style.tip}`}>{text.height}</div>
                  </Flex>
                </Form.Item>
              </div>
            </div>
          </Flex>
        </Form>
      </Modal>
    </>
  )
}
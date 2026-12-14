'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Input, Select, Switch, Radio } from 'antd';
import type { InputNumberProps, RadioChangeEvent } from 'antd';
import React, { useContext, useState, useEffect, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { CreateChatData, CreateChatModalProps, EventItem } from '@/types/modalType';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import { CreateChatDefaultData } from '@/common/defaultData';
import { createUuid, deepMerge, isNotEmptyObject } from '@/common/index';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import AppInputNumber from '@/app/components/appInputNumber';

export default function CreateChatModal(props: CreateChatModalProps<CreateChatData | { key: string; tab:{ name: string; } }>) {
  const { parentLayerOptions, textStyleOptions, previewList, data, open, onOk, onCancel } = props;
  const [myData, setMyData] = useState<CreateChatData>(CreateChatDefaultData);
  const text = useContext(LanguageContext);
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  const [myParentLayerOptions, setMyParentLayerOptions] = useState(parentLayerOptions.filter(item=>item.data?.myType !== 'ScrollView'));
  
  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      const thatData = data as CreateChatData;
      
      setMyData(deepMerge({...CreateChatDefaultData}, thatData));
      setMyParentLayerOptions(parentLayerOptions.filter(item=>item.data?.myType !== 'ScrollView').filter((item: any) => item.value !== thatData.tab.name))
    } else {
      setMyData({
        ...CreateChatDefaultData,
        tab: {
          ...CreateChatDefaultData.tab,
          name: data.tab?.name || 'chat'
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
    setMyData((obj: CreateChatData) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const zIndexChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: CreateChatData) => ({...obj, node: {...obj.node, index: myValue}}));
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: CreateChatData) => ({ ...obj, node: {...obj.node, position: {x: myValue, y: obj.node.position.y}} }));
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: CreateChatData) => ({ ...obj, node: {...obj.node, position: {x: obj.node.position.x, y: myValue}} }));
  }
  const anchorPointXChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: CreateChatData) => ({ ...obj, transform: {...obj.transform, anchor: {x: myValue, y: obj.transform.anchor.y}} }));
  }
  const anchorPointYChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj: CreateChatData) => ({ ...obj, transform: {...obj.transform, anchor: {x: obj.transform.anchor.x, y: myValue}} }));
  }
  const parentLayerChange = (value: string) => {
    console.log('---value', value);
    setMyData((obj: CreateChatData) => ({...obj, in_node_name: value}));
  }
  const switchChange = (value: boolean) => {
    setMyData((obj: CreateChatData) => ({ ...obj, node: {...obj.node, active: value} }));
  }
  const sizeWidthChange: InputNumberProps['onChange'] = (value) => {
    // setData((obj: CreateChatData) => ({...obj, size: {width: value, height: obj.size.height}}));
    console.log('---sizewidthchange', value);
    const myValue = value ? +value : 0;
    setMyData((obj: CreateChatData) => ({ ...obj, transform: {...obj.transform, size: {width: myValue, height: obj.transform.size.height}} }));
  }
  const sizeHeightChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    // setData((obj: CreateChatData) => ({...obj, size: {width: obj.size.width, height: value}}));
    setMyData((obj: CreateChatData) => ({ ...obj, transform: {...obj.transform, size: {width: obj.transform.size.width, height: myValue}} }));
  }
  const sortChange = (e: RadioChangeEvent) => {
    setMyData(prev => ({
      ...prev,
      sort: e.target.value
    }))
  }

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
        <Form labelCol={{span: 7}}>
          <Flex className={`${style.modalContent} ${style.flexContent} ${style.createChatContent}`}>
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
                  myClassName='createChatBox' 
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
                        <AppInputNumber max={99999} onChange={positionXChange} value={myData.node.position.x} className={`${style.smallInput} ${style.myInput}`} maxLength={5} suffix="px"></AppInputNumber>
                        <AppInputNumber max={99999} onChange={positionYChange} value={myData.node.position.y} className={`${style.smallInput}`} maxLength={5} suffix="px"></AppInputNumber>
                        <Flex className={style.groupTip}>
                          <div className={`${style.tip}`}>X</div>
                          <div className={`${style.tip}`}>Y</div>
                        </Flex>
                      </Form.Item>
                      <Form.Item label={text.size}>
                        <AppInputNumber max={99999} onChange={sizeWidthChange} value={myData.transform.size.width} className={`${style.smallInput} ${style.myInput}`} suffix="px"></AppInputNumber>
                        <AppInputNumber max={99999} onChange={sizeHeightChange} value={myData.transform.size.height} className={`${style.smallInput}`} suffix="px"></AppInputNumber>
                        <Flex className={style.groupTip}>
                          <div className={`${style.tip}`}>{text.width}</div>
                          <div className={`${style.tip}`}>{text.height}</div>
                        </Flex>
                      </Form.Item>
                    </div>
                    <div className={style.setUpRight}>
                      <Form.Item label={''}></Form.Item>
                      <Form.Item label={text.anchorPoint}>
                        <AppInputNumber precision={1} step={0.1} max={99999} onChange={anchorPointXChange} value={myData.transform.anchor.x} maxLength={5} className={`${style.smallInput} ${style.myInput}`}></AppInputNumber>
                        <AppInputNumber precision={1} step={0.1} max={99999} onChange={anchorPointYChange} value={myData.transform.anchor.y} maxLength={5} className={`${style.smallInput}`}></AppInputNumber>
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
                    className={style.largeSelect}
                    value={myData.in_node_name === '' ? 'window' : myData.in_node_name}
                    onChange={parentLayerChange}
                    options={myParentLayerOptions}
                  />
                </Form.Item>
                <Form.Item label={text.popupText27}>
                  <AppInputNumber max={999999} onChange={zIndexChange} className={style.defaultInput} value={myData.node.index} maxLength={5}></AppInputNumber>
                </Form.Item>
                <Form.Item label={text.popupText29}>
                  <Switch checked={myData.node.active} onChange={switchChange} />
                </Form.Item>
                <Form.Item label={text.socializeText1}>
                  <Radio.Group onChange={sortChange} value={myData.sort}>
                    <Radio value={'ChatSortType.TopToBottom'}>{text.asc}</Radio>
                    <Radio value={'ChatSortType.BottomToTop'}>{text.desc}</Radio>
                  </Radio.Group>
                </Form.Item>
              </div>
            </div>
          </Flex>
        </Form>
      </Modal>
    </>
  )
}
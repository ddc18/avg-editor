'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Input, Select, Switch, Button, message } from 'antd';
import type { InputNumberProps } from 'antd';
import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { NumericalBarProps, NumericalBarData, ImgSelectProps, ScrollViewData, EventItem, AddLayerData } from '@/types/modalType';
import DraggableOrResize from '@/app/components/draggableOrResize/DraggableOrResize';
import { NumericalBarDefaultData, resourceDefaultData } from '@/common/defaultData';
import { isNotEmptyObject, initVarOrArr, createUuid, getResourcebyIds, deepMerge } from '@/common/index';
import { arrTypeArr } from '@/common/variable';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';
import SelectVarModal from '../../commonModal/SelectVarModal';
import SelectArrModal from '../../commonModal/SelectArrModal';
import PreviewComponent from '../../commonComponent/PreviewComponent';
import AppInputNumber from '@/app/components/appInputNumber';
import classNames from 'classnames';

export default function NumericalBarModal(props: NumericalBarProps<NumericalBarData | { tab: { name: string; }; key: string; }>) {
  const { partVarOptions, textStyleOptions, previewList, parentLayerOptions, data, open, onOk, onCancel } = props;
  const [myData, setMyData] = useState<NumericalBarData>(NumericalBarDefaultData)
  const text = useContext(LanguageContext);
  const [draggableFlag, setDraggableFlag] = useState(true);
  const [myImageItem, setMyImageItem] = useState(resourceDefaultData);
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [isModalSelectVarFlag, setIsModalSelectVarFlag] = useState(false);
  const [isModalSelectArrFlag, setIsModalSelectArrFlag] = useState(false);
  const [flag, setFlag] = useState(2);
  const [typeValue, setTypeValue] = useState({
    maxType: 3,
    minType: 3,
    currentType: 3
  });
  const [numericalType, setNumericalType] = useState('');
  const typeOptions = [
    { value: 1, label: text.dataBtn1},
    { value: 2, label: text.dataBtn2},
    { value: 3, label: text.popupText79},
  ];
  const [myPreviewList, setMyPreviewList] = useState(previewList);

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const initImage = useCallback(async (id: string) => {
    try {
      let imageRes = await getResourcebyIds([id])
      setMyImageItem(old=>imageRes[id] || old)
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      let thatData = data as NumericalBarData;

      if(!thatData.max_func && 'maxNum' in thatData) {
        thatData.max_func = thatData.maxNum || {obj: '', key: ''};
        delete thatData.maxNum;
      }
      if(!thatData.min_func && 'minNum' in thatData) {
        thatData.min_func = thatData.minNum || {obj: '', key: ''};
        delete thatData.minNum;
      }
      if(!thatData.num_func && 'num' in thatData) {
        thatData.num_func = thatData.num || {obj: '', key: ''};
        delete thatData.num;
      }
      setMyData(deepMerge({...NumericalBarDefaultData}, thatData));
      initImage(thatData.sprite?.res_id?.replace('$', ''));
      setTypeValue({
        maxType: !thatData.max_func?.obj ? 3 : arrTypeArr.includes(thatData.max_func?.obj.split('.')[1]) ? 2 : 1,
        minType: !thatData.min_func?.obj ? 3 : arrTypeArr.includes(thatData.min_func?.obj.split('.')[1]) ? 2 : 1,
        currentType: !thatData.num_func?.obj ? 3 : arrTypeArr.includes(thatData.num_func.obj.split('.')[1]) ? 2 : 1,
      })
    } else {
      setMyImageItem(resourceDefaultData);
      setMyData({
        ...NumericalBarDefaultData,
        key: createUuid(),
        tab: {
          ...NumericalBarDefaultData.tab,
          name: data.tab?.name || 'percentage'
        }
      });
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
  }, [data, myData.key, myData.in_node_name, previewList]);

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
  }, [myData.transform.size, myImageItem])

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj) => ({...obj, tab: {...obj.tab, name: e.target.value}}));
  }
  const zIndexChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;
    setMyData((obj) => ({...obj, node: {...obj.node, index: myValue}}));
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
  const parentLayerChange = (value: string) => {
    console.log('---value', value);
    setMyData((obj) => ({...obj, in_node_name: value}));
  }
  const switchChange = (value: boolean) => {
    setMyData((obj) => ({ ...obj, node: {...obj.node, active: value} }));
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
          width: Math.ceil(myImageItem.width * myValue / 100),
          height: Math.ceil(myImageItem.height * myValue / 100),
        }
      }
    }));
  }
  const typeChange = (value: number, flag: string) => {
    switch (flag) {
      case 'max':
        setTypeValue(obj => ({
          ...obj,
          maxType: value
        }));
        setMyData(obj => ({
          ...obj,
          max_func: {
            obj: '',
            key: ''
          }
        }))
        break;
      case 'min':
        setTypeValue(obj => ({
          ...obj,
          minType: value
        }));
        setMyData(obj => ({
          ...obj,
          min_func: {
            obj: '',
            key: ''
          }
        }))
        break;
      case 'current':
        setTypeValue(obj => ({
          ...obj,
          currentType: value
        }));
        setMyData(obj => ({
          ...obj,
          num_func: {
            obj: '',
            key: ''
          }
        }))
        break;  
    }
  }
  const inputValueChange = (e: any, flag: string) => {
    const myValue = e ? +e : 0;

    switch (flag) {
      case 'max':
        setMyData(obj => ({
          ...obj,
          max_func: {
            obj: '',
            key: myValue
          }
        }))
        break;
      case 'min':
        setMyData(obj => ({
          ...obj,
          min_func: {
            obj: '',
            key: myValue
          }
        }))
        break;
      case 'current':
        setMyData(obj => ({
          ...obj,
          num_func: {
            obj: '',
            key: myValue
          }
        }))
        break;
    }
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
    console.log('----data', data);
    setIsModalUITemplateFlag(false);
    setMyImageItem(data);
    setMyData((obj) => ({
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
        res_id: `$${data.id}`
      }
    }));
  }

  const showSelect = (flag: string) => {
    setNumericalType(flag);
    switch (flag) {
      case 'max':
        {
          if(typeValue.maxType === 1) showSelectVar();
          else showSelectArr();
        }
        break;
      case 'min':
          {
            if(typeValue.minType === 1) showSelectVar();
            else showSelectArr();
          }
          break;
      case 'current':
        {
          if(typeValue.currentType === 1) showSelectVar();
          else showSelectArr();
        }
        break;
    }
  }
  const showSelectVar = () => {
    setIsModalSelectVarFlag(true);
  }
  const handleSelectVarOk = () => {
    setIsModalSelectVarFlag(false);
  }
  const handleSelectVarCancel = () => {
    setIsModalSelectVarFlag(false);
  }
  const showSelectArr = () => {
    setIsModalSelectArrFlag(true);
  }
  const handleSelectArrOk = () => {
    setIsModalSelectArrFlag(false);
  }
  const handleSelectArrCancel = () => {
    setIsModalSelectArrFlag(false);
  }
  const selectVarItem = (params: {varTypeName: any;valueType: number, typeGroup: string, typeKey: string}) => {
    console.log('-------selectVarItem', params);
    switch (numericalType) {
      case 'max':
        {
          const objStr: any = initVarOrArr({
            noTypeKey: true,
            type: typeValue.maxType,
            typeGroup: params.typeGroup,
            typeKey: params.typeKey,
            varTypeName: params.varTypeName
          })
          setMyData(obj => ({
            ...obj,
            max_func: {
              obj: objStr,
              key: params.typeKey
            }
          }))
        }
        break;
      case 'min':
        {
          const objStr: any = initVarOrArr({
            noTypeKey: true,
            type: typeValue.minType,
            typeGroup: params.typeGroup,
            typeKey: params.typeKey,
            varTypeName: params.varTypeName
          })
          setMyData(obj => ({
            ...obj,
            min_func: {
              obj: objStr,
              key: params.typeKey
            }
          }))
        }
        break;
      case 'current':
        {
          const objStr: any = initVarOrArr({
            noTypeKey: true,
            type: typeValue.currentType,
            typeGroup: params.typeGroup,
            typeKey: params.typeKey,
            varTypeName: params.varTypeName
          })
          setMyData(obj => ({
            ...obj,
            num_func: {
              obj: objStr,
              key: params.typeKey
            }
          }))
        }
        break;
    }

    setIsModalSelectVarFlag(false);
  }
  const selectArrItem = (params: { varTypeName: any; typeGroup: any; typeKey: any; }) => {
    console.log('-----selectArrItem', params);
    switch (numericalType) {
      case 'max':
        {
          const objStr: any = initVarOrArr({
            noTypeKey: true,
            type: typeValue.maxType,
            typeGroup: params.typeGroup,
            typeKey: params.typeKey,
            varTypeName: params.varTypeName
          })
          setMyData(obj => ({
            ...obj,
            max_func: {
              obj: objStr,
              key: params.typeKey
            }
          }))
        }
        break;
      case 'min':
        {
          const objStr: any = initVarOrArr({
            noTypeKey: true,
            type: typeValue.minType,
            typeGroup: params.typeGroup,
            typeKey: params.typeKey,
            varTypeName: params.varTypeName
          })
          setMyData(obj => ({
            ...obj,
            min_func: {
              obj: objStr,
              key: params.typeKey
            }
          }))
        }
        break;
      case 'current':
        {
          const objStr: any = initVarOrArr({
            noTypeKey: true,
            type: typeValue.currentType,
            typeGroup: params.typeGroup,
            typeKey: params.typeKey,
            varTypeName: params.varTypeName
          })
          setMyData(obj => ({
            ...obj,
            num_func: {
              obj: objStr,
              key: params.typeKey
            }
          }))
        }
        break;
    }

    setIsModalSelectArrFlag(false);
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
  
    setDraggableFlag(isDraggable(e.target, 'numericalBarBox'));
  };
  const onMyOk = () => {
    if(!myData.sprite.res_id) {
      message.error(text.popupText135)
      return false;
    }
    
    onOk(myData);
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
    const transform = myData?.node?.rotation?.z ? `rotate(${myData.node.rotation.z}deg)`:''
    const dom = <DraggableOrResize
      myBoxStyle={myBoxStyle}
      myStyle={{
        backgroundImage: `url('${myImageItem?.url}')`,
        backgroundSize: `cover`,
        transform
      }}
      data={myData}
      setData={setMyData}
      myClassName='numericalBarBox'
      draggableFlag={draggableFlag}
      isEqualResize={true}
    >
    </DraggableOrResize>

    return dom
  }, [myData, draggableFlag, parentLayerOptions, myImageItem])

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.common2Btn5}
        width={1048}
        maskClosable={false}
      > 
        <Form>
          <Flex className={`${style.modalContent} ${style.flexContent} ${style.NumericalBarContent}`}>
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
                      <Form.Item label={text.codeText3}>
                        <AppInputNumber 
                          max={99999}
                          className={style.defaultInput} 
                          value={myData.node.scale.x} 
                          onChange={scaleChange}
                          onBlur={scaleBlur}
                        >
                        </AppInputNumber>
                      </Form.Item>
                    </div>
                    <div className={style.setUpRight}>
                      <Form.Item label={text.imageBtn1}>
                        <Flex>
                          <Button className={style.selectImage} onClick={showUITemplateModal}>{ text.UIDemoBtn4 }</Button>
                          <p className={`${style.imageName} ellipsis`}>{ myImageItem.name || text.popupText62}</p>
                        </Flex>
                      </Form.Item>
                      <Form.Item label={text.anchorPoint}>
                        <Flex>
                          <AppInputNumber max={99999} step={0.1} precision={1} onChange={anchorPointXChange} value={myData.transform.anchor.x} maxLength={5} className={classNames(style.myInput,'flex1')}></AppInputNumber>
                          <AppInputNumber max={99999} step={0.1} precision={1} onChange={anchorPointYChange} value={myData.transform.anchor.y} maxLength={5} className={'flex1'}></AppInputNumber>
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
                <p className={style.subTitle}><span>{text.popupText4}</span></p>
                <Form.Item label={text.popupText27}>
                  <AppInputNumber max={999999} onChange={zIndexChange} className={'w100p'} value={myData.node.index} maxLength={5}></AppInputNumber>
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
                  <Switch checked={myData.node.active} onChange={switchChange} />
                </Form.Item>
                <p className={style.subTitle}><span>{text.numericalValue}</span></p>
                <Form.Item label={text.popupText174}>
                  <Flex>
                    <Select value={typeValue.maxType} onChange={(value) => {typeChange(value, 'max')}} options={typeOptions} className={style.smallSelect}></Select>
                    {
                      typeValue.maxType === 3
                      ? <AppInputNumber value={myData.max_func?.key} onChange={(e) => {inputValueChange(e, 'max')}} className={style.defaultInput} />
                      : <Button onClick={() => {showSelect('max')}} className={`${style.myBtn} ellipsis`}>{ (myData.max_func?.key || myData.max_func?.key === 0) ? myData.max_func?.key : text.popupText62}</Button>
                    }
                  </Flex>
                </Form.Item>
                <Form.Item label={text.popupText175}>
                  <Flex>
                    <Select value={typeValue.minType} onChange={(value) => {typeChange(value, 'min')}} options={typeOptions} className={style.smallSelect}></Select>
                    {
                      typeValue.minType === 3
                      ? <AppInputNumber value={myData.min_func?.key} onChange={(e) => {inputValueChange(e, 'min')}} className={style.defaultInput} />
                      : <Button onClick={() => {showSelect('min')}} className={`${style.myBtn} ellipsis`}>{ (myData.min_func?.key || myData.min_func?.key === 0) ? myData.min_func?.key : text.popupText62}</Button>
                    }
                  </Flex>
                </Form.Item>
                <Form.Item label={text.popupText176}>
                  <Flex>
                    <Select value={typeValue.currentType} onChange={(value) => {typeChange(value, 'current')}} options={typeOptions} className={style.smallSelect}></Select>
                    {
                      typeValue.currentType === 3
                      ? <AppInputNumber value={myData.num_func?.key} onChange={(e) => {inputValueChange(e, 'current')}} className={style.defaultInput} />
                      : <Button onClick={() => {showSelect('current')}} className={`${style.myBtn} ellipsis`}>{ (myData.num_func?.key || myData.num_func?.key === 0 ) ? myData.num_func?.key : text.popupText62}</Button>
                    }
                  </Flex>
                </Form.Item>
              </div>
            </div>
          </Flex>
        </Form>
      </Modal>

      {isModalUITemplateFlag && <UITemplateModal setFlag={setFlag} selectImg={selectImg} flag={flag} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
      {isModalSelectVarFlag && <SelectVarModal partVarOptions={partVarOptions} selectVar={selectVarItem} open={isModalSelectVarFlag} onOk={handleSelectVarOk} onCancel={handleSelectVarCancel} />}
      {isModalSelectArrFlag && <SelectArrModal selectArr={selectArrItem} open={isModalSelectArrFlag} onOk={handleSelectArrOk} onCancel={handleSelectArrCancel} />}
    </>
  )
}
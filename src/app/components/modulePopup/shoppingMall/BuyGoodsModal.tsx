'use client'

import style from '../page.module.scss';
import { Modal, Form, Flex, Input, Select, Switch, Button, message, } from 'antd';
import type {
  InputNumberProps
} from 'antd';
import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { BuyGoodsData, BuyGoodsProps, ImgSelectProps, ScrollViewData, AddLayerData, EventItem } from '../../../../types/modalType';
import { BuyGoodsDefaultData, resourceDefaultData } from '@/common/defaultData';
import { isNotEmptyObject, getURLParams, createUuid, getResourcebyIds, } from '@/common';
import DraggableOrResize from '../../draggableOrResize/DraggableOrResize';
import BindGoodsModal from '../commonModal/BindGoodsModal';
import { request } from '@/common/request/index';
import PreviewComponent from '../commonComponent/PreviewComponent';
import { merge } from 'lodash';
import AppInputNumber from '../../appInputNumber';
import SetConditionModalByCode from '../../setConditionModalByCode';
import { CloseCircleOutlined } from '@ant-design/icons';
import MyUpload from '@/app/components/myUpload';
import classNames from 'classnames';

const gameId = getURLParams().game_id;

export default function BuyGoodsModal(props: BuyGoodsProps<BuyGoodsData | { tab: { name: string; }; key: string; }>) {
  const { data, parentLayerOptions, textStyleOptions, previewList, open, onOk, onCancel ,partVarOptions} = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<BuyGoodsData>(BuyGoodsDefaultData);
  // const [draggableFlag, setDraggableFlag] = useState(false);
  const [myImageItem, setMyImageItem] = useState({
    default: resourceDefaultData,
    click: resourceDefaultData,
    purchased: resourceDefaultData,
    hover: resourceDefaultData,
  });
  const [isModalBindGoodsFlag, setIsModalBindGoodsFlag] = useState(false);
  const [selectGood, setSelectGood] = useState({
    name: '',
    id: ''
  });
  const [myImageItemFlag, setMyImageItemFlag] = useState<number | string>(1);
  const [goodsList, setGoodsList] = useState([]);
  const [myPreviewList, setMyPreviewList] = useState(previewList);
  // const goodsListStr = useAppSelector((state:RootState) => state.home.goodsList);
  // const dispatch = useAppDispatch();

  const thatMyKey = useMemo(() => {
    return myData.key
  }, [myData.key]);
  const getList = useCallback(async() => {
    try {
      const res = await request({
        url: "/commodity/queryList",
        method: 'get',
        params: {
          gameId,
          type: 0
        }
      })

      // dispatch(updateGoodsList(res.data));
      return res.data;
    } catch (error) {
      message.error(text.message3)
    }
  }, [text.message3]);
  
  const initImage = useCallback(async (idList: string[]) => {
    try {
      let imageRes = await getResourcebyIds(idList)
      setMyImageItem(old => ({
        default: imageRes[idList[0]] || old.default,
        click: imageRes[idList[1]] || old.click,
        purchased: imageRes[idList[2]] || old.purchased,
        hover: imageRes[idList[3]] || old.hover,
      }))
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3]);

  useEffect(() => {
    async function init() {
      // let list = [];
      // if(!goodsListStr) {
      //   const listStr = await getList();
      //   list = JSON.parse(listStr);
      // } else {
      //   list = JSON.parse(goodsListStr);
      // }
      console.log('----BuyGoodsModal 初始化')
      const listStr = await getList();
      
      let list = listStr ? JSON.parse(listStr) : [];

      list = list.map((item: any, index: number) => {
        return {
          order: index + 1,
          key: item.id,
          ...item
        }
      });
      setGoodsList(list);

      console.log('-----data 变化', data);
      if(data && isNotEmptyObject(data) && data.key) {
        let thatData = data as BuyGoodsData;

        let imgArr = [
          thatData?.button?.nRes_id?.replace('$', ''),
          thatData?.button?.pRes_id?.replace('$', ''),
          thatData?.button?.dRes_id?.replace('$', ''),
          thatData?.button?.hRes_id?.replace('$', ''),
        ];
        initImage(imgArr);
        // setMyData({...BuyGoodsDefaultData,...thatData,node:{...BuyGoodsDefaultData.node,...thatData?.node}})
        // setMyData(deepMerge({...BuyGoodsDefaultData}, thatData));
        const nData = merge(JSON.parse(JSON.stringify(BuyGoodsDefaultData)), JSON.parse(JSON.stringify(thatData))) 

        //旧数据兼容
        const condition_func= (() => {
          let code = typeof thatData?.node?.active_condition?.condition_func === 'string' ? thatData?.node?.active_condition?.condition_func : '';
          if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition_func?.code === 'string' ? (thatData as any).node?.active_condition?.condition_func?.code : ''; }
          if (!code) { code = typeof (thatData as any)?.node?.active_condition?.condition === 'string' ? (thatData as any).node?.active_condition?.condition : ''; }
          return code
        })()
  
        setMyData({...nData, node:{...nData?.node,active_condition:{...nData?.node?.active_condition,condition_func}}});
        setSelectGood(list.find((item: { id: string; }) => item.id === thatData.productId))
      } else {
        setMyData({
          ...BuyGoodsDefaultData, 
          tab: {
            ...BuyGoodsDefaultData.tab,
            name: data.tab?.name || 'buyButton'
          },
          key: createUuid()
        })
      }
    }

    init();
  }, [data, getList, initImage]);

  const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);

  const showSetConditionModal = () => {
    setIsModalSetConditionFlag(true);
  };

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

  const parentLayerChange = (value: string) => {
    console.log('---value', value);
    setMyData((obj) => ({...obj, in_node_name: value}));
  }
  const switchChange = (value: boolean) => {
    setMyData((obj) => ({ ...obj, node: {...obj.node, active: value} }));
  }
  const isAlphaHitChange = (checked: boolean) => {
    setMyData((obj) => ({...obj, isAlphaHit: checked}));
  }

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
          setMyData((obj) => ({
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
      case 3:
        {
          console.log('------已购');
          updateMyImageItem('purchased', data);
          setMyData((obj) => ({
            ...obj,
            button: {
              ...obj.button,
              dRes_id: `$${data.id}`,
              dName: flag === 9 ? data.name : ''
            }
          }));
        }
        break;
      case 4:
        {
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
          setMyData((obj) => ({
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
      case 3:
        {
          console.log('------已购');
          updateMyImageItem('purchased', { ...resourceDefaultData });
          setMyData((obj) => ({
            ...obj,
            button: {
              ...obj.button,
              dRes_id: ''
            }
          }));
        }
        break;
      case 4:
        {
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
    }
  }

  // 绑定商品
  const showBindGoodsModal = () => {
    setIsModalBindGoodsFlag(true);
  }
  const handleBindGoodsOk = () => {
    if(!selectGood.id) return false;

    setMyData(obj => ({
      ...obj,
      productId: selectGood.id
    }))
    setIsModalBindGoodsFlag(false);
  };
  const handleBindGoodsCancel = () => {
    setIsModalBindGoodsFlag(false);
  };

  const onMyOk = () => {
    if(!myData.productId) {
      message.error(text.message28)
      return false;
    }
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

      myBoxStyle.top = `${thatData.transform.anchor.y * 100}%`;
      myBoxStyle.left = `${thatData.transform.anchor.x * 100}%`;
    }
    const transform = myData?.node?.rotation?.z ? `rotate(${myData.node.rotation.z}deg)` : ''

    const dom = <DraggableOrResize
      myBoxStyle={myBoxStyle}
      myStyle={{
        backgroundImage: `url('${myImageItem.default?.url}')`,
        backgroundSize: `cover`,
        transform,
      }}
      data={myData}
      setData={setMyData}
      myClassName='buyGoodsBox'
      draggableFlag={true}
      isEqualResize={true}
    >
    </DraggableOrResize>

    return dom
  }, [myData, myImageItem.default?.url, parentLayerOptions])

  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.popupText178}
      width={1048}
      maskClosable={false}
    > 
      <Form>
          <Flex className={`${style.modalContent} ${style.flexContent} ${style.buyGoodsContent}`}>
            <div className={style.left}>
              <PreviewComponent 
                parentLayerOptions={parentLayerOptions} 
                textStyleOptions={textStyleOptions}
                previewList={myPreviewList}
                thatMyKey={thatMyKey}
              >
                {preview}
              </PreviewComponent>
              
              <div className={`${style.setUp} ${style.basicConfig}`}>
                <p className={style.subTitle}><span>{text.popupText163}</span></p>
                <Flex>
                  <div className={style.setUpLeft}>
                    <Form.Item
                      label={text.popupText26}
                      required={true}
                      rules={[{required: true, message: ''}]}
                    >
                      <Input maxLength={20} value={myData.tab.name} onChange={nameChange}></Input>
                    </Form.Item>
                  </div>
                  <div className='flexChild'></div>
                </Flex>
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
                      imgFlag={4}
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
                      imgFlag={2}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.popupText50}
                    </MyUpload>
                  </Flex>
                  <Flex>
                    <div className={style.label}>
                      {text.popupText192}： 
                    </div>
                    <MyUpload
                      selectImg={selectImg}
                      imageItem={myImageItem.purchased}
                      imgFlag={3}
                      setMyImageItemFlag={setMyImageItemFlag}
                      deleteImage={deleteImage}
                    >
                      {text.popupText192}
                    </MyUpload>
                  </Flex>
                </Flex>
              </div>
            </div>
            <div className={style.right}>
              <Form.Item label={text.popupText154}>
                <Flex>
                  <Button onClick={showBindGoodsModal} type='link'>{ selectGood?.name ? text.modify : text.click + text.popupText154 }</Button>
                  <p className={`ellipsis ${style.goodName}`}>{ selectGood?.name }</p>
                </Flex>
              </Form.Item>
              <div>
                <p className={style.subTitle}><span>{text.popupText4}</span></p>
                <Form.Item label={text.location}>
                  <Flex>
                    <AppInputNumber max={99999} onChange={positionXChange} value={myData.node.position.x} className={classNames(style.myInput, 'flex1')} maxLength={5} suffix="px"></AppInputNumber>
                    <AppInputNumber max={99999} onChange={positionYChange} value={myData.node.position.y} className={'flex1'} maxLength={5} suffix="px"></AppInputNumber>
                  </Flex>
                  <Flex className={style.groupTip}>
                    <div className={`${style.tip}`}>X</div>
                    <div className={`${style.tip}`}>Y</div>
                  </Flex>
                </Form.Item>
                <Form.Item label={text.anchorPoint}>
                  <Flex>
                    <AppInputNumber step={0.1} precision={1} max={99999} onChange={anchorPointXChange} value={myData.transform.anchor.x} maxLength={5} className={classNames(style.myInput, 'flex1')}></AppInputNumber>
                    <AppInputNumber step={0.1} precision={1} max={99999} onChange={anchorPointYChange} value={myData.transform.anchor.y} maxLength={5} className={'flex1'}></AppInputNumber>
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
                <Form.Item label={text.popupText372}>
                  <Switch checked={myData.isAlphaHit} onChange={isAlphaHitChange} />
                </Form.Item>
                {/* 出现条件 */}
                <p className={style.subTitle}><span>{text.popupText181}</span></p>
                <div style={{ position: 'relative' }}>
                  <Button block onClick={showSetConditionModal} className={`${style.myBtn} ellipsis`}>{myData?.node?.active_condition?.condition_func || <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                  {myData?.node?.active_condition?.condition_func && <Button type="link" style={{ position: 'absolute', right: 0 }} onClick={() => { setMyData((old) => ({ ...old, node: { ...old.node, active_condition: { ...old.node.active_condition, condition_func: '' } } })) }}><CloseCircleOutlined /></Button>}
                </div>
              </div>
            </div>
          </Flex>
        </Form>
    </Modal>
    
    {isModalBindGoodsFlag && <BindGoodsModal goodsList={goodsList} setSelectGood={setSelectGood} open={isModalBindGoodsFlag} onOk={handleBindGoodsOk} onCancel={handleBindGoodsCancel} />}
    {isModalSetConditionFlag && <SetConditionModalByCode code={myData?.node?.active_condition?.condition_func || ''} partVarOptions={partVarOptions} onOk={(condition_func) => { setMyData((old)=>({...old,node:{...old.node,active_condition:{...old.node.active_condition,condition_func}}})); setIsModalSetConditionFlag(false) }} onCancel={() => { setIsModalSetConditionFlag(false) }} />}

    </>

  )
}
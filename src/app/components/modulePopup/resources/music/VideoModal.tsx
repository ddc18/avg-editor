'use client'

import style from '../../page.module.scss';
import { Modal, Flex, Form, Slider, Button, message, Switch, Input, Select } from 'antd';
import type { InputNumberProps } from 'antd';
import { ExclamationCircleOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import React, { useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { VideoData, VideoProps, ImgSelectProps } from '@/types/modalType';
import { resourceDefaultData, videoDefaultData } from '@/common/defaultData';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';
import { isNotEmptyObject, formatTime, createUuid, getResourcebyIds, myClone } from '@/common';
import AppInputNumber from '@/app/components/appInputNumber';
import { merge } from 'lodash';
import type { RootState } from "@/lib/store";
import { useAppSelector, useAppDispatch } from "@/lib/hooks";
import { updateQuickCreate } from '@/lib/features/home/homeSlice';

export default function VideoModal(props: VideoProps<VideoData | {key: string; name: string;}>) {
  const { data, open, onOk, onCancel, parentLayerOptions, functionOptions, addFunction } = props;
  const text = useContext(LanguageContext);
  const home = useAppSelector((state:RootState) => state.home);
  const dispatch = useAppDispatch();
  const [myData, setMyData] = useState(videoDefaultData)
  const [myResourceItem, setMyResourceItem] = useState(resourceDefaultData);
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [listenSelectOpen, setListenSelectOpen] = useState(-1);
  const [quickCreateIndex, setQuickCreateIndex] = useState(-1);
  const options = [
    { value: 0, label: text.popupText172 },
    { value: 1, label: text.popupText226 },
    { value: 2, label: text.videoText1 }
  ];
  const labelRender = useCallback((props: any) => <Flex style={{ width: '100%' }} align="center" justify="center">{props.value ? (props.value === props.key ? props.label : <span title={props.value}>{ props.value }</span>) : <span style={{ opacity: 0.4 }}>{text.not}</span>}</Flex>, [text.not]);

  const durationText = useMemo(() => {
    return formatTime(myResourceItem.size);
  }, [myResourceItem.size]);
  const initImage = useCallback(async (ids: string[]) => {
    try {
      let imageRes = await getResourcebyIds(ids)
      imageRes[ids[0]] && setAudio(imageRes[ids[0]])
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }, [text.message3])

  useEffect(() => {
    console.log('-----data 变化', data);
    if(data && isNotEmptyObject(data) && data.key) {
      const thatData = data as VideoData;
      
      initImage([thatData?.res_id?.replace('$', '')]);
      const newData: VideoData = merge(myClone(videoDefaultData), myClone(thatData));

      setMyData(newData);
    } else {
      setMyData({
        ...videoDefaultData,
        name: data?.name || 'video',
        key: createUuid()
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const setAudio = (data: ImgSelectProps) => {
    const audio = new Audio(data.url);

    // 当音频元数据加载完成后，获取音频时长
    audio.addEventListener('loadedmetadata', () => {
      const duration = +(audio.duration.toFixed(0));

      setMyResourceItem({
        ...data,
        size: duration
      })
    });
  }

  const nameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMyData((obj) => ({...obj, name: e.target.value }));
  }
  const volumeChange = (value: number) => {
    setMyData(obj => ({
      ...obj, 
      volume: value
    }))
  }
  const volumeInputChange: InputNumberProps['onChange'] = (value) => {
    const myValue = value ? +value : 0;

    setMyData(obj => ({
      ...obj,
      volume: myValue
    }))
  }
  const canskipChange = (value: number) => {
    console.log('----value', value);
    setMyData(obj => ({ ...obj, canskip: value }));
  }
  const addEvent = () => {
    setMyData(obj => ({
      ...obj,
      frame_events: [
        ...obj.frame_events,
        {
          eventName: '',
          time: 0,
          event: ''
        }
      ]
    }))
  }
  const deleteEvent = (index: number) => {
    setMyData(obj => ({
      ...obj,
      frame_events: obj.frame_events.filter((_, i) => i !== index)
    }))
  }
  const dropDownClick = (index: number) => {
    addFunction(); 
    setQuickCreateIndex(index); 
    setListenSelectOpen(-1)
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
    setMyData(obj => ({
      ...obj,
      res_id: `$${data.id}`
    }))
    setAudio(data);
  }
  
  const setNameChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    setMyData(obj => ({
      ...obj,
      frame_events: obj.frame_events.map((item, i) => ({
        ...item, 
        eventName: i === index ? e.target.value : item.eventName
      }))
    }))
  }
  const setTimeChange = (value: number, index: number) => {
    setMyData(obj => ({
      ...obj,
      frame_events: obj.frame_events.map((item, i) => ({
        ...item, 
        time: i === index ? value : item.time
      }))
    }))
  }
  
  const setClickChange = (value: string, index: number) => {
    console.log('----value', value);
    setMyData(obj => ({
      ...obj,
      frame_events: obj.frame_events.map((item, i) => ({
        ...item,
        event: i === index ? value : item.event
      }))
    }))
  }

  const onMyOk = () => {
    if(!myData.name) {
      message.error(text.message16)
      return false;
    }
    if(!myData.res_id) {
      message.error(text.popupText135)
      return false;
    }

    onOk({
      ...myData
    });
  }

  useEffect(() => {
    console.log('--------监听functionOptions', functionOptions, '-----quick name: ', home.quickCreate);
    if(home.quickCreate) {
      setMyData(obj => ({
        ...obj,
        frame_events: obj.frame_events.map((item, index) => ({
          ...item,
          event: quickCreateIndex === index ? home.quickCreate : item.event
        }))
      }));
      dispatch(updateQuickCreate(''));
    }
  }, [dispatch, functionOptions, home.quickCreate, quickCreateIndex]);
  
  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.video}
      width={680}
      maskClosable={false}
    > 
      <div className={`${style.modalContent} ${style.globalMusicContent}`}>
        <Flex gap='large'>
          <Form className='flexChild'>
            <p className={style.subTitle}><span>{ text.popupText4 }</span></p>
            <Form.Item
              label={text.popupText26}
              required={true}
              rules={[{required: true, message: ''}]}
            >
              <Input value={myData.name} onChange={nameChange} className={style.defaultInput} maxLength={20}></Input>
            </Form.Item>
            <Form.Item label={text.video} required={true}>
              <Flex>
                <Button onClick={showUITemplateModal}>{ text.UIDemoBtn4 }</Button>
                <p className={`ellipsis ${style.resourceName}`}>{ myResourceItem.name }</p>
              </Flex>
            </Form.Item>
            <Form.Item label={text.duration}>
              { durationText }
            </Form.Item>
            <Form.Item label={text.popupText152}>
              <Switch checked={myData.loop} onChange={(loop=>setMyData(obj => ({...obj,loop})))}/>
            </Form.Item>
            
            <p className={style.subTitle}><span>{ text.popupText201 }</span></p>
            <Form.Item label={text.volume}>  
              <Flex gap='middle'>
                <Slider
                  value={myData.volume}
                  onChange={volumeChange}
                  min={0}
                  max={100}
                  className={`flexChild`}
                />
                <AppInputNumber value={myData.volume} onChange={volumeInputChange} className={`flexChild`} min={0} max={100}></AppInputNumber>
              </Flex>
            </Form.Item>
            <Form.Item
              label={text.popupText28}
            >
              <Select value={myData.in_node_name} options={parentLayerOptions} onChange={(in_node_name)=> setMyData(obj => ({...obj,in_node_name}))}/>
            </Form.Item>
            <Form.Item
              label={text.popupText27}
            >
              <AppInputNumber min={0} precision={0} value={myData.index} onChange={(index)=> typeof index === 'number' && setMyData(obj => ({...obj,index}))}/>
            </Form.Item>
            <Form.Item label={text.popupText203}>
              <Select value={myData.canskip} options={options} onChange={canskipChange}></Select>
              {/* <Switch checked={myData.canskip} onChange={canskipChange}></Switch> */}
            </Form.Item>
            {/* 结束前是否阻断流程 */}
            <Form.Item label={text.popupText352}>
              <Switch checked={myData?.myIsAwait} onChange={(myIsAwait)=>{setMyData(old=>({...old,myIsAwait}))}}></Switch>
            </Form.Item>
          </Form>
          <div className={`flexChild ${style.eventBox}`}>
            <p className={style.infoText}>
              <ExclamationCircleOutlined />
              { text.popupText395 }
            </p>
            <Button onClick={addEvent} type='primary' className={style.addBtn}>
              { text.popupText396 }
            </Button>
            <div className={style.eventList}>
              {
                myData.frame_events.map((item, index) => (
                  <Flex className={style.eventItem} key={index} gap='middle'>
                    <Form className={style.left} labelCol={{ span: 6 }}>
                      <Form.Item label={text.popupText398}>
                        <Input onChange={(e) => setNameChange(e, index)} value={item.eventName}></Input>
                      </Form.Item>
                      <Form.Item label={text.popupText399}>
                        <AppInputNumber onChange={(value) => setTimeChange(value, index)} value={item.time} className={style.timeInput} suffix='s' max={1000000}></AppInputNumber>
                      </Form.Item>
                      <Form.Item label={text.popupText397}>
                        <Select 
                          open={listenSelectOpen === index} 
                          value={item.event}
                          onChange={(e) => setClickChange(e, index)}
                          labelRender={labelRender} 
                          className={style.eventSelect}
                          onDropdownVisibleChange={(open) => setListenSelectOpen(open ? index : -1)} 
                          options={functionOptions} 
                          dropdownRender={(menu) => <>
                            {menu}<Button block type="primary" onClick={() => dropDownClick(index)}><PlusOutlined />{text.popupText121}</Button>
                          </>} 
                        />
                      </Form.Item>
                    </Form>
                    <div>
                      <DeleteOutlined onClick={() => deleteEvent(index)} className={style.deleteIcon} />
                    </div>
                  </Flex>
                ))
              }
            </div>
          </div>
        </Flex>
      </div>

      {isModalUITemplateFlag && <UITemplateModal selectImg={selectImg} flag={6} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
    </Modal>
    </>

  )
}
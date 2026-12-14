'use client'

// import style from './page.module.scss';
import { Col, Flex, Form, Modal, Row, Select, Slider, Space, Switch } from 'antd';
import { useContext, useEffect, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import style from '@/app/components/modulePopup/page.module.scss';
import type { ShakeScreenData, VideoProps } from '@/types/modalType';
import { shakeDefaultData } from '@/common/defaultData';
import { createUuid, isNotEmptyObject } from '@/common';
import { InfoCircleOutlined } from '@ant-design/icons';
import AppInputNumber from '@/app/components/appInputNumber';
import TimeInputNumer from '@/app/components/timeInputNumer';


export default function ShakeModal(props: VideoProps<ShakeScreenData>) {
  const { open, onOk, onCancel, data } = props;
  const text = useContext(LanguageContext);
  const [myData, setMyData] = useState<ShakeScreenData>({ ...shakeDefaultData, key: createUuid() })
  const onMyOk = () => {
    onOk(myData);
  }
  useEffect(() => {
    if (data && isNotEmptyObject(data)) {
      setMyData(data)
    }
  }, [data])
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.popupText204}
        width={600}
        maskClosable={false}
      >
        <div className={style.modalContent}>
          <p className={style.subTitle}><span>{text.popupText218}</span></p>
          <Form>
            {/* 震动强度 */}
            <Form.Item label={text.popupText221}>
              <AppInputNumber changeOnWheel value={myData.strength} onChange={(strength) => typeof strength === 'number' && setMyData(val => ({ ...val, strength }))} max={500} />
            </Form.Item>
            {/* 震动速度 */}
            <Form.Item label={text.popupText222}>
              <Space align='center'><Slider style={{ width: 80 }} min={1} max={60} value={myData.speed} onChange={(speed) => setMyData(val => ({ ...val, speed }))} /> <AppInputNumber changeOnWheel min={1} max={60} value={myData.speed} onChange={(speed) => typeof speed === 'number' && setMyData(val => ({ ...val, speed }))} /></Space>
            </Form.Item>
            {/* 角度 */}
            <Form.Item label={text.angel}>
              <Space align='center'>
                {/* 最小角度 */}
                <Flex align='center' vertical>
                  <AppInputNumber changeOnWheel value={myData.minAngle} onChange={(minAngle) => typeof minAngle === 'number' && setMyData(val => ({ ...val, minAngle }))} min={0} max={myData.maxAngle} suffix='°' />
                  {text.popupText175}
                </Flex>
                <Flex align='center' vertical>
                  <AppInputNumber changeOnWheel value={myData.maxAngle} onChange={(maxAngle) => {
                    typeof maxAngle === 'number' && setMyData(val => ({ ...val, maxAngle, minAngle: Math.min(maxAngle, val.minAngle) }))
                  }} min={0} max={180} suffix='°' />
                  {text.popupText174}
                </Flex>
              </Space>

            </Form.Item>
            {/* 结束方式 */}
            <Form.Item label={text.popupText223}>
              <Select onChange={(shakeOverType) => setMyData(val => ({ ...val, shakeOverType }))} value={myData.shakeOverType} options={[{ label: text.popupText219, value: 'ActionShakeType.Time' }, { label: text.popupText220, value: 'ActionShakeType.Self' }]} />
            </Form.Item>
            <Row>
              <Col span={6} />
              <Col span={18}><div className='greySpan'><InfoCircleOutlined />{text.popupText225}</div></Col>
            </Row>
            {/* 持续时间 */}
            <Form.Item label={text.popupText143} >
              <TimeInputNumer
                disabled={!(myData.shakeOverType === 'ActionShakeType.Time')}
                style={{ width: 120 }}
                value={(myData.duration / 1000) || 0}
                onChange={(duration) => setMyData(val => ({ ...val, duration }))} />
            </Form.Item>
            {/* 可跳过 */}
            <Form.Item label={text.popupText172} >
              <Switch value={myData.canskip} onChange={(canskip) => setMyData(val => ({ ...val, canskip }))} />
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </>

  )
}
'use client'

// import style from './page.module.scss';
import { ColorPicker, Form, Modal, Slider, Space, Switch } from 'antd';
import { useContext, useEffect, useMemo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { FlickerData, VideoProps } from '@/types/modalType';
import { flickerDefaultData } from '@/common/defaultData';
import style from '@/app/components/modulePopup/page.module.scss';
import { createUuid, isNotEmptyObject } from '@/common';
import TimeInputNumer from '@/app/components/timeInputNumer';
import AppInputNumber from '@/app/components/appInputNumber';

// 闪烁弹窗
export default function FlickerModal(props: VideoProps<FlickerData>) {
  const { open, onOk, onCancel, data } = props;
  const text = useContext(LanguageContext);
  const [form] = Form.useForm<FlickerData>();
  const myData = Form.useWatch([], form);
  const { setFieldsValue } = form
  useEffect(() => {
    if (data && isNotEmptyObject(data)) {
      setFieldsValue({ ...data })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])
  const onMyOk = () => {
    onOk(myData);
  }
  const formHolder = useMemo(() => ['key', 'name', 'myType', 'r', 'g', 'b', 'duration'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.popupText205}
        width={400}
        maskClosable={false}
      >
        <div className={style.modalContent}>
          <Form form={form} labelCol={{ span: 6 }} initialValues={{...flickerDefaultData, key: createUuid()}}>
            <p className={style.subTitle}><span>{text.popupText4}</span></p>
            {/* 颜色 */}
            <Form.Item label={text.color} shouldUpdate>
              <ColorPicker value={`rgb(${myData?.r || 0}, ${myData?.g || 0}, ${myData?.b || 0})`} disabledAlpha onChange={(e) => {
                const { r, g, b } = e.toRgb()
                setFieldsValue({ r, g, b })
              }} />
            </Form.Item>
            {/* 闪烁次数 */}
            <Form.Item name='num' label={text.popupText217}>
              <AppInputNumber min={1} />
            </Form.Item>
            {/* 不透明度 */}
            <Form.Item label={text.codeText4} shouldUpdate>
              <Space align='center'>
                <Form.Item name='opacity'><Slider style={{ width: 80 }} min={0} max={100} /></Form.Item>
                <Form.Item name='opacity'><AppInputNumber suffix='%' min={0} max={100} /></Form.Item>
              </Space>
            </Form.Item>
            {/* 持续时间 */}
            <Form.Item label={text.popupText143}>
              <TimeInputNumer style={{ width: 120 }} value={(myData?.duration / 1000) || 0} onChange={duration => setFieldsValue({ duration })} />
            </Form.Item>
            {/* 可跳过 */}
            <Form.Item name='canskip' label={text.popupText172}>
              <Switch />
            </Form.Item>
            {formHolder}
          </Form>
        </div>
      </Modal>
    </>

  )
}
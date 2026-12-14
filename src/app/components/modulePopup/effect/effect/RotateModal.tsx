'use client'

import style from '../../page.module.scss';
import style1 from '@/app/components/modulePopup/commonComponent/page.module.scss'
import { Modal, Flex, message, Form, Select, Switch, Checkbox, } from 'antd';
import { useContext, useState, useEffect, useMemo, useRef, CSSProperties } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ChangeLayerData, ChangeLayerProps, EventItem, ParentLayerOptions, RotateToData, SelectOption } from '@/types/modalType';
import { RotateToDefaultData } from '@/common/defaultData';
import { createUuid, getScale, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import TimeInputNumer from '@/app/components/timeInputNumer';
import classNames from 'classnames';
import { useAppSelector } from '@/lib/hooks';
import { useSize } from 'ahooks';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import AppInputNumber from '@/app/components/appInputNumber';

export default function RotateModal(props: ChangeLayerProps<ChangeLayerData | {}> & { textStyleOptions: SelectOption<string>[]; parentLayerOptions: ParentLayerOptions; previewList: EventItem[]; }) {
  const { data, handlecomArr, open, onOk, onCancel, textStyleOptions, previewList, parentLayerOptions } = props;
  const text = useContext(LanguageContext);
  const [form] = Form.useForm<RotateToData>()
  const { setFieldsValue } = form
  const myData = Form.useWatch([], form);
  const [selectItem, setSelectItem] = useState(handlecomArr[0] || { key: 0 });

  useEffect(() => {
    if (!selectItem?.tab?.name) return
    const thatData = data as RotateToData;
    if (thatData && selectItem?.tab?.name === thatData?.target_name) {
      return setFieldsValue({ ...thatData })
    }
    setFieldsValue({ rotationTo: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectItem, setFieldsValue])
  useEffect(() => {
    console.log('-----data 变化', data, handlecomArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as RotateToData;
      setFieldsValue(thatData)
      const thatItem = handlecomArr.find((item: { tab: { name: string; }; }) => thatData.target_name === item.tab.name);
      setSelectItem(thatItem);
    } else {
      handlecomArr.length > 0 && selectObj(handlecomArr[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const selectObj = (item: any) => {
    console.log('------selectObj.item:', item);
    setSelectItem(item);
    setFieldsValue({ target_name: item.name || item.tab.name })
  }

  const onMyOk = () => {
    if (!myData?.target_name) {
      message.error(text.message29)
      return false;
    }
    onOk(myData);
  }
  const formHolder = useMemo(() => ['target_name', 'duration', 'key', 'name', 'myType'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

  const easeOptions = [
    { label: text.popupText237, value: 'MEEase.linearNone' },
    { label: text.popupText238, value: 'MEEase.expoIn' },
    { label: text.popupText239, value: 'MEEase.expoOut' },
    { label: text.popupText240, value: 'MEEase.expoInOut' },
  ]

  const gameSize = useAppSelector(state => state.info.gameSize)
  const previewRef = useRef<HTMLDivElement>(null)
  const previewSize = useSize(previewRef)
  const [hiddenOther, setHiddenOther] = useState(false)
  const previewDom = useMemo(() => {
    const scale = (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0;
    return <div style={{ ...gameSize, position: 'absolute', top: '50%', left: '50%', transform: `translate(-50%,-50%) scale(${scale})` }}>
      <Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={myData ? [...previewList, { ...myData }] : previewList} actControl={{ name: [myData?.target_name], hiddenOther }} />
    </div>
  }, [gameSize, previewSize, myData, parentLayerOptions, previewList, textStyleOptions, hiddenOther])
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.popupText211}
        width={1000}
        maskClosable={false}
      >
        <Form form={form} initialValues={{ ...RotateToDefaultData, key: createUuid() }}>
          <Flex className={classNames(style.modalContent, style.chagneLayerContent)} style={{ height: 'auto' }}>
            <div className={style.left}>
              <HandleObjName name={selectItem?.tab?.name}></HandleObjName>
              <SelectHandleObj arr={handlecomArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
            </div>
            <div className={style.right}>
              <div className={style1.view} ref={previewRef} style={{ '--viewbg-scale': (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0 } as CSSProperties}>
                {previewDom}
              </div>
              <Flex align='center' justify='flex-end' className={style.actControlPreview}>
                <Checkbox className={style.myCheckbox} onChange={({ target: { checked } }) => { setHiddenOther(checked) }} />
                {text.message32}
              </Flex>
              <Flex className={style.formBox} align='center'>
                {/* 操作 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.dataBtn14}</span>
                  <Select value={'1'} style={{ flex: '0.8' }} options={[{ label: text.popupText242, value: '1' }]} />
                </Flex>
                {/* 旋转角度 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.popupText243}</span>
                  <Form.Item name={['rotationTo']} noStyle><AppInputNumber changeOnWheel suffix='°' onBlur={({ target: { value } }) => { !value && setFieldsValue({ rotationTo: 0 }) }} /></Form.Item>
                </Flex>
              </Flex>
              <Flex className={style.formBox} align='center'>
                {/* 持续时间 */}
                <Flex className={style.formItem}>
                  <span className={style.label}>{text.popupText143}</span>
                  <TimeInputNumer style={{ flex: 0.8 }} value={(myData?.duration / 1000) || 0} onChange={duration => setFieldsValue({ duration })} />
                </Flex>
                {/* 缓冲效果 */}
                <Flex className={style.formItem}>
                  <span className={style.label}>{text.popupText236}</span>
                  <Form.Item name={['ease']} noStyle>
                    <Select style={{ flex: '0.8' }} options={easeOptions} />
                  </Form.Item>
                </Flex>
              </Flex>
              <Flex className={style.formBox} align='center'>
                {/* 可跳过 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.popupText172}</span>
                  <Form.Item name={['canskip']} noStyle>
                    <Switch />
                  </Form.Item>
                </Flex>
              </Flex>

            </div>
          </Flex>
          {formHolder}
        </Form>
      </Modal>
    </>

  )
}
'use client'

import style from '../../page.module.scss';
import style1 from '@/app/components/modulePopup/commonComponent/page.module.scss'
import { Modal, Flex, message, Form, Select, Switch, Checkbox } from 'antd';
import { useContext, useState, useEffect, useMemo, useRef, isValidElement, CSSProperties } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ChangeLayerData, ChangeLayerProps, EventItem, FilterData, ParentLayerOptions, SelectOption } from '@/types/modalType';
import { FilterToDefaultData } from '@/common/defaultData';
import { createUuid, getScale, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import TimeInputNumer from '@/app/components/timeInputNumer';
import classNames from 'classnames';
import { useAppSelector } from '@/lib/hooks';
import { useSize } from 'ahooks';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import AppInputNumber from '@/app/components/appInputNumber';

export default function FilterModal(props: ChangeLayerProps<ChangeLayerData | {}> & { textStyleOptions: SelectOption<string>[]; parentLayerOptions: ParentLayerOptions; previewList: EventItem[]; }) {
  const { data, handlecomArr, open, onOk, onCancel, textStyleOptions, previewList, parentLayerOptions } = props;
  const text = useContext(LanguageContext);
  const [form] = Form.useForm<FilterData>()
  const { setFieldsValue } = form
  const myData = Form.useWatch([], form);
  const [selectItem, setSelectItem] = useState(handlecomArr[0] || { key: 0 });
  useEffect(() => {
    console.log('isValidElement', isValidElement('test'))
    console.log('-----data 变化', data, handlecomArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as FilterData;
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
  const formHolder = useMemo(() => ['target_name', 'duration', 'key', 'name', 'myType', 'args'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

  const typeOptions = [
    { label: text.popupText245, value: 'ActionFilterType.GaussionBlur' },//高斯模糊
    { label: text.popupText246, value: 'ActionFilterType.Lightness' },//明度
    { label: text.popupText258, value: 'ActionFilterType.Gray' },//灰度化
  ]
  const gameSize = useAppSelector(state => state.info.gameSize)
  const previewRef = useRef<HTMLDivElement>(null)
  const previewSize = useSize(previewRef)
  const [hiddenOther, setHiddenOther] = useState(false)
  const previewDom = useMemo(() => {
    const scale = (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0;
    return <div style={{ ...gameSize, position: 'absolute', top: '50%', left: '50%', transform: `translate(-50%,-50%) scale(${scale})` }}>
      <Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={previewList} actControl={{ name: [myData?.target_name], hiddenOther }} />
    </div>
  }, [gameSize, previewSize, myData?.target_name, parentLayerOptions, previewList, textStyleOptions, hiddenOther])

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.popupText213}
        width={1000}
        maskClosable={false}
      >
        <Form form={form} initialValues={{ ...FilterToDefaultData, key: createUuid() }}>
          <Flex className={classNames(style.modalContent, style.chagneLayerContent)} style={{ height: 'auto' }}>
            <div className={style.left}>
              <HandleObjName name={selectItem?.tab?.name}></HandleObjName>
              <SelectHandleObj arr={handlecomArr} selectObj={selectObj} selectItem={selectItem}></SelectHandleObj>
            </div>
            <div className={style.right}>
              <div className={style1.view} ref={previewRef} style={{ '--viewbg-scale': (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0 } as CSSProperties}>
                {previewDom}
                <div className={style.tips}>{text.popupText256}</div>
              </div>
              <Flex align='center' justify='flex-end' className={style.actControlPreview}>
                <Checkbox className={style.myCheckbox} onChange={({ target: { checked } }) => { setHiddenOther(checked) }} />
                {text.message32}
              </Flex>
              <Flex className={style.formBox} align='center'>
                {/* 滤镜效果 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.popupText244}</span>
                  <Form.Item name={['type']} noStyle>
                    <Select style={{ flex: '0.8' }} options={typeOptions} />
                  </Form.Item>
                </Flex>
                {/* 持续时间 */}
                <Flex className={style.formItem}>
                  <span className={style.label}>{text.popupText143}</span>
                  <TimeInputNumer style={{ flex: 0.8 }} value={(myData?.duration / 1000) || 0} onChange={duration => setFieldsValue({ duration })} />
                </Flex>
              </Flex>
              {/* 系数/模糊半径 */}
              {(myData?.type === 'ActionFilterType.GaussionBlur' || myData?.type === 'ActionFilterType.Lightness') && < Flex className={style.formBox} align='center'>
                <Flex className={style.formItem}>
                  <span className={style.label}>
                    {myData?.type === 'ActionFilterType.GaussionBlur' && text.popupText247}
                    {myData?.type === 'ActionFilterType.Lightness' && text.popupText248}
                  </span>
                  <Form.Item name={['args']} noStyle>
                    <AppInputNumber changeOnWheel style={{ flex: 0.4 }} precision={0} />
                  </Form.Item>
                </Flex>
              </Flex>}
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
        </Form >
      </Modal >
    </>

  )
}
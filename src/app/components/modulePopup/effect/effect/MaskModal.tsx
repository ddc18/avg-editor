'use client'

import style from '../../page.module.scss';
import style1 from '@/app/components/modulePopup/commonComponent/page.module.scss'
import { Modal, Flex, message, Form, Switch, Slider, Select, ColorPicker, Checkbox } from 'antd';
import { useContext, useState, useEffect, useMemo, useRef, CSSProperties } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ChangeLayerData, ChangeLayerProps, ChangeMaskData, EventItem, ParentLayerOptions, SelectOption } from '@/types/modalType';
import { ChangeMaskDefaultData } from '@/common/defaultData';
import { createUuid, getScale, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import TimeInputNumer from '@/app/components/timeInputNumer';
import classNames from 'classnames';
import { useAppSelector } from '@/lib/hooks';
import { useSize } from 'ahooks';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import AppInputNumber from '@/app/components/appInputNumber';

export default function MaskModal(props: ChangeLayerProps<ChangeLayerData | {}> & { textStyleOptions: SelectOption<string>[]; parentLayerOptions: ParentLayerOptions; previewList: EventItem[]; }) {
  const { data, handlecomArr, open, onOk, onCancel, textStyleOptions, previewList, parentLayerOptions } = props;
  const text = useContext(LanguageContext);
  const [form] = Form.useForm<ChangeMaskData>()
  const { setFieldsValue } = form
  const myData = Form.useWatch([], form);
  const [selectItem, setSelectItem] = useState(handlecomArr[0] || { key: 0 });
  useEffect(() => {
    console.log('-----data 变化', data, handlecomArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as ChangeMaskData;
      console.log('thatdata', data)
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
  const formHolder = useMemo(() => ['target_name', 'duration', 'key', 'name', 'r', 'g', 'b'].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

  const myTypeOptions = [
    { label: text.popupText250, value: 'act_changeMaskTo' },
    { label: text.popupText251, value: 'act_changeMaskBy' }
  ]

  useEffect(() => {
    myData?.myType && setFieldsValue({ name: myData.myType })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myData?.myType])

  // const node = useMemo(() => {
  //   if (!myImageRes?.[0]?.url) return null;
  //   return <div className={style1.viewItem}
  //     style={{
  //       marginTop: `${-(selectItem?.transform?.anchor?.y * selectItem?.transform?.size?.height) / 2}px`,
  //       marginLeft: `${-(selectItem?.transform?.anchor?.x * selectItem?.transform?.size?.width) / 2}px`,
  //       width: +((selectItem?.transform?.size?.width / 2).toFixed(0)) || 0,
  //       height: +((selectItem?.transform?.size?.height / 2).toFixed(0)) || 0,
  //       transform: `translate(${selectItem?.node?.position?.x}px, ${selectItem?.node?.position?.y}px)`,
  //       background: `rgba(${myData?.r},${myData?.g},${myData?.b},${myData?.opacity / 100})`,
  //       maskImage: `url(${myImageRes?.[0]?.url})`,
  //       maskSize: `${+((selectItem?.transform?.size?.width / 2).toFixed(0)) || 0}px ${+((selectItem?.transform?.size?.height / 2).toFixed(0)) || 0}px`,
  //       maskRepeat: 'no-repeat',
  //     }}
  //   >
  //   </div>
  // }, [myData, selectItem, myImageRes])


  const gameSize = useAppSelector(state => state.info.gameSize)
  const previewRef = useRef<HTMLDivElement>(null)
  const previewSize = useSize(previewRef)
  const [hiddenOther, setHiddenOther] = useState(false)
  const previewDom = useMemo(() => {
    const scale = (gameSize && previewSize) ? getScale(gameSize, previewSize) : 0;
    return <div style={{ ...gameSize, position: 'absolute', top: '50%', left: '50%', transform: `translate(-50%,-50%) scale(${scale})` }}>
      <Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={myData ? [...previewList, { ...myData }] : previewList} actControl={{ name: [myData?.target_name], hiddenOther }} />
    </div>
  }, [gameSize, previewSize, parentLayerOptions, previewList, textStyleOptions, myData, hiddenOther])


  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.popupText214}
        width={1000}
        maskClosable={false}
      >
        <Form form={form} initialValues={{ ...ChangeMaskDefaultData, key: createUuid() }}>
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
                  <Form.Item name={['myType']} noStyle>
                    <Select style={{ flex: '0.8' }} options={myTypeOptions} />
                  </Form.Item>
                </Flex>
                {/* 颜色 */}
                {myData?.myType === 'act_changeMaskTo' && <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.color}</span>
                  <ColorPicker disabledAlpha onChange={(data) => {
                    const { r, g, b } = data.toRgb()
                    setFieldsValue({ r, g, b })
                  }} value={`rgb(${myData.r}, ${myData.g}, ${myData.b})`} />
                </Flex>}
                {/* 红色偏移 */}
                {myData?.myType === 'act_changeMaskBy' && <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.popupText252}</span>
                  <Form.Item name={['r']} noStyle><AppInputNumber style={{ flex: 0.8 }} min={0} max={255} changeOnWheel /></Form.Item>
                </Flex>}
              </Flex>
              {myData?.myType === 'act_changeMaskBy' && <Flex className={style.formBox} align='center'>
                {/* 红色偏移 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.popupText253}</span>
                  <Form.Item name={['g']} noStyle><AppInputNumber style={{ flex: 0.8 }} min={0} max={255} changeOnWheel /></Form.Item>
                </Flex>
                {/* 红色偏移 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.popupText254}</span>
                  <Form.Item name={['b']} noStyle><AppInputNumber style={{ flex: 0.8 }} min={0} max={255} changeOnWheel /></Form.Item>
                </Flex>
              </Flex>}
              <Flex className={style.formBox} align='center'>
                {/* 不透明度 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.codeText4}</span>
                  <Flex align='center' flex={0.8} gap={10}>
                    <Form.Item name={['opacity']} noStyle>
                      <Slider style={{ flex: 1, width: 0 }} min={0} max={100} tooltip={{ formatter: (num) => `${num}%` }} />
                    </Form.Item>
                    <Form.Item name={['opacity']} noStyle>
                      <AppInputNumber changeOnWheel style={{ width: 80 }} min={0} max={100} suffix="%" />
                    </Form.Item>
                  </Flex>
                </Flex>
                {/* 持续时间 */}
                <Flex className={style.formItem}>
                  <span className={style.label}>{text.popupText143}</span>
                  <TimeInputNumer style={{ flex: 0.8 }} value={(myData?.duration / 1000) || 0} onChange={duration => setFieldsValue({ duration })} />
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
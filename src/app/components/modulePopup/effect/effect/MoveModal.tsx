import style from '../../page.module.scss';
import style1 from '@/app/components/modulePopup/commonComponent/page.module.scss'
import { Modal, Flex, message, Form, Select, Switch, Space, Checkbox } from 'antd';
import { useContext, useState, useEffect, useMemo, useRef, CSSProperties } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ChangeLayerData, ChangeLayerProps, EventItem, MoveToData, ParentLayerOptions, SelectOption } from '@/types/modalType';
import { MoveToDefaultData } from '@/common/defaultData';
import { createUuid, getScale, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import classNames from 'classnames';
import TimeInputNumer from '@/app/components/timeInputNumer';
import { useAppSelector } from '@/lib/hooks';
import { useSize } from 'ahooks';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import AppInputNumber from '@/app/components/appInputNumber';

/**移动控件弹窗 */
export default function MoveModal(props: ChangeLayerProps<ChangeLayerData | {}> & { textStyleOptions: SelectOption<string>[]; parentLayerOptions: ParentLayerOptions; previewList: EventItem[]; }) {
  const { data, handlecomArr, open, onOk, onCancel, textStyleOptions, previewList, parentLayerOptions } = props;
  const text = useContext(LanguageContext);
  const [form] = Form.useForm<MoveToData>()
  const { setFieldsValue } = form
  const myData = Form.useWatch([], form);
  const [selectItem, setSelectItem] = useState(handlecomArr[0] || { key: 0 });

  useEffect(() => {
    if (!selectItem?.tab?.name) return
    const thatData = data as MoveToData;
    if (thatData && selectItem?.tab?.name === thatData?.target_name) {
      return setFieldsValue({ ...thatData })
    }
    setFieldsValue({ toPos: { x: Number(selectItem?.node?.position?.x) || 0, y: Number(selectItem?.node?.position?.y) || 0 } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectItem, setFieldsValue])

  useEffect(() => {
    console.log('-----data 变化', data, handlecomArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as MoveToData;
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
      <Preview parentLayerOptions={parentLayerOptions} textStyleOptions={textStyleOptions} list={previewList} actControl={{ name: [myData?.target_name], moveScale: scale, movePos: { x: myData?.toPos?.x || 0, y: myData?.toPos?.y || 0 }, onMove: (toPos) => setFieldsValue({ toPos }), hiddenOther }} />
    </div>
  }, [gameSize, previewSize, myData?.target_name, parentLayerOptions, previewList, textStyleOptions, myData?.toPos?.x, myData?.toPos?.y, setFieldsValue, hiddenOther])


  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk}
        centered
        onCancel={onCancel}
        title={text.popupText209}
        width={1000}
        maskClosable={false}
      >
        <Form form={form} initialValues={{ ...MoveToDefaultData, key: createUuid() }}>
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
              <Flex className={style.formBox} align='flex-start'>
                {/* 操作 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.dataBtn14}</span>
                  <Select value={'1'} style={{ flex: '0.8' }} options={[{ label: text.move, value: '1' }]} />
                </Flex>
                {/* 目标位置 */}
                <Flex className={style.formItem} align='flex-start'>
                  <span className={style.label}>{text.popupText235}</span>
                  <Space align='center'>
                    <Space align='center' direction='vertical'><Form.Item name={['toPos', 'x']} noStyle><AppInputNumber changeOnWheel suffix='px' /></Form.Item>X</Space>
                    <Space align='center' direction='vertical'><Form.Item name={['toPos', 'y']} noStyle><AppInputNumber changeOnWheel suffix='px' /></Form.Item>Y</Space>
                  </Space>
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
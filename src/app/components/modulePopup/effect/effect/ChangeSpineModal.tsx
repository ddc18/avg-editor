'use client'

import style from '../../page.module.scss';
import style1 from '@/app/components/modulePopup/commonComponent/page.module.scss'
import { Modal, Flex, message, Form, Select, Checkbox, Button, Tooltip } from 'antd';
import { useContext, useState, useEffect, useMemo, useRef, CSSProperties, memo } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ChangeSpineData, EventItem, ModalProps, ParentLayerOptions, SelectOption } from '@/types/modalType';
import { createChangeSpineDefaultData } from '@/common/defaultData';
import { createUuid, getScale, isNotEmptyObject } from '@/common';
import SelectHandleObj from '../../commonComponent/SelectHandleObj';
import HandleObjName from '../../commonComponent/HandleObjName';
import TimeInputNumer from '@/app/components/timeInputNumer';
import classNames from 'classnames';
import { useAppSelector } from '@/lib/hooks';
import { useSize } from 'ahooks';
import Preview from '@/app/components/editorContent/right/preview/Preview';
import AppInputNumber from '@/app/components/appInputNumber';
import { QuestionCircleFilled } from '@ant-design/icons';
import SpineOptionsModal from '@/app/components/spineOptionsModal';

interface ChangeSpineModalProps extends ModalProps {
  data: ChangeSpineData;
  textStyleOptions: SelectOption<string>[];
  parentLayerOptions: ParentLayerOptions;
  previewList: EventItem[];
  handlecomArr: any[]
}

/**改变spine动画弹窗 */
const ChangeSpineModal = (props: ChangeSpineModalProps) => {
  const { data, handlecomArr, open, onOk, onCancel, textStyleOptions, previewList, parentLayerOptions } = props;
  const text = useContext(LanguageContext);
  const [form] = Form.useForm<ChangeSpineData>()
  const { setFieldsValue } = form
  const myData = Form.useWatch([], form);
  const [selectItem, setSelectItem] = useState(handlecomArr[0] || { key: 0 });
  const [isSpineOption, setIsSpineOption] = useState(false)
  const [spineId, setSpineId] = useState('')
  useEffect(() => {
    if (!selectItem?.tab?.name) return
    const thatData = data as ChangeSpineData;
    setSpineId(selectItem?.skeleton?.res_id?.replace?.('$', ''))
    if (thatData && selectItem?.tab?.name === thatData?.target_name) {
      return setFieldsValue({ ...thatData })
    }
    setFieldsValue({ data: { skeleton: { animationData: selectItem?.skeleton?.animationData?.length ? selectItem.skeleton.animationData : [], loopCount: selectItem?.skeleton?.loopCount, type: selectItem?.skeleton?.type, timeScale: selectItem?.skeleton?.timeScale, playDelay: selectItem?.skeleton?.playDelay } } })

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectItem, setFieldsValue])

  useEffect(() => {
    console.log('-----data 变化', data, handlecomArr);
    if (data && isNotEmptyObject(data)) {
      const thatData = data as ChangeSpineData;
      setFieldsValue(thatData)
      const thatItem = handlecomArr.find((item: { tab: { name: string; }; }) => thatData.target_name === item.tab.name);
      console.log('thatItem', thatItem)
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
    if (!myData?.data?.skeleton?.animationData?.length) {
      message.error(text.popupText337)
      return false;
    }
    onOk(myData);
  }
  const formHolder = useMemo(() => ['target_name', 'key', 'myType', ['data', 'skeleton', 'playDelay'], ['data', 'skeleton', 'animationData']].map((item, i) => <Form.Item key={i} hidden noStyle name={item}><div /></Form.Item>), [])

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
        title={text.changeSpine}
        width={1000}
        maskClosable={false}
      >
        <Form form={form} initialValues={{ ...createChangeSpineDefaultData, key: createUuid() }}>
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
                {/* 替换动作 */}
                <Flex className={style.formItem} align='center'>
                  <span className={style.label}>{text.replaceAnimate}</span>
                  <Button onClick={() => {
                    if (!spineId) {
                      return message.error(text.popupText343)
                    }
                    setIsSpineOption(true)
                  }} style={{ flex: 0.8 }} className={classNames('ellipsis')}>{myData?.data?.skeleton?.animationData?.length ? myData?.data?.skeleton?.animationData.map(item => item).join(' , ') : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                </Flex>
                {/* 播放模式 */}
                <Flex className={style.formItem}>
                  <span className={style.label}>{text.playMode}</span>
                  <Form.Item name={['data', 'skeleton', 'type']} noStyle>
                    <Select
                      style={{ flex: 0.8 }}
                      options={[{ value: 0, label: text.orderlyPlay }, { value: 1, label: text.unorderlyPlay }]}
                    />
                  </Form.Item>
                </Flex>
              </Flex>
              <Flex className={style.formBox} align='center'>
                {/* 播放延时 */}
                <Flex className={style.formItem}>
                  <span className={style.label}>{text.delayPlay}</span>
                  <TimeInputNumer style={{ flex: 0.8 }} value={(myData?.data?.skeleton?.playDelay / 1000) || 0} onChange={playDelay => setFieldsValue({ data: { skeleton: { playDelay } } })} />
                </Flex>
                {/* 播放次数 */}
                <Flex className={style.formItem} align='center'>
                  <Flex align='center' className={style.label}><Tooltip title={text.popupText333}><QuestionCircleFilled style={{ fontSize: 16, marginRight: 5, marginLeft: -20 }} /></Tooltip>{text.playCount}</Flex>
                  <Form.Item noStyle name={['data', 'skeleton', 'loopCount']}><AppInputNumber style={{ flex: 0.8 }} min={-1} /></Form.Item>
                </Flex>
              </Flex>
              <Flex className={style.formBox} align='center'>
                {/* 播放延时 */}
                <Flex className={style.formItem}>
                  <span className={style.label}>{text.playSpeed}</span>
                  {/* 播放速度 */}
                  <Form.Item noStyle name={['data', 'skeleton', 'timeScale']}><AppInputNumber style={{ flex: 0.8 }} min={0} /></Form.Item>
                </Flex>
                <div className={style.formItem} />
              </Flex>
            </div>
          </Flex>
          {formHolder}
        </Form>
      </Modal>
      <SpineOptionsModal selectAnimateList={myData?.data?.skeleton?.animationData} onSelectAnimate={(animationData) => { setFieldsValue({ data: { skeleton: { animationData } } }); setIsSpineOption(false) }} onCancel={() => { setIsSpineOption(false) }} spineId={spineId} partVarOptions={[]} mode={1} open={isSpineOption} />
    </>

  )
}

export default memo(ChangeSpineModal)
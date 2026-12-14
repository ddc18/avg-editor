'use client'

import style from './page.module.scss';
import { Modal, Button, Tabs, message,} from 'antd';
import { InfoCircleFilled } from '@ant-design/icons';
import { useContext, useEffect, useMemo, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ModalProps } from '@/types/modalType';
import { SingleGoodsTable } from './goods-table/single-goods-table';
import { deleteGoodsApi, getGoodsListApi } from '@/app/api/goods';
import { MultiGoodsType, SingleGoodsType } from '@/types/goodType';
import { MultiGoodsTable } from './goods-table/multi-goods-table';

/**商品设置弹窗 */
export default function GoodsModal(props: ModalProps) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);

  const [singleGoods, setSingleGoods] = useState<SingleGoodsType[]>([])//单个商品列表
  const [multiGoods, setMultiGoods] = useState<MultiGoodsType[]>([])//复合商品列表
  const nameList = useMemo<string[]>(() => [...singleGoods, ...multiGoods].filter(({ created }) => created).map(({ name }) => name), [singleGoods, multiGoods])
  const [loading, setLoading] = useState(true)

  /**初始化 */
  async function init() {
    try {
      const res = await getGoodsListApi()
      const data = JSON.parse(res.data).map((item: any) => ({ ...item, effect: JSON.parse(item.effect), created: true }))
      setSingleGoods(data.filter((item: any) => item.productType === 1))
      setMultiGoods(data.filter((item: any) => item.productType === 2))
      setLoading(false)
    } catch (e) {
      console.error(e)
    }
  }

  //初始化
  useEffect(() => {
    setLoading(true)
    setSingleGoods([])
    setMultiGoods([])
    open && init()
  }, [open])

  /**删除商品  不传为删除新增未保存的项目*/
  async function deleteGoods(id?: string) {
    if (!id) {
      setSingleGoods(list => list.filter(({ created }) => !!created))
      setMultiGoods(list => list.filter(({ created }) => !!created))
      return
    }
    try {
      await deleteGoodsApi(id)
      message.success(text.goodsFormText1)
      setSingleGoods(list => list.filter(item => item.id !== id))
      setMultiGoods(list => list.filter(item => item.id !== id))
    } catch (e) {
      console.error(e)
    }
  }
  const disabled = useMemo(()=>loading || singleGoods.some(({ created, edit }) => edit || !created) || multiGoods.some(({ created, edit }) => edit || !created),[loading, multiGoods, singleGoods])

  const modalGoodsTabs = [
    {
      label: text.goodsBtn3,
      key: '1',
      children: <div>
        <div className="desc">
          <i className="infoIcon"><InfoCircleFilled /></i>
          <span className={style.descText}>{text.goodsDesc1}<br />{text.goodsDesc2}</span>
        </div>
        <SingleGoodsTable
          updateList={(id, data) => { setSingleGoods(list => list.map(item => item.id === id ? { ...item, ...data } : item)) }}
          list={singleGoods}
          deleteGoods={deleteGoods}
          nameList={nameList}
          loading={loading}
        />
      </div>,
      disabled
    },
    {
      label: text.goodsBtn4,
      key: '2',
      children: <div>
        <div className="desc">
          <i className="infoIcon"><InfoCircleFilled /></i>
          <span className={style.descText}>{text.goodsDesc3}</span>
        </div>
        <MultiGoodsTable
          updateList={(id, data) => { setMultiGoods(list => list.map(item => item.id === id ? { ...item, ...data } : item)) }}
          multiGoodslist={multiGoods}
          singleGoodsList={singleGoods}
          deleteGoods={deleteGoods}
          nameList={nameList}
          loading={loading}
        />
      </div>,
      disabled
    },
  ]
  const [tabKey, setTabKey] = useState(modalGoodsTabs[0].key)

  /** 新增商品按钮回调 */
  function addGoodsBtn() {
    if (tabKey === '1') {
      setSingleGoods((list) => [...list, { name: '', id: 'add', priceCoins: 10, priceCoupons: 10, type: 1, buyNum: 1, effect: [], created: false, edit: true }])
    }
    if (tabKey === '2') {
      setMultiGoods((list) => [...list, { name: '', id: 'add', priceCoins: 10, priceCoupons: 10, type: 1, buyNum: 1, effect: [], created: false, edit: true }])
    }
  }

  const diagloClassName = 'goodsModal'


  return (
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      title={text.goodsConfig}
      width={1100}
      centered
      className={diagloClassName}
      footer={null}
    >
      <div className={style.modalContent}>
        <Button disabled={disabled} className={style.topBtn} type="primary" onClick={addGoodsBtn}>{text.goodsBtn2}</Button>
        <Tabs
          centered
          activeKey={tabKey}
          items={modalGoodsTabs}
          onChange={(val) => {
            if (disabled) return
            setTabKey(val)
            setMultiGoods(list => list.filter(item => item.created).map(item => ({ ...item, edit: false })))
            setSingleGoods(list => list.filter(item => item.created).map(item => ({ ...item, edit: false })))
          }}
          destroyInactiveTabPane
          className={style.goodsTabContent}
        />
      </div>
    </Modal>
  )
}


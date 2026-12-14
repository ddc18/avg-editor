'use client'

import { Modal } from 'antd';
import { useContext } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { ModalProps } from '../../../../types/modalType';

export default function GoodsMesModal(props: ModalProps) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  
  return (
    <Modal
        okText={text.goodsBtn1}
        cancelText={text.cancel}
        open={open}
        onOk={onOk} 
        onCancel={onCancel}
        title={text.tip}
        width={500}
        centered
      >
        <p>如果您的作品是超短篇，则忽略以下提示（超短篇：3.5万字以下完结，且在正式上架前选择“超短篇”作品标签)。</p>
        <p style={{padding: '20px 0'}}>
          如果您的作品总字数超过3.5万字，请注意：
          1. 您的字数需要达到3万字才能上架商品；
          2. 目前您仍可创建商品，但提交【正式发布审核】时请确保满足条件，否则无法提交发布审核；
          3. 超短篇标签一经选择无法修改，请中长篇请勿选择，否则将不会过审并可能被下架。
        </p>
        <p>作品总剧情字数≥3万字，或代码数≥65万</p>
        {/* <p>当前总剧情字数：51 当前代码数：3018</p> */}
      </Modal>
  )
}
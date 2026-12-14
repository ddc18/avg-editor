'use client'

import style from '../../page.module.scss';
import { Modal } from 'antd';
import {
  InfoCircleOutlined
} from '@ant-design/icons'
import { useContext } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ModalProps } from '@/types/modalType';
import { BreakWhileDefaultData } from '@/common/defaultData';
import { createUuid } from '@/common';

export default function BreakWhileModal(props: ModalProps) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);

  const onMyOk = () => {
    onOk({
      ...BreakWhileDefaultData,
      key: createUuid()
    });
  }
  return (
    <>
      <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onMyOk} 
      centered
      onCancel={onCancel}
      title={text.popupText151}
      width={400}
      maskClosable={false}
    > 
      <div className={style.modalContent}>
        <p className={style.tipTitle}>{ text.popupText159 }</p>
        <p className='greySpan'><InfoCircleOutlined></InfoCircleOutlined>{ text.popupText160 }</p>
      </div>
    </Modal>
    </>

  )
}
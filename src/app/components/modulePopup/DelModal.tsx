'use client'

import { Modal } from 'antd';
import { useContext } from 'react';
import { LanguageContext } from '../../context/languageContext';
import type { ModalProps } from '../../../types/modalType';

export default function DelModal(props: ModalProps) {
  const { open, onOk, onCancel, confirmLoading } = props;
  const text = useContext(LanguageContext);

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={()=>{!confirmLoading && onOk()}} 
        onCancel={()=>{!confirmLoading && onCancel()}}
        title={text.tip}
        centered={true}
        confirmLoading={confirmLoading}
        cancelButtonProps={{disabled:!!confirmLoading}}
        width={400}
      > 
        { text.tipText1 }
      </Modal>
    </>
  )
}
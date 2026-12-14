'use client'

import style from './page.module.scss';
import { Modal } from 'antd';
import { useContext } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { ModalProps } from '../../../../types/modalType';

export default function BatchManagement(props: ModalProps) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  
  return (
    <Modal
      okText={text.UIDemoBtn11}
      cancelText={text.cancel}
      open={open}
      onOk={onOk} 
      onCancel={onCancel}
      title={text.UIDemoBtn10}
      width={880}
    > 
      <div className={style.modalContent}>
        
      </div>
    </Modal>
  )
}
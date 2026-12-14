'use client'

// import style from './page.module.scss';
import { Modal, } from 'antd';
import type { ModalProps } from '@/types/modalType';
import { useContext, } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import style from '@/app/components/modulePopup/page.module.scss';
import { stopShakeDefaultData } from '@/common/defaultData';
import { createUuid } from '@/common';


export default function StopShakeModal(props: ModalProps) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const onMyOk = () => {
    onOk({
      ...stopShakeDefaultData,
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
        title={text.popupText224}
        width={400}
        maskClosable={false}
      >
        <div className={style.modalContent}>
          <p className={style.tipTitle}>{text.popupText227}</p>
        </div>
      </Modal>
    </>

  )
}
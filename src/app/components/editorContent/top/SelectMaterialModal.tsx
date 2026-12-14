'use client'

import style from './page.module.scss';
import { Modal, Button, Flex } from 'antd';
import { useContext, useState } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { ModalProps } from '../../../../types/modalType';
import LocalUpload from './LocalUpload';

export default function SelectMaterialModal(props: ModalProps) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [isModalLocalUploadFlag, setIsModalLocalUploadFlag] = useState(false);
  
  const showLocalUploadModal = () => {
    setIsModalLocalUploadFlag(true);
  }
  const handleLocalUploadOk = () => {
    setIsModalLocalUploadFlag(false);
  };
  const handleLocalUploadCancel = () => {
    setIsModalLocalUploadFlag(false);
  };

  return (
    <>
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={onOk} 
      onCancel={onCancel}
      title={text.UIDemoBtn4}
      width={1000}
    > 
      <Flex className={`${style.templateModal}`}>
        <div className={style.left}>
          <ul>
            <li className={`${style.item} ${style.active}`}>{ text.all }</li>
            <li className={style.item}>{ text.myself }</li>
          </ul>
          <Button className={style.addGroup}>{ text.dataBtn16 }</Button>  
        </div>
        <div className={style.right}>
          <Button className={style.btn} onClick={showLocalUploadModal} size="small" type="primary">+{ text.UIDemoBtn7 }</Button>
        </div>
      </Flex>
    </Modal>
    <LocalUpload flag={1} open={isModalLocalUploadFlag} onOk={handleLocalUploadOk} onCancel={handleLocalUploadCancel}/>
    </>
  )
}
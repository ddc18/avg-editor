'use client'

import style from './page.module.scss';
import { Modal, Input, Button, message, Flex } from 'antd';
import { ExclamationCircleFilled, CheckCircleOutlined } from '@ant-design/icons';
import { useContext } from 'react';
import moment from 'moment';
import { LanguageContext } from '../../context/languageContext';
import type { ModalProps } from '../../../types/modalType';

export default function ReleaseResModal(props: ModalProps) {
  const { open, onOk, onCancel, gamePublishRes, link } = props;
  const text = useContext(LanguageContext);
  
  const handleCopy = () => {
    const textCopy = `${text.link}：${link} ${text.popupText20} ${gamePublishRes.invitation}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textCopy)
        .then(() => {
          message.success(text.personMetaText5);
        })
    } else {
      let copyInput = document.createElement('input');

      copyInput.value = textCopy;
      copyInput.style.opacity = '0';
      document.body.appendChild(copyInput);
      copyInput.select();
      document.execCommand('copy');
      document.body.removeChild(copyInput);
      message.success(text.personMetaText5);
    }
  }

  return (
    <>
      <Modal
        okText={text.popupText23}
        cancelText={text.cancel}
        open={open}
        onOk={onOk} 
        onCancel={onCancel}
        title={text.navBarBtn3}
        width={500}
      >
        <div className={style.releaseModalContent}>
          <Flex>
            <div className={style.left}>
              <CheckCircleOutlined />
            </div>
            <div className={style.right}>
              {text.popupText16}
              <p>{text.popupText25}{moment(gamePublishRes.expiration).format('YYYY/MM/DD')}</p>
            </div>
          </Flex>
          <div className={style.betaBox}>
            <p>{text.popupText19}：<Input readOnly={true} className={style.myInput} value={link}></Input></p>
            <p>&nbsp;&nbsp;&nbsp;&nbsp;{text.popupText20}：<Input readOnly={true} className={style.myInput2} value={gamePublishRes.invitation}></Input></p>
            <Button onClick={handleCopy} className={style.btnCopy} >{text.popupText21}</Button>
          </div>
          <p><ExclamationCircleFilled />{text.popupText24}</p>
        </div>  
      </Modal>
    </>

  )
}
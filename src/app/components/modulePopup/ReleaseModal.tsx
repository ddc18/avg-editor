'use client'

import style from './page.module.scss';
import { Modal, Radio, Space, Input, Button, message } from 'antd';
import type { RadioChangeEvent } from 'antd';
import { useContext, useEffect, useState } from 'react';
import { LanguageContext } from '../../context/languageContext';
import type { ModalProps, DefaultRes } from '../../../types/modalType';
import { request } from '@/common/request/index';
import { getURLParams } from '@/common/index';

const gameId = getURLParams().game_id;

export default function ReleaseModal(props: ModalProps) {
  const { open, onOk, onCancel, link } = props;
  const text = useContext(LanguageContext);
  const [status, setStatus] =useState(false);
  const [isInit,setIsInit] = useState(false);
  const [info, setInfo] = useState<any>({});
  const [value, setValue] = useState(1);
  
  const init = async () => {
    setIsInit(false)
    try {
      const res: DefaultRes = await request({
        url: `/game/queryStatus`,
        method: 'get',
        params: {
          game_id: gameId,
          type: 1
        }
      })
      const data = JSON.parse(res.data) 
      console.log('-----游戏发布查询状态返回结果1', data);
      if(data.status !== 0) {
        setStatus(true);
        setInfo(data);
      }
      setIsInit(true)
    } catch (error) {
      console.error(error)
    }
  }
  useEffect(() => {
    init()
  }, [])

  const onChange = (e: RadioChangeEvent) => {
    console.log('radio checked', e.target.value);
    setValue(e.target.value);
  };

  const handleOk = () => {
    onOk(value)
  }
  const handleCopy = () => {
    const textCopy = `${text.link}：${link} ${text.popupText20} ${info.invitation}`;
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
        okText={(value === 1 && status)? text.popupText22 : text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={handleOk} 
        onCancel={onCancel}
        title={text.navBarBtn3}
        width={500}
        okButtonProps={{
          disabled:!isInit
        }}
      >
        <div className={style.releaseModalContent}>
          <div className={style.tr}>
            {text.popupText15}：
            <Radio.Group onChange={onChange} value={value}>
              <Space direction="vertical">
                <Radio value={1}>{text.popupText16}</Radio>
                <Radio value={2}>{text.popupText17}</Radio>
              </Space>
            </Radio.Group>
            { status && value === 1 && <div className={style.betaBox}>
              *{text.popupText18}
              <p>{text.popupText19}：<Input readOnly={true} className={style.myInput} value={link}></Input></p>
              <p>&nbsp;&nbsp;&nbsp;&nbsp;{text.popupText20}：<Input readOnly={true} className={style.myInput2} value={info.invitation}></Input></p>
              <Button onClick={handleCopy} className={style.btnCopy} >{text.popupText21}</Button>
            </div> }
          </div>
        </div>
      </Modal>
    </>

  )
}
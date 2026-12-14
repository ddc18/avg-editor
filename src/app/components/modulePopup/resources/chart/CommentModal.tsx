import React, { useContext, useEffect, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import { Modal, Input, message } from 'antd';
import type { 
  CommentData,
  CommentModalProps 
} from '@/types/modalType';
import { createUuid, isNotEmptyObject } from '@/common';

const { TextArea } = Input;

const CommentModal = (props: CommentModalProps<CommentData>) => {
  const { data, open, onCancel, onOk } = props;
  const text = useContext(LanguageContext);
  const [value, setValue] = useState('');
  
  useEffect(() => {
    console.log('----data', data);
    if(data && isNotEmptyObject(data)) {
      setValue(data.value);
    } else {
      setValue('');
    }
  }, [data])

  const valueChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
  }
  const onMyOk = () => {
    if(!value) {
      message.error(text.message11);
      return false;
    }
    onOk({
      key: data.key || createUuid(),
      myType: 'Comment',
      value: value
    })
  }
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        centered
        width={660}
        open={open}
        title={text.comment}
        onCancel={onCancel}
        onOk={onMyOk}
        maskClosable={false}
      >
        <TextArea 
          value={value} 
          onChange={valueChange}
          placeholder={text.message11}
          maxLength={2000}
          autoSize={{minRows: 10, maxRows: 10}}
        ></TextArea>
      </Modal>
    </>
  )
}

export default CommentModal;
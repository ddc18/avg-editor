import { Modal, Checkbox } from 'antd';
import { LanguageContext } from '@/app/context/languageContext';
import { useContext, useState } from 'react';

export default function LanguageCheckModal(props: any) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [checkedValues, setCheckedValues] = useState(['']);
  const options = [
    { label: text.language2, value: 'zh-CN' },
    { label: text.language6, value: 'zh-TW' },
    { label: text.language3, value: 'en-US' },
    { label: text.language4, value: 'ko-KR' },
    { label: text.language5, value: 'ja-JP' },
  ];

  const onChange = (checkedValues: string[]) => {
    console.log('checked = ', checkedValues);
    setCheckedValues(checkedValues);
  };

  const onMyOk = () => {
    onOk(checkedValues)
  }

  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        onOk={onMyOk} 
        onCancel={onCancel}
        title={text.popupText376}
        centered
        width={400}
        maskClosable={false}
      >
        <Checkbox.Group
          style={{userSelect: 'none'}}
          options={options}
          value={checkedValues}
          onChange={onChange}
        />
      </Modal>
    </>
  )
}
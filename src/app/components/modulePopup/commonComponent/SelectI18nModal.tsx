import { Modal, Table } from 'antd';
import { useContext } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import { useAppSelector } from '@/lib/hooks';
import type { RootState } from '@/lib/store';

const SelectI18nModal = (props: any) => {
  const { open, onCancel, selectI18nItem } = props;
  const text = useContext(LanguageContext);
  const i18nData = useAppSelector((state: RootState) => state.i18n.i18n);
  const columns = [
    {
      title: 'id',
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: text.language2,
      dataIndex: 'zh-CN',
      key: 'zh-CN',
    },
    {
      title: text.language6,
      dataIndex: 'zh-TW',
      key: 'zh-TW',
    },
    {
      title: text.language3,
      dataIndex: 'en-US',
      key: 'en-US',
    },
    {
      title: text.language4,
      dataIndex: 'ko-KR',
      key: 'ko-KR',
    },
    {
      title: text.language5,
      dataIndex: 'ja-JP',
      key: 'ja-JP',
    },  
  ];

  return(
    <Modal
      title={text.popupText377}
      open={open}
      onCancel={onCancel}
      centered={true}
      footer={null}
      width={1200}
    >
      <Table
        dataSource={i18nData}
        columns={columns}
        onRow={(record) => ({
          onClick: () => selectI18nItem(record)
        })}
        pagination={false}
        scroll={{ y: 500 }}
        style={{ height: 600 }}
      />
    </Modal>
  )
};

export default SelectI18nModal;
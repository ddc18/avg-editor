'use client'

import style from '../page.module.scss';
import { Modal, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import React, { useContext } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { BindGoodsProps, BindGoodsTableColumns } from '@/types/modalType';
// import { getURLParams } from '@/common';

// const gameId = getURLParams().game_id;

export default function BindGoodsModal(props: BindGoodsProps) {
  const { goodsList, setSelectGood, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);

  const columns: TableColumnsType<BindGoodsTableColumns> = [
    {
      title: text.dataBtn9,
      dataIndex: 'order',
    },
    {
      title: text.name,
      dataIndex: 'name',
    },
    {
      title: text.goods,
      dataIndex: 'id',
    },
  ];

  const rowSelection = {
    onChange: (selectedRowKeys: React.Key[], selectedRows: BindGoodsTableColumns[]) => {
      console.log(`selectedRowKeys: ${selectedRowKeys}`, 'selectedRows: ', selectedRows);
      setSelectGood(selectedRows[0]);
    },
  };
  
  const onMyOk = () => {
    onOk();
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
      title={text.popupText154}
      width={600}
    > 
      <div className={style.bindGoodsContent}>
        <Table
          rowSelection={{
            type: 'radio',
            ...rowSelection
          }}
          columns={columns}
          dataSource={goodsList}
          pagination={false}
        />
      </div>
    </Modal>
    </>

  )
}
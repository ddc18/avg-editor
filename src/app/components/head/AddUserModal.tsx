'use client'

import Image from 'next/image';
import React, { useContext, useState } from 'react';
import { Modal, Flex, Button, Input, Table, Select, message } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import { identityOptions } from '@/common/config';
import { getTeamSearchApi, addTeamApi } from '@/app/api/userGroup';

export default function AddUserModal(props: any) {
  const { open, onCancel, addCallback } = props;
  const text = useContext(LanguageContext);
  const [list, setList] = useState<any[]>([]);
  const [selectedRows, setSelectedRows] = useState<any[]>([]);
  const [tableLoading, setTableLoading] = useState(false);

  const columns = [
    {
      title: text.header,
      key: 'avatar',
      render: (_: any, record: any) => (<Image width={30} height={30} src={record.avatar} alt="#" />)
    },
    {
      title: text.name,
      key: 'name',
      render: (_: any, record: any) => (<span>{ record.name }（{record.userId}）</span>),
      ellipsis: true,
      width: 180
    },
    {
      title: text.userGroupText14,
      key: 'authority',
      render: (_: any, record: any) => (<Select value={record.authority} options={identityOptions} onChange={(value, _) => authorityChange(value, record)}></Select>)
    },
  ];

  const authorityChange = async (value: number, record: any) => {
    console.log('----修改的数据', value, record);
    const newList = list.map((item: any) => {
      if(item.userId === record.userId) {
        item.authority = value;
      }
      return item;
    })

    setList(newList)
  }
  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setTableLoading(true);
    const res = await getTeamSearchApi(e.target.value);
    let list: any[] = [];
    setTableLoading(false);
    if(res.data.length > 0) {
      list = res.data.map((item: any) => {
        item.key = item.userId;
        return item;
      })
    }
    setList(list);
  }
  // **选中事件**
  const rowSelection = {
    onChange: (_selectedRowKeys: React.Key[], selectedRows: any[]) => {
      // console.log("选中的行:", selectedRowKeys);
      console.log("选中的数据:", selectedRows);
      setSelectedRows(selectedRows); // 存储选中的行数据
    },
  };
  const add = async () => {
    console.log('----添加的数据', selectedRows);
    if(selectedRows.length === 0) return false;
    
    const userIds = selectedRows.map((item: any) => ({ userId: item.userId, authority: item.authority }));
    await addTeamApi(JSON.stringify(userIds));
    addCallback();
    message.success(text.userGroupText16);
  }

  return (
    <>
      <Modal
        open={open}
        onCancel={onCancel}
        title={text.userGroupText3}
        centered
        width={500}
        maskClosable={false}
        footer={null}
      >
        <Flex>
          <Input onChange={handleSearch} placeholder={ text.userGroupText11 }></Input>
          <Button onClick={add} type='primary'>{ text.userGroupText15 }</Button>
        </Flex>
        <Table
          columns={columns}
          dataSource={list}
          loading={tableLoading}
          style={{marginTop: 10}}
          rowSelection={rowSelection}
          pagination={false}
          scroll={{ y: 200 }}
        ></Table>
      </Modal>
    </>
  )
}
'use client'

import { useContext, useState, useEffect } from 'react';
import { Modal, Flex, Button, Table, Select } from 'antd';
import { LanguageContext } from "@/app/context/languageContext";
import Image from 'next/image';
import AddUserModal from './AddUserModal';
import { identityOptions } from '@/common/config';
import { getTeamListApi, editTeamApi, quitTeamApi } from '@/app/api/userGroup';
import { getCookie } from '@/common/index';
import {
  adminLink,
} from '@/common/variable';

export default function UserGroupModal(props: any) {
  const { open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [isAddUser, setIsAddUser] = useState(false);
  const [list, setList] = useState<any[]>([]);
  const [tableLoading, setTableLoading] = useState(false);
  const [isHandle, setIsHandle] = useState(0);
  const myUserId = getCookie('u_id');

  useEffect(() => {
    init();
  }, []);

  const init = async () => {
    setTableLoading(true);
    const res = await getTeamListApi();
    let list: any[] = [];

    if(res.data.length > 0) {
      list = res.data.map((item: any) => {
        if(item.userId === myUserId) setIsHandle(item.authority);
        item.key = item.userId;
        return item;
      })
    }
    setList(list);
    setTableLoading(false);
  }

  const columns = [
    {
      title: text.header,
      key: 'avatar',
      render: (_: any, record: any) => (<Image width={30} height={30} src={record.avatar || ''} alt="#" />),
      width: 60
    },
    {
      title: text.name,
      key: 'name',
      render: (_: any, record: any) => (<span>{ record.name }（{record.userId}）</span>),
      ellipsis: true,
      width: 180
    },
    {
      title: text.userGroupText4,
      key: 'authority1',
      render: (_: any, record: any) => (<span>{ record.authority === 0 ? text.userGroupText5 : text.userGroupText6 }</span>)
    },
    {
      title: text.userGroupText14,
      key: 'authority',
      render: (_: any, record: any) => (<>{ record.authority === 0 ? <span>{text.userGroupText5}</span> : <Select onChange={(value) => onChange(value, _)} disabled={isHandle > 1 || isHandle >= record.authority } value={record.authority} options={identityOptions}></Select>}</>)
    },
    {
      title: text.dataBtn14,
      key: 'action',
      render: (_: any, record: any) => (
        <>{
          record.authority === 0 
          ? <></>
          : record.userId === myUserId 
              ? <Button type='link' onClick={() => {handleQuit(_)}}>{ text.navBarBtn5 }</Button> 
              : <Button type='link' disabled={isHandle > 1 || isHandle >= record.authority} onClick={() => {handleRemove(_)}}>{ text.userGroupText7 }</Button>
        }</>
      ),
    },
  ];
  const onChange = async (value: number, record: any) => {
    setTableLoading(true);
    await editTeamApi(record.userId, value);
    setTableLoading(false);
    setList(list.map((item: any) => {
      if(item.userId === record.userId) {
        item.authority = value;
      }
      return item;
    }
    ));
  }
  const handleRemove = async (record: any) => {
    console.log('-----record', record);
    setTableLoading(true);
    await editTeamApi(record.userId, -1);
    setTableLoading(false);
    console.log('-----filter', list.filter((item: any) => item.userId !== record.userId))
    setList(list.filter((item: any) => item.userId !== record.userId));
  }
  const handleQuit = async (record: any) => {
    console.log('-----record', record);
    setTableLoading(true);
    await quitTeamApi();
    window.location.href = adminLink + '/game-management/online-game';
  }

  const onMyOk = () => {
    onOk()
  }
  
  return (
    <>
      <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open={open}
        // onOk={onMyOk}
        onCancel={onCancel}
        title={text.userGroupText1}
        centered
        footer={[
          <Button key="submit" type="primary" onClick={onMyOk}>
            {text.confirm}
          </Button>,
        ]}
        width={600}
        maskClosable={false}
      >
        <Flex >
          <div className='flexChild'>{ text.userGroupText2 }</div>
          <Flex className='flexChild' justify='flex-end'>
            <Button disabled={isHandle > 1} onClick={() => setIsAddUser(true)} type='primary'>{ text.userGroupText3 }</Button>
          </Flex>
        </Flex>
        <Table 
          style={{marginTop: 10}}
          columns={columns}
          loading={tableLoading}
          dataSource={list}
          pagination={false}
          scroll={{ y: 400 }}
        />
      </Modal>

      { isAddUser && <AddUserModal addCallback={init} open={isAddUser} onCancel={() => setIsAddUser(false)}/>}
    </>
  )
}
'use client'

import style from './page.module.scss';
import { message, Modal, Button, Tabs, Flex, Table, Input, Dropdown, Form, Radio, ConfigProvider, Space } from 'antd';
import type { TableProps, ThemeConfig } from 'antd';
import {
  InfoCircleFilled,
  DeleteOutlined,
  DownCircleFilled,
} from '@ant-design/icons';
import { useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type {
  ModalProps,
  GroupItem,
  ArrayTableDataType,
  ArrayMoreData,
} from '../../../../types/modalType';
import { varItemDefaultData } from '@/common/defaultData';
import DelModal from '../../modulePopup/DelModal';
import { checkVarNameAble } from '@/common/index';
import { createArrCatalogApi, createArrVarApi, delArrCatalogApi, delArrVarApi, editArrVarApi, modifyArrApi, queryArrListApi } from '@/app/api/arr';
import classNames from 'classnames';
import AppInputNumber from '../../appInputNumber';

const { TextArea } = Input;

export default function DataArrModal(props: Omit<ModalProps, 'onOk'>) {
  const { open, onCancel } = props;
  const [listLoading, setListLoading] = useState(false)//列表获取loading
  const [loading, setLoading] = useState(false)//操作loading
  const [isAddCatlog, setIsAddCatlog] = useState(false)//是否新增分组
  const [catalogInput, setCatalogInput] = useState('')//目录输入框内容
  const [delCatalogId, setDelCatalogId] = useState('')//删除目录ID
  const [delVarId, setDelVarId] = useState('')//删除变量ID
  const [isFormOpen1, setIsFormOpen1] = useState(false)//打开表单
  const [isFormOpen2, setIsFormOpen2] = useState(false)//打开表单1
  const [selectCataLogId, setSelectCataLogId] = useState('')//显示的变量目录ID

  const text = useContext(LanguageContext);
  const [tabActiveValue, setTabActiveValue] = useState('1');
  const [groupList, setGroupList] = useState<GroupItem<ArrayTableDataType>[]>([]);

  /**选中项目 */
  const selectItem = useMemo(() => groupList.find(item => item.id === selectCataLogId), [groupList, selectCataLogId]);
  /**变量列表 */
  const showArrList = selectItem?.children || []

  const [varItemData, setVarItemData] = useState<ArrayTableDataType>(varItemDefaultData);
  const [moreItemData, setMoreItemData] = useState<ArrayMoreData>({
    valueType: 1,
    maxCount: 1
  });

  /**禁止操作状态 */
  const disabled = loading || listLoading || isAddCatlog

  /**变量分组命名校验 */
  function checkVarCatlogNameAble(): boolean {
    //不能为空
    if (!catalogInput) {
      message.error(text.versionMsg1)
      return false
    }
    //已存在
    if (groupList.some(item => item.label === catalogInput)) {
      message.error(text.controlText2)
      return false
    }
    //命名不合法
    if (!checkVarNameAble(catalogInput)) {
      message.error(text.message17)
      return false
    }
    return true
  }

  /**新增数组分组 */
  const createCatalog = async () => {
    if (loading) return
    setLoading(true)
    const check = checkVarCatlogNameAble()
    if (check) {
      try {
        await createArrCatalogApi({ type: tabActiveValue, name: catalogInput })
        await init()
        message.success(text.popupText295)
      } catch (e) {
        console.error(e)
      }
    }
    setIsAddCatlog(false)
    setLoading(false)
  }

  /**删除数组分组 */
  const delCatalog = async () => {
    if (loading || !delCatalogId) return
    setLoading(true)
    try {
      await delArrCatalogApi(delCatalogId)
      await init()
      message.success(text.message5)
    } catch (e) {
      console.error(e)
    }
    setDelCatalogId('')
    setLoading(false)
  }

  /**删除变量 */
  const delVar = async () => {
    if (loading || !delVarId) return
    setLoading(true)
    try {
      await delArrVarApi(delVarId)
      await init()
      message.success(text.message5)
    } catch (e) {
      console.error(e)
    }
    setDelVarId('')
    setLoading(false)
  }


  /**创建\更新变量 */
  const createOrUpdateVar = async () => {
    if (loading) return
    setLoading(true)
    try {
      const data = { ...varItemData }
      if (!data.id) {
        await createArrVarApi({ ...data, type: tabActiveValue })
      } else {
        await editArrVarApi({ ...data })
      }
      await init()
      setIsFormOpen1(false)
      message.success(data.id ? text.popupText294 : text.popupText295)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  /**数组行数 */
  const modifyArr = async () => {
    if (loading || !selectCataLogId) return
    setLoading(true)
    try {
      await modifyArrApi({ catalogId: selectCataLogId, ...moreItemData })
      await init()
      setIsFormOpen2(false)
      message.success(text.popupText294)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const flagOptions = [
    { label: text.numericalValue, value: 1 },
    { label: text.chart, value: 2 },
  ];
  const options = [
    { label: text.fixed, value: 0 },
    { label: text.random, value: 1 },
  ];

  /**初始化 */
  const init = useCallback(async () => {
    if (listLoading) return
    setListLoading(true)
    try {
      const { data } = await queryArrListApi(tabActiveValue)
      const list = JSON.parse(data) as GroupItem<ArrayTableDataType>[];
      console.log(`----数组type ${tabActiveValue}`, list);
      setGroupList(list);
      if (list.length && !list.some((item) => item.id === selectCataLogId)) {
        setSelectCataLogId(list[0].id || '')
      }
    } catch (error) {
      console.error('-----error', error);
    }
    setListLoading(false)
  }, [tabActiveValue, listLoading, selectCataLogId]);

  useEffect(() => {
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabActiveValue])

  /**tab切换回调 */
  const tabOnChange = (key: string) => {
    if (disabled) return
    setGroupList([])
    setTabActiveValue(key);
    setSelectCataLogId('')
    setIsFormOpen1(false)
  }

  /**
   * jsx 结构
   */
  const columns: TableProps<ArrayTableDataType>['columns'] = [
    {
      title: text.popupText297,
      render: (value, record, index) => index,
      width: '20%'
    },
    {
      title: text.dataBtn11,
      render: (_, record) => (
        <>
          {record.valueType === 1
            ? (record.flag === 0 ? record.numberValue : `${record.randMin}-${record.randMax}`)
            : record.stringValue
          }
        </>
      ),
      width: '20%'
    },
    // {
    //   title: text.dataBtn12,
    //   key: 'useRecord',
    //   dataIndex: 'useRecord',
    // },
    {
      title: text.dataBtn13,
      width: '20%',
      render: (_, record) => <div className='ellipsis2' title={record.comment} >{record.comment}</div>
    },
    {
      title: text.dataBtn14,
      render: (_, record) => (
        <ConfigProvider theme={theme2}>
          <Space>
            <Button disabled={disabled} type='primary' onClick={() => { setVarItemData({ ...varItemDefaultData, ...record }); setIsFormOpen1(true) }} >{text.edit + ' '}</Button>
            <Button disabled={disabled} type='primary' onClick={() => { setDelVarId(record.id) }} >{text.delete + ' '}</Button>
          </Space>
        </ConfigProvider>
      ),
      width: '40%'
    },
  ];
  const DropdownItem = {
    items: [
      {
        key: '1',
        label: (<p><DeleteOutlined />{text.delete}</p>)
      },
    ],
    // onClick: handleGroup
  }

  
  /**是否可以提交 */
  const formCanSubmit = useMemo(()=>{
    /**随机数值 最小值大于最大值 */
    if(varItemData.valueType === 1 && varItemData.flag && varItemData.randMin > varItemData.randMax) return false
    return true
  },[varItemData])

  const TabContent = (<Flex className={style.content}>
    <div className={style.left}>
      <ul className={style.groupList}>
        {groupList.map((item) =>
          <li
            className={classNames(style.item, { [style.active]: selectCataLogId === item.id }, { [style.disabled]: (isFormOpen1 || isFormOpen2) && selectCataLogId !== item.id })}
            key={item.id}
          >
            <p onClick={() => !isFormOpen1 && item.id && setSelectCataLogId(item.id)} title={item.label}>
              {item.label}
            </p>
            {!isFormOpen1 && !disabled && <Dropdown menu={{ items: DropdownItem.items, onClick: () => { item.id && setDelCatalogId(item.id) } }}>
              <DownCircleFilled className={classNames(style.dropdownIcon, style.active)} />
            </Dropdown>}
          </li>)}
        {
          isAddCatlog && <li className={classNames(style.item)}>
            <Input disabled={loading} autoFocus onBlur={() => { createCatalog() }} onKeyDown={(e) => {
              if (loading) return
              if (e.key === 'Enter') {
                e.stopPropagation();
                createCatalog()
              }
              if (e.key === 'Escape') {
                e.stopPropagation();
                setIsAddCatlog(false)
              }
            }} maxLength={20} size='small' value={catalogInput} onChange={(e) => setCatalogInput(e.target.value.trim())} />
          </li>
        }
      </ul>
      <ConfigProvider theme={theme2}><Button type='primary' disabled={disabled || isFormOpen1} onClick={() => { setCatalogInput(''); setIsAddCatlog(true) }} className={style.addGroup}>{text.dataBtn20}</Button></ConfigProvider>
    </div>
    <div className={style.right}>
      <Table
        loading={listLoading}
        className={style.table}
        columns={columns}
        dataSource={showArrList}
        rowKey='id'
        pagination={false}
        scroll={{ y: 460 }}
      />
      {isFormOpen1 && <Form
        className={classNames(style.varEditBox, style.fromActive)}
        labelCol={{ span: 5 }}
      >
        <Form.Item
          label={text.type}
          required={true}
          rules={[{ required: true, message: text.message16 }]}
        >
          <Radio.Group
            disabled={!!varItemData.id}
            options={flagOptions}
            onChange={({ target: { value: valueType } }) => { setVarItemData(old => ({ ...old, valueType })) }}
            value={varItemData.valueType}
            optionType="button"
            buttonStyle="solid"
          />
        </Form.Item>
        <Form.Item
          label={text.set}
        >
          {
            varItemData.valueType === 1
              ? <>
                <Radio.Group
                  options={options}
                  onChange={({ target: { value: flag } }) => { setVarItemData(old => ({ ...old, flag })) }}
                  value={varItemData.flag}
                  optionType="button"
                  buttonStyle="solid"
                />
                {
                  varItemData.flag === 0
                    ? <AppInputNumber precision={undefined} maxLength={10} className={style.myDefaultInput} onChange={(numberValue) => { typeof numberValue === 'number' && setVarItemData(old => ({ ...old, numberValue })) }} value={varItemData.numberValue} />
                    : <>
                      <AppInputNumber maxLength={10} className={style.mySmallInput} onChange={(randMin) => { typeof randMin === 'number' && setVarItemData(old => ({ ...old, randMin })) }} value={varItemData.randMin}></AppInputNumber>
                      {text.go}
                      <AppInputNumber maxLength={10} min={varItemData.randMin} className={style.mySmallInput} onChange={(randMax) => { typeof randMax === 'number' && setVarItemData(old => ({ ...old, randMax })) }} value={varItemData.randMax}></AppInputNumber></>
                }
              </>
              : <>
                <Input maxLength={50} className={style.myDefaultInput} value={varItemData.stringValue} onChange={({ target: { value: stringValue } }) => { setVarItemData(old => ({ ...old, stringValue })) }} />
              </>
          }
        </Form.Item>
        <Form.Item
          label={text.dataBtn13}
        >
          <TextArea maxLength={100} className={style.myTextArea} onChange={({ target: { value: comment } }) => { setVarItemData(old => ({ ...old, comment })) }} value={varItemData.comment} />
        </Form.Item>
        <Form.Item wrapperCol={{ offset: 5, span: 16 }}>
          <Button loading={loading} onClick={() => !loading && formCanSubmit && createOrUpdateVar()} disabled={!formCanSubmit} className={style.myBtn} type="primary" htmlType="submit">
            {varItemData.id ? text.popupText72 : text.dataBtn19}
          </Button>
          <Button disabled={loading} onClick={() => { !loading && setIsFormOpen1(false) }}>
            {text.cancel}
          </Button>
        </Form.Item>
      </Form>}
    </div>
  </Flex>);
  const modalVarTabs = [
    {
      label: text.dataBtn4,
      key: '1',
      children: <div>
        <div className="desc">
          <i className="infoIcon"><InfoCircleFilled /></i>
          <span className={style.descText}>{text.dataDesc4}</span>
        </div>
        {TabContent}
      </div>
    },
    {
      label: text.dataBtn5,
      key: '2',
      children: <div>
        <div className="desc">
          <i className="infoIcon"><InfoCircleFilled /></i>
          <span className={style.descText}>{text.dataDesc5}</span>
        </div>
        {TabContent}
      </div>
    },
  ]

  return (
    <>
      <Modal
        open={open}
        onCancel={() => { !disabled && onCancel() }}
        title={text.dataBtn2}
        maskClosable={false}
        width={880}
        footer={null}
      >
        <div className={`${style.modalContent} ${style.varModalContent}`}>
          <Flex style={{position:'absolute',top:60,left:20,zIndex:99}}>
            <Button style={{marginRight:10}} disabled={disabled || !selectCataLogId || isFormOpen1 || isFormOpen2} onClick={() => { setVarItemData({ ...varItemDefaultData, catalogId: selectCataLogId }); setIsFormOpen1(true) }} type="primary" >{text.dataBtn17}</Button>
            <Button disabled={disabled || !selectCataLogId || isFormOpen1 || isFormOpen2} onClick={() => { setMoreItemData({ maxCount: showArrList.length >= 1 ? showArrList.length : 1, valueType: 1 }); setIsFormOpen2(true) }}  type="primary" >{text.dataBtn18}</Button>
          </Flex>
          <ConfigProvider theme={theme1}>
            <Tabs
              centered
              defaultActiveKey={tabActiveValue}
              onChange={tabOnChange}
              items={modalVarTabs}
            />
          </ConfigProvider>
        </div>
      </Modal>

      <DelModal open={!!delCatalogId || !!delVarId} onOk={() => {
        if (loading) return
        delCatalogId && delCatalog()
        delVarId && delVar()
      }} onCancel={() => {
        if (loading) return
        setDelCatalogId('')
        setDelVarId('')
      }} confirmLoading={loading} />
      <Modal
        centered={true}
        okText={text.confirm}
        cancelText={text.cancel}
        open={isFormOpen2}
        confirmLoading={loading}
        onOk={() => { !loading && modifyArr() }}
        onCancel={() => { !loading && setIsFormOpen2(false) }}
        cancelButtonProps={{ disabled: loading }}
        title={text.dataBtn18}
        width={500}
      >
        <div className={`${style.modalContent}`}>
          <Form labelCol={{ span: 5 }}>
            <Form.Item label={text.dataBtn21} >{selectItem?.label}</Form.Item>
            <Form.Item
              label={text.dataBtn22}
              required={true}
              rules={[{ required: true, message: text.message16 }]}
            >
              <Radio.Group
                options={flagOptions}
                onChange={({ target: { value: valueType } }) => setMoreItemData(old => ({ ...old, valueType }))}
                value={moreItemData.valueType}
                optionType="button"
                buttonStyle="solid"
              />
            </Form.Item>
            <Form.Item
              label={text.dataBtn23}
            >
              <AppInputNumber max={50} min={1} value={moreItemData.maxCount} onChange={(maxCount) => { typeof maxCount === 'number' && setMoreItemData(old => ({ ...old, maxCount })) }}></AppInputNumber>
            </Form.Item>
          </Form>
        </div>
      </Modal>
    </>

  )
}


const theme1: ThemeConfig = {
  components: {
    Tabs: {
      horizontalItemGutter: 0,
      horizontalItemPadding: "12px 30px",
      colorPrimary: "#FF2453"
    },
    "Table": {
      "headerBg": "rgb(255,235,239)",
      headerBorderRadius: 0,
      "cellPaddingInline": 20,
      "cellPaddingBlock": 13
    }
  }
}

const theme2: ThemeConfig = {
  token: {
    colorPrimary: "#4C4C4C"
  },
  components: {
    Button: {
      controlHeight: 32,
      colorPrimary: "rgb(240,240,240)",
      primaryColor: "rgb(54,54,54)",
      colorTextLightSolid: "rgb(54,54,54)",
      colorPrimaryHover: "rgb(226,226,226)",
      primaryShadow: "0 0px 0 rgba(0,0,0,0)",
      colorPrimaryActive: "#D5D5D5"
    }
  }
}
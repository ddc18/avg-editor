'use client'

import style from './page.module.scss';
import { message, Modal, Button, Tabs, Flex, Table, Input, Dropdown, Form, Radio, Select, ConfigProvider, Space } from 'antd';
import type { TableProps, ThemeConfig } from 'antd';
import {
  InfoCircleFilled,
  EditOutlined,
  DeleteOutlined,
  DownCircleFilled,
} from '@ant-design/icons';
import { useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type {
  ModalProps,
  GroupItem,
  VarTableDataType
} from '../../../../types/modalType';
import { varItemDefaultData } from '@/common/defaultData';
import DelModal from '../../modulePopup/DelModal';
import { checkVarNameAble } from '@/common/index';
import { createVarApi, createVarCatalogApi, delVarApi, delVarCatalogApi, editVarApi, moveVarApi, queryVarListApi, renameVarCatalogApi } from '@/app/api/var';
import classNames from 'classnames';
import AppInputNumber from '../../appInputNumber';

const { TextArea } = Input;


export default function DataVarModal(props: Omit<ModalProps, 'onOk'>) {
  const defaultName = "default"
  const { open, onCancel } = props;
  const text = useContext(LanguageContext);
  const [tabActiveValue, setTabActiveValue] = useState('1');
  const [listLoading, setListLoading] = useState(false)//列表获取loading
  const [loading, setLoading] = useState(false)//操作loading
  const [groupList, setGroupList] = useState<GroupItem<VarTableDataType>[]>([]);//变量分组列表
  const [isAddCatlog, setIsAddCatlog] = useState(false)//是否新增变量分组
  const [catalogInput, setCatalogInput] = useState('')//目录输入框内容
  const [delCatalogId, setDelCatalogId] = useState('')//删除目录ID
  const [delVarId, setDelVarId] = useState('')//删除变量ID
  const [renameCatalogId, setRenameCatalogId] = useState('')//重命名目录ID
  const [selectCataLogId, setSelectCataLogId] = useState('')//显示的变量目录ID
  const [isFormOpen, setIsFormOpen] = useState(false)//打开表单
  const [varItemData, setVarItemData] = useState<VarTableDataType & { toCatalogId?: string }>(varItemDefaultData);//表单信息

  /**禁止操作状态 */
  const disabled = loading || listLoading || isAddCatlog || !!renameCatalogId

  /**表单目录选项 */
  const groupNameOptions = useMemo(() => {
    return groupList.filter(item => !!item.id).map(item => {
      if (item.label === defaultName) {
        return { label: text.all, value: item.id!, disabled: item.label === defaultName && !!varItemData.id && varItemData.catalogId !== item.id }
      }
      return { label: item.label, value: item.id! }
    })
  }, [groupList, text.all, varItemData.id, varItemData.catalogId])

  /**变量列表 */
  const showVarList = useMemo(() => groupList.find(item => item.id === selectCataLogId)?.children || [], [groupList, selectCataLogId])

  /**表单类型选项 */
  const flagOptions = [
    { label: text.numericalValue, value: 1 },
    { label: text.chart, value: 2 },
  ];

  /**表单赋值选项 */
  const options = [
    { label: text.fixed, value: 0 },
    { label: text.random, value: 1 },
  ];

  /**初始化 */
  const init = useCallback(async () => {
    if (listLoading) return
    setListLoading(true)
    try {
      const { data } = await queryVarListApi(tabActiveValue);

      const list = JSON.parse(data) as GroupItem<VarTableDataType>[];
      if(tabActiveValue === '3') {
        setGroupList([...list]);
      } else {
        list.sort((a, b) => {
          if (a.label === defaultName) return -1;
          if (b.label === defaultName) return 1;
          return 1
        })
        console.log(`----变量type ${tabActiveValue}`, list);
        const defaultObj = list.find((obj: { label: string; }) => obj.label === defaultName);
  
        if (defaultObj) {
          // 遍历arr，将非"default"标签的children合并到"default"标签对象的children中
          list.forEach((obj: { label: string; children: any; }) => {
            if (obj.label !== defaultName) {
              defaultObj.children = defaultObj.children.concat(obj.children);
            }
          });
        }
  
        setGroupList([
          ...list
        ]);
        if (list.length && !list.some((item) => item.id === selectCataLogId)) { setSelectCataLogId(list[0].id || '') }
      }
      console.log('变量弹窗列表获取', list);
    } catch (error) {
      console.error('-----error', error);
    }
    setListLoading(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabActiveValue, text.all, listLoading,]);

  /**变量分组命名校验 */
  function checkVarCatlogNameAble(): boolean {
    //不能为空
    if (!catalogInput) {
      message.error(text.versionMsg1)
      return false
    }
    //已存在
    if (groupList.some(item => item.id === renameCatalogId ? false : item.label === catalogInput)) {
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

  /**新增变量分组 */
  const createCatalog = async () => {
    if (loading) return
    setLoading(true)
    const check = checkVarCatlogNameAble()
    if (check) {
      try {
        await createVarCatalogApi({ type: tabActiveValue, name: catalogInput })
        await init()
        message.success(text.popupText295)
      } catch (e) {
        console.error(e)
      }
    }
    setIsAddCatlog(false)
    setLoading(false)
  }

  /**删除变量分组 */
  const delCatalog = async () => {
    if (loading) return
    setLoading(true)
    try {
      await delVarCatalogApi(delCatalogId)
      await init()
      message.success(text.message5)
    } catch (e) {
      console.error(e)
    }
    setDelCatalogId('')
    setLoading(false)
  }

  /**重命名变量分组 */
  const renameVarCatalog = async () => {
    if (loading) return
    setLoading(true)
    const check = checkVarCatlogNameAble()
    if (check && !(groupList.find(item => item.id === renameCatalogId)?.label === catalogInput)) {
      try {
        await renameVarCatalogApi({ id: renameCatalogId, name: catalogInput })
        await init()
        message.success(text.popupText294)
      } catch (e) {
        console.error(e)
      }
    }
    setRenameCatalogId('')
    setLoading(false)
  }

  /**创建\更新变量 */
  const createOrUpdateVar = async () => {
    if (loading) return
    setLoading(true)
    try {
      const data = { ...varItemData }
      if (!data.id) {
        await createVarApi({ ...data, type: tabActiveValue })
      } else {
        await editVarApi({ ...data, toCatalogId: data.toCatalogId || data.catalogId })
      }
      await init()
      setIsFormOpen(false)
      message.success(data.id ? text.popupText294 : text.popupText295)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  /**删除变量 */
  const delVar = async () => {
    if (loading) return
    setLoading(true)
    try {
      await delVarApi(delVarId)
      await init()
      message.success(text.message5)
    } catch (e) {
      console.error(e)
    }
    setDelVarId('')
    setLoading(false)
  }

  /**移动变量 */
  const moveVar = async (varData: VarTableDataType, toCatalogId: string) => {
    const varCatalogdata = groupList.find(item => item.id === toCatalogId)
    const { id, key } = varData
    if (loading || !id || !varCatalogdata) return
    if (varCatalogdata.children.some(item => item.key === key)) {
      return message.error(text.popupText296)
    }
    setLoading(true)
    try {
      await moveVarApi({ id, toCatalogId })
      await init()
      message.success(text.popupText294)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  /**切换获取数据 */
  useEffect(() => {
    // if (tabActiveValue !== '3') init();
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabActiveValue])

  /**tab切换回调 */
  const tabOnChange = (key: string) => {
    if (disabled) return
    setGroupList([])
    setTabActiveValue(key);
    setSelectCataLogId('')
    setRenameCatalogId('')
    setIsFormOpen(false)
  }

  /**获取变量移动列表 */
  const getVarMoveDropDowmItems = (varId: string) => {
    return groupList.filter(item => item.label !== defaultName && item.id).map(item => ({
      key: item.id!,
      label: item.label,
      disabled: item.children.some(varData => varData.id === varId)
    }))
  }

  /**
   * jsx 结构
   */
  const columns: TableProps<VarTableDataType>['columns'] = [
    {
      title: text.dataBtn10,
      dataIndex: 'key',
      width: '20%'
    },
    {
      title: text.dataBtn11,
      width: '20%',
      render: (_, record) => (
        <>
          {record.valueType === 1
            ? (record.flag === 0 ? record.numberValue : `${record.randMin}-${record.randMax}`)
            : record.stringValue
          }
        </>
      ),
    },
    // {
    //   title: text.dataBtn12,
    //   key: 'useRecord',
    //   dataIndex: 'useRecord',
    // },
    {
      title: text.dataBtn13,
      dataIndex: 'comment',
      width: '20%',
      render: (_, record) => <div className='ellipsis2' title={record.comment}>{record.comment}</div>
    },
    {
      title: text.dataBtn14,
      render: (_, record) => (
        <ConfigProvider theme={theme2}>
          <Space>
            <Button disabled={disabled} type='primary' onClick={() => { setIsFormOpen(true); setVarItemData({ ...varItemDefaultData, ...record, toCatalogId: record.catalogId }) }} >{text.edit + ' '}</Button>
            <Dropdown disabled={disabled} menu={{ items: getVarMoveDropDowmItems(record.id), onClick: (e) => { !loading && moveVar(record, e.key) } }} placement="bottom" trigger={['click']}>
              <Button type='primary'>{text.popupText209 + ' '}</Button>
            </Dropdown>
            <Button disabled={disabled} type='primary' onClick={() => { setDelVarId(record.id) }} >{text.delete + ' '}</Button>
          </Space>
        </ConfigProvider>
      ),
      width: '40%'
    },
  ];

  /**表单分组下拉选项 */
  const DropdownItem = {
    items: [
      {
        key: '1',
        label: (<p><EditOutlined />{text.rename}</p>)
      },
      {
        key: '2',
        label: (<p><DeleteOutlined />{text.delete}</p>)
      },
    ],
    // onClick: handleGroup
  }


  /**表单变量名是否可用 */
  const varNameEnable = useMemo(() => varItemData.id || !varItemData.key || checkVarNameAble(varItemData.key), [varItemData])
  /**表单变量名是否重复 */
  const hasSameVarName = useMemo(() => {
    const catalogId = varItemData.id ? varItemData.toCatalogId : varItemData.catalogId
    const list = groupList.find(item => item.id === catalogId)?.children || []
    return list.filter(item => item.id !== varItemData.id && item.catalogId === catalogId).some(item => item.key === varItemData.key)
  }, [varItemData, groupList])

  /**表单名错误提示 */
  const varNameHelp = useMemo(() => {
    let str = ""
    if (!varNameEnable) return text.message17
    if (hasSameVarName) return text.popupText296
    return str
  }, [hasSameVarName, text.popupText296, text.message17, varNameEnable])

  /**是否可以提交 */
  const formCanSubmit = useMemo(()=>{
    /**随机数值 最小值大于最大值 */
    if(varItemData.valueType === 1 && varItemData.flag && varItemData.randMin > varItemData.randMax) return false
    /**名字不合法或重复 */
    if(!checkVarNameAble(varItemData.key) || hasSameVarName) return false
    return true
  },[hasSameVarName,varItemData])

  const sysColumns = [
    {
      title: text.dataBtn9,
      dataIndex: 'order',
    },
    {
      title: text.dataBtn10,
      dataIndex: 'key',
    },
    {
      title: text.dataBtn26,
      dataIndex: 'valutTypeText',
    },
    {
      title: text.dataBtn11,
      dataIndex: 'numberValue',
    },
    {
      title: text.dataBtn13,
      dataIndex: 'comment',
    }
  ];
  const sysDataSource = useMemo(() => {
    let newList: any[] = [];
    if(tabActiveValue === '3') {
      if(groupList.length > 0) {
        newList = groupList[0].children.map((item: any, index: number) => {
          switch (item.key) {
            case 'system_is_bought':
              return {
                order: index+1,
                key: item.key,
                valutTypeText: text.dataBtn26,
                numberValue: item.numberValue,
                comment: text.dataComment1
              }
            case 'system_language':
              return {
                order: index+1,
                key: item.key,
                valutTypeText: text.dataBtn26,
                numberValue: 1,
                comment: text.message44
              }
            default:
              return item
          }
          
        })
      }
    }
    return newList
  }, [groupList, tabActiveValue, text.dataBtn26, text.dataComment1, text.message44]);

  /**tab内容 */
  const TabContent = (<Flex className={style.content}>
    <div className={style.left}>
      <ul className={style.groupList}>
        {groupList.map((item, index) =>
          <li
            className={classNames(style.item, { [style.active]: selectCataLogId === item.id })}
            key={item.id || index}
          >
            {item.id !== renameCatalogId || item.label === defaultName
              ? <>
                <p onClick={() => item.id && setSelectCataLogId(item.id)} title={item.label === defaultName ? text.all : item.label}>
                  {item.label === defaultName ? text.all : item.label}
                </p>
                {!isFormOpen && item.label !== defaultName && !disabled && <Dropdown menu={{
                  items: DropdownItem.items, onClick: (info) => {
                    if (info.key === '1' && item.id) { setRenameCatalogId(item.id); setCatalogInput(item.label) }
                    if (info.key === '2' && item.id) { setDelCatalogId(item.id) }
                  }
                }}>
                  <DownCircleFilled className={style.dropdownIcon} />
                </Dropdown>}
              </>
              : <Input
                autoFocus
                onBlur={() => { !loading && renameVarCatalog() }}
                disabled={loading}
                onKeyDown={(e) => {
                  if (loading) return
                  if (e.key === 'Enter') {
                    e.stopPropagation();
                    renameVarCatalog()
                  }
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setRenameCatalogId('')
                  }
                }}
                onChange={(e) => setCatalogInput(e.target.value.trim())}
                maxLength={20}
                size='small'
                value={catalogInput} />
            }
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
      <ConfigProvider theme={theme2}><Button type='primary' disabled={disabled || isFormOpen} onClick={() => { setCatalogInput(''); setIsAddCatlog(true) }} className={style.addGroup}>{text.dataBtn16}</Button></ConfigProvider>
    </div>
    <div className={style.right}>
      <Table
        loading={listLoading}
        className={style.table}
        columns={columns}
        dataSource={showVarList}
        pagination={false}
        rowKey={(data) => `${data.id}${data.key}`}
        scroll={{ y: 460 }}
      />
      {isFormOpen && <Form
        className={classNames(style.varEditBox, style.fromActive)}
        labelCol={{ span: 5 }}
      >
        <Form.Item
          hasFeedback
          label={text.name}
          required={true}
          validateTrigger='onBlur'
          rules={[
            { required: true },
          ]}
          validateStatus={(varNameEnable && !hasSameVarName) ? '' : 'error'}
          help={varNameHelp}
        >
          <Input
            maxLength={20}
            disabled={!!varItemData.id}
            className={style.myInput}
            onChange={e => setVarItemData(old => ({ ...old, key: e.target.value.trim() }))}
            value={varItemData.key}
            autoFocus
          />
        </Form.Item>
        <Form.Item
          label={text.type}
          required={true}
          rules={[{ required: true, message: text.message16 }]}
        >
          <Radio.Group
            disabled={!!varItemData.id}
            options={flagOptions}
            onChange={(e) => { setVarItemData(old => ({ ...old, valueType: e.target.value })) }}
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
                  onChange={(e) => { setVarItemData(old => ({ ...old, flag: e.target.value })) }}
                  value={varItemData.flag}
                  optionType="button"
                  buttonStyle="solid"
                />
                {
                  varItemData.flag === 0
                    ? <AppInputNumber precision={undefined} maxLength={10} className={style.myDefaultInput} onChange={(numberValue) => { typeof numberValue === 'number' && setVarItemData(old => ({ ...old, numberValue })) }} value={varItemData.numberValue}></AppInputNumber>
                    : <>
                      <AppInputNumber maxLength={10} className={style.mySmallInput} onChange={(randMin) => { setVarItemData(old => ({ ...old, randMin })) }} value={varItemData.randMin}></AppInputNumber>
                      {text.go}
                      <AppInputNumber min={varItemData.randMin} maxLength={10} className={style.mySmallInput} onChange={(randMax) => { setVarItemData(old => ({ ...old, randMax })) }} value={varItemData.randMax}></AppInputNumber></>
                }
              </>
              : <>
                <Input maxLength={50} className={style.myDefaultInput} onChange={(e) => setVarItemData(old => ({ ...old, stringValue: e.target.value }))} value={varItemData.stringValue}></Input>
              </>
          }
        </Form.Item>
        <Form.Item label={text.catalog} >
          <Select
            className={style.myInput}
            onChange={(catalogId) => setVarItemData(old => ({ ...old, ...old.id ? { toCatalogId: catalogId } : { catalogId } }))}
            value={varItemData.id ? varItemData.toCatalogId : varItemData.catalogId}
            options={groupNameOptions} />
        </Form.Item>
        <Form.Item
          label={text.dataBtn13}
        >
          <TextArea maxLength={100} className={style.myTextArea} onChange={(e) => { setVarItemData(old => ({ ...old, comment: e.target.value })) }} value={varItemData.comment} />
        </Form.Item>
        <Form.Item wrapperCol={{ offset: 5, span: 16 }}>
          <Button loading={loading} onClick={() => !loading && formCanSubmit && createOrUpdateVar()} className={style.myBtn} disabled={!formCanSubmit} type="primary" htmlType="submit">
            {varItemData.id ? text.popupText72 : text.dataBtn3}
          </Button>
          <Button disabled={loading} onClick={() => { setIsFormOpen(false) }}>
            {text.cancel}
          </Button>
        </Form.Item>
      </Form>}
    </div>
  </Flex>);

  /**tab选项 */
  const modalVarTabs = [
    {
      label: text.dataBtn4,
      key: '1',
      children: <div>
        <div className="desc">
          <i className="infoIcon"><InfoCircleFilled /></i>
          <span className={style.descText}>{text.dataDesc1}</span>
        </div>
        {TabContent}
      </div>,
    },
    {
      label: text.dataBtn5,
      key: '2',
      children: <div>
        <div className="desc">
          <i className="infoIcon"><InfoCircleFilled /></i>
          <span className={style.descText}>{text.dataDesc2}</span>
        </div>
        {TabContent}
      </div>,
    },
    {
      label: text.dataBtn6,
      key: '3',
      children: <div style={{height: 536.8}}>
        <div className="desc">
          <i className="infoIcon"><InfoCircleFilled /></i>
          <span className={style.descText}>{text.dataDesc3}</span>
        </div>
        <Table dataSource={sysDataSource} columns={sysColumns} pagination={false}></Table>
      </div>,
    },
  ]

  return (
    <>
      <Modal
        open={open}
        onCancel={() => { !disabled && onCancel() }}
        title={text.dataBtn1}
        maskClosable={false}
        width={880}
        footer={null}
      >
        <div className={`${style.modalContent} ${style.varModalContent}`}>
          {/* 新建变量 */}
          {tabActiveValue !== '3' && <Button disabled={disabled || isFormOpen} onClick={() => { setIsFormOpen(true); setVarItemData({ ...varItemDefaultData, catalogId: selectCataLogId }) }} className={style.addBtn} type="primary">{text.dataBtn3}</Button>}
          <ConfigProvider theme={theme1}>
            <Tabs
              centered
              activeKey={tabActiveValue}
              onChange={tabOnChange}
              items={modalVarTabs}
            />
          </ConfigProvider>
        </div>
      </Modal>
      <DelModal open={!!delCatalogId || !!delVarId} onOk={() => {
        delCatalogId && delCatalog()
        delVarId && delVar()
      }} onCancel={() => {
        setDelCatalogId('')
        setDelVarId('')
      }} confirmLoading={loading}></DelModal>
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
      colorPrimaryActive: "#D5D5D5",
      paddingInline: 16,
    }
  }
}
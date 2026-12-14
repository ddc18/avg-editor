'use client'

import style from './page.module.scss';
import { Modal, Button, Tabs, Table, TableProps, Input, message, Flex, Form, ConfigProvider, ThemeConfig } from 'antd';
import { forwardRef, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { LanguageContext } from '@/app/context/languageContext';
import type { ModalProps } from '@/types/modalType';
import dayjs, { Dayjs } from 'dayjs'
import { EditOutlined } from '@ant-design/icons';
import classNames from 'classnames';
import { addVersionApi, delVersionApi, getVersionApi, renameVerisionApi, setVersionApi } from '@/app/api/version';
import { useModalContext } from '@/app/context/modalHooksContext';
type TableRowSelection<T> = TableProps<T>['rowSelection'];

/**使用备份弹窗 */
export default function OpenModal(props: ModalProps) {
  const ref = useRef<VersionTableRef>(null)//备份存档表格Ref
  const [loading, setLoading] = useState(false);//是否在加载
  const [hasSelect, setHasSelect] = useState(false);//是否可选中
  const [editing, setEditing] = useState(false);//是否在编辑

  const { open, onCancel } = props;
  const text = useContext(LanguageContext);

  const disabled = editing || loading
  /**弹窗选项 */
  const modalOpenTabs = [
    {
      label: text.saveBackups,
      key: '1',
      disabled
    },
    {
      label: text.history,
      key: '2',
      disabled
    },
  ];
  const [tabKey, setTabKey] = useState('1')//选中tabKey
  return (
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={() => { ref.current?.apply() }}
      onCancel={() => { !loading && !editing && onCancel() }}
      title={text.open}
      destroyOnClose
      width={800}
      cancelButtonProps={{ disabled: loading || editing }}
      okButtonProps={{ disabled: !hasSelect || editing, loading }}
    >
      <Tabs
        centered
        activeKey={tabKey}
        onChange={(key) => setTabKey(key)}
        items={modalOpenTabs}
      />
      <VersionTable type={+tabKey} ref={ref} onLoading={setLoading} hasSelect={setHasSelect} onEditing={setEditing} />

    </Modal>
  )
}

/**保存备份弹窗 */
export function OpenAddVersionModal(props: { open: boolean, onCancel: Function }) {
  const { open, onCancel } = props
  const text = useContext(LanguageContext);
  const ref = useRef<VersionTableRef>(null)//备份存档表格Ref
  const [canAdd, setCanAdd] = useState(false)//是否可新增
  const [loading, setLoading] = useState(false);//是否在加载
  const [editing, setEditing] = useState(false);//是否在编辑
  return <Modal
    okText={text.confirm}
    cancelText={text.cancel}
    open={open}
    destroyOnClose
    onCancel={() => { !loading && onCancel() }}
    title={text.saveBackups2}
    width={800}
    centered
    cancelButtonProps={{ disabled: loading || editing }}
    okButtonProps={{ disabled: !canAdd, loading }}
    onOk={() => { ref.current?.add() }}
  >
    <VersionTable type={1} onCanAdd={setCanAdd} ref={ref} onLoading={setLoading} onEditing={setEditing} />
  </Modal >
}

/**备份版本数据类型 */
interface VersionData {
  /**时间 */
  time: Dayjs,
  /**版本号 */
  version: string,
  /**版本名称 */
  name: string,
  /**类型 1 备份 2 历史版本*/
  type: number,
  /**是否是新增项 */
  isNew?: boolean,
}

/**备份存档表格参数类型 */
interface VersionTableProps {
  /**是否有选中 */
  // eslint-disable-next-line no-unused-vars
  hasSelect?: (flag: boolean) => void;

  /**是否可新增回调 */
  // eslint-disable-next-line no-unused-vars
  onCanAdd?: (flag: boolean) => void;

  /**展示的备份type 1 备份 2 历史版本*/
  type: number;

  /**加载中 */
  // eslint-disable-next-line no-unused-vars
  onLoading?: (flag: boolean) => void;

  /**编辑中 */
  // eslint-disable-next-line no-unused-vars
  onEditing?: (flag: boolean) => void;
}
/**备份存档表格Ref */
interface VersionTableRef { add: () => Promise<void>; apply: () => void; }

/**备份存档表格 */
const VersionTable = forwardRef<VersionTableRef, VersionTableProps>((props, ref) => {
  const { modal } = useModalContext();
  const max = 10;//最大条目
  const { hasSelect, onCanAdd, onLoading, type, onEditing } = props
  const isSelect = !!hasSelect;
  const isAdd = !!onCanAdd
  const text = useContext(LanguageContext);
  const [isInit, setIsInit] = useState(false);//是否初始化完成
  const [versionList, setVerisionList] = useState<VersionData[]>([])//版本列表
  const [loading, setLoading] = useState(true);//加载中

  const [addNameStr, setAddNameStr] = useState('');//新增版本名称
  const [renameStr, setRenameStr] = useState('')//重命名输入框内容
  const [editVersion, setEditVersion] = useState('')//正在编辑的版本号

  /**类型列表 */
  const filterList = useMemo(() => versionList.filter(item => item.type === type).sort((a, b) => b.time.valueOf() - a.time.valueOf()), [versionList, type])

  /**展示列表 */
  const showList = useMemo<VersionData[]>(() => {
    if (isInit && isAdd && filterList.length < max) return [{ name: '', time: dayjs(), type: 1, isNew: true, version: 'add' }, ...filterList]
    return filterList
  }, [filterList, isAdd, isInit])

  //通知外部组件loading状态
  useLayoutEffect(() => {
    onLoading?.(loading)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading])

  //通知外部组件编辑中状态
  useLayoutEffect(() => {
    onEditing?.(!!editVersion)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editVersion])

  //初始化数据
  const init = async () => {
    setLoading(true)
    try {
      const res = await getVersionApi()
      let data = res.data.map((item: any) => ({ ...item, time: dayjs(item.time) })) as VersionData[]
      setVerisionList(data)

      //设置新增版本名称
      if (isAdd && !isInit) {
        let index = 1;
        const nameList = data.map(item => item.name)
        while (nameList.includes(text.nameless + index)) { index++ }
        setAddNameStr(text.nameless + index)
      }

      setEditVersion('');
      setIsInit(true);
    } catch (e) {
      console.error('getVersionApi.error');
      console.error(e);
    }
    setLoading(false)
  }

  //初始化
  useEffect(() => {
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /**校验重命名规则 */
  function checkNameError(data: Pick<VersionData, 'isNew' | 'version'>): { error: boolean; msg: string } {
    const str = data.isNew ? addNameStr : renameStr;
    //不能为空
    if (!str) return { error: true, msg: text.versionMsg1 }
    //不能重名
    const nameList = filterList.filter(item => item.version !== data.version).map(item => item.name)
    if (nameList.includes(str)) return { error: true, msg: text.controlText2 }
    return { error: false, msg: '' }
  }

  /**重命名 */
  async function renameFn() {
    setLoading(true)
    try {
      await renameVerisionApi(renameStr, editVersion);
      message.success(text.popupText294);
      init()
    } catch (e) {
      console.error(e)
      setLoading(false);
    }
  }

  /**新增api */
  async function add() {

    try {
      setLoading(true)
      await addVersionApi(addNameStr);
      message.success(text.versionText3);
      init();
    } catch (e) {
      console.error(e)
      setLoading(false)
    }
  }

  /**删除api */
  async function delVerision(version: string, type: number) {
    try {
      setLoading(true)
      await delVersionApi(version, type);
      message.success(text.versionText4);
      init()
    } catch (e) {
      console.error(e)
      setLoading(false)
    }
  }

  /**使用备份 */
  async function recoverVerision() {
    if (!selectVersion?.version) return
    setLoading(true)
    try {
      await setVersionApi(selectVersion.version)
      location.reload()
    } catch (e) {
      console.error(e)
    }
    setLoading(false);
  }

  //对外暴露方法
  useImperativeHandle(ref, () => ({
    add,
    apply: () => {
      if (!selectVersion?.version) return;
      // 弹窗确认
      const { update } = modal.confirm({
        title: text.warning,
        content: <><div>{text.versionText1}&#34;{selectVersion.name}&#34;</div><div>{text.versionText2}</div></>,
        okText: text.confirm,
        cancelText: text.cancel,
        centered: true,
        maskClosable: false,
        cancelButtonProps: { disabled: false },
        okButtonProps: { loading: false },
        onOk: async () => {
          update({ cancelButtonProps: { disabled: true }, okButtonProps: { loading: true } })
          await recoverVerision()
        }
      })
    }
  }))

  /**表格columns */
  const columns: TableProps<VersionData>['columns'] = [
    //名字
    {
      width: '33%',
      render: (_, data) => {
        const isEdit = data.isNew || data.version === editVersion;
        if (!isEdit) {
          return <Flex align='center'>{data.name}
            {!editVersion && data.type === 1 && <Button type='link' onClick={(e) => {
              e.stopPropagation();
              setEditVersion(data.version);
              setRenameStr(data.name);
            }}><EditOutlined /></Button>}
          </Flex>
        }
        const errorData = checkNameError(data);
        return <Form.Item style={{ position: 'relative', top: 10 }} validateStatus={errorData.error ? 'error' : 'success'} help={errorData.msg}>
          <Input
            disabled={loading || (data.isNew ? !!editVersion : false)}
            autoFocus
            value={data.isNew ? addNameStr : renameStr}
            onChange={e => { const str = e.target.value.trim(); data.isNew ? setAddNameStr(str) : setRenameStr(str) }}
            onBlur={() => {
              if (data.isNew) return
              //校验不通过则重置
              errorData.error ? setEditVersion('') : renameFn();
            }}
            onKeyDown={e => {
              if (data.isNew) return
              //enter直接提交
              if (e.key === 'Enter') {
                e.stopPropagation();
                e.preventDefault();
                errorData.error ? setEditVersion('') : renameFn();
              }
              //esc直接退出
              if (e.key === 'Escape') {
                e.stopPropagation();
                e.preventDefault();
                setEditVersion('')
              }
            }}
          /></Form.Item>
      }
    },
    //时间
    { width: '33%', render: (_, data) => data.isNew ? text.justNow : data.time.format('YYYY-MM-DD HH:mm') },
    //删除按钮
    {
      width: '33%',
      render: (_, data) => (!editVersion && !data.isNew && data.type === 1) ? <ConfigProvider theme={theme2}><Button disabled={loading} style={{ float: 'right' }} onClick={() => {
        modal.confirm({
          centered: true,
          title: text.versionText5,
          content: `${text.versionText6} "${data.name}"`,
          okText: text.confirm,
          cancelText: text.cancel,
          maskClosable: true,
          onOk: () => delVerision(data.version, data.type)
        });
      }}>{text.delete}</Button></ConfigProvider> : null
    }]

  const [selectVersion, setSelectVersion] = useState<VersionData | null>(null)//选中的备份数据

  //显示类型更改清空选中
  useLayoutEffect(() => { setSelectVersion(null) }, [type])

  //选中回调
  useEffect(() => {
    hasSelect?.(!!selectVersion)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectVersion])

  /**table选中数据 */
  const rowSelection: TableRowSelection<VersionData> = useMemo(() => ({
    selectedRowKeys: [selectVersion?.version || ''],
    columnWidth: 0,
    type: 'radio',
    renderCell: () => <></>
  }), [selectVersion?.version])

  /**列表已满 */
  const listMax = filterList.length >= max;

  //是否可以新增
  useLayoutEffect(() => {
    onCanAdd?.(!loading && !listMax && !editVersion && !checkNameError({ isNew: true, version: '' }).error)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listMax, editVersion, addNameStr, loading])

  return <div style={{ height: 500, overflow: 'hidden auto' }}>
    <div style={{ minHeight: 500 }}>
      {isAdd && listMax && <div>{text.versionText7}</div>}
      <ConfigProvider theme={theme1}>
        <Table loading={loading} rootClassName={style.versionTable} rowClassName={classNames({ [style.selectMode]: isSelect })} onRow={(record) => ({
          onClick: () => {
            if (isSelect) {
              setSelectVersion(record)
            }
          },
        })} rowSelection={rowSelection} showHeader={false} rowKey={data => data.version} className={style.modalOpenList} columns={columns} dataSource={showList} pagination={false} />
      </ConfigProvider>
    </div>
  </div>
})

VersionTable.displayName = 'VersionTable'

const theme1: ThemeConfig = {
  components: {
    Table: {
      cellPaddingInline: 12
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
      defaultHoverColor: "rgb(113,113,113)",
      defaultHoverBorderColor: "rgb(113,113,113)",
      defaultBorderColor: "rgb(113,113,113)",
      defaultHoverBg: "rgb(240,240,240)",
      defaultActiveBg: "rgb(213,213,213)",
      defaultActiveBorderColor: "rgb(113,113,113)",
      defaultActiveColor: "rgb(113,113,113)"
    }
  }
}
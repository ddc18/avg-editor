import { editCheatConditonListApi, queryCheatConditonListApi } from "@/app/api/cheat";
import { LanguageContext } from "@/app/context/languageContext";
import { CheatCondition } from "@/types/modalType";
import { Button, Input, Modal, Space, Table, TableProps, message } from "antd"
import { FC, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import style from './page.module.scss';
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { createUuid } from "@/common";
import SetConditionModalByCode from "../../setConditionModalByCode";
import { useModalContext } from "@/app/context/modalHooksContext";
import { useAppDispatch } from "@/lib/hooks";
import { setCheatDetectList } from "@/lib/features/cheatDetect/cheatDetectSlice";

interface CheatConditionModalProps {
    onCancel: Function;
    open: boolean;
}
const initCheatItem: CheatCondition = { name: '', condition: '', id: '' }
const CheatConditionModal: FC<CheatConditionModalProps> = (props) => {
    const text = useContext(LanguageContext);
    const { modal } = useModalContext();
    const dispatch = useAppDispatch();
    const { onCancel, open } = props
    const [loading, setLoading] = useState(true);
    const [list, setList] = useState<CheatCondition[]>([])
    const [editItem, setEditItem] = useState<CheatCondition>({ ...initCheatItem })
    const [isModalSetConditionFlag, setIsModalSetConditionFlag] = useState(false);
    const renderList = useMemo<CheatCondition[]>(() => {
        if (editItem.id) {
            const nList = JSON.parse(JSON.stringify(list)) as CheatCondition[]
            const findItem = nList.find(item => item.id === editItem.id)
            if (findItem) {
                findItem.edit = true
            } else {
                nList.push({ ...editItem, edit: true })
            }
            return nList
        }
        return list
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [list, editItem.id])

    const getData = useCallback(async () => {
        try {
            let { data } = await queryCheatConditonListApi()
            setEditItem({ ...initCheatItem })
            let list: CheatCondition[] = []
            try {
                list = data ? JSON.parse(data) : []
            } catch (e) {
                console.error('cheat parse error')
                console.error(e)
            }
            setList(list)
            dispatch(setCheatDetectList(list))
        } catch (e) { console.error(e) }
        setLoading(false)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        getData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useLayoutEffect(() => {
        if (open) {
            setLoading(true)
            setList([])
            getData()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open])

    const columns: TableProps<CheatCondition>['columns'] = [
        // 名称
        {
            title: text.name,
            width: '30%',
            align: 'center',
            render: (_, data) => {
                if (data.edit) {
                    const { name } = editItem
                    return <Input autoFocus value={name} onChange={({ target: { value: name } }) => { setEditItem(old => ({ ...old, name })) }} />
                }
                return data.name
            }
        },
        //条件
        {
            title: text.condition,
            width: '50%',
            align: 'center',
            render: (_, data) => {
                if (data.edit) {
                    const { condition } = editItem
                    return <Button block onClick={() => { setIsModalSetConditionFlag(true) }}>{condition ? condition : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                }
                return data.condition
            }
        },
        //操作
        {
            title: text.dataBtn14,
            render: (_, data) => (<Space>
                {data.edit ? <>
                    <Button size="small" onClick={() => { setEditItem({ ...initCheatItem }) }}>{text.navBarBtn5 + ' '}</Button>
                    <Button size="small" type="primary" onClick={() => { save() }}>{text.save + ' '}</Button>
                </> : <>
                    <Button type="link" onClick={() => { setEditItem({ ...data }) }}><EditOutlined /></Button>
                    <Button type="link" onClick={() => {
                        modal.confirm({
                            centered: true,
                            title: text.warning,
                            content: text.UIDemoBtn21,
                            okText: text.confirm,
                            cancelText: text.cancel,
                            onOk: () => { del(data.id) }
                        })
                    }}><DeleteOutlined /></Button>
                </>
                }

            </Space>),
            width: '20%',
            align: 'center',
        },
    ];

    /**保存数据 */
    const save = async () => {
        if (loading) return
        const { name, condition, id } = editItem
        if (!name || !condition) {
            return message.error(text.versionMsg1)
        }
        const hasSameName = list.find(item => item.name === name && item.id !== editItem.id)
        if (hasSameName) {
            return message.error(text.controlText2)
        }
        const nlist = list.slice()
        const item = nlist.find(item => item.id === editItem.id)
        if (item) {
            item.name = name
            item.condition = condition
        } else {
            nlist.push({ name, condition, id })
        }
        const str = JSON.stringify(nlist)
        setLoading(true)
        try {
            await editCheatConditonListApi(str)
            await getData()
            message.success(text.message4)
        } catch (e) {
            console.error(e)
            setLoading(false)
        }
    }

    /**新增项 */
    const add = () => {
        if (list.length >= 10) {
            return message.error(text.cheatText2)
        }
        setEditItem({ ...initCheatItem, id: createUuid() })
    }

    /**删除项 */
    const del = async (id: string) => {
        const nlist = list.filter(item => item.id !== id)
        const str = JSON.stringify(nlist)
        setLoading(true)
        try {
            await editCheatConditonListApi(str)
            await getData()
            message.success(text.message5)
        } catch (e) {
            console.error(e)
            setLoading(false)
        }
    }
    return <>
        <Modal
            centered
            open={open}
            maskClosable={false}
            title={text.cheatJudge}
            onCancel={() => { !loading && onCancel() }}
            footer={null}
            width={700}
        >
            <div className={style.cheatModalContent}>
                <div className={style.content}>
                    <Space direction="vertical" className="w100p">
                        <div className="desc" style={{ marginBottom: 10 }}>{text.cheatText1}</div>
                        <Button disabled={loading || !!editItem.id} onClick={add}>{text.add}</Button>
                        <Table loading={loading} rowKey='id' columns={columns} dataSource={renderList} pagination={false} />
                    </Space>
                </div>
            </div>
        </Modal>
        {isModalSetConditionFlag && <SetConditionModalByCode code={editItem.condition} partVarOptions={[]} onOk={(condition) => { setEditItem(old => ({ ...old, condition })); setIsModalSetConditionFlag(false) }} onCancel={() => { setIsModalSetConditionFlag(false) }} />}
    </>
}
export default memo(CheatConditionModal)
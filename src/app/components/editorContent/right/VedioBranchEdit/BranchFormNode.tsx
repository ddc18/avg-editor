import { memo, useContext, useMemo, useState } from "react"
import style from './index.module.scss'
import { Button, Flex, Input, TreeSelect } from "antd"
import SetConditionModalByCode from "@/app/components/setConditionModalByCode"
import { LanguageContext } from "@/app/context/languageContext"
import { CloseCircleOutlined } from "@ant-design/icons"
import { useAppSelector } from "@/lib/hooks"
import { TabData } from "@/types/modalType"
import { vedioBranchEventName } from "@/common/event"
import { ConnectNode, VideoNode } from "@/types/vedioBranchType"
import { sendVideoEvent } from "./util"


interface RightFormProps {
    nodeData: VideoNode;
    nodeId: string;
    outputList?: { id: string, condition: string }[];
    updateForm: () => void;
}

interface ListData extends Exclude<TabData, 'children'> {
    disabled?: boolean
    children?: ListData[]
}
/**分支节点表单 */
const BranchFormNode = (props: RightFormProps) => {
    const { nodeData, nodeId, outputList } = props;

    const text = useContext(LanguageContext);
    const plotTreeListStr = useAppSelector((state) => state.home.plotTreeList);
    const plotTreeList = useMemo(() => {
        try {
            const list = JSON.parse(plotTreeListStr) as ListData[]
            const format = (inpList: ListData[]) => {
                inpList.forEach(item => {
                    if (item.children) {
                        item.disabled = true
                        item.children.length && format(item.children)
                    }
                })
            }
            format(list)
            return list
        } catch (e) {
            console.error(e)
        }
        return []
    }, [plotTreeListStr])

    // const nodeData = node?.data
    const [isNameEdit, setIsNameEdit] = useState(false)
    const [editOutputCondition, setEditOutputCondition] = useState<{ id: string, condition: string } | null>(null)

    const updateNodeData = (data: Partial<VideoNode>) => {
        sendVideoEvent(vedioBranchEventName.videoNodesDataUpdate, { arr: [{ id: nodeId, data }], needUpdate: true })
    }

    const updateOutput = (id: string, data: Partial<ConnectNode>) => {
        sendVideoEvent(vedioBranchEventName.conditionEdit, { id, data })
    }

    const nameUpdate = (title: string) => {
        updateNodeData({ title })
        setIsNameEdit(false)
    }
    return <>
        <div className={style.formView}>
            {/* 节点编辑 */}
            <div className={style.topTitle}>{text.videoBranch_editNode}</div>
            {/* 节点名 */}
            <Flex className={`${style.formItem}`} align="center">
                <div className={style.tl}>{text.nodeName}</div>
                {isNameEdit ? <Input onBlur={(e) => {
                    nameUpdate((e.target as HTMLInputElement).value)
                }} onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        nameUpdate((e.target as HTMLInputElement).value)
                    }
                    if (e.key === 'Escape') {
                        setIsNameEdit(false)
                    }
                }} autoFocus style={{ flex: 1 }} defaultValue={nodeData.title} /> : <>
                    <div className="ellipsis" style={{ flex: 1 }} title={nodeData.title}>{nodeData.title}</div>
                    <Button size="small" onClick={() => { setIsNameEdit(true) }}>{text.edit}</Button>
                </>
                }
            </Flex>
            {/* 绑定剧情 */}
            <Flex align='center' className={`${style.formItem}`}>
                <div className={style.tl}>{text.videoBranch_bindPlot}</div>
                <TreeSelect
                    showSearch
                    style={{ flex: 1, width: 0 }}
                    value={nodeData.to_resId}
                    dropdownStyle={{ maxHeight: 400, overflow: 'auto' }}
                    placeholder="Please select"
                    fieldNames={{
                        label: 'title',
                        value: 'key'
                    }}
                    treeDefaultExpandAll
                    onChange={(to_resId) => {
                        updateNodeData({ to_resId })
                    }}
                    treeData={plotTreeList}
                />
            </Flex>
            {/* 输出分支 */}
            <Flex align='flex-start' className={`${style.formItem}`} vertical>
                <div className={style.tl}>{text.videoBranch_outBranch}</div>
                <div style={{ width: '100%' }}>
                    {
                        outputList?.map((item, i) => <Flex align="center" key={item.id} style={{ marginBottom: 5 }}>
                            <div >
                                {text.condition}{i + 1}
                            </div>
                            <div style={{ flex: 1, width: 0, position: 'relative' }}>
                                <Button block title={item.condition} className="" onClick={() => {
                                    setEditOutputCondition(item)
                                }}>{item.condition ? <div className="ellipsis">{item.condition}</div> : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                                {item.condition && <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                                    updateOutput(item.id, { condition: '' })
                                }} />}
                            </div>

                            <Button size="small" onClick={() => {
                                sendVideoEvent(vedioBranchEventName.logicConditionDel, { nodeId, outputId: item.id })
                            }}>{text.delete}</Button>
                        </Flex>)
                    }
                    {/* 增加输出分支 */}
                    <Button block onClick={() => {
                        sendVideoEvent(vedioBranchEventName.logicConditionAdd, nodeId)
                    }}>{text.videoBranch_addOutputBranch}</Button>
                </div>
            </Flex>
        </div>
        {!!editOutputCondition && <SetConditionModalByCode code={editOutputCondition.condition} partVarOptions={[]} onOk={(condition) => { editOutputCondition?.id && updateOutput(editOutputCondition.id, { condition }); setEditOutputCondition(null) }} onCancel={() => { setEditOutputCondition(null) }} />}
    </>
}

export default memo(BranchFormNode)
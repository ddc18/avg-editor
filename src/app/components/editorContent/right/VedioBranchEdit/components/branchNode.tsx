import { memo, useContext, useMemo, useState } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Button, Flex, Input } from 'antd';
import classNames from 'classnames';
import { DeleteOutlined } from '@ant-design/icons';
import { vedioBranchEventName } from '@/common/event';
import { VideoNode } from '@/types/vedioBranchType';
import { LanguageContext } from '@/app/context/languageContext';
import { useAppSelector } from '@/lib/hooks';
import { TabData } from '@/types/modalType';
import { rectangularSelection } from '@codemirror/view';
import styles from './index.module.scss';
import { sendVideoEvent, ViewVideoLogicData } from '../util';
interface BranchNodeProps {
    data: ViewVideoLogicData;
    type?: string;
    id: string;
}

/**分支逻辑节点 */
function BranchNode(props: BranchNodeProps) {
    const text = useContext(LanguageContext);
    const plotTreeListStr = useAppSelector((state) => state.home.plotTreeList);
    const plotTreeList = useMemo(() => {
        try {
            const list = JSON.parse(plotTreeListStr) as TabData[]
            const format = (inpList: TabData[]) => {
                inpList.forEach(item => {
                    if (item.children) {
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

    let { data: { title, outPutList, to_resId, isVertical }, id, type } = props
    id = useMemo(() => id.replace('-logic', ''), [id])
    const plotName = useMemo(() => {
        let name = to_resId
        let find = false
        const findFn = (list: TabData[]) => {
            list.forEach(item => {
                if (find) rectangularSelection
                if (item.key === to_resId) {
                    find = true
                    name = item.title
                    return
                }
                if (item.children?.length) {
                    findFn(item.children)
                }
            })
        }
        findFn(plotTreeList)
        return name
    }, [to_resId, plotTreeList])
    function updateNode(data: Partial<VideoNode>) {
        sendVideoEvent(vedioBranchEventName.videoNodesDataUpdate, { arr: [{ id, data }], needUpdate: true })
    }

    const [isNameEdit, setIsNameEdit] = useState(false)

    const addOutput = () => {
        sendVideoEvent(vedioBranchEventName.logicConditionAdd, id)
    }
    return <Flex vertical className={classNames('branchNode', type, styles.branchNode)}>
        {/* 进入分支 竖版 */}
        {type === 'branchMiddle' && isVertical && <Flex vertical>
            <Handle
                type="target"
                position={Position.Top}
                id='logicTarget'
            />
            <div style={{ paddingTop: 5 }}>{text.videoBranch_enterBranch}</div></Flex>}
        <div className="nodeName">
            {type === 'branchStart' ? text.videoBranch_startNode : text.videoBranch_branchNode}
            <Handle
                id='viewToLogicTarget'
                type="target"
                className={styles.viewToLogicTarget}
                position={Position.Top}
                isConnectable={false}
            />
        </div>
        {/* 节点名 */}
        <Flex className='nodeTitleBlock' align='center' gap={5}>
            <div className='nodeTitleLabel'>{text.nodeName}</div>
            {isNameEdit ? <Input autoFocus style={{ flex: 1, width: 0 }}
                onBlur={(e) => {
                    const nTitle = (e.target as HTMLInputElement).value
                    nTitle !== title && updateNode({ title: nTitle })
                    setIsNameEdit(false)
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        const nTitle = (e.target as HTMLInputElement).value
                        nTitle !== title && updateNode({ title: nTitle })
                        setIsNameEdit(false)
                    }
                    if (e.key === 'Escape') {
                        setIsNameEdit(false)
                    }
                }} defaultValue={title} /> : <>
                <div className="ellipsis" style={{ flex: 1 }} title={title}>{title}</div>
                <Button size='small' onClick={() => { setIsNameEdit(true) }}>{text.edit + ' '}</Button>
            </>}
        </Flex>
        {/* 绑定剧情 */}
        <Flex className='nodeTitleBlock' align='center' gap={5}>
            <div className='nodeTitleLabel'>{text.videoBranch_bindPlot}</div>
            <div className="ellipsis" style={{ flex: 1, width: 0 }} title={plotName}>{plotName}</div>
        </Flex>
        {/* 进入分支 横版 */}
        {type === 'branchMiddle' && !isVertical && <Flex align='center' style={{ width: '100%' }}>
            <Handle
                type="target"
                position={Position.Left}
                id='logicTarget'
            />
            <div className="handler-text">{text.videoBranch_enterBranch}</div>
        </Flex>}
        {/* 输出分支 横版 */}
        {!isVertical && <Flex
            vertical
            style={{ width: '100%', position: 'relative' }}
            align='flex-end'
        >
            {outPutList.map((point, i) => <Flex align='center' key={point}>
                <div className="handler-text"><DeleteOutlined className='deleteOutputIcon' onClick={() => {
                    sendVideoEvent(vedioBranchEventName.logicConditionDel, { nodeId: id, outputId: point })
                }} />{text.videoBranch_outBranch}{i + 1}</div>
                <Handle
                    id={point}
                    type="source"
                    position={Position.Right}
                />
            </Flex>)}
        </Flex>}
        {/* 增加输出分支 */}
        <Button size='small' className='addOutputBtn nodrag' onClick={addOutput}>{text.videoBranch_addOutputBranch}</Button>
        {/* 竖版 增加输出分支 */}
        {isVertical && outPutList.length > 0 && <Flex vertical align='center' gap={5}>
            <div>
                {text.videoBranch_outBranch}
            </div>
            <Flex align='center' gap={5}>
                {outPutList.map((point, i) => <Flex vertical align='center' key={point}>
                    <Flex vertical align='center' ><DeleteOutlined onClick={() => {
                        sendVideoEvent(vedioBranchEventName.logicConditionDel, { nodeId: id, outputId: point })
                    }} />
                        <div >{i + 1}</div>
                    </Flex>
                    <Handle
                        id={point}
                        type="source"
                        position={Position.Bottom}
                    />
                </Flex>)}
            </Flex>
        </Flex>}
    </Flex>;
}

export default memo(BranchNode);

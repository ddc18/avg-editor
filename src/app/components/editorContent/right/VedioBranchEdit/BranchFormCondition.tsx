import { LanguageContext } from "@/app/context/languageContext";
import { vedioBranchEventName } from "@/common/event";
import { ConnectNode } from "@/types/vedioBranchType";
import { memo, useContext, useState } from "react";
import style from './index.module.scss'
import { Button, Flex } from "antd";
import SetConditionModalByCode from "@/app/components/setConditionModalByCode";
import { CloseCircleOutlined } from "@ant-design/icons";
import { sendVideoEvent } from "./util";

interface RightFormProps {
    nodeData: ConnectNode;
    nodeId: string;
    updateForm: () => void
}
/**分支节点表单 */
const BranchFormCondition = (props: RightFormProps) => {
    const { nodeData, nodeId } = props;

    const text = useContext(LanguageContext);

    const updateOutput = (data: Partial<ConnectNode>) => {
        sendVideoEvent(vedioBranchEventName.conditionEdit, { id: nodeId, data })
    }
    const [openCondition, setOpenCondition] = useState(false)
    return <>
        <div className={style.formView}>
            <div className={style.topTitle}>条件编辑</div>
            <Flex align="center" className={`${style.formItem}`}>
                <div className={style.tl}>{text.condition}</div>
                <div style={{ flex: 1, width: 0, position: 'relative' }}>
                    <Button block title={nodeData.condition} className="" onClick={() => {
                        setOpenCondition(true)
                    }}>{nodeData.condition ? <div className="ellipsis">{nodeData.condition}</div> : <span style={{ opacity: 0.5 }}>{text.not}</span>}</Button>
                    {nodeData.condition && <CloseCircleOutlined className={style.delConditionIcon} onClick={() => {
                        updateOutput({ condition: '' })
                    }} />}
                </div>
            </Flex>
        </div >
        {openCondition && <SetConditionModalByCode code={nodeData.condition} partVarOptions={[]} onOk={(condition) => { updateOutput({ condition }); setOpenCondition(false) }} onCancel={() => { setOpenCondition(false) }} />
        }
    </>
}

export default memo(BranchFormCondition)
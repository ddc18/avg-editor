import { LanguageContext } from "@/app/context/languageContext";
import { EditOutlined, ExpandOutlined, EyeInvisibleOutlined, EyeOutlined, FullscreenOutlined, SwapOutlined, ZoomInOutlined, ZoomOutOutlined } from "@ant-design/icons"
import { Panel, useReactFlow } from "@xyflow/react"
import { Button, Space } from "antd"
import { useContext } from "react";
import { sendVideoEvent } from "../util";
import { vedioBranchEventName } from "@/common/event";

interface ViewControlsProps {
    /* eslint-disable no-unused-vars*/
    isEditDefaultVideo: boolean;
    setIsEditDefaultVideo: (isEdit: boolean) => void;
    hiddenWindow: boolean;
    ToggleHiddenWindowView: (flag: boolean) => void;
    isEditLogic: boolean;
    ToggleLogicEdit: (flag: boolean) => void;
    /* eslint-enable no-unused-vars*/
}
/**预览控件 */
const ViewControls = (props: ViewControlsProps) => {
    const text = useContext(LanguageContext);
    const { isEditDefaultVideo, setIsEditDefaultVideo, ToggleHiddenWindowView, hiddenWindow, ToggleLogicEdit, isEditLogic } = props
    const { zoomIn, zoomOut, fitView, zoomTo } = useReactFlow();
    return <Panel position="bottom-left">
        <Space align="end">
            <Space.Compact direction="vertical">
                <Button title={text.videoBranch_zoomIn} onClick={() => { zoomIn() }}><ZoomInOutlined /></Button>
                <Button title={text.videoBranch_zoomOut} onClick={() => { zoomOut() }}><ZoomOutOutlined /></Button>
                <Button title={text.videoBranch_fitView} onClick={() => { fitView() }}><ExpandOutlined /></Button>
                <Button title={text.videoBranch_noResizeView} onClick={() => { zoomTo(1) }}><FullscreenOutlined /></Button>
                <Button type={isEditLogic ? 'primary' : 'default'} title={text.videoBranch_editLogic} onClick={() => { ToggleLogicEdit(!isEditLogic) }}><SwapOutlined /></Button>


                {hiddenWindow ?
                    <Button title={text.showWindowView} onClick={() => { ToggleHiddenWindowView(false) }}><EyeOutlined /></Button> :
                    <Button type='primary' title={text.hidenWindowView} onClick={() => { ToggleHiddenWindowView(true) }}><EyeInvisibleOutlined /></Button>
                }

                {!isEditDefaultVideo ?
                    <Button title={text.videoBranch_editDefaultNodeOption} onClick={() => { setIsEditDefaultVideo(true) }}><EditOutlined /></Button> :
                    <Button type='primary' title={text.videoBranch_outEditMode} onClick={() => { setIsEditDefaultVideo(false) }}><EditOutlined /></Button>
                }
            </Space.Compact>
            {isEditLogic && <Space.Compact direction="vertical">
                <Button title={text.videoBranch_resetLogicPosition} onClick={() => { 
                    sendVideoEvent(vedioBranchEventName.resetLogicNodePosition)
                 }}>R</Button>
            </Space.Compact>}
        </Space>
    </Panel>
}

export default ViewControls
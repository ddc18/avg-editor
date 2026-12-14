import { CSSProperties, FC, memo, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import SetConditionModalByCode from "../setConditionModalByCode";
import { LanguageContext } from "@/app/context/languageContext";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import classNames from "classnames";
import style from '@/app/components/modulePopup/page.module.scss';
import { CloseCircleOutlined } from "@ant-design/icons";
import { ModalProps } from "@/types/modalType";
import { Button, Checkbox, Flex, List, Modal, Skeleton, Tag, message } from "antd";
import { querySpineApi } from "@/app/api/spine";
import axios from "axios";
import { createUuid } from "@/common";
import { DndContext, DragEndEvent, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";

interface Item {
    id: string;
    name: string;
}

interface DraggableTagProps {
    tag: Item;
    i: number;
    onClose: Function;
}

const DraggableTag: FC<DraggableTagProps> = (props) => {
    const commonStyle: CSSProperties = {
        cursor: 'move',
        paddingRight: '20px'
    };
    const { tag, i, onClose } = props;
    const { listeners, transform, transition, isDragging, setNodeRef } = useSortable({ id: tag.id });

    const styleObj = transform
        ? {
            ...commonStyle,
            transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
            transition: isDragging ? 'unset' : transition, // Improve performance/visual effect when dragging
        }
        : commonStyle;

    return (
        <Tag title={tag.name} className={classNames(style.animateTag, 'ellipsis')} style={styleObj} ref={setNodeRef} {...listeners} >
            {i + 1}:{tag.name}<CloseCircleOutlined className={style.delIcon} onMouseDown={(e) => {
                e.stopPropagation();
                onClose()
            }} />
        </Tag>
    );
};


interface SpineOptionsModalProps extends Pick<ModalProps, 'open' | 'onCancel'> {
    spineId?: string;
    partVarOptions: any[];
    //0选择皮肤,1选择动作
    mode: number;
    /**选中皮肤确定回调 */
    // eslint-disable-next-line no-unused-vars
    onSelectSkin?: (skinList: { action_name: string, upFunc: string }[]) => void;
    /**选中动作确定回调 */
    // eslint-disable-next-line no-unused-vars
    onSelectAnimate?: (actionList: string[]) => void;
    /**已选中的皮肤列表 */
    selectSkinList?: { action_name: string, upFunc: string }[];
    /**已选中的动作列表 */
    selectAnimateList?: string[]
}

const SpineOptionsModal = (props: SpineOptionsModalProps) => {
    const { open, mode, onCancel, partVarOptions, onSelectSkin, onSelectAnimate } = props
    const text = useContext(LanguageContext);
    const isOpen = useMemo(() => open && (mode === 0 || mode === 1), [open, mode])
    const [loading, setLoading] = useState(false)
    const [spineId, setSpineId] = useState(props.spineId)
    const [spineData, setSpineData] = useState<null | { skins: { action_name: string, id: number, upFunc: string, checked: boolean }[], animations: string[] }>(null)
    const [notSelectAnimateList, setNotSelectAnimateList] = useState<string[]>([])//未选择的动作列表
    const [selectAnimateList, setSelectAnimateList] = useState<Item[]>([])//已选中的动作列表
    const [editConditionSkinsName, setEditConditionSkinsName] = useState('')//编辑皮肤名
    const editSkinData = useMemo(() => spineData?.skins.find(item => item.action_name === editConditionSkinsName), [editConditionSkinsName, spineData?.skins])
    useLayoutEffect(() => {
        if (isOpen && spineData) {
            setSpineData(data => data ? {
                ...data,
                skins: data.skins.map((item) => {
                    const data = props.selectSkinList?.find(_item => _item.action_name === item.action_name)
                    let upFunc = ''
                    if (data) {
                        upFunc = typeof data.upFunc === 'string' ? data.upFunc : ''
                        if (!upFunc) { upFunc = typeof (data.upFunc as any)?.code === 'string' ? (data.upFunc as any).code : '' }
                        if (!upFunc) { upFunc = typeof (data as any)?.upAny === 'string' ? (data as any).upAny : '' }
                    }
                    return { ...item, upFunc, checked: !!data }
                })
            } : data)
            const notSelectAnimateList = spineData.animations.slice()
            let selectAnimateList: string[] = []
            props.selectAnimateList?.forEach(item => {
                const index = notSelectAnimateList.findIndex(_item => _item === item)
                if (index !== -1) {
                    selectAnimateList = [...selectAnimateList, ...notSelectAnimateList.splice(index, 1)]
                }
            })
            setNotSelectAnimateList(notSelectAnimateList)
            setSelectAnimateList(selectAnimateList.map(name => ({ name, id: createUuid() })))
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen])

    useEffect(() => {
        if (props.spineId && spineId !== props.spineId) {
            setSpineId(props.spineId)
            setSpineData(null)
        }
    }, [props.spineId, spineId])

    const getSpineData = async (spineId: string) => {
        if (loading) return
        setLoading(true)
        try {
            let jsonData: any = {}
            try {
                const { data: resData } = await querySpineApi(spineId)
                const { data: jsonData1 } = await axios.get(resData.jsonUrl)
                jsonData = jsonData1
            } catch (e) {
                //spine json获取失败
                message.error(text.popupText363)
                setLoading(false)
                onCancel()
                return
            }
            let skins: { action_name: string; id: number; upFunc: string; checked: boolean }[] = []
            if (jsonData?.skins instanceof Array && jsonData?.skins.length) {
                skins = (jsonData.skins as any[]).map((item, id) => {
                    const data = props.selectSkinList?.find(_item => _item.action_name === item.name)
                    return {
                        action_name: item.name, id, upFunc: (() => {
                            let code = ''
                            if (data) {
                                code = typeof data.upFunc === 'string' ? data.upFunc : ''
                                if (!code) { code = typeof (data.upFunc as any)?.code === 'string' ? (data.upFunc as any).code : '' }
                                if (!code) { code = typeof (data as any)?.upAny === 'string' ? (data as any).upAny : '' }
                            }
                            return code
                        })(), checked: !!data
                    }
                })
            } else {
                const names = Object.keys(jsonData?.skins || {})
                skins = names.map((item, id) => {
                    const data = props.selectSkinList?.find(_item => _item.action_name === item)
                    return {
                        action_name: item, id, upFunc: (() => {
                            let code = ''
                            if (data) {
                                code = typeof data.upFunc === 'string' ? data.upFunc : ''
                                if (!code) { code = typeof (data.upFunc as any)?.code === 'string' ? (data.upFunc as any).code : '' }
                                if (!code) { code = typeof (data as any)?.upAny === 'string' ? (data as any).upAny : '' }
                            }
                            return code
                        })(), checked: !!data
                    }
                })
            }
            const animations = Object.keys(jsonData.animations)
            setSpineData({ skins, animations })
            const notSelectAnimateList = animations.slice()
            let selectAnimateList: string[] = []
            props.selectAnimateList?.forEach(item => {
                const index = notSelectAnimateList.findIndex(_item => _item === item)
                if (index !== -1) {
                    selectAnimateList = [...selectAnimateList, ...notSelectAnimateList.splice(index, 1)]
                }
            })
            setNotSelectAnimateList(notSelectAnimateList)
            setSelectAnimateList(selectAnimateList.map(item => ({ name: item, id: createUuid() })))
        } catch (e) {
            message.error(text.popupText342)
            console.error(e)
            onCancel()
        }
        setLoading(false)
    }
    useEffect(() => {
        if (spineId && spineId === props.spineId && !spineData && isOpen) {
            getSpineData(spineId)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [props.spineId, isOpen, spineId])

    const upDateSkinsList = (inpData: { upFunc?: string, checked?: boolean }, name: string) => {
        setSpineData(data => data ? {
            ...data,
            skins: data.skins.map(item => item.action_name === name ? {
                ...item, ...inpData
            } : item)
        } : data)
    }

    const sensors = useSensors(useSensor(PointerSensor));

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over) {
            return;
        }
        if (active.id !== over.id) {
            setSelectAnimateList((data) => {
                const oldIndex = data.findIndex((item) => item.id === active.id);
                const newIndex = data.findIndex((item) => item.id === over.id);
                if (oldIndex === -1 || newIndex === -1) return data
                return arrayMove(data, oldIndex, newIndex);
            });
        }
    };
    return <>
        <Modal
            open={isOpen}
            centered
            okText={text.confirm}
            cancelText={text.cancel}
            title={mode === 0 ? text.selectSkin : text.selectAction}
            onCancel={() => {
                !loading && onCancel()
            }}
            onOk={() => {
                if (loading || !spineData) return
                if (mode === 0) {
                    onSelectSkin?.(spineData.skins.filter(item => item.checked))
                }
                if (mode === 1) {
                    onSelectAnimate?.(selectAnimateList.map(item => item.name))
                }
            }}
            width={800}
            maskClosable={false}
            okButtonProps={{ loading }}
            cancelButtonProps={{ disabled: loading }}
        >
            <div className={style.spineOptionsModal} style={{ minHeight: 500 }}>
                {loading ? <Skeleton active /> : <div />}
                {!loading && <>
                    {spineData ? <>
                        {mode === 0 && <div style={{ height: 500, overflow: 'hidden scroll' }}>
                            <List
                                // bordered
                                dataSource={spineData.skins}
                                renderItem={(item) => (
                                    <List.Item>
                                        <Flex align="center" style={{ width: '100%' }}>
                                            <Checkbox checked={item.checked} onChange={(e) => {
                                                upDateSkinsList({ checked: e.target.checked }, item.action_name)
                                            }} style={{ flex: 1 }}>{item.action_name}</Checkbox>
                                            <div style={{ position: 'relative', width: 300, marginRight: 100 }}>
                                                <Button className="ellipsis" block title={item.upFunc} onClick={() => { setEditConditionSkinsName(item.action_name) }}>{item.upFunc || text.popupText113}</Button>
                                                {item.upFunc && <Button type="link" style={{ position: 'absolute', right: -40 }} onClick={() => { upDateSkinsList({ upFunc: '' }, item.action_name) }}><CloseCircleOutlined /></Button>}
                                            </div>
                                        </Flex>
                                    </List.Item>
                                )}
                            />
                        </div>}
                        {mode === 1 && <>
                            <div style={{ borderBottom: '1px solid #EEEEEE' }}>
                                <div>{text.popupText335}</div>
                                <div style={{ height: 230, overflow: 'hidden scroll' }}>
                                    {selectAnimateList.length ? <DndContext sensors={sensors} onDragEnd={handleDragEnd} collisionDetection={closestCenter}>
                                        <SortableContext items={selectAnimateList} strategy={horizontalListSortingStrategy}>
                                            <Flex gap="4px" wrap="wrap">
                                                {selectAnimateList.map((item, i) => (
                                                    <DraggableTag tag={item} i={i} key={item.id} onClose={() => {
                                                        const name = item.name
                                                        setNotSelectAnimateList(list => [...list.filter(item => item !== name), name])
                                                        setSelectAnimateList(list => [...list.filter(item => item.name !== name)])
                                                    }} />
                                                ))}
                                            </Flex>
                                        </SortableContext>
                                    </DndContext> : < List />}
                                </div>
                            </div>
                            <div >
                                <div>{text.popupText336}</div>
                                <div style={{ height: 230, overflow: 'hidden scroll', }}>
                                    {notSelectAnimateList.length ? <Flex gap="4px" wrap="wrap">
                                        {notSelectAnimateList.map((name, i) => (
                                            <Tag title={name} className={classNames(style.animateTag, 'ellipsis')} key={i} onClick={() => {
                                                setSelectAnimateList(list => [...list.filter(item => item.name !== name), { name, id: createUuid() }])
                                                setNotSelectAnimateList(list => list.filter(item => item !== name))
                                            }}>{name}</Tag>
                                        ))}
                                    </Flex> : < List />}
                                </div>
                            </div>

                        </>}
                    </> : <List dataSource={[]} />}
                </>}

            </div>
        </Modal>
        {editSkinData && <SetConditionModalByCode partVarOptions={partVarOptions} code={editSkinData.upFunc} onOk={(upFunc) => { upDateSkinsList({ upFunc }, editConditionSkinsName); setEditConditionSkinsName('') }} onCancel={() => { setEditConditionSkinsName('') }} />}
    </>
}

export default memo(SpineOptionsModal)
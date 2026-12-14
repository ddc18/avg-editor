import { LanguageContext } from "@/app/context/languageContext";
import { GroupChildrenItem, GroupItem } from "@/types/modalType";
import { Flex, Form, GetProp, Image, Modal, Select, Skeleton, Space, Upload, UploadFile, UploadProps, message } from "antd"
import { ReactElement, memo, useCallback, useContext, useEffect, useMemo, useState } from "react";
import style from './page.module.scss';
import { CheckCircleFilled, PlusOutlined } from "@ant-design/icons";
import { createSpineApi, editSpineApi, querySpineApi } from "@/app/api/spine";
import { uploadApi } from "@/app/api/file";
import { resourceMoveApi } from "@/app/api/resource";
import axios from "axios";
import { useAppDispatch } from "@/lib/hooks";
import { fetchResourceInfo } from "@/lib/features/resource/reducers";
import { store } from "@/lib/store";
import { readImageDimensions } from '@/common';

type FileType = Parameters<GetProp<UploadProps, 'beforeUpload'>>[0];

const coverExt = ['jpeg', 'jpg', 'png']
const atlasExt = ['atlas', 'txt']

interface SpineUploadProps {
    onOk?: () => void;
    onCancel?: () => void;
    list: GroupItem<GroupChildrenItem>[]
    defaultIndex?: number;
    editSpineId?: string;
}
const SpineUpload = (props: SpineUploadProps) => {
    const dispatch = useAppDispatch()
    const { onOk, onCancel, list, defaultIndex } = props
    const [editSpineId] = useState(props.editSpineId)
    const [initLoading, setInitLoading] = useState(!!editSpineId)
    const [loading, setLoading] = useState(false)
    const text = useContext(LanguageContext);
    const [spineId, setSpineId] = useState('')
    const myGroupNameList = useMemo(() => list.map((item) => ({ label: item.label === 'default' ? text.default : item.label, value: item.label })), [list, text.default])
    const [groupName, setGroupName] = useState<string>(myGroupNameList[defaultIndex || 0]?.value || '')
    const [coverFile, setCoverFile] = useState<UploadFile & { file?: File, id?: string } | null>(null)//封面图片文件
    const [atlasFile, setAtlasFile] = useState<UploadFile & { file?: File, id?: string, pngs: string[] } | null>(null)//atlas文件
    const [jsonFile, setJsonFile] = useState<UploadFile & { file?: File, id?: string, data: { width: number, height: number } } | null>(null)//json文件
    const [pngFileList, setPngFileList] = useState<(UploadFile & { file?: File, id?: string })[]>([])//png图集

    //获取已有spine素材信息
    const querySpine = async (id: string) => {
        try {
            const { data: resData } = await querySpineApi(id)
            if (resData.cover && resData.coverUrl) {
                const name = resData.coverUrl.split('/').pop()
                setCoverFile({ uid: 'cover', id: resData.cover, name, url: resData.coverUrl })
            }

            if (resData.atlas && resData.atlasUrl) {
                const name = resData.atlasUrl.split('/').pop()
                const atlasFile = await axios.get(resData.atlasUrl)
                const pngs = (atlasFile.data as string).split('\n').map(item => item.trim()).filter(item => {
                    const extName = (item.split('.').pop() || '').toLocaleLowerCase()
                    return extName === 'png'
                })
                setAtlasFile({ uid: 'atlas', id: resData.atlas, name, pngs })
            }
            if (resData.json && resData.jsonUrl) {
                const name = resData.jsonUrl.split('/').pop()
                setJsonFile({ uid: 'json', id: resData.json, name, data: { width: resData.width, height: resData.height } })
            }
            setPngFileList((resData.pics as string[]).map((id, i) => {
                const url: string = resData.picUrls[i]
                const name = (url || '').split('/').pop() || ''
                return { uid: 'png' + i, id, name, url }
            }))
            // console.log('resData', resData)
        } catch (e) {
            console.error(e)
        }
        setInitLoading(false)
    }

    useEffect(() => {
        initLoading && editSpineId && querySpine(editSpineId)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initLoading])

    const pngFormItemProps = useMemo(() => {
        if (!atlasFile?.pngs.length) return null
        let props: null | { help: string } = null
        const notUploadPngs = atlasFile.pngs.filter(pngName => !pngFileList.find(item => item.name === pngName))
        if (notUploadPngs.length) {
            //需要上传图片文件xxx
            props = { help: `${text.spineUpload_msg1}【${notUploadPngs.join(' , ')}】` }
        }
        return props
    }, [pngFileList, atlasFile?.pngs, text.spineUpload_msg1])
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewImage, setPreviewImage] = useState('');

    const getBase64 = useCallback((file: FileType): Promise<string> =>
        new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = (error) => reject(error);
        }), [])
    const handlePreview = async (file: UploadFile) => {
        if (!file.url && !file.preview) {
            file.preview = await getBase64(file.originFileObj as FileType);
        }
        setPreviewImage(file.url || (file.preview as string));
        setPreviewOpen(true);
    };
    const uploadButton = (
        <button style={{ border: 0, background: 'none' }} type="button">
            <PlusOutlined />
            <div style={{ marginTop: 8 }}>{text.upload}</div>
        </button>
    );
    const canSubmit = useMemo(() => !!jsonFile && !!atlasFile?.pngs.length && !!coverFile && !pngFormItemProps, [pngFormItemProps, atlasFile, coverFile, jsonFile])

    const itemRender = (originNode: ReactElement, file: UploadFile) => {
        return <div style={{ height: '100%', position: 'relative' }}>
            {originNode}
            <div style={{ position: 'absolute', bottom: 0, right: 0, pointerEvents: 'none' }}>
                {(file as any).id && <CheckCircleFilled style={{ color: "#52C41A" }} />}
            </div>
        </div>
    }

    const handleOk = async () => {
        if (!canSubmit) return
        if (loading) return
        setLoading(true)
        try {
            let id = spineId || editSpineId || ''
            let cover = coverFile?.id || ''
            let atlas = atlasFile?.id || ''
            let json = jsonFile?.id || ''
            const pics: string[] = []
            const width = jsonFile!.data.width
            const height = jsonFile!.data.height
            //没有创建组,先创建组
            if (!id) {
                const { data: spineId } = await createSpineApi()
                id = spineId
                setSpineId(spineId)
            }
            //封面上传
            if (coverFile?.file && !cover) {
                try {
                    const resData = await uploadApi({
                        file: coverFile.file,
                        onUploadProgress: (percent) => { setCoverFile(obj => obj ? { ...obj, status: 'uploading', percent } : null) }
                    })
                    setCoverFile(obj => obj ? { ...obj, id: resData.id, status: 'done' } : null)
                    cover = resData.id
                } catch (e) {
                    setCoverFile(obj => obj ? { ...obj, status: 'done' } : null)
                    throw e
                }
            }
            //atlas文件上传
            if (atlasFile?.file && !atlas) {
                try {
                    const resData = await uploadApi({
                        file: atlasFile.file,
                        type: '2',
                        spineId: id,
                        onUploadProgress: (percent) => { setAtlasFile(obj => obj ? { ...obj, status: 'uploading', percent } : null) }
                    })
                    setAtlasFile(obj => obj ? { ...obj, id: resData.id, status: 'done' } : null)
                    atlas = resData.id
                } catch (e) {
                    setAtlasFile(obj => obj ? { ...obj, status: 'done' } : null)
                    throw e
                }
            }
            //json文件上传
            if (jsonFile?.file && !json) {
                try {
                    const resData = await uploadApi({
                        file: jsonFile.file,
                        type: '2',
                        spineId: id,
                        onUploadProgress: (percent) => { setJsonFile(obj => obj ? { ...obj, status: 'uploading', percent } : null) }
                    })
                    setJsonFile(obj => obj ? { ...obj, id: resData.id, status: 'done' } : null)
                    json = resData.id
                } catch (e) {
                    setJsonFile(obj => obj ? { ...obj, status: 'done' } : null)
                    throw e
                }
            }
            //png图集上传
            const pngs = atlasFile?.pngs || []
            for (let i = 0; i < pngs.length; i++) {
                const fileName = pngs[i]
                const { file, id: imgId } = pngFileList.find(item => item.name === fileName) || {}
                if (imgId) {
                    pics.push(imgId)
                    continue;
                }
                if (file) {
                    try {
                        const resData = await uploadApi({
                            file,
                            type: '2',
                            spineId: id,
                            onUploadProgress: (percent) => {
                                setPngFileList(list => list.map((item) => item.name === fileName ? { ...item, status: 'uploading', percent } : item))
                            }
                        })
                        setPngFileList(list => list.map((item) => item.name === fileName ? { ...item, id: resData.id, status: 'done' } : item))
                        pics.push(resData.id)
                    } catch (e) {
                        setPngFileList(list => list.map((item) => item.name === fileName ? { ...item, status: 'done' } : item))
                        throw e
                    }
                }
            }
            //编辑spine组信息
            await editSpineApi({ cover, atlas, json, pics: pics.join(';'), width, height, id })
            if (!editSpineId) {
                await resourceMoveApi({ type: 8, catalog: groupName, imageIds: id })
            }
            //本地缓存素材有使用该spine,更新预览素材
            store.getState().resource.data[id] && dispatch(fetchResourceInfo({ ids: [id], force: true }))
            message.success(editSpineId ? text.popupText294 : text.popupText295)
            onOk?.()
        } catch (e) {
            console.error(e)
        }
        setLoading(false)
    }
    return <Modal
        okText={text.confirm}
        cancelText={text.cancel}
        open
        onOk={handleOk}
        onCancel={() => { !loading && onCancel?.() }}
        title={editSpineId ? text.editSpine : text.uploadSpine}
        width={1000}
        maskClosable={false}
        centered
        cancelButtonProps={{
            disabled: loading
        }}
        okButtonProps={{
            disabled: !canSubmit,
            loading
        }}
    >
        <div style={{ minHeight: 321 }}>
            {!initLoading ? <Form layout="vertical">
                {!editSpineId && <Space className={style.top} style={{ marginBottom: 20 }}>
                    {text.personMetaText4}
                    <Select
                        style={{ width: 150 }}
                        value={groupName}
                        options={myGroupNameList}
                        onChange={setGroupName}
                    />
                </Space>}
                <Flex wrap="wrap" style={{ marginBottom: 20 }}>
                    {/* 上传检视封面 */}
                    <Form.Item style={{ marginRight: 50 }} label={text.spineUpload_msg2} required {...coverFile ? null : { help: text.spineUpload_msg3, validateStatus: "error" }}>
                        <div style={{ minHeight: 102 }}>
                            <Upload
                                accept={coverExt.map(item => `.${item}`).join(',')}
                                listType="picture-card"
                                fileList={coverFile ? [coverFile] : []}
                                beforeUpload={async (file) => {
                                    const extName = (file.name.split('.').pop() || '').toLocaleLowerCase()
                                    if (!coverExt.includes(extName)) {
                                        //只允许上传jpeg,jpg,png格式的图片文件作为检视封面
                                        message.error(text.spineUpload_msg4)
                                        return false
                                    }
                                    const url = await getBase64(file as FileType)
                                    setCoverFile({ url, uid: file.uid, name: file.name, file })
                                    console.log('file', file)
                                    return false
                                }}
                                onRemove={() => {
                                    setCoverFile(null)
                                }}
                                onPreview={handlePreview}
                                itemRender={itemRender}
                            >
                                {coverFile ? null : uploadButton}
                            </Upload>
                        </div>
                    </Form.Item>
                    {/* 上传atlas或者txt文件 */}
                    <Form.Item style={{ marginRight: 50 }} label={text.spineUpload_msg5} required {...atlasFile ? null : { help: text.spineUpload_msg6, validateStatus: "error" }} {...atlasFile?.pngs.length === 0 ? { help: text.spineUpload_msg7, validateStatus: "error" } : null}>
                        <div style={{ minHeight: 102 }}>
                            <Upload
                                accept={atlasExt.map(item => `.${item}`).join(',')}
                                listType="picture-card"
                                fileList={atlasFile ? [atlasFile] : []}
                                showUploadList={{ showPreviewIcon: false }}
                                beforeUpload={async (file) => {
                                    const extName = (file.name.split('.').pop() || '').toLocaleLowerCase()
                                    if (!atlasExt.includes(extName)) {
                                        //只允许上传atlas,txt后缀的文件
                                        message.error(text.spineUpload_msg8)
                                        return false
                                    }
                                    console.log('file', file)
                                    const fileReader = new FileReader();
                                    fileReader.onload = function (data) {
                                        if (data?.target?.result) {
                                            const text = data.target.result as string;
                                            const pngs = text.split('\n').map(item => item.trim()).filter(item => {
                                                const extName = (item.split('.').pop() || '').toLocaleLowerCase()
                                                return extName === 'png'
                                            })
                                            setAtlasFile({ pngs, uid: file.uid, name: file.name, file })
                                            setPngFileList(list => list.filter(item => pngs.includes(item.name)))
                                        }
                                    };
                                    fileReader.readAsText(file);
                                    return false
                                }}
                                onRemove={() => {
                                    setAtlasFile(null)
                                }}
                                itemRender={itemRender}
                            >
                                {atlasFile ? null : uploadButton}
                            </Upload>
                        </div>
                    </Form.Item>
                    <Form.Item style={{ marginRight: 50 }} label={text.spineUpload_msg9} required {...(jsonFile || initLoading) ? null : { help: text.spineUpload_msg10, validateStatus: "error" }}>
                        <div style={{ minHeight: 102 }}>
                            <Upload
                                accept='.json'
                                listType="picture-card"
                                fileList={jsonFile ? [jsonFile] : []}
                                showUploadList={{ showPreviewIcon: false }}
                                beforeUpload={async (file) => {
                                    const extName = (file.name.split('.').pop() || '').toLocaleLowerCase()
                                    if (extName !== 'json') {
                                        // 只允许上传json后缀的文件
                                        message.error(text.spineUpload_msg11)
                                        return false
                                    }
                                    // console.log('file', file)
                                    const fileReader = new FileReader();
                                    fileReader.onload = function (data) {
                                        try {
                                            if (data?.target?.result) {
                                                const jsonStr = data.target.result as string;
                                                let jsonData = {} as any
                                                //json解析失败
                                                try {
                                                    jsonData = JSON.parse(jsonStr)
                                                } catch (e) {
                                                    return message.error(text.spineUpload_msg12)
                                                }
                                                const spine: string = jsonData?.skeleton?.spine || ''
                                                const spineVersionArr = spine.split(/-|\./).map(item => parseInt(item))
                                                let isHigher = false
                                                if (spineVersionArr[0] > 3) {
                                                    isHigher = true
                                                } else {
                                                    isHigher = spineVersionArr[1] > 8
                                                }
                                                //spine版本过高
                                                if (isHigher) {
                                                    return message.error(text.spineUpload_msg13)
                                                }
                                                const width = typeof jsonData?.skeleton?.width === 'number' ? Math.round(jsonData.skeleton.width) : 50
                                                const height = typeof jsonData?.skeleton?.height === 'number' ? Math.round(jsonData.skeleton.height) : 50
                                                setJsonFile({ file, uid: file.uid, name: file.name, data: { width, height } })
                                            }
                                        } catch (e) {
                                            console.error(e)
                                        }
                                    };
                                    fileReader.readAsText(file);
                                    return false
                                }}
                                onRemove={() => {
                                    setJsonFile(null)
                                }}
                                itemRender={itemRender}
                            >
                                {jsonFile ? null : uploadButton}
                            </Upload>
                        </div>
                    </Form.Item>
                </Flex>
                {/* 上传png图集 */}
                <Form.Item required label={text.spineUpload_msg14} {...pngFormItemProps} validateStatus={pngFormItemProps ? 'error' : 'success'}>
                    {!!atlasFile && !atlasFile.pngs.length && <div>{text.spineUpload_msg7}</div>}
                    {/* 仅可上传图片文件 */}
                    {!!atlasFile?.pngs.length && <div>{text.spineUpload_msg15}【{atlasFile.pngs.join(' , ')}】</div>}
                    <Upload
                        listType="picture-card"
                        accept="image/png"
                        multiple
                        fileList={pngFileList}
                        beforeUpload={async (file) => {
                            //未检测到png图集
                            if (!atlasFile) {
                                // 请先上传atlas文件
                                message.error(text.spineUpload_msg16)
                                return false
                            }
                            //未检测到atlas文件png图集信息
                            if (!atlasFile?.pngs.length) {
                                // 未检测到atlas文件png图集信息
                                message.error(text.spineUpload_msg17)
                                return false
                            }
                            if (!atlasFile.pngs.includes(file.name)) {
                                // 仅可上传指定名称的png图片文件
                                message.error(text.spineUpload_msg18)
                                return false
                            }
                            // 检测图片分辨率
                            try {
                                const { width, height } = await readImageDimensions(file);
                                console.log(`图片分辨率: ${width} x ${height}`);
                        
                                if (width > 2048 || height > 2048) {
                                  message.error(text.message38);
                                  return Upload.LIST_IGNORE;
                                }
                            } catch (error: any) {
                                message.error(error.message);
                                return Upload.LIST_IGNORE; // 停止上传
                            }
                            try {
                                if (file.type.toLocaleLowerCase() === 'image/png') {
                                    const url = await getBase64(file as FileType)
                                    setPngFileList(list => [...list.filter(item => item.name !== file.name), { url, uid: file.uid, name: file.name, file }])
                                }
                            } catch (e) {
                                console.error(e)
                            }
                            return false
                        }}
                        onRemove={(file) => {
                            setPngFileList(list => list.filter(item => item.uid !== file.uid))
                        }}
                        onPreview={handlePreview}
                        itemRender={itemRender}
                    >
                        {uploadButton}
                    </Upload>
                </Form.Item>
                {previewImage && (
                    <Image
                        wrapperStyle={{ display: 'none' }}
                        preview={{
                            visible: previewOpen,
                            onVisibleChange: (visible) => setPreviewOpen(visible),
                            afterOpenChange: (visible) => !visible && setPreviewImage(''),
                        }}
                        src={previewImage}
                        alt=""
                    />
                )}
            </Form> : <Skeleton active />}
        </div>
    </Modal>
}

export default memo(SpineUpload)
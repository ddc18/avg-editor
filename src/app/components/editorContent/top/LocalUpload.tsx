'use client'

import style from './page.module.scss';
import { Modal, message, Upload, Image, Select } from 'antd';
import { CheckCircleFilled, PlusOutlined } from '@ant-design/icons';
import React, { useContext, useState, useMemo, ReactElement } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import type { UploadModalProps, GroupItem, GroupChildrenItem } from '../../../../types/modalType';
import type { GetProp, UploadFile, UploadProps } from 'antd';
import { baseURL } from '@/common/request/index';
import { getURLParams, getCookie, readImageDimensions, getLabelTextFn } from '@/common/index';
import { uploadApi } from '@/app/api/file';
import { resourceMoveApi, getResourceListApi } from '@/app/api/resource';

const gameId = getURLParams().game_id;
const imgArr = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
const audioArr = ['audio/mpeg'];
const videoArr = ['video/mp4'];

type FileType = Parameters<GetProp<UploadProps, 'beforeUpload'>>[0];

const getBase64 = (file: FileType): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

const LocalUpload = React.memo((props: UploadModalProps) => {
  const { flag, groupSelectName, groupNameList, open, onOk, onCancel } = props;
  const text = useContext(LanguageContext);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const [typeValue, setTypeValue] = useState(flag);
  const [groupName, setGroupName] = useState(groupSelectName === text.all ? text.default : groupSelectName);
  const [fileList, setFileList] = useState<(UploadFile & { id?: string })[]>([]);
  const [loading, setLoading] = useState(false);
  const options1 = useMemo(() => {
    if(flag === 9) return [ {value: 9, label: text.popupText373} ]

    return [
      { value: 1, label: text.bg },
      { value: 2, label: text.vp },
      { value: 3, label: text.header },
      { value: 4, label: text.pic },
      { value: 5, label: text.music },
      { value: 6, label: text.video },
      { value: 7, label: text.gif },
    ]
  }, [flag, text.bg, text.gif, text.header, text.music, text.pic, text.popupText373, text.video, text.vp]);

  const groupNameListArr = useMemo(() => {
    return (groupNameList || [])
      .filter(item => item !== text.all)
      .map(item => ({
        value: item,
        label: flag !== 9 ? (item === 'default' ? text.default : item) : getLabelTextFn(item),
      }));
  }, [flag, groupNameList, text.all, text.default]);
  const [myGroupNameList, setMyGroupNameList] = useState<any>(groupNameListArr);

  const handlePreview = async (file: UploadFile) => {
    if (!file.url && !file.preview) {
      file.preview = await getBase64(file.originFileObj as FileType);
    }
    console.log('-----handlePreview: ', file);

    setPreviewImage(file.url || (file.preview as string));
    setPreviewOpen(true);
  };

  const handleChange: UploadProps['onChange'] = (info: any) => {
    const { fileList: newFileList } = info;
    // const { status } = info.file;
    console.log('-----handleChange', info);

    // if (status === 'done') {
    //   const response = info.file.response;
    //   if (!response.success) {
    //     message.error(text[`errorMsg${response.message}`])
    //     info.file.status = 'error';
    //   }
    // }
    setFileList(newFileList);
  }
  const beforeUpload = async (file: any) => {
    console.log('----beforeUpload', file);

    const isImgCondition = imgArr.includes(file.type);
    const isAudioCondition = audioArr.includes(file.type);
    const isVideoCondition = videoArr.includes(file.type);

    console.log('-----beforeupload:', typeValue, file.type)
    if (typeValue === 5 && !isAudioCondition) {
      message.error(text.message33);
      return false || Upload.LIST_IGNORE;
    }
    if (typeValue === 6 && !isVideoCondition) {
      message.error(text.message33);
      return false || Upload.LIST_IGNORE;
    }
    if (!(isImgCondition || isAudioCondition || isVideoCondition)) {
      message.error(`${text.personMetaText3}`);
      return false || Upload.LIST_IGNORE;
    }
    let maxSize = 1000;
    let errorMessage = '';

    if (isImgCondition) {
      maxSize = 4194304;
      errorMessage = text.message8;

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
    } else if (isAudioCondition) {
      // maxSize = 5242881;
      maxSize = 10485760;
      errorMessage = text.message9;
    } else if (isVideoCondition) {
      maxSize = 52428801;
      errorMessage = text.message10;
    }

    if (file.size > maxSize) {
      message.error(errorMessage);
      return false || Upload.LIST_IGNORE;
    }

    // uploadApi_v2({file}).then(file=>{
    //   console.log('图片信息',file)
    // })
    return false; // 继续上传

    // return true; // 继续上传
  }
  const handleOk = async () => {
    // for(let i = 0, len = fileList.length; i < len; i++) {
    //   let item = fileList[i];
    //   console.log('----item', item);
    //   if(item.status === 'error') {
    //     message.error(text.message31);
    //     return false;
    //   }

    //   const isAudioCondition = audioArr.includes(item.type || '');
    //   const isVideoCondition = videoArr.includes(item.type || '');
    //   if(typeValue === 5 && !isAudioCondition) {
    //     setFileList([]);
    //     message.error(text.message33);
    //     return false;
    //   }
    //   if(typeValue === 6 && !isVideoCondition) {
    //     setFileList([]);
    //     message.error(text.message33);
    //     return false;
    //   }
    // }
    // setFileList([]);
    // onOk(fileList.map(item => item.response.data), {
    //   type: typeValue,
    //   groupName: groupName
    // })
    if (!fileList.length) return
    if (loading) return
    setLoading(true)
    try {
      /**是否有上传失败 */
      let hasError = false
      let idList: string[] = []
      /**批量上传服务器 */
      await Promise.all(fileList.map((item) => {
        return (async () => {
          if (item.id) return idList.push(item.id)
          if (!item.originFileObj) return
          const setFileItem = (data: Partial<typeof fileList[number]>) => {
            setFileList(list => list.map(_item => _item.uid === item.uid ? { ..._item, ...data } : _item))
          }
          try {
            const res = await uploadApi({
              file: item.originFileObj, 
              onUploadProgress(percent) {
                setFileItem({ status: 'uploading', percent })
              },
              flag: typeValue
            })
            setFileItem({ status: 'done', id: res.id })
            idList.push(res.id)
          } catch (e) {
            console.error(e)
            setFileItem({ status: 'done' })
            hasError = true
          }
        })()
      }))
      idList = idList.filter(item => item)
      /**移动素材至目录 */
      if (idList.length) {
        const catalog = groupName === text.default ? 'default' : groupName;
        await resourceMoveApi({ catalog, type: typeValue!, imageIds: idList.join(',') })
        setFileList(list => list.filter(item => !idList.includes(item.id!)))
      }
      // console.log('上传完毕', hasError)
      /**所有素材都成功则回调 */
      if (!hasError) {
        onOk({
          type: typeValue,
          groupName: groupName
        })
        message.success(text.popupText350)
      }else{
        message.error(text.popupText351)
      }
    } catch (e) {
      console.error(e)
      message.error(text.popupText346)
    }
    setLoading(false)
  }
  const handleTypeChange = async (value: any) => {
    console.log(`selected ${value}`);
    setTypeValue(value);
    const arr = [5, 6]
    if (arr.includes(typeValue!) || arr.includes(value)) {
      setFileList([]);
    }
    if (value === flag) setMyGroupNameList(groupNameListArr);
    else {
      try {
        const { data } = await getResourceListApi(value);

        const list = JSON.parse(data);
        setMyGroupNameList(list.map((item: GroupItem<GroupChildrenItem>) => {
          return {
            value: item.label,
            label: item.label === 'default' ? text.default : item.label
          }
        }))
      } catch (error) {
        console.error('-----error', error)
      }
    }
  };
  const handleGroupChange = (value: any) => {
    console.log(`selected ${value}`);
    setGroupName(value);
  };

  const uploadButton = useMemo(() => (
    <button style={{ border: 0, background: 'none' }} type="button">
      <PlusOutlined />
      <div style={{ marginTop: 8 }}>{text.upload}</div>
      {typeValue !== 5 && typeValue !== 6 && <p style={{ fontSize: 12, color: '#aaaaaa', padding: '0 4px' }}>
        {text.message35}
      </p>}
    </button>
  ), [text.message35, text.upload, typeValue]);

  const itemRender = (originNode: ReactElement, file: UploadFile) => {
    return <div style={{ height: '100%', position: 'relative' }}>
        {originNode}
        <div style={{ position: 'absolute', bottom: 0, right: 0, pointerEvents: 'none' }}>
            {(file as any).id && <CheckCircleFilled style={{ color: "#52C41A" }} />}
        </div>
    </div>
  }

  return (
    <Modal
      okText={text.confirm}
      cancelText={text.cancel}
      open={open}
      onOk={handleOk}
      onCancel={() => { !loading && onCancel() }}
      title={text.UIDemoBtn8}
      width={924}
      okButtonProps={{ disabled: fileList.length === 0, loading }}
      cancelButtonProps={{ disabled: loading }}
      maskClosable={false}
    >
      {/* <Button className={style.topBtn} type="primary" >+ { text.upload }</Button> */}
      <div className={style.uploadModalContent}>
        <div className={style.top}>
          {text.personMetaText4}
          <Select
            className={style.mySelect}
            defaultValue={typeValue}
            options={options1}
            onChange={handleTypeChange}
            disabled={loading}
          />
          ----
          <Select
            value={groupName}
            className={style.mySelect}
            options={myGroupNameList}
            onChange={handleGroupChange}
            disabled={loading}
          />
        </div>
        <div className={style.uploadList}>
          <Upload
            action={`${baseURL}/file/upload`}
            headers={{
              token: getCookie('TOKEN'),
              userid: getCookie('u_id')
            }}
            data={{ gameId }}
            listType="picture-card"
            fileList={fileList}
            multiple={true}
            onPreview={handlePreview}
            onChange={handleChange}
            beforeUpload={beforeUpload}
            disabled={loading}
            itemRender={itemRender}
          >
            {uploadButton}
          </Upload>
          {previewImage && (
            <Image
              wrapperStyle={{ display: 'none' }}
              preview={{
                visible: previewOpen,
                onVisibleChange: (visible) => setPreviewOpen(visible),
                afterOpenChange: (visible) => !visible && setPreviewImage(''),
              }}
              src={previewImage}
              alt='#'
            />
          )}
        </div>

      </div>

    </Modal>
  )
});

LocalUpload.displayName = 'LocalUpload';

export default LocalUpload
import style from '../page.module.scss';
import React, { useContext, useState, useMemo } from 'react';
import type { UIImageListProps } from '@/types/topType';
import type { GroupChildrenItem } from '@/types/modalType';
import { querySpineApi } from "@/app/api/spine";
import { Input, Image, Dropdown, message } from 'antd';
import type { MenuProps } from 'antd';
import JSZip from 'jszip';
import {
  FileOutlined,
  DownCircleFilled,
  EditOutlined,
  CheckSquareOutlined,
  ColumnWidthOutlined,
  DownloadOutlined,
  CopyOutlined,
  DeleteOutlined
} from '@ant-design/icons';
import { LanguageContext } from '@/app/context/languageContext';
import { request } from '@/common/request/index';
import { getURLParams, getLabelTextFn } from '@/common/index';
import { useAppSelector } from '@/lib/hooks';
import { useMaterialEventName } from '@/common/event';
import axios from 'axios';

const gameId = getURLParams().game_id;

function UIImageList(props: UIImageListProps) {
  const { bgGroupList, activeFlag, flag, setFlag, selectImg, init, setBgGroupList, onSelectEdit, sortType } = props;
  const text = useContext(LanguageContext);
  const {canUseMaterial}=useAppSelector(state=>state.edit)
  const [isImgNameReadonly, setIsImgNameReadonly] = useState<number>(-1);
  const [imgNameInputV, setImgNameInputV] = useState('');
  
  const [isDropdownImgIconVis, setIsDropdownImgIconVis] = useState<number>(-1);
  const [isImgNameIconVis, setisImgNameIconVis] = useState<number>(-1);
  const [handlerItemId,setHandlerItemId] =useState<string>('') 
  const imgMoveItems = useMemo(()=>{
    if(!handlerItemId)return []
    if(flag !== 9) return bgGroupList.filter((_,i)=>i!==0).map((list,i)=>({key:list.label,label:i===0?text.myself:list.label,disabled:list.children.some(item=>item.id===handlerItemId)}))
    
    return bgGroupList.map((list)=>({key:list.label,label:getLabelTextFn(list.label),disabled:list.children.some(item=>item.id===handlerItemId)}))
  },[bgGroupList, flag, handlerItemId, text.myself])

  const myInfo = useAppSelector(state => state.info.teamData);

  // api
  const requestMove = async (data: any) => {
    try {
      await request({
        url: '/resource/move',
        method: 'post',
        data: data
      })
    } catch (error) {
      message.error(text.message3);
      return false;
    }
  }

  // 操作图片增删改
  const handleMove: MenuProps['onClick'] = async (e: any) => {
    console.log('-------move', e)
    await requestMove({
      gameId,
      type: flag,
      imageIds: bgGroupList[activeFlag].children[isDropdownImgIconVis].id,
      catalog: e.key
    })
    init();
  }

  // 下载spine
  const downLoadSpine = async (id: string) => {
    try {
      const { data: resData } = await querySpineApi(id);
      const zip = new JSZip();

      const jsonUrlStrArr = (resData.jsonUrl as string).split('/');
      const { data: jsonData } = await axios.get(resData.jsonUrl, { responseType: 'text' });
      const fileName = jsonUrlStrArr[jsonUrlStrArr.length - 1].replace('.json', '');
      zip.file(jsonUrlStrArr[jsonUrlStrArr.length - 1], jsonData);

      const atlasUrlStrArr = (resData.atlasUrl as string).split('/');
      const { data: atlasData } = await axios.get(resData.atlasUrl, { responseType: 'text' });
      zip.file(atlasUrlStrArr[atlasUrlStrArr.length - 1], atlasData);

      const pngUrls = resData.picUrls as string[];
      for (let i = 0; i < pngUrls.length; i++) {
        const pngUrlStrArr = pngUrls[i].split('/');
        const { data: pngData } = await axios.get(pngUrls[i], { responseType: 'arraybuffer' });
        zip.file(pngUrlStrArr[pngUrlStrArr.length - 1], pngData, { binary: true });
      }
      zip.generateAsync({ type: 'blob' }).then((content) => {
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${fileName}.zip`;
        a.click();
      })
    } catch (e) {
      console.error(e)
    }

  }

  // 普通资源下载
  const downLoad = async (id:string, url: string) => {
    try{
      const { data } = await axios.get(url, { responseType: 'arraybuffer' });
      const urlStrArr = url.split('.');
      const ext = urlStrArr[urlStrArr.length - 1];
      const url2 = URL.createObjectURL(new Blob([data]));
      const a = document.createElement('a');
      a.href = url2;
      a.download = id + `.${ext}`;
      a.click();
    }catch(e) {
     console.error(e); 
    }
  }

  const handleImg: MenuProps['onClick'] = async (e: any) => {
    console.log('----e', e, isDropdownImgIconVis, viewList)
    
    const item = viewList[isDropdownImgIconVis];
    console.log('---handleImg', item);
    switch(e.key) {
      case '1': //使用
        {
          if (!item.id || (flag === 8 && !item.spineId)) break;
          const customEvent = new CustomEvent(useMaterialEventName);
          customEvent.customData = { data: item } as any
          if (flag === 1 || flag === 2 || flag === 3 || flag === 4 || flag === 7) (customEvent.customData as any).type = 'AddPic';
          if (flag === 5) (customEvent.customData as any).type = 'Audio';
          if (flag === 6) (customEvent.customData as any).type = 'Video';
          if (flag === 8) (customEvent.customData as any).type = 'Skeleton';
          document.dispatchEvent(customEvent)
          break;
        }
      case '2': //移动到
        break;
      case '3': {//下载
        //spine下载
        if (item.spineId) {
          downLoadSpine(item.spineId);
          return;
        }
        // 普通资源下载
        item.url && downLoad(item.id,item.url);
        //普通资源下载
        
        // const res = await fetch(item.url, {
        //   method: 'get',
        // })
        // const reader = res.body?.getReader()
        // const contentLength1 = res.headers.get('Content-Length');
        // if(reader && contentLength1){
        //   let receivedLength = 0;
        //   const contentLength = +contentLength1
        //   const flag =true
        //   while (flag) {
        //       const { done, value } = await reader.read();
      
        //       if (done) {
        //           console.log('Download complete');
        //           break;
        //       }
      
        //       receivedLength += value.length;
      
        //       if (contentLength) {
        //           const progress = receivedLength / contentLength;
        //           console.log(`Download progress: ${Math.round(progress * 100)}%`);
        //       } else {
        //           console.log('Download progress: Unknown');
        //       }
        //   }
        // }
        // console.log('res',res)
        // const blob = await res.blob();
        // const a = document.createElement('a');
        // a.href = window.URL.createObjectURL(blob);
        // a.download = item.name;
        // a.click();
        break;
      }
      case '4': //重命名
        setImgNameInputV(item.name);
        setIsImgNameReadonly(isDropdownImgIconVis);
        break;
      case '5': //复制唯一标识
      { 
        let id = item.id
        if (flag === 8 && item.spineId){
          id = item.spineId
        } 
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(id)
            .then(() => {
              message.success(text.personMetaText5);
            })
        } else {
          let copyInput = document.createElement('input');

          copyInput.value = id;
          copyInput.style.opacity = '0';
          document.body.appendChild(copyInput);
          copyInput.select();
          document.execCommand('copy');
          document.body.removeChild(copyInput);
          message.success(text.personMetaText5);
        }
      }
        break;
      case '6': //删除
        try {
          await request({
            url: '/resource/delFile',
            method: 'post',
            data: {
              gameId,
              type: flag,
              imageId: item.spineId || item.id
            }
          })
        } catch (error) {
          message.error(text.controlText2);
          console.error('----delCatalog error', error)
          return false;
        }
        init();
        break;
      case '7': //修改
        onSelectEdit?.(handlerItemId)
        break;
      default:
        console.log(1);
    }
  }

  const handleDropdownImgIconVis = (index?: number) => {
    if((index || index === 0) && index !== -1) {  // 进入
      // console.log('---index',index);
      setIsDropdownImgIconVis(index)
    } else {          // 移出
      setIsDropdownImgIconVis(-1)
    }
  }
  const handleDropdownImgNameVis = (index?: number) => {
    if((index || index === 0) && index !== -1) {  // 进入
      setisImgNameIconVis(index)
    } else {          // 移出
      setisImgNameIconVis(-1)
    }
  }
  const handleImgName = (index: number) => {
    console.log('----handleImgName', index, bgGroupList[activeFlag].children[index]);
    setImgNameInputV(bgGroupList[activeFlag].children[index].name);
    setIsImgNameReadonly(index);
  }
  const imgNameBlur = async (index: number) => {
    const name = imgNameInputV;
    const imgNameArr = bgGroupList[activeFlag].children.map((item, idx) => idx !== index && item.name);

    if(!name) return false;
    if(imgNameArr.includes(name)) {
      message.error(text.controlText2);
      return false;
    }

    setIsImgNameReadonly(-1);
    try {
      await request({
        url: '/resource/renameFile',
        method: 'post',
        data: {
          id: bgGroupList[activeFlag].children[index].id,
          toName: imgNameInputV,
          type: flag,
          gameId
        }
      })

      const newData = [...bgGroupList].map((item, idx) => {
        if(idx === activeFlag) {
          item.children = item.children.map((childItem, childIdx) => {
            if(childIdx === index) {
              return {
                ...childItem,
                name
              }
            } else {
              return childItem
            }
          })
          return item
        } else {
          return item;
        }
        
      })
      console.log('------newData', newData);
      setBgGroupList(newData);
    } catch (error) {
      console.error('----file rename error', error)
    }
  }
  const imgNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImgNameInputV(e.target.value);
  }

  // 选择素材图片
  const selectImage = (e: any, item: GroupChildrenItem) => {
    console.log('-----select', e, item);
    selectImg && selectImg({
      ...item,
      // width: e.target.naturalWidth,
      // height: e.target.naturalHeight
    })
  }

  // img 下拉操作结构
  let DropdownImgItem = {
    items: [
      ...canUseMaterial && flag !== 9 ? [{
        key: '1',
        label: (<p><CheckSquareOutlined />{text.apply}</p>),
      }]:[],
      ...flag === 8?[{
        key:'7',
        label: (<p><EditOutlined />{text.modify}</p>)}
      ]:[],
      {
        key: '2',
        label: (<Dropdown  menu={{items: imgMoveItems, onClick: handleMove}} placement="bottomRight">
          <p><ColumnWidthOutlined />{text.move}</p>
        </Dropdown>)
      },
      {
        key: '3',
        label: (<p><DownloadOutlined />{text.download}</p>)
      },
      {
        key: '4',
        label: (<p><EditOutlined />{text.rename}</p>)
      },
      ...flag === 9 ? [] : [{
        key: '5',
        label: (
          <p className={style.copyBox}>
            <CopyOutlined />{text.personMetaText1}
          </p>
          )
      }],
      {
        key: '6',
        label: (<p><DeleteOutlined />{text.delete}</p>),
        disabled: myInfo.authority !== 0
      },
    ],
    onClick: handleImg
  }
  let DropdownImgItem2 = {
    items: [
      {
        key: '2',
        label: (<Dropdown menu={{items: imgMoveItems, onClick: handleMove}} placement="bottomRight">
          <p><ColumnWidthOutlined />{text.move}</p>
        </Dropdown>)
      },
      {
        key: '3',
        label: (<p><DownloadOutlined />{text.download}</p>)
      },
      {
        key: '5',
        label: (
          <p className={style.copyBox}>
            <CopyOutlined />{text.personMetaText1}
            {/* <Clipboard className={style.myBtnCopy} data-clipboard-text={textToCopy}>
            </Clipboard> */}
          </p>
          )
      },
      {
        key: '6',
        label: (<p><DeleteOutlined />{text.delete}</p>)
      },
    ],
    onClick: handleImg
  }

  const viewList = useMemo(() => {
    const list = bgGroupList[activeFlag]?.children?.slice()
    if (!list?.length) return []
    if (sortType === 1) return list.sort((a, b) => a.name.localeCompare(b.name))
    if (sortType === 2) return list.sort((a, b) => b.name.localeCompare(a.name))
    return list
  }, [sortType, bgGroupList, activeFlag])

  return (
    <>
      <ul className={style.imgList}>
        { viewList.map((item, index) => 
        <li 
          className={style.imgItem} 
          key={item.id}
        >
              <div
                className={style.imgBox}
                onMouseOver={() => handleDropdownImgIconVis(index)}
                onMouseLeave={() => handleDropdownImgIconVis()}
              >
                <div className={style.image} onClick={(e) => { selectImage(e, item) }}>
                  {
                    flag === 5 || flag === 6
                      ? <FileOutlined className={style.icon} />
                      : <Image width={124} height={70} src={item?.url} alt="#" style={{objectFit:'contain'}}></Image>
                  }
                </div>
                <Dropdown menu={setFlag ? DropdownImgItem2 : DropdownImgItem} onOpenChange={(open) => { 
                  if(!open){ setHandlerItemId('') }
                  if(flag === 8){
                    return setHandlerItemId( item.spineId || '' )
                  }
                  setHandlerItemId(item.id)
                }}>
                  <DownCircleFilled className={`${style.dropdownIcon} ${isDropdownImgIconVis === index ? style.active : ''}`} />
                </Dropdown>
              </div>
              <div
                className={style.imgText}
                onMouseOver={() => handleDropdownImgNameVis(index)}
                onMouseLeave={() => handleDropdownImgNameVis()}
              >
                {
                  isImgNameReadonly !== index
                    ? <p className='ellipsis'>{item?.name}</p>
                    : <Input
                      autoFocus={index === isImgNameReadonly}
                      onBlur={() => { imgNameBlur(index) }}
                      onChange={imgNameChange}
                      maxLength={30}
                      size='small'
                      defaultValue={item?.name}>
                    </Input>
                }
                {
                  !setFlag
                  && <EditOutlined
                    className={`${style.textEditIcon} 
                ${isImgNameIconVis === index ? style.active : ''}`}
                    onClick={() => handleImgName(index)}
                  />
                }

              </div>
        </li>)}
      </ul>
    </>
  )
}

export default React.memo(UIImageList);
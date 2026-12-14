import style from './index.module.scss';
import React, { useContext, useState } from 'react';
import { Flex, Button } from 'antd';
import {
  DeleteOutlined
} from '@ant-design/icons';
import type { ImgSelectProps } from '@/types/modalType';
import { LanguageContext } from '@/app/context/languageContext';
import UITemplateModal from '@/app/components/editorContent/top/UITemplateModal';

const MyUpload = ({
  myStyle,
  children,
  selectImg,
  imageItem,
  imgFlag,
  setMyImageItemFlag,
  deleteImage,
  selectSpine
}: {
  myStyle?: React.CSSProperties;
  children?: React.ReactNode;
  selectImg: (_data: ImgSelectProps, _flag: number) => void;
  imageItem: ImgSelectProps;
  /**图片是否可以选择spine */
  selectSpine?: boolean;
  imgFlag: number | string;
  setMyImageItemFlag: React.Dispatch<React.SetStateAction<number | string>>;
  deleteImage: (_flag: number | string) => void;
}) => {
  const text = useContext(LanguageContext);
  const [isModalUITemplateFlag, setIsModalUITemplateFlag] = useState(false);
  const [isDelete, setIsDelete] = useState(false);
  const [flag, setFlag] = useState(2);

  // 选择素材弹窗操作
  const handleBtnBg = (thatFlag: number | string) => {
    setMyImageItemFlag(thatFlag);
    showUITemplateModal()
  }
  const showUITemplateModal = () => {
    setIsModalUITemplateFlag(true);
  }
  const handleUITemplateOk = () => {
    setIsModalUITemplateFlag(false);
  };
  const handleUITemplateCancel = () => {
    setIsModalUITemplateFlag(false);
  };
  const thatSelectImg = (data: ImgSelectProps) => {
    selectImg(data, flag);
    setIsModalUITemplateFlag(false);
  }
  const onMouseOver = () => setIsDelete(true);
  const onMouseLeave = () => setIsDelete(false);
  const thatDeleteImage = () => deleteImage(imgFlag);
  
  return (
    <>
      <Flex className={style.container}>
        <div className={`${style.btnBgBox}`} style={myStyle} onMouseOver={onMouseOver} onMouseLeave={onMouseLeave}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={style.imgBox} src={imageItem?.url} alt="#"></img>
          <div className={`${style.deleteMask} ${isDelete ? style.current : ''}`}>
            <DeleteOutlined onClick={thatDeleteImage} />
          </div>
        </div>
        <div className={style.btnBgInfo}>
          <div className={`${style.name} ellipsis`}>{ imageItem?.name || children }</div>
          <div className={style.size}>{imageItem?.width}*{imageItem?.height}</div>
          <Button onClick={() => {handleBtnBg(imgFlag)}}>{text.modify}</Button>
        </div>
      </Flex>

      {isModalUITemplateFlag && <UITemplateModal selectSpine={selectSpine} setFlag={setFlag} flag={flag} selectImg={thatSelectImg} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel}></UITemplateModal>}
    </>
  )
}

export default React.memo(MyUpload);


import style from './page.module.scss';
import React, { useContext, useMemo } from 'react';
import { Form, Space, Radio, Flex } from 'antd';
import type { RadioChangeEvent, InputNumberProps } from 'antd';
import { LanguageContext } from '@/app/context/languageContext';
import AppInputNumber from '@/app/components/appInputNumber';
import { VideoChildrenData } from '@/types/configType';
import MyUpload from '@/app/components/myUpload';
import { ImgSelectProps } from '@/types/modalType';

const Controls = ({
  flag,
  data,
  setData,
  selectImg,
  setMyImageItemFlag,
  deleteImage
}: {
  flag: string;
  data: VideoChildrenData;
  setData: any;
  handleBtnBg: Function;
  selectImg: (_data: ImgSelectProps) => void;
  setMyImageItemFlag: React.Dispatch<React.SetStateAction<number | string>>;
  deleteImage: (_flag: number | string) => void;
}) => {
  const text = useContext(LanguageContext);
  const showOptions = [{ label: text.yes, value: true }, { label: text.no, value: false }];

  const label = useMemo(() => {
    switch (flag) {
      case 'play':
        return text.configText16;
      case 'pause':
        return text.configText22;
      case 'skip':
        return text.configText13;
      case 'forward':
        return text.configText14;
      case 'backward':
        return text.configText15;
      // case 'progressBar':
      //   return text.configText17;
      default:
        return 'unknown';
    }
  }, [flag, text.configText13, text.configText14, text.configText15, text.configText16, text.configText17, text.configText22]);

  const showChange = (e: RadioChangeEvent) => {
    setData((pre: VideoChildrenData) => ({ ...pre, show: e.target.value }));
  }
  const positionXChange: InputNumberProps['onChange'] = (value) => {
    setData((pre: VideoChildrenData) => ({
      ...pre,
      position: {
        ...pre.position,
        x: value
      }
    }))
  }
  const positionYChange: InputNumberProps['onChange'] = (value) => {
    setData((pre: VideoChildrenData) => ({
      ...pre,
      position: {
        ...pre.position,
        y: value
      }
    }))
  }

  return (
    <>
      <Form className={style.box}>
        <Form.Item label={label}>
          <Radio.Group options={showOptions} value={data.show} onChange={showChange} />
        </Form.Item>
        {/* 正常态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText45}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={data.default}
            imgFlag={`${flag}Default`}
            setMyImageItemFlag={setMyImageItemFlag}
            deleteImage={deleteImage}
          >
            {text.popupText50}
          </MyUpload>
        </Flex>
        {/* 悬停态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText290}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={data.hover}
            imgFlag={`${flag}Hover`}
            setMyImageItemFlag={setMyImageItemFlag}
            deleteImage={deleteImage}
          >
            {text.popupText291}
          </MyUpload>
        </Flex>
        {/* 点击态 */}
        <Flex className={style.formItem}>
          <div className={style.label}>
            {text.popupText46}：
          </div>
          <MyUpload
            selectImg={selectImg}
            imageItem={data.click}
            imgFlag={`${flag}Click`}
            setMyImageItemFlag={setMyImageItemFlag}
            deleteImage={deleteImage}
          >
            {text.popupText50}
          </MyUpload>
        </Flex>
        <Form.Item label={text.location}>
          <Space align='center'>
            <Flex vertical align='center' justify='center'>
              <AppInputNumber onChange={positionXChange} value={data.position.x} max={9999} suffix="px"></AppInputNumber>
              <div style={{ color: '#999' }}>X</div>
            </Flex>
            <Flex vertical align='center' justify='center'>
            <AppInputNumber onChange={positionYChange} value={data.position.y} max={9999} suffix="px"></AppInputNumber>
              <div style={{ color: '#999' }}>Y</div>
            </Flex>
          </Space>
        </Form.Item>
      </Form>
    </>
  )
}

export default React.memo(Controls);
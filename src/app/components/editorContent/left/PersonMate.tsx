'use client'

import style from '../page.module.scss';
import type { CollapseProps } from 'antd';
import { Collapse, Button, ConfigProvider } from 'antd';
import { 
} from '@ant-design/icons';
import UITemplateModal from '../top/UITemplateModal';
import { useContext, useState } from 'react';
import { LanguageContext } from '../../../context/languageContext';

export default function PersonMate() {
  const text = useContext(LanguageContext);
  const [flag, setFlag] = useState(0);
  const [isModalUITemplateFlag, setIsModalUITemplatesFlag] = useState(false);

  const showUITemplateModal = (e: number) => {
    setFlag(e)
    setIsModalUITemplatesFlag(true);
  }
  const handleUITemplateOk = () => {
    setIsModalUITemplatesFlag(false);
  };
  const handleUITemplateCancel = () => {
    setIsModalUITemplatesFlag(false);
  };
  const items: CollapseProps['items'] = [
    {
      key: '1',
      label: text.userMaterial,
      children: <div className={style.collapseChildren}>
        <Button onClick={() => { showUITemplateModal(1) }} className={style.btn} size="small">{text.bg + ' '}</Button>
        <Button onClick={() => { showUITemplateModal(2) }} className={style.btn} size="small">{text.vp + ' '}</Button>
        <Button onClick={() => { showUITemplateModal(3) }} className={style.btn} size="small">{text.header + ' '}</Button>
        <Button onClick={() => { showUITemplateModal(4) }} className={style.btn} size="small">{text.pic + ' '}</Button>
        <Button onClick={() => { showUITemplateModal(5) }} className={style.btn} size="small">{text.music + ' '}</Button>
        <Button onClick={() => { showUITemplateModal(6) }} className={style.btn} size="small">{text.video + ' '}</Button>
        <Button onClick={() => { showUITemplateModal(7) }} className={style.btn} size="small">{text.gif}</Button>
        <Button onClick={() => { showUITemplateModal(8) }} className={style.btn} size="small">{text.spineAnimate}</Button>
        <Button onClick={() => { showUITemplateModal(9) }} className={style.btn} size="small">{text.personMetaText10}</Button>
      </div>
    },
  ];
  

  return (
    <>    
      <ConfigProvider theme={theme}>
        <Collapse className={style.leftBoxTop} items={items} defaultActiveKey={['1']} expandIconPosition="end" accordion={true} />
      </ConfigProvider>
      {isModalUITemplateFlag && <UITemplateModal flag={flag} open={isModalUITemplateFlag} onOk={handleUITemplateOk} onCancel={handleUITemplateCancel} />}
    </>
  );
}

const theme = {
  token:{
    colorPrimary: "#4C4C4C"
  },
  components: {
    Collapse: {
      headerBg: "#FF2453",
      lineWidth: 0,
      colorTextHeading: "rgb(255, 255, 255)",
      headerPadding: "8px 16px",
      fontHeight: 22,
      fontSizeIcon: 12,
      contentPadding: '14px',
      fontWeight:900
    },
    Button: {
      defaultHoverBg: "rgb(226,226,226)",
      defaultHoverBorderColor: "rgb(183,183,183)",
      defaultHoverColor: "rgb(54,54,54)",
      defaultBg: "rgb(240,240,240)",
      defaultBorderColor: "rgb(213,213,213)",
      defaultColor: "#363636",
      defaultActiveBg: "rgb(213,213,213)",
      defaultActiveColor: "rgb(54,54,54)",
      defaultActiveBorderColor: "rgb(183,183,183)",
      paddingInlineSM:11,
      fontWeight: 900,
    }
  }
}

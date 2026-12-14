import style from './page.module.scss';
import { Modal, Tabs, Button, ConfigProvider, ThemeConfig } from 'antd';
import { InfoCircleOutlined } from '@ant-design/icons';
import React, { useContext } from 'react';
import { ModalProps, MoudleItem } from '@/types/modalType';
import { LanguageContext } from '@/app/context/languageContext';
import {
  resourcesMoudle,
  controlMoudle,
  effectMoudle,
  logicalMoudle,
  triggerModule,
  highModule,
  mergeModules
} from '@/common/config';

function SelectComponentModal(props: ModalProps) {
  const { open, onCancel, onOk } = props;
  const text = useContext(LanguageContext);

  // 合并模块
  const modules = {
    resource: mergeModules(resourcesMoudle.chart, resourcesMoudle.image, resourcesMoudle.music, resourcesMoudle.video),
    control: mergeModules(controlMoudle.button, controlMoudle.common, controlMoudle.view, controlMoudle.socializa),
    effect: mergeModules(effectMoudle.effect, effectMoudle.fullEffect),
    logic: mergeModules(logicalMoudle.logical, logicalMoudle.numerical),
    triggerModule: triggerModule.listener,
    highModule: highModule.physicsEngine
  };

  // 渲染按钮
  const renderButtons = (items: MoudleItem[]) => (
    <div className={style.tabContent}>
      {items.map((item) => (
        <Button 
          type='primary'
          key={item.flag ? item.name + item.flag : item.name}
          onClick={() => onOk(item)}
          className={style.btnItem}
        >
          {item.label}
        </Button>
      ))}
    </div>
  );

  const tabItems = [
    { label: text.resource, key: '1', children: renderButtons(modules.resource) },
    { label: text.control, key: '2', children: renderButtons(modules.control) },
    { label: text.animation, key: '3', children: renderButtons(modules.effect) },
    { label: text.logic, key: '4', children: renderButtons(modules.logic) },
    { label: text.event, key: '5', children: renderButtons(modules.triggerModule) },
    { label: text.high, key: '6', children: renderButtons(modules.highModule) }
  ];

  return (
    <ConfigProvider theme={theme}>
      <Modal
        open={open}
        centered
        onCancel={onCancel}
        title={text.popupText228}
        width={500}
        footer={null}
      >
        <div className={style.content}>
          <p className='greySpan'>
            <InfoCircleOutlined /> {text.popupText229}
          </p>
          <Tabs className={style.tabsBox} type="card" items={tabItems} />
        </div>
      </Modal>
    </ConfigProvider>
  )
}

export default React.memo(SelectComponentModal);

const theme: ThemeConfig  = {
  token:{
    colorPrimary: "#4C4C4C"
  },
  components: {
    Button: {
      colorPrimary: "rgb(240,240,240)",
      colorTextLightSolid: "#000",
      fontWeight: 900,
      colorPrimaryHover: "#D5D5D5",
      primaryShadow: "0 0px 0 rgba(0,0,0,0)",
      colorPrimaryActive: "#4C4C4C",
      borderRadius:4,
    },
  }
}
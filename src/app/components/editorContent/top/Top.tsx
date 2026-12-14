'use client'

import style from './page.module.scss';
import { Flex, Dropdown, message } from 'antd';
import type { MenuProps } from 'antd';
import GoodsModal from './GoodsModal';
import GoodsMesModal from './GoodsMesModal';
import DataVarModal from './DataVarModal';
import DataArrModal from './DataArrModal';
import ConfigModal from './ConfigModal';
import OpenModal, { OpenAddVersionModal } from './OpenModal';
import {
  PlusSquareOutlined,
  SaveOutlined,
  UnorderedListOutlined,
  BarChartOutlined,
  ShoppingOutlined,
  ContainerOutlined,
  CaretDownOutlined,
  ControlOutlined,
  OrderedListOutlined,
  SplitCellsOutlined,
  FileProtectOutlined,
  DatabaseOutlined,
} from '@ant-design/icons';
import { memo, useContext, useState } from 'react';
import { LanguageContext } from '../../../context/languageContext';
import { request } from '@/common/request/index';
import { getURLParams } from '@/common/index';
import SaveUITemplate from './commonComponents/SaveUITemplate';
import { useAppSelector } from '@/lib/hooks';
import { useModalContext } from '@/app/context/modalHooksContext';
import PlaybookModal from './playbookModal';
import CheatConditionModal from './CheatConditionModal';
import type { RootState } from "@/lib/store";
import { unlockTeamApi } from '@/app/api/userGroup';
import I18n from './commonComponents/I18n';
const gameId = getURLParams().game_id;

const Top = (props:{tabActiveKey:string}) => {
  const {tabActiveKey} = props
  const{ modal }= useModalContext()
  const canUseMaterial = useAppSelector(state=>state.edit.canUseMaterial)
  const info = useAppSelector((state: RootState) => state.info);
  const text = useContext(LanguageContext);
  console.log('-------top 渲染')
  const [isModalOpenFlag, setIsModalOpenFlag] = useState(false);
  const [isModalSaveVerision, setIsModalSaveVerision] = useState(false);//保存备份弹窗
  const [isCheatOpen, setIsCheatOpen] = useState(false);//防作弊弹窗
  const [isModalConfigFlag, setIsModalConfigFlag] = useState(false);
  const [isModalVarFlag, setIsModalVarFlag] = useState(false);
  const [isModalArrFlag, setIsModalArrFlag] = useState(false);
  const [isModalGoodsMesFlag, setIsModalGoodsMesFlag] = useState(false);
  const [isModalGoodsFlag, setIsModalGoodsFlag] = useState(false);
  const [isModalSaveUIFlag, setIsModalSaveUIFlag] = useState(false);
  const [playbookMode,setPlaybookMode] = useState('')
  const [isI18nOpen, setIsI18nOpen] = useState(false);
  // 保存下拉操作
  const handleSave: MenuProps['onClick'] = (e: any) => {
    if (e.key === '0') {
      message.open({
        type: 'success',
        content: '保存进度成功',
      });
    } else {
      setIsModalSaveVerision(true);
    }
  }
  const saveMenuProps = {
    items: [
      {
        label: text.savePro,
        key: 0,
      },
      {
        label: text.saveBackups2,
        key: 1
      }
    ],
    onClick: handleSave,
  };

  // 数据下拉操作
  const handleDataDropdown: MenuProps['onClick'] = (e: any) => {
    if (e.key === '0') {
      setIsModalVarFlag(true);
    } else {
      setIsModalArrFlag(true)
    }
  }
  const dataMenuProps = {
    items: [
      {
        label: (<div>
          <ControlOutlined />
          {text.dataBtn1}
        </div>),
        key: 0,
      },
      {
        label: <div>
          <OrderedListOutlined />
          {text.dataBtn2}
        </div>,
        key: 1
      }
    ],
    onClick: handleDataDropdown,
  }

  const playbookMenuProps: MenuProps = {
    items: [{
      label: text.importPlaybook,
      key: '0'
    }, {
      label: text.exportPlaybook,
      key: '1'
    }
    ], onClick: (e) => {
      if (e.key === '0' && (tabActiveKey !== '3' || !canUseMaterial)) {
        return modal.info({
          icon: null, title: text.tip, content: <Flex align='center' justify='center' vertical className={style.playbookTipsModal}>
            <Flex justify='center' className={style.content}>{text.popupText305}</Flex>
            <Flex justify='center' className={style.desc}>{text.popupText306}</Flex>
          </Flex>, centered: true, okText: text.confirm
        })
      }
      setPlaybookMode(e.key)
    }
  }
  /* 
    操作相关
  **/
  // 打开操作
  const showOpenModal = () => {
    setIsModalOpenFlag(true);
  };
  const handleOpenOk = () => {
    setIsModalOpenFlag(false);
  };
  const handleOpenCancel = () => {
    setIsModalOpenFlag(false);
  }; 
  // 全局配置操作
  const showConfigModal = () => {
    setIsModalConfigFlag(true);
  };
  const handleConfigOk = async (params: any) => {
    console.log('----params', params);
    try {
      const { data } = await request({
        url: `/setting/edit`,
        method: 'post',
        data: {
          gameId,
          data: JSON.stringify(params)
        }
      })
      console.log('------handleConfigOk结果:', data);
      setIsModalConfigFlag(false);
      message.success(text.message4)
      return true;
    } catch (error) {
      console.error('----config.init ', error);
      return false;
    }
  };
  const handleConfigCancel = () => {
    setIsModalConfigFlag(false);
  };
  // 数据 ---》变量弹窗操作
  const handleVarCancel = async () => {
    setIsModalVarFlag(false);
    await unlockTeamApi('var');
  };
  // 数据 ---》数组弹窗操作
  const handleArrCancel = async () => {
    setIsModalArrFlag(false);
    await unlockTeamApi('array');
  };
  // 商品弹窗操作
  // const showGoodsMesModal = () => {
  //   setIsModalGoodsMesFlag(true);
  // }
  const handleGoodsMesOk = () => {
    setIsModalGoodsMesFlag(false);
    setIsModalGoodsFlag(true);
  };
  const handleGoodsMesCancel = () => {
    setIsModalGoodsMesFlag(false);
  };
  const showGoodsModal = () => {
    setIsModalGoodsFlag(true);
  }
  const handleGoodsOk = () => {
    setIsModalGoodsFlag(false);
  };
  const handleGoodsCancel = async () => {
    setIsModalGoodsFlag(false);
    await unlockTeamApi('commodity');
  };

  const showSaveUIModal = () => {
    setIsModalSaveUIFlag(true);
  }
  const handleSaveUICancel = () => {
    setIsModalSaveUIFlag(false);
  };

  const i18nOk = () => {
    setIsI18nOpen(false);
  }

  return (
    <>
      <Flex className={style.topBox} >
        <Flex className={style.left}>
          <div className={`${style.item} ${info.teamData.authority !== 0 ? 'myDisabled' : ''}`} onClick={showOpenModal}>
            <div className={style.icon}><PlusSquareOutlined /></div>
            {text.open}
          </div>
          <div className={`${style.item} ${info.teamData.authority !== 0 ? 'myDisabled' : ''}`}>
            <Dropdown menu={saveMenuProps} trigger={['click']}>
              <div>
                <div className={style.icon}><SaveOutlined /></div>
                {text.save}
              </div>
            </Dropdown>
          </div>
          <div className={style.item} onClick={showConfigModal}>
            <div className={style.icon}><UnorderedListOutlined /></div>
            {text.config}
          </div>
        </Flex>
        <Flex className={style.middle} justify='center'>
          {/* 防作弊 */}
          <div className={style.item} onClick={()=>{setIsCheatOpen(true)}}>
            <div className={style.icon}><FileProtectOutlined /></div>
            {text.cheatProtect}
          </div>
          <div className={style.item}>
            <Dropdown menu={dataMenuProps} trigger={['click']}>
              <div>
                <div className={style.icon}><BarChartOutlined /></div>
                {text.data}<CaretDownOutlined />
              </div>
            </Dropdown>
          </div>
          <div className={style.item} onClick={showGoodsModal}>
            <div className={style.icon}><ShoppingOutlined /></div>
            {text.goods}
          </div>
          {
            info.teamData.authority === 0
            && <div className={style.item} onClick={showSaveUIModal}>
              <div className={style.icon}><ContainerOutlined /></div>
              {text.UIDemo}
            </div>
          }
        </Flex>
        <Flex className={style.right} justify='flex-end'>
          <div onClick={()=>{setIsI18nOpen(true)}} className={style.item}>
            <div className={style.icon}><DatabaseOutlined /></div>
            {text.popupText374}
          </div>
          <Dropdown menu={playbookMenuProps} trigger={['click']}>
            <div className={style.item}>
              <div className={style.icon}><SplitCellsOutlined /></div>
              {text.importPlaybook}
            </div>
          </Dropdown>
        </Flex>
      </Flex>

      {/* 打开弹窗 */}
      {isModalOpenFlag && <OpenModal open={isModalOpenFlag} onOk={handleOpenOk} onCancel={handleOpenCancel} />}
      {/* 全局配置弹窗 */}
      {<ConfigModal open={isModalConfigFlag} onOk={handleConfigOk} onCancel={handleConfigCancel} />}
      {/* 保存备份弹窗 */}
      {<OpenAddVersionModal open={isModalSaveVerision} onCancel={() => setIsModalSaveVerision(false)} />}
      {/* 数据 ---> 变量弹窗 */}
      {isModalVarFlag && <DataVarModal open={isModalVarFlag} onCancel={handleVarCancel} />}
      {/* 数据 ---> 数组弹窗 */}
      {isModalArrFlag && <DataArrModal open={isModalArrFlag} onCancel={handleArrCancel} />}
      {/* 商品弹窗 */}
      {isModalGoodsMesFlag && <GoodsMesModal open={isModalGoodsMesFlag} onOk={handleGoodsMesOk} onCancel={handleGoodsMesCancel} />}
      {isModalGoodsFlag && <GoodsModal open={isModalGoodsFlag} onOk={handleGoodsOk} onCancel={handleGoodsCancel} />}
      {/* UI模板弹窗 */}
      {isModalSaveUIFlag && <SaveUITemplate isModalSaveUITemplateFlag={isModalSaveUIFlag} onOk={handleSaveUICancel} onCancel={handleSaveUICancel} />}
      {(playbookMode === '0' || playbookMode === '1') && <PlaybookModal tabActiveKey={tabActiveKey} mode={playbookMode} onCancel={() => { setPlaybookMode('') }} />}
      {/* 防作弊弹窗 */}
      <CheatConditionModal open={isCheatOpen} onCancel={()=>{setIsCheatOpen(false)}} />
      {/* 多语言文本弹窗 */}
      <I18n open={isI18nOpen} onCancel={()=>{setIsI18nOpen(false)}} onOk={i18nOk} />
    </>
  );
}

export default memo(Top)
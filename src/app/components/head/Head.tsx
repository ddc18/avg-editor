'use client'

import style from './head.module.scss';
import { useContext, useState, useMemo } from 'react';
import { Flex, Button, Dropdown, ConfigProvider } from 'antd';
import { PlaySquareOutlined, DownOutlined, ExportOutlined, FormOutlined, LogoutOutlined, GlobalOutlined, UsergroupAddOutlined } from '@ant-design/icons';
import type { MenuProps, ThemeConfig } from 'antd';
import { LanguageContext } from '../../context/languageContext';
import ReleaseModal from '../modulePopup/ReleaseModal';
import ReleaseResModal from '../modulePopup/ReleaseResModal';
import type { DefaultRes } from '@/types/modalType';
import MyLoading from '../modulePopup/MyLoading';
import { request } from '@/common/request/index';
import { getURLParams } from '@/common/index';
import { useAppSelector } from "@/lib/hooks";
import type { RootState } from "@/lib/store";
import classNames from 'classnames';
// import {
//   adminLink,
//   cocosLink,
//   platformLink
// } from '@/common/variable';
import UserGroupModal from './UserGroupModal';

const gameId = getURLParams().game_id;

// https://admin.masobu.us/
export default function Head() {
  const text = useContext(LanguageContext);
  const [isReleaseModal, setIsReleaseModal] = useState(false);
  const [isReleaseResModal, setIsReleaseResModal] = useState(false);
  const [isUserGroupModal, setIsUserGroupModal] = useState(false);
  const [isLoadingModal, setIsLoadingModal] = useState(false);
  const [gamePublishRes, setGamePublishRes] = useState({});
  const gameInfo = useAppSelector((state: RootState) => state.info);
  const configUrlData = useAppSelector((state: RootState) => state.baseUrl);

  const betaItems = [
    {
      label: text.testLabel1,
      key: 0,
    },
    {
      label: text.testLabel2,
      key: 1
    }
  ];
  const languageItems = [
    {
      label: 'English',
      key: 0,
    },
    {
      label: '简体中文',
      key: 1
    },
    {
      label: '繁體中文',
      key: 3
    },
    {
      label: '한국어',
      key: 2
    },{
      label: '日本語',
      key: 4
    }
  ];
  // cocos链接url
    const resolution = useMemo(() => {
      switch (gameInfo.info.resolution) {
        case 'upright':
          return 'vertical'
        case 'largeUpright':
          return 'largeVertical'
        default:
          return gameInfo.info.resolution
      }
    }, [gameInfo.info.resolution]);

  console.log('-----test', gameInfo);
  // const publicLink = useMemo(() => {
  //   let url = encodeURIComponent(`${cocosLink}?game_id=${gameId}&type=1&isRelease=0&resolution=${gameInfo.info.resolution}&w=${gameInfo.gameSize.width}&h=${gameInfo.gameSize.height}`);

  //   return `${platformLink}/gameTest?url=${url}`
  // }, [gameInfo]);
  const releaseLink = useMemo(() => {
    let url = encodeURIComponent(`${configUrlData.baseUrlData.editor_cocos_url}?game_id=${gameId}&type=1&isRelease=0&resolution=${resolution}`);

    return `${configUrlData.baseUrlData.editor_platform_url}/gameTest?url=${url}`
  }, [configUrlData.baseUrlData.editor_cocos_url, configUrlData.baseUrlData.editor_platform_url, resolution])

  const gamePublish = async (type: number) => {
    try {
      setIsLoadingModal(true);

      const res: DefaultRes = await request({
        url: '/game/publish',
        method: 'post',
        data: {
          game_id: gameId,
          type
        }
      })
      setIsLoadingModal(false);
      console.log('-----发布测试接口返回结果', res);
      if (type === 1) {
        setIsReleaseResModal(true);
        setGamePublishRes(JSON.parse(res.data));
        return false;
      }
      window.open(`${configUrlData.baseUrlData.editor_cocos_url}?game_id=${gameId}&type=${type}&isRelease=0&resolution=${resolution}&w=${gameInfo.gameSize.width}&h=${gameInfo.gameSize.height}`);
    } catch (error) {
      console.error('---gametest.error', error);
      setIsLoadingModal(false);
      return false;
    }
  }
  const handleBeta: MenuProps['onClick'] = async (e: any) => {
    if (e.key === '0') {
      gamePublish(0)
    }
    if (e.key === '1') {
      try {
        setIsLoadingModal(true);
        const res: DefaultRes = await request({
          url: `/player/resetAll`,
          method: 'post',
          data: {
            gameId: gameId,
          }
        })
        gamePublish(0)
        setIsLoadingModal(false);
        console.log('-----发布测试接口返回结果', res);
        // window.open(`${cocosLink}?game_id=${gameId}&type=0&isRelease=0&resolution=${gameInfo.info.resolution}&w=${gameInfo.gameSize.width}&h=${gameInfo.gameSize.height}`)
      } catch (error) {
        console.error('---gametest.error', error);
        setIsLoadingModal(false);
        return false;
      }
    }
  };
  const menuProps = {
    items: betaItems,
    onClick: handleBeta,
  };
  const handleLanguage: MenuProps['onClick'] = (e) => {
    switch (e.key) {
      case '0':
        window.localStorage.setItem('language', 'en');
        break;
      case '1':
        window.localStorage.setItem('language', 'zh');
        break;
      case '2':
        window.localStorage.setItem('language', 'ko');
        break;
      case '3':
        window.localStorage.setItem('language', 'zhTW');
        break;
      case '4':
        window.localStorage.setItem('language', 'jp');
        break;
    }
    window.location.reload();
  };
  const languageMenuProps = {
    items: languageItems,
    onClick: handleLanguage,
  };
  const showReleaseModal = async () => {
    setIsReleaseModal(true);
  }
  const handleEditInfo = () => {
    window.location.href = `${configUrlData.baseUrlData.editor_creator_url}/game-management/online-game/detail?id=${gameId}`
  }
  const handleReleaseModalOk = (value: number) => {
    console.log('----value', value);
    if (value === 2) {
      window.location.href = `${configUrlData.baseUrlData.editor_creator_url}/game-management/online-game/detail?id=${gameId}&saveType=release`
    } else {
      console.log('-----value', value);
      gamePublish(1);
    }
    setIsReleaseModal(false);
  }
  const handleReleaseModalCancel = () => {
    setIsReleaseModal(false);
  }
  const handleReleaseResModalOk = () => {
    window.open(releaseLink);
  }
  const handleReleaseResModalCancel = () => {
    setIsReleaseResModal(false);
  }

  const showUserGroupModal = async () => {
    setIsUserGroupModal(true);
  }
  const handleUserGroupModalOk = async () => {
    setIsUserGroupModal(false);
  }
  const handleUserGroupModalCancel = async () => {
    setIsUserGroupModal(false);
  }

  return (
    <>
      <Flex className={style.navBar}>
        <a className={classNames(style.item, style.logoBox)} href={process.env.NEXT_PUBLIC_PLATFORMLINK}>
          <div className={style.logo} />
          <div className={style.logoText}>{text.title}</div>
        </a>
        <Flex align='center' justify='center' style={{flex:1}}>
          <h1 className={classNames(style.topTitle)}>
            {gameInfo.info.gameName}
          </h1>
        </Flex>

        <div className={`${style.item} ${style.item3}`}>
          <ConfigProvider theme={theme}>
            <Button type='primary' icon={<UsergroupAddOutlined />} onClick={showUserGroupModal}>{text.userGroupText1}</Button>
            {/* <Button type='primary' style={{display: 'none'}} icon={<UsergroupAddOutlined />} onClick={showUserGroupModal}>{text.userGroupText1}</Button> */}
            <Dropdown menu={menuProps} trigger={['click']}>
              <Button type='primary' icon={<PlaySquareOutlined />} >{text.navBarBtn2} <DownOutlined /></Button>
              {/* <CaretDownOutlined /> */}
            </Dropdown>
            
            <Button disabled={gameInfo.teamData.authority !== 0} type='primary' icon={<ExportOutlined />} onClick={showReleaseModal}>{text.navBarBtn3}</Button>
            <Button disabled={gameInfo.teamData.authority !== 0} type='primary' icon={<FormOutlined />} onClick={handleEditInfo}>{text.navBarBtn4}</Button>
            <Button type='primary' icon={<LogoutOutlined />} href={configUrlData.baseUrlData.editor_creator_url+'/game-management/online-game'}>{text.navBarBtn5}</Button>
            <Dropdown menu={languageMenuProps} trigger={['click']}>
              <Button type='primary' icon={<GlobalOutlined />} >{text.navBarBtn6}</Button>
              {/* <CaretDownOutlined /> */}
            </Dropdown>
          </ConfigProvider>
        </div>
      </Flex>
      {isReleaseModal && <ReleaseModal link={releaseLink} open={isReleaseModal} onOk={handleReleaseModalOk} onCancel={handleReleaseModalCancel} />}
      {isReleaseResModal && <ReleaseResModal link={releaseLink} gamePublishRes={gamePublishRes} open={isReleaseResModal} onOk={handleReleaseResModalOk} onCancel={handleReleaseResModalCancel} />}
      {isUserGroupModal && <UserGroupModal open={isUserGroupModal} onOk={handleUserGroupModalOk} onCancel={handleUserGroupModalCancel}></UserGroupModal>}
      <MyLoading isShow={isLoadingModal}></MyLoading>
    </>
  )
}

const theme: ThemeConfig = {
  token:{
    colorPrimary: "#4C4C4C",
  },
  components: {
    Button: {
      colorPrimary: "rgb(240,240,240)",
      colorTextLightSolid: "rgb(54,54,54)",
      fontWeight: 900,
      colorPrimaryHover: "rgb(226,226,226)",
      primaryShadow: "0 0px 0 rgba(0,0,0,0)",
      controlHeight: 40,
      colorPrimaryActive: "rgb(213,213,213)",
      colorLink: "rgb(0,0,0)",
    },
  }
}

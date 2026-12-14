'use client'

// import Image from "next/image";
import style from "./page.module.scss";
import Head from './components/head/Head';
import Editor from './components/editorContent/Editor';
import { ConfigProvider, Modal, ThemeConfig, message } from 'antd';
import { useContext, useEffect, useLayoutEffect } from 'react';
import { LanguageContext } from './context/languageContext';
import { request } from '@/common/request/index';
import type { DefaultRes } from '@/types/modalType';
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { updateFontFamilyList } from "@/lib/features/home/homeSlice";
import { fetchInfoData } from "@/lib/features/info/reducers";
import ToLoginModal from "./components/toLoginModal";
import { ModalContext } from "./context/modalHooksContext";
import { getTeamLoginApi, unlockTeamApi, getTeamActionApi } from '@/app/api/userGroup';
import { updateIsTeam } from "@/lib/features/info/infoSlice";
import StompService from '@/common/stompService';
import { updateLoockNodes } from '@/lib/features/action/actionSlice';
import { getCookie } from '@/common';
import { setDynamicBaseURL } from '@/common/request';
import { setBaseURL, setInitBaseURL } from "@/lib/features/config/baseUrlSlice";

export default function Home() {
  const languageData = useContext(LanguageContext);
  const [modal, modalContextHolder] = Modal.useModal();
  const dispatch = useAppDispatch();
  const info = useAppSelector(state => state.info);

  const initFont = async () => {
    //字体
    try {
      const listRes: DefaultRes = await request({
        url: `/font/queryList`,
        method: 'get',
      })
      let list = listRes.data ? JSON.parse(listRes.data) : '';

      const style = document.createElement('style');
      let code = '';
      list.forEach((item: { name: string; url: string; }) => {
        code += `@font-face {
          font-family: '${item.name.split('.')[0]}';
          src: url('${item.url}') format('truetype');
          font-weight: normal;
          font-style: normal;
        }`
      })
      style.appendChild(document.createTextNode(code));
      document.head.appendChild(style);
      dispatch(updateFontFamilyList(list));
    } catch (error) {
      console.error('----list font', error)
      message.error(languageData.message23);
      return false;
    }
  }

  const actionInit = async () => {
    const userId = getCookie('u_id');
    const { data } = await getTeamActionApi();
    
    console.log('action的锁定Data:', data);
    dispatch(updateLoockNodes(data.filter((item: any) => item.userId !== userId)));
  }

  const init = async () => {
    const resData = await setDynamicBaseURL();

    dispatch(setInitBaseURL(true));
    dispatch(setBaseURL(resData));
    dispatch(fetchInfoData())
    
    getTeamLoginApi().then((res: { data: { team: boolean; }; }) => {
      dispatch(updateIsTeam(res.data));
      if(res.data.team) {
        StompService.getInstance(resData.editor_server_url as string);
        actionInit();
      }
    })
  }

  useEffect(() => {
    init();

    const handleBeforeUnload = (_event: any) => { unlockTeamApi(); }
    
    // 监听 beforeunload 事件
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => {
    if (info.init) {
      initFont()
      console.log('info', info)
      const style = document.createElement('style');
      style.innerHTML = `:root{--game-width:${info.gameSize.width}px;--game-height:${info.gameSize.height}px;}`
      document.head.appendChild(style);
      return () => {
        style.remove()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info.init])

  return (
    <ConfigProvider theme={theme}>
      <LanguageContext.Provider value={languageData}>
        <ModalContext.Provider value={{ modal }}>
          {info.init ? <main className={`${style.main} `}>
            <Head></Head>
            <Editor></Editor>
          </main> : <div className={style.mainLoading} />}
          <ToLoginModal />
          {modalContextHolder}
        </ModalContext.Provider>
      </LanguageContext.Provider>
    </ConfigProvider>
  );
}

const theme: ThemeConfig = {
  token: {
    colorPrimary: "#E2294F",
    colorInfo: "#E2294F",
  },
  components: {
    Dropdown: {
      controlItemBgHover: "rgb(226,226,226)",
      controlItemBgActive: "rgb(213,213,213)",
      controlPaddingHorizontal: 10,
      paddingBlock: 8,
      colorText: "#282828",
    }
  }
}
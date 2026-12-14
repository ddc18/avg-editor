import
axios,
{
  AxiosResponse,
}
  from 'axios';
import { languageText } from '@/app/context/languageContext';
import { message } from 'antd';
import { getCookie } from '@/common';
import { store } from '@/lib/store';
import { setLoginExpired } from '@/lib/features/info/infoSlice';

let isBaseURLInitialized = false;
let requestQueue: (() => void)[] = [];
let baseURL = process.env.NEXT_PUBLIC_API_URL;
const configRouter = process.env.NEXT_PUBLIC_CONFIGLINK;
const maxRetries = 3; // 最大重试次数
const retryDelay = 200; // 重试延迟，单位为毫秒
let loadingMessage: (() => void) | null = null;

const request = axios.create({
  baseURL,
  timeout: 5000,
}) as typeof axios & any;

const waitForBaseURL = () => {
  if (isBaseURLInitialized) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    console.log('------进入等待队列了')
    requestQueue.push(resolve);
  });
};

/**
 * 动态设置 baseURL
 */
const setDynamicBaseURL = async () => {
  // 默认配置，防止所有请求都失败的情况
  let defaultConfig = {
    editor_front_url: '',
    editor_cocos_url: process.env.NEXT_PUBLIC_COCOSLINK,
    editor_server_url: process.env.NEXT_PUBLIC_API_URL,
    editor_creator_url: process.env.NEXT_PUBLIC_ADMINLINK,
    editor_platform_url: process.env.NEXT_PUBLIC_PLATFORMLINK,
  };

  // 开发环境直接使用默认配置
  if(process.env.NEXT_PUBLIC_MODE === 'dev') {
    console.log('-----开发环境使用默认配置-----');
    baseURL = process.env.NEXT_PUBLIC_API_URL;
    isBaseURLInitialized = true;
    requestQueue.forEach((resolve) => resolve());
    requestQueue = [];
    return defaultConfig;
  }

  const fallbackUrls = [
    `https://d327u2u4m3jrwh.cloudfront.net/gameconfig/${configRouter}`,
    `https://d3ectwof4qm40j.cloudfront.net/gameconfig/${configRouter}`
  ];

  let res: any = null;

  // 尝试每个URL
  for (const url of fallbackUrls) {
    try {
      console.log('-----尝试获取配置表信息url:', url);
      const response = await fetch(url);
      res = await response.json();

      console.log('-----Config获取配置表信息成功:', res);
      break; // 成功获取数据，跳出循环
    } catch (err) {
      console.error('-----获取配置表失败，尝试下一个URL-----', err);
      
    }
  }

  console.log('----获取配置表信息最终结果', res);
  baseURL = res?.editor_server_url || defaultConfig.editor_server_url;
  isBaseURLInitialized = true;
  requestQueue.forEach((resolve) => resolve());
  requestQueue = [];
  
  return {
    editor_front_url: res?.editor_front_url || defaultConfig.editor_front_url,
    // cocos游戏地址
    editor_cocos_url: res?.editor_cocos_url || defaultConfig.editor_cocos_url,
    // 编辑器服务端地址
    editor_server_url: baseURL,
    // 编辑器创作者地址
    editor_creator_url: res?.editor_creator_url || defaultConfig.editor_creator_url,
    // 编辑器平台地址
    editor_platform_url: res?.editor_platform_url || defaultConfig.editor_platform_url,
  }
};


/**
 * 显示全局 loading
 */
const showLoading = () => {
  if (!loadingMessage) {
    loadingMessage = message.loading('加载中...', 0); // 0 表示不会自动关闭
  }
};

/**
 * 隐藏全局 loading
 */
const hideLoading = () => {
  if (loadingMessage) {
    loadingMessage(); // 调用返回的关闭函数关闭 loading
    loadingMessage = null;
  }
};

/**
 * http request 拦截器
 */
request.interceptors.request.use(
  async (config: any) => {
    // 在请求拦截器中等待
    await waitForBaseURL();
    config.baseURL = baseURL; // 确保使用最新的 baseURL

    showLoading();
    const userId = getCookie('u_id');
    const token = getCookie('TOKEN');

    config.headers.userid = `${userId}`;
    config.headers.token = `${token}`;

    if (config.disableRetry) {
      config.retryCount = maxRetries;   //设置成最大重试次数，跳过重试
    } else if (config.retryCount === undefined) {
      config.retryCount = 0;
    }
    // console.log('-----config', config);
    return config
  },
  (error: any) => {
    hideLoading();
    return Promise.reject(error);
  }
);

/**
 * http response 拦截器
 */
request.interceptors.response.use(
  (response: AxiosResponse) => {
    hideLoading();
    const { status, data } = response;
    if (status === 200) {
      // 接口网络请求成功，关闭等待提示
      if (data.success) {
        // 接口请求结果正确
        return data;
      }
      //接口请求结果错误
      else {
        //有错误信息
        if (data?.message) {
          // 1006 登录失效
          if (data.message === 1006) {
            // 设置登陆失效状态
            store.dispatch(setLoginExpired(true))
          } else {
            // 其他错误代码,弹窗提示错误信息
            message.error(languageText[`errorMsg${data.message}`] || languageText.message2)
          }
        } else {
          // 未知错误
          message.error(languageText.message2)
        }
        return Promise.reject(data);
      }
    }
  },
  async (error: { code: string; config: any; response: { status: number; }; }) => {
    hideLoading();
    //是否有错误处理
    let hasErrorControl = false

    //axios超时处理
    if(error?.code === 'ECONNABORTED'){
      const config = error.config;
      
      if ((config.retryCount || config.retryCount === 0) && config.retryCount < maxRetries) {
        console.log('----超时重试', config.retryCount)
        config.retryCount += 1;
        await new Promise((resolve) => setTimeout(resolve, retryDelay)); // 延迟重试

        return request(config); // 重新发送请求
      } else {
        !config.noMessage && message.error(languageText.errorMsgTimeout);
        hasErrorControl = true;
      }
    }

    // 401 token失效
    if (error?.response?.status === 401) {
      // 设置登陆失效状态
      store.dispatch(setLoginExpired(false))
      hasErrorControl = true
    }

    //无错误处理,未知错误
    !hasErrorControl && message.error(languageText.errorMsgUnknown)
    
    return Promise.reject(error);
  }
)

export {
  request,
  baseURL,
  setDynamicBaseURL
};

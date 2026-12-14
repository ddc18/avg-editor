import { getURLParams } from "@/common";
import { request } from "@/common/request";

const gameId = getURLParams().game_id;

const getI18nListApi = () => request({ url: '/i18n/query', method: 'get', params: { gameId } });
const setI18nListApi = (data: string) => request({ url: '/i18n/edit', method: 'post', data: { gameId, data } });

export {
  getI18nListApi,
  setI18nListApi
};
import { getURLParams } from "@/common";
import { request } from "@/common/request";

const gameId = getURLParams().game_id;

const getUiQueryListApi = () => request({ url: '/ui/queryList', method: 'get', params: { gameId } });
const setUiListApi = (data: string) => request({ url: '/ui/editList', method: 'post', data: { gameId, data } });

const getFunQueryListApi = () => request({ url: '/code/queryList', method: 'get', params: { gameId } });
const setFunListApi = (data: string) => request({ url: '/code/editList', method: 'post', data: { gameId, data } });

const getPlotQueryListApi = () => request({ url: '/story/queryList', method: 'get', params: { gameId } });
const setPlotListApi = (data: string) => request({ url: '/story/editList', method: 'post', data: { gameId, data } });

const codeCreateApi = (name: string) => request({ url: '/code/create', method: 'post', data: { gameId, name } });
const storyCreateApi = () => request({ url: '/story/create', method: 'post', data: { gameId } });

const deleteNodeApi = (apiUrl: string, id: string) => request({ url: apiUrl, method: 'delete', params: { id } });
const gamePublicApi = (id: string) => request({ url: '/game/publish', method: 'post', data: { game_id: gameId, type: 0, enterId: id } });

export {
  getUiQueryListApi,
  setUiListApi,
  getFunQueryListApi,
  setFunListApi,
  getPlotQueryListApi,
  setPlotListApi,
  codeCreateApi,
  storyCreateApi,
  deleteNodeApi,
  gamePublicApi
}
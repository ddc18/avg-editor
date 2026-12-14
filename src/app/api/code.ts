import { getURLParams } from "@/common";
import { request } from "@/common/request";

const gameId = getURLParams().game_id;

const getFavorListApi = () => request({ url: '/favor/queryList', method: 'get', params: { gameId } });
const addFavorItemApi = (name: string) => request({ url: '/favor/add', method: 'post', data: { gameId, name } });
const deleteFavorItemApi = (name: string) => request({ url: '/favor/del', method: 'delete', params: { gameId, name } });

const getCodeApi = (apiUrl: string, id: string) => request({ url: apiUrl, method: 'get', params: { id } });
const editCodeApi = (apiUrl: string, data: any) => request({ url: apiUrl, method: 'post', data });

export {
  getFavorListApi,
  addFavorItemApi,
  deleteFavorItemApi,
  getCodeApi,
  editCodeApi
}
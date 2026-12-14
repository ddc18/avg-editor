import { getURLParams } from "@/common";
import { request } from "@/common/request";

const gameId = getURLParams().game_id;
/**剧情列表查询 */
export const getStoryListApi = () => request({ url: 'story/queryList', method: 'get', params: { gameId } })

/**获取全部剧情数据 */
export const getAllStoryDataApi = ()=>request({ url: 'story/batchQuery', method: 'get', params: { gameId } })

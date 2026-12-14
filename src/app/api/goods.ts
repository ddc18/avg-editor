import { getURLParams } from "@/common";
import { request } from "@/common/request"
const gameId = getURLParams().game_id;

/**删除商品 */
export const deleteGoodsApi = (id: string) => request({ url: 'commodity/del', method: 'DELETE', params: { id, gameId } })

/**获取商品列表 */
export const getGoodsListApi = (type: number = 0) => request({ url: 'commodity/queryList', method: 'get', params: { gameId, type } })

/**新增商品api */
export const createGoodsApi = (data: any) => request({ method: 'post', url: 'commodity/create', data: { gameId, ...data } })

/**编辑商品api */
export const editGoodsApi = (data: any) => request({ method: 'post', url: 'commodity/edit', data })
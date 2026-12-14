import { getURLParams } from "@/common";
import { request } from "@/common/request"
const gameId = getURLParams().game_id;

/**获取单个UI数据 */
export const queryUIApi = (id: string) => request({ url: 'ui/query', method: 'get', params: { id } })

/**编辑UI数据 */
export const editUIApi = (data: any) => request({ url: '/ui/edit', method: 'post', data })

/**复制ui */
export const copyUIApi = (id: string) => request({ url: 'ui/copy', method: 'post', data: { id } })

/**新增uiAPI */
export const createUIApi = (data?: { type?: number, data?: string }) => request({ url: 'ui/create', method: 'post', data: { gameId, ...data } })

/**删除uiAPI */
export const deleteUIApi = (id: string) => request({ url: 'ui/del', method: 'delete', params: { id } })

/**设置封面 不传为取消封面 */
export const setCoverApi = (enterId?: string) => request({ url: 'game/selectEnterType', method: 'post', data: enterId ? { enterId, gameId, enterType: 1 } : { gameId, enterType: 0 } })

/**设置ui为商城主界面api */
export const setMallEntranceApi = (id: string) => request({ url: 'ui/setMallEntrance', method: 'post', data: { id } })

/**获取ui模板数据 */
export const getUIRecoverApi = (id: string) => request({ url: 'ui/recover', method: 'post', data: { id } })

/**批量获取ui数据 */
export const getAllUiDataApi = (ids?: string[]) => request({ url: 'ui/batchQuery', method: 'get', params: { gameId, ids: ids?.join(',') } })

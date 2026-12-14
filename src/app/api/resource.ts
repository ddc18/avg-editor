import { getURLParams } from "@/common";
import { request } from "@/common/request"
const gameId = getURLParams().game_id;

/**获取资源API */
export const getResourceInfoApi = (ids: string[]) => request({ url: 'resource/getImageInfo', method: 'get', params: { ids: ids.filter(item => !!item).join(','), gameId } })

/**移动资源 */
export const resourceMoveApi = (data: { catalog: string; imageIds: string; type: number }) => request({ url: 'resource/move', method: 'post', data: { ...data, gameId } })

/**获取资源列表 */
export const getResourceListApi = (type: number) => request({ url: 'resource/query', method: 'get', params: { gameId, type } });

/**批量删除 */
export const resourceDeleteApi = (data: { type: number, imageIds: string }) => request({ url: 'resource/batchRemove', method: 'post', data: { ...data, gameId } })

/**添加分组 */
export const createCatalogApi = (data: { type: number, catalog: string }) => request({ url: 'resource/createCatalog', method: 'post', data: { ...data, gameId } })

/**分组重命名 */
export const renameCatalogApi = (data: { type: number, fromName: string, toName: string }) => request({ url: 'resource/renameCatalog', method: 'post', data: { ...data, gameId } })

/**删除分组 */
export const deleteCatalogApi = (data: { type: number, name: string }) => request({ url: 'resource/delCatalog', method: 'post', data: { ...data, gameId } })
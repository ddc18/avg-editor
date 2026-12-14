import { getURLParams } from "@/common";
import { request } from "@/common/request"

const gameId = getURLParams().game_id;

/**spine新建组Api */
export const createSpineApi = () => request({ url: 'spine/create', method: 'post', data: { gameId } })

/**spine编辑信息 */
export const editSpineApi = (data: { id: string; cover: string; atlas: string; json: string; pics: string; width: number; height: number }) => request({ url: 'spine/edit', method: 'post', params: { gameId }, data: { ...data } })

/**spine查询信息 */
export const querySpineApi = (id: string) => request({ url: 'spine/query', method: 'get', params: { id } })
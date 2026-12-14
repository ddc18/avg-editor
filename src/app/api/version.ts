import { getURLParams } from "@/common";
import { request } from "@/common/request"
const gameId = getURLParams().game_id;

/**获取备份列表api */
export const getVersionApi = () => request({ url: 'version/queryList', method: 'get', params: { gameId } })

/**重命名备份api */
export const renameVerisionApi = (name: string, version: string) => request({ url: 'version/rename', method: 'post', data: { gameId, name, version } })

/**使用备份api */
export const setVersionApi = (version: string) => request({ url: 'version/recover', method: 'post', data: { gameId, version }, timeout: 30000, disableRetry: true })

/**删除备份api */
export const delVersionApi = (version: string, type: number) => request({ url: 'version/delete', method: 'DELETE', params: { gameId, version, type } })

/**新增备份api */
export const addVersionApi = (name: string) => request({ url: 'version/backup', method: 'post', timeout: 30000, disableRetry: true, data: { gameId, name } })


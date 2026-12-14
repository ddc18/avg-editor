import { getURLParams } from "@/common";
import { request } from "@/common/request"
const gameId = getURLParams().game_id;

/**获取游戏信息Api */
// dev 也走真实后端，避免本地 mock 掩盖联调问题。
export const getInfoApi = () => request({ url: 'game/getInfo', method: 'get', params: { gameId } })

/**游戏存为模板Api */
export const createTemplateApi = (name: string) => request({ url: 'template/create', method: 'post', timeout: 15000, disableRetry: true, data: { gameId, name } })

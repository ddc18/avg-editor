import { getURLParams } from "@/common";
import { request } from "@/common/request"

const gameId = getURLParams().game_id;

/**获取防作弊条件列表Api */
export const queryCheatConditonListApi = () => request({ url: 'cheat/query', method: 'get', params: { gameId } })

/**修改防作弊条件列表Api */
export const editCheatConditonListApi = (data: string) => request({ url: 'cheat/edit', method: 'post', data: { gameId, data } })

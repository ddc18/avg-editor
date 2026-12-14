import { getURLParams } from "@/common";
import { request } from "@/common/request"
const gameId = getURLParams().game_id;

/**获取游戏信息Api */
export const getInfoApi = process.env.NEXT_PUBLIC_MODE === 'dev' ? () => {
    let resolution = getURLParams().resolution;
    resolution !== "upright" && resolution !== "largeHorizontal" && resolution !== "largeUpright" && (resolution = 'horizontal')
    return { data: JSON.stringify({ id: 1, resolution, gameName: '开发测试,dev模式' }) }
} : () => request({ url: 'game/getInfo', method: 'get', params: { gameId } })

/**游戏存为模板Api */
export const createTemplateApi = (name: string) => request({ url: 'template/create', method: 'post', timeout: 15000, disableRetry: true, data: { gameId, name } })
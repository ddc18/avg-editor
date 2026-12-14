import { getURLParams } from "@/common";
import { request } from "@/common/request"
import { ArrayMoreData, ArrayTableDataType } from "@/types/modalType";

const gameId = getURLParams().game_id;

/**获取数组列表Api */
export const queryArrListApi = (type: string) => request({ url: 'array/queryList', method: 'get', params: { gameId, type } })

/**新增数组分组Api */
export const createArrCatalogApi = (data: { type: string; name: string }) => request({ url: 'array/createArray', method: 'post', data: { gameId, ...data } })

/**删除数组分组Api */
export const delArrCatalogApi = (id: string) => request({ url: 'array/delArray', method: 'delete', params: { id } })

/**删除数组变量Api */
export const delArrVarApi = (id: string) => request({ url: 'array/delVar', method: 'delete', params: { id } })

/**新增数组变量Api */
export const createArrVarApi = (data: ArrayTableDataType & { type: string }) => request({ url: 'array/createItem', method: 'post', data: { ...data } })

/**更新数组变量Api */
export const editArrVarApi = (data: ArrayTableDataType) => request({ url: 'array/editVar', method: 'post', data: { ...data } })

/**数组设置行数Api */
export const modifyArrApi = (data: ArrayMoreData & { catalogId: string; }) => request({ url: 'array/modifyArray', method: 'post', data: { ...data } })
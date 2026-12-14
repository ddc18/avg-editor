import { getURLParams } from "@/common";
import { request } from "@/common/request"
import { VarTableDataType } from "@/types/modalType";
const gameId = getURLParams().game_id;

/**获取变量列表Api */
export const queryVarListApi = (type: string) => request({ url: 'var/queryList', method: 'get', params: { gameId, type } })

/**新增变量分组Api */
export const createVarCatalogApi = (data: { type: string; name: string }) => request({ url: 'var/createCatalog', method: 'post', data: { gameId, ...data } })

/**重命名变量分组Api */
export const renameVarCatalogApi = (data: { id: string; name: string }) => request({ url: 'var/renameCatalog', method: 'post', data: { ...data } })

/**删除变量分组Api */
export const delVarCatalogApi = (id: string) => request({ url: 'var/delCatalog', method: 'delete', params: { id } })

/**新增变量Api */
export const createVarApi = (data: VarTableDataType & { type: string; catalogId: string }) => request({ url: '/var/createVar', method: 'post', data: { ...data, gameId } })

/**删除变量Api */
export const delVarApi = (id: string) => request({ url: 'var/delVar', method: 'delete', params: { id } })

/**更新变量Api */
export const editVarApi = (data: VarTableDataType & { toCatalogId: string }) => request({ url: 'var/editVar', method: 'post', data: { ...data } })

/**移动变量Api */
export const moveVarApi = (data: { id: string; toCatalogId: string }) => request({ url: 'var/moveVar', method: 'post', data: { ...data } })

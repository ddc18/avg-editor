import { getURLParams } from "@/common";
import { request } from "@/common/request"
import axios from "axios";

const gameId = getURLParams().game_id;

interface UploadApiProps {
    /**上传文件 */
    file: File;
    /**类型 0\不传 默认 2为spine*/
    type?: string;
    flag?: number;
    /**spine素材的spine组id */
    spineId?: string;
    /**进度回调 最高99 浏览器onUploadProgress为1的情况下实际网络接口并未结束 100应由该函数执行完毕后外部自行处理 */
    // eslint-disable-next-line no-unused-vars
    onUploadProgress?: (percentage: number) => void
}
/**文件上传api v2 成功直接返回id */
export const uploadApi = async (data: UploadApiProps) => {
    const { file, type, onUploadProgress, spineId, flag } = data
    // console.log('文件上传v2', file)
    const { size, name } = file
    let width = 0, height = 0;
    onUploadProgress?.(0)
    //上传文件为图片,获取图片宽高
    if (file.type.toLocaleLowerCase().startsWith('image/')) {
        await new Promise<void>(resolve => {
            const reader = new FileReader()
            reader.onload = (e) => {
                const img = new Image()
                img.onload = () => {
                    width = img.width
                    height = img.height
                    resolve()
                }
                img.onerror = () => { resolve() }
                img.src = e.target?.result as string
            }
            reader.onerror = () => { resolve() }
            reader.readAsDataURL(file);
        })
    }
    const formData = new FormData()
    formData.append('file', name)
    formData.append('gameId', gameId)
    const paramsObj: any = { size, width, height, type: flag }
    if (spineId) {
        paramsObj.spineId = spineId
    }
    formData.append('params', JSON.stringify(paramsObj))
    type && formData.append('type', type)
    //获取文件上传临时凭证
    const { data: resData } = await request({ url: 'file/upload2', method: 'post', data: formData, timeout: 1000 * 60 * 10 })
    onUploadProgress?.(5)
    const { id, presignedUrl, url } = resData
    //上传文件
    await axios.put(presignedUrl, file, {
        onUploadProgress: ({ progress }) => {
            if (typeof progress === 'number') {
                const num = Math.floor(progress * 95) + 5
                onUploadProgress?.(num >= 100 ? 99 : num)
            }
        },
        timeout: 1000 * 60 * 60,
        headers: {
            "Content-Type": file.type
        }
    })
    //返回id和url
    return { id, url } as { id: string; url: string }
}
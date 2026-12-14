import classNames from "classnames"
import { memo } from "react"
import styles from './index.module.scss'

// interface Props {
//     id: string
// }
const ViewPercentageNode = () => {
    return <>
        <div className={classNames(styles.vedioConmonNode, styles.vedioPercentage)}>
        </div >
    </>
}

export default memo(ViewPercentageNode)
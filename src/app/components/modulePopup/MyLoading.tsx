import style from './page.module.scss';
// import React from 'react';
import { Spin } from 'antd';

export default function MyLoading (props: { isShow: boolean; }) {
  const { isShow } = props;
  return (
    <>
      <div className={`${style.loadingModal} ${isShow ? style.loadingActive : ''}`}>
        <div className={style.mask}></div>
        <div className={style.content}>
          <Spin tip="Loading" size="large">
            <div style={{margin: 50}}></div>
          </Spin>
        </div>
      </div>
    </>
  )
}
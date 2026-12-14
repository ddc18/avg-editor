import { AddLayerData } from '@/types/modalType';
import style from './page.module.scss';
import React from 'react';

function LayerPreview(props: {
  children: any;
  data: AddLayerData
}) {
  const { children, data } = props;

  const createCssStyle = (data: AddLayerData) => {
    let obj: {
      transform?: string;
      width: number;
      height: number;
      marginTop: number;
      marginLeft: number;
      // top: string;
      // left: string;
      zIndex?: number;
    } = {
      width: 0,
      height: 0,
      marginTop: 0,
      marginLeft: 0,
      // top: '50%',
      // left: '50%',
    };

    console.log('----obj',  obj)
    if(data.node) {
      obj.transform = `translate(${data?.node?.position?.x}px, ${data?.node?.position?.y}px)`;
      if(data.node?.index) obj.zIndex = data.node.index;
    }
    if(data.transform) {
      obj.width = +((data.transform.size?.width / 2)) || 0;
      obj.height = +((data.transform.size?.height / 2)) || 0;
      obj.marginLeft = -(data?.transform?.anchor?.x * (data?.transform?.size?.width / 2));
      obj.marginTop = -(data?.transform?.anchor?.y * (data?.transform?.size?.height / 2));
    }
    return obj;
  }

  return (
    <div className={style.layerBox}
      style={{ ...createCssStyle(data) }}
    >
      {children}
    </div>
  )
}

export default React.memo(LayerPreview);